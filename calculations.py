from __future__ import annotations

from datetime import date


def _to_float(value, default: float = 0.0) -> float:
    if value is None:
        return default
    if value == "":
        return default
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def run_calculations(data: dict) -> dict:
    results: dict = {}

    # Quarter and Year
    today = date.today()
    month = today.month
    results["year"] = today.year
    results["quarter"] = (month - 1) // 3 + 1

    # SACS
    inflow = _to_float(data.get("inflow", 0))
    outflow = _to_float(data.get("outflow", 0))
    deductibles = _to_float(data.get("insurance_deductibles", 0))
    results["inflow"] = inflow
    results["outflow"] = outflow
    results["excess"] = inflow - outflow
    results["private_reserve_target"] = (6 * outflow) + deductibles
    results["private_reserve_balance"] = _to_float(data.get("private_reserve_balance", 0))

    # TCC — Retirement totals
    retirement_accounts = data.get("retirement_accounts", []) or []
    client1_retirement = sum(
        _to_float(a.get("balance", 0))
        for a in retirement_accounts
        if (a or {}).get("assigned_to") == "client1"
    )
    client2_retirement = sum(
        _to_float(a.get("balance", 0))
        for a in retirement_accounts
        if (a or {}).get("assigned_to") == "client2"
    )
    results["client1_retirement_total"] = client1_retirement
    results["client2_retirement_total"] = client2_retirement

    # TCC — Non-retirement total (NOT including trust)
    non_retirement_accounts = data.get("non_retirement_accounts", []) or []
    results["non_retirement_total"] = sum(
        _to_float(a.get("balance", 0)) for a in non_retirement_accounts if a
    )

    # TCC — Trust
    results["trust_value"] = _to_float(data.get("trust_value", 0))

    # TCC — Grand Total (trust IS included, liabilities are NOT subtracted)
    results["grand_total"] = (
        client1_retirement
        + client2_retirement
        + results["non_retirement_total"]
        + results["trust_value"]
    )

    # TCC — Liabilities (separate, never subtracted)
    liabilities = data.get("liabilities", []) or []
    results["liabilities_total"] = sum(_to_float(l.get("balance", 0)) for l in liabilities if l)
    results["liabilities"] = liabilities

    return results

