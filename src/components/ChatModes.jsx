// components/ChatModes.jsx
import { useState, useCallback, useMemo } from "react";
import { Shield, Clock, Users, Crown, Eye, Ban, Hammer, Trash2, Timeout } from "lucide-react";

const CHAT_MODES = {
  normal: { label: "Normal", icon: Users, color: "text-green-400" },
  slow: { label: "Slow Mode", icon: Clock, color: "text-yellow-400" },
  followers_only: { label: "Followers Only", icon: Eye, color: "text-blue-400" },
  subscribers_only: { label: "Subs Only", icon: Crown, color: "text-purple-400" },
  emote_only: { label: "Emote Only", icon: "😂", color: "text-orange-400" },
  vip_only: { label: "VIP Only", icon: "⭐", color: "text-pink-400" },
};

const SLOW_MODE_OPTIONS = [3, 5, 10, 30, 60, 120]; // seconds

export default function ChatModes({ streamId, socket, isMod, isOwner }) {
  const [mode, setMode] = useState("normal");
  const [slowInterval, setSlowInterval] = useState(10);
  const [followerMinTime, setFollowerMinTime] = useState(0); // 0 = all followers, in days
  const [showPanel, setShowPanel] = useState(false);

  const updateChatMode = useCallback((newMode, extra = {}) => {
    setMode(newMode);
    socket?.emit("update-chat-mode", {
      streamId,
      mode: newMode,
      ...extra
    });
  }, [streamId, socket]);

  const ModActions = useMemo(() => {
    if (!isMod && !isOwner) return null;

    return (
      <div className="border-t border-gray-700 p-2 space-y-2">
        <h4 className="text-xs font-bold text-gray-400 uppercase">Moderator Actions</h4>
        
        {/* Quick Actions */}
        <div className="grid grid-cols-4 gap-1">
          {[
            { icon: Timeout, label: "Timeout", action: "timeout", color: "text-yellow-400 hover:bg-yellow-500/20" },
            { icon: Ban, label: "Ban", action: "ban", color: "text-red-400 hover:bg-red-500/20" },
            { icon: Trash2, label: "Delete", action: "delete-msg", color: "text-gray-400 hover:bg-gray-500/20" },
            { icon: Hammer, label: "Strike", action: "strike", color: "text-orange-400 hover:bg-orange-500/20" },
          ].map(({ icon: Icon, label, action, color }) => (
            <button
              key={action}
              className={`flex flex-col items-center p-2 rounded-lg text-xs transition-colors ${color}`}
              title={label}
            >
              <Icon className="w-4 h-4 mb-1" />
              {label}
            </button>
          ))}
        </div>

        {/* Automod Settings */}
        <div className="space-y-2">
          <h5 className="text-xs text-gray-500">Auto-Mod</h5>
          {[
            { id: "links", label: "Block Links", default: true },
            { id: "caps", label: "Excessive Caps", default: false },
            { id: "spam", label: "Spam Detection", default: true },
            { id: "symbols", label: "Symbol Spam", default: false },
            { id: "profanity", label: "Profanity Filter", default: true },
          ].map(setting => (
            <label key={setting.id} className="flex items-center justify-between text-xs">
              <span className="text-gray-400">{setting.label}</span>
              <input
                type="checkbox"
                defaultChecked={setting.default}
                onChange={(e) => socket?.emit("update-automod", {
                  streamId,
                  setting: setting.id,
                  enabled: e.target.checked
                })}
                className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-500"
              />
            </label>
          ))}
        </div>

        {/* Blocked Words */}
        <div>
          <input
            type="text"
            placeholder="Add blocked word..."
            className="w-full p-2 bg-gray-800 rounded-lg text-xs"
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.target.value.trim()) {
                socket?.emit("add-blocked-word", {
                  streamId,
                  word: e.target.value.trim()
                });
                e.target.value = "";
              }
            }}
          />
        </div>
      </div>
    );
  }, [isMod, isOwner, socket, streamId]);

  return (
    <div className="relative">
      {/* Mode Toggle Button */}
      <button
        onClick={() => setShowPanel(!showPanel)}
        className={`p-2 rounded-lg transition-colors ${
          mode !== "normal" 
            ? "bg-yellow-500/20 text-yellow-400" 
            : "hover:bg-gray-800 text-gray-400"
        }`}
        title="Chat Settings"
      >
        <Shield className="w-5 h-5" />
        {mode !== "normal" && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-500 rounded-full" />
        )}
      </button>

      {/* Settings Panel */}
      {showPanel && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl z-50 overflow-hidden">
          {/* Mode Selection */}
          <div className="p-3 space-y-1">
            <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Chat Mode</h4>
            {Object.entries(CHAT_MODES).map(([key, { label, icon: Icon, color }]) => (
              <button
                key={key}
                onClick={() => updateChatMode(key)}
                className={`w-full flex items-center gap-3 p-2 rounded-lg text-sm transition-colors ${
                  mode === key 
                    ? "bg-blue-500/20 text-blue-400 border border-blue-500/30" 
                    : "hover:bg-gray-800 text-gray-300"
                }`}
              >
                <Icon className={`w-4 h-4 ${mode === key ? color : "text-gray-500"}`} />
                <span>{label}</span>
                {mode === key && <span className="ml-auto text-xs text-blue-400">Active</span>}
              </button>
            ))}
          </div>

          {/* Mode-Specific Settings */}
          {mode === "slow" && (
            <div className="px-3 pb-3 border-t border-gray-700 pt-3">
              <label className="text-xs text-gray-400 block mb-2">Message Interval</label>
              <div className="flex gap-1 flex-wrap">
                {SLOW_MODE_OPTIONS.map(seconds => (
                  <button
                    key={seconds}
                    onClick={() => {
                      setSlowInterval(seconds);
                      updateChatMode("slow", { interval: seconds });
                    }}
                    className={`px-3 py-1 rounded-full text-xs transition-colors ${
                      slowInterval === seconds
                        ? "bg-yellow-500 text-black"
                        : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                    }`}
                  >
                    {seconds}s
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === "followers_only" && (
            <div className="px-3 pb-3 border-t border-gray-700 pt-3">
              <label className="text-xs text-gray-400 block mb-2">Minimum Follow Time</label>
              <div className="flex gap-1 flex-wrap">
                {[0, 1, 7, 30, 90].map(days => (
                  <button
                    key={days}
                    onClick={() => {
                      setFollowerMinTime(days);
                      updateChatMode("followers_only", { minDays: days });
                    }}
                    className={`px-3 py-1 rounded-full text-xs transition-colors ${
                      followerMinTime === days
                        ? "bg-blue-500 text-white"
                        : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                    }`}
                  >
                    {days === 0 ? "Any" : `${days}d`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mod Actions */}
          {ModActions}
        </div>
      )}
    </div>
  );
}
