# main.py
from __future__ import annotations

import io
from datetime import datetime
from typing import List, Optional, Literal, Dict, Any

import numpy as np
import pandas as pd
from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, PlainTextResponse
from pydantic import BaseModel, Field

# -------------------------------------------------
# App / CORS
# -------------------------------------------------
app = FastAPI(title="Insurance Risk & Exposure API", version="1.2.0")

# In production, restrict to your React origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------------------------------
# CSV paths
# -------------------------------------------------
CITIES_CSV = "us_cities_severity.csv"
POLICIES_CSV = "insurance_policies.csv"
PLANS_CSV = "insurance_plans.csv"

# -------------------------------------------------
# Utilities (mirroring Streamlit logic)
# -------------------------------------------------
import json

def df_records_safe(df: pd.DataFrame) -> list[dict]:
    """Convert a DataFrame to JSON-safe list[dict] (NaN/Inf -> None, numpy types -> py types)."""
    # Replace inf with NaN, then we’ll emit null
    df2 = df.replace([np.inf, -np.inf], np.nan).copy()

    # Fast and safe: let pandas render proper JSON (NaN -> null), then parse back to Python objects
    # This avoids edge cases with numpy types in a manual loop.
    txt = df2.to_json(orient="records", date_format="iso")
    return json.loads(txt)

def unify_vehicle_risk(df: pd.DataFrame) -> pd.DataFrame:
    if "vehicle_risk_city" not in df.columns:
        base = df["vehicle_risk_city_x"] if "vehicle_risk_city_x" in df.columns else pd.Series([None]*len(df))
        other = df["vehicle_risk_city_y"] if "vehicle_risk_city_y" in df.columns else pd.Series([None]*len(df))
        df["vehicle_risk_city"] = pd.Series(base).combine_first(other)
    for c in ["vehicle_risk_city_x", "vehicle_risk_city_y"]:
        if c in df.columns:
            df.drop(columns=c, inplace=True)
    return df

def ensure_phone_minutes(df: pd.DataFrame) -> pd.DataFrame:
    col = "phone_call_minutes_per_100mi"
    if col not in df.columns:
        n = len(df)
        rng = np.random.default_rng(2025)
        base = rng.poisson(5.0, size=n).astype(float)  # ~0–20, avg 4–6
        if "vehicle_risk_city" in df.columns:
            vr = pd.to_numeric(df["vehicle_risk_city"], errors="coerce").fillna(50).values
            base = base + (vr / 100.0) * rng.uniform(0.0, 3.0, size=n)
        df[col] = np.clip(base, 0, 20).round(1)
    else:
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0).clip(0, 60)
    return df

def structural_update_risk(years: float) -> float:
    try:
        y = float(years)
    except Exception:
        return np.nan
    return float(np.clip(10 + 3.5*y, 10, 95))

def combined_home_risk(weather_overall: float, structural_risk: float) -> float:
    if pd.isna(weather_overall) and pd.isna(structural_risk):
        return np.nan
    w = 0.7 if not pd.isna(weather_overall) else 0.0
    s = 0.3 if not pd.isna(structural_risk) else 0.0
    denom = max(w + s, 1e-6)
    return float((weather_overall * w + structural_risk * s) / denom)

def fmt_money(x: float) -> str:
    try:
        return f"${x:,.0f}"
    except Exception:
        return "-"

