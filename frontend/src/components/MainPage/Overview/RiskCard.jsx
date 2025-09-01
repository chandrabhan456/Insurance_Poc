import { useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

// Helper for main risk bar color
function getRiskColor(name) {
  switch (name) {
    case "High":
      return "bg-blue-600";
    case "Elevated":
      return "bg-orange-400";
    case "Medium":
      return "bg-yellow-400";
    case "Low":
      return "bg-green-500";
    default:
      return "bg-blue-600";
  }
}

// Gradient colors for pie slices
const PIE_COLORS = [
  { id: "grad1", start: "#34d399", end: "#059669" }, // Green
  { id: "grad2", start: "#60a5fa", end: "#2563eb" }, // Blue
  { id: "grad3", start: "#f87171", end: "#b91c1c" }, // Red
  { id: "grad4", start: "#fbbf24", end: "#b45309" }, // Yellow
  { id: "grad5", start: "#a78bfa", end: "#6d28d9" }, // Purple
  { id: "grad6", start: "#f472b6", end: "#be185d" }, // Pink
  { id: "grad7", start: "#38bdf8", end: "#0369a1" }, // Cyan
];

// Custom label to show percentage
const renderCustomizedLabel = ({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent,
}) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
  const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central"
      fontSize={12}
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

const chartShadow = { filter: "drop-shadow(0px 6px 8px rgba(0,0,0,0.5))" };

function RiskCard({ title, resourceData }) {
  const [expanded, setExpanded] = useState(
    Array(resourceData.length).fill(false)
  );

  const toggleExpand = (idx) => {
    setExpanded((exp) => exp.map((val, i) => (i === idx ? !val : val)));
  };

  return (
    <div className="w-full px-2" style={{ marginTop: "-20px" }}>
      <div className="bg-gray-900 p-6 rounded-lg h-[340px] flex flex-col">
        <h2 className="text-xl font-semibold mb-4 flex-shrink-0">{title}</h2>

        {/* Scrollable content */}
        <div className="space-y-4 overflow-y-auto flex-1 pr-2">
          {resourceData.map((item, index) => (
            <div key={index} className="border-b border-gray-700 pb-2">
              {/* Title & toggle */}
          
              <div
                className="flex items-center justify-between mb-1 cursor-pointer"
                onClick={() => toggleExpand(index)}
              >
                <span className="text-lg">{item.name}</span>
                <div className="flex items-center space-x-2">
                  <div >
                  <span className="text-sm font-medium text-gray-300">
                    {item.percentage}
                  </span>
                  </div>
                  <span>{expanded[index] ? "▲" : "▼"}</span>
                </div>
              </div>

              {/* Main risk bar */}
              <div className="w-full bg-gray-700 rounded-full dark:bg-gray-800 h-2.5 mb-2">
                <div
                  className={`${getRiskColor(item.name)} h-2.5 rounded-full`}
                  style={{ width: item.percentage }}
                ></div>
              </div>

              {/* SubRisks Pie Chart */}
              {expanded[index] && (
                <div className="flex flex-col items-center">
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart style={chartShadow}>
                      {/* Gradients directly in SVG */}
                      <defs>
                        {PIE_COLORS.map((grad) => (
                          <radialGradient
                            key={grad.id}
                            id={grad.id}
                            cx="50%"
                            cy="50%"
                            r="50%"
                          >
                            <stop offset="0%" stopColor={grad.start} />
                            <stop offset="100%" stopColor={grad.end} />
                          </radialGradient>
                        ))}
                      </defs>

                      <Pie
                        data={item.subRisks.map((s) => ({
                          name: s.name,
                          value: parseFloat(s.percentage),
                        }))}
                        dataKey="value"
                        nameKey="name"
                        cx="40%"
                        cy="50%"
                        outerRadius={80}
                        innerRadius={40}
                        labelLine={false}
                        label={renderCustomizedLabel}
                      >
                        {item.subRisks.map((_, i) => (
                          <Cell
                            key={`cell-${i}`}
                            fill={`url(#${
                              PIE_COLORS[i % PIE_COLORS.length].id
                            })`}
                          />
                        ))}
                      </Pie>

                      <Tooltip
                        contentStyle={{
                          backgroundColor: "white",
                          borderRadius: "6px",
                          border: "none",
                          color: "#000",
                        }}
                      />
                      <Legend
                        layout="vertical"
                        align="right"
                        verticalAlign="middle"
                        wrapperStyle={{
                          color: "#fff",
                          fontSize: "0.85rem",
                          paddingLeft: "10px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default RiskCard;
