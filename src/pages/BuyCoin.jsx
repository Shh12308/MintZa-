import { useEffect, useState } from "react";
import { Crown } from "lucide-react";

const API_BASE =
  process.env.REACT_APP_API_BASE || "https://your-backend-url.com";

// 🎁 TikTok LIVE-style Gifts ONLY
const giftsData = [
  {
    category: "Live Gifts",
    items: [
      { id: 1, name: "Rose", price: 1, priceId: "gift_rose" },
      { id: 2, name: "TikTok Heart", price: 5, priceId: "gift_heart" },
      { id: 3, name: "Galaxy", price: 10, priceId: "gift_galaxy" },
      { id: 4, name: "Fireworks", price: 50, priceId: "gift_fireworks" },
      { id: 5, name: "Lion Crown", price: 100, priceId: "gift_lion" },
      { id: 6, name: "Universe", price: 500, priceId: "gift_universe" },
    ],
  },
];

function getToken() {
  return localStorage.getItem("token");
}

// 🎁 Gift Card
function GiftItem({ item, onBuy }) {
  return (
    <div className="bg-black/60 border border-gray-800 rounded-xl p-4 text-center w-40">
      <div className="text-4xl mb-2">🎁</div>

      <h3 className="text-white font-bold text-sm">{item.name}</h3>

      <p className="text-yellow-400 text-xs font-mono mt-1">
        {item.price} Coins
      </p>

      <button
        onClick={() => onBuy(item)}
        className="mt-3 w-full bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold py-2 rounded-lg"
      >
        SEND
      </button>
    </div>
  );
}

// 🎁 Gift Section
function GiftSection({ section, onBuy }) {
  return (
    <div className="mb-10">
      <h2 className="text-white text-xl font-bold mb-4 flex items-center gap-2">
        🎬 {section.category}
      </h2>

      <div className="flex gap-4 overflow-x-auto pb-3">
        {section.items.map((item) => (
          <GiftItem key={item.id} item={item} onBuy={onBuy} />
        ))}
      </div>
    </div>
  );
}

export default function ShopPage() {
  const [balance, setBalance] = useState(0);

  const loadBalance = async () => {
    try {
      const token = getToken();

      const res = await fetch(`${API_BASE}/wallet/balance`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      setBalance(data.balance ?? 0);
    } catch {
      setBalance(0);
    }
  };

  useEffect(() => {
    loadBalance();
  }, []);

  const handleBuy = async (item) => {
    try {
      const token = getToken();

      const res = await fetch(`${API_BASE}/send-gift`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          giftId: item.id,
          priceId: item.priceId,
          name: item.name,
        }),
      });

      const data = await res.json();

      if (data.success) {
        alert("Gift sent!");
        loadBalance();
      } else {
        alert("Failed to send gift");
      }
    } catch (err) {
      console.error(err);
      alert("Error sending gift");
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-black flex items-center gap-2">
          <Crown className="text-pink-500" />
          LIVE GIFTS
        </h1>

        <div className="text-sm text-gray-300">
          Balance:{" "}
          <span className="text-pink-400 font-bold">{balance}</span>
        </div>
      </div>

      {/* Gifts */}
      {giftsData.map((section) => (
        <GiftSection
          key={section.category}
          section={section}
          onBuy={handleBuy}
        />
      ))}
    </div>
  );
}
