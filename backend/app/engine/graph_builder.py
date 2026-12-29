"""Graph construction and Shared-Fate Group (SFG) outage resolution."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import networkx as nx


def edge_key(u: str, v: str) -> tuple[str, str]:
    """Canonical undirected edge identifier."""
    return (u, v) if u <= v else (v, u)


def load_topology_file(path: str | Path) -> dict[str, Any]:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def build_graph(
    data: dict[str, Any],
    extra_edges: list[dict[str, Any]] | None = None,
) -> nx.Graph:
    """Build an undirected NetworkX graph from topology JSON + optional backup edges."""
    G = nx.Graph()
    for node in data["nodes"]:
        G.add_node(node["id"], **node)
    for edge in data["edges"]:
        G.add_edge(edge["u"], edge["v"], **edge)
    for edge in extra_edges or []:
        if not G.has_edge(edge["u"], edge["v"]):
            G.add_edge(edge["u"], edge["v"], **edge)
    return G


def list_shared_fate_groups(data: dict[str, Any]) -> list[str]:
    """Return sorted unique shared_fate_group identifiers present in the topology."""
    groups = {
        e["shared_fate_group"]
        for e in data.get("edges", [])
        if e.get("shared_fate_group")
    }
    return sorted(groups)


def resolve_shared_fate_edges(
    data: dict[str, Any],
    failed_sfg: list[str] | set[str] | None = None,
    extra_edges: list[dict[str, Any]] | None = None,
) -> set[tuple[str, str]]:
    """Expand failed shared_fate_group names into canonical (u, v) edge keys."""
    if not failed_sfg:
        return set()
    sfg_set = set(failed_sfg)
    affected: set[tuple[str, str]] = set()
    for edge in list(data.get("edges", [])) + list(extra_edges or []):
        if edge.get("shared_fate_group") in sfg_set:
            affected.add(edge_key(edge["u"], edge["v"]))
    return affected

def resolve_policy_excluded_edges(
    data: dict[str, Any],
    traffic_class: str = "general",
    extra_edges: list[dict[str, Any]] | None = None,
) -> set[tuple[str, str]]:
    """Return canonical edge keys excluded by traffic_class routing policy.

    Links tagged traffic_class='video_conferencing' (e.g. dedicated MPLS VC links)
    are excluded from general data routing and failover.
    """
    if traffic_class == "video_conferencing":
        return set()
    excluded: set[tuple[str, str]] = set()
    for edge in list(data.get("edges", [])) + list(extra_edges or []):
        if edge.get("traffic_class") == "video_conferencing":
            excluded.add(edge_key(edge["u"], edge["v"]))
    return excluded