# -------------------------------------------------
# Data loading
# -------------------------------------------------
def load_data() -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    try:
        cities = pd.read_csv(CITIES_CSV)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read {CITIES_CSV}: {e}")

    try:
        policies = pd.read_csv(POLICIES_CSV)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read {POLICIES_CSV}: {e}")

    try:
        plans = pd.read_csv(PLANS_CSV)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read {PLANS_CSV}: {e}")

    if "line_of_business" not in policies.columns:
        policies["line_of_business"] = "Home"

    # Home structural / combined risk
    if "years_since_structural_update" in policies.columns:
        policies["years_since_structural_update"] = pd.to_numeric(
            policies["years_since_structural_update"], errors="coerce"
        ).fillna(12)
        policies["structural_update_risk"] = policies["years_since_structural_update"].apply(structural_update_risk)

        if "severity_overall_city" not in policies.columns and "severity_overall" in cities.columns:
            tmp = policies.merge(
                cities[["city", "state", "severity_overall"]],
                on=["city", "state"],
                how="left",
            )
            policies["severity_overall_city"] = tmp["severity_overall"]

        policies["combined_home_risk"] = policies.apply(
            lambda r: combined_home_risk(
                r.get("severity_overall_city", np.nan), r.get("structural_update_risk", np.nan)
            ),
            axis=1
        )
    else:
        mask_home = policies["line_of_business"] == "Home"
        if mask_home.any():
            rng = np.random.default_rng(42)
            years = rng.integers(0, 36, size=mask_home.sum())
            policies.loc[mask_home, "years_since_structural_update"] = years
            policies.loc[mask_home, "structural_update_risk"] = policies.loc[
                mask_home, "years_since_structural_update"
            ].apply(structural_update_risk)

            if "severity_overall_city" not in policies.columns and "severity_overall" in cities.columns:
                tmp = policies.merge(
                    cities[["city", "state", "severity_overall"]],
                    on=["city", "state"],
                    how="left",
                )
                policies["severity_overall_city"] = tmp["severity_overall"]

            policies.loc[mask_home, "combined_home_risk"] = policies.loc[mask_home].apply(
                lambda r: combined_home_risk(
                    r.get("severity_overall_city", np.nan), r.get("structural_update_risk", np.nan)
                ),
                axis=1
            )

    # Auto fixes
    policies = unify_vehicle_risk(policies)
    policies = ensure_phone_minutes(policies)

    return cities, policies, plans

def get_cities_policies_plans():
    # Reload each request for simplicity; swap to memoization if desired.
    return load_data()

# -------------------------------------------------
# Filtering helpers
# -------------------------------------------------
def filter_policies(
    policies: pd.DataFrame,
    lob: Literal["Home", "Auto"],
    plan_id: Optional[str],
    city_query: Optional[str],
    sum_min: Optional[float],
    sum_max: Optional[float],
    tier: Optional[str],
) -> pd.DataFrame:
    df = policies.copy()
    df = df[df["line_of_business"] == lob]

    if plan_id and plan_id != "All":
        df = df[df["plan_id"] == plan_id]

    if sum_min is not None and sum_max is not None:
        df = df[(df["sum_insured"] >= sum_min) & (df["sum_insured"] <= sum_max)]

    if lob == "Home" and tier and tier != "All" and "risk_tier_city" in df.columns:
        df = df[df["risk_tier_city"] == tier]

    if city_query:
        df = df[df["city"].str.contains(city_query, case=False, na=False)]

    # At-risk flags
    if lob == "Home":
        if "combined_home_risk" not in df.columns:
            df["combined_home_risk"] = np.nan
        df["at_risk_flag"] = pd.to_numeric(df["combined_home_risk"], errors="coerce").fillna(-1) >= 60
    else:
        vr = pd.to_numeric(df.get("vehicle_risk_city", np.nan), errors="coerce").fillna(-1)
        te = pd.to_numeric(df.get("telematics_score", np.nan), errors="coerce").fillna(101)
        ph = pd.to_numeric(df.get("phone_call_minutes_per_100mi", np.nan), errors="coerce").fillna(-1)
        df["at_risk_flag"] = (vr >= 60) | (te <= 40) | (ph >= 10)

    return df

def city_aggregates(
    cities: pd.DataFrame,
    filtered_policies: pd.DataFrame,
    lob: Literal["Home", "Auto"],
    metric: str
) -> pd.DataFrame:
    if lob == "Home":
        agg = filtered_policies.groupby(["city", "state", "lat", "lon"], as_index=False).agg(
            policy_count=("policy_id", "count"),
            tiv=("sum_insured", "sum"),
            avg_sev=("severity_overall_city", "mean"),
            avg_struct_risk=("structural_update_risk", "mean"),
            avg_combined=("combined_home_risk", "mean"),
        )
        if metric == "combined_home_risk":
            agg["metric_value"] = agg["avg_combined"]
        else:
            merge_col = "severity_overall" if metric == "overall" else metric
            if merge_col in cities.columns:
                agg = agg.merge(
                    cities[["city", "state", merge_col, "risk_tier"]], on=["city", "state"], how="left"
                )
                agg["metric_value"] = agg[merge_col]
            else:
                agg = agg.merge(
                    cities[["city", "state", "severity_overall", "risk_tier"]], on=["city", "state"], how="left"
                )
                agg["metric_value"] = agg["severity_overall"]
        return agg
    else:
        agg = filtered_policies.groupby(["city", "state", "lat", "lon"], as_index=False).agg(
            policy_count=("policy_id", "count"),
            tiv=("sum_insured", "sum"),
            telematics_score_avg=("telematics_score", "mean"),
            speeding_events_per_100mi_avg=("speeding_events_per_100mi", "mean"),
            hard_brakes_per_100mi_avg=("hard_brakes_per_100mi", "mean"),
            phone_call_minutes_per_100mi_avg=("phone_call_minutes_per_100mi", "mean"),
            vehicle_risk_city=("vehicle_risk_city", "mean"),
        )
        agg["metric_value"] = agg[metric] if metric in agg.columns else agg["vehicle_risk_city"]
        return agg

