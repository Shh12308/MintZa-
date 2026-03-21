import React, { useState } from "react";

/**
 * GiftSub Component (Twitch-style)
 * Props:
 *  - onGift: (payload) => void
 *  - users: optional array of users to gift to
 */

export default function GiftSub({ onGift, users = [] }) {
  const [count, setCount] = useState(1);
  const [targetUser, setTargetUser] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleGift = async () => {
    if (count < 1) return;

    setLoading(true);
    setSuccess(false);

    try {
      const payload = {
        count,
        targetUser: targetUser || null,
      };

      // simulate API call or call your backend
      await new Promise((res) => setTimeout(res, 800));

      if (onGift) onGift(payload);

      setSuccess(true);
      setCount(1);
      setTargetUser("");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gray-900 text-white p-4 rounded-xl shadow-lg w-full max-w-md">

      {/* Header */}
      <h2 className="text-lg font-bold mb-3">🎁 Gift Subscriptions</h2>

      {/* Gift Count */}
      <div className="mb-3">
        <label className="text-sm text-gray-400">Number of gifts</label>
        <input
          type="number"
          min="1"
          value={count}
          onChange={(e) => setCount(parseInt(e.target.value || "1"))}
          className="w-full mt-1 p-2 rounded bg-gray-800 border border-gray-700"
        />
      </div>

      {/* Target User */}
      <div className="mb-3">
        <label className="text-sm text-gray-400">Gift to (optional)</label>

        {users.length > 0 ? (
          <select
            value={targetUser}
            onChange={(e) => setTargetUser(e.target.value)}
            className="w-full mt-1 p-2 rounded bg-gray-800 border border-gray-700"
          >
            <option value="">Random / Anyone</option>
            {users.map((u, i) => (
              <option key={i} value={u.username}>
                {u.username}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            placeholder="Username (optional)"
            value={targetUser}
            onChange={(e) => setTargetUser(e.target.value)}
            className="w-full mt-1 p-2 rounded bg-gray-800 border border-gray-700"
          />
        )}
      </div>

      {/* Action Button */}
      <button
        onClick={handleGift}
        disabled={loading}
        className="w-full bg-purple-600 hover:bg-purple-700 transition px-4 py-2 rounded font-semibold"
      >
        {loading ? "Processing..." : `Gift ${count} Sub${count > 1 ? "s" : ""}`}
      </button>

      {/* Success Message */}
      {success && (
        <div className="mt-3 text-green-400 text-sm">
          🎉 Gift sent successfully!
        </div>
      )}
    </div>
  );
}
