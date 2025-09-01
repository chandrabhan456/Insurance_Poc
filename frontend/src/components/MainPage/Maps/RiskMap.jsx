import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useStateContext } from "../../../contexts/ContextProvider";

const MapRisk = () => {
  const { loanType,setActiveCityData,cityDetails,setCityDetails } = useStateContext();
  const center = [37.0902, -95.7129];
  const zoom = 4;
  const [mapData, setMapData] = useState([]); // always use array
  const [activeCityId, setActiveCityId] = useState(null);
  const [error, setError] = useState(null); // error handling
  const [loading, setLoading] = useState(true);

  const getColor = (severity, isActive) => {
    if (isActive) return 'green';
    if (severity > 70) return 'red';
    if (severity > 60) return 'orange';
    return 'blue';
  };
useEffect(() => {
  setLoading(true);
  setError(null);
  setMapData([]); 

  const fetchData = async () => {
    try {
      const response = await fetch('http://127.0.0.1:8000/cities', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);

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

      setMapData(transformedData);
      setCityDetails(transformedData)
      // Focus on New York
      const newYorkCity = transformedData.find(
        p => p.city === 'New York' && p.state === 'NY'
      );
      if (newYorkCity) {
        setActiveCityData(newYorkCity);
        setActiveCityId(newYorkCity.id);
      }

      setLoading(false);
    } catch (error) {
      setError(error.message || 'Error fetching data');
      setLoading(false);
    }
  };

  fetchData();
}, [loanType]);

console.log("map data",mapData)
  
const handleBubble = (id, city) => {
  setActiveCityId(id);
  const cityData = mapData.find(point => point.id === id);
  setActiveCityData(cityData);

};

// Spinner component
const LoadingSpinner = ({ text }) => (
  <div className="flex justify-center w-full my-8">
    <div className="flex flex-col items-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-500 mb-2"></div>
      <div className="text-white text-base font-medium">{text || "Loading..."}</div>
    </div>
  </div>
);

const CenteredError = ({ error }) => (
  <div className="flex justify-center w-full my-8">
    <span className="text-red-500 text-base font-medium">
      Error: {error}
    </span>
  </div>
);


// ... inside your MapRisk component:

if (loading) return <LoadingSpinner text="Loading map data..." />;
if (error) return <CenteredError error={error} />;

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      style={{ height: '500px', width: '100%' }}
      scrollWheelZoom={false}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors'
      />
      {Array.isArray(mapData) && mapData.length > 0 && mapData.map((point) => {
        const isActive = point.id === activeCityId;
        return (
          <CircleMarker
            key={point.id}
            center={[point.lat, point.lon]}
            radius={isActive ? 15 : 10}
            color={getColor(point.severity, isActive)}
            fillOpacity={isActive ? 0.8 : 0.5}
            eventHandlers={{
              click: () => handleBubble(point.id, point.city),
            }}
            tabIndex={0}
          >
            <Tooltip direction="top" offset={[0, -10]} opacity={1}>
              <span>{point.city}, {point.state}: Severity {point.severity}</span>
            </Tooltip>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
};

export default MapRisk;
