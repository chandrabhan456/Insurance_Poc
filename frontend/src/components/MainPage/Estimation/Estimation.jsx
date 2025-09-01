import React, { useState } from "react";
import { RefreshIcon } from "@heroicons/react/outline"; // Make sure you have @heroicons/react installed
import { useStateContext } from "../../../contexts/ContextProvider";
import EstimationHome from "./EstimationHome"
import EstimationAuto from "./EstimationAuto";
// Example default form object
const defaultForm = {
  name: "",
  age: "",
  estimate: "",
};

export default function Estimation() {
  const { loanType, cityDetails } = useStateContext();  
  const [form, setForm] = useState(defaultForm);

  return (
    <div className="p-2 bg-[#0E0E12] rounded-xl shadow-md text-white">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-2xl font-bold">Estimation & Analytics</h1>
        <div className="flex space-x-4">
          <button
            className="flex items-center bg-gray-900 text-white p-2 rounded-lg  transition"
            onClick={() => setForm(defaultForm)}
            title="Reset"
          >
            <RefreshIcon className="h-6 w-6 mr-2" />
            Refresh
          </button>
        </div>
      </div>

      {/* Placeholder Content */}
      <div className="bg-gray-900 rounded-lg ">
      {loanType==='Home' ? (<>
      <EstimationHome />
      </>) : (<>
      <EstimationAuto />
        </>)}
      </div>
    </div>
  );
}
