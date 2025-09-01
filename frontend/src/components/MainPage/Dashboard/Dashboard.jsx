import React, { useState, useEffect } from "react";
import { RefreshIcon } from "@heroicons/react/outline";
import { FaArrowDown } from "react-icons/fa";
import TableView from "./TableView"; // Ensure TableView is correctly imported
import { useStateContext } from "../../../contexts/ContextProvider";
import HomeGraph from "./Graphs/HomeGraph";
import AutoGraph from "./Graphs/AutoGraph";
const Dashboard = () => {
  const { loanType, cityDetails } = useStateContext();

  const [dashboardKPIS, setDashboardKPIS] = useState(null);
  const [loadingKPIS, setLoadingKPIS] = useState(false);
  const [errorKPIS, setErrorKPIS] = useState(null);
  const [policies, setPolicies] = useState(null);
  const [selectedCity, setSelectedCity] = useState("Austin");
  const [selectedState, setSelectedState] = useState("TX");
  const [graphData, setGraphData] = useState(null);
  const [activeTab, setActiveTab] = useState("Graph");
  const [dashboardKPI2, setDashboardKPI2] = useState(null);
  const [vehicleIOT,setVehicleIOT] =useState(null)
  const [isToggled, setIsToggled] = useState(false);
  const handleCityChange = (e) => {
    const cityName = e.target.value;

    // Find the city object in your cityDetails array
    const cityObj = cityDetails.find((c) => c.city === cityName);

    if (cityObj) {
      setSelectedCity(cityObj.city);
      setSelectedState(cityObj.state);
    } else {
      setSelectedCity("");
      setSelectedState("");
    }
  };

  const formatKPIKey = (key) =>
    key
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  const isDownIconKey = (formattedKey) => formattedKey === "Avg Metric";

  const getRandomValue = () => parseFloat((Math.random() * 4 - 2).toFixed(0)); // -2% to +2%

  const getColor = (value) => {
    if (value > 0) return "text-green-500";
    if (value < 0) return "text-red-500";
    return "text-gray-400";
  };

  useEffect(() => {
    setLoadingKPIS(true);
    setPolicies(null);
    setGraphData(null);
    
    const url = `http://127.0.0.1:8000/drilldown/city?lob=${encodeURIComponent(
      loanType
    )}&city=${encodeURIComponent(selectedCity)}&state=${encodeURIComponent(
      selectedState
    )}`;

    fetch(url, {
      method: "GET",
      headers: {
        accept: "application/json",
      },
    })
      .then((response) => {
        if (!response.ok)
          throw new Error(`Network response was not ok: ${response.status}`);
        return response.json();
      })
      .then((data) => {
        setTimeout(() => {
          setDashboardKPIS(data.kpis);
          if (loanType === "Home") {
            setGraphData(data.hazard_profile);
          } else {
            setGraphData(data.iot_means);
          }
          setPolicies(data.policies);
          setErrorKPIS(null);
          setLoadingKPIS(false);
        }, 2000);
      })
      .catch((error) => {
        setTimeout(() => {
          setErrorKPIS(error.message);
          setPolicies(null);
          setGraphData(null);
          setDashboardKPIS(null);
          setLoadingKPIS(false);
        }, 2000);
      });
  }, [loanType, selectedCity]);

  

  useEffect(() => {
    if (loanType === "Auto") {
      fetch('http://127.0.0.1:8000/vehicle/iot-metrics', {
        headers: { 'accept': 'application/json' }
      })
        .then(res => res.json())
        .then(data => {
          setVehicleIOT(data.risky_drivers);
          setDashboardKPI2(data.kpis);
        })
        .catch(err => {
          setVehicleIOT(null);
          setDashboardKPI2(null);
        });
    }
  }, [loanType]);

  // ...rest of your component


  return (
    <div className="p-2 rounded-[40px] ">
      {/* Header */}
     <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
      <h2 className="text-2xl text-white font-bold">
        {selectedCity || "Select City"}, Drilldown
      </h2>

         <div className="flex items-center gap-4">
        {/* IoT Vehicle Label */}
      {loanType==='Auto' && (<>  <span className="text-white font-medium">IOT Vehicle</span>

        {/* Toggle Button */}
        <button
          onClick={() => setIsToggled(!isToggled)}
          className={`w-16 h-8 rounded-full transition-colors duration-300 relative ${
            isToggled ? "bg-green-500" : "bg-gray-600"
          }`}
        >
          <span
            className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md transform transition-transform duration-300 ${
              isToggled ? "translate-x-8" : ""
            }`}
          ></span>
          </button>
          </>)}
        {/* Dropdown */}
        <select
          className="text-white bg-gray-900 rounded px-4 py-2 outline-none shadow-sm focus:ring-2 border border-gray-700"
          value={selectedCity}
          onChange={handleCityChange}
        >
          <option value="">All Cities</option>
          {cityDetails.map((c) => (
            <option key={c.id} value={c.city}>
              {c.city}, {c.state}
            </option>
          ))}
        </select>
      </div>
      </div>
      {/* KPI + Graph Section */}
      <div className="flex flex-col lg:flex-row gap-4 min-h-[500px]">
        {/* Left 40%: KPI Cards */}
        {loanType === "Home" ? (
          <>
            <div className="lg:w-2/5 w-full bg-gray-900 p-4 rounded-lg flex flex-col">
              {loadingKPIS ? (
                <div className="flex justify-center items-center h-40">
                  <div className="flex flex-col items-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-4 border-b-4 border-blue-500 mb-2"></div>
                    <div className="text-gray-400 text-base font-medium">
                      Loading KPIs...
                    </div>
                  </div>
                </div>
              ) : errorKPIS ? (
                <div className="text-center text-red-500">{errorKPIS}</div>
              ) : dashboardKPIS ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4">
                  {Object.entries(dashboardKPIS).map(([key, value], idx) => {
                    const formattedKey = formatKPIKey(key);
                    const roundedValue =
                      typeof value === "number"
                        ? Number.isInteger(value)
                          ? value
                          : parseFloat(value.toFixed(0))
                        : value;

                    const randomPercent = getRandomValue();
                    const colorClass = getColor(randomPercent);

                    return (
                      <div
                        key={idx}
                        className="p-4 rounded-lg bg-[#005eb833] text-white border border-blue-600"
                      >
                        <h3 className="text-lg">{formattedKey}</h3>
                        <div className="text-2xl font-bold flex items-center">
                          {roundedValue}
                          {formattedKey === "Avg Metric" && (
                            <span className="ml-1">%</span>
                          )}
                          {isDownIconKey(formattedKey) && (
                            <FaArrowDown className="ml-2 text-red-500" />
                          )}
                        </div>
                        <div className={`text-lg font-semibold ${colorClass}`}>
                          {randomPercent}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center text-gray-400">
                  No KPI data available
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="lg:w-2/5 w-full bg-gray-900 p-4 rounded-lg flex flex-col">
             
              {!isToggled  ? (
                <>
                  {loadingKPIS ? (
                    <div className="flex justify-center items-center h-40">
                      <div className="flex flex-col items-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-t-4 border-b-4 border-blue-500 mb-2"></div>
                        <div className="text-gray-400 text-base font-medium">
                          Loading KPIs...
                        </div>
                      </div>
                    </div>
                  ) : errorKPIS ? (
                    <div className="text-center text-red-500">{errorKPIS}</div>
                  ) : dashboardKPIS ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4">
                      {Object.entries(dashboardKPIS).map(
                        ([key, value], idx) => {
                          const formattedKey = formatKPIKey(key);
                          const roundedValue =
                            typeof value === "number"
                              ? Number.isInteger(value)
                                ? value
                                : parseFloat(value.toFixed(0))
                              : value;

                          const randomPercent = getRandomValue();
                          const colorClass = getColor(randomPercent);

                          return (
                            <div
                              key={idx}
                              className="p-4 rounded-lg bg-[#005eb833] text-white border border-blue-600"
                            >
                              <h3 className="text-lg">{formattedKey}</h3>
                              <div className="text-2xl font-bold flex items-center">
                                {roundedValue}
                                {formattedKey === "Avg Metric" && (
                                  <span className="ml-1">%</span>
                                )}
                                {isDownIconKey(formattedKey) && (
                                  <FaArrowDown className="ml-2 text-red-500" />
                                )}
                              </div>
                              <div
                                className={`text-lg font-semibold ${colorClass}`}
                              >
                                {randomPercent}%
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
                  ) : (
                    <div className="text-center text-gray-400">
                      No KPI data available
                    </div>
                  )}
                </>
              ) : (
                <>
                
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4">
                      {Object.entries(dashboardKPI2).map(
                        ([key, value], idx) => {
                          const formattedKey = formatKPIKey(key);
                          const roundedValue =
                            typeof value === "number"
                              ? Number.isInteger(value)
                                ? value
                                : parseFloat(value.toFixed(0))
                              : value;

                          const randomPercent = getRandomValue();
                          const colorClass = getColor(randomPercent);

                          return (
                            <div
                              key={idx}
                              className="p-4 rounded-lg bg-[#005eb833] text-white border border-blue-600"
                            >
                              <h3 className="text-lg">{formattedKey}</h3>
                              <div className="text-2xl font-bold flex items-center">
                                {roundedValue}%
                                {formattedKey === "Avg Metric" && (
                                  <span className="ml-1">%</span>
                                )}
                                {isDownIconKey(formattedKey) && (
                                  <FaArrowDown className="ml-2 text-red-500" />
                                )}
                              </div>
                              <div
                                className={`text-lg font-semibold ${colorClass}`}
                              >
                                {randomPercent}%
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
               
                </>
              )}
            </div>
          </>
        )}
        {/* Right 60%: Graph / Details */}
        <div className="lg:w-3/5 w-full bg-gray-900 p-4 rounded-lg flex flex-col">
          <div className="flex flex-col text-gray-400">
            {loadingKPIS ? (
              <div className="flex justify-center items-center h-40">
                <div className="flex flex-col items-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-4 border-b-4 border-blue-500 mb-2"></div>
                  <div className="text-gray-400 text-base font-medium">
                    Loading Visualization...
                  </div>
                </div>
              </div>
            ) : (
              <>
                {loanType === "Home" && graphData != null && (
                  <HomeGraph hazard_profile={graphData} />
                )}
                {loanType === "Auto" && graphData != null && (<>
                 {isToggled && (<>
                 <nav className="flex space-x-4 mb-6">
                    <button
                      className={`
            text-lg cursor-pointer px-4 py-2 rounded-md transition


            ${
              activeTab === "Graph"
                ? "font-bold border-none text-gray-300 bg-gray-800"
                : "text-gray-300 hover:bg-gray-700"
            }
          `}
                      onClick={() => setActiveTab("Graph")}
                      type="button"
                    >
                      Plot
                    </button>
                 {loanType==='Auto' && (<>  <button
                      className={`
            text-lg cursor-pointer px-4 py-2 rounded-md transition
            ${
              activeTab === "Table"
                ? "font-bold border-none text-gray-300 bg-gray-800"
                : "text-gray-300 hover:bg-gray-700"
            }
          `}
                      onClick={() => setActiveTab("Table")}
                      type="button"
                    >
                      Risky Drivers
                    </button>
                    </>) }
                  </nav>
                  </>)}
                  {activeTab==="Graph" && (<>
                  <AutoGraph barDataFromProps={graphData} IOTActive={isToggled} />
                  </>)}
                    {activeTab==="Table" && (<>
           <TableView data1={policies} data2={vehicleIOT} />
                  </>)}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
     {/* <div className="mt-2">
      {loanType === 'Home' ? <TableView data1={policies} data2 ='' /> : <TableView data1={policies} data2={vehicleIOT} />}
      </div>*/}
    </div>
  );
};

export default Dashboard;
