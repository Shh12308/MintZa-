import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Search, ShoppingBag, Plus, X, Heart, Share2, 
  ShoppingCart, Star, Truck, Filter 
} from 'lucide-react';

// --- Helpers ---
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const BrowsePage = () => {
  // --- State ---
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);

  // --- Data Fetching ---
  useEffect(() => {
    const initData = async () => {
      try {
        // 1. Fetch User Info (to check for Creator/Musician status)
        const userRes = await axios.get('/api/me', { headers: getAuthHeader() });
        setUser(userRes.data.user);

        // 2. Fetch Products
        const productRes = await axios.get('/api/products'); // Assuming this endpoint exists
        setProducts(
  Array.isArray(productRes.data)
    ? productRes.data
    : productRes.data?.products || []
);
      } catch (err) {
        console.error("Failed to load data:", err);
        // Fallback to empty if backend isn't ready yet
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    initData();
  }, []);

  // --- Filtering Logic ---
  useEffect(() => {
    let filtered = Array.isArray(products) ? products : [];

    // Filter by Tab
    if (selectedTab !== "All") {
      filtered = filtered.filter(p => 
        p.type?.toLowerCase() === selectedTab.toLowerCase()
      );
    }

    // Filter by Search
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      filtered = filtered.filter(p => 
        p.title?.toLowerCase().includes(lower) ||
        p.creator?.toLowerCase().includes(lower)
      );
    }

    setFilteredProducts(filtered);
  }, [selectedTab, searchTerm, products]);

  // --- Handlers ---
  const handleLike = (e, id) => {
    e.stopPropagation();
    // Implement like logic here
    console.log("Liked", id);
  };

  const handleAddToCart = (e, id) => {
    e.stopPropagation();
    // Implement add to cart logic here
    console.log("Added to cart", id);
  };

  // --- Render ---
  return (
    <div className="min-h-screen bg-black text-white font-sans pb-24">
      
      {/* --- FIXED HEADER (Sticky) --- */}
      <div className="sticky top-0 z-30 bg-black/90 backdrop-blur-md border-b border-gray-800 p-4">
        
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold tracking-wide">Shop</h1>
          
          <div className="flex items-center gap-3">
            {/* Condition: Show Sell Button if User is Creator or Musician */}
            {(user?.is_creator || user?.is_musician) && (
              <button 
                onClick={() => window.location.href = '/sell'}
                className="flex items-center gap-1 bg-gradient-to-r from-blue-600 to-purple-600 px-3 py-1.5 rounded-full text-xs font-bold shadow-lg hover:scale-105 transition-transform"
              >
                <Plus size={16} />
                <span>Sell</span>
              </button>
            )}
            
            <div className="relative p-2 bg-gray-800 rounded-full hover:bg-gray-700 cursor-pointer">
              <ShoppingBag size={20} />
              <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center font-bold">2</span>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Search products..." 
            className="w-full bg-gray-900 text-sm text-white pl-10 pr-4 py-2.5 rounded-xl border border-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all placeholder-gray-600"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          {["All", "Physical", "Digital"].map(tab => (
            <button
              key={tab}
              onClick={() => setSelectedTab(tab)}
              className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                selectedTab === tab 
                  ? "bg-white text-black" 
                  : "bg-gray-800 text-gray-300 hover:bg-gray-700"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* --- MASONRY GRID (TikTok/Temu Style) --- */}
      {loading ? (
        <div className="flex justify-center items-center h-64 text-gray-500">Loading products...</div>
      ) : filteredProducts.length === 0 ? (
        <div className="text-center text-gray-500 mt-10">No products found.</div>
      ) : (
        <div className="p-2 columns-2 md:columns-3 lg:columns-4 gap-2 space-y-2">
          {filteredProducts.map((product) => (
            <div 
              key={product.id}
              onClick={() => setSelectedProduct(product)}
              className="relative break-inside-avoid bg-gray-900 rounded-xl overflow-hidden group cursor-pointer hover:ring-1 hover:ring-blue-500 transition-all"
            >
              {/* Image */}
              <div className="relative aspect-[3/4] md:aspect-[4/5] bg-gray-800">
                <img 
                  src={product.images?.[0] || "https://via.placeholder.com/300"} 
                  alt={product.title} 
                  className="w-full h-full object-cover"
                />
                {/* Overlay Actions */}
                <div className="absolute top-2 right-2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={(e) => handleLike(e, product.id)}
                    className="p-1.5 bg-black/50 backdrop-blur rounded-full text-white hover:bg-white hover:text-red-500 transition-colors"
                  >
                    <Heart size={18} fill="currentColor" />
                  </button>
                  <button className="p-1.5 bg-black/50 backdrop-blur rounded-full text-white hover:bg-white hover:text-blue-500 transition-colors">
                    <Share2 size={18} />
                  </button>
                </div>
                
                {/* Price Badge (Temu Style) */}
                <div className="absolute bottom-2 left-2 bg-yellow-400 text-black text-xs font-bold px-2 py-1 rounded shadow-sm">
                  ${product.price}
                </div>
              </div>

              {/* Content */}
              <div className="p-2">
                <h3 className="text-sm font-medium line-clamp-2 leading-tight min-h-[2.5rem]">
                  {product.title}
                </h3>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-1">
                    <div className="w-5 h-5 rounded-full bg-gray-700 overflow-hidden">
                      <img src={`https://ui-avatars.com/api/?name=${product.creator}&background=random`} alt="creator" />
                    </div>
                    <span className="text-xs text-gray-400">{product.creator}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-yellow-500">
                    <Star size={12} fill="currentColor" />
                    <span>4.8</span>
                  </div>
                </div>
                {product.type === 'physical' && (
                  <div className="flex items-center gap-1 mt-1.5 text-[10px] text-green-400">
                    <Truck size={10} />
                    <span>Free Shipping</span>
                  </div>
                )}
                <button 
                  onClick={(e) => handleAddToCart(e, product.id)}
                  className="w-full mt-2 py-1.5 bg-gray-800 hover:bg-blue-600 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1"
                >
                  <ShoppingCart size={12} /> Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* --- PRODUCT DETAIL MODAL --- */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-gray-900 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl relative max-h-[90vh] flex flex-col">
            {/* Close Button */}
            <button 
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 z-10 p-2 bg-black/50 rounded-full text-white hover:bg-white hover:text-black transition-colors"
            >
              <X size={20} />
            </button>

            {/* Scrollable Content */}
            <div className="overflow-y-auto flex-1 custom-scrollbar">
              {/* Image Carousel */}
              <div className="aspect-square md:aspect-[4/3] bg-gray-800 relative">
                <img 
                  src={selectedProduct.images?.[0] || "https://via.placeholder.com/600"} 
                  alt={selectedProduct.title} 
                  className="w-full h-full object-cover"
                />
                {/* Dots Indicator */}
                <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5">
                  {selectedProduct.images?.map((_, i) => (
                    <div key={i} className={`w-2 h-2 rounded-full ${i === 0 ? 'bg-white' : 'bg-white/50'}`} />
                  ))}
                </div>
              </div>

              {/* Details */}
              <div className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h2 className="text-xl font-bold text-white mb-1">{selectedProduct.title}</h2>
                    <p className="text-sm text-gray-400">Sold by <span className="text-blue-400">@{selectedProduct.creator}</span></p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-yellow-400">${selectedProduct.price}</p>
                    <p className="text-xs text-gray-500 line-through">${Math.floor(selectedProduct.price * 1.2)}</p>
                  </div>
                </div>

                {/* Tags */}
                <div className="flex gap-2 mb-4">
                  <span className="px-2 py-1 bg-gray-800 rounded text-[10px] uppercase tracking-wider text-gray-300 border border-gray-700">
                    {selectedProduct.type}
                  </span>
                  {selectedProduct.type === 'physical' && (
                    <span className="px-2 py-1 bg-green-900/30 text-green-400 rounded text-[10px] uppercase tracking-wider border border-green-800">
                      In Stock
                    </span>
                  )}
                </div>

                <p className="text-sm text-gray-300 leading-relaxed mb-6">
                  {selectedProduct.description || "No description available for this amazing product."}
                </p>

                {/* Action Buttons */}
                <div className="flex gap-3 pb-4">
                  <button 
                    onClick={(e) => handleAddToCart(e, selectedProduct.id)}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <ShoppingCart size={18} /> Add to Cart
                  </button>
                  <button className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-bold py-3 rounded-xl transition-all active:scale-95">
                    Buy Now
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrowsePage;
