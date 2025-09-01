import React from 'react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';

// Register necessary components and plugins
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, ChartDataLabels);

const Graph1 = ({ data }) => {
  // Extract category names and values from the data
  const categories = Object.keys(data.total_spending_by_category);
  const values = Object.values(data.total_spending_by_category);
const maxValue = Math.max(...values);
const yAxisMax = Math.ceil(maxValue * 1.2); // 20% headroom
  // Prepare data for the chart
  const chartData = {
    labels: categories,
    datasets: [
      {
        label: 'Total Spending by Category',
        data: values,
        backgroundColor: 'rgba(0, 123, 255, 0.8)',  // Blue color with slight transparency
        borderColor: 'rgba(0, 123, 255, 1)',        // Solid blue border
        borderWidth: 1,
      },
    ],
  };

  // Chart options
 const options = {
  indexAxis: 'y', // This makes the bars horizontal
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
      text: 'Total Spendings by Category',
      color: 'black',
      font: {
        size: 16,
        weight: 'bold',
      },
    },
  },
  scales: {
    x: {
      beginAtZero: true,
      max: yAxisMax, // <-- Set max here!
      title: {
        display: true,
        text: 'Spending Amount($)',
        color: 'grey',
      },
      ticks: {
        color: 'black',
      },
    },
    y: {
      title: {
        display: true,
        text: 'Category',
        color: 'grey',
      },
      ticks: {
        color: 'black',
      },
    },
  },
};


  return (
    <div style={{ height: '260px', width: '100%' }}> {/* Set a fixed height */}
      <Bar data={chartData} options={options} />
    </div>
  );
};

export default Graph1;
