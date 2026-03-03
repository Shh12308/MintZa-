// src/components/CategoryPills.jsx
import React from "react";

export default function CategoryPills({ categories = [], active, onSelect }) {
  return (
    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", margin: "10px 0" }}>
      {categories.map((cat) => (
        <button
          key={cat}
          onClick={() => onSelect(cat)}
          style={{
            padding: "5px 12px",
            borderRadius: "20px",
            border: active === cat ? "2px solid #00f" : "1px solid #ccc",
            backgroundColor: active === cat ? "#00f" : "#fff",
            color: active === cat ? "#fff" : "#000",
            cursor: "pointer",
          }}
        >
          {cat}
        </button>
      ))}
    </div>
  );
}
