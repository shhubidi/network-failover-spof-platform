import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";

export interface TelecomNodeData extends Record<string, unknown> {
  nodeId: string;
  label: string;
  role: string;
  tier: number;
  status: string;
  isFailed: boolean;
  isOnActivePath: boolean;
  isSpof: boolean;
}

export type TelecomFlowNode = Node<TelecomNodeData, "telecom">;

export function TelecomNode({ data }: NodeProps<TelecomFlowNode>) {
  return (
    <div
      style={{
        minWidth: 145,
        padding: "8px 10px",
        borderRadius: 8,
        background: "#1e3a8a",
        border: "2px solid #93c5fd",
        color: "#ffffff",
        textAlign: "center",
        fontSize: "0.78rem",
        boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
      }}
    >
      <Handle type="target" position={Position.Top} style={{ opacity: 0.4 }} />
      <div style={{ fontWeight: 700, whiteSpace: "pre-line", lineHeight: 1.25 }}>
        {data.label}
      </div>
      <div style={{ fontSize: "0.68rem", color: "#cbd5e1", marginTop: 4 }}>
        T{data.tier} · {data.role}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0.4 }} />
    </div>
  );
}