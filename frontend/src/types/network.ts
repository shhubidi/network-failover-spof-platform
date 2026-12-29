export type TrafficClass = "general" | "video_conferencing";

export interface ActiveActiveShift {
  u: string;
  v: string;
  type: string;
  capacity: string;
  note: string;
}

export interface EdgePair {
  u: string;
  v: string;
}

export interface ExtraEdgeSpec {
  u: string;
  v: string;
  type: string;
  cost: number;
  capacity: string;
  shared_fate_group: string;
}

export interface TopologyNode {
  id: string;
  label: string;
  role: string;
  tier: number;
  x: number;
  y: number;
}

export interface TopologyEdge {
  u: string;
  v: string;
  type: string;
  cost: number;
  capacity: string;
  shared_fate_group: string;
  link_mode?: string;
  traffic_class?: string;
}

export interface TopologySummary {
  id: number;
  slug: string;
  name: string;
  description: string;
  is_default: boolean;
  node_count: number;
  edge_count: number;
}

export interface TopologyDetail extends TopologySummary {
  meta: Record<string, string>;
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  shared_fate_groups: string[];
  base_node_spofs: string[];
  base_link_spofs: [string, string][];
}

export interface SimulationRequest {
  topology_id: number;
  source?: string | null;
  target?: string | null;
  failed_nodes: string[];
  failed_edges: EdgePair[];
  failed_sfg: string[];
  extra_edges: ExtraEdgeSpec[];
  traffic_class?: TrafficClass;
}

export interface IslandInfo {
  nodes: string[];
  controller: string | null;
  mode: string;
}

export interface SiteStatusRow {
  node: string;
  role: string;
  status: string;
  controller: string | null;
  path: string[];
  cost: number | null;
}

export interface SimulationResponse {
  source: string;
  target: string;
  effective_source: string;
  traffic_class?: TrafficClass;
  base_path: string[] | null;
  base_cost: number | null;
  active_path: string[] | null;
  active_cost: number | null;
  active_path_edges: [string, string][];
  path_status: string;
  status_level: "success" | "warning" | "error";
  resolved_failed_edges: [string, string][];
  sfg_failed_edges: [string, string][];
  policy_excluded_edges?: [string, string][];
  active_active_shifts?: ActiveActiveShift[];
  base_node_spofs: string[];
  base_link_spofs: [string, string][];
  active_node_spofs: string[];
  active_link_spofs: [string, string][];
  islands: IslandInfo[];
  isolated_count: number;
  site_rows: SiteStatusRow[];
}

export interface LinkSuggestion {
  edge: ExtraEdgeSpec;
  node_spofs_eliminated: number;
  link_spofs_eliminated: number;
  remaining_node_spofs: string[];
  remaining_link_spofs: [string, string][];
}

export interface SuggestLinksResponse {
  baseline_node_spof_count: number;
  baseline_link_spof_count: number;
  after_all_node_spof_count: number;
  after_all_link_spof_count: number;
  suggestions: LinkSuggestion[];
}

export interface ScenarioSummary {
  id: number;
  topology_id: number;
  name: string;
  notes: string | null;
  source_node: string;
  target_node: string;
  failed_nodes: string[];
  failed_edges: EdgePair[];
  failed_sfg: string[];
  extra_edges: ExtraEdgeSpec[];
  summary: {
    path_status: string;
    status_level: "success" | "warning" | "error";
    base_cost: number | null;
    active_cost: number | null;
    base_node_spof_count: number;
    base_link_spof_count: number;
    isolated_count: number;
    island_count: number;
  };
  created_at: string;
}

export interface ScenarioDetail extends ScenarioSummary {
  result: SimulationResponse;
}

export interface ScenarioCompareItem {
  id: number;
  name: string;
  topology_id: number;
  source_node: string;
  target_node: string;
  failed_node_count: number;
  failed_edge_count: number;
  failed_sfg_count: number;
  backup_link_count: number;
  path_status: string;
  status_level: "success" | "warning" | "error";
  base_cost: number | null;
  active_cost: number | null;
  base_node_spof_count: number;
  base_link_spof_count: number;
  isolated_count: number;
  island_count: number;
  created_at: string;
}