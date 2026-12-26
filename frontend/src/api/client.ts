import type {
  ExtraEdgeSpec,
  ScenarioCompareItem,
  ScenarioDetail,
  ScenarioSummary,
  SimulationRequest,
  SimulationResponse,
  SuggestLinksResponse,
  TopologyDetail,
  TopologySummary,
} from "../types/network";

export const API_BASE =
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1";

export function canonicalEdgeKey(u: string, v: string): string {
  return u <= v ? `${u}--${v}` : `${v}--${u}`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export const api = {
  health: () => request<{ status: string }>("/health"),
  listTopologies: () => request<TopologySummary[]>("/topologies"),
  getTopology: (id: number) => request<TopologyDetail>(`/topologies/${id}`),
  resetTopologies: () =>
    request<TopologySummary[]>("/topologies/reset", { method: "POST" }),

  runSimulation: (payload: SimulationRequest) =>
    request<SimulationResponse>("/simulations/run", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  suggestLinks: (topology_id: number, extra_edges: ExtraEdgeSpec[] = [], k = 2) =>
    request<SuggestLinksResponse>("/simulations/suggest-links", {
      method: "POST",
      body: JSON.stringify({ topology_id, extra_edges, k }),
    }),

  listScenarios: (topologyId?: number) =>
    request<ScenarioSummary[]>(
      topologyId ? `/scenarios?topology_id=${topologyId}` : "/scenarios"
    ),

  createScenario: (
    payload: SimulationRequest & { name: string; notes?: string | null }
  ) =>
    request<ScenarioDetail>("/scenarios", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getScenario: (id: number) => request<ScenarioDetail>(`/scenarios/${id}`),

  deleteScenario: (id: number) =>
    request<void>(`/scenarios/${id}`, { method: "DELETE" }),

  compareScenarios: (scenario_ids: number[]) =>
    request<ScenarioCompareItem[]>("/scenarios/compare", {
      method: "POST",
      body: JSON.stringify({ scenario_ids }),
    }),

  scenarioCsvUrl: (id: number) => `${API_BASE}/exports/scenarios/${id}.csv`,
  scenarioJsonUrl: (id: number) => `${API_BASE}/exports/scenarios/${id}.json`,

  downloadLiveCsv: async (payload: SimulationRequest, filename = "failover_simulation.csv") => {
    const res = await fetch(`${API_BASE}/exports/simulation.csv`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`CSV export failed (${res.status})`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};