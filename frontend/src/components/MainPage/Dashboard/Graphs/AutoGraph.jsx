import React, { useState, useEffect } from "react";
import { Bar, Scatter } from "react-chartjs-2";
import {
  Chart,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Title,
} from "chart.js";

// Register chart.js components
Chart.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Title
);

export default function AutoGraph({ barDataFromProps,IOTActive }) {
  const [activeTab, setActiveTab] = useState("Graph1");
  const [scatterData, setScatterData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Dummy API call for Graph2
useEffect(() => {
  if (IOTActive && !scatterData) {
    setLoading(true);
    fetch('http://127.0.0.1:8000/vehicle/scatter?sample_size=1000', {
      headers: {
        'accept': 'application/json'
      }
    })
      .then(res => res.json())
      .then(data => {
        // Transform API points to {x, y} for scatter plot and assign color
        const points = (data.points || []).map(p => ({
          x: p.telematics_score,
          y: p.premium_estimate,
          z:p.vehicle_risk_city,
          policy_id: p.policy_id,
          city: p.city,
          state: p.state,
          premium_estimate: p.premium_estimate
        }));

        // Assign color for each point based on vehicle_risk_city (y)
        const getColor = (y) => {
          if (y < 40) return "#10b981";      // green
          if (y < 50) return "#f59e42";      // yellow
          if (y < 60) return "#fbbf24";      // orange
          return "#ef4444";                  // red
        };

        const backgroundColors = points.map(p => getColor(p.z));

        setScatterData({
          datasets: [
            {
              label: "Telematics vs City Vehicle Risk",
              data: points,
              backgroundColor: backgroundColors,
            }
          ]
        });
        setLoading(false);
      })
      .catch(err => {
        setLoading(false);
      });
  }
}, [activeTab, scatterData,IOTActive]);

  // Bar Graph Data
  function toTitleCase(label) {
  return label
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

  const barLabels = Object.keys(barDataFromProps);
  const barValues = Object.values(barDataFromProps);
const formattedLabels = barLabels.map(toTitleCase);

  const barData = {
    labels: formattedLabels,
    datasets: [
      {
        label: "Telematics Metrics",
        data: barValues,
  backgroundColor: "#1d4ed8", // Tailwind blue-700

        borderRadius: 6,
      },
    ],
  };

  const barOptions = {
    plugins: {
      legend: {
        labels: { color: "#F3F4F6" }, // gray-100
      },
     
    },
    scales: {
      x: {
        ticks: { color: "#D1D5DB" }, // gray-300
        grid: { color: "#374151" }, // gray-700
      },
      y: {
        ticks: { color: "#D1D5DB" },
        grid: { color: "#374151" },
        beginAtZero: true,
      },
    },
    responsive: true,
    maintainAspectRatio: false,
  };

  const scatterOptions = {
  plugins: {
    legend: {
      labels: {
        color: "#F3F4F6", // gray-100 (default for all)
        generateLabels: (chart) => [
          {
            text: "0-40 (Low Risk)",
            fillStyle: "#10b981",
            strokeStyle: "#10b981",
            lineWidth: 2,
            hidden: false,
            index: 0,
            fontColor: "#F3F4F6", // gray-100
          },
          {
            text: "40-50 (Moderate Risk)",
            fillStyle: "#f59e42",
            strokeStyle: "#f59e42",
            lineWidth: 2,
            hidden: false,
            index: 1,
            fontColor: "#F3F4F6",
          },
          {
            text: "50-60 (High Risk)",
            fillStyle: "#fbbf24",
            strokeStyle: "#fbbf24",
            lineWidth: 2,
            hidden: false,
            index: 2,
            fontColor: "#F3F4F6",
          },
          {
            text: "60-100 (Very High Risk)",
            fillStyle: "#ef4444",
            strokeStyle: "#ef4444",
            lineWidth: 2,
            hidden: false,
            index: 3,
            fontColor: "#F3F4F6",
          },
        ]
      }
    },
    title: {
      display: true,
      text: "Telematics Score vs City Vehicle Risk",
      color: "#F3F4F6",
      font: { size: 18 },
    },
  },
  scales: {
    x: {
      ticks: { color: "#D1D5DB" },
      grid: { color: "#374151" },
      title: { display: true, text: "Telematics Score", color: "#F3F4F6" },
    },
    y: {
      ticks: { color: "#D1D5DB" },
      grid: { color: "#374151" },
      title: { display: true, text: "City Vehicle Risk Score", color: "#F3F4F6" },
    },
  },
  responsive: true,
  maintainAspectRatio: false,
};

  return (
    <div className="w-full  bg-gray-900 p-6 rounded-lg">
   <div style={{marginTop:'-20px'}}>
    
</div>
      <div className="h-96" style={{ marginTop: "-20px" }}>
        {" "}
        {/* Fixed height for both charts */}
        {!IOTActive &&(<>
         <Bar data={barData} options={barOptions} />
         </>)}
        {IOTActive &&
          (loading ? (
            <div className="flex items-center justify-center h-full text-gray-200">
              Loading...
            </div>
          ) : scatterData ? (
            <Scatter data={scatterData} options={scatterOptions} />
          ) : null)}
      </div>
    </div>
  );
}
