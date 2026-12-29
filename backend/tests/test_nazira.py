"""Tests for the 22-node ONGC Nazira Infocom WAN & Field Network topology."""
from pathlib import Path

from app.engine import load_topology_file, simulate

NAZIRA_PATH = Path(__file__).resolve().parents[1] / "data" / "topology_nazira_22.json"


def _nazira():
    return load_topology_file(NAZIRA_PATH)


def test_nazira_healthy_baseline():
    res = simulate(_nazira(), source="NAZIRA-MX480-1", target="SIVASAGAR")
    assert res["status_level"] == "success"
    assert res["active_path"] == ["NAZIRA-MX480-1", "SIVASAGAR"]
    assert res["active_cost"] == 2
    assert ["DELHI", "NAZIRA-MX480-2"] in res["policy_excluded_edges"]
    assert "NAZIRA-FIREWALL" in res["base_node_spofs"]
    assert "BWA-L3" in res["base_node_spofs"]
    assert "NAZIRA-MX480-2" not in res["base_node_spofs"]


def test_nazira_core_router_malfunction_ha_and_vadodara_isolation():
    res = simulate(
        _nazira(),
        failed_nodes=["NAZIRA-MX480-1"],
        source="NAZIRA-MX480-1",
        target="SIVASAGAR",
    )
    assert res["effective_source"] == "NAZIRA-MX480-2"
    assert "Hot-Standby" in res["path_status"]
    assert res["active_path"] == ["NAZIRA-MX480-2", "SIVASAGAR"]
    assert res["active_cost"] == 4

    by_node = {r["node"]: r["status"] for r in res["site_rows"]}
    assert "Isolated" in by_node["VADODARA"]
    # Under general traffic, DELHI's surviving MPLS link is VC-only so DELHI is isolated too
    assert "Isolated" in by_node["DELHI"]


def test_nazira_sivasagar_ll_cut_active_active_bwa_shift():
    res = simulate(
        _nazira(),
        failed_edges=[("NAZIRA-MX480-1", "SIVASAGAR")],
        source="NAZIRA-MX480-1",
        target="SIVASAGAR",
    )
    assert res["status_level"] == "warning"
    assert res["active_path"] == ["NAZIRA-MX480-1", "NAZIRA-MX480-2", "SIVASAGAR"]
    assert res["active_cost"] == 5
    shifted_pairs = {(s["u"], s["v"]) for s in res["active_active_shifts"]}
    assert ("NAZIRA-MX480-2", "SIVASAGAR") in shifted_pairs


def test_nazira_single_firewall_spof_isolates_internet():
    res = simulate(
        _nazira(),
        failed_nodes=["NAZIRA-FIREWALL"],
        source="NAZIRA-MX480-1",
        target="INTERNET-CLOUD",
    )
    assert res["status_level"] == "error"
    assert res["active_path"] is None
    assert res["isolated_count"] == 5


def test_nazira_dual_isp_failover_to_pgcl():
    res = simulate(
        _nazira(),
        failed_nodes=["ISP-RAILTEL"],
        source="NAZIRA-MX480-1",
        target="INTERNET-CLOUD",
    )
    assert res["status_level"] == "warning"
    assert "ISP-PGCL" in (res["active_path"] or [])
    assert res["isolated_count"] == 0
    shifted_nodes = {n for s in res["active_active_shifts"] for n in (s["u"], s["v"])}
    assert "ISP-PGCL" in shifted_nodes


def test_nazira_bwa_l3_failure_local_lsp_survival():
    res = simulate(
        _nazira(),
        failed_nodes=["BWA-L3"],
        source="NAZIRA-MX480-1",
        target="LAKWA-SITES",
    )
    assert res["effective_source"] == "LAKWA-SITES"
    assert "Local LSP Only" in res["path_status"]
    by_node = {r["node"]: r["status"] for r in res["site_rows"]}
    assert by_node["LAKWA-SITES"] == "Local LSP Only"
    assert by_node["GELEKI-SITES"] == "Local LSP Only"
    assert by_node["RDS-FIELDS"] == "Local LSP Only"


def test_nazira_delhi_ll_cut_enforces_mpls_vc_only_rule():
    gen = simulate(
        _nazira(),
        failed_edges=[("NAZIRA-MX480-1", "DELHI")],
        source="NAZIRA-MX480-1",
        target="DELHI",
        traffic_class="general",
    )
    assert gen["status_level"] == "error"
    assert gen["active_path"] is None
    assert "video_conferencing" in gen["path_status"]

    vc = simulate(
        _nazira(),
        failed_edges=[("NAZIRA-MX480-1", "DELHI")],
        source="NAZIRA-MX480-1",
        target="DELHI",
        traffic_class="video_conferencing",
    )
    assert vc["status_level"] == "warning"
    assert vc["active_path"] == ["NAZIRA-MX480-1", "NAZIRA-MX480-2", "DELHI"]
    assert vc["active_cost"] == 9
    assert vc["policy_excluded_edges"] == []