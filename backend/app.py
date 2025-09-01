import os
from datetime import datetime
import io

import streamlit as st
import pandas as pd
import numpy as np
import plotly.express as px

# -------------------------------------------------
# Page / CSS
# -------------------------------------------------
st.set_page_config(page_title="🛡️ Insurance Risk & Exposure Dashboard", layout="wide")

st.markdown(
    """
    <style>
    .stApp {
        background-color: #f0f2f6;
        font-family: 'Segoe UI', sans-serif;
    }
    h1, h2, h3 { color: #1f2937; font-weight: 600; }

    /* KPI cards */
    .metric-container {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 1rem;
        border-radius: 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        text-align: center;
        transition: transform 0.2s;
    }
    .metric-container:hover { transform: translateY(-4px); }
    .metric-label { font-size: 0.9rem; opacity: 0.9; }
    .metric-value { font-size: 1.6rem; font-weight: bold; }

    /* Sidebar base */
    section[data-testid="stSidebar"] { background: #1e293b !important; color: white; }
    .stSelectbox label, .stSlider label, .stRadio label, .stCheckbox label { color: #cbd5e1 !important; font-weight: 500; }

    /* LOB radio readability */
    section[data-testid="stSidebar"] div[role="radiogroup"] label {
        background: #e2e8f0 !important;
        color: #1e293b !important;
        border-radius: 6px;
        padding: 2px 10px;
        margin-right: 12px;
    }
    section[data-testid="stSidebar"] div[role="radiogroup"] label[data-checked="true"] {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
        color: #ffffff !important;
        font-weight: 700;
    }

    /* Sidebar inputs */
    .stTextInput label { color: #cbd5e1 !important; font-weight: 500; }
    section[data-testid="stSidebar"] input[type="text"] {
        background: #0f172a !important;
        color: #e2e8f0 !important;
        border: 1px solid #334155 !important;
        border-radius: 8px !important;
    }
    section[data-testid="stSidebar"] input[type="text"]::placeholder { color: #94a3b8; }

    /* Dataframe chrome */
    .stDataFrame { border-radius: 10px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }

    /* Scrollbars */
    ::-webkit-scrollbar { width: 8px; }
    ::-webkit-scrollbar-track { background: #f1f1f1; }
    ::-webkit-scrollbar-thumb { background: #c1c1c1; border-radius: 4px; }
    </style>
    """,
    unsafe_allow_html=True,
)

# -------------------------------------------------
# Helpers
# -------------------------------------------------
def unify_vehicle_risk(df: pd.DataFrame) -> pd.DataFrame:
    """Ensure a single 'vehicle_risk_city' column exists and drop any _x/_y duplicates."""
    if "vehicle_risk_city" not in df.columns:
        if "vehicle_risk_city_x" in df.columns or "vehicle_risk_city_y" in df.columns:
            base = df["vehicle_risk_city_x"] if "vehicle_risk_city_x" in df.columns else pd.Series([None]*len(df))
            other = df["vehicle_risk_city_y"] if "vehicle_risk_city_y" in df.columns else pd.Series([None]*len(df))
            df["vehicle_risk_city"] = pd.Series(base).combine_first(other)
    for c in ["vehicle_risk_city_x", "vehicle_risk_city_y"]:
        if c in df.columns:
            df.drop(columns=c, inplace=True)
    return df

def ensure_phone_minutes(df: pd.DataFrame) -> pd.DataFrame:
    """Guarantee 'phone_call_minutes_per_100mi' exists; if not, synthesize realistic values."""
    col = "phone_call_minutes_per_100mi"
    if col not in df.columns:
        # Poisson-ish around 5, clipped 0-20; slightly correlated with city risk if present.
        mean = 5.0
        n = len(df)
        rng = np.random.default_rng(2025)
        base = rng.poisson(mean, size=n).astype(float)
        if "vehicle_risk_city" in df.columns:
            vr = pd.to_numeric(df["vehicle_risk_city"], errors="coerce").fillna(50).values
            base = base + (vr / 100.0) * rng.uniform(0.0, 3.0, size=n)
        df[col] = np.clip(base, 0, 20).round(1)
    else:
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0).clip(0, 60)
    return df

def structural_update_risk(years: float) -> float:
    """Map 'years since last structural update' to a 0–100 risk score."""
    try:
        y = float(years)
    except Exception:
        return np.nan
    return float(np.clip(10 + 3.5*y, 10, 95))

