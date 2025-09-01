import React, { useState, useEffect } from "react";
import { RefreshIcon } from "@heroicons/react/outline";
import RiskCard from "./RiskCard";

import { FaArrowUp, FaArrowDown } from "react-icons/fa";

import { useStateContext } from "../../../contexts/ContextProvider";
// Dummy data for resource usage
const resourceData = [
  {
    name: "High",
    percentage: "52%",
    subRisks: [
      { name: "Rainfall", percentage: "78%" },
      { name: "Lightning", percentage: "65%" },
      { name: "Storm", percentage: "82%" },
      { name: "Earthquake", percentage: "90%" },
      { name: "Tsunami", percentage: "40%" },
      { name: "Landslide", percentage: "55%" },
      { name: "Avalanche", percentage: "32%" },
      { name: "Flood", percentage: "60%" },
    ],
  },
  {
    name: "Elevated",
    percentage: "98%",
    subRisks: [
      { name: "Rainfall", percentage: "85%" },
      { name: "Lightning", percentage: "92%" },
      { name: "Storm", percentage: "89%" },
      { name: "Earthquake", percentage: "80%" },
      { name: "Tsunami", percentage: "70%" },
      { name: "Landslide", percentage: "78%" },
      { name: "Avalanche", percentage: "60%" },
      { name: "Flood", percentage: "88%" },
    ],
  },
  {
    name: "Medium",
    percentage: "82%",
    subRisks: [
      { name: "Rainfall", percentage: "42%" },
      { name: "Lightning", percentage: "55%" },
      { name: "Storm", percentage: "50%" },
      { name: "Earthquake", percentage: "45%" },
      { name: "Tsunami", percentage: "30%" },
      { name: "Landslide", percentage: "52%" },
      { name: "Avalanche", percentage: "28%" },
      { name: "Flood", percentage: "48%" },
    ],
  },
  {
    name: "Low",
    percentage: "27%",
    subRisks: [
      { name: "Rainfall", percentage: "15%" },
      { name: "Lightning", percentage: "10%" },
      { name: "Storm", percentage: "18%" },
      { name: "Earthquake", percentage: "20%" },
      { name: "Tsunami", percentage: "8%" },
      { name: "Landslide", percentage: "12%" },
      { name: "Avalanche", percentage: "7%" },
      { name: "Flood", percentage: "19%" },
    ],
  },
];
const Overview = () => {
  // Updated dummy data for system performance KPIs without icons
  const { loanType, setLoanType } = useStateContext();

  const [overviewKPIS, setOverviewKPIS] = useState(null);
  const [loadingKPIS, setLoadingKPIS] = useState(false);
  const [errorKPIS, setErrorKPIS] = useState(null);

  function formatKPIKey(key) {
    return key
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  function isDownIconKey(formattedKey) {
    return formattedKey === "Avg Metric";
  }

useEffect(() => {
  setLoadingKPIS(true);

  // Build the API URL dynamically based on loanType
  const url = `http://127.0.0.1:8000/aggregates/cities?lob=${encodeURIComponent(
    loanType
  )}&metric=combined_home_risk`;

  fetch(url, {
    method: "GET",
    headers: {
      accept: "application/json",
    },
  })
    .then((response) => {
      if (!response.ok) throw new Error(`Network response was not ok: ${response.status}`);
      return response.json();
    })
    .then((data) => {
      setTimeout(() => {
        setOverviewKPIS(data.kpis);
        setErrorKPIS(null);
        setLoadingKPIS(false);
      }, 2000); // <-- Keep 2-second delay
    })
    .catch((error) => {
      setTimeout(() => {
        setErrorKPIS(error.message);
        setOverviewKPIS(null);
        setLoadingKPIS(false);
      }, 2000); // <-- Keep 2-second delay
    });
}, [loanType]);

function getRandomValue() {
  // Random float between -2 and 2, rounded to 2 decimals
  return parseFloat((Math.random() * 4 - 2).toFixed(0));
}

function getColor(value) {
  if (value > 0) return "text-green-500";
  if (value < 0) return "text-red-500";
  return "text-gray-400";
}
  return (
    <div className="min-h-screen bg-[#0E0E12] p-6 text-white">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-2xl font-bold">Overview & Analytics</h1>
        <div className="flex space-x-4">
          <button className="flex items-center bg-gray-900 text-white p-2 rounded-lg">
            <RefreshIcon className="h-6 w-6 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap -mx-2 items-stretch">
        {/* System Performance Section (60%) */}
        <div className="w-full lg:w-3/5 px-2 mb-4">
          <div className="bg-gray-900 p-6 rounded-lg h-[370px] flex flex-col">
            <h2 className="text-xl font-semibold mb-4">Insurance</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 flex-1 overflow-y-auto">
              {loadingKPIS ? (
                <div className="col-span-full flex justify-center my-8">
                  <div className="flex flex-col items-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-4 border-b-4 border-blue-500 mb-2"></div>
                    <div className="text-gray-700 text-base font-medium">
                      Loading KPIs...
                    </div>
                  </div>
                </div>
              ) : errorKPIS ? (
                <div className="col-span-full flex justify-center my-8">
                  <span className="text-red-500 text-base font-medium">
                    {errorKPIS}
                  </span>
                </div>
              ) : overviewKPIS ? (
  Object.entries(overviewKPIS)
  .slice(0, -1) // remove the last item
  .map(([key, value], idx) => {
    const formattedKey = formatKPIKey(key);
    const roundedValue =
      typeof value === "number"
        ? Number.isInteger(value)
          ? value
          : parseFloat(value.toFixed(0))
        : value;

    // Generate random value between -2 and 2
    const randomPercent = getRandomValue();

    // Get color class based on value
    const colorClass = getColor(randomPercent);

    return (
      <div
        key={idx}
        className="p-2 rounded-lg flex flex-col bg-[#005eb833] text-white border border-blue-600"
      >
        <h3 className="text-lg">{formattedKey}</h3>
        <div className="text-2xl font-bold flex items-center">
          {roundedValue}
           {formattedKey === "Avg Metric" && (
          <span className={`ml-1 text-white`}>%</span>
        )}
          {isDownIconKey(formattedKey) ? (
            <FaArrowDown className="ml-2 text-red-500" />
          ) : (
            ""
          )}
        </div>
        <div className={`text-lg font-semibold  ${colorClass}`}>
          {randomPercent}%
        </div>
      </div>
    );
  })
) : null}
            </div>
          </div>
        </div>

        {/* Resource Usage Section (40%) */}
        <div className="w-full lg:w-2/5 ">
          <div className="bg-gray-900 p-6 rounded-lg h-[370px] flex flex-col">
            <RiskCard title="Risk" resourceData={resourceData} scrollable />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Overview;
