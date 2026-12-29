import { RotateCcw, Zap } from "lucide-react";
import type {
  EdgePair,
  ExtraEdgeSpec,
  TopologyDetail,
  TrafficClass,
} from "../types/network";

export interface PresetConfig {
  label: string;
  source: string;
  target: string;
  failedNodes: string[];
  failedEdges: EdgePair[];
  failedSfg: string[];
  trafficClass?: TrafficClass;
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
  "ongc-nazira-22-node": [
    {
      label: "1. Healthy Baseline (MX480-1 -> SIVASAGAR)",
      source: "NAZIRA-MX480-1",
      target: "SIVASAGAR",
      failedNodes: [],
      failedEdges: [],
      failedSfg: [],
      trafficClass: "general",
    },
    {
      label: "2. Core Router Malfunction (MX480-1 Down -> HA Takeover)",
      source: "NAZIRA-MX480-1",
      target: "SIVASAGAR",
      failedNodes: ["NAZIRA-MX480-1"],
      failedEdges: [],
      failedSfg: [],
      trafficClass: "general",
    },
    {
      label: "3. Sivasagar LL Cut (Active-Active Shift to 200M BWA)",
      source: "NAZIRA-MX480-1",
      target: "SIVASAGAR",
      failedNodes: [],
      failedEdges: [{ u: "NAZIRA-MX480-1", v: "SIVASAGAR" }],
      failedSfg: [],
      trafficClass: "general",
    },
    {
      label: "4. Single Firewall SPOF Failure (Internet Isolated)",
      source: "NAZIRA-MX480-1",
      target: "INTERNET-CLOUD",
      failedNodes: ["NAZIRA-FIREWALL"],
      failedEdges: [],
      failedSfg: [],
      trafficClass: "general",
    },
    {
      label: "5. Dual-ISP Failover (RailTel Down -> 100% PGCL)",
      source: "NAZIRA-MX480-1",
      target: "INTERNET-CLOUD",
      failedNodes: ["ISP-RAILTEL"],
      failedEdges: [],
      failedSfg: [],
      trafficClass: "general",
    },
    {
      label: "6. BWA-L3 Malfunction (Field Sites -> Local LSP Only)",
      source: "NAZIRA-MX480-1",
      target: "LAKWA-SITES",
      failedNodes: ["BWA-L3"],
      failedEdges: [],
      failedSfg: [],
      trafficClass: "general",
    },
    {
      label: "7. Delhi LL Cut (MPLS VC-Only Policy Enforced)",
      source: "NAZIRA-MX480-1",
      target: "DELHI",
      failedNodes: [],
      failedEdges: [{ u: "NAZIRA-MX480-1", v: "DELHI" }],
      failedSfg: [],
      trafficClass: "general",
    },
  ],
};

interface Props {
  topology: TopologyDetail;
  source: string;
  target: string;
  failedNodes: string[];
  failedEdges: EdgePair[];
  failedSfg: string[];
  extraEdges: ExtraEdgeSpec[];
  trafficClass: TrafficClass;
  onSourceChange: (val: string) => void;
  onTargetChange: (val: string) => void;
  onToggleNode: (nodeId: string) => void;
  onToggleEdge: (u: string, v: string) => void;
  onToggleSfg: (group: string) => void;
  onRemoveExtraEdge: (u: string, v: string) => void;
  onApplyPreset: (preset: PresetConfig) => void;
  onClearAll: () => void;
  onTrafficClassChange: (val: TrafficClass) => void;
}

export function ControlDrawer({
  topology,
  source,
  target,
  failedNodes,
  failedEdges,
  failedSfg,
  extraEdges,
  trafficClass,
  onSourceChange,
  onTargetChange,
  onToggleNode,
  onToggleEdge,
  onToggleSfg,
  onRemoveExtraEdge,
  onApplyPreset,
  onClearAll,
  onTrafficClassChange,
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

        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.8rem" }}>
          <span style={{ color: "var(--muted)" }}>Traffic Class Policy</span>
          <select
            value={trafficClass}
            onChange={(e) => onTrafficClassChange(e.target.value as TrafficClass)}
          >
            <option value="general">General Data (MPLS VC-Only Excluded)</option>
            <option value="video_conferencing">Video Conferencing (MPLS Allowed)</option>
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

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10 }}>
          <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginBottom: 6 }}>
            <Zap size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
            Shared-Fate Group (SFG) Outages
          </div>
          <div className="chip-list">
            {topology.shared_fate_groups.map((grp) => {
              const count = topology.edges.filter((e) => e.shared_fate_group === grp).length;
              const active = failedSfg.includes(grp);
              return (
                <button
                  key={grp}
                  className={active ? "danger" : ""}
                  style={{ fontSize: "0.72rem", padding: "3px 8px" }}
                  onClick={() => onToggleSfg(grp)}
                >
                  {grp} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {(failedNodes.length > 0 || failedEdges.length > 0 || extraEdges.length > 0) && (
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10 }}>
            <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
              Active Overrides (click × to restore)
            </div>
            <div className="chip-list">
              {failedNodes.map((n) => (
                <span key={n} className="chip active-fail">
                  Node: {n}
                  <button onClick={() => onToggleNode(n)}>×</button>
                </span>
              ))}
              {failedEdges.map((e) => (
                <span key={`${e.u}-${e.v}`} className="chip active-fail">
                  Link: {e.u}–{e.v}
                  <button onClick={() => onToggleEdge(e.u, e.v)}>×</button>
                </span>
              ))}
              {extraEdges.map((e) => (
                <span key={`bk-${e.u}-${e.v}`} className="chip">
                  +Backup: {e.u}–{e.v}
                  <button onClick={() => onRemoveExtraEdge(e.u, e.v)}>×</button>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}