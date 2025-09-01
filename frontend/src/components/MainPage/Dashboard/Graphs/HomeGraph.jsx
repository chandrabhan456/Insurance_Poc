import React from "react";
import { Radar } from "react-chartjs-2";
import { Chart, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js';

// Register necessary chart components
Chart.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const options = {
  scales: {
    r: {
      angleLines: { color: "#374151" }, // gray-700
      grid: { color: "#374151" },       // gray-700
      pointLabels: {
        color: "#F3F4F6",               // gray-100
        font: { size: 14, weight: 'bold' }
      },
      ticks: {
        color: "#D1D5DB",               // gray-300
        backdropColor: "transparent",
        stepSize: 20,
        font: { size: 12 },
      },
      min: 0,
      max: 100,
    },
  },
  plugins: {
    legend: {
      labels: { color: "#F3F4F6" }, // gray-100
    },
  },
};

export default function Graph({ hazard_profile }) {
  const data = {
    labels: Object.keys(hazard_profile),
    datasets: [
      {
        label: 'Hazard Profile',
        data: Object.values(hazard_profile),
        backgroundColor: 'rgba(99, 102, 241, 0.3)', // indigo-500 with opacity
        borderColor: 'rgba(99, 102, 241, 1)',
        borderWidth: 2,
        pointBackgroundColor: 'rgba(99, 102, 241, 1)',
      },
    ],
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-gray-900 p-6 rounded-lg">
      <Radar data={data} options={options} />
    </div>
  );
}
