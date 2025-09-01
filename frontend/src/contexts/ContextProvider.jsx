import React, { createContext, useContext, useState, useEffect } from "react";

const StateContext = createContext();

export const ContextProvider = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mainPage, setMainPage] = useState(false);
  const [chatbot, setChatbot] = useState(true);
  const [userProfile, setUserProfile] = useState(false);
  const [login1, setlogin1] = useState(false);
  const [mode, setMode] = useState("dark");
  const [loanType, setLoanType] = useState("Home");
  const [filter1, setFilter1] = useState("ALL");
  const [cityDetails, setCityDetails] = useState(null);
  const [activeCityData, setActiveCityData] = useState(null);
  useEffect(() => {
    localStorage.setItem("login", login1);
  }, [login1]);

  return (
    // eslint-disable-next-line react/jsx-no-constructed-context-values
    <StateContext.Provider
      value={{
        login1,
        setlogin1,
        mainPage,
        chatbot,
        setChatbot,
        setMainPage,
        collapsed,
        setCollapsed,
        userProfile,
        setUserProfile,
        mode,
        setMode,
        loanType,
        filter1,
        setFilter1,
        setLoanType,
        activeCityData,
        setActiveCityData,
        cityDetails,
        setCityDetails,
      }}
    >
      {children}
    </StateContext.Provider>
  );
};

export const useStateContext = () => useContext(StateContext);
