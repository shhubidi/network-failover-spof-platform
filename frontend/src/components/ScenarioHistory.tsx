import { useCallback, useEffect, useState } from "react";
import { Download, GitCompare, Save, Trash2, Upload } from "lucide-react";
import { api } from "../api/client";
import type {
  ScenarioCompareItem,
  ScenarioSummary,
  SimulationRequest,
} from "../types/network";

interface Props {
  topologyId: number;
  currentRequest: SimulationRequest;
  onLoadScenario: (scenario: ScenarioSummary) => void;
}

export function ScenarioHistory({
  topologyId,
  currentRequest,
  onLoadScenario,
}: Props) {
  const [scenarios, setScenarios] = useState<ScenarioSummary[]>([]);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [comparison, setComparison] = useState<ScenarioCompareItem[]>([]);

  const refresh = useCallback(async () => {
    try {
      const list = await api.listScenarios(topologyId);
      setScenarios(list);
      setSelectedIds((prev) => prev.filter((id) => list.some((s) => s.id === id)));
    } catch {
      setScenarios([]);
    }
  }, [topologyId]);

  useEffect(() => {
    refresh();
    setComparison([]);
  }, [refresh]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await api.createScenario({
        ...currentRequest,
        name: name.trim(),
        notes: notes.trim() || null,
      });
      setName("");
      setNotes("");
      await refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save scenario");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.deleteScenario(id);
    setComparison((prev) => prev.filter((c) => c.id !== id));
    await refresh();
  };

  const toggleCompareId = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCompare = async () => {
    if (selectedIds.length < 2) return;
    try {
      const items = await api.compareScenarios(selectedIds);
      setComparison(items);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Compare failed");
    }
  };

  return (
    <div className="card">
      <h2>Saved Scenarios &amp; Side-by-Side Comparison (SQLite)</h2>

      <form
        onSubmit={handleSave}
        style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}
      >
        <input
          type="text"
          placeholder="Scenario name (e.g., Primary Fiber Cut)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ flex: "1 1 220px" }}
          required
        />
        <input
          type="text"
          placeholder="Optional notes for training report"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          style={{ flex: "1 1 200px" }}
        />
        <button className="primary" type="submit" disabled={saving || !name.trim()}>
          <Save size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
          {saving ? "Saving..." : "Save Current Run"}
        </button>
      </form>

      {scenarios.length === 0 ? (
        <p style={{ fontSize: "0.82rem", color: "var(--muted)", margin: 0 }}>
          No scenarios saved yet for this topology. Save 2 or more runs to compare them side by side.
        </p>
      ) : (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>
              Select 2+ saved runs to compare ({selectedIds.length} selected)
            </span>
            <button
              className="primary"
              disabled={selectedIds.length < 2}
              onClick={handleCompare}
            >
              <GitCompare size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
              Compare Selected
            </button>
          </div>

          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pick</th>
                  <th>Scenario</th>
                  <th>Flow</th>
                  <th>Status</th>
                  <th>Cost (Act/Base)</th>
                  <th>Isolated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {scenarios.map((sc) => (
                  <tr key={sc.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(sc.id)}
                        onChange={() => toggleCompareId(sc.id)}
                      />
                    </td>
                    <td>
                      <strong>{sc.name}</strong>
                      {sc.notes && (
                        <div style={{ fontSize: "0.72rem", color: "var(--muted)" }}>
                          {sc.notes}
                        </div>
                      )}
                    </td>
                    <td><code>{sc.source_node} → {sc.target_node}</code></td>
                    <td>{sc.summary.path_status}</td>
                    <td>
                      {sc.summary.active_cost ?? "ISOLATED"} / {sc.summary.base_cost ?? "N/A"}
                    </td>
                    <td>{sc.summary.isolated_count}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button
                        title="Load onto canvas"
                        style={{ marginRight: 4, padding: "4px 7px" }}
                        onClick={() => onLoadScenario(sc)}
                      >
                        <Upload size={13} />
                      </button>
                      <a
                        href={api.scenarioCsvUrl(sc.id)}
                        download
                        title="Download CSV"
                        style={{ marginRight: 4 }}
                      >
                        <button type="button" style={{ padding: "4px 7px" }}>
                          <Download size={13} /> CSV
                        </button>
                      </a>
                      <a
                        href={api.scenarioJsonUrl(sc.id)}
                        download
                        title="Download JSON"
                        style={{ marginRight: 4 }}
                      >
                        <button type="button" style={{ padding: "4px 7px" }}>JSON</button>
                      </a>
                      <button
                        className="danger"
                        title="Delete scenario"
                        style={{ padding: "4px 7px" }}
                        onClick={() => handleDelete(sc.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {comparison.length >= 2 && (
        <div style={{ marginTop: 16, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
          <h3>Side-by-Side Comparison ({comparison.length} Scenarios)</h3>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Outages (N/L/SFG)</th>
                  <th>Backup Links</th>
                  <th>Outcome</th>
                  <th>Active Cost</th>
                  <th>Baseline SPOFs (N/L)</th>
                  <th>Islands</th>
                  <th>Isolated</th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.failed_node_count} / {c.failed_edge_count} / {c.failed_sfg_count}</td>
                    <td>{c.backup_link_count}</td>
                    <td>{c.path_status}</td>
                    <td>{c.active_cost ?? "ISOLATED"}</td>
                    <td>{c.base_node_spof_count} / {c.base_link_spof_count}</td>
                    <td>{c.island_count}</td>
                    <td>{c.isolated_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}