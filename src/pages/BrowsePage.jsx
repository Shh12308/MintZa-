import React, { useState } from "react";
import "./styles/global.css"; // Tailwind should be imported in your project

const BrowsePage = () => {
  // --- Mock product data ---
  const allProducts = [
    // Physical products
    {
      id: "p1",
      title: "MintZa T-Shirt",
      price: 25,
      creator: "Alice",
      type: "physical",
      images: [
        "https://picsum.photos/200",
        "https://picsum.photos/201",
        "https://picsum.photos/202"
      ],
      description: "High-quality cotton T-shirt with MintZa branding."
    },
    {
      id: "p2",
      title: "MintZa Hoodie",
      price: 50,
      creator: "Bob",
      type: "physical",
      images: [
        "https://picsum.photos/203",
        "https://picsum.photos/204"
      ],
      description: "Warm and stylish hoodie, perfect for fans."
    },
    // Digital products
    {
      id: "d1",
      title: "Exclusive Track",
      price: 5,
      creator: "DJ Mike",
      type: "digital",
      images: ["https://picsum.photos/205"],
      description: "Downloadable MP3 track of DJ Mike's latest hit."
    },
    {
      id: "d2",
      title: "Beat Pack",
      price: 15,
      creator: "MC Anna",
      type: "digital",
      images: ["https://picsum.photos/206", "https://picsum.photos/207"],
      description: "Exclusive beat pack for music production."
    }
  ];

  const tabs = ["All", "Physical", "Digital"];
  const [selectedTab, setSelectedTab] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);

  const filteredProducts = allProducts
    .filter(p => selectedTab === "All" || p.type === selectedTab.toLowerCase())
    .filter(
      p =>
        p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.creator.toLowerCase().includes(searchTerm.toLowerCase())
    );

  return (
    <div className="browse-page p-4">
      <h1 className="text-2xl font-bold mb-4">Shop</h1>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search products or creators..."
          className="w-full border rounded px-3 py-2"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-4">
        {tabs.map(tab => (
          <button
            key={tab}
            className={`px-4 py-2 rounded ${
              selectedTab === tab ? "bg-blue-500 text-white" : "bg-gray-200"
            }`}
            onClick={() => setSelectedTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Products grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredProducts.map(product => (
          <div
            key={product.id}
            className="border rounded shadow p-4 flex flex-col items-center hover:-translate-y-1 transition-transform cursor-pointer"
            onClick={() => setSelectedProduct(product)}
          >
            <img
              src={product.images[0]}
              alt={product.title}
              className="w-full h-40 object-cover rounded mb-2"
            />
            <h2 className="font-semibold">{product.title}</h2>
            <p className="text-sm text-gray-500">by {product.creator}</p>
            <p className="font-bold mt-1">${product.price}</p>
            <p className="text-xs mt-1 uppercase">{product.type}</p>
            <button className="mt-2 px-4 py-1 bg-green-500 text-white rounded hover:bg-green-600">
              Buy
            </button>
          </div>
        ))}
      </div>

      {/* Product Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full p-6 relative overflow-y-auto max-h-[90vh]">
            <button
              className="absolute top-2 right-2 text-gray-700 dark:text-gray-200 text-xl"
              onClick={() => setSelectedProduct(null)}
            >
              ×
            </button>
            <h2 className="text-2xl font-bold mb-2">{selectedProduct.title}</h2>
            <p className="text-sm text-gray-500 mb-4">by {selectedProduct.creator}</p>
            <p className="font-bold text-lg mb-4">${selectedProduct.price}</p>
            <p className="text-xs uppercase mb-4">{selectedProduct.type}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
              {selectedProduct.images.map((img, idx) => (
                <img key={idx} src={img} alt={`${selectedProduct.title}-${idx}`} className="w-full h-48 object-cover rounded" />
              ))}
            </div>
            <p className="mb-4">{selectedProduct.description}</p>
            <button className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600">
              Buy Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrowsePage;
