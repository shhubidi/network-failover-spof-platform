"""Report-ready CSV and JSON export endpoints for saved and live simulations."""
from __future__ import annotations

import csv
import io
import json
import re
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlmodel import Session

from app.database import get_session
from app.models import ScenarioRun
from app.routers.simulations import run_simulation_for_request
from app.schemas import SimulationRequest

router = APIRouter(prefix="/api/v1/exports", tags=["Exports"])


def _safe_filename(name: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "_", name.strip()).strip("_")
    return cleaned or "scenario"


def _site_rows_to_csv(site_rows: list[dict[str, Any]]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Node", "Role", "Status", "Controller", "Path", "Cost"])
    for row in site_rows:
        path_str = " -> ".join(row["path"]) if row.get("path") else "Disconnected"
        writer.writerow(
            [
                row["node"],
                row["role"],
                row["status"],
                row["controller"] or "None",
                path_str,
                "" if row["cost"] is None else row["cost"],
            ]
        )
    return buf.getvalue()


@router.get("/scenarios/{scenario_id}.csv")
def export_scenario_csv(scenario_id: int, session: Session = Depends(get_session)) -> Response:
    row = session.get(ScenarioRun, scenario_id)
    if not row:
        raise HTTPException(status_code=404, detail=f"Scenario {scenario_id} not found")
    csv_text = _site_rows_to_csv(row.result_json.get("site_rows", []))
    filename = f"{_safe_filename(row.name)}.csv"
    return Response(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/scenarios/{scenario_id}.json")
def export_scenario_json(scenario_id: int, session: Session = Depends(get_session)) -> Response:
    row = session.get(ScenarioRun, scenario_id)
    if not row:
        raise HTTPException(status_code=404, detail=f"Scenario {scenario_id} not found")
    payload = {
        "id": row.id,
        "name": row.name,
        "notes": row.notes,
        "topology_id": row.topology_id,
        "source_node": row.source_node,
        "target_node": row.target_node,
        "failed_nodes": row.failed_nodes_json,
        "failed_edges": row.failed_edges_json,
        "failed_sfg": row.failed_sfg_json,
        "extra_edges": row.extra_edges_json,
        "summary": row.summary_json,
        "result": row.result_json,
        "created_at": row.created_at.isoformat(),
    }
    filename = f"{_safe_filename(row.name)}.json"
    return Response(
        content=json.dumps(payload, indent=2),
        media_type="application/json; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/simulation.csv")
def export_live_simulation_csv(
    payload: SimulationRequest,
    session: Session = Depends(get_session),
) -> Response:
    _, result = run_simulation_for_request(session, payload)
    csv_text = _site_rows_to_csv(result.get("site_rows", []))
    return Response(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="failover_simulation.csv"'},
    )