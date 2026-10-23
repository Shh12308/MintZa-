// components/ChannelPoints.jsx
import { useState, useEffect, useCallback, useMemo } from "react";
import { Coins, Gift, Zap, Star, MessageSquare, Palette, Music, Crown } from "lucide-react";
import { BACKEND } from "../utils/api";
const REWARD_TEMPLATES = [
  { id: "highlight-msg", name: "Highlight My Message", cost: 100, icon: MessageSquare, color: "from-blue-500 to-cyan-500", type: "instant" },
  { id: "change-nick-color", name: "Change Chat Color", cost: 500, icon: Palette, color: "from-pink-500 to-rose-500", type: "instant" },
  { id: "play-sound", name: "Play Sound Effect", cost: 200, icon: Music, color: "from-green-500 to-emerald-500", type: "instant" },
  { id: "send-emote-bomb", name: "Emote Bomb", cost: 1000, icon: Zap, color: "from-yellow-500 to-orange-500", type: "instant" },
  { id: "choose-topic", name: "Choose Stream Topic", cost: 5000, icon: Star, color: "from-purple-500 to-violet-500", type: "redeemable" },
  { id: "pin-message", name: "Pin a Message", cost: 2000, icon: MessageSquare, color: "from-indigo-500 to-blue-500", type: "redeemable" },
  { id: "vip-for-hour", name: "VIP for 1 Hour", cost: 10000, icon: Crown, color: "from-amber-500 to-yellow-500", type: "redeemable" },
  { id: "gift-sub", name: "Gift a Sub", cost: 5000, icon: Gift, color: "from-teal-500 to-cyan-500", type: "redeemable" },
];

const CHAT_COLORS = [
  "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7", 
  "#DDA0DD", "#98D8C8", "#F7DC6F", "#BB8FCE", "#85C1E9",
  "#F1948A", "#82E0AA", "#F8C471", "#AED6F1", "#D2B4DE"
];

