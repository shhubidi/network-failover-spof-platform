import { RotateCcw } from "lucide-react";
import type { EdgePair, TopologyDetail } from "../types/network";

export interface PresetConfig {
  label: string;
  source: string;
  target: string;
  failedNodes: string[];
  failedEdges: EdgePair[];
  failedSfg: string[];
}

const PRESETS_BY_SLUG: Record<string, PresetConfig[]> = {
  "starter-10-node": [
    {
      label: "Healthy Baseline",
      source: "CORE-1",
      target: "LSP-1",
      failedNodes: [],
      failedEdges: [],
      failedSfg: [],
    },
    {
      label: "1. Primary Fiber Cut (HUB-RTR -- OFC-MUX)",
      source: "CORE-1",
      target: "LSP-1",
      failedNodes: [],
      failedEdges: [{ u: "HUB-RTR", v: "OFC-MUX" }],
      failedSfg: [],
    },
    {
      label: "2. Field Fiber Cut (VSAT Fallback to LSP-2)",
      source: "CORE-1",
      target: "LSP-2",
      failedNodes: [],
      failedEdges: [{ u: "HUB-RTR", v: "LSP-2" }],
      failedSfg: [],
    },
    {
      label: "3. Primary VoIP Down (CORE-1 -> Hot-Standby)",
      source: "CORE-1",
      target: "LSP-1",
      failedNodes: ["CORE-1"],
      failedEdges: [],
      failedSfg: [],
    },
    {
      label: "4. Hub Router Down (ESS Split Island)",
      source: "CORE-1",
      target: "LSP-1",
      failedNodes: ["HUB-RTR"],
      failedEdges: [],
      failedSfg: [],
    },
    {
      label: "5. Dual Cut Isolating LSP-1 (Local LSP)",
      source: "CORE-1",
      target: "WELL-1",
      failedNodes: [],
      failedEdges: [
        { u: "OFC-MUX", v: "LSP-1" },
        { u: "ESS-HUB", v: "LSP-1" },
      ],
      failedSfg: [],
    },
    {
      label: "6. Bridge Cut (LSP-1 -- RELAY-1 Isolation)",
      source: "CORE-1",
      target: "WELL-1",
      failedNodes: [],
      failedEdges: [{ u: "LSP-1", v: "RELAY-1" }],
      failedSfg: [],
    },
  ],
  "expanded-16-node": [
    {
      label: "Healthy Baseline (CORE-1 -> WELL-3)",
      source: "CORE-1",
      target: "WELL-3",
      failedNodes: [],
      failedEdges: [],
      failedSfg: [],
    },
    {
      label: "West Trench Shared-Fate Cut (TRENCH-WEST)",
      source: "CORE-1",
      target: "WELL-1",
      failedNodes: [],
      failedEdges: [],
      failedSfg: ["TRENCH-WEST"],
    },
    {
      label: "South Trench Cut (Dual Hub Fiber Outage)",
      source: "CORE-1",
      target: "WELL-3",
      failedNodes: [],
      failedEdges: [],
      failedSfg: ["TRENCH-SOUTH"],
    },
    {
      label: "East Tower Isolation (LSP-3 -- RELAY-2)",
      source: "CORE-1",
      target: "RIG-4",
      failedNodes: [],
      failedEdges: [{ u: "LSP-3", v: "RELAY-2" }],
      failedSfg: [],
    },
  ],
};

interface Props {
  topology: TopologyDetail;
  source: string;
  target: string;
  onSourceChange: (val: string) => void;
  onTargetChange: (val: string) => void;
  onApplyPreset: (preset: PresetConfig) => void;
  onClearAll: () => void;
}

export function ControlDrawer({
  topology,
  source,
  target,
  onSourceChange,
  onTargetChange,
  onApplyPreset,
  onClearAll,
}: Props) {
  const presets = PRESETS_BY_SLUG[topology.slug] ?? [];

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>Simulation Controls</h2>
        <button onClick={onClearAll} title="Clear all failures & backup links">
          <RotateCcw size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
          Clear
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.8rem" }}>
          <span style={{ color: "var(--muted)" }}>Source Node</span>
          <select value={source} onChange={(e) => onSourceChange(e.target.value)}>
            {topology.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id} ({n.role})
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.8rem" }}>
          <span style={{ color: "var(--muted)" }}>Target Node</span>
          <select value={target} onChange={(e) => onTargetChange(e.target.value)}>
            {topology.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id} ({n.role})
              </option>
            ))}
          </select>
        </label>

        {presets.length > 0 && (
          <div style={{ marginTop: 4 }}>
            <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginBottom: 6 }}>
              Quick Scenario Presets
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {presets.map((p) => (
                <button
                  key={p.label}
                  style={{ textAlign: "left", fontSize: "0.78rem" }}
                  onClick={() => onApplyPreset(p)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}