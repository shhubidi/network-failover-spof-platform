import { useEffect, useState } from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { api, canonicalEdgeKey } from "../api/client";
import type { ExtraEdgeSpec, SuggestLinksResponse } from "../types/network";

interface Props {
  topologyId: number;
  topologySlug: string;
  extraEdges: ExtraEdgeSpec[];
  onAddEdge: (edge: ExtraEdgeSpec) => void;
  onRemoveEdge: (u: string, v: string) => void;
}

const CLASSIC_BACKUP: ExtraEdgeSpec = {
  u: "LSP-2",
  v: "RELAY-1",
  type: "R",
  cost: 10,
  capacity: "Medium",
  shared_fate_group: "MW-BACKUP",
};

export function BackupLinksPanel({
  topologyId,
  topologySlug,
  extraEdges,
  onAddEdge,
  onRemoveEdge,
}: Props) {
  const [data, setData] = useState<SuggestLinksResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await api.suggestLinks(topologyId, extraEdges, 2);
        if (!cancelled) setData(res);
      } catch {
        if (!cancelled) setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [topologyId, extraEdges]);

  const isApplied = (u: string, v: string) =>
    extraEdges.some((e) => canonicalEdgeKey(e.u, e.v) === canonicalEdgeKey(u, v));

  return (
    <div className="card">
      <h2 style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <Sparkles size={15} color="#facc15" />
        Backup Link Recommender
      </h2>

      {topologySlug === "starter-10-node" && (
        <div style={{ marginBottom: 10 }}>
          {isApplied(CLASSIC_BACKUP.u, CLASSIC_BACKUP.v) ? (
            <button
              className="danger"
              style={{ width: "100%", fontSize: "0.76rem" }}
              onClick={() => onRemoveEdge(CLASSIC_BACKUP.u, CLASSIC_BACKUP.v)}
            >
              <Trash2 size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              Remove Classic Link (LSP-2 -- RELAY-1)
            </button>
          ) : (
            <button
              className="primary"
              style={{ width: "100%", fontSize: "0.76rem" }}
              onClick={() => onAddEdge(CLASSIC_BACKUP)}
            >
              <Plus size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              Add Classic Link (LSP-2 -- RELAY-1, R cost 10)
            </button>
          )}
        </div>
      )}

      {loading && <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>Computing k-edge augmentation...</div>}

      {!loading && data && (
        <>
          <div style={{ fontSize: "0.76rem", color: "var(--muted)", marginBottom: 8 }}>
            Current SPOFs: <strong>{data.baseline_node_spof_count}N / {data.baseline_link_spof_count}L</strong>
            {" → "}
            After all suggestions: <strong>{data.after_all_node_spof_count}N / {data.after_all_link_spof_count}L</strong>
          </div>

          {data.suggestions.length === 0 ? (
            <div className="badge ok">2-Edge-Connected (No Link SPOFs remaining)</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {data.suggestions.map((s) => (
                <div
                  key={`${s.edge.u}-${s.edge.v}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    background: "#0f172a",
                    padding: "6px 8px",
                    borderRadius: 6,
                    border: "1px solid var(--border)",
                    fontSize: "0.76rem",
                  }}
                >
                  <div>
                    <strong>{s.edge.u} -- {s.edge.v}</strong>
                    <div style={{ color: "var(--muted)", fontSize: "0.7rem" }}>
                      -{s.node_spofs_eliminated}N / -{s.link_spofs_eliminated}L SPOFs · {s.edge.type}({s.edge.cost})
                    </div>
                  </div>
                  <button
                    style={{ fontSize: "0.72rem", padding: "4px 8px" }}
                    onClick={() => onAddEdge(s.edge)}
                  >
                    + Apply
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}