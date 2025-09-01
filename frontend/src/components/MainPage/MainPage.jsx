import React, { useState, useEffect } from "react";
import {
  HomeIcon,
  ShoppingBagIcon,
  TrendingUpIcon,
  ChartPieIcon,
  CogIcon,
} from "@heroicons/react/outline";
import { RiDashboard3Line, RiGlobalLine } from "react-icons/ri";
import { MdOutlineTableView } from "react-icons/md";
import { TbReport } from "react-icons/tb";
import { TbCloudQuestion } from "react-icons/tb";
import Overview from "./Overview/Overview";
import GlobalView from "./GlobalView";
import Dashboard from "./Dashboard/Dashboard";
import Records from "./Records/Records";
import Estimation from "./Estimation/Estimation";
import { useStateContext } from "../../contexts/ContextProvider";
import jsPDF from "jspdf";
const MainPage = () => {
  const {
    loanType,
    setLoanType,
    activeCityData,
    setActiveCityData,
    cityDetails,
    setCityDetails,
  } = useStateContext();
  const [activeTab, setActiveTab] = useState("Overview");
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch("http://127.0.0.1:8000/cities", {
          method: "GET",
          headers: { Accept: "application/json" },
        });

        if (!response.ok)
          throw new Error(`HTTP error! Status: ${response.status}`);

        const data = await response.json();
        const cities = Array.isArray(data) ? data : data?.cities || [];

        const transformedData = cities.map((item, index) => ({
          id: index,
          city: item.city,
          state: item.state,
          lat: item.lat,
          lon: item.lon,
          severity: item.severity_overall, // now matches getColor()
          population_k: item.population_k,
          rainfall: item.rainfall,
          lightning: item.lightning,
          storm: item.storm,
          earthquake: item.earthquake,
          tsunami: item.tsunami,
          landslide: item.landslide,
          avalanche: item.avalanche,
          flood: item.flood,
          risk_tier: item.risk_tier,
        }));

       
        setCityDetails(transformedData);
        // Focus on New York
        const newYorkCity = transformedData.find(
          (p) => p.city === "New York" && p.state === "NY"
        );
        if (newYorkCity) {
          setActiveCityData(newYorkCity);
         
        }
      } catch (error) {}
    };

    fetchData();
  }, [loanType]);

  const handleTabClick = (tabName) => {
    setActiveTab(tabName);
  };

  const handleButtonClick = (buttonName) => {
    setLoanType(buttonName);
  };

const handleAISummaryClick = async ( ) => {

  try {
    // Fetch AI summary from API
    const response = await fetch("http://127.0.0.1:8000/ai-summary", {
      method: "GET",
      headers: { accept: "text/plain" },
    });

    if (!response.ok) throw new Error("API error");

    const text = await response.text();

    // Generate PDF
    const doc = new jsPDF();
    const lines = doc.splitTextToSize(text, 180); // Wrap lines
    doc.text(lines, 15, 15);
    doc.save(`AI_Summary_${loanType}.pdf`);
  } catch (error) {
    console.error("Error fetching AI summary:", error);
    alert("Failed to generate AI Summary PDF.");
  } finally {
    
  }
};

  return (
    <div className="min-h-screen bg-[#0E0E12]">
      <div
  className="flex justify-between items-center mt-4 p-7 py-4"
  style={{ backgroundColor: "#0E0E12" }}
>
  {/* Left: Loan Type Buttons */}
  <div className="flex space-x-4">
    <button
      onClick={() => handleButtonClick("Home")}
      className={`px-6 py-3 text-white font-semibold rounded-lg border border-gray-500 shadow-md focus:outline-none focus:ring-2 focus:ring-opacity-50 ${
        loanType === "Home"
          ? "bg-blue-600 focus:ring-blue-500"
          : "bg-transparent hover:bg-blue-700"
      }`}
    >
      Home
    </button>
    <button
      onClick={() => handleButtonClick("Auto")}
      className={`px-6 py-3 text-white font-semibold border border-gray-500 rounded-lg shadow-md focus:outline-none focus:ring-2 focus:ring-opacity-50 ${
        loanType === "Auto"
          ? "bg-blue-600 focus:ring-blue-500"
          : "bg-transparent hover:bg-blue-700"
      }`}
    >
      Vehicle
    </button>
  </div>

  {/* Right: AI Summary Button */}
  <button
    onClick={handleAISummaryClick} // Call your function here
    className="px-6 py-3 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50"
  >
    AI Summary
  </button>
</div>

      <div className="flex bg-gray-900 p-2 rounded-lg mx-5 mt-1">
        <div
          className={`flex items-center justify-center flex-grow p-2 rounded-lg cursor-pointer transition-colors duration-300 h-12 ${
            activeTab === "Overview"
              ? "bg-gradient-to-r from-blue-800 to-blue-600 text-white"
              : "text-gray-400"
          }`}
          onClick={() => handleTabClick("Overview")}
        >
          <HomeIcon className="h-6 w-6 mr-2" />
          <span className="text-lg">Overview</span>
        </div>
        <div
          className={`flex items-center justify-center flex-grow p-2 rounded-lg cursor-pointer transition-colors duration-300 h-12 ${
            activeTab === "GlobalView"
              ? "bg-gradient-to-r from-blue-800 to-blue-600 text-white"
              : "text-gray-400"
          }`}
          onClick={() => handleTabClick("GlobalView")}
        >
          <RiGlobalLine className="h-6 w-6 mr-2" />
          <span className="text-lg">Global View</span>
        </div>
        <div
          className={`flex items-center justify-center flex-grow p-2 rounded-lg cursor-pointer transition-colors duration-300 h-12 ${
            activeTab === "Dashboard"
              ? "bg-gradient-to-r from-blue-800 to-blue-600 text-white"
              : "text-gray-400"
          }`}
          onClick={() => handleTabClick("Dashboard")}
        >
          <RiDashboard3Line className="h-6 w-6 mr-2" />
          <span className="text-lg">Dashboard</span>
        </div>
        <div
          className={`flex items-center justify-center flex-grow p-2 rounded-lg cursor-pointer transition-colors duration-300 h-12 ${
            activeTab === "Records"
              ? "bg-gradient-to-r from-blue-800 to-blue-600 text-white"
              : "text-gray-400"
          }`}
          onClick={() => handleTabClick("Records")}
        >
          <MdOutlineTableView className="h-6 w-6 mr-2" />
          <span className="text-lg">Records</span>
        </div>
        <div
          className={`flex items-center justify-center flex-grow p-2 rounded-lg cursor-pointer transition-colors duration-300 h-12 ${
            activeTab === "Estimation"
              ? "bg-gradient-to-r from-blue-800 to-blue-600 text-white"
              : "text-gray-400"
          }`}
          onClick={() => handleTabClick("Estimation")}
        >
          <TbCloudQuestion className="h-6 w-6 mr-2" />
          <span className="text-lg">Estimation</span>
        </div>
      </div>
      {activeTab === "Overview" && (
        <>
          <Overview />
        </>
      )}
      {activeTab === "GlobalView" && (
        <>
          <GlobalView />
        </>
      )}
      {activeTab === "Dashboard" && (
        <>
          <div className="p-5">
            <Dashboard />
          </div>
        </>
      )}
      {activeTab === "Records" && (
        <>
          <div className="p-5 rounded-lg">
            <Records />
          </div>
        </>
      )}
      {activeTab === "Estimation" && (
        <>
          <div className="p-5 rounded-lg">
            <Estimation />
          </div>
        </>
      )}
    </div>
  );
};

export default MainPage;
