// src/context/InternetStatusContext.jsx
import React, { createContext, useState, useEffect, useContext } from "react";
import { PlayerContext } from "./PlayerContext"; // auto pause videos when offline

export const InternetStatusContext = createContext();

export const InternetStatusProvider = ({ children }) => {
  const [online, setOnline] = useState(navigator.onLine);
  const [slow, setSlow] = useState(false);
  const [checking, setChecking] = useState(false);

  const player = useContext(PlayerContext);

  // Check network speed via ping
  const checkSpeed = async () => {
    setChecking(true);
    const start = Date.now();
    try {
      const response = await fetch(
        "https://www.google.com/favicon.ico?" + Date.now(),
        { method: "HEAD", cache: "no-store" }
      );
      if (!response.ok) throw new Error("Ping failed");

      const latency = Date.now() - start;
      setSlow(latency > 2000); // >2s considered slow
      setOnline(true);

      // Auto pause video if offline
      if (!navigator.onLine && player?.pauseAll) {
        player.pauseAll();
      }
    } catch (e) {
      setOnline(false);
      setSlow(false);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    checkSpeed();

    const handleOnline = () => setOnline(true);
    const handleOffline = () => {
      setOnline(false);
      setSlow(false);
      if (player?.pauseAll) player.pauseAll();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const interval = setInterval(checkSpeed, 10000); // ping every 10s

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
  }, []);

  return (
    <InternetStatusContext.Provider value={{ online, slow, checkSpeed, checking }}>
      {children}

      {/* Premium MintZa Top Banner */}
      {!online && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          background: "#ff4d4f",
          color: "#fff",
          padding: "10px 20px",
          zIndex: 9999,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: "'Segoe UI', sans-serif",
        }}>
          <span>📡 No Internet Connection</span>
          <button
            style={{
              background: "#fff",
              color: "#ff4d4f",
              border: "none",
              padding: "5px 10px",
              borderRadius: "4px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
            onClick={checkSpeed}
          >
            Retry
          </button>
        </div>
      )}

      {online && slow && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          background: "#ffa500",
          color: "#000",
          padding: "10px 20px",
          zIndex: 9999,
          fontFamily: "'Segoe UI', sans-serif",
        }}>
          ⚠️ Slow network detected. Some features may lag.
        </div>
      )}
    </InternetStatusContext.Provider>
  );
};