def combined_home_risk(weather_overall: float, structural_risk: float) -> float:
    """70% weather + 30% structural."""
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
# Load Data (Cached)
# -------------------------------------------------
@st.cache_data
def load_data():
    try:
        cities = pd.read_csv("us_cities_severity.csv")
    except Exception as e:
        st.error(f"❌ Could not load 'us_cities_severity.csv'. Error: {e}")
        cities = pd.DataFrame()

    try:
        policies = pd.read_csv("insurance_policies.csv")
    except Exception as e:
        st.error(f"❌ Could not load 'insurance_policies.csv'. Error: {e}")
        policies = pd.DataFrame()

    try:
        plans = pd.read_csv("insurance_plans.csv")
    except Exception as e:
        st.error(f"❌ Could not load 'insurance_plans.csv'. Error: {e}")
        plans = pd.DataFrame()

    return cities, policies, plans

cities, policies, plans = load_data()
if cities.empty or policies.empty:
    st.stop()

# -------------------------------------------------
# Sidebar Filters
# -------------------------------------------------
st.sidebar.markdown("<h2 style='color:white;'>🔍 Filters</h2>", unsafe_allow_html=True)

lob = st.sidebar.radio("Line of Business", ["Home", "Auto"], index=0, horizontal=True)

if lob == "Home":
    hazards = ["combined_home_risk","overall","rainfall","lightning","storm","earthquake","tsunami","landslide","avalanche","flood"]
    metric = st.sidebar.selectbox("Risk Metric", hazards, index=0).lower()
    tier_options = ["All"] + sorted(cities["risk_tier"].dropna().unique().tolist())
    tier = st.sidebar.selectbox("City Risk Tier", tier_options, index=0)
else:
    veh_metrics = [
        "vehicle_risk_city",
        "telematics_score_avg",
        "speeding_events_per_100mi_avg",
        "hard_brakes_per_100mi_avg",
        "phone_call_minutes_per_100mi_avg",   # NEW
    ]
    metric = st.sidebar.selectbox("Vehicle Metric", veh_metrics, index=0)
    tier = "All"

plan_options = ["All"] + plans.get("plan_id", pd.Series([], dtype=str)).tolist()
plan_sel = st.sidebar.selectbox("Insurance Plan", plan_options, index=0)

city_search = st.sidebar.text_input("Search City", placeholder="e.g., Miami")

value_min, value_max = float(policies["sum_insured"].min()), float(policies["sum_insured"].max())
value_range = st.sidebar.slider("Sum Insured Range", value_min, value_max, (value_min, value_max))

st.sidebar.markdown("---")
st.sidebar.markdown("<h4 style='color:white;margin-top:0.5rem;'>🗺️ Map Theme</h4>", unsafe_allow_html=True)
map_style_options = {
    "OpenStreetMap": "open-street-map",
    "Carto Light": "carto-positron",
    "Carto Dark": "carto-darkmatter",
}
selected_map_label = st.sidebar.selectbox("Map Theme", list(map_style_options.keys()), index=0)
map_style = map_style_options[selected_map_label]

# -------------------------------------------------
# Filter Policies (base)
# -------------------------------------------------
pol = policies.copy()
if "line_of_business" not in pol.columns:
    pol["line_of_business"] = "Home"
pol = pol[pol["line_of_business"] == lob]

if plan_sel != "All":
    pol = pol[pol["plan_id"] == plan_sel]

pol = pol[(pol["sum_insured"] >= value_range[0]) & (pol["sum_insured"] <= value_range[1])]

if lob == "Home" and tier != "All":
    pol = pol[pol["risk_tier_city"] == tier]

if city_search:
    pol = pol[pol["city"].str.contains(city_search, case=False, na=False)]

# -------------------------------------------------
# Home: Structural risk (ALWAYS used)
# -------------------------------------------------
if lob == "Home":
    if "years_since_structural_update" not in pol.columns:
        if not pol.empty:
            rng = np.random.default_rng(42)
            synth_years = rng.integers(0, 36, size=len(pol))
            pol = pol.assign(years_since_structural_update=synth_years)
    else:
        pol["years_since_structural_update"] = pd.to_numeric(
            pol["years_since_structural_update"], errors="coerce"
        ).fillna(12).astype(int)

    pol["structural_update_risk"] = pol["years_since_structural_update"].apply(structural_update_risk)
    pol["combined_home_risk"] = pol.apply(
        lambda r: combined_home_risk(
            r.get("severity_overall_city", np.nan),
            r.get("structural_update_risk", np.nan)
        ),
        axis=1
    )

