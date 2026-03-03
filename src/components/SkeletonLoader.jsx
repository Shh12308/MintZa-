// src/components/SkeletonLoader.jsx
import React from "react";

export default function SkeletonLoader() {
  return (
    <div style={{
      backgroundColor: "#333",
      borderRadius: "8px",
      height: "150px",
      margin: "10px 0",
      animation: "pulse 1.5s infinite",
    }}>
      <style>{`
        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