export function ViewerChannelPoints({ streamId, socket, userId }) {
  const [points, setPoints] = useState(0);
  const [level, setLevel] = useState(1);
  const [xp, setXp] = useState(0);
  const [showRewards, setShowRewards] = useState(false);
  const [selectedColor, setSelectedColor] = useState(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [earnRate, setEarnRate] = useState(10); // points per 10 min

  // Fetch points on mount
  useEffect(() => {
    const fetchPoints = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/channel-points/${userId}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
        });
        const data = await res.json();
        setPoints(data.points || 0);
        setLevel(data.level || 1);
        setXp(data.xp || 0);
      } catch (err) {
        console.error("Failed to fetch points:", err);
      }
    };
    fetchPoints();
  }, [userId]);

  // Listen for point updates
  useEffect(() => {
    if (!socket) return;

    const handlePointsEarned = (data) => {
      setPoints(prev => prev + data.amount);
      setXp(prev => {
        const newXp = prev + data.xp || 0;
        // Level up check
        const xpForNextLevel = level * 1000;
        if (newXp >= xpForNextLevel) {
          setLevel(prev => prev + 1);
          return newXp - xpForNextLevel;
        }
        return newXp;
      });
    };

    const handleRewardRedeemed = (data) => {
      setPoints(prev => prev - data.cost);
    };

    socket.on("points-earned", handlePointsEarned);
    socket.on("reward-redeemed", handleRewardRedeemed);

    return () => {
      socket.off("points-earned", handlePointsEarned);
      socket.off("reward-redeemed", handleRewardRedeemed);
    };
  }, [socket, level]);

  const redeemReward = useCallback(async (reward) => {
    if (points < reward.cost || isRedeeming) return;
    
    setIsRedeeming(true);
    try {
      const res = await fetch(`${BACKEND}/api/channel-points/redeem`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({
          streamId,
          rewardId: reward.id,
          cost: reward.cost
        })
      });

      const data = await res.json();
      
      if (data.success) {
        socket?.emit("reward-redeemed", {
          streamId,
          rewardId: reward.id,
          userId,
          username: data.username
        });
        
        // Handle instant rewards
        if (reward.id === "change-nick-color") {
          setShowColorPicker(true);
        }
      } else {
        alert(data.message || "Failed to redeem");
      }
    } catch (err) {
      console.error("Redeem error:", err);
    } finally {
      setIsRedeeming(false);
    }
  }, [points, isRedeeming, streamId, socket, userId]);

  const xpForNextLevel = level * 1000;
  const xpPercent = (xp / xpForNextLevel) * 100;

  return (
    <>
      {/* Points Display */}
      <div className="flex items-center gap-2 bg-gray-800 rounded-full px-3 py-1.5">
        <Coins className="w-4 h-4 text-yellow-400" />
        <span className="text-sm font-bold text-yellow-400">{points.toLocaleString()}</span>
        <div className="w-px h-4 bg-gray-600" />
        <span className="text-xs text-gray-400">Lv.{level}</span>
        <div className="w-12 h-1.5 bg-gray-700 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all"
            style={{ width: `${xpPercent}%` }}
          />
        </div>
      </div>

      {/* Rewards Button */}
      <button
        onClick={() => setShowRewards(true)}
        className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 rounded-full text-sm font-medium transition-colors"
      >
        <Star className="w-4 h-4" />
        Rewards
      </button>

      {/* Rewards Modal */}
      {showRewards && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-gray-900 w-full max-w-md rounded-2xl border border-gray-700 overflow-hidden max-h-[80vh] flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg">Channel Rewards</h3>
                <p className="text-sm text-gray-400">
                  <Coins className="w-3 h-3 inline text-yellow-400 mr-1" />
                  {points.toLocaleString()} points available
                </p>
              </div>
              <button 
                onClick={() => setShowRewards(false)}
                className="text-gray-400 hover:text-white text-2xl"
              >
                ×
              </button>
            </div>

            {/* Earn Rate Info */}
            <div className="px-4 py-2 bg-gray-800/50 text-xs text-gray-400 flex items-center gap-4">
              <span>Earn {earnRate} pts/10min watching</span>
              <span>•</span>
              <span>+50 pts per message</span>
              <span>•</span>
              <span>+100 pts for gift</span>
            </div>

            {/* Rewards List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {REWARD_TEMPLATES.map(reward => {
                const Icon = reward.icon;
                const canAfford = points >= reward.cost;
                
                return (
                  <button
                    key={reward.id}
                    onClick={() => canAfford && redeemReward(reward)}
                    disabled={!canAfford || isRedeeming}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${
                      canAfford
                        ? "border-gray-700 hover:border-purple-500 hover:bg-gray-800 cursor-pointer"
                        : "border-gray-800 opacity-50 cursor-not-allowed"
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${reward.color} flex items-center justify-center flex-shrink-0`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-medium text-sm">{reward.name}</p>
                      <p className="text-xs text-gray-500 capitalize">{reward.type}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Coins className="w-4 h-4 text-yellow-400" />
                      <span className={`font-bold text-sm ${canAfford ? "text-yellow-400" : "text-gray-600"}`}>
                        {reward.cost.toLocaleString()}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Color Picker for "Change Chat Color" reward */}
      {showColorPicker && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900 rounded-2xl p-6 border border-gray-700">
            <h3 className="font-bold mb-4">Choose Your Chat Color</h3>
            <div className="grid grid-cols-5 gap-2">
              {CHAT_COLORS.map(color => (
                <button
                  key={color}
                  onClick={() => {
                    setSelectedColor(color);
                    socket?.emit("update-chat-color", { streamId, userId, color });
                    setShowColorPicker(false);
                    setShowRewards(false);
                  }}
                  className="w-10 h-10 rounded-full border-2 border-transparent hover:border-white transition-colors"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Streamer-side reward management
export function StreamerRewardsPanel({ streamId, socket }) {
  const [customRewards, setCustomRewards] = useState([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newReward, setNewReward] = useState({
    name: "",
    description: "",
    cost: 100,
    cooldown: 0,
    maxPerStream: -1,
    isPaused: false
  });

  const createReward = useCallback(async () => {
    try {
      const res = await fetch(`${BACKEND}/api/channel-points/rewards/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ streamId, ...newReward })
      });
      
      const data = await res.json();
      if (data.success) {
        setCustomRewards(prev => [...prev, data.reward]);
        setNewReward({ name: "", description: "", cost: 100, cooldown: 0, maxPerStream: -1, isPaused: false });
        setIsCreating(false);
      }
    } catch (err) {
      console.error("Create reward error:", err);
    }
  }, [streamId, newReward]);

  const toggleReward = useCallback((rewardId, isPaused) => {
    socket?.emit("toggle-reward", { streamId, rewardId, isPaused: !isPaused });
    setCustomRewards(prev => 
      prev.map(r => r.id === rewardId ? { ...r, isPaused: !isPaused } : r)
    );
  }, [streamId, socket]);

  return (
    <div className="bg-gray-900 rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold flex items-center gap-2">
          <Star className="w-5 h-5 text-yellow-400" />
          Channel Rewards
        </h3>
        <button
          onClick={() => setIsCreating(!isCreating)}
          className="text-sm text-blue-400 hover:text-blue-300"
        >
          + Create
        </button>
      </div>

      {/* Create Form */}
      {isCreating && (
        <div className="mb-4 p-3 bg-gray-800 rounded-xl space-y-3">
          <input
            type="text"
            value={newReward.name}
            onChange={(e) => setNewReward(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Reward name"
            className="w-full p-2 bg-gray-700 rounded-lg text-sm"
          />
          <textarea
            value={newReward.description}
            onChange={(e) => setNewReward(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Description"
            className="w-full p-2 bg-gray-700 rounded-lg text-sm h-20 resize-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-gray-400">Cost</label>
              <input
                type="number"
                value={newReward.cost}
                onChange={(e) => setNewReward(prev => ({ ...prev, cost: parseInt(e.target.value) || 0 }))}
                className="w-full p-2 bg-gray-700 rounded-lg text-sm"
                min="1"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400">Cooldown (min)</label>
              <input
                type="number"
                value={newReward.cooldown}
                onChange={(e) => setNewReward(prev => ({ ...prev, cooldown: parseInt(e.target.value) || 0 }))}
                className="w-full p-2 bg-gray-700 rounded-lg text-sm"
                min="0"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={createReward} className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm font-medium">
              Create
            </button>
            <button onClick={() => setIsCreating(false)} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Custom Rewards List */}
      <div className="space-y-2">
        {customRewards.map(reward => (
          <div key={reward.id} className={`flex items-center gap-3 p-3 bg-gray-800 rounded-xl ${reward.isPaused ? "opacity-50" : ""}`}>
            <div className="flex-1">
              <p className="font-medium text-sm">{reward.name}</p>
              <p className="text-xs text-gray-500">{reward.description}</p>
              <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
                <span className="flex items-center gap-1">
                  <Coins className="w-3 h-3 text-yellow-400" />
                  {reward.cost}
                </span>
                {reward.cooldown > 0 && <span>• {reward.cooldown}m cooldown</span>}
              </div>
            </div>
            <button
              onClick={() => toggleReward(reward.id, reward.isPaused)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                reward.isPaused ? "bg-gray-600" : "bg-green-600"
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                reward.isPaused ? "translate-x-1" : "translate-x-6"
              }`} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
