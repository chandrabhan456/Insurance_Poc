import React from "react";
import { useStateContext } from "../../contexts/ContextProvider";
import RiskMap from "./RiskMap";
// Dummy data for the KPIs
const DUMMY_DASHBOARD_DATA = [
  {
    value: "2,200",
    label: "Total Policies",
    icon: "📑",
    change: "+10%",
    changeColor: "#22c55e",
  },
  {
    value: "$510,984,679",
    label: "Total Insurance Value",
    icon: "💵",
    change: "+5%",
    changeColor: "#22c55e",
  },
  {
    value: "$192,892,585",
    label: "TIV at Risk",
    icon: "🚨",
    change: "+3%",
    changeColor: "#22c55e",
  },
  {
    value: "51",
    label: "Cities Covered",
    icon: "🏙️",
    change: "+2",
    changeColor: "#22c55e",
  },
  {
    value: "56.2",
    label: "Avg. Overall Severity",
    icon: "⚠️",
    change: "-1.5%",
    changeColor: "#ef4444",
  },
];

function GlobalDashboard() {
  const { mode } = useStateContext();

  return (
    <div className={mode === "dark" ? "dark" : ""}>
      <div className="min-h-screen bg-page-bg-light dark:bg-page-bg-dark px-4 py-8">
        {/* KPI Cards */}
        <div className="flex flex-wrap gap-6 justify-center">
          {DUMMY_DASHBOARD_DATA.map((card, idx) => (
            <div
              key={idx}
              className="rounded-[10px] shadow-lg flex items-center justify-between px-6 py-5 w-full sm:w-[calc(50%-12px)] xl:w-[calc(25%-18px)]"
              style={{
                background:
                  mode === "dark"
                    ? "linear-gradient(106deg, #352F6E 0%, #594EBC 100%)"
                    : "white",
                maxWidth: 260,
                height: 132,
                minWidth: 150,
                color: "#fff",
              }}
            >
              {/* Icon */}
              <div className="flex items-center justify-center mr-6 h-16 w-16 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white text-2xl shadow-lg">
                {card.icon}
              </div>
              {/* Text */}
              <div className="flex flex-col justify-center flex-1 items-end text-right">
                <div className="text-gray-900 text-sm font-semibold mb-2 uppercase tracking-wide dark:text-[#e0e5fa]">
                  {card.label}
                </div>
                <div className="text-black dark:text-[#e0e5fa] text-[1.35rem] font-extrabold">
                  {card.value}
                </div>
               
              </div>
              
            </div>
          ))}
        </div>
        <div>
          <RiskMap />
        </div>
      </div>
    </div>
  );
}

export default GlobalDashboard;
