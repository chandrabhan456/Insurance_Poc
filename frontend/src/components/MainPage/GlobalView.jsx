import React, { useState } from "react";
import RiskMap from "./Maps/RiskMap";
import Details from "./Maps/Details";
import { TbZoomScan } from "react-icons/tb";
import FullScreenModal from "./FullScreenModal";
import { RefreshIcon } from "@heroicons/react/outline";
import { useStateContext } from "../../contexts/ContextProvider";
const GlobalView = () => {
   const {
   filter1, setFilter1,activeCityData,
  } = useStateContext();
  const [isFullScreen, setIsFullScreen] = useState(false);
  const[activeZoom,setActiveZoom] = useState(null)
  const handleZoomClick = (e, Type) => {
    e.stopPropagation(); // Prevent triggering the collapse/expand
    setIsFullScreen(true);
    setActiveZoom(Type)
  };
console.log("active city Data",activeCityData)
  return (
    <div className="min-h-screen bg-[#0E0E12] p-6 text-white">
       <div className="flex justify-between items-center mb-2">
             <h1 className="text-2xl font-bold">US Region Weather Details</h1>
             <div className="flex space-x-4">
               <button className="flex items-center bg-gray-900 text-white p-2 rounded-lg">
                 <RefreshIcon className="h-6 w-6 mr-2" />
                 Refresh
               </button>
             </div>
           </div>

      <div className="flex flex-wrap">
        {/* Overview Section - 60% Width */}
        <div className="w-full lg:w-3/5  mb-4">
          <div className="bg-gray-900 p-2 rounded-lg h-full">
            <div className="flex justify-between mb-4">
              <h2 className="text-xl font-semibold">Overview</h2>
              <TbZoomScan
                onClick={(e) => handleZoomClick(e, "map")}
                className="text-gray-400 text-xl cursor-pointer"
              />
            </div>
          {!isFullScreen &&  <RiskMap />}
          </div>
        </div>

        {/* Details Section - 40% Width */}
        <div className="w-full lg:w-2/5 px-2 mb-4">
          <div className="bg-gray-900 p-2 rounded-lg h-full">
            <div className="flex justify-between mb-4">
              <h2 className="text-xl ml-2 font-semibold">Details  <span className="text-green-400 ml-2 font-semibold ">({activeCityData!=null && (activeCityData.city)})</span></h2>
              <TbZoomScan
                onClick={(e) => handleZoomClick(e, "details")}
                className="text-gray-400 text-xl cursor-pointer"
              />
            </div>
         {activeCityData!=null &&   <Details />}
          </div>
          {handleZoomClick && (
            <>
              <FullScreenModal
                isOpen={isFullScreen}
                onClose={() => setIsFullScreen(false)}
              >
                {" "}
                <div className="w-full min-h-screen">{activeZoom==='map' ? <RiskMap /> :<Details />}</div>
              </FullScreenModal>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default GlobalView;
