"""Seed and reset anonymized synthetic topologies in SQLite."""
from __future__ import annotations

from sqlmodel import Session, select

from app.config import DATA_DIR
from app.engine import load_topology_file
from app.models import Topology

SEED_FILES: list[tuple[str, bool]] = [
    ("topology_10_node.json", True),
    ("topology_16_node.json", False),
    ("topology_nazira_22.json", False),
]


def seed_topologies(session: Session, reset: bool = False) -> list[Topology]:
    """Ensure default synthetic topologies exist; overwrite definitions if reset=True."""
    results: list[Topology] = []
    for filename, is_default in SEED_FILES:
        path = DATA_DIR / filename
        data = load_topology_file(path)
        meta = data["meta"]
        slug = meta["slug"]

        existing = session.exec(select(Topology).where(Topology.slug == slug)).first()
        if existing and not reset:
            results.append(existing)
            continue

        if existing and reset:
            existing.name = meta["title"]
            existing.description = meta.get("description", "")
            existing.is_default = is_default
            existing.meta_json = meta
            existing.nodes_json = data["nodes"]
            existing.edges_json = data["edges"]
            session.add(existing)
            results.append(existing)
        else:
            topo = Topology(
                slug=slug,
                name=meta["title"],
                description=meta.get("description", ""),
                is_default=is_default,
                meta_json=meta,
                nodes_json=data["nodes"],
                edges_json=data["edges"],
            )
            session.add(topo)
            results.append(topo)

    session.commit()
    for t in results:
        session.refresh(t)
    return results