"""Pydantic request/response contracts for the Failover & SPOF Simulator API."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, Field


class EdgePair(BaseModel):
    u: str
    v: str


class ExtraEdgeSpec(BaseModel):
    u: str
    v: str
    type: str = "R"
    cost: float = 10
    capacity: str = "Medium"
    shared_fate_group: str = "BACKUP-CUSTOM"


class TopologySummary(BaseModel):
    id: int
    slug: str
    name: str
    description: str
    is_default: bool
    node_count: int
    edge_count: int


class TopologyDetail(TopologySummary):
    meta: dict[str, Any]
    nodes: list[dict[str, Any]]
    edges: list[dict[str, Any]]
    shared_fate_groups: list[str]
    base_node_spofs: list[str]
    base_link_spofs: list[list[str]]


class SimulationRequest(BaseModel):
    topology_id: int
    source: str | None = None
    target: str | None = None
    failed_nodes: list[str] = Field(default_factory=list)
    failed_edges: list[EdgePair] = Field(default_factory=list)
    failed_sfg: list[str] = Field(default_factory=list)
    extra_edges: list[ExtraEdgeSpec] = Field(default_factory=list)
    traffic_class: Literal["general", "video_conferencing"] = "general"


class IslandInfo(BaseModel):
    nodes: list[str]
    controller: str | None
    mode: str


class SiteStatusRow(BaseModel):
    node: str
    role: str
    status: str
    controller: str | None
    path: list[str]
    cost: float | None

class ActiveActiveShift(BaseModel):
    u: str
    v: str
    type: str
    capacity: str
    note: str


class SimulationResponse(BaseModel):
    source: str
    target: str
    effective_source: str
    base_path: list[str] | None
    base_cost: float | None
    active_path: list[str] | None
    active_cost: float | None
    active_path_edges: list[list[str]]
    path_status: str
    status_level: str
    resolved_failed_edges: list[list[str]]
    sfg_failed_edges: list[list[str]]
    base_node_spofs: list[str]
    base_link_spofs: list[list[str]]
    active_node_spofs: list[str]
    active_link_spofs: list[list[str]]
    islands: list[IslandInfo]
    isolated_count: int
    site_rows: list[SiteStatusRow]
    traffic_class: str = "general"
    policy_excluded_edges: list[list[str]] = Field(default_factory=list)
    active_active_shifts: list[ActiveActiveShift] = Field(default_factory=list)


class SuggestLinksRequest(BaseModel):
    topology_id: int
    k: int = Field(default=2, ge=2, le=3)
    extra_edges: list[ExtraEdgeSpec] = Field(default_factory=list)


class LinkSuggestion(BaseModel):
    edge: dict[str, Any]
    node_spofs_eliminated: int
    link_spofs_eliminated: int
    remaining_node_spofs: list[str]
    remaining_link_spofs: list[list[str]]


class SuggestLinksResponse(BaseModel):
    baseline_node_spof_count: int
    baseline_link_spof_count: int
    after_all_node_spof_count: int
    after_all_link_spof_count: int
    suggestions: list[LinkSuggestion]


class ScenarioCreateRequest(SimulationRequest):
    name: str = Field(min_length=1, max_length=120)
    notes: str | None = Field(default=None, max_length=500)


class ScenarioSummary(BaseModel):
    id: int
    topology_id: int
    name: str
    notes: str | None
    source_node: str
    target_node: str
    failed_nodes: list[str]
    failed_edges: list[EdgePair]
    failed_sfg: list[str]
    extra_edges: list[dict[str, Any]]
    summary: dict[str, Any]
    created_at: datetime


class ScenarioDetail(ScenarioSummary):
    result: SimulationResponse


class ScenarioCompareRequest(BaseModel):
    scenario_ids: list[int] = Field(min_length=2)


class ScenarioCompareItem(BaseModel):
    id: int
    name: str
    topology_id: int
    source_node: str
    target_node: str
    failed_node_count: int
    failed_edge_count: int
    failed_sfg_count: int
    backup_link_count: int
    path_status: str
    status_level: str
    base_cost: float | None
    active_cost: float | None
    base_node_spof_count: int
    base_link_spof_count: int
    isolated_count: int
    island_count: int
    created_at: datetime