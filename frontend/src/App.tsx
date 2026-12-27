import { useEffect, useState } from "react";
import { RefreshCw, ShieldAlert } from "lucide-react";
import { TopologyCanvas } from "./components/TopologyCanvas";
import { api } from "./api/client";
import type {
  SimulationResponse,
  TopologyDetail,
  TopologySummary,
} from "./types/network";

export default function App() {
  const [apiOnline, setApiOnline] = useState<boolean>(false);
  const [topologies, setTopologies] = useState<TopologySummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [topology, setTopology] = useState<TopologyDetail | null>(null);
  const [simulation, setSimulation] = useState<SimulationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      try {
        await api.health();
        setApiOnline(true);
        const list = await api.listTopologies();
        setTopologies(list);
        const def = list.find((t) => t.is_default) ?? list[0];
        if (def) setSelectedId(def.id);
      } catch (err) {
        setApiOnline(false);
        setError(err instanceof Error ? err.message : "Backend unreachable");
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (selectedId === null) return;
    let cancelled = false;
    async function loadTopo() {
      try {
        setError(null);
        const detail = await api.getTopology(selectedId!);
        if (cancelled) return;
        setTopology(detail);
        const sim = await api.runSimulation({
          topology_id: detail.id,
          source: detail.meta.default_source ?? detail.nodes[0]?.id,
          target: detail.meta.default_target ?? detail.nodes[detail.nodes.length - 1]?.id,
          failed_nodes: [],
          failed_edges: [],
          failed_sfg: [],
          extra_edges: [],
        });
        if (!cancelled) setSimulation(sim);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Load failed");
      }
    }
    loadTopo();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const handleResetTopologies = async () => {
    try {
      const list = await api.resetTopologies();
      setTopologies(list);
      if (selectedId) {
        const detail = await api.getTopology(selectedId);
        setTopology(detail);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-title">
          <h1>Network Failover &amp; SPOF Simulator</h1>
          <p>{topology?.meta.note ?? "100% synthetic telecom topology simulator"}</p>
        </div>
        <div className="topbar-controls">
          <select
            value={selectedId ?? ""}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            aria-label="Select Topology"
          >
            {topologies.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.node_count}N / {t.edge_count}E)
              </option>
            ))}
          </select>
          <button onClick={handleResetTopologies} title="Re-seed default synthetic topologies">
            <RefreshCw size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />
            Reset DB Seed
          </button>
          <span className={`badge ${apiOnline ? "ok" : "err"}`}>
            {apiOnline ? "API Online" : "API Offline"}
          </span>
        </div>
      </header>

      <main className="main-layout">
        <aside className="sidebar">
          <div className="card">
            <h2>Topology Overview</h2>
            {topology ? (
              <p style={{ fontSize: "0.84rem", color: "var(--muted)", margin: 0 }}>
                {topology.description}
              </p>
            ) : (
              <p style={{ fontSize: "0.84rem", color: "var(--muted)" }}>Loading topology...</p>
            )}
          </div>
        </aside>

        <section className="workspace">
          {error && (
            <div className="status-banner error">
              <ShieldAlert size={16} style={{ verticalAlign: "-3px", marginRight: 6 }} />
              {error}
            </div>
          )}
          {topology && (<TopologyCanvas topology={topology} simulation={simulation} failedNodes={[]} extraEdges={[]} /> )}
          <div className="card">
            <h2>Connected Backend Snapshot</h2>
            <p style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
              {simulation
                ? `${simulation.path_status} | Active Path: ${simulation.active_path?.join(" -> ") ?? "NONE"} | Baseline SPOFs: ${simulation.base_node_spofs.length} nodes, ${simulation.base_link_spofs.length} links`
                : "Waiting for simulation response..."}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}