import { useMemo } from "react";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { ExtraEdgeSpec, TopologyDetail } from "../types/network";
import { TelecomNode, type TelecomFlowNode } from "./TelecomNode";

const nodeTypes = { telecom: TelecomNode };

interface Props {
  topology: TopologyDetail;
  extraEdges: ExtraEdgeSpec[];
}

export function TopologyCanvas({ topology, extraEdges }: Props) {
  const nodes = useMemo<TelecomFlowNode[]>(
    () =>
      topology.nodes.map((n) => ({
        id: n.id,
        type: "telecom",
        position: { x: n.x * 1.65, y: n.y * 1.15 },
        data: {
          nodeId: n.id,
          label: n.label,
          role: n.role,
          tier: n.tier,
          status: "Normal",
          isFailed: false,
          isOnActivePath: false,
          isSpof: false,
        },
      })),
    [topology]
  );

  const edges = useMemo<Edge[]>(() => {
    const combined = [...topology.edges, ...extraEdges];
    return combined.map((e, idx) => ({
      id: `${e.u}--${e.v}-${idx}`,
      source: e.u,
      target: e.v,
      label: `${e.type} (${e.cost})`,
      style: { stroke: "#64748b", strokeWidth: 2 },
      labelStyle: { fill: "#e2e8f0", fontSize: 11, fontWeight: 600 },
      labelBgStyle: { fill: "#0f172a", fillOpacity: 0.85 },
    }));
  }, [topology, extraEdges]);

  return (
    <div className="canvas-wrapper">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#1e293b" gap={20} />
        <Controls />
        <MiniMap nodeColor="#2563eb" maskColor="rgba(11,17,32,0.75)" />
      </ReactFlow>
    </div>
  );
}