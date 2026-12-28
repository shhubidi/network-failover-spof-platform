import { Download } from "lucide-react";
import { api } from "../api/client";
import type { SimulationRequest, SimulationResponse } from "../types/network";

interface Props {
  simulation: SimulationResponse;
  requestPayload: SimulationRequest;
}

function statusClass(status: string): string {
  if (status === "Normal") return "ok";
  if (status === "DOWN" || status.includes("Isolated")) return "err";
  return "warn";
}

export function SiteStatusTable({ simulation, requestPayload }: Props) {
  const handleExportCsv = async () => {
    try {
      await api.downloadLiveCsv(
        requestPayload,
        `failover_${requestPayload.source ?? "src"}_to_${requestPayload.target ?? "tgt"}.csv`
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "CSV export failed");
    }
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Per-Site Reachability &amp; VoIP Failover Status</h2>
        <button className="primary" onClick={handleExportCsv}>
          <Download size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
          Download Live CSV (for Report)
        </button>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Node</th>
              <th>Role</th>
              <th>Status</th>
              <th>Active Controller</th>
              <th>Active Path</th>
              <th>Cost</th>
            </tr>
          </thead>
          <tbody>
            {simulation.site_rows.map((row) => (
              <tr key={row.node}>
                <td><strong>{row.node}</strong></td>
                <td><code>{row.role}</code></td>
                <td>
                  <span className={`badge ${statusClass(row.status)}`}>{row.status}</span>
                </td>
                <td>{row.controller ?? "None"}</td>
                <td style={{ fontFamily: "monospace", fontSize: "0.78rem" }}>
                  {row.path.length > 0 ? row.path.join(" -> ") : "Disconnected"}
                </td>
                <td>{row.cost !== null ? row.cost : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}