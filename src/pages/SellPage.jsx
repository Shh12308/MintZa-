import React, { useState } from "react";
import "./index.css"; // Tailwind should be imported

const SellPage = ({ user }) => {
  // `user.role` should be either 'creator' or 'musician'
  // Mock for testing: { role: 'creator' } or { role: 'musician' }

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [images, setImages] = useState([]);
  const [cryptoAddress, setCryptoAddress] = useState(""); // For musicians
  const [stock, setStock] = useState(""); // For creators (physical)
  const [success, setSuccess] = useState(false);

  const handleImageUpload = e => {
    const files = Array.from(e.target.files).map(f => URL.createObjectURL(f));
    setImages(files);
  };

  const handleSubmit = e => {
    e.preventDefault();

    if (user.role === "creator") {
      // Call backend API to create physical product using Stripe
      console.log("Stripe create product:", { title, description, price, stock, images });
    } else if (user.role === "musician") {
      // Call backend API to create digital product with crypto
      console.log("Crypto create product:", { title, description, price, cryptoAddress, images });
    }

    setSuccess(true);
    // Reset form
    setTitle(""); setDescription(""); setPrice(""); setImages([]); setStock(""); setCryptoAddress("");
  };

  return (
    <div className="sell-page p-4 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Sell Your Product</h1>

      <p className="mb-4">
        {user.role === "creator"
          ? "You can sell physical products (merchandise) using Stripe."
          : "You can sell digital products (music, beats) using crypto payments."}
      </p>

      {success && (
        <div className="mb-4 p-2 bg-green-100 text-green-800 rounded">
          Product listed successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block mb-1 font-semibold">Title</label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>

        <div>
          <label className="block mb-1 font-semibold">Description</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>

        <div>
          <label className="block mb-1 font-semibold">Price (USD)</label>
          <input
            type="number"
            value={price}
            onChange={e => setPrice(e.target.value)}
            className="w-full border rounded px-3 py-2"
            min="0"
            step="0.01"
            required
          />
        </div>

        {user.role === "creator" && (
          <div>
            <label className="block mb-1 font-semibold">Stock Quantity</label>
            <input
              type="number"
              value={stock}
              onChange={e => setStock(e.target.value)}
              className="w-full border rounded px-3 py-2"
              min="0"
              required
            />
          </div>
        )}

        {user.role === "musician" && (
          <div>
            <label className="block mb-1 font-semibold">Crypto Wallet Address</label>
            <input
              type="text"
              value={cryptoAddress}
              onChange={e => setCryptoAddress(e.target.value)}
              className="w-full border rounded px-3 py-2"
              placeholder="e.g., 0x123abc..."
              required
            />
          </div>
        )}

        <div>
          <label className="block mb-1 font-semibold">Upload Images</label>
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleImageUpload}
            className="w-full"
          />
          <div className="flex gap-2 mt-2 flex-wrap">
            {images.map((img, idx) => (
              <img key={idx} src={img} alt={`preview-${idx}`} className="w-24 h-24 object-cover rounded" />
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          List Product
        </button>
      </form>
    </div>
  );
};

export default SellPage;
