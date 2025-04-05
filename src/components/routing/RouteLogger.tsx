
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { applyThemeFromStorage } from "@/utils/themeUtils";

export const RouteLogger = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  useEffect(() => {
    console.log("Current route:", location.pathname);
    console.log("Search params:", location.search);
    document.title = `WhAiLe - ${location.pathname.substring(1) || 'Home'}`;
    
    if (location.pathname === "/index" || location.pathname === "/home") {
      console.log("Redirecting legacy route to home");
      navigate("/", { replace: true });
    }
    
    const isEmbedded = window.self !== window.top;
    const isExtension = window.location.protocol === "chrome-extension:" || 
                       window.location.protocol === "moz-extension:" ||
                       /Extension/.test(navigator.userAgent);
    
    if ((isEmbedded || isExtension) && location.pathname === "/") {
      console.log("Application loaded in extension or iframe context");
    }

    // Apply theme on route changes
    applyThemeFromStorage();
    console.log("Theme reapplied after route change for path:", location.pathname);
  }, [location, navigate]);
  
  return null;
};
