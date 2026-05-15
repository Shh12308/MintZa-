import React, { createContext, useState, useEffect } from "react";
import { usePlayer } from "./PlayerContext";

export const InternetStatusContext = createContext();

const PING_URL = "https://api.mintza.xyz/api/health"; 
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
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "linear-gradient(135deg, #020617, #0f172a)",
      color: "white",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 999999,
      padding: 20,
    }}
  >
    <div
      style={{
        maxWidth: 400,
        width: "100%",
        textAlign: "center",
        background: "rgba(255,255,255,0.05)",
        backdropFilter: "blur(10px)",
        borderRadius: 16,
        padding: "30px 20px",
        boxShadow: "0 10px 40px rgba(0,0,0,0.6)",
      }}
    >
      {/* Icon */}
      <div style={{ fontSize: 50, marginBottom: 10 }}>📡</div>

      {/* Title */}
      <h2 style={{ fontSize: 26, marginBottom: 10 }}>
        You're Offline
      </h2>

      {/* Description */}
      <p style={{ opacity: 0.7, marginBottom: 25 }}>
        Please check your internet connection and try again.
      </p>

      {/* Retry Button */}
      <button
        onClick={checkSpeed}
        disabled={checking}
        style={{
          width: "100%",
          padding: "14px",
          background: checking ? "#64748b" : "#38bdf8",
          border: "none",
          borderRadius: 10,
          color: "#020617",
          fontWeight: "bold",
          fontSize: 16,
          cursor: checking ? "not-allowed" : "pointer",
          transition: "0.2s",
        }}
      >
        {checking ? "Checking connection..." : "Retry Connection"}
      </button>

      {/* Spinner */}
      {checking && (
        <div style={{ marginTop: 20 }}>
          <div
            style={{
              width: 30,
              height: 30,
              border: "3px solid rgba(255,255,255,0.2)",
              borderTop: "3px solid white",
              borderRadius: "50%",
              margin: "0 auto",
              animation: "spin 1s linear infinite",
            }}
          />
        </div>
      )}
    </div>

    {/* Spinner animation */}
    <style>
      {`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}
    </style>
  </div>
)}
    </InternetStatusContext.Provider>
  );
};
