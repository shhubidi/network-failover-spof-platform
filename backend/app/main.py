"""FastAPI application entrypoint for the Network Failover & SPOF Platform."""
from __future__ import annotations

from app.routers import exports, scenarios, simulations, topologies

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session

from app.config import CORS_ORIGINS
from app.database import create_db_and_tables, engine
from app.seed import seed_topologies


@asynccontextmanager
async def lifespan(_app: FastAPI):
    create_db_and_tables()
    with Session(engine) as session:
        seed_topologies(session, reset=False)
    yield


app = FastAPI(
    title="Network Failover & SPOF Simulation Platform",
    version="0.1.0",
    description="Anonymized multi-site telecom failover routing, SPOF detection, and scenario comparison API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(topologies.router)
app.include_router(simulations.router)
app.include_router(scenarios.router)
app.include_router(exports.router)

@app.get("/api/v1/health", tags=["System"])
def health_check() -> dict[str, str]:
    return {"status": "ok"}