# -------------------------------------------------
# Meta / options
# -------------------------------------------------
@app.get("/meta/options")
def meta_options():
    home_hazards = ["combined_home_risk","overall","rainfall","lightning","storm","earthquake","tsunami","landslide","avalanche","flood"]
    auto_metrics = ["vehicle_risk_city","telematics_score_avg","speeding_events_per_100mi_avg","hard_brakes_per_100mi_avg","phone_call_minutes_per_100mi_avg"]
    map_styles = ["open-street-map","carto-positron","carto-darkmatter"]  # tokenless
    return {
        "lob": ["Home", "Auto"],
        "home_hazards": home_hazards,
        "auto_metrics": auto_metrics,
        "map_styles": map_styles,
    }

# -------------------------------------------------
# Plans
# -------------------------------------------------
@app.get("/plans")
def get_plans():
    _, _, plans = get_cities_policies_plans()
    return {"plans": plans.to_dict(orient="records")}

# -------------------------------------------------
# Cities raw
# -------------------------------------------------
@app.get("/cities")
def get_cities():
    cities, _, _ = get_cities_policies_plans()
    return {"cities": cities.to_dict(orient="records")}

# -------------------------------------------------
# Policies (filtered) + paging
# -------------------------------------------------
@app.get("/policies")
def get_policies(
    lob: Literal["Home","Auto"] = Query("Home"),
    plan_id: Optional[str] = Query(None),
    city_query: Optional[str] = Query(None),
    sum_min: Optional[float] = Query(None),
    sum_max: Optional[float] = Query(None),
    tier: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(500, ge=1, le=5000),
):
    _, policies, _ = get_cities_policies_plans()
    filtered = filter_policies(policies, lob, plan_id, city_query, sum_min, sum_max, tier)

    total = int(len(filtered))
    page = filtered.sort_values("sum_insured", ascending=False).iloc[offset:offset+limit]

    # ✅ JSON-safe conversion (NaN/Inf -> None)
    items = df_records_safe(page)

    return {"total": total, "items": items}

# -------------------------------------------------
# Aggregates for map + KPI cards
# -------------------------------------------------
@app.get("/aggregates/cities")
def get_city_aggregates(
    lob: Literal["Home","Auto"] = Query("Home"),
    metric: str = Query("combined_home_risk"),
    plan_id: Optional[str] = Query(None),
    city_query: Optional[str] = Query(None),
    sum_min: Optional[float] = Query(None),
    sum_max: Optional[float] = Query(None),
    tier: Optional[str] = Query(None),
):
    cities, policies, _ = get_cities_policies_plans()
    filtered = filter_policies(policies, lob, plan_id, city_query, sum_min, sum_max, tier)
    if filtered.empty:
        return {"aggregates": [], "kpis": {}}

    agg = city_aggregates(cities, filtered, lob, metric)

    tiv_total = float(filtered["sum_insured"].sum())
    tiv_at_risk = float(filtered.loc[filtered["at_risk_flag"], "sum_insured"].sum())
    policies_total = int(filtered.shape[0])
    cities_total = filtered[["city","state"]].drop_duplicates().shape[0]
    avg_metric = float(agg["metric_value"].mean()) if not agg.empty else float("nan")

    kpis = dict(
        total_policies=policies_total,
        tiv_total=tiv_total,
        tiv_at_risk=tiv_at_risk,
        cities_total=cities_total,
        avg_metric=avg_metric,
        label_metric=metric,
    )
    return {"aggregates": agg.to_dict(orient="records"), "kpis": kpis}

# Alias for clarity in frontend code
@app.get("/map-data")
def map_data_alias(
    lob: Literal["Home","Auto"] = Query("Home"),
    metric: str = Query("combined_home_risk"),
    plan_id: Optional[str] = Query(None),
    city_query: Optional[str] = Query(None),
    sum_min: Optional[float] = Query(None),
    sum_max: Optional[float] = Query(None),
    tier: Optional[str] = Query(None),
):
    return get_city_aggregates(lob, metric, plan_id, city_query, sum_min, sum_max, tier)

