# Network Failover & SPOF Simulation Platform

A full-stack interactive network resilience simulator for modeling multi-site telecom topologies, detecting Single Points of Failure (SPOFs), simulating node/link/shared-fate outages, and evaluating weighted shortest-path and per-island VoIP controller failover.

> **Disclaimer:** All site names, links, routing costs, capacities, and shared-fate groups in this repository are **100% synthetic and anonymized** for academic and training simulation purposes. No live infrastructure or proprietary configuration data is included.

## Planned Architecture
- **Backend:** Python, FastAPI, NetworkX, SQLModel, SQLite (`app.db`)
- **Frontend:** React, TypeScript, Vite, `@xyflow/react`

## Core Capabilities (In Progress)
- Articulation point (Node SPOF) and bridge (Link SPOF) detection
- Weighted Dijkstra failover routing and independent per-island VoIP survival priority (`core_primary -> core_standby -> ess -> lsp -> Isolated`)
- Shared-Fate Group (SFG) cascading outage simulation
- Minimum backup link recommendations (`k_edge_augmentation`)
- SQLite scenario persistence, side-by-side comparison, and CSV/JSON report export

## Future Roadmap
- Cyber-Resilience & Blast-Radius Digital Twin layer (directed trust graphs, compromise mode, firewall-vs-failover conflict analysis)