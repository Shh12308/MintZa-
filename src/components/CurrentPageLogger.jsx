import { useLocation } from "react-router-dom";
import { useEffect } from "react";

export default function CurrentPageLogger() {
  const location = useLocation();

  useEffect(() => {
    console.log("Current route:", location.pathname);

    // Optional: map route to component
    switch(location.pathname) {
      case "/":
        console.log("HomePage loaded");
        break;
      case "/login":
        console.log("LoginPage loaded");
        break;
      case location.pathname.match(/^\/watch\/\d+$/)?.input:
        console.log("VideoModule loaded");
        break;
      default:
        console.log("Unknown page");
    }
  }, [location]);

  return null; // no UI, just logging
}