# -------------------------------------------------
# Aggregations & At-Risk Logic
# -------------------------------------------------
if lob == "Home":
    city_counts = pol.groupby(["city", "state", "lat", "lon"], as_index=False).agg(
        policy_count=("policy_id", "count"),
        tiv=("sum_insured", "sum"),
        avg_sev=("severity_overall_city", "mean"),
        avg_struct_risk=("structural_update_risk", "mean"),
        avg_combined=("combined_home_risk", "mean"),
    )

    if metric == "combined_home_risk":
        city_counts["metric_value"] = city_counts["avg_combined"]
    else:
        merge_col = "severity_overall" if metric == "overall" else metric
        if merge_col in cities.columns:
            city_counts = city_counts.merge(
                cities[["city", "state", merge_col, "risk_tier"]], on=["city", "state"], how="left"
            )
            city_counts["metric_value"] = city_counts[merge_col]
        else:
            st.warning(f"⚠️ Hazard '{metric}' not found. Using 'severity_overall'.")
            city_counts = city_counts.merge(
                cities[["city", "state", "severity_overall", "risk_tier"]], on=["city", "state"], how="left"
            )
            city_counts["metric_value"] = city_counts["severity_overall"]

    pol["at_risk_flag"] = pol["combined_home_risk"] >= 60

else:
    # AUTO MODE
    pol = unify_vehicle_risk(pol)
    pol = ensure_phone_minutes(pol)  # NEW

    city_counts = pol.groupby(["city", "state", "lat", "lon"], as_index=False).agg(
        policy_count=("policy_id", "count"),
        tiv=("sum_insured", "sum"),
        telematics_score_avg=("telematics_score", "mean"),
        speeding_events_per_100mi_avg=("speeding_events_per_100mi", "mean"),
        hard_brakes_per_100mi_avg=("hard_brakes_per_100mi", "mean"),
        phone_call_minutes_per_100mi_avg=("phone_call_minutes_per_100mi", "mean"),  # NEW
        vehicle_risk_city=("vehicle_risk_city", "mean"),
    )

    if metric in city_counts.columns:
        city_counts["metric_value"] = city_counts[metric]
    else:
        city_counts["metric_value"] = city_counts["vehicle_risk_city"]

    # At-risk considers phone usage too
    pol["at_risk_flag"] = (
        (pd.to_numeric(pol.get("vehicle_risk_city", 0), errors="coerce") >= 60) |
        (pd.to_numeric(pol.get("telematics_score", 100), errors="coerce") <= 40) |
        (pd.to_numeric(pol.get("phone_call_minutes_per_100mi", 0), errors="coerce") >= 10)
    )

# Global KPIs
tiv_total = float(pol["sum_insured"].sum()) if not pol.empty else 0.0
tiv_at_risk = float(pol.loc[pol["at_risk_flag"] == True, "sum_insured"].sum()) if not pol.empty else 0.0
policies_total = int(pol.shape[0])
cities_total = pol[["city", "state"]].drop_duplicates().shape[0]
avg_metric = city_counts["metric_value"].mean() if not city_counts.empty else float("nan")

# -------------------------------------------------
# KPI Cards
# -------------------------------------------------
title = "🏠 Home Insurance" if lob == "Home" else "🚗 Vehicle & IoT Insurance"
st.markdown(f"<h1 style='text-align: center;'>{title} Risk & Exposure Dashboard</h1>", unsafe_allow_html=True)
st.markdown("<p style='text-align: center; color: #6b7280;'>Real-time risk analytics for weather-exposed properties & connected vehicles across the U.S.</p>", unsafe_allow_html=True)
st.markdown("---")

col1, col2, col3, col4, col5 = st.columns(5)
with col1:
    st.markdown(f"<div class='metric-container'><div class='metric-label'>Total Policies</div><div class='metric-value'>{policies_total:,}</div></div>", unsafe_allow_html=True)
with col2:
    st.markdown(f"<div class='metric-container'><div class='metric-label'>Total Insurance Value</div><div class='metric-value'>{fmt_money(tiv_total)}</div></div>", unsafe_allow_html=True)
with col3:
    st.markdown(f"<div class='metric-container'><div class='metric-label'>TIV at Risk</div><div class='metric-value'>{fmt_money(tiv_at_risk)}</div></div>", unsafe_allow_html=True)
with col4:
    st.markdown(f"<div class='metric-container'><div class='metric-label'>Cities Covered</div><div class='metric-value'>{cities_total:,}</div></div>", unsafe_allow_html=True)
with col5:
    label = "Avg. " + (metric.replace("_avg","")).replace("_"," ").title()
    st.markdown(f"<div class='metric-container'><div class='metric-label'>{label}</div><div class='metric-value'>{avg_metric:.1f}</div></div>", unsafe_allow_html=True)

