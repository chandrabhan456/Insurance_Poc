import React, { useState } from "react";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import { scaleLinear } from "d3-scale";
import { useStateContext } from "../../contexts/ContextProvider";

// Dummy data
const dummyData = [
  {
    city: "New York",
    state: "NY",
    lat: 40.7128,
    lon: -74.006,
    population_k: 8468,
    rainfall: 62.4507123,
    lightning: 67.49922531,
    storm: 47.51124258,
    earthquake: 59.14616563,
    tsunami: 16.48794565,
    landslide: 71.58425631,
    avalanche: 40.34869458,
    flood: 83.89150756,
    severity_overall: 62.3,
    risk_tier: "High",
  },
  {
    city: "Los Angeles",
    state: "CA",
    lat: 34.0522,
    lon: -118.2437,
    population_k: 3899,
    rainfall: 47.95788421,
    lightning: 45.27710069,
    storm: 59.76608078,
    earthquake: 87.29905679,
    tsunami: 0,
    landslide: 15.50164335,
    avalanche: 13.75424942,
    flood: 50.08259419,
    severity_overall: 52.8,
    risk_tier: "Elevated",
  },
  {
    city: "Chicago",
    state: "IL",
    lat: 41.8781,
    lon: -87.6298,
    population_k: 2740,
    rainfall: 39.80753319,
    lightning: 41.83951849,
    storm: 60.65645199,
    earthquake: 100,
    tsunami: 16.61335549,
    landslide: 41.35056409,
    avalanche: 0,
    flood: 33.99083708,
    severity_overall: 52.5,
    risk_tier: "Elevated",
  },
  {
    city: "Houston",
    state: "TX",
    lat: 29.7604,
    lon: -95.3698,
    population_k: 2320,
    rainfall: 57.83425913,
    lightning: 42.43467391,
    storm: 61.99660661,
    earthquake: 49.98403275,
    tsunami: 15.62459375,
    landslide: 27.96586776,
    avalanche: 62.04556369,
    flood: 75.98686631,
    severity_overall: 56,
    risk_tier: "Elevated",
  },
  {
    city: "Phoenix",
    state: "AZ",
    lat: 33.4484,
    lon: -112.074,
    population_k: 1690,
    rainfall: 54.79754163,
    lightning: 70.99635279,
    storm: 30.96120328,
    earthquake: 70.22158988,
    tsunami: 0,
    landslide: 13.43627902,
    avalanche: 28.93722472,
    flood: 37.24565795,
    severity_overall: 43.9,
    risk_tier: "Elevated",
  },
  // Add more entries as needed...
];

// Create a color scale for severity
const colorScale = scaleLinear()
  .domain([45, 75])
  .range(["blue", "red"]);

const riskMetrics = ["Overall", "Rainfall", "Lightning", "Storm", "Earthquake"];
const cityRiskTiers = ["All", "High", "Elevated", "Moderate"];
const insurancePlans = ["All", "Plan A", "Plan B", "Plan C"];
const mapThemes = ["Outdoors", "Satellite", "Dark", "Light"];

