import React, { useState } from "react";
import { BiSortAlt2 } from "react-icons/bi";
import {
  HiLogout,
  HiLogin,
  HiOutlineChevronRight,
  HiOutlineChevronLeft,
} from "react-icons/hi";

import { useNavigate } from "react-router-dom";
import { useStateContext } from "../../../contexts/ContextProvider";

const columnWidths = ["15%", "15%", "15%", "15%", "15%", "20%"];
const policiesHeaders = [
  { key: "customer_name", label: "Customer Name" },
  { key: "policy_id", label: "Policy ID" },
  { key: "plan_id", label: "Plan ID" },
  { key: "sum_insured", label: "Sum Insured" },

  
  { key: "premium_estimate", label: "Premium Estimate" },
];
const riskyDriverHeaders = [
  { key: "customer_name", label: "Customer Name" },
  { key: "policy_id", label: "Policy ID" },

  { key: "sum_insured", label: "Sum Insured" },
  { key: "premium_estimate", label: "Premium Estimate" },
  { key: "vehicle_make", label: "Vehicle Make" },
  { key: "vehicle_model", label: "Vehicle Model" },
  { key: "vehicle_year", label: "Vehicle Year" },
  { key: "telematics_score", label: "Telematics Score" },
  { key: "speeding_events_per_100mi", label: "Speeding Events / 100mi" },
  { key: "hard_brakes_per_100mi", label: "Hard Brakes / 100mi" },
  { key: "phone_call_minutes_per_100mi", label: "Phone Call Min / 100mi" },
  
];


function TableView({  data1,data2 }) {
 const { loanType,activeCityData } = useStateContext();
  const [currentPage, setCurrentPage] = useState(1);
  const [sort, setSort] = useState({
    keyToSort: "customer_name",
    direction: "asc",
  });
  const [selects, setSelects] = useState(5);
    const [activeTab, setActiveTab] = useState("Table2");


  const navigate = useNavigate();

  const handleRowClick = (policyID) => {
    console.log("Policy ID:", policyID);
    // You can navigate or do something with the clicked row
  };

  let filteredUsers = activeTab==='Table1' ? Array.isArray(data1) ? data1 : [] : Array.isArray(data2) ? data2 : [];

  // Sorting
  if (sort.keyToSort) {
    filteredUsers = [...filteredUsers].sort((a, b) => {
      if (sort.direction === "asc") {
        return a[sort.keyToSort] > b[sort.keyToSort] ? 1 : -1;
      }
      return a[sort.keyToSort] < b[sort.keyToSort] ? 1 : -1;
    });
  }

  // Pagination
  const recordsPerPage = selects;
  const lastIndex = currentPage * recordsPerPage;
  const firstIndex = lastIndex - recordsPerPage;
  const records = filteredUsers.slice(firstIndex, lastIndex);
  const npage = Math.ceil(filteredUsers.length / recordsPerPage);
  const headers = activeTab==='Table1' ? policiesHeaders : riskyDriverHeaders 

  function handleHeaderClick(column) {
    setSort({
      keyToSort: column.key,
      direction: sort.direction === "asc" ? "desc" : "asc",
    });
  }

  // Paging functions
  function prePage() {
    setCurrentPage((prev) => (prev > 1 ? prev - 1 : 1));
  }
  function nextPage() {
    setCurrentPage((prev) => (prev < npage ? prev + 1 : npage));
  }
  function firstPage() {
    setCurrentPage(1);
  }
  function lastPage() {
    setCurrentPage(npage);
  }

  return (
    <div id="tableSection" className="w-full bg-gray-900 text-white p-4" style={{marginTop:'-20px'}}>
<div>
  
</div>
      <div className=" rounded-lg shadow border border-gray-600">
     <div className="w-full max-w-[100%] overflow-x-auto">
  <table className="min-w-full divide-y divide-gray-600  rounded-lg">
    <thead className="bg-[#0d1124] text-white">
      <tr style={{ height: "55px" }}>
        {headers.map((column, index) => (
          <th
            key={column.key}
            style={{ width: columnWidths[index], whiteSpace: "nowrap" }}
            className="text-left px-4 py-3 font-semibold"
          >
            <span
              className="cursor-pointer flex items-center whitespace-nowrap"
              onClick={() => handleHeaderClick(column)}
            >
              {column.label}
              <BiSortAlt2 className="ml-1 text-gray-400" />
            </span>
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {records.map((item) => (
        <tr
          key={item.policy_id}
          className="bg-[#03152433] text-white"
          onClick={() => handleRowClick(item.policy_id)}
        >
          {headers.map((column) => (
            <td
              key={column.key}
              className="px-4 py-2 border-b border-gray-500 whitespace-nowrap max-w-[150px] overflow-hidden text-ellipsis truncate"
              title={item[column.key]}
            >
              {item[column.key]}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
</div>

      </div>

      <div className="flex justify-between p-2">
        <div className="flex ml-2">
          <div>Items per Page</div>
          <div className="ml-2 bg-[#005eb833]">
            <select
              className=" bg-[#0E0E12] text-white border border-gray-600  rounded px-2 py-1  cursor-pointer"
              value={selects}
              onChange={(e) => setSelects(Number(e.target.value))}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={12}>12</option>
              <option value={15}>15</option>
            </select>
          </div>
        </div>
        <div className="flex items-center">
          <span className="mr-6">
            Showing page {currentPage} of {npage}
          </span>
          <button onClick={firstPage} className="mx-2">
            <HiLogin />
          </button>
          <button onClick={prePage} className="mx-2">
            <HiOutlineChevronLeft />
          </button>
          <button onClick={nextPage} className="mx-2">
            <HiOutlineChevronRight />
          </button>
          <button onClick={lastPage} className="mx-2">
            <HiLogout />
          </button>
        </div>
      </div>
    </div>
  );
}

export default TableView;
