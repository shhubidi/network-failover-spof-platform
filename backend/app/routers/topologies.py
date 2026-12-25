"""Topology management endpoints (list, inspect with baseline SPOFs, reset)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from app.database import get_session
from app.engine import build_graph, detect_spofs, list_shared_fate_groups
from app.models import Topology
from app.schemas import TopologyDetail, TopologySummary
from app.seed import seed_topologies

router = APIRouter(prefix="/api/v1/topologies", tags=["Topologies"])


def _to_summary(topo: Topology) -> TopologySummary:
    return TopologySummary(
        id=topo.id,  # type: ignore[arg-type]
        slug=topo.slug,
        name=topo.name,
        description=topo.description,
        is_default=topo.is_default,
        node_count=len(topo.nodes_json),
        edge_count=len(topo.edges_json),
    )


def _to_detail(topo: Topology) -> TopologyDetail:
    data = {"meta": topo.meta_json, "nodes": topo.nodes_json, "edges": topo.edges_json}
    G = build_graph(data)
    node_spofs, link_spofs = detect_spofs(G)
    return TopologyDetail(
        id=topo.id,  # type: ignore[arg-type]
        slug=topo.slug,
        name=topo.name,
        description=topo.description,
        is_default=topo.is_default,
        node_count=len(topo.nodes_json),
        edge_count=len(topo.edges_json),
        meta=topo.meta_json,
        nodes=topo.nodes_json,
        edges=topo.edges_json,
        shared_fate_groups=list_shared_fate_groups(data),
        base_node_spofs=node_spofs,
        base_link_spofs=[list(e) for e in link_spofs],
    )


@router.get("", response_model=list[TopologySummary])
def list_topologies(session: Session = Depends(get_session)) -> list[TopologySummary]:
    topos = session.exec(select(Topology).order_by(Topology.id)).all()
    return [_to_summary(t) for t in topos]


@router.get("/{topology_id}", response_model=TopologyDetail)
def get_topology(topology_id: int, session: Session = Depends(get_session)) -> TopologyDetail:
    topo = session.get(Topology, topology_id)
    if not topo:
        raise HTTPException(status_code=404, detail=f"Topology {topology_id} not found")
    return _to_detail(topo)


@router.post("/reset", response_model=list[TopologySummary])
def reset_topologies(session: Session = Depends(get_session)) -> list[TopologySummary]:
    topos = seed_topologies(session, reset=True)
    return [_to_summary(t) for t in topos]