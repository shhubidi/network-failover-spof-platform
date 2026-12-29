# Network Failover & SPOF Simulation Platform

A full-stack interactive telecom network resilience simulator built for modeling multi-site WAN and field topologies, detecting Single Points of Failure (SPOFs), simulating node/link/Shared-Fate Group (SFG) outages, enforcing traffic-class routing policies, and comparing failure scenarios for engineering reports.

> **Data & Scope Note:** The 10-node and 16-node presets are 100% synthetic/anonymized topologies. The 22-node **ONGC Nazira Infocom WAN & Field Network** topology models approved site-level architecture for academic/winter-training simulation using illustrative routing costs—no live IP addresses, credentials, or device configuration files are included.

---

## Architecture & Tech Stack

- **Backend (`backend/`):** Python 3.13 · FastAPI · NetworkX · SQLModel · SQLite (`app.db`, PostgreSQL-ready via `DATABASE_URL`) · Pytest
- **Frontend (`frontend/`):** React · TypeScript · Vite · `@xyflow/react` · `lucide-react`

```text
network-failover-spof-platform/
├── backend/
│   ├── data/
│   │   ├── topology_10_node.json    # 10-node, 13-edge anonymized baseline
│   │   ├── topology_16_node.json    # 16-node, 22-edge anonymized regional preset
│   │   └── topology_nazira_22.json  # 22-node, 31-edge ONGC Nazira WAN & field network
│   ├── app/
│   │   ├── engine/                  # Pure NetworkX graph builder, SPOF, policy & failover logic
│   │   ├── routers/                 # FastAPI endpoints: topologies, simulations, scenarios, exports
│   │   ├── models.py                # SQLModel tables (Topology, ScenarioRun)
│   │   ├── schemas.py               # Pydantic request/response contracts
│   │   └── seed.py                  # Startup & reset topology seeder
│   └── tests/                       # 19 automated pytest tests (engine, API, Nazira scenarios)
└── frontend/
    └── src/
        ├── api/                     # Typed REST client & live CSV export helper
        ├── types/                   # TypeScript domain contracts
        └── components/              # React Flow canvas, control drawer, KPI bar, tables, history
```
---

## Implemented Features

1. Multi-Topology Support (3 Seeded Presets):

    - 10-Node Anonymized Baseline (starter-10-node) — 4-tier telecom validation graph.

    - 16-Node Anonymized Regional (expanded-16-node) — Multi-corridor shared-trench topology.

    - 22-Node ONGC Nazira WAN & Field Network (ongc-nazira-22-node) — Dual active-active Juniper MX 480 cores, EX9208 campus L3 core, single perimeter firewall SPOF, dual-ISP internet edge (RailTel & PGCL), BWA radio field aggregation (LAKWA-SITES, GELEKI-SITES, RDS-FIELDS), Sivasagar ESS hub, and regional WAN offices.

2. SPOF Detection: Hopcroft–Tarjan articulation points (Node SPOFs) and bridges (Link SPOFs) highlighted in gold (★ / dashed edges) on the interactive React Flow canvas.

3. Weighted Failover & Per-Island VoIP Survivability: Dijkstra weighted shortest-path routing (weight="cost") paired with independent per-island VoIP controller failover (core_primary -> core_standby -> ess -> lsp -> Isolated).

4. Traffic-Class Policy Enforcement: Distinguishes general data from video_conferencing traffic—excluding dedicated MPLS VC links (e.g., 8 Mbps MPLS-RTEL to Delhi) from general data failover while visualizing them as dashed purple [VC-Only] links.

5. Active-Active Redundancy Shift Detection: Flags surviving active-active links absorbing 100% load when a peer link or router fails (e.g., Sivasagar shifting to 200 Mbps BWA Radio or ISP failover from RailTel to PGCL).

6. Interactive Click-to-Fail & Shared-Fate Groups (SFGs): Click any node or link on the canvas to fail/restore it, or toggle SFGs (UPS-BANK-A, UPS-BANK-B, BWA-POWER, WAN-BSNL, WAN-RAILTEL, WAN-PGCL, BWA-RADIO-NET) to model correlated outages.

7. Automated Backup Link Recommender: Uses nx.k_edge_augmentation(G, k=2) to suggest minimum redundant links with exact before/after SPOF reduction counts and one-click preview.

8. SQLite Persistence, Comparison & Report Exports: Save named outage runs, compare multiple scenarios side-by-side, and export per-site reachability tables as CSV or full snapshots as JSON.

## Local Setup & Runbook (Windows)
1. Backend (Terminal 1)

    ```cmd
    cd backend

    python3.13 -m venv .venv
    
    .venv\Scripts\activate.bat
    
    pip install -r requirements.txt
    
    uvicorn app.main:app --reload --port 8000
    ```


Health Check: http://127.0.0.1:8000/api/v1/health

Swagger API Docs: http://127.0.0.1:8000/docs

2. Frontend (Terminal 2)

    ```cmd
    cd frontend

    npm install
    
    npm run dev
    ```

Web UI: http://localhost:5173

3. Automated Test Suite (19 Tests)

    ```cmd
    
    cd backend
    
    .venv\Scripts\activate.bat
    
    pytest -v
    ```

## REST API Overview (/api/v1)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /health | Service liveness check |
| GET | /topologies | List all seeded topologies |
| GET | /topologies/{id} | Fetch nodes, edges, SFGs, and baseline SPOFs |
| POST | /topologies/reset | Re-seed default topologies into SQLite |
| POST | /simulations/run | Run outage simulation (nodes, edges, sfg, traffic_class, extra_edges) |
| POST | /simulations/suggest-links | Recommend minimum backup links via k_edge_augmentation |
| POST / GET / DELETE | /scenarios | Save, list, inspect, and delete scenario runs |
| POST | /scenarios/compare | Compare 2+ saved scenarios side-by-side |
| GET / POST | /exports/... | Download saved or live simulation reports as CSV / JSON |

## Future Scope: Cyber-Resilience & Blast-Radius Digital Twin

The modular backend/app/engine/ and backend/app/routers/ architecture is designed to support a Phase 2 Cyber-Resilience & Blast-Radius Digital Twin upgrade without refactoring the failover core:

- Directed Trust Graph (nx.DiGraph): Layer management, routing, and service trust relationships on top of the physical topology.

- Compromise Mode & Blast-Radius Analysis: Simulate a compromised edge or field node to compute lateral-movement attack paths and impacted zones.

- Firewall-vs-Failover Conflict Detection: Cross-check failover routing paths against perimeter firewall/ACL policies to flag backup routes that would be silently blocked or bypass security inspection during an outage.

- Database Upgrade: Swap SQLite to PostgreSQL via the existing DATABASE_URL environment variable for multi-user deployments.