# -------------------------------------------------
# Map tooltip (single city hover details)
# -------------------------------------------------
@app.get("/map-tooltip")
def map_tooltip(
    lob: Literal["Home","Auto"] = Query("Home"),
    metric: str = Query("combined_home_risk"),
    city: str = Query(...),
    state: str = Query(...),
    plan_id: Optional[str] = Query(None),
    city_query: Optional[str] = Query(None),
    sum_min: Optional[float] = Query(None),
    sum_max: Optional[float] = Query(None),
    tier: Optional[str] = Query(None),
):
    """
    Returns the single-row aggregate used for the map bubble/hover, so the frontend
    can fetch lightweight tooltip data on demand. Mirrors /aggregates/cities logic.
    """
    cities, policies, _ = get_cities_policies_plans()
    filtered = filter_policies(policies, lob, plan_id, city_query, sum_min, sum_max, tier)

    if filtered.empty:
        raise HTTPException(status_code=404, detail="No matching policies for the given filters.")

    agg = city_aggregates(cities, filtered, lob, metric)
    row = agg[(agg["city"] == city) & (agg["state"] == state)]
    if row.empty:
        raise HTTPException(status_code=404, detail="City not found in current map aggregates.")

    r = row.iloc[0].to_dict()
    payload = {
        "city": r.get("city"),
        "state": r.get("state"),
        "lat": float(r.get("lat")) if r.get("lat") is not None else None,
        "lon": float(r.get("lon")) if r.get("lon") is not None else None,
        "policy_count": int(r.get("policy_count", 0)),
        "tiv": float(r.get("tiv", 0.0)),
        "metric": metric,
        "metric_value": float(r.get("metric_value")) if r.get("metric_value") is not None else None,
    }

    if lob == "Home":
        if "risk_tier" in r:
            payload["risk_tier"] = r.get("risk_tier")
        if "avg_combined" in r:
            payload["avg_combined"] = float(r.get("avg_combined")) if r.get("avg_combined") is not None else None
        if "avg_sev" in r:
            payload["avg_sev"] = float(r.get("avg_sev")) if r.get("avg_sev") is not None else None
        if "avg_struct_risk" in r:
            payload["avg_struct_risk"] = float(r.get("avg_struct_risk")) if r.get("avg_struct_risk") is not None else None
    else:
        for col in [
            "telematics_score_avg",
            "speeding_events_per_100mi_avg",
            "hard_brakes_per_100mi_avg",
            "phone_call_minutes_per_100mi_avg",
            "vehicle_risk_city",
        ]:
            if col in r:
                val = r.get(col)
                payload[col] = float(val) if val is not None else None

    return payload

