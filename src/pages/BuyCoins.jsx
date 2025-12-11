import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

// Supabase Client
const supabase = createClient(
  process.env.REACT_APP_SUPABASE_URL,
  process.env.REACT_APP_SUPABASE_ANON_KEY
);

// Backend URL (Node/Express API or Vercel Functions)
const API_BASE =
  process.env.REACT_APP_API_BASE || "https://your-backend-url.com";

// Sample gifts/coins
const giftsData = [
  {
    category: "Coins",
    items: [
      { id: 1, name: "Yellow Coin", price: 100, priceId: "price_coin_100" },
      { id: 2, name: "Silver Coin", price: 250, priceId: "price_coin_250" },
      { id: 3, name: "Gold Coin", price: 500, priceId: "price_coin_500" },
    ],
  },
  {
    category: "Gifts",
    items: [
      { id: 4, name: "Rocket", price: 300, priceId: "price_gift_300" },
      { id: 5, name: "Star", price: 220, priceId: "price_gift_220" },
    ],
  },
];

// Subscription tiers
const subTiers = [
  { id: "tier1", name: "Tier 1 - $5", priceId: "price_sub_5" },
  { id: "tier2", name: "Tier 2 - $10", priceId: "price_sub_10" },
  { id: "tier3", name: "Tier 3 - $25", priceId: "price_sub_25" },
];

// Get Supabase token helper
async function getToken() {
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

// Store Item Component
function StoreItem({ item, onBuy }) {
  return (
    <div className="min-w-[160px] bg-gray-800 border-2 border-gray-700 rounded-xl p-4 text-center flex-shrink-0 hover:scale-105 transition cursor-pointer">
      <h4 className="mt-2 font-semibold">{item.name}</h4>
      <p className="text-gray-300">Price: ${(item.price / 100).toFixed(2)}</p>
      <button
        onClick={() => onBuy(item)}
        className="mt-2 px-4 py-2 bg-yellow-500 rounded hover:bg-yellow-400 font-semibold"
      >
        Buy
      </button>
    </div>
  );
}

// Section Component
function StoreSection({ section, onBuy }) {
  return (
    <div className="mb-10">
      <h2 className="text-xl font-bold text-yellow-400 mb-4">{section.category}</h2>
      <div className="flex overflow-x-auto gap-4 pb-2">
        {section.items.map((item) => (
          <StoreItem key={item.id} item={item} onBuy={onBuy} />
        ))}
      </div>
    </div>
  );
}

// Subscription gifting
function GiftSub({ onGift }) {
  const [selectedTier, setSelectedTier] = useState(subTiers[0].id);
  const [loading, setLoading] = useState(false);

  const handleGiftSub = async () => {
    setLoading(true);

    try {
      const token = await getToken();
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
    <div className="bg-gray-800 p-4 rounded-lg max-w-md mx-auto mb-10">
      <h3 className="text-xl font-bold text-yellow-400 mb-3">Gift a Subscription</h3>

      {subTiers.map((tier) => (
        <label
          key={tier.id}
          className={`block mb-2 cursor-pointer p-2 border rounded ${
            selectedTier === tier.id
              ? "border-yellow-400 bg-gray-700"
              : "border-gray-600 hover:border-yellow-400 hover:bg-gray-700"
          }`}
        >
          <input
            type="radio"
            name="tier"
            value={tier.id}
            checked={selectedTier === tier.id}
            onChange={() => setSelectedTier(tier.id)}
            className="mr-2"
          />
          {tier.name}
        </label>
      ))}

      <button
        onClick={handleGiftSub}
        disabled={loading}
        className="mt-2 w-full px-4 py-2 bg-green-500 rounded hover:bg-green-400 font-semibold"
      >
        {loading ? "Processing..." : "Gift Subscription"}
      </button>
    </div>
  );
}

// Main page
export default function ShopPage() {
  const [balance, setBalance] = useState(null);

  const loadBalance = async () => {
    try {
      const token = await getToken();

      const res = await fetch(`${API_BASE}/wallet/balance`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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
      const token = await getToken();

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
    <div className="min-h-screen p-5 bg-gradient-to-b from-gray-800 to-black text-gray-100 font-sans">
      <h1 className="text-3xl font-bold text-center text-yellow-400 mb-6">
        🎁 Gift & Coin Shop
      </h1>

      <div className="text-center text-lg mb-8">
        {balance === null ? "Loading balance..." : `Balance: ${balance} coins`}
      </div>

      {/* Coins & Gifts */}
      {giftsData.map((section) => (
        <StoreSection
          key={section.category}
          section={section}
          onBuy={handleBuyItem}
        />
      ))}

      {/* Subscription gifting */}
      <GiftSub onGift={loadBalance} />
    </div>
  );
}
