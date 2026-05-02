import React, { createContext, useState, useEffect } from "react";
import { usePlayer } from "./PlayerContext";

export const InternetStatusContext = createContext();

export const InternetStatusProvider = ({ children }) => {
  const [online, setOnline] = useState(navigator.onLine);
  const [slow, setSlow] = useState(false);
  const [checking, setChecking] = useState(false);

  const player = usePlayer();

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

      setSlow(latency > 2000);
      setOnline(true);

    } catch (e) {
      setOnline(false);
      setSlow(false);
      player.pauseAll(); // pause if offline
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
      player.pauseAll();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const interval = setInterval(checkSpeed, 10000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
  }, []);

  return (
    <InternetStatusContext.Provider
      value={{ online, slow, checkSpeed, checking }}
    >
      {children}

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
        }}>
          <span>📡 No Internet Connection</span>
          <button onClick={checkSpeed}>Retry</button>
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
        }}>
          ⚠️ Slow network detected
        </div>
      )}
    </InternetStatusContext.Provider>
  );
};