# -------------------------------------------------
# City Drilldown
# -------------------------------------------------
@app.get("/drilldown/city")
def city_drilldown(
    lob: Literal["Home","Auto"] = Query("Home"),
    city: str = Query(...),
    state: str = Query(...),
    plan_id: Optional[str] = Query(None),
    city_query: Optional[str] = Query(None),
    sum_min: Optional[float] = Query(None),
    sum_max: Optional[float] = Query(None),
    tier: Optional[str] = Query(None),
):
    cities, policies, _ = get_cities_policies_plans()
    filtered = filter_policies(policies, lob, plan_id, city_query, sum_min, sum_max, tier)
    c_row = cities[(cities["city"] == city) & (cities["state"] == state)]
    if c_row.empty:
        raise HTTPException(status_code=404, detail="City not found in cities dataset.")
    c_row = c_row.iloc[0]

    c_pols = filtered[(filtered["city"] == city) & (filtered["state"] == state)]
    tiv = float(c_pols["sum_insured"].sum())
    count = int(c_pols.shape[0])
    tiv_at_risk = float(c_pols.loc[c_pols["at_risk_flag"], "sum_insured"].sum())

    payload: Dict[str, Any] = dict(
        city=city, state=state,
        kpis=dict(tiv=tiv, policy_count=count, tiv_at_risk=tiv_at_risk)
    )

    if lob == "Home":
        hazard_cols = ["rainfall","lightning","storm","earthquake","tsunami","landslide","avalanche","flood"]
        hazard_profile = {h: float(c_row.get(h, np.nan)) for h in hazard_cols}
        payload["hazard_profile"] = hazard_profile
        payload["combined_risk_city_avg"] = float(c_pols["combined_home_risk"].mean()) if not c_pols.empty else None

        cols = [
            "policy_id","customer_name","plan_id","sum_insured","premium_estimate","risk_tier_city",
            "years_since_structural_update","structural_update_risk","combined_home_risk"
        ]
        present = [c for c in cols if c in c_pols.columns]
        payload["policies"] = c_pols[present].sort_values("sum_insured", ascending=False).to_dict(orient="records")

    else:
        for col in ["telematics_score","speeding_events_per_100mi","hard_brakes_per_100mi","phone_call_minutes_per_100mi","avg_daily_miles"]:
            if col in c_pols.columns:
                c_pols[col] = pd.to_numeric(c_pols[col], errors="coerce")
        iot_means = c_pols[["telematics_score","speeding_events_per_100mi","hard_brakes_per_100mi","phone_call_minutes_per_100mi","avg_daily_miles"]].mean(numeric_only=True).to_dict()
        payload["iot_means"] = {k: (None if pd.isna(v) else float(v)) for k,v in iot_means.items()}
        payload["vehicle_risk_city"] = float(c_row.get("vehicle_risk_city", np.nan)) if "vehicle_risk_city" in c_row else None

        cols = [
            "policy_id","customer_name","plan_id","sum_insured","premium_estimate",
            "vehicle_make","vehicle_model","vehicle_year",
            "telematics_score","speeding_events_per_100mi","hard_brakes_per_100mi",
            "phone_call_minutes_per_100mi","avg_daily_miles"
        ]
        present = [c for c in cols if c in c_pols.columns]
        payload["policies"] = c_pols[present].sort_values("sum_insured", ascending=False).to_dict(orient="records")

    return payload

# -------------------------------------------------
# Vehicle IoT KPIs + Risky Drivers
# -------------------------------------------------
@app.get("/vehicle/iot-metrics")
def vehicle_iot_metrics(
    plan_id: Optional[str] = Query(None),
    city_query: Optional[str] = Query(None),
    sum_min: Optional[float] = Query(None),
    sum_max: Optional[float] = Query(None),
):
    _, policies, _ = get_cities_policies_plans()
    pol = filter_policies(policies, "Auto", plan_id, city_query, sum_min, sum_max, tier=None)
    if pol.empty:
        return {"kpis": {}, "risky_drivers": []}

    kpis = {
        "avg_telematics_score": float(pd.to_numeric(pol["telematics_score"], errors="coerce").mean()),
        "avg_speeding_per_100mi": float(pd.to_numeric(pol["speeding_events_per_100mi"], errors="coerce").mean()),
        "avg_hard_brakes_per_100mi": float(pd.to_numeric(pol["hard_brakes_per_100mi"], errors="coerce").mean()),
        "avg_phone_minutes_per_100mi": float(pd.to_numeric(pol["phone_call_minutes_per_100mi"], errors="coerce").mean()),
    }

    risky = pol[
        (pd.to_numeric(pol.get("vehicle_risk_city", 0), errors="coerce") >= 70) |
        (pd.to_numeric(pol.get("telematics_score", 100), errors="coerce") <= 35) |
        (pd.to_numeric(pol.get("phone_call_minutes_per_100mi", 0), errors="coerce") >= 12)
    ].copy()

    if not risky.empty:
        risky = risky.sort_values(
            ["vehicle_risk_city","phone_call_minutes_per_100mi","telematics_score"],
            ascending=[False, False, True]
        ).head(20)
        cols = [
            "policy_id","customer_name","city","state",
            "vehicle_make","vehicle_model","vehicle_year",
            "telematics_score","speeding_events_per_100mi","hard_brakes_per_100mi",
            "phone_call_minutes_per_100mi","sum_insured","premium_estimate"
        ]
        present = [c for c in cols if c in risky.columns]
        risky_rows = risky[present].to_dict(orient="records")
    else:
        risky_rows = []

    return {"kpis": kpis, "risky_drivers": risky_rows}

# -------------------------------------------------
# NEW: Telematics vs Premium scatter (Streamlit parity)
# -------------------------------------------------
@app.get("/vehicle/scatter")
def vehicle_scatter(
    sample_size: int = Query(1000, ge=10, le=5000),
    plan_id: Optional[str] = Query(None),
    city_query: Optional[str] = Query(None),
    sum_min: Optional[float] = Query(None),
    sum_max: Optional[float] = Query(None),
):
    _, policies, _ = get_cities_policies_plans()
    df = filter_policies(policies, "Auto", plan_id, city_query, sum_min, sum_max, tier=None)
    if df.empty:
        return {"points": []}

    samp = df.sample(min(sample_size, len(df)), random_state=1)
    cols = ["policy_id","city","state","telematics_score","premium_estimate","vehicle_risk_city"]
    present = [c for c in cols if c in samp.columns]
    return {"points": samp[present].to_dict(orient="records")}

