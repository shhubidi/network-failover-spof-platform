"""Automated tests covering all 8 verified baseline scenarios + SFG outages."""
from pathlib import Path

from app.engine import load_topology_file, simulate

TOPO_10_PATH = Path(__file__).resolve().parents[1] / "data" / "topology_10_node.json"
BACKUP_LINK = [
    {
        "u": "LSP-2",
        "v": "RELAY-1",
        "type": "R",
        "cost": 10,
        "capacity": "Medium",
        "shared_fate_group": "MW-BACKUP",
    }
]


def _topo():
    return load_topology_file(TOPO_10_PATH)


def test_healthy_baseline_and_spofs():
    res = simulate(_topo(), source="CORE-1", target="LSP-1")
    assert res["status_level"] == "success"
    assert res["active_path"] == ["CORE-1", "HUB-RTR", "OFC-MUX", "LSP-1"]
    assert res["active_cost"] == 6
    assert res["base_node_spofs"] == ["HUB-RTR", "LSP-1", "RELAY-1"]
    assert res["base_link_spofs"] == [
        ["LSP-1", "RELAY-1"],
        ["RELAY-1", "RIG-2"],
        ["RELAY-1", "WELL-1"],
    ]


def test_primary_fiber_cut_failover():
    res = simulate(_topo(), failed_edges=[("HUB-RTR", "OFC-MUX")], source="CORE-1", target="LSP-1")
    assert res["status_level"] == "warning"
    assert res["active_path"] == ["CORE-1", "HUB-RTR", "ESS-HUB", "LSP-1"]
    assert res["active_cost"] == 9


def test_sfg_trench_west_matches_fiber_cut():
    res = simulate(_topo(), failed_sfg=["TRENCH-WEST"], source="CORE-1", target="LSP-1")
    assert ["HUB-RTR", "OFC-MUX"] in res["sfg_failed_edges"]
    assert res["active_path"] == ["CORE-1", "HUB-RTR", "ESS-HUB", "LSP-1"]
    assert res["active_cost"] == 9


def test_field_fiber_cut_vsat_fallback():
    res = simulate(_topo(), failed_edges=[("HUB-RTR", "LSP-2")], source="CORE-1", target="LSP-2")
    assert res["status_level"] == "warning"
    assert res["active_path"] == ["CORE-1", "HUB-RTR", "ESS-HUB", "LSP-2"]
    assert res["active_cost"] == 18


def test_primary_voip_down_hot_standby():
    res = simulate(_topo(), failed_nodes=["CORE-1"], source="CORE-1", target="LSP-1")
    assert res["effective_source"] == "CORE-2"
    assert "Hot-Standby" in res["path_status"]
    assert res["active_cost"] == 6


def test_hub_router_down_ess_split_island():
    res = simulate(_topo(), failed_nodes=["HUB-RTR"], source="CORE-1", target="LSP-1")
    assert res["effective_source"] == "ESS-HUB"
    assert "ESS Takeover" in res["path_status"]
    assert len(res["islands"]) == 2


def test_dual_cut_local_lsp_survival():
    res = simulate(
        _topo(),
        failed_edges=[("OFC-MUX", "LSP-1"), ("ESS-HUB", "LSP-1")],
        source="CORE-1",
        target="WELL-1",
    )
    assert res["effective_source"] == "LSP-1"
    assert "Local LSP Only" in res["path_status"]


def test_bridge_cut_isolation_and_backup_link_fix():
    iso = simulate(_topo(), failed_edges=[("LSP-1", "RELAY-1")], source="CORE-1", target="WELL-1")
    assert iso["status_level"] == "error"
    assert iso["active_path"] is None
    assert iso["isolated_count"] == 3  # RELAY-1, WELL-1, RIG-2

    fixed = simulate(
        _topo(),
        failed_edges=[("LSP-1", "RELAY-1")],
        source="CORE-1",
        target="WELL-1",
        extra_edges=BACKUP_LINK,
    )
    assert fixed["status_level"] == "warning"
    assert fixed["active_path"] is not None
    assert len(fixed["base_node_spofs"]) == 2
    assert len(fixed["base_link_spofs"]) == 2

from app.engine import build_graph, suggest_backup_links

def test_k_edge_augmentation_eliminates_bridges():
    G = build_graph(_topo())
    rec = suggest_backup_links(G, k=2)
    assert rec["baseline_link_spof_count"] == 3
    assert rec["after_all_link_spof_count"] == 0
    assert len(rec["suggestions"]) >= 1