"""Core failover routing and per-island VoIP survivability simulator."""
from __future__ import annotations

from typing import Any

import networkx as nx

from app.engine.graph_builder import (
    build_graph,
    edge_key,
    resolve_shared_fate_edges,
)
from app.engine.spof import detect_spofs

# VoIP controller priority inside each connected island (highest -> lowest)
PRIORITY_ROLES: list[tuple[str, str]] = [
    ("core_primary", "Primary Active"),
    ("core_standby", "Hot-Standby"),
    ("ess", "ESS Takeover"),
    ("lsp", "Local LSP Only"),
]


def _island_controller(G: nx.Graph, component: set[str]) -> tuple[str | None, str]:
    for role_key, mode_label in PRIORITY_ROLES:
        candidates = sorted(n for n in component if G.nodes[n].get("role") == role_key)
        if candidates:
            return candidates[0], mode_label
    return None, "Isolated (No Survival Server)"


def simulate(
    data: dict[str, Any],
    failed_nodes: list[str] | set[str] | None = None,
    failed_edges: list[tuple[str, str]] | None = None,
    failed_sfg: list[str] | set[str] | None = None,
    source: str = "CORE-1",
    target: str = "LSP-1",
    extra_edges: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Simulate node, link, and shared-fate outages with per-island VoIP failover."""
    failed_n = set(failed_nodes or [])
    direct_failed_e = {edge_key(u, v) for u, v in (failed_edges or [])}
    sfg_failed_e = resolve_shared_fate_edges(data, failed_sfg, extra_edges=extra_edges)
    all_failed_e = direct_failed_e | sfg_failed_e

    base_G = build_graph(data, extra_edges=extra_edges)
    base_node_spofs, base_link_spofs = detect_spofs(base_G)

    active_G = base_G.copy()
    active_G.remove_nodes_from([n for n in failed_n if active_G.has_node(n)])
    active_G.remove_edges_from([e for e in all_failed_e if active_G.has_edge(*e)])

    # Resolve surviving VoIP controller independently per connected island
    node_to_ctrl: dict[str, tuple[str | None, str]] = {}
    islands: list[dict[str, Any]] = []
    for comp in sorted(nx.connected_components(active_G), key=len, reverse=True):
        ctrl, mode = _island_controller(active_G, comp)
        islands.append({"nodes": sorted(comp), "controller": ctrl, "mode": mode})
        for n in comp:
            node_to_ctrl[n] = (ctrl, mode)

    # Healthy baseline weighted shortest path (Dijkstra)
    base_path, base_cost = None, None
    if base_G.has_node(source) and base_G.has_node(target) and nx.has_path(base_G, source, target):
        base_path = nx.shortest_path(base_G, source, target, weight="cost")
        base_cost = nx.shortest_path_length(base_G, source, target, weight="cost")

    # Active path after outages
    active_path, active_cost, effective_src, status_level = None, None, source, "error"
    if target in failed_n:
        path_status = f"Target {target} is DOWN"
    elif (
        source not in failed_n
        and active_G.has_node(source)
        and active_G.has_node(target)
        and nx.has_path(active_G, source, target)
    ):
        active_path = nx.shortest_path(active_G, source, target, weight="cost")
        active_cost = nx.shortest_path_length(active_G, source, target, weight="cost")
        if active_path == base_path:
            path_status = "Normal (Primary Path)"
            status_level = "success"
        else:
            path_status = "Failover (Backup Path Active)"
            status_level = "warning"
    else:
        tgt_ctrl, tgt_mode = node_to_ctrl.get(target, (None, "Isolated (No Survival Server)"))
        if tgt_ctrl is not None and active_G.has_node(target) and nx.has_path(active_G, tgt_ctrl, target):
            effective_src = tgt_ctrl
            active_path = nx.shortest_path(active_G, tgt_ctrl, target, weight="cost")
            active_cost = nx.shortest_path_length(active_G, tgt_ctrl, target, weight="cost")
            reason = f"{source} DOWN" if source in failed_n else f"{source} unreachable"
            path_status = f"{reason} -> {tgt_mode} ({tgt_ctrl})"
            status_level = "warning"
        else:
            path_status = f"Isolated — No path from {source} and no survival server"

    active_path_edges = (
        [list(edge_key(active_path[i], active_path[i + 1])) for i in range(len(active_path) - 1)]
        if active_path and len(active_path) > 1
        else []
    )

    primary_candidates = [n["id"] for n in data["nodes"] if n["role"] == "core_primary"]
    primary_id = primary_candidates[0] if primary_candidates else source

    site_rows: list[dict[str, Any]] = []
    isolated_count = 0
    for n in data["nodes"]:
        nid = n["id"]
        if nid in failed_n:
            site_rows.append(
                {"node": nid, "role": n["role"], "status": "DOWN", "controller": None, "path": [], "cost": None}
            )
            continue
        ctrl, mode = node_to_ctrl[nid]
        if ctrl is None:
            isolated_count += 1
            site_rows.append(
                {"node": nid, "role": n["role"], "status": mode, "controller": None, "path": [], "cost": None}
            )
            continue
        p = nx.shortest_path(active_G, ctrl, nid, weight="cost")
        c = nx.shortest_path_length(active_G, ctrl, nid, weight="cost")
        norm_p = (
            nx.shortest_path(base_G, primary_id, nid, weight="cost")
            if base_G.has_node(primary_id) and nx.has_path(base_G, primary_id, nid)
            else None
        )
        if ctrl == primary_id and p == norm_p:
            status = "Normal"
        elif mode == "Primary Active":
            status = "Rerouted (Backup Path)"
        else:
            status = mode
        site_rows.append(
            {
                "node": nid,
                "role": n["role"],
                "status": status,
                "controller": ctrl,
                "path": p,
                "cost": c,
            }
        )

    active_node_spofs, active_link_spofs = detect_spofs(active_G)

    return {
        "source": source,
        "target": target,
        "effective_source": effective_src,
        "base_path": base_path,
        "base_cost": base_cost,
        "active_path": active_path,
        "active_cost": active_cost,
        "active_path_edges": active_path_edges,
        "path_status": path_status,
        "status_level": status_level,
        "resolved_failed_edges": [list(e) for e in sorted(all_failed_e)],
        "sfg_failed_edges": [list(e) for e in sorted(sfg_failed_e)],
        "base_node_spofs": base_node_spofs,
        "base_link_spofs": [list(e) for e in base_link_spofs],
        "active_node_spofs": active_node_spofs,
        "active_link_spofs": [list(e) for e in active_link_spofs],
        "islands": islands,
        "isolated_count": isolated_count,
        "site_rows": site_rows,
    }