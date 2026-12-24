"""SQLModel database tables for synthetic topologies and saved scenario runs."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import JSON, Column
from sqlmodel import Field, SQLModel


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Topology(SQLModel, table=True):
    __tablename__ = "topologies"

    id: int | None = Field(default=None, primary_key=True)
    slug: str = Field(index=True, unique=True)
    name: str
    description: str = ""
    is_default: bool = Field(default=False)
    meta_json: dict[str, Any] = Field(default_factory=dict, sa_column=Column(JSON))
    nodes_json: list[dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))
    edges_json: list[dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=utc_now)


class ScenarioRun(SQLModel, table=True):
    __tablename__ = "scenario_runs"

    id: int | None = Field(default=None, primary_key=True)
    topology_id: int = Field(foreign_key="topologies.id", index=True)
    name: str
    notes: str | None = None
    source_node: str
    target_node: str
    failed_nodes_json: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    failed_edges_json: list[dict[str, str]] = Field(default_factory=list, sa_column=Column(JSON))
    failed_sfg_json: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    extra_edges_json: list[dict[str, Any]] = Field(default_factory=list, sa_column=Column(JSON))
    summary_json: dict[str, Any] = Field(default_factory=dict, sa_column=Column(JSON))
    result_json: dict[str, Any] = Field(default_factory=dict, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=utc_now)