st.markdown("---")

# -------------------------------------------------
# Map (tokenless)
# -------------------------------------------------
st.subheader("🌎 Risk Map — Interactive Themes")
if city_counts.empty:
    st.info("No data matches your filters. Try adjusting the filters.")
else:
    fig = px.scatter_mapbox(
        city_counts,
        lat="lat",
        lon="lon",
        color="metric_value",
        size="policy_count",
        size_max=28,
        color_continuous_scale="RdYlBu_r",
        zoom=3.5,
        height=600,
        hover_name="city",
        hover_data={"state": True, "policy_count": True, "tiv": ":,.0f", "metric_value": ":.1f"},
        mapbox_style=map_style,
    )
    fig.update_layout(margin=dict(l=0, r=0, t=0, b=0))
    st.plotly_chart(fig, use_container_width=True)

# -------------------------------------------------
# Drilldowns & Tables
# -------------------------------------------------
tabs = st.tabs(["🏙️ City Drilldown", "📄 Policies", "🧾 Plans"] + (["🚗 Vehicle IoT"] if lob == "Auto" else []))

# City Drilldown
with tabs[0]:
    st.markdown("<br>", unsafe_allow_html=True)
    st.subheader("🏙️ City Drilldown")

    city_labels = sorted(set((city_counts["city"] + ", " + city_counts["state"]).tolist()))
    if not city_labels:
        st.info("No cities available for drilldown.")
    else:
        city_sel_label = st.selectbox("🔍 Select a city to explore details", options=city_labels, index=0, key="city_selector_drilldown")
        if city_sel_label:
            c_name, c_state = [x.strip() for x in city_sel_label.split(",", 1)]
            c_row = cities[(cities["city"] == c_name) & (cities["state"] == c_state)].iloc[0]
            c_pols = pol[(pol["city"] == c_name) & (pol["state"] == c_state)]

            c_tiv = float(c_pols["sum_insured"].sum())
            c_cnt = int(c_pols.shape[0])
            c_tiv_risk = float(c_pols.loc[c_pols["at_risk_flag"] == True, "sum_insured"].sum())

            k1, k2, k3, k4 = st.columns(4)
            if lob == "Home":
                k1.metric("Combined Risk (City Avg)", f"{c_pols['combined_home_risk'].mean():.1f}")
            else:
                vr = c_row.get("vehicle_risk_city", float("nan"))
                k1.metric("Vehicle Risk (City)", f"{vr:.1f}" if pd.notna(vr) else "—")
            k2.metric("Policies in City", f"{c_cnt:,}")
            k3.metric("TIV (City)", fmt_money(c_tiv))
            k4.metric("TIV at Risk", fmt_money(c_tiv_risk))

            if lob == "Home":
                hazard_cols = ["rainfall", "lightning", "storm", "earthquake", "tsunami", "landslide", "avalanche", "flood"]
                radar_data = pd.DataFrame({"Hazard": hazard_cols, "Score": [c_row[h] for h in hazard_cols]})
                fig2 = px.line_polar(
                    radar_data, r="Score", theta="Hazard", line_close=True, range_r=[0, 100],
                    title=f"Hazard Profile: {c_name}, {c_state}", color_discrete_sequence=["#4f46e5"]
                )
                fig2.update_traces(fill="toself", fillcolor="rgba(79, 70, 229, 0.3)", line_color="#4f46e5")
                fig2.update_layout(height=400, margin=dict(t=50, b=20))
                st.plotly_chart(fig2, use_container_width=True)

                if "years_since_structural_update" in c_pols.columns:
                    st.markdown("**Structural Update — City Summary**")
                    st.write({
                        "Avg years since update": float(c_pols["years_since_structural_update"].mean()) if not c_pols.empty else None,
                        "Avg structural risk": float(c_pols["structural_update_risk"].mean()) if "structural_update_risk" in c_pols.columns else None,
                        "Avg combined risk": float(c_pols["combined_home_risk"].mean()) if "combined_home_risk" in c_pols.columns else None,
                    })

                st.markdown("### 📄 Policies in Selected City")
                show_cols = [
                    "policy_id","customer_name","plan_id","sum_insured","premium_estimate","risk_tier_city",
                    "years_since_structural_update","structural_update_risk","combined_home_risk"
                ]
                present = [c for c in show_cols if c in c_pols.columns]
                st.dataframe(
                    c_pols[present].sort_values("sum_insured", ascending=False).reset_index(drop=True),
                    use_container_width=True, hide_index=True
                )
            else:
                if not c_pols.empty:
                    # Include phone usage in city drilldown bar chart
                    cagg = c_pols.agg({
                        "telematics_score": "mean",
                        "speeding_events_per_100mi": "mean",
                        "hard_brakes_per_100mi": "mean",
                        "phone_call_minutes_per_100mi": "mean",   # NEW
                        "avg_daily_miles": "mean",
                    }).to_frame().reset_index()
                    cagg.columns = ["Metric", "Value"]
                    st.bar_chart(cagg.set_index("Metric"))

                st.markdown("### 📄 Policies in Selected City")
                show_cols = [
                    "policy_id","customer_name","plan_id","sum_insured","premium_estimate",
                    "vehicle_make","vehicle_model","vehicle_year",
                    "telematics_score","speeding_events_per_100mi","hard_brakes_per_100mi",
                    "phone_call_minutes_per_100mi",  # NEW
                    "avg_daily_miles"
                ]
                present = [c for c in show_cols if c in c_pols.columns]
                st.dataframe(
                    c_pols[present].sort_values("sum_insured", ascending=False).reset_index(drop=True),
                    use_container_width=True, hide_index=True
                )

