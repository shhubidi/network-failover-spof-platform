"""Single Point of Failure (SPOF) detection and backup link recommendations."""
from __future__ import annotations

from typing import Any

import networkx as nx

from app.engine.graph_builder import edge_key


def detect_spofs(G: nx.Graph) -> tuple[list[str], list[tuple[str, str]]]:
    """Return sorted (node_spofs, link_spofs) for the given undirected graph."""
    node_spofs = sorted(nx.articulation_points(G)) if G.number_of_nodes() >= 3 else []
    link_spofs = sorted(edge_key(u, v) for u, v in nx.bridges(G))
    return node_spofs, link_spofs


def suggest_backup_links(
    G: nx.Graph,
    k: int = 2,
    default_type: str = "R",
    default_cost: int = 10,
    default_capacity: str = "Medium",
) -> dict[str, Any]:
    """Recommend minimum backup links via k-edge augmentation and quantify SPOF impact."""
    base_nodes, base_links = detect_spofs(G)
    if G.number_of_nodes() < 3 or (not base_nodes and not base_links):
        return {
            "baseline_node_spof_count": len(base_nodes),
            "baseline_link_spof_count": len(base_links),
            "after_all_node_spof_count": len(base_nodes),
            "after_all_link_spof_count": len(base_links),
            "suggestions": [],
        }

    raw_pairs = list(nx.k_edge_augmentation(G, k=k))
    suggestions: list[dict[str, Any]] = []
    combined_G = G.copy()

    for idx, (u, v) in enumerate(raw_pairs, start=1):
        cu, cv = edge_key(u, v)
        candidate = {
            "u": cu,
            "v": cv,
            "type": default_type,
            "cost": default_cost,
            "capacity": default_capacity,
            "shared_fate_group": f"BACKUP-AUG-{idx}",
        }
        # Measure individual impact of adding just this link
        test_G = G.copy()
        test_G.add_edge(cu, cv, **candidate)
        n_after, l_after = detect_spofs(test_G)

        combined_G.add_edge(cu, cv, **candidate)
        suggestions.append(
            {
                "edge": candidate,
                "node_spofs_eliminated": max(0, len(base_nodes) - len(n_after)),
                "link_spofs_eliminated": max(0, len(base_links) - len(l_after)),
                "remaining_node_spofs": n_after,
                "remaining_link_spofs": [list(e) for e in l_after],
            }
        )

    final_nodes, final_links = detect_spofs(combined_G)
    return {
        "baseline_node_spof_count": len(base_nodes),
        "baseline_link_spof_count": len(base_links),
        "after_all_node_spof_count": len(final_nodes),
        "after_all_link_spof_count": len(final_links),
        "suggestions": suggestions,
    }