# -------------------------------------------------
# AI Summary (Markdown)
# -------------------------------------------------
@app.get("/ai-summary", response_class=PlainTextResponse)
def ai_summary():
    cities, policies, plans = get_cities_policies_plans()

    home_all = policies[policies["line_of_business"] == "Home"].copy()
    auto_all = policies[policies["line_of_business"] == "Auto"].copy()

    # Home combined risk always
    if "years_since_structural_update" in home_all.columns:
        home_all["years_since_structural_update"] = pd.to_numeric(home_all["years_since_structural_update"], errors="coerce").fillna(12)
        home_all["structural_update_risk"] = home_all["years_since_structural_update"].apply(structural_update_risk)
        home_all["combined_home_risk"] = home_all.apply(
            lambda r: combined_home_risk(r.get("severity_overall_city", np.nan), r.get("structural_update_risk", np.nan)),
            axis=1
        )
    else:
        if not home_all.empty:
            rng = np.random.default_rng(7)
            years = rng.integers(0, 36, size=len(home_all))
            home_all["years_since_structural_update"] = years
            home_all["structural_update_risk"] = home_all["years_since_structural_update"].apply(structural_update_risk)
            home_all["combined_home_risk"] = home_all.apply(
                lambda r: combined_home_risk(r.get("severity_overall_city", np.nan), r.get("structural_update_risk", np.nan)),
                axis=1
            )

    home_total = int(home_all.shape[0])
    home_tiv = float(home_all["sum_insured"].sum()) if not home_all.empty else 0.0
    home_all["at_risk_flag"] = home_all["combined_home_risk"] >= 60
    home_at_risk = float(home_all.loc[home_all["at_risk_flag"], "sum_insured"].sum())
    home_avg_sev = float(home_all["severity_overall_city"].mean()) if "severity_overall_city" in home_all.columns and not home_all.empty else None

    if not home_all.empty:
        gh = home_all.groupby(["city","state"], as_index=False).agg(
            policy_count=("policy_id","count"),
            metric_value=("combined_home_risk","mean")
        ).sort_values("metric_value", ascending=False).head(5)
        top5_home = gh.to_dict(orient="records")
    else:
        top5_home = []

    # Auto (phone usage included)
    auto_all = ensure_phone_minutes(auto_all)
    auto_total = int(auto_all.shape[0])
    auto_tiv = float(auto_all["sum_insured"].sum()) if not auto_all.empty else 0.0
    if not auto_all.empty:
        tmpa = auto_all.copy()
        for c in ["vehicle_risk_city","telematics_score","phone_call_minutes_per_100mi"]:
            if c in tmpa.columns:
                tmpa[c] = pd.to_numeric(tmpa[c], errors="coerce")
        auto_all["at_risk_flag"] = (
            (tmpa.get("vehicle_risk_city", 0) >= 60) |
            (tmpa.get("telematics_score", 100) <= 40) |
            (tmpa.get("phone_call_minutes_per_100mi", 0) >= 10)
        )
    else:
        auto_all["at_risk_flag"] = False
    auto_at_risk = float(auto_all.loc[auto_all["at_risk_flag"], "sum_insured"].sum())
    auto_avg_vrisk = float(auto_all["vehicle_risk_city"].mean()) if "vehicle_risk_city" in auto_all.columns and not auto_all.empty else None
    auto_avg_telem = float(auto_all["telematics_score"].mean()) if "telematics_score" in auto_all.columns and not auto_all.empty else None
    auto_avg_speed = float(auto_all["speeding_events_per_100mi"].mean()) if "speeding_events_per_100mi" in auto_all.columns and not auto_all.empty else None
    auto_avg_brake = float(auto_all["hard_brakes_per_100mi"].mean()) if "hard_brakes_per_100mi" in auto_all.columns and not auto_all.empty else None
    auto_avg_miles = float(auto_all["avg_daily_miles"].mean()) if "avg_daily_miles" in auto_all.columns and not auto_all.empty else None
    auto_avg_phone = float(auto_all["phone_call_minutes_per_100mi"].mean()) if "phone_call_minutes_per_100mi" in auto_all.columns and not auto_all.empty else None

    def plan_mix(df: pd.DataFrame) -> List[dict]:
        if df.empty or "plan_id" not in df.columns:
            return []
        vc = df["plan_id"].value_counts(dropna=True)
        total = vc.sum() if vc.sum() else 1
        rows = []
        for pid, cnt in vc.items():
            rows.append({"plan_id": str(pid), "count": int(cnt), "pct": round(100.0*cnt/total, 1)})
        return rows

    home_plan_mix = plan_mix(home_all)
    auto_plan_mix = plan_mix(auto_all)

    today = datetime.now().strftime("%Y-%m-%d %H:%M")
    lines = []
    lines.append(f"# AI Portfolio Summary — Home & Auto (Generated {today})\n")
    lines.append("## Executive Snapshot")
    lines.append(f"- **Total Policies:** {home_total + auto_total:,}  (Home: {home_total:,} | Auto: {auto_total:,})")
    lines.append(f"- **Total Insured Value (TIV):** {fmt_money(home_tiv + auto_tiv)}  (Home: {fmt_money(home_tiv)} | Auto: {fmt_money(auto_tiv)})")
    lines.append(f"- **TIV at Risk:** {fmt_money(home_at_risk + auto_at_risk)}  (Home: {fmt_money(home_at_risk)} | Auto: {fmt_money(auto_at_risk)})\n")

    lines.append("## 🏠 Home Insurance — Overview (Combined Risk)")
    if home_avg_sev is not None:
        lines.append(f"- **Average Weather Severity (Overall):** {home_avg_sev:.1f}")
    lines.append("- **Top High-Risk Cities (by combined risk):**")
    if top5_home:
        for r in top5_home:
            lines.append(f"  - {r['city']}, {r['state']} — Combined Risk: {r['metric_value']:.1f}, Policies: {int(r.get('policy_count',0)):,}")
    else:
        lines.append("  - —")
    lines.append("- **Plan Mix:**")
    if home_plan_mix:
        for row in home_plan_mix:
            lines.append(f"  - {row['plan_id']}: {row['count']:,} policies ({row['pct']}%)")
    else:
        lines.append("  - —")

    lines.append("\n## 🚗 Auto Insurance — Overview (IoT/Telematics)")
    if auto_avg_vrisk is not None:
        lines.append(f"- **Avg City Vehicle Risk:** {auto_avg_vrisk:.1f}")
    if auto_avg_telem is not None:
        lines.append(f"- **Avg Telematics Score:** {auto_avg_telem:.1f}")
    if auto_avg_speed is not None:
        lines.append(f"- **Avg Speeding Events /100mi:** {auto_avg_speed:.1f}")
    if auto_avg_brake is not None:
        lines.append(f"- **Avg Hard Brakes /100mi:** {auto_avg_brake:.1f}")
    if auto_avg_phone is not None:
        lines.append(f"- **Avg Phone Minutes /100mi:** {auto_avg_phone:.1f}")
    if auto_avg_miles is not None:
        lines.append(f"- **Avg Daily Miles:** {auto_avg_miles:.1f}")

    lines.append("- **Plan Mix:**")
    if auto_plan_mix:
        for row in auto_plan_mix:
            lines.append(f"  - {row['plan_id']}: {row['count']:,} policies ({row['pct']}%)")
    else:
        lines.append("  - —")

    lines.append("\n## Notes & Interpretation")
    lines.append("- *Home at-risk* uses **Combined Risk (Weather 70% + Structural 30%) ≥ 60**.")
    lines.append("- *Auto at-risk* considers **Vehicle Risk ≥ 60**, **Telematics Score ≤ 40**, or **Phone Minutes ≥ 10/100mi**.")
    lines.append("- Premium levers: structural renovations (Home), driver coaching & phone-use reduction programs (Auto).")

    return "\n".join(lines)

