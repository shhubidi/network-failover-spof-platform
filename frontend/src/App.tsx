import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ShieldAlert } from "lucide-react";
import { api, canonicalEdgeKey } from "./api/client";
import { TopologyCanvas } from "./components/TopologyCanvas";
import { ControlDrawer } from "./components/ControlDrawer";
import { MetricsBar } from "./components/MetricsBar";
import { BackupLinksPanel } from "./components/BackupLinksPanel";
import { SiteStatusTable } from "./components/SiteStatusTable";
import { ScenarioHistory } from "./components/ScenarioHistory";

import type {
  EdgePair,
  ExtraEdgeSpec,
  SimulationResponse,
  TopologyDetail,
  TopologySummary,
} from "./types/network";

export default function App() {
  const [apiOnline, setApiOnline] = useState(false);
  const [topologies, setTopologies] = useState<TopologySummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [topology, setTopology] = useState<TopologyDetail | null>(null);

  const [source, setSource] = useState("");
  const [target, setTarget] = useState("");
  const [failedNodes, setFailedNodes] = useState<string[]>([]);
  const [failedEdges, setFailedEdges] = useState<EdgePair[]>([]);
  const [failedSfg, setFailedSfg] = useState<string[]>([]);
  const [extraEdges, setExtraEdges] = useState<ExtraEdgeSpec[]>([]);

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
        setSource(detail.meta.default_source ?? detail.nodes[0]?.id ?? "");
        setTarget(
          detail.meta.default_target ??
          detail.nodes[detail.nodes.length - 1]?.id ??
          ""
        );
        setFailedNodes([]);
        setFailedEdges([]);
        setFailedSfg([]);
        setExtraEdges([]);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Load failed");
      }
    }
    loadTopo();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  useEffect(() => {
    if (!topology || !source || !target) return;
    let cancelled = false;
    async function run() {
      try {
        setError(null);
        const sim = await api.runSimulation({
          topology_id: topology!.id,
          source,
          target,
          failed_nodes: failedNodes,
          failed_edges: failedEdges,
          failed_sfg: failedSfg,
          extra_edges: extraEdges,
        });
        if (!cancelled) setSimulation(sim);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Simulation failed");
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [topology, source, target, failedNodes, failedEdges, failedSfg, extraEdges]);

  const toggleNode = useCallback((nodeId: string) => {
    setFailedNodes((prev) =>
      prev.includes(nodeId) ? prev.filter((n) => n !== nodeId) : [...prev, nodeId]
    );
  }, []);

  const toggleEdge = useCallback((u: string, v: string) => {
    const key = canonicalEdgeKey(u, v);
    setFailedEdges((prev) =>
      prev.some((e) => canonicalEdgeKey(e.u, e.v) === key)
        ? prev.filter((e) => canonicalEdgeKey(e.u, e.v) !== key)
        : [...prev, { u, v }]
    );
  }, []);

  const toggleSfg = useCallback((group: string) => {
    setFailedSfg((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]
    );
  }, []);

  const removeExtraEdge = useCallback((u: string, v: string) => {
    const key = canonicalEdgeKey(u, v);
    setExtraEdges((prev) => prev.filter((e) => canonicalEdgeKey(e.u, e.v) !== key));
  }, []);

  const addExtraEdge = useCallback((edge: ExtraEdgeSpec) => {
    const key = canonicalEdgeKey(edge.u, edge.v);
    setExtraEdges((prev) =>
      prev.some((e) => canonicalEdgeKey(e.u, e.v) === key) ? prev : [...prev, edge]
    );
  }, []);

  const handleResetTopologies = async () => {
    try {
      const list = await api.resetTopologies();
      setTopologies(list);
      if (selectedId) setTopology(await api.getTopology(selectedId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    }
  };
  const currentSimRequest = topology
    ? {
      topology_id: topology.id,
      source,
      target,
      failed_nodes: failedNodes,
      failed_edges: failedEdges,
      failed_sfg: failedSfg,
      extra_edges: extraEdges,
    }
    : null;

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
          >
            {topologies.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.node_count}N / {t.edge_count}E)
              </option>
            ))}
          </select>
          <button onClick={handleResetTopologies}>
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
            {topology && (
              <ControlDrawer
                topology={topology}
                source={source}
                target={target}
                onSourceChange={setSource}
                onTargetChange={setTarget}
                failedNodes={failedNodes}
                failedEdges={failedEdges}
                failedSfg={failedSfg}
                extraEdges={extraEdges}
                onToggleNode={toggleNode}
                onToggleEdge={toggleEdge}
                onToggleSfg={toggleSfg}
                onRemoveExtraEdge={removeExtraEdge}
                onApplyPreset={(p) => {
                  setSource(p.source);
                  setTarget(p.target);
                  setFailedNodes(p.failedNodes);
                  setFailedEdges(p.failedEdges);
                  setFailedSfg(p.failedSfg);
                }}
                onClearAll={() => {
                  setFailedNodes([]);
                  setFailedEdges([]);
                  setFailedSfg([]);
                  setExtraEdges([]);
                }}
              />
            )}
            {topology && (
              <BackupLinksPanel
                topologyId={topology.id}
                topologySlug={topology.slug}
                extraEdges={extraEdges}
                onAddEdge={addExtraEdge}
                onRemoveEdge={removeExtraEdge}
              />
            )}
            <h2>Click-to-Fail Canvas</h2>
            <p style={{ fontSize: "0.82rem", color: "var(--muted)", margin: 0 }}>
              Click any node or link on the graph to fail or restore it in real time.
            </p>
            {(failedNodes.length > 0 || failedEdges.length > 0) && (
              <button
                style={{ marginTop: 10, width: "100%" }}
                onClick={() => {
                  setFailedNodes([]);
                  setFailedEdges([]);
                }}
              >
                Restore All ({failedNodes.length} nodes, {failedEdges.length} links)
              </button>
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
          {simulation && <MetricsBar simulation={simulation} />}
          {topology && (
            <TopologyCanvas
              topology={topology}
              simulation={simulation}
              failedNodes={failedNodes}
              extraEdges={extraEdges}
              onToggleNode={toggleNode}
              onToggleEdge={toggleEdge}
            />
          )}
          {topology && simulation && (
            <SiteStatusTable
              simulation={simulation}
              requestPayload={{
                topology_id: topology.id,
                source,
                target,
                failed_nodes: failedNodes,
                failed_edges: failedEdges,
                failed_sfg: failedSfg,
                extra_edges: extraEdges,
              }}
            />
          )}
          {currentSimRequest && simulation && (
            <SiteStatusTable
              simulation={simulation}
              requestPayload={currentSimRequest}
            />
          )}
          {topology && (
            <ScenarioHistory
              topologyId={topology.id}
              currentRequest={{
                topology_id: topology.id,
                source,
                target,
                failed_nodes: failedNodes,
                failed_edges: failedEdges,
                failed_sfg: failedSfg,
                extra_edges: extraEdges,
              }}
              onLoadScenario={(sc) => {
                setSource(sc.source_node);
                setTarget(sc.target_node);
                setFailedNodes(sc.failed_nodes);
                setFailedEdges(sc.failed_edges);
                setFailedSfg(sc.failed_sfg);
                setExtraEdges(sc.extra_edges);
              }}
            />
          )}
        </section>
      </main>
    </div>
  );
}