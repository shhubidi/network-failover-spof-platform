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
  let bg = "#2563eb";
  let border = "#93c5fd";

  if (data.isFailed) {
    bg = "#dc2626";
    border = "#fecaca";
  } else if (data.status.includes("Isolated")) {
    bg = "#991b1b";
    border = "#f87171";
  } else if (data.status === "Local LSP Only") {
    bg = "#ea580c";
    border = "#fed7aa";
  } else if (data.isOnActivePath) {
    bg = "#16a34a";
    border = "#bbf7d0";
  }

  const borderWidth = data.isSpof ? 4 : 2;
  if (data.isSpof && !data.isFailed) {
    border = "#facc15";
  }

  return (
    <div
      title={`${data.nodeId}${data.isSpof ? " [SPOF]" : ""} | Role: ${data.role} | Status: ${data.status}`}
      style={{
        minWidth: 152,
        padding: "8px 10px",
        borderRadius: 8,
        background: bg,
        border: `${borderWidth}px solid ${border}`,
        color: "#ffffff",
        textAlign: "center",
        fontSize: "0.78rem",
        cursor: "pointer",
        boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
      }}
    >
      <Handle type="target" position={Position.Top} style={{ opacity: 0.45 }} />
      <div style={{ fontWeight: 700, whiteSpace: "pre-line", lineHeight: 1.25 }}>
        {data.label}
        {data.isSpof ? " ★" : ""}
      </div>
      <div style={{ fontSize: "0.68rem", color: "#e2e8f0", marginTop: 4 }}>
        {data.isFailed ? "DOWN (Click to Restore)" : data.status}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0.45 }} />
    </div>
  );
}