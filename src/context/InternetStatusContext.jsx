import React, { createContext, useState, useEffect } from "react";
import { usePlayer } from "./PlayerContext";

export const InternetStatusContext = createContext();

const PING_URL = "https://quick-production-b60d.up.railway.app/api/health"; 
// 👆 change to your backend (VERY IMPORTANT)

export const InternetStatusProvider = ({ children }) => {
  const [online, setOnline] = useState(navigator.onLine);
  const [slow, setSlow] = useState(false);
  const [checking, setChecking] = useState(false);

  const player = usePlayer();

  const checkSpeed = async () => {
    setChecking(true);

    const start = Date.now();

    try {
      const res = await fetch(`${PING_URL}?t=${Date.now()}`, {
        method: "GET",
        cache: "no-store",
      });

      if (!res.ok) throw new Error("Network error");

      const latency = Date.now() - start;

      setOnline(true);
      setSlow(latency > 1500);

    } catch (err) {
      setOnline(false);
      setSlow(false);

      if (player?.pauseAll) {
        player.pauseAll();
      }
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    checkSpeed();

    const handleOnline = () => checkSpeed();

    const handleOffline = () => {
      setOnline(false);
      setSlow(false);

      if (player?.pauseAll) {
        player.pauseAll();
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // 🔥 auto retry every 5s when offline
    const interval = setInterval(() => {
      if (!online) checkSpeed();
    }, 5000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
  }, [online]);

  return (
    <InternetStatusContext.Provider value={{ online, slow, checking, checkSpeed }}>
      {children}

      {/* ❌ OFFLINE FULLSCREEN UI */}
      {!online && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "#0f172a",
          color: "white",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
          textAlign: "center",
          padding: 20
        }}>
          <h2 style={{ fontSize: 28, marginBottom: 10 }}>📡 No Internet</h2>

          <p style={{ opacity: 0.7, marginBottom: 20 }}>
            Check your connection and try again
          </p>

          <button
            onClick={checkSpeed}
            disabled={checking}
            style={{
              padding: "12px 20px",
              background: "#38bdf8",
              border: "none",
              borderRadius: 8,
              color: "#000",
              fontWeight: "bold",
              cursor: "pointer"
            }}
          >
            {checking ? "Checking..." : "Retry"}
          </button>
        </div>
      )}

      {/* ⚠️ SLOW NETWORK */}
      {online && slow && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          background: "#facc15",
          color: "#000",
          padding: "10px",
          textAlign: "center",
          zIndex: 9999
        }}>
          ⚠️ Slow network detected
        </div>
      )}
    </InternetStatusContext.Provider>
  );
};
