import { useState } from "react";
import "./App.css";
import Login from "./views/Login";
import { SiChatbot } from "react-icons/si";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Navbar, Sidebar, Chatbot } from "./views";
import { useStateContext } from "./contexts/ContextProvider.jsx";
import { Global } from "./components";
function App() {
  localStorage.setItem("OpenAI_Configuration", true);
  localStorage.removeItem("login");
  const {
    mainPage,
    login1,
    setlogin1,
    collapsed,
    chatbot,
    setChatbot,
  
    mode, 
    setMode
  } = useStateContext();
  

  return (
      <div className={mode === 'dark' ? 'dark' : ''}>
      
      <BrowserRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        {!login1 ? (
          <Login />
        ) : (
          <div className="flex flex-col min-h-screen">

<div className="fixed right-8 bottom-4" style={{ zIndex: 1000 }}>
  <button
    type="button"
    onClick={() => {
      console.log("Button clicked!");
      setChatbot(true);
    }}
  >
  </button>
</div>

            {/* Navbar - Full Width at Top */}
       <div className="
  fixed top-0 left-0 w-full

">
  <Navbar />
</div>




            {/* Sidebar & Content Container (Below Navbar) */}
            <div className="flex flex-row mt-20">
              {/* Sidebar - Fixed on Left 
               {collapsed ? (
                <div className="w-25 h-screen fixed left-0 ">
                  <Sidebar />
                </div>
              ) : (
                <div className="w-60 h-screen fixed left-0  ">
                  <Sidebar />
                </div>
              )} */}
             

              {/* {chatbot && <Chatbot />} Main Content - Takes Remaining Space */}
              <div
                className={`transition-all bg-[#0E0E12] w-full overflow-x-hidden 
                 ${collapsed ? 'ml-0':'ml-0'}
                }`}
              >
                <Routes>
                 
                    <Route path="/" element={<Global />} />  
                  

                  
                </Routes>
                {/* Documentation routes */}
              </div>
            </div>
          </div>
        )}
      </BrowserRouter>
    </div>
  );
}

export default App;