# -------------------------------------------------
# Downloads
# -------------------------------------------------
@app.get("/download/policies.csv")
def download_policies_csv(
    lob: Literal["Home","Auto"] = Query("Home"),
    plan_id: Optional[str] = Query(None),
    city_query: Optional[str] = Query(None),
    sum_min: Optional[float] = Query(None),
    sum_max: Optional[float] = Query(None),
    tier: Optional[str] = Query(None),
):
    _, policies, _ = get_cities_policies_plans()
    filtered = filter_policies(policies, lob, plan_id, city_query, sum_min, sum_max, tier)
    csv_bytes = filtered.to_csv(index=False).encode("utf-8")
    return StreamingResponse(io.BytesIO(csv_bytes), media_type="text/csv", headers={
        "Content-Disposition": f'attachment; filename="policies_filtered_{lob.lower()}.csv"'
    })

# -------------------------------------------------
# Quotes (New/Potential Customers)
# -------------------------------------------------
class HomeQuoteRequest(BaseModel):
    customer_name: str
    city: str
    state: str
    sum_insured: float = Field(ge=50_000, le=5_000_000)
    years_since_structural_update: int = Field(ge=0, le=60)
    plan_id: str

class AutoQuoteRequest(BaseModel):
    customer_name: str
    city: str
    state: str
    sum_insured: float = Field(ge=5_000, le=150_000)
    telematics_score: int = Field(ge=0, le=100)
    speeding_events_per_100mi: int = Field(ge=0, le=50)
    hard_brakes_per_100mi: int = Field(ge=0, le=50)
    phone_call_minutes_per_100mi: int = Field(ge=0, le=60)
    plan_id: str

