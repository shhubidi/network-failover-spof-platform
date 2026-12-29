"""End-to-end FastAPI integration tests using an isolated temporary SQLite DB."""
from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel, create_engine

from app import database, main as main_module
from app.seed import seed_topologies


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Generator[TestClient, None, None]:
    db_file = tmp_path / "test_api.db"
    test_engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
    )
    SQLModel.metadata.create_all(test_engine)
    with Session(test_engine) as session:
        seed_topologies(session, reset=True)

    monkeypatch.setattr(database, "engine", test_engine)
    monkeypatch.setattr(main_module, "engine", test_engine)

    def override_session() -> Generator[Session, None, None]:
        with Session(test_engine) as session:
            yield session

    main_module.app.dependency_overrides[database.get_session] = override_session
    with TestClient(main_module.app) as c:
        yield c
    main_module.app.dependency_overrides.clear()
    test_engine.dispose()


def test_health_and_seeded_topologies(client: TestClient):
    assert client.get("/api/v1/health").json() == {"status": "ok"}

    res = client.get("/api/v1/topologies")
    assert res.status_code == 200
    topos = res.json()
    assert len(topos) == 3
    assert {t["slug"] for t in topos} == {
        "starter-10-node",
        "expanded-16-node",
        "ongc-nazira-22-node",
    }

    detail = client.get(f"/api/v1/topologies/{topos[0]['id']}").json()
    assert detail["base_node_spofs"] == ["HUB-RTR", "LSP-1", "RELAY-1"]
    assert "TRENCH-WEST" in detail["shared_fate_groups"]


def test_simulation_and_backup_link_suggestions(client: TestClient):
    sim = client.post(
        "/api/v1/simulations/run",
        json={"topology_id": 1, "source": "CORE-1", "target": "LSP-1", "failed_sfg": ["TRENCH-WEST"]},
    )
    assert sim.status_code == 200
    body = sim.json()
    assert body["status_level"] == "warning"
    assert body["active_path"] == ["CORE-1", "HUB-RTR", "ESS-HUB", "LSP-1"]

    rec = client.post("/api/v1/simulations/suggest-links", json={"topology_id": 1, "k": 2})
    assert rec.status_code == 200
    assert rec.json()["after_all_link_spof_count"] == 0


def test_scenario_crud_compare_and_exports(client: TestClient):
    r1 = client.post(
        "/api/v1/scenarios",
        json={
            "topology_id": 1,
            "name": "Bridge Cut Isolated",
            "source": "CORE-1",
            "target": "WELL-1",
            "failed_edges": [{"u": "LSP-1", "v": "RELAY-1"}],
        },
    )
    assert r1.status_code == 201
    id1 = r1.json()["id"]

    r2 = client.post(
        "/api/v1/scenarios",
        json={
            "topology_id": 1,
            "name": "Bridge Cut + Backup Link",
            "source": "CORE-1",
            "target": "WELL-1",
            "failed_edges": [{"u": "LSP-1", "v": "RELAY-1"}],
            "extra_edges": [
                {
                    "u": "LSP-2",
                    "v": "RELAY-1",
                    "type": "R",
                    "cost": 10,
                    "capacity": "Medium",
                    "shared_fate_group": "MW-BACKUP",
                }
            ],
        },
    )
    assert r2.status_code == 201
    id2 = r2.json()["id"]

    cmp = client.post("/api/v1/scenarios/compare", json={"scenario_ids": [id1, id2]})
    assert cmp.status_code == 200
    items = cmp.json()
    assert items[0]["isolated_count"] == 3
    assert items[1]["isolated_count"] == 0

    csv_res = client.get(f"/api/v1/exports/scenarios/{id1}.csv")
    assert csv_res.status_code == 200
    assert "Node,Role,Status,Controller,Path,Cost" in csv_res.text

    json_res = client.get(f"/api/v1/exports/scenarios/{id2}.json")
    assert json_res.status_code == 200
    assert json_res.json()["name"] == "Bridge Cut + Backup Link"

    del_res = client.delete(f"/api/v1/scenarios/{id1}")
    assert del_res.status_code == 204