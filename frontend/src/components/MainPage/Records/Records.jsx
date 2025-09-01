import React, { useState, useEffect } from "react";
import TableView from "./TableView"; // Ensure TableView is correctly imported

import { useStateContext } from "../../../contexts/ContextProvider";
const RecordsPage = () => {
  const { loanType, setLoanType } = useStateContext();
  const [activeTab, setActiveTab] = useState("Policies");
  const [tableData, setTableData] = useState([]);
  const [plans, setPlans] = useState(null);
  const [policies, setPolicies] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPlansAndPolicies = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch plans
        const plansResponse = await fetch("http://127.0.0.1:8000/plans", {
          headers: { accept: "application/json" },
        });
        if (!plansResponse.ok)
          throw new Error(`Plans error: ${plansResponse.status}`);
        const plansData = await plansResponse.json();
        setPlans(plansData.plans);

        // Fetch policies
        const policiesResponse = await fetch(
          `http://127.0.0.1:8000/policies?lob=${encodeURIComponent(
            loanType
          )}&offset=0&limit=500`,
          {
            method: "GET",
            headers: {
              accept: "application/json",
            },
          }
        );

        if (!policiesResponse.ok)
          throw new Error(`Policies error: ${policiesResponse.status}`);
        const policiesData = await policiesResponse.json();
        setPolicies(policiesData.items);
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    };

    fetchPlansAndPolicies();
  }, [loanType]);

  // Filtering logic
  let filteredPlans = [];
  if (Array.isArray(plans) && plans.length > 0) {
    filteredPlans = plans.filter((plan) => {
      if (!plan.plan_id) return false;
      const planId = plan.plan_id.toUpperCase();
      if (loanType === "Home") {
        return planId.startsWith("P");
      } else {
        return planId.startsWith("V");
      }
    });
  }

  let filteredPolicies = [];
  if (Array.isArray(policies) && policies.length > 0) {
    filteredPolicies = policies.filter((policy) => {
      if (!policy.plan_id) return false;
      const planId = policy.plan_id.toUpperCase();
      if (loanType === "Home") {
        return planId.startsWith("P");
      } else {
        return planId.startsWith("V");
      }
    });
  }

  // useEffect(() => {
  //   if (activeTab === 'Policies') {
  //     setTableData([
  //       {
  //         plan_id: "P1",
  //         plan_name: "Basic Home",
  //         perils_covered: "Fire, Theft",
  //         deductible_pct: 2,
  //         base_rate_pct: 1.1,
  //         description: "Covers basic perils for residential homes."
  //       },
  //       {
  //         plan_id: "P2",
  //         plan_name: "Standard Home",
  //         perils_covered: "Fire, Theft, Flood",
  //         deductible_pct: 2.5,
  //         base_rate_pct: 1.3,
  //         description: "Enhanced coverage including flood."
  //       },
  //       {
  //         plan_id: "P3",
  //         plan_name: "Premium Home",
  //         perils_covered: "Fire, Theft, Flood, Earthquake",
  //         deductible_pct: 3,
  //         base_rate_pct: 1.5,
  //         description: "Comprehensive plan for most risks."
  //       },
  //       {
  //         plan_id: "P4",
  //         plan_name: "Apartment Cover",
  //         perils_covered: "Fire, Theft",
  //         deductible_pct: 1.5,
  //         base_rate_pct: 1.0,
  //         description: "Tailored for apartment owners."
  //       },
  //       {
  //         plan_id: "P5",
  //         plan_name: "Luxury Home",
  //         perils_covered: "Fire, Theft, Flood, Vandalism",
  //         deductible_pct: 3.5,
  //         base_rate_pct: 2.0,
  //         description: "For high-value homes with extra protection."
  //       },
  //       {
  //         plan_id: "P6",
  //         plan_name: "Flood Only",
  //         perils_covered: "Flood",
  //         deductible_pct: 4,
  //         base_rate_pct: 0.9,
  //         description: "Standalone flood insurance."
  //       },
  //       {
  //         plan_id: "P7",
  //         plan_name: "Earthquake Only",
  //         perils_covered: "Earthquake",
  //         deductible_pct: 5,
  //         base_rate_pct: 1.2,
  //         description: "Standalone earthquake coverage."
  //       },
  //       {
  //         plan_id: "P8",
  //         plan_name: "Tenant Cover",
  //         perils_covered: "Fire, Theft",
  //         deductible_pct: 2,
  //         base_rate_pct: 0.8,
  //         description: "For tenants' belongings and liability."
  //       },
  //       {
  //         plan_id: "P9",
  //         plan_name: "Family Pack",
  //         perils_covered: "Fire, Theft, Flood",
  //         deductible_pct: 2.7,
  //         base_rate_pct: 1.4,
  //         description: "Ideal for family homes with contents cover."
  //       },
  //       {
  //         plan_id: "P10",
  //         plan_name: "Senior Citizen Plan",
  //         perils_covered: "Fire, Theft, Vandalism",
  //         deductible_pct: 1.8,
  //         base_rate_pct: 1.1,
  //         description: "Special plan with lower deductible for seniors."
  //       }
  //     ]);
  //   } else if (activeTab === 'Insurance') {
  //     setTableData([
  //       // Sample insurance data
  //       { customer_name: 'John Doe', sum_insured: 120000, plan_id: 'P4', risk_tier_city: 'Elevated', severity_overall_city: 43.9, policy_id: 'HOM-980765', premium_estimate: 395, line_of_business: 'Home' },
  //       { customer_name: 'Jane Smith', sum_insured: 150000, plan_id: 'P2', risk_tier_city: 'High', severity_overall_city: 56.2, policy_id: 'HOM-980766', premium_estimate: 420, line_of_business: 'Home' },
  //       { customer_name: 'Alice Johnson', sum_insured: 100000, plan_id: 'P1', risk_tier_city: 'Low', severity_overall_city: 22.5, policy_id: 'HOM-980767', premium_estimate: 310, line_of_business: 'Home' },
  //       { customer_name: 'Bob Brown', sum_insured: 180000, plan_id: 'P3', risk_tier_city: 'Moderate', severity_overall_city: 38.7, policy_id: 'HOM-980768', premium_estimate: 455, line_of_business: 'Home' },
  //       { customer_name: 'Carol White', sum_insured: 130000, plan_id: 'P2', risk_tier_city: 'Elevated', severity_overall_city: 41.3, policy_id: 'HOM-980769', premium_estimate: 370, line_of_business: 'Home' },
  //       { customer_name: 'David Black', sum_insured: 160000, plan_id: 'P4', risk_tier_city: 'High', severity_overall_city: 54.6, policy_id: 'HOM-980770', premium_estimate: 430, line_of_business: 'Home' },
  //       { customer_name: 'Eva Green', sum_insured: 110000, plan_id: 'P1', risk_tier_city: 'Low', severity_overall_city: 28.1, policy_id: 'HOM-980771', premium_estimate: 320, line_of_business: 'Home' },
  //       { customer_name: 'Frank Lee', sum_insured: 170000, plan_id: 'P3', risk_tier_city: 'Moderate', severity_overall_city: 39.2, policy_id: 'HOM-980772', premium_estimate: 460, line_of_business: 'Home' },
  //       { customer_name: 'Grace Kim', sum_insured: 140000, plan_id: 'P2', risk_tier_city: 'Elevated', severity_overall_city: 42.8, policy_id: 'HOM-980773', premium_estimate: 385, line_of_business: 'Home' },
  //       { customer_name: 'Henry Fox', sum_insured: 155000, plan_id: 'P4', risk_tier_city: 'High', severity_overall_city: 50.5, policy_id: 'HOM-980774', premium_estimate: 415, line_of_business: 'Home' }
  //     ]);
  //   }
  // }, [activeTab]);

  // Keep your tab click handler simple:
  const handleTabClick = (tab) => {
    setActiveTab(tab);
  };

  return (
    <div className="bg-gray-900 rounded-l-lg h-[415px] overflow-scroll p-4 text-white">
      <nav className="flex space-x-4 ml-6">
        <button
          className={`text-lg ${
            activeTab === "Policies"
              ? "font-bold border-b-2 border-blue-500"
              : ""
          }`}
          onClick={() => handleTabClick("Policies")}
        >
          Policies
        </button>
        <button
          className={`text-lg ${
            activeTab === "Insurance"
              ? "font-bold border-b-2 border-blue-500"
              : ""
          }`}
          onClick={() => handleTabClick("Insurance")}
        >
          Insurance
        </button>
      </nav>
      {loading && <div>Loading...</div>}
      {error && <div className="flex items-center justify-center" style={{ color: "red" }}>{error}</div>}

      {filteredPlans.length === 0 && !loading && <div className="flex items-center justify-center">No plans found.</div>}
      {filteredPlans.length > 0 && (
        <div className="mt-4">
          {activeTab === "Policies" ? (
            <TableView type={activeTab} data={filteredPlans} />
          ) : (
            <TableView type={activeTab} data={filteredPolicies} />
          )}
        </div>
      )}
    </div>
  );
};

export default RecordsPage;
