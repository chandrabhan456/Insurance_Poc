import React from 'react';
import { useStateContext } from "../../../contexts/ContextProvider";
// Dummy data
const data = {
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
  risk_tier: 'High',
};

const Details = () => {
   const { loanType,activeCityData } = useStateContext();
   console.log('active city Data',activeCityData)
  const labelStyle = {
    fontWeight: 'bold',
    color: '#6B7280', // Tailwind's slate-500 for labels
    marginBottom: '4px',
  };

  const valueStyle = {
    color: '#F3F4F6', // Tailwind's slate-100 for values
    marginBottom: '16px',
  };

  const containerStyle = {
    backgroundColor: '#111827', // Tailwind's gray-900
    padding: '16px',
    borderRadius: '8px',

  };

  const rowStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '6px',
  };

  const columnStyle = {
    flex: '1',
  };

  return (

    <div style={{marginTop:'-15px'}}>
        {activeCityData && (<><div className='mb-8' style={containerStyle}>
      <div>
        <div style={labelStyle}>Population (in 000s):</div>
        <div style={valueStyle}>{activeCityData.population_k}</div>
      </div>
      <div>
        <div style={labelStyle}>Rainfall (mm):</div>
        <div style={valueStyle}>{activeCityData.rainfall.toFixed(2)}</div>
      </div>
      <div style={rowStyle}>
        <div style={columnStyle}>
          <div style={labelStyle}>Lightning (incidents):</div>
          <div style={valueStyle}>{activeCityData.lightning.toFixed(2)}</div>
        </div>
        <div style={columnStyle}>
          <div style={labelStyle}>Storm (severity):</div>
          <div style={valueStyle}>{activeCityData.storm.toFixed(2)}</div>
        </div>
      </div>
      <div style={rowStyle}>
        <div style={columnStyle}>
          <div style={labelStyle}>Earthquake (severity):</div>
          <div style={valueStyle}>{activeCityData.earthquake.toFixed(2)}</div>
        </div>
        <div style={columnStyle}>
          <div style={labelStyle}>Tsunami (risk):</div>
          <div style={valueStyle}>{activeCityData.tsunami.toFixed(2)}</div>
        </div>
      </div>
      <div style={rowStyle}>
        <div style={columnStyle}>
          <div style={labelStyle}>Landslide (risk):</div>
          <div style={valueStyle}>{activeCityData.landslide.toFixed(2)}</div>
        </div>
        <div style={columnStyle}>
          <div style={labelStyle}>Avalanche (risk):</div>
          <div style={valueStyle}>{activeCityData.avalanche.toFixed(2)}</div>
        </div>
      </div>
      <div style={rowStyle}>
        <div style={columnStyle}>
          <div style={labelStyle}>Flood (risk):</div>
          <div style={valueStyle}>{activeCityData.flood.toFixed(2)}</div>
        </div>
        <div style={columnStyle}>
          <div style={labelStyle}>Overall Severity:</div>
          <div style={valueStyle}>{activeCityData.severity}</div>
        </div>
      </div>
      <div>
        <div style={labelStyle}>Risk Tier:</div>
        <div style={valueStyle}>{activeCityData.risk_tier}</div>
      </div>
    </div>
    </>)}
    </div>
  );
};

export default Details;
