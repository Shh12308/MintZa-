import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createFFmpeg, fetchFile } from "@ffmpeg/ffmpeg";
import UploadProgress from "../components/UploadProgress";
import {
  Upload, Play, Pause, SkipBack, SkipForward, Crown, Scissors, Music, Type, Palette,
  Download, Save, Settings, X, Plus, Trash2, Film, Package, Layers, Clock, Eye, EyeOff,
  RefreshCw, Filter, Wand2, Video, Mic, Image, FileText, Sun, Moon, Sparkles,
  Check, AlertCircle, Info, Camera, CameraOff, Timer, RotateCcw, ChevronLeft, ChevronRight
} from "lucide-react";

// Your backend API base (Node/Express)
const API_BASE =
  process.env.REACT_APP_API_BASE || "https://your-backend-url.com";

// SAMPLE GIFTS
const giftsData = [
  {
    category: "Coins",
    items: [
      { id: 1, name: "Yellow Coin", price: 100, priceId: "price_coin_100", icon: "coins" },
      { id: 2, name: "Silver Coin", price: 250, priceId: "price_coin_250", icon: "coin-silver" },
      { id: 3, name: "Gold Coin", price: 500, priceId: "price_coin_500", icon: "coin-gold" },
    ],
  },
  {
    category: "Gifts",
    items: [
      { id: 4, name: "Loot Llama", price: 300, priceId: "price_gift_300", icon: "llama" },
      { id: 5, name: "Victory Royale", price: 220, priceId: "price_gift_220", icon: "royale" },
      { id: 6, name: "Supply Drop", price: 550, priceId: "price_gift_550", icon: "supply" },
    ],
  },
];

// SUBSCRIPTION TIERS
const subTiers = [
  { id: "tier1", name: "Foundation Pack", priceId: "price_sub_5", price: 4.99 },
  { id: "tier2", name: "Battle Pass", priceId: "price_sub_10", price: 9.99 },
  { id: "tier3", name: "Ultimate Crew", priceId: "price_sub_25", price: 24.99 },
];

// Get JWT token from backend login
function getToken() {
  return localStorage.getItem("token") || null;
}

// ─────────────────────────────
//   STORE ITEM
// ─────────────────────────────
function StoreItem({ item, onBuy }) {
  return (
    <div className="premium-card min-w-[160px] p-4 text-center flex-shrink-0">
      {/* Icon/Visual Placeholder */}
      <div className="mb-3 text-gray-300 opacity-50 text-xs uppercase tracking-widest font-bold">
        {item.category}
      </div>
      
      <div className="w-16 h-16 mx-auto mb-4 rounded-lg flex items-center justify-center bg-gradient-to-br from-gray-700 to-gray-900 border border-gray-600 shadow-inner">
         {/* Using Lucide Icons as Placeholders for item visuals */}
         {item.name.includes("Coin") && <Layers className="w-8 h-8 text-yellow-500" />}
         {item.name.includes("Llama") && <Sparkles className="w-8 h-8 text-purple-400" />}
         {item.name.includes("Royale") && <Crown className="w-8 h-8 text-yellow-400" />}
         {item.name.includes("Drop") && <Package className="w-8 h-8 text-blue-400" />}
      </div>

      <h4 className="font-bold text-white text-sm mb-1 truncate">{item.name}</h4>
      <p className="text-gray-400 text-xs font-mono font-bold tracking-wide">
        {item.priceId === "price_coin_500" && "V-BUCKS"}
        {item.priceId.includes("sub_") && "SUBSCRIPTION"}
      </p>
      
      <button
        onClick={() => onBuy(item)}
        className="premium-btn w-full py-2.5 rounded-md text-sm font-bold tracking-wide"
      >
        BUY
      </button>
    </div>
  );
}

