// components/SuperChat.jsx
import { useState, useCallback, useMemo } from "react";
import { Sparkles, DollarSign, X, Check } from "lucide-react";

const SUPER_CHAT_TIERS = [
  { amount: 2, color: "from-blue-500 to-blue-600", textColor: "text-blue-100", duration: 30000 },
  { amount: 5, color: "from-green-500 to-green-600", textColor: "text-green-100", duration: 60000 },
  { amount: 10, color: "from-yellow-500 to-orange-500", textColor: "text-yellow-100", duration: 120000 },
  { amount: 25, color: "from-orange-500 to-red-500", textColor: "text-orange-100", duration: 180000 },
  { amount: 50, color: "from-red-500 to-pink-600", textColor: "text-red-100", duration: 300000 },
  { amount: 100, color: "from-pink-500 to-purple-600", textColor: "text-pink-100", duration: 600000 },
];

export function SuperChatButton({ streamId, onSuperChat }) {
  const [showPanel, setShowPanel] = useState(false);
  const [message, setMessage] = useState("");
  const [selectedAmount, setSelectedAmount] = useState(null);
  const [customAmount, setCustomAmount] = useState("");

  const handleSubmit = useCallback(() => {
    const amount = selectedAmount || parseInt(customAmount);
    if (!amount || !message.trim()) return;

    onSuperChat?.({ amount, message: message.trim() });
    setMessage("");
    setSelectedAmount(null);
    setCustomAmount("");
    setShowPanel(false);
  }, [selectedAmount, customAmount, message, onSuperChat]);

  const getTier = useCallback((amount) => {
    return SUPER_CHAT_TIERS.find(t => t.amount === amount) || 
      { ...SUPER_CHAT_TIERS[SUPER_CHAT_TIERS.length - 1], amount, color: "from-purple-500 to-violet-600", textColor: "text-purple-100", duration: 600000 };
  }, []);

  return (
    <>
      <button
        onClick={() => setShowPanel(true)}
        className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 rounded-lg text-sm font-medium transition-colors"
      >
        <DollarSign className="w-4 h-4" />
        $Chat
      </button>

      {showPanel && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-gray-900 w-full max-w-md rounded-2xl border border-gray-700 overflow-hidden">
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <h3 className="font-bold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-400" />
                Super Chat
              </h3>
              <button onClick={() => setShowPanel(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Message Input */}
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Your highlighted message..."
                className="w-full p-3 bg-gray-800 rounded-xl text-sm h-24 resize-none focus:ring-1 focus:ring-green-500 focus:outline-none"
                maxLength={200}
              />
              <p className="text-xs text-gray-500 text-right">{message.length}/200</p>

              {/* Amount Selection */}
              <div>
                <label className="text-sm text-gray-400 block mb-2">Select Amount</label>
                <div className="grid grid-cols-3 gap-2">
                  {SUPER_CHAT_TIERS.map(tier => (
                    <button
                      key={tier.amount}
                      onClick={() => { setSelectedAmount(tier.amount); setCustomAmount(""); }}
                      className={`py-3 rounded-xl font-bold text-sm transition-all ${
                        selectedAmount === tier.amount
                          ? `bg-gradient-to-r ${tier.color} text-white ring-2 ring-white/30`
                          : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                      }`}
                    >
                      ${tier.amount}
                    </button>
                  ))}
                </div>

                {/* Custom Amount */}
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-sm text-gray-400">Custom:</span>
                  <div className="relative flex-1">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="number"
                      value={customAmount}
                      onChange={(e) => { setCustomAmount(e.target.value); setSelectedAmount(null); }}
                      placeholder="0.00"
                      min="1"
                      step="0.01"
                      className="w-full pl-8 pr-3 py-2 bg-gray-800 rounded-lg text-sm focus:ring-1 focus:ring-green-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Preview */}
              {(selectedAmount || customAmount) && message && (
                <div className="p-3 rounded-xl overflow-hidden">
                  <div className={`bg-gradient-to-r ${getTier(selectedAmount || parseInt(customAmount))?.color} p-3 rounded-lg`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-white">You</span>
                      <span className={`font-bold ${getTier(selectedAmount || parseInt(customAmount))?.textColor}`}>
                        ${selectedAmount || customAmount}
                      </span>
                    </div>
                    <p className="text-white/90 text-sm">{message}</p>
                  </div>
                </div>
              )}

              {/* Submit */}
              <button
                onClick={handleSubmit}
                disabled={!message.trim() || (!selectedAmount && !customAmount)}
                className="w-full py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-700 disabled:to-gray-700 disabled:cursor-not-allowed rounded-xl font-bold text-white transition-all"
              >
                Send Super Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Display component for super chats in chat
export function SuperChatMessage({ superChat }) {
  const tier = SUPER_CHAT_TIERS.find(t => t.amount === superChat.amount) || 
    { color: "from-purple-500 to-violet-600", textColor: "text-purple-100", duration: 300000 };

  return (
    <div className={`relative overflow-hidden rounded-xl my-2 shadow-lg`}>
      <div className={`bg-gradient-to-r ${tier.color} p-3`}>
        {/* Animated sparkle effect */}
        <div className="absolute inset-0 opacity-30">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="absolute animate-pulse"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 2}s`
              }}
            >
              ✨
            </div>
          ))}
        </div>
        
        <div className="relative">
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold text-white flex items-center gap-1">
              {superChat.username}
              <Sparkles className="w-3 h-3" />
            </span>
            <span className={`font-bold text-lg ${tier.textColor}`}>
              ${superChat.amount}
            </span>
          </div>
          <p className="text-white/95">{superChat.message}</p>
        </div>
      </div>
    </div>
  );
}
