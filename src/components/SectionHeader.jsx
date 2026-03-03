import React from "react";

export default function SectionHeader({ title, subtitle }) {
  return (
    <div style={{ margin: "20px 0" }}>
      <h2 style={{ margin: 0, fontSize: "1.5rem" }}>{title}</h2>
      {subtitle && <p style={{ margin: 0, color: "#666" }}>{subtitle}</p>}
    </div>
  );
}
