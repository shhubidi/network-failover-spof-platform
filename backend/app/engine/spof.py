"""Single Point of Failure (SPOF) detection using Hopcroft-Tarjan algorithms."""
from __future__ import annotations

import networkx as nx

from app.engine.graph_builder import edge_key


def detect_spofs(G: nx.Graph) -> tuple[list[str], list[tuple[str, str]]]:
    """Return sorted (node_spofs, link_spofs) for the given undirected graph."""
    node_spofs = sorted(nx.articulation_points(G)) if G.number_of_nodes() >= 3 else []
    link_spofs = sorted(edge_key(u, v) for u, v in nx.bridges(G))
    return node_spofs, link_spofs