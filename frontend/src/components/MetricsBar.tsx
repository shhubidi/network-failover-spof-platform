import type { SimulationResponse } from "../types/network";

interface Props {
  simulation: SimulationResponse;
}

export function MetricsBar({ simulation }: Props) {
  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Active Path Cost</div>
          <div className="kpi-value">
            {simulation.active_cost !== null ? simulation.active_cost : "ISOLATED"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Baseline Normal Cost</div>
          <div className="kpi-value">
            {simulation.base_cost !== null ? simulation.base_cost : "N/A"}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Baseline Node SPOFs</div>
          <div className="kpi-value" style={{ color: simulation.base_node_spofs.length ? "#facc15" : "#86efac" }}>
            {simulation.base_node_spofs.length}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Baseline Link SPOFs</div>
          <div className="kpi-value" style={{ color: simulation.base_link_spofs.length ? "#facc15" : "#86efac" }}>
            {simulation.base_link_spofs.length}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Isolated Sites</div>
          <div className="kpi-value" style={{ color: simulation.isolated_count ? "#f87171" : "#86efac" }}>
            {simulation.isolated_count}
          </div>
        </div>
      </div>

      <div className={`status-banner ${simulation.status_level}`}>
        <strong>{simulation.path_status}</strong>
        {simulation.active_path && (
          <span style={{ marginLeft: 8, fontFamily: "monospace" }}>
            ({simulation.active_path.join(" -> ")})
          </span>
        )}
      </div>
      {(simulation.active_active_shifts?.length ?? 0) > 0 && (
        <div
          className="status-banner warning"
          style={{ fontSize: "0.82rem", display: "flex", flexDirection: "column", gap: 4 }}
        >
          <strong>Active-Active Redundancy Shift Detected:</strong>
          {simulation.active_active_shifts!.map((s, idx) => (
            <div key={`${s.u}-${s.v}-${idx}`}>• {s.note}</div>
          ))}
        </div>
      )}

      <div className="card">
        <h3>Connected Islands ({simulation.islands.length}) &amp; VoIP Survival Controllers</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8 }}>
          {simulation.islands.map((isl, idx) => (
            <div
              key={idx}
              style={{
                background: "#0f172a",
                border: "1px solid var(--border)",
                borderRadius: 6,
                padding: "8px 10px",
                fontSize: "0.78rem",
              }}
            >
              <div style={{ fontWeight: 700 }}>
                Island {idx + 1}: {isl.mode}
              </div>
              <div style={{ color: "var(--muted)", marginTop: 2 }}>
                Controller: <code>{isl.controller ?? "None"}</code>
              </div>
              <div style={{ marginTop: 4, color: "#cbd5e1" }}>{isl.nodes.join(", ")}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}