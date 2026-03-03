// src/components/ShopGrid.jsx
import React from "react";
import "./TikTokShopGrid.css";

const TikTokShopGrid = ({ products }) => {
  return (
    <div className="tiktok-shop-grid">
      {products.map((product) => (
        <div key={product.id} className="shop-card">
          <div className="shop-card-image">
            <img src={product.image} alt={product.title} />
          </div>
          <div className="shop-card-info">
            <h4>{product.title}</h4>
            <p className="price">${product.price.toFixed(2)}</p>
            <div className="shop-card-actions">
              <button className="like-btn">❤️ {product.likes}</button>
              <button className="buy-btn">Buy</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ShopGrid;