# Policies tab
with tabs[1]:
    st.subheader("📄 Policies")
    st.dataframe(pol.sort_values("sum_insured", ascending=False).reset_index(drop=True), use_container_width=True, hide_index=True)
    st.download_button(
        "⬇️ Download filtered policies (CSV)",
        data=pol.to_csv(index=False).encode("utf-8"),
        file_name=f"policies_filtered_{lob.lower()}.csv",
        mime="text/csv",
    )

# Plans tab
with tabs[2]:
    st.subheader("🧾 Plans")
    st.dataframe(plans, use_container_width=True, hide_index=True)
    st.caption("💡 Synthetic plans include Home (P1–P5) and Vehicle (V1–V2).")

# Vehicle IoT tab (only for Auto)
if lob == "Auto":
    with tabs[3]:
        st.subheader("🚗 Vehicle IoT — Driving Behavior & Risk")
        pol = unify_vehicle_risk(pol)
        pol = ensure_phone_minutes(pol)

        colA, colB, colC, colD = st.columns(4)
        colA.metric("Avg telematics score", f"{pol['telematics_score'].mean():.1f}")
        colB.metric("Avg speeding/100mi", f"{pol['speeding_events_per_100mi'].mean():.1f}")
        colC.metric("Avg hard brakes/100mi", f"{pol['hard_brakes_per_100mi'].mean():.1f}")
        colD.metric("Avg phone minutes/100mi", f"{pol['phone_call_minutes_per_100mi'].mean():.1f}")  # NEW

        st.markdown("**Telematics score vs Premium** (sample)")
        samp = pol.sample(min(1000, len(pol)), random_state=1) if len(pol) else pol
        if not samp.empty:
            fig3 = px.scatter(
                samp,
                x="telematics_score",
                y="premium_estimate",
                color="vehicle_risk_city",
                color_continuous_scale="Turbo",
                labels={
                    "telematics_score": "Telematics Score (↑ safer)",
                    "premium_estimate": "Premium ($)",
                    "vehicle_risk_city": "City Vehicle Risk",
                },
                height=420,
            )
            st.plotly_chart(fig3, use_container_width=True)

        st.markdown("**Top 20 highest-risk drivers** (city risk ≥ 70, telematics ≤ 35, or phone minutes ≥ 12)")
        risky = pol[
            (pd.to_numeric(pol.get("vehicle_risk_city", 0), errors="coerce") >= 70) |
            (pd.to_numeric(pol.get("telematics_score", 100), errors="coerce") <= 35) |
            (pd.to_numeric(pol.get("phone_call_minutes_per_100mi", 0), errors="coerce") >= 12)
        ].copy()
        risky = risky.sort_values(
            ["vehicle_risk_city", "phone_call_minutes_per_100mi", "telematics_score"],
            ascending=[False, False, True]
        ).head(20)
        cols = [
            "policy_id","customer_name","city","state",
            "vehicle_make","vehicle_model","vehicle_year",
            "telematics_score","speeding_events_per_100mi","hard_brakes_per_100mi",
            "phone_call_minutes_per_100mi",  # NEW
            "sum_insured","premium_estimate",
        ]
        if not risky.empty:
            st.dataframe(risky[cols], use_container_width=True, hide_index=True)
        else:
            st.info("No drivers meet the high-risk criteria under current filters.")

# ===========================
# 🧠 AI Summary & Download
# ===========================
st.markdown("---")
st.subheader("🧠 AI Summary — Portfolio Overview (Home & Auto)")

