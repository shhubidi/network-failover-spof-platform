"""Scenario persistence (save, list, inspect, delete) and comparison endpoints."""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select

from app.database import get_session
from app.models import ScenarioRun
from app.routers.simulations import run_simulation_for_request
from app.schemas import (
    EdgePair,
    ScenarioCompareItem,
    ScenarioCompareRequest,
    ScenarioCreateRequest,
    ScenarioDetail,
    ScenarioSummary,
    SimulationResponse,
)

router = APIRouter(prefix="/api/v1/scenarios", tags=["Scenarios"])


def _build_summary(result: dict[str, Any]) -> dict[str, Any]:
    return {
        "path_status": result["path_status"],
        "status_level": result["status_level"],
        "base_cost": result["base_cost"],
        "active_cost": result["active_cost"],
        "base_node_spof_count": len(result["base_node_spofs"]),
        "base_link_spof_count": len(result["base_link_spofs"]),
        "isolated_count": result["isolated_count"],
        "island_count": len(result["islands"]),
        "traffic_class": result.get("traffic_class", "general"),
    }


def _to_summary(row: ScenarioRun) -> ScenarioSummary:
    return ScenarioSummary(
        id=row.id,  # type: ignore[arg-type]
        topology_id=row.topology_id,
        name=row.name,
        notes=row.notes,
        source_node=row.source_node,
        target_node=row.target_node,
        failed_nodes=row.failed_nodes_json,
        failed_edges=[EdgePair(**e) for e in row.failed_edges_json],
        failed_sfg=row.failed_sfg_json,
        extra_edges=row.extra_edges_json,
        summary=row.summary_json,
        created_at=row.created_at,
    )


@router.post("", response_model=ScenarioDetail, status_code=201)
def create_scenario(
    payload: ScenarioCreateRequest,
    session: Session = Depends(get_session),
) -> ScenarioDetail:
    _, result = run_simulation_for_request(session, payload)
    summary = _build_summary(result)

    record = ScenarioRun(
        topology_id=payload.topology_id,
        name=payload.name.strip(),
        notes=payload.notes,
        source_node=result["source"],
        target_node=result["target"],
        failed_nodes_json=payload.failed_nodes,
        failed_edges_json=[e.model_dump() for e in payload.failed_edges],
        failed_sfg_json=payload.failed_sfg,
        extra_edges_json=[e.model_dump() for e in payload.extra_edges],
        summary_json=summary,
        result_json=result,
    )
    session.add(record)
    session.commit()
    session.refresh(record)

    base = _to_summary(record)
    return ScenarioDetail(**base.model_dump(), result=SimulationResponse(**record.result_json))


@router.get("", response_model=list[ScenarioSummary])
def list_scenarios(
    topology_id: int | None = Query(default=None),
    session: Session = Depends(get_session),
) -> list[ScenarioSummary]:
    stmt = select(ScenarioRun).order_by(ScenarioRun.created_at.desc())
    if topology_id is not None:
        stmt = stmt.where(ScenarioRun.topology_id == topology_id)
    rows = session.exec(stmt).all()
    return [_to_summary(r) for r in rows]


@router.get("/{scenario_id}", response_model=ScenarioDetail)
def get_scenario(scenario_id: int, session: Session = Depends(get_session)) -> ScenarioDetail:
    row = session.get(ScenarioRun, scenario_id)
    if not row:
        raise HTTPException(status_code=404, detail=f"Scenario {scenario_id} not found")
    base = _to_summary(row)
    return ScenarioDetail(**base.model_dump(), result=SimulationResponse(**row.result_json))


@router.delete("/{scenario_id}", status_code=204)
def delete_scenario(scenario_id: int, session: Session = Depends(get_session)) -> None:
    row = session.get(ScenarioRun, scenario_id)
    if not row:
        raise HTTPException(status_code=404, detail=f"Scenario {scenario_id} not found")
    session.delete(row)
    session.commit()


@router.post("/compare", response_model=list[ScenarioCompareItem])
def compare_scenarios(
    payload: ScenarioCompareRequest,
    session: Session = Depends(get_session),
) -> list[ScenarioCompareItem]:
    rows = session.exec(
        select(ScenarioRun).where(ScenarioRun.id.in_(payload.scenario_ids))  # type: ignore[union-attr]
    ).all()
    by_id = {r.id: r for r in rows}
    missing = [sid for sid in payload.scenario_ids if sid not in by_id]
    if missing:
        raise HTTPException(status_code=404, detail=f"Scenarios not found: {missing}")

    items: list[ScenarioCompareItem] = []
    for sid in payload.scenario_ids:
        r = by_id[sid]
        s = r.summary_json
        items.append(
            ScenarioCompareItem(
                id=r.id,  # type: ignore[arg-type]
                name=r.name,
                topology_id=r.topology_id,
                source_node=r.source_node,
                target_node=r.target_node,
                failed_node_count=len(r.failed_nodes_json),
                failed_edge_count=len(r.failed_edges_json),
                failed_sfg_count=len(r.failed_sfg_json),
                backup_link_count=len(r.extra_edges_json),
                path_status=s.get("path_status", ""),
                status_level=s.get("status_level", "error"),
                base_cost=s.get("base_cost"),
                active_cost=s.get("active_cost"),
                base_node_spof_count=s.get("base_node_spof_count", 0),
                base_link_spof_count=s.get("base_link_spof_count", 0),
                isolated_count=s.get("isolated_count", 0),
                island_count=s.get("island_count", 0),
                created_at=r.created_at,
            )
        )
    return items