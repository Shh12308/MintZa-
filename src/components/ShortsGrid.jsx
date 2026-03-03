// src/components/ShortsGrid.jsx
import React from "react";

export default function ShortsGrid({ items }) {
  return (
    <div className="shorts-grid">
      {items?.length ? (
        items.map((item) => (
          <div key={item.id} className="short-item">
            <img src={item.thumbnail_url} alt={item.title} />
            <p>{item.title}</p>
          </div>
        ))
      ) : (
        <p>No shorts available</p>
      )}
    </div>
  );
}
