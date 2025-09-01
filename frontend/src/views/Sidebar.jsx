import React from "react";
import { useNavigate } from "react-router-dom";
import { useStateContext } from "../contexts/ContextProvider";
import {
  Globe,
  Home,
  Building2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const Sidebar = () => {
  const navigate = useNavigate();
  const { collapsed, setCollapsed, mode } = useStateContext();

  const isDark = mode === "dark";

  const navItems = [
    { path: "/", label: "Global View", icon: <Home size={20} /> },
    { path: "/cityview", label: "City Wise", icon: <Building2 size={20} /> },
  ];

  return (
    <div
      className={`h-[100%] transition-all duration-200 flex flex-col
        ${collapsed ? "w-20" : "w-60"} 
        ${isDark ? "bg-[#2d325c]  text-white" : "bg-[#6C7BBA] text-gray-800"}`}
    >
      {/* Collapse/Expand Button */}
      <div className="flex justify-end p-2">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-2 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-700 transition"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>
      </div>

      {/* Logo */}
      <div className="flex justify-center items-center my-6" style={{marginTop:'-20px'}}>
        <Globe
          size={collapsed ? 36 : 72}
          className={`${isDark ? 'text-blue-500':'text-blue-700'} transition-all duration-300`}
        />
      </div>

      {/* Navigation */}
      <nav className="flex-1">
        <ul className="flex flex-col gap-2 px-2">
          {navItems.map((item) => {
            const isActive = window.location.pathname === item.path;
            return (
              <li key={item.path}>
                <button
                  onClick={() => navigate(item.path)}
                  className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg transition 
                  ${
                    isActive
                      ? "bg-blue-500 text-white"
                      : "hover:bg-gray-200 dark:hover:bg-gray-700"
                  }`}
                >
                  {item.icon}
                  {!collapsed && <span>{item.label}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
};

export default Sidebar;