function RiskMap() {
  const { mode } = useStateContext();
  const [selectedRiskMetric, setSelectedRiskMetric] = useState(riskMetrics[0]);
  const [selectedCityRiskTier, setSelectedCityRiskTier] = useState(cityRiskTiers[0]);
  const [selectedInsurancePlan, setSelectedInsurancePlan] = useState(insurancePlans[0]);
  const [selectedMapTheme, setSelectedMapTheme] = useState(mapThemes[0]);
 const [tooltipContent, setTooltipContent] = useState("");
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });

  const handleMouseEnter = (city, event) => {
    setTooltipContent(`
      Population: ${city.population_k}k
     
      Severity Overall: ${city.severity_overall}
      Risk Tier: ${city.risk_tier}
    `);
const offsetX = -100; // Horizontal offset for tooltip positioning
//alert(event.clientY)
    const offsetY = 120; // Vertical offset for tooltip positioning
    setTooltipPosition({ x: event.clientX + offsetX, y: event.clientY - offsetY });
  };

  const handleMouseLeave = () => {
    setTooltipContent("");
  };

  return (
   <div className={`flex ${mode === "dark" ? "dark" : ""} min-h-screen`}>
      {/* Sidebar Filters */}
      <div
        className={`w-3/20 mt-2 ml-2 p-4 ${mode === "dark" ? "bg-gray-900 text-white" : "bg-white text-black"}`}
        style={{ backgroundColor: mode === "dark" ? "#1d2041" : "#BCC3D4" }}
      >
        <h2 className="text-lg font-bold mb-4">🔍 Filters</h2>
        <div className="mb-4">
          <label className="block mb-1">Risk Metric</label>
          <select
            value={selectedRiskMetric}
            onChange={(e) => setSelectedRiskMetric(e.target.value)}
            className={`w-full p-2 rounded ${mode === "dark" ? "bg-gray-700 text-white" : "bg-gray-200 text-black"}`}
          >
            {riskMetrics.map((metric, index) => (
              <option key={index} value={metric}>
                {metric}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <label className="block mb-1">City Risk Tier</label>
          <select
            value={selectedCityRiskTier}
            onChange={(e) => setSelectedCityRiskTier(e.target.value)}
            className={`w-full p-2 rounded ${mode === "dark" ? "bg-gray-700 text-white" : "bg-gray-200 text-black"}`}
          >
            {cityRiskTiers.map((tier, index) => (
              <option key={index} value={tier}>
                {tier}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <label className="block mb-1">Insurance Plan</label>
          <select
            value={selectedInsurancePlan}
            onChange={(e) => setSelectedInsurancePlan(e.target.value)}
            className={`w-full p-2 rounded ${mode === "dark" ? "bg-gray-700 text-white" : "bg-gray-200 text-black"}`}
          >
            {insurancePlans.map((plan, index) => (
              <option key={index} value={plan}>
                {plan}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <label className="block mb-1">Map Theme</label>
          <select
            value={selectedMapTheme}
            onChange={(e) => setSelectedMapTheme(e.target.value)}
            className={`w-full p-2 rounded ${mode === "dark" ? "bg-gray-700 text-white" : "bg-gray-200 text-black"}`}
          >
            {mapThemes.map((theme, index) => (
              <option key={index} value={theme}>
                {theme}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Map Area */}
      <div className=" w-3/5 bg-page-bg-light dark:bg-page-bg-dark p-4 mt-2">
        <ComposableMap
          projectionConfig={{ scale: 1100, center: [-96, 37.5] }}
          width={800}
          height={500}
          style={{ width: "100%",  }}
        >
          <Geographies geography="https://unpkg.com/us-atlas/states-10m.json">
            {({ geographies }) =>
              geographies.map((geo) => (
               <Geography
  key={geo.rsmKey}
  geography={geo}
  style={{
    default: { fill: mode === "dark" ? "#6C7BBA" : "#6C7BBA", outline: "none" },
    hover: { fill: mode === "dark" ? "#6C7BBA" : "#6C7BBA", outline: "none" },
    pressed: { fill: mode === "dark" ? "#6C7BBA" : "#6C7BBA", outline: "none" },
  }}
/>

              ))
            }
          </Geographies>
          {dummyData.map((city, idx) => (
            <Marker key={idx} coordinates={[city.lon, city.lat]}>
              <circle
                r={Math.sqrt(city.severity_overall) * 1.5}
                fill={colorScale(city.severity_overall)}
                stroke="#fff"
                strokeWidth={0.5}
                onMouseEnter={(e) => handleMouseEnter(city, e)}
                onMouseLeave={handleMouseLeave}
              />
              <text
                textAnchor="middle"
                y={-10}
                style={{ fontFamily: "system-ui", fill: mode === "dark" ? "#FFFFFF" : "#5D5A6D" }}
              >
                {city.city}
              </text>
            </Marker>
          ))}
        </ComposableMap>

        {tooltipContent && (
          <div
            className={`absolute z-10 p-2 w-[10%] rounded shadow-lg text-sm ${
              mode === "dark" ? "bg-gray-800 text-white" : "bg-white text-black"
            }`}
            style={{ left: tooltipPosition.x, top: tooltipPosition.y }}
          >
            {tooltipContent.split("\n").map((line, index) => (
              <div key={index} style={{ marginBottom: "4px" }}>
                {line.trim()}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Details Section */}
      <div className="w-1/4 ml-8 p-4 mt-2  shadow-lg rounded-lg bg-white dark:bg-[#594EBC] text-black dark:text-white" style={{height:'500px'}}>
        <h2 className="text-lg font-bold mb-4">Details</h2>
        {/* Details content */}
      </div>
    </div>
  );
}

export default RiskMap;
