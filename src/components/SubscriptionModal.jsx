import { useState } from "react";
import { BACKEND } from "../utils/api";

function SubscriptionModal({ stream, show, onClose }) {
  const tiers = [
    { name: "Bronze", price: 2 },
    { name: "Silver", price: 5 },
    { name: "Gold", price: 10 },
  ];

  if (!show) return null;

  const handleSubscribe = async (tier) => {
    const res = await fetch(`${BACKEND}/api/subscribe`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + localStorage.getItem("token"),
      },
      body: JSON.stringify({
        creator_id: stream.creator_id,
        tier,
      }),
    });
    const data = await res.json();
    if (res.ok) alert(`Subscribed to ${tier}!`);
    else alert(data.error);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-gray-900 p-6 rounded-lg text-white max-w-sm w-full">
        <h2 className="text-xl font-bold mb-4">Subscribe to {stream.creator_name}</h2>
        {tiers.map((t) => (
          <button
            key={t.name}
            className="w-full mb-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg"
            onClick={() => handleSubscribe(t.name)}
          >
            {t.name} — £{t.price}/month
          </button>
        ))}
        <button onClick={onClose} className="mt-3 w-full py-2 bg-gray-700 hover:bg-gray-600 rounded-lg">
          Cancel
        </button>
      </div>
    </div>
  );
}