def _topk_cities(df, metric_col, k=5):
    if df.empty or metric_col not in df.columns:
        return []
    cols = ["city", "state", metric_col, "policy_count"]
    keep = [c for c in cols if c in df.columns]
    tmp = df[keep].copy().sort_values(metric_col, ascending=False).head(k)
    return tmp.to_dict(orient="records")

def _plan_mix(df):
    if df.empty or "plan_id" not in df.columns:
        return []
    vc = df["plan_id"].value_counts(dropna=True)
    total = vc.sum() if vc.sum() else 1
    rows = []
    for pid, cnt in vc.items():
        plan_row = plans[plans["plan_id"] == pid]
        pname = plan_row["plan_name"].iloc[0] if not plan_row.empty else ""
        rows.append({"plan_id": str(pid), "plan_name": pname, "count": int(cnt), "pct": round(100.0*cnt/total, 1)})
    return rows

home_all = policies[policies["line_of_business"] == "Home"].copy() if "line_of_business" in policies.columns else policies.iloc[0:0]
auto_all = policies[policies["line_of_business"] == "Auto"].copy() if "line_of_business" in policies.columns else policies.iloc[0:0]

# Home summary (combined risk always)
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
    )
else:
    gh = pd.DataFrame()
top5_home = _topk_cities(gh, "metric_value", 5)
home_plan_mix = _plan_mix(home_all)

# Auto summary (include phone minutes)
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

if not auto_all.empty:
    ga = auto_all.groupby(["city","state"], as_index=False).agg(
        policy_count=("policy_id","count"),
        metric_value=("vehicle_risk_city","mean")
    )
else:
    ga = pd.DataFrame()
top5_auto = _topk_cities(ga, "metric_value", 5)
auto_plan_mix = _plan_mix(auto_all)

today = datetime.now().strftime("%Y-%m-%d %H:%M")
summary_lines = []
summary_lines.append(f"# AI Portfolio Summary — Home & Auto (Generated {today})\n")
summary_lines.append("## Executive Snapshot")
summary_lines.append(f"- **Total Policies:** {home_total + auto_total:,}  (Home: {home_total:,} | Auto: {auto_total:,})")
summary_lines.append(f"- **Total Insured Value (TIV):** {fmt_money(home_tiv + auto_tiv)}  (Home: {fmt_money(home_tiv)} | Auto: {fmt_money(auto_tiv)})")
summary_lines.append(f"- **TIV at Risk:** {fmt_money(home_at_risk + auto_at_risk)}  (Home: {fmt_money(home_at_risk)} | Auto: {fmt_money(auto_at_risk)})\n")

summary_lines.append("## 🏠 Home Insurance — Overview (Combined Risk)")
summary_lines.append(f"- **Average Weather Severity (Overall):** {home_avg_sev:.1f}" if home_avg_sev is not None else "- Average Weather Severity: —")
summary_lines.append("- **Top High-Risk Cities (by combined risk):**")
if top5_home:
    for r in top5_home:
        summary_lines.append(f"  - {r['city']}, {r['state']} — Combined Risk: {r['metric_value']:.1f}, Policies: {int(r.get('policy_count',0)):,}")
else:
    summary_lines.append("  - —")
summary_lines.append("- **Plan Mix:**")
if home_plan_mix:
    for row in home_plan_mix:
        summary_lines.append(f"  - {row['plan_id']} ({row['plan_name'] or '—'}): {row['count']:,} policies ({row['pct']}%)")
else:
    summary_lines.append("  - —")

summary_lines.append("\n## 🚗 Auto Insurance — Overview (IoT/Telematics)")
summary_lines.append(f"- **Avg City Vehicle Risk:** {auto_avg_vrisk:.1f}" if auto_avg_vrisk is not None else "- Avg City Vehicle Risk: —")
summary_lines.append(f"- **Avg Telematics Score:** {auto_avg_telem:.1f}" if auto_avg_telem is not None else "- Avg Telematics Score: —")
summary_lines.append(f"- **Avg Speeding Events /100mi:** {auto_avg_speed:.1f}" if auto_avg_speed is not None else "- Avg Speeding Events /100mi: —")
summary_lines.append(f"- **Avg Hard Brakes /100mi:** {auto_avg_brake:.1f}" if auto_avg_brake is not None else "- Avg Hard Brakes /100mi: —")
summary_lines.append(f"- **Avg Phone Minutes /100mi:** {auto_avg_phone:.1f}" if auto_avg_phone is not None else "- Avg Phone Minutes /100mi: —")
summary_lines.append(f"- **Avg Daily Miles:** {auto_avg_miles:.1f}" if auto_avg_miles is not None else "- Avg Daily Miles: —")
summary_lines.append("- **Top High-Risk Cities (by vehicle risk):**")
if top5_auto:
    for r in top5_auto:
        summary_lines.append(f"  - {r['city']}, {r['state']} — Vehicle Risk: {r['metric_value']:.1f}, Policies: {int(r.get('policy_count',0)):,}")
