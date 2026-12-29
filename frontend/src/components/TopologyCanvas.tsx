import { useMemo } from "react";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { canonicalEdgeKey } from "../api/client";
import type {
  ExtraEdgeSpec,
  SimulationResponse,
  TopologyDetail,
} from "../types/network";
import { TelecomNode, type TelecomFlowNode } from "./TelecomNode";

const nodeTypes = { telecom: TelecomNode };

interface Props {
  topology: TopologyDetail;
  simulation: SimulationResponse | null;
  failedNodes: string[];
  extraEdges: ExtraEdgeSpec[];
  onToggleNode: (nodeId: string) => void;
  onToggleEdge: (u: string, v: string) => void;
}

export function TopologyCanvas({
  topology,
  simulation,
  failedNodes,
  extraEdges,
  onToggleNode,
  onToggleEdge,
}: Props) {
  const failedNodeSet = useMemo(() => new Set(failedNodes), [failedNodes]);

  const nodes = useMemo<TelecomFlowNode[]>(() => {
    const activePathSet = new Set(simulation?.active_path ?? []);
    const spofNodeSet = new Set(simulation?.base_node_spofs ?? topology.base_node_spofs);
    const statusByNode = new Map(
      (simulation?.site_rows ?? []).map((r) => [r.node, r.status])
    );

    return topology.nodes.map((n) => ({
      id: n.id,
      type: "telecom",
      position: { x: n.x * 1.65, y: n.y * 1.15 },
      data: {
        nodeId: n.id,
        label: n.label,
        role: n.role,
        tier: n.tier,
        status: statusByNode.get(n.id) ?? "Normal",
        isFailed: failedNodeSet.has(n.id),
        isOnActivePath: activePathSet.has(n.id),
        isSpof: spofNodeSet.has(n.id),
      },
    }));
  }, [topology, simulation, failedNodeSet]);

  const edges = useMemo<Edge[]>(() => {
    const activeEdgeSet = new Set(
      (simulation?.active_path_edges ?? []).map(([u, v]) => canonicalEdgeKey(u, v))
    );
    const failedEdgeSet = new Set(
      (simulation?.resolved_failed_edges ?? []).map(([u, v]) => canonicalEdgeKey(u, v))
    );
    const spofEdgeSet = new Set(
      (simulation?.base_link_spofs ?? topology.base_link_spofs).map(([u, v]) =>
        canonicalEdgeKey(u, v)
      )
    );
    const policyExcludedSet = new Set(
      (simulation?.policy_excluded_edges ?? []).map(([u, v]) =>
        canonicalEdgeKey(u, v)
      )
    );
    const extraKeySet = new Set(
      extraEdges.map((e) => canonicalEdgeKey(e.u, e.v))
    );

    const combined = [...topology.edges, ...extraEdges];
    return combined.map((e, idx) => {
      const key = canonicalEdgeKey(e.u, e.v);
      const isFailed =
        failedNodeSet.has(e.u) || failedNodeSet.has(e.v) || failedEdgeSet.has(key);
      const isActive = activeEdgeSet.has(key);
      const isBridge = spofEdgeSet.has(key);
      const isExtra = extraKeySet.has(key);
      const isPolicyExcluded = policyExcludedSet.has(key);

      let stroke = "#64748b";
      let strokeWidth = 2;
      let strokeDasharray: string | undefined;

      if (isFailed) {
        stroke = "#ef4444";
        strokeWidth = 2.5;
        strokeDasharray = "6 4";
      } else if (isActive) {
        stroke = "#22c55e";
        strokeWidth = 4.5;
      } else if (isPolicyExcluded) {
        stroke = "#a855f7";
        strokeWidth = 2.5;
        strokeDasharray = "4 4";
      } else if (isBridge) {
        stroke = "#facc15";
        strokeWidth = 3;
        strokeDasharray = "5 3";
      } else if (isExtra) {
        stroke = "#38bdf8";
        strokeWidth = 3;
        strokeDasharray = "4 2";
      }

      return {
        id: `${key}-${idx}`,
        source: e.u,
        target: e.v,
        animated: isActive,
        label: `${e.type}(${e.cost})${isPolicyExcluded ? " [VC-Only]" : ""}${isExtra ? " +BK" : ""}`,
        style: { stroke, strokeWidth, strokeDasharray, cursor: "pointer" },
        labelStyle: { fill: "#f1f5f9", fontSize: 11, fontWeight: 600 },
        labelBgStyle: { fill: "#0f172a", fillOpacity: 0.88 },
      };
    });
  }, [topology, simulation, failedNodeSet, extraEdges]);

  return (
    <>
      <div className="canvas-wrapper">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={(_evt, node) => onToggleNode(node.id)}
          onEdgeClick={(_evt, edge) => onToggleEdge(edge.source, edge.target)}
          fitView
          fitViewOptions={{ padding: 0.18 }}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#1e293b" gap={20} />
          <Controls />
          <MiniMap nodeColor="#2563eb" maskColor="rgba(11,17,32,0.75)" />
        </ReactFlow>
      </div>
      <div className="legend-bar">
        <span className="legend-item"><span className="swatch" style={{ background: "#16a34a" }} />Active Path</span>
        <span className="legend-item"><span className="swatch" style={{ background: "#2563eb" }} />Standby Online</span>
        <span className="legend-item"><span className="swatch" style={{ background: "#ea580c" }} />Local LSP Survival</span>
        <span className="legend-item"><span className="swatch" style={{ background: "#dc2626" }} />Failed / Isolated</span>
        <span className="legend-item"><span className="swatch" style={{ background: "#facc15" }} />Baseline SPOF (★ / Dashed)</span>
        <span className="legend-item"><span className="swatch" style={{ background: "#38bdf8" }} />Added Backup Link</span>
        <span className="legend-item"><span className="swatch" style={{ background: "#a855f7" }} />MPLS VC-Only (Policy Excluded)</span>
      </div>
    </>
  );
}