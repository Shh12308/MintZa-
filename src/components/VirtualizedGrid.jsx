import React from "react";

export default function VirtualizedGrid({ items, renderItem }) {
  return (
    <div style={{ display: "grid", gap: "10px", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}>
      {items && items.length ? items.map(item => renderItem(item)) : <p>No items found</p>}
    </div>
  );
}