else:
    summary_lines.append("  - —")
summary_lines.append("- **Plan Mix:**")
if auto_plan_mix:
    for row in auto_plan_mix:
        summary_lines.append(f"  - {row['plan_id']} ({row['plan_name'] or '—'}): {row['count']:,} policies ({row['pct']}%)")
else:
    summary_lines.append("  - —")

summary_lines.append("\n## Notes & Interpretation")
summary_lines.append("- *Home at-risk* uses **Combined Risk (Weather 70% + Structural 30%) ≥ 60**.")
summary_lines.append("- *Auto at-risk* considers **Vehicle Risk ≥ 60**, **Telematics Score ≤ 40**, or **Phone Minutes ≥ 10/100mi**.")
summary_lines.append("- Premium levers: structural renovations (Home), driver coaching & **phone-use reduction** programs (Auto).")

summary_md = "\n".join(summary_lines)

with st.expander("Preview AI Summary (Markdown)", expanded=False):
    st.markdown(summary_md)

st.download_button(
    "⬇️ Download AI Summary (Markdown)",
    data=summary_md.encode("utf-8"),
    file_name=f"AI_Summary_{datetime.now().strftime('%Y%m%d_%H%M')}.md",
    mime="text/markdown",
)

# ===========================
# 🆕 New / Potential Customers — Quick Quote
# ===========================
st.markdown("---")
st.subheader("🆕 New / Potential Customers — Quick Quote")

tabs_quote = st.tabs(["🏠 Home Quote", "🚗 Auto Quote"])

def plan_meta(pid: str):
    row = plans[plans["plan_id"] == pid]
    if row.empty:
        return {"plan_id": pid, "plan_name": "", "base_rate_pct": 6.5}
    return {
        "plan_id": pid,
        "plan_name": row["plan_name"].iloc[0],
        "base_rate_pct": float(row["base_rate_pct"].iloc[0]),
    }

with tabs_quote[0]:
    st.markdown("**Estimate a premium for a new Home customer using city risk + structural update age.**")
    colA, colB = st.columns(2)
    with colA:
        h_name = st.text_input("Customer Name", value="John Doe")
        h_city_label = st.selectbox("City", options=sorted(set((cities['city'] + ", " + cities['state']).tolist())))
        h_sum = st.number_input("Sum Insured ($)", min_value=50_000.0, max_value=5_000_000.0, value=400_000.0, step=10_000.0)
    with colB:
        h_years = st.number_input("Years since last structural update", min_value=0, max_value=60, value=12, step=1)
        h_plan = st.selectbox("Plan", options=plans.loc[plans["plan_id"].str.startswith("P"), "plan_id"].tolist() or plans["plan_id"].tolist())

    try:
        c_name, c_state = [x.strip() for x in h_city_label.split(",", 1)]
        crow = cities[(cities["city"] == c_name) & (cities["state"] == c_state)].iloc[0]
        sev = float(crow.get("severity_overall", np.nan))
    except Exception:
        crow = {}
        sev = np.nan

    s_risk = structural_update_risk(h_years)
    comb = combined_home_risk(sev, s_risk)
    meta = plan_meta(h_plan)
    base_rate = meta["base_rate_pct"] / 100.0

    risk_factor = 1.0 + (comb / 100.0) * 0.40 if not pd.isna(comb) else 1.2
    premium_est = h_sum * base_rate * risk_factor

    st.markdown("#### Quote Result")
    st.write({
        "Customer": h_name,
        "City": h_city_label,
        "Plan": f"{meta['plan_id']} — {meta['plan_name']}",
        "Weather Severity (Overall)": None if pd.isna(sev) else round(sev,1),
        "Structural Risk": round(s_risk,1),
        "Combined Risk Used": None if pd.isna(comb) else round(comb,1),
        "Base Rate (%)": meta["base_rate_pct"],
        "Premium Estimate ($)": round(premium_est, 2),
    })

    quote_home_md = f"""# Home Quote
- Customer: **{h_name}**
- City: **{h_city_label}**
- Plan: **{meta['plan_id']} — {meta['plan_name']}**
- Sum Insured: **{fmt_money(h_sum)}**
- Weather Severity (Overall): **{('—' if pd.isna(sev) else f'{sev:.1f}')}**
- Structural Risk: **{s_risk:.1f}**
- Combined Risk Used: **{('—' if pd.isna(comb) else f'{comb:.1f}')}**
- Base Rate: **{meta['base_rate_pct']}%**
- **Premium Estimate: {fmt_money(premium_est)}**
"""
    st.download_button("⬇️ Download Home Quote", quote_home_md.encode("utf-8"),
                       file_name=f"Home_Quote_{datetime.now().strftime('%Y%m%d_%H%M')}.md",
                       mime="text/markdown")

