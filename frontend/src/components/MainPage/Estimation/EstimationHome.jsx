import React, { useState, useEffect, useRef } from "react";
import { HiRefresh as RefreshIcon } from "react-icons/hi";
import { useStateContext } from "../../../contexts/ContextProvider";

// Helper for debounce
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debounced;
}

const defaultForm = {
  customer_name: "John Doe",
  city: "Albuquerque",
  state: "NM",
  sum_insured: 400000,
  years_since_structural_update: 5,
  plan_id: "P2",
};

const EstimationHome = () => {
  const { loanType, cityDetails } = useStateContext();
  const [form, setForm] = useState(defaultForm);
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);

  // Debounced form for API call
  const debouncedForm = useDebounce(form, 500);

  // API call on any form change
useEffect(() => {
  const fetchQuote = async () => {
    setLoading(true);
    setApiError(null);
    setQuote(null);

    try {
      const response = await fetch("http://127.0.0.1:8000/quotes/home", {
        method: "POST",
        headers: {
          accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(debouncedForm),
      });

      if (!response.ok) throw new Error("API error");
      const data = await response.json();

      // Wait 1 second before updating the UI
      setTimeout(() => {
        setQuote(data);
        setLoading(false);
      }, 1000);

    } catch (err) {
      setApiError("Could not fetch estimate.");
      setLoading(false);
    }
  };

  fetchQuote();
}, [debouncedForm]);

  // Input change handler
  const handleChange = (e) => {
    const { name, value } = e.target;
    // For numbers, ensure number type
    setForm((prev) => ({
      ...prev,
      [name]:
        name === "sum_insured" || name === "years_since_structural_update"
          ? Number(value)
          : value,
    }));
  };

  // For plan/city options if you want to use select dropdowns
  const cityOptions = [
    { label: "Albuquerque", value: "Albuquerque", state: "NM" },
    { label: "New York", value: "New York", state: "NY" },
    // Add more if needed
  ];
  const planOptions = [
  { label: "P1", value: "P1" },
  { label: "P2", value: "P2" },
  { label: "P3", value: "P3" },
  { label: "P4", value: "P4" },
  { label: "P5", value: "P5" },
];


  // Update state if city changes
  const handleCityChange = (e) => {
    const cityName = e.target.value;

    // Find the city object in your cityDetails array
    const cityObj = cityDetails.find((c) => c.city === cityName);

    setForm((prev) => ({
      ...prev,
      city: cityObj.city,
      state: cityObj.state,
    }));
  };

  return (
    <div className="min-h-screen bg-[#0E0E12] p-2 text-white">
    
      <div className="flex flex-wrap -mx-2 items-stretch">
        {/* Estimation Form Section (60%) */}
        <div className="w-full lg:w-3/5 px-2 mb-4">
          <div className="bg-gray-900 p-6 rounded-lg h-[370px] flex flex-col">
            <h2 className="text-xl font-semibold mb-4">
              Estimate a premium for a New Home customer Using City Risk .
            </h2>
            <form className="flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                {/* Customer Name */}
                <div>
                  <label className="block text-gray-400 text-sm mb-2">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    name="customer_name"
                    value={form.customer_name}
                    onChange={handleChange}
                    className="w-full px-4 py-2 rounded border border-gray-700 text-gray-200 bg-[#0E0E12] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {/* Years since last structural update */}
                <div>
                  <label className="block text-gray-400 text-sm mb-2">
                    Years since last structural update
                  </label>
                  <input
                    type="number"
                    name="years_since_structural_update"
                    value={form.years_since_structural_update}
                    onChange={handleChange}
                    min={0}
                    className="w-full px-4 py-2 rounded border border-gray-700 text-gray-200 bg-[#0E0E12] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {/* City */}
                <div>
                  <label className="block text-gray-400 text-sm mb-2">
                    City
                  </label>
                  <select
                    name="city"
                    value={form.city}
                    onChange={handleCityChange}
                    className="w-full px-4 py-2 rounded border border-gray-700 text-gray-200 bg-[#0E0E12] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                      <option value="">All Cities</option>
          {cityDetails.map((c) => (
            <option key={c.id} value={c.city}>
              {c.city}, {c.state}
            </option>
          
                    ))}
                  </select>
                </div>
                {/* Plan */}
                <div>
                  <label className="block text-gray-400 text-sm mb-2">
                    Plan
                  </label>
                  <select
                    name="plan_id"
                    value={form.plan_id}
                    onChange={handleChange}
                    className="w-full px-4 py-2 rounded border border-gray-700 text-gray-200 bg-[#0E0E12] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {planOptions.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                {/* Sum Insured */}
                <div>
                  <label className="block text-gray-400 text-sm mb-2">
                    Sum Insured ($)
                  </label>
                  <input
                    type="number"
                    name="sum_insured"
                    min={0}
                    step={1000}
                    value={form.sum_insured}
                    onChange={handleChange}
                    className="w-full px-4 py-2 rounded border border-gray-700 text-gray-200 bg-[#0E0E12] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {/* State (read only, filled by city select) */}
              
              </div>
            </form>
          </div>
        </div>
        {/* Premium Estimate Section (40%) */}
      

        {/* Resource Usage Section (40%) */}
          <div className="w-full lg:w-2/5 px-2 mb-4">
        <div className="bg-gray-900 p-6 rounded-lg h-[370px] flex flex-col">
      <h2 className="text-xl font-semibold mb-4">Premium Estimate</h2>
      {loading ? (
        <div className="col-span-full flex justify-center my-8">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-8 w-8 border-t-4 border-b-4 border-blue-500 mb-2"></div>
            <div className="text-gray-400 text-base font-medium">
              Loading estimate...
            </div>
          </div>
        </div>
      ) : apiError ? (
        <div className="flex justify-center items-center flex-1">
          <span className="text-red-500 text-base font-medium">{apiError}</span>
        </div>
      ) : quote ? (
        <div className="flex flex-col space-y-4">
          <div className="flex items-center justify-between bg-[#005eb833] border border-blue-600 rounded-lg px-4 py-3">
            <span className="text-lg text-gray-300">Premium Estimate</span>
            <span className="text-2xl font-bold text-blue-400">
              ${quote.premium_estimate}
            </span>
          </div>
          <div className="bg-gray-900 border border-gray-700 shadow-lg rounded-lg p-4 h-[200px] overflow-scroll">
            <div className="text-gray-400 text-sm mb-2 font-semibold">
              Breakdown
            </div>
            <ul className="space-y-1">
              {Object.entries(quote.breakdown).map(([k, v]) => (
                <li key={k} className="flex justify-between">
                  <span className="capitalize text-gray-300">
                    {k.replace(/_/g, " ")}
                  </span>
                  <span className="text-gray-200 font-mono">
                    {typeof v === "number" ? v.toLocaleString() : v}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-400">
          Fill the form to get an estimate.
        </div>
      )}
    </div>
    </div>
      </div>
    </div>
  );
};

export default EstimationHome;
