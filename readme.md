# Network Failover & SPOF Simulation Platform

A full-stack interactive telecom network resilience simulator for modeling multi-site topologies, detecting Single Points of Failure (SPOFs), simulating node/link/Shared-Fate Group (SFG) outages, evaluating weighted shortest-path failover with per-island VoIP survivability, and comparing saved scenarios for engineering reports.

> **Synthetic Data Disclaimer:** All site names, network links, routing costs, capacities, and shared-fate groups in this repository are **100% synthetic and anonymized** for academic and winter training simulation purposes. No live organizational infrastructure, IP addresses, or proprietary configurations are included.

---

## Architecture

- **Backend (`backend/`):** Python 3.13 · FastAPI · NetworkX · SQLModel · SQLite (`app.db`, PostgreSQL-ready via `DATABASE_URL`)
- **Frontend (`frontend/`):** React · TypeScript · Vite · `@xyflow/react` · `lucide-react`

```text
network-failover-spof-platform/
├── backend/
│   ├── data/                # Anonymized 10-node baseline & 16-node expanded presets
│   ├── app/
│   │   ├── engine/          # Pure NetworkX graph builder, SPOF detector, failover router
│   │   ├── routers/         # FastAPI endpoints: topologies, simulations, scenarios, exports
│   │   ├── models.py        # SQLModel tables (Topology, ScenarioRun)
│   │   └── schemas.py       # Pydantic API contracts
│   └── tests/               # Pytest unit + FastAPI integration test suite (12 tests)
└── frontend/
    └── src/
        ├── api/             # Typed REST client & CSV download helper
        ├── types/           # TypeScript domain models
        └── components/      # React Flow canvas, control drawer, KPI bar, tables, history

## Future Roadmap
- Cyber-Resilience & Blast-Radius Digital Twin layer (directed trust graphs, compromise mode, firewall-vs-failover conflict analysis)