// ─────────────────────────────
//   STORE SECTION
// ─────────────────────────────
function StoreSection({ section, onBuy }) {
  return (
    <div className="mb-12">
      <div className="shop-section-title text-2xl font-extrabold text-gray-200 tracking-wider mb-6 flex items-center gap-3">
        <span className="text-yellow-500">BATTLE</span> SHOP // {section.category}
      </div>
      
      <div className="flex overflow-x-auto gap-5 pb-4 scrollbar-hide">
        {section.items.map((item) => (
          <StoreItem key={item.id} item={item} onBuy={onBuy} />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────
//   GIFT SUBSCRIPTION
// ─────────────────────────────
function GiftSub({ onGift }) {
  const [selectedTier, setSelectedTier] = useState(subTiers[0].id);
  const [loading, setLoading] = useState(false);

  const handleGiftSub = async () => {
    setLoading(true);

    try {
      const token = getToken();
      const tier = subTiers.find((t) => t.id === selectedTier);

      const res = await fetch(`${API_BASE}/create-subscription-session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ priceId: tier.priceId }),
      });

      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else alert("Failed to create subscription session.");
    } catch (err) {
      console.error(err);
      alert("Error gifting subscription.");
    }

    setLoading(false);
    if (onGift) onGift();
  };

  return (
    <div className="premium-card max-w-lg mx-auto p-6">
      <div className="flex items-center gap-3 mb-4 text-yellow-500">
        <Crown className="w-8 h-8" />
        <h3 className="text-2xl font-extrabold tracking-wider">GIFT A SUBSCRIPTION</h3>
      </div>
      
      <p className="text-gray-400 text-sm mb-6">
        Support your favorite creator by sending them a Battle Pass tier.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {subTiers.map((tier) => (
          <label
            key={tier.id}
            className={`battle-tier-option cursor-pointer ${selectedTier === tier.id ? 'selected' : ''}`}
          >
            <div className="flex items-center gap-3 relative z-10">
              {/* Battle Pass Visuals */}
              <div className="w-12 h-12 rounded bg-gradient-to-br from-yellow-600 to-yellow-700 border border-yellow-500 flex items-center justify-center">
                 <span className="text-black font-bold text-xs">T{tier.id.replace('tier','')}</span>
              </div>
              
              <div className="flex flex-col">
                <span className="font-bold text-white text-lg">{tier.name}</span>
                <span className="text-yellow-500 font-mono text-sm">${(tier.priceId === 'price_sub_25' ? '24.99' : '9.99')}</span>
              </div>
            </div>
          </label>
        ))}
      </div>

      <button
        onClick={handleGiftSub}
        disabled={loading}
        className="premium-btn w-full py-3.5 rounded-lg text-base mt-4 animate-pulse-border"
      >
        {loading ? "INITIATING CHECKOUT..." : "PROCEED TO CHECKOUT"}
      </button>
    </div>
  );
}

// ─────────────────────────────
//   MAIN SHOP PAGE
// ─────────────────────────────
export default function ShopPage() {
  const [balance, setBalance] = useState(null);

  const loadBalance = async () => {
    try {
      const token = getToken();

      const res = await fetch(`${API_BASE}/wallet/balance`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      setBalance(data.balance ?? 0);
    } catch {
      setBalance("Error loading balance");
    }
  };

  useEffect(() => {
    loadBalance();
  }, []);

  const handleBuyItem = async (item) => {
    try {
      const token = getToken();

      const res = await fetch(`${API_BASE}/create-checkout-session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          itemId: item.id,
          priceId: item.priceId,
          name: item.name,
        }),
      });

      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else alert("Failed to create payment session.");
    } catch (err) {
      console.error(err);
      alert("Error processing payment.");
    }
  };

  return (
    <div className="min-h-screen p-6 text-gray-100 font-sans bg-[url('https://assets.website-files.com/assets/2452/w_1280/jpg/1920x1080/001_website-files.com.jpg')] bg-cover bg-center bg-fixed">
      {/* Dark Overlay for readability */}
      <div className="min-h-screen bg-black/60 backdrop-blur-md">
        <div className="max-w-7xl mx-auto">
          
          {/* Header */}
          <header className="flex items-center justify-between py-6 border-b border-gray-800">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded bg-gradient-to-br from-gray-700 to-gray-900 border border-gray-600 flex items-center justify-center">
                <Crown className="w-6 h-6 text-yellow-500" />
              </div>
              <h1 className="text-3xl font-black tracking-tighter uppercase italic">
                ITEM <span className="text-yellow-500">SHOP</span>
              </h1>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-xs text-gray-500 uppercase font-bold">Wallet Balance</div>
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-yellow-500" />
                  <span className="text-2xl font-mono font-bold text-white">
                    {balance === null ? "..." : balance.toLocaleString()}
                  </span>
                </div>
              </div>
              <button 
                onClick={() => window.location.href = '/settings'} 
                className="p-3 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded text-gray-300 hover:text-white transition-colors"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Main Content */}
          <div className="py-8">
            {giftsData.map((section) => (
              <StoreSection
                key={section.category}
                section={section}
                onBuy={handleBuyItem}
              />
            ))}

            {/* Subscription Section */}
            <div className="mt-16">
              <StoreSection
                section={{
                  category: "Battle Passes",
                  items: subTiers
                }}
                onBuy={handleBuyItem}
              />
            </div>
          </div>

          <GiftSub onGift={() => { /* refresh balance */ loadBalance(); }} />

          {/* Footer */}
          <footer className="text-center py-6 text-gray-600 text-xs border-t border-gray-800">
             <p>&copy; 2024 MintZa Inc. All Rights Reserved.</p>
             <div className="flex justify-center gap-4 mt-2">
                <span>Privacy Policy</span>
                <span>Terms of Service</span>
                <span>Support</span>
             </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
