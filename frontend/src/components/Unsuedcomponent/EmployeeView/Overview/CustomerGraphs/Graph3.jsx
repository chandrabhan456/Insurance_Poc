import React from 'react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';

// Register necessary components and plugins
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, ChartDataLabels);

const Graph3 = ({ data }) => {
  // Extract card names and revenue values from the data
  const cards = Object.keys(data.revenue_by_card);
  const revenues = Object.values(data.revenue_by_card);
const maxValue = Math.max(...revenues);
const yAxisMax = Math.ceil(maxValue * 2); // 20% headroom
  // Prepare data for the chart
  const chartData = {
    labels: cards,
    datasets: [
      {
        label: 'Revenue by Card',
        data: revenues,
            backgroundColor: 'rgba(0, 123, 255, 0.8)',  // Blue color with slight transparency
        borderColor: 'rgba(0, 123, 255, 1)',        // Solid blue border
   borderWidth: 1,
      },
    ],
  };

  // Chart options
 const options = {
  indexAxis: 'y', // Horizontal bars
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false,
    },
    datalabels: {
      align: 'end',
      anchor: 'end',
      formatter: (value) => `$${value}`,
      color: 'black',
    },
    title: {
      display: true,
      text: 'Revenue Generated for Credit Card Campaign',
      color: 'black',
      font: {
        size: 16,
        weight: 'bold',
      },
      padding: {
        bottom: 20,
      },
    },
  },
  scales: {
    x: {
      beginAtZero: true, // Value axis, so put this here
      max: yAxisMax, // <-- Set your max value here!
      title: {
        display: true,
        text: 'Revenue',
        color: 'grey',
        font: {
          size: 14,
          weight: 'bold',
        },
      },
      ticks: {
        color: 'black',
        font: {
          size: 12,
        },
      },
    },
    y: {
      title: {
        display: true,
        text: 'Card Type',
        color: 'grey',
        font: {
          size: 14,
          weight: 'bold',
        },
      },
      ticks: {
        color: 'black',
        font: {
          size: 12,
        },
      },
    },
  },
};



  return <Bar data={chartData} options={options} />;
};

export default Graph3;