with tabs_quote[1]:
    st.markdown("**Estimate a premium for a new Auto customer using telematics, city risk & phone usage.**")
    colA, colB = st.columns(2)
    with colA:
        a_name = st.text_input("Customer Name ", value="Jane Smith", key="auto_name")
        a_city_label = st.selectbox("City ", options=sorted(set((cities['city'] + ", " + cities['state']).tolist())), key="auto_city")
        a_sum = st.number_input("Sum Insured ($) ", min_value=5_000.0, max_value=150_000.0, value=30_000.0, step=1_000.0, key="auto_sum")
        a_plan = st.selectbox("Plan ", options=plans.loc[plans["plan_id"].str.startswith("V"), "plan_id"].tolist() or plans["plan_id"].tolist(), key="auto_plan")
    with colB:
        a_telem = st.slider("Telematics Safety Score", min_value=0, max_value=100, value=75, step=1, help="0=risky, 100=very safe")
        a_speed = st.slider("Speeding events /100mi", min_value=0, max_value=20, value=3, step=1)
        a_brake = st.slider("Hard brakes /100mi", min_value=0, max_value=15, value=2, step=1)
        a_phone = st.slider("Phone call minutes /100mi", min_value=0, max_value=30, value=5, step=1)  # NEW
        a_miles = st.slider("Avg daily miles", min_value=1, max_value=120, value=24, step=1)

    try:
        c_name, c_state = [x.strip() for x in a_city_label.split(",", 1)]
        crow = cities[(cities["city"] == c_name) & (cities["state"] == c_state)].iloc[0]
        v_risk = float(crow.get("vehicle_risk_city", 50.0))
    except Exception:
        v_risk = 50.0

    meta = plan_meta(a_plan)
    base_rate = meta["base_rate_pct"] / 100.0

    city_factor = 1.0 + (v_risk / 100.0) * 0.30
    telem_factor = 1.20 - (a_telem / 100.0) * 0.40
    behavior_factor = 1.0 + (a_speed * 0.01) + (a_brake * 0.012) + (a_phone * 0.008)  # NEW phone factor

    premium_est = a_sum * base_rate * city_factor * telem_factor * behavior_factor

    st.markdown("#### Quote Result")
    st.write({
        "Customer": a_name,
        "City": a_city_label,
        "Plan": f"{meta['plan_id']} — {meta['plan_name']}",
        "Vehicle Risk (City)": round(v_risk,1),
        "Telematics Score": a_telem,
        "Speeding /100mi": a_speed,
        "Hard Brakes /100mi": a_brake,
        "Phone minutes /100mi": a_phone,  # NEW
        "Avg Daily Miles": a_miles,
        "Base Rate (%)": meta["base_rate_pct"],
        "Premium Estimate ($)": round(premium_est, 2),
    })

    quote_auto_md = f"""# Auto Quote
- Customer: **{a_name}**
- City: **{a_city_label}**
- Plan: **{meta['plan_id']} — {meta['plan_name']}**
- Sum Insured: **{fmt_money(a_sum)}**
- Vehicle Risk (City): **{v_risk:.1f}**
- Telematics Score: **{a_telem}**
- Speeding /100mi: **{a_speed}**
- Hard Brakes /100mi: **{a_brake}**
- Phone minutes /100mi: **{a_phone}**
- Avg Daily Miles: **{a_miles}**
- Base Rate: **{meta['base_rate_pct']}%**
- **Premium Estimate: {fmt_money(premium_est)}**
"""
    st.download_button("⬇️ Download Auto Quote", quote_auto_md.encode("utf-8"),
                       file_name=f"Auto_Quote_{datetime.now().strftime('%Y%m%d_%H%M')}.md",
                       mime="text/markdown")

# -------------------------------------------------
# Footer
# -------------------------------------------------
st.markdown(
    """
    <hr>
    <p style='text-align: center; color: #6b7280; font-size: 0.9rem;'>
    🛡️ Insurance Risk Dashboard | Powered by Streamlit & Plotly
    </p>
    """,
    unsafe_allow_html=True,
)
