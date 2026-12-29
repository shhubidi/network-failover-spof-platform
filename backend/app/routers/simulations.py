"""Stateless outage simulation and k-edge augmentation backup link endpoints."""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session

from app.database import get_session
from app.engine import build_graph, simulate, suggest_backup_links
from app.models import Topology
from app.schemas import (
    SimulationRequest,
    SimulationResponse,
    SuggestLinksRequest,
    SuggestLinksResponse,
)

router = APIRouter(prefix="/api/v1/simulations", tags=["Simulations"])


def load_topology_dict(session: Session, topology_id: int) -> tuple[Topology, dict[str, Any]]:
    topo = session.get(Topology, topology_id)
    if not topo:
        raise HTTPException(status_code=404, detail=f"Topology {topology_id} not found")
    data = {"meta": topo.meta_json, "nodes": topo.nodes_json, "edges": topo.edges_json}
    return topo, data


def run_simulation_for_request(
    session: Session, payload: SimulationRequest
) -> tuple[Topology, dict[str, Any]]:
    topo, data = load_topology_dict(session, payload.topology_id)
    source = payload.source or topo.meta_json.get("default_source") or topo.nodes_json[0]["id"]
    target = payload.target or topo.meta_json.get("default_target") or topo.nodes_json[-1]["id"]

    result = simulate(
        data,
        failed_nodes=payload.failed_nodes,
        failed_edges=[(e.u, e.v) for e in payload.failed_edges],
        failed_sfg=payload.failed_sfg,
        source=source,
        target=target,
        extra_edges=[e.model_dump() for e in payload.extra_edges],
        traffic_class=payload.traffic_class,
    )
    return topo, result


@router.post("/run", response_model=SimulationResponse)
def run_simulation(
    payload: SimulationRequest,
    session: Session = Depends(get_session),
) -> SimulationResponse:
    _, result = run_simulation_for_request(session, payload)
    return SimulationResponse(**result)


@router.post("/suggest-links", response_model=SuggestLinksResponse)
def suggest_links(
    payload: SuggestLinksRequest,
    session: Session = Depends(get_session),
) -> SuggestLinksResponse:
    _, data = load_topology_dict(session, payload.topology_id)
    G = build_graph(data, extra_edges=[e.model_dump() for e in payload.extra_edges])
    rec = suggest_backup_links(G, k=payload.k)
    return SuggestLinksResponse(**rec)