class QuoteResponse(BaseModel):
    premium_estimate: float
    breakdown: Dict[str, Any]

@app.post("/quotes/home", response_model=QuoteResponse)
def quote_home(payload: HomeQuoteRequest):
    cities, _, plans = get_cities_policies_plans()
    row = cities[(cities["city"] == payload.city) & (cities["state"] == payload.state)]
    if row.empty:
        raise HTTPException(status_code=404, detail="City not found.")
    sev = float(row.iloc[0].get("severity_overall", np.nan))

    s_risk = structural_update_risk(payload.years_since_structural_update)
    comb = combined_home_risk(sev, s_risk)

    pr = plans[plans["plan_id"] == payload.plan_id]
    base_rate_pct = float(pr["base_rate_pct"].iloc[0]) if not pr.empty else 6.5
    base_rate = base_rate_pct / 100.0
    risk_factor = 1.0 + (comb / 100.0) * 0.40 if not pd.isna(comb) else 1.2
    premium = float(round(payload.sum_insured * base_rate * risk_factor, 2))

    return QuoteResponse(
        premium_estimate=premium,
        breakdown={
            "city": payload.city, "state": payload.state,
            "plan_id": payload.plan_id, "base_rate_pct": base_rate_pct,
            "weather_severity_overall": None if pd.isna(sev) else round(sev,1),
            "structural_risk": round(s_risk,1),
            "combined_risk_used": None if pd.isna(comb) else round(comb,1),
        }
    )

@app.post("/quotes/auto", response_model=QuoteResponse)
def quote_auto(payload: AutoQuoteRequest):
    cities, _, plans = get_cities_policies_plans()
    row = cities[(cities["city"] == payload.city) & (cities["state"] == payload.state)]
    if row.empty:
        raise HTTPException(status_code=404, detail="City not found.")
    v_risk = float(row.iloc[0].get("vehicle_risk_city", 50.0))

    pr = plans[plans["plan_id"] == payload.plan_id]
    base_rate_pct = float(pr["base_rate_pct"].iloc[0]) if not pr.empty else 7.5
    base_rate = base_rate_pct / 100.0

    city_factor = 1.0 + (v_risk / 100.0) * 0.30
    telem_factor = 1.20 - (payload.telematics_score / 100.0) * 0.40
    behavior_factor = 1.0 + (payload.speeding_events_per_100mi * 0.01) + (payload.hard_brakes_per_100mi * 0.012) + (payload.phone_call_minutes_per_100mi * 0.008)

    premium = float(round(payload.sum_insured * base_rate * city_factor * telem_factor * behavior_factor, 2))

    return QuoteResponse(
        premium_estimate=premium,
        breakdown={
            "city": payload.city, "state": payload.state,
            "plan_id": payload.plan_id, "base_rate_pct": base_rate_pct,
            "vehicle_risk_city": round(v_risk,1),
            "telematics_score": payload.telematics_score,
            "speeding_events_per_100mi": payload.speeding_events_per_100mi,
            "hard_brakes_per_100mi": payload.hard_brakes_per_100mi,
            "phone_call_minutes_per_100mi": payload.phone_call_minutes_per_100mi,
        }
    )

# -------------------------------------------------
# Health
# -------------------------------------------------
@app.get("/healthz")
def health():
    return {"ok": True, "time": datetime.utcnow().isoformat() + "Z"}
