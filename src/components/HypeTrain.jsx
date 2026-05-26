// components/HypeTrain.jsx
import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";

const HYPE_LEVELS = [
  { level: 1, goal: 100, color: "from-green-500 to-emerald-600", badge: "🟢" },
  { level: 2, goal: 500, color: "from-blue-500 to-indigo-600", badge: "🔵" },
  { level: 3, goal: 1000, color: "from-purple-500 to-violet-600", badge: "🟣" },
  { level: 4, goal: 5000, color: "from-orange-500 to-red-600", badge: "🟠" },
  { level: 5, goal: 10000, color: "from-red-500 to-rose-600", badge: "🔴" },
];

const HYPE_REWARDS = {
  1: { message: "Hype Train Started!", effects: ["chat-highlight"] },
  2: { message: "Level 2! Chat unlocked emotes", effects: ["emote-unlock", "sound-effect"] },
  3: { message: "LEVEL 3! Special animation", effects: ["screen-shake", "special-animation", "emote-spam"] },
  4: { message: "LEGENDARY! Custom badge for all", effects: ["badge-award", "screen-effects", "confetti"] },
  5: { message: "MYTHICAL! Streamer gets bonus", effects: ["mega-confetti", "special-badge", "streamer-bonus"] },
};

export default function HypeTrain({ streamId, socket }) {
  const [isActive, setIsActive] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [progress, setProgress] = useState(0);
  const [contributors, setContributors] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showAnimation, setShowAnimation] = useState(false);

  useEffect(() => {
    if (!socket || !streamId) return;

    const handleHypeStart = (data) => {
      setIsActive(true);
      setCurrentLevel(data.level || 1);
      setProgress(0);
      setContributors(data.firstContributor ? [data.firstContributor] : []);
      setTimeLeft(300); // 5 minutes
      setShowAnimation(true);
      setTimeout(() => setShowAnimation(false), 3000);
    };

    const handleHypeContribution = (data) => {
      setContributors(prev => {
        const exists = prev.find(c => c.userId === data.userId);
        if (exists) {
          return prev.map(c => c.userId === data.userId 
            ? { ...c, amount: c.amount + data.amount, gifts: [...c.gifts, data.gift] }
            : c
          );
        }
        return [...prev, { userId: data.userId, username: data.username, amount: data.amount, gifts: [data.gift] }];
      });
      setProgress(prev => Math.min(prev + data.amount, HYPE_LEVELS[currentLevel]?.goal || 10000));
    };

    const handleHypeLevelUp = (data) => {
      setCurrentLevel(data.level);
      setProgress(0);
      setShowAnimation(true);
      setTimeout(() => setShowAnimation(false), 5000);
    };

    const handleHypeEnd = () => {
      setIsActive(false);
      setCurrentLevel(0);
      setProgress(0);
      setContributors([]);
      setTimeLeft(0);
    };

    socket.on("hype-train-start", handleHypeStart);
    socket.on("hype-train-contribution", handleHypeContribution);
    socket.on("hype-train-level-up", handleHypeLevelUp);
    socket.on("hype-train-end", handleHypeEnd);

    return () => {
      socket.off("hype-train-start", handleHypeStart);
      socket.off("hype-train-contribution", handleHypeContribution);
      socket.off("hype-train-level-up", handleHypeLevelUp);
      socket.off("hype-train-end", handleHypeEnd);
    };
  }, [socket, streamId, currentLevel]);

  // Countdown timer
  useEffect(() => {
    if (!isActive || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          socket?.emit("hype-train-end", { streamId });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isActive, timeLeft, streamId, socket]);

  const currentLevelData = HYPE_LEVELS[currentLevel - 1];
  const progressPercent = currentLevelData ? (progress / currentLevelData.goal) * 100 : 0;
  const topContributors = useMemo(() => 
    [...contributors].sort((a, b) => b.amount - a.amount).slice(0, 3),
    [contributors]
  );

  if (!isActive) return null;

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ x: 300, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 300, opacity: 0 }}
          className="fixed right-4 top-1/2 -translate-y-1/2 w-72 z-50"
        >
          {/* Level Up Animation Overlay */}
          <AnimatePresence>
            {showAnimation && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.5, 1], opacity: [0, 1, 1] }}
                exit={{ scale: 0, opacity: 0 }}
                className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none"
              >
                <div className={`text-8xl font-black bg-gradient-to-r ${currentLevelData?.color} bg-clip-text text-transparent drop-shadow-2xl`}>
                  LEVEL {currentLevel}!
                </div>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse" />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="bg-gray-900/95 backdrop-blur-sm rounded-2xl border border-gray-700 overflow-hidden shadow-2xl">
            {/* Header */}
            <div className={`bg-gradient-to-r ${currentLevelData?.color} p-3`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{currentLevelData?.badge}</span>
                  <div>
                    <h3 className="font-black text-white text-lg">HYPE TRAIN</h3>
                    <p className="text-xs text-white/80">Level {currentLevel}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-white">{timeLeft}:{String(Math.floor((timeLeft % 60))).padStart(2, '0')}</div>
                  <p className="text-[10px] text-white/70">remaining</p>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="px-3 pt-3">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>{progress.toLocaleString()}</span>
                <span>{currentLevelData?.goal.toLocaleString()}</span>
              </div>
              <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
                <motion.div
                  className={`h-full bg-gradient-to-r ${currentLevelData?.color} rounded-full`}
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                />
              </div>
              <p className="text-xs text-center mt-1 text-gray-500">
                {HYPE_REWARDS[currentLevel]?.message}
              </p>
            </div>

            {/* Top Contributors */}
            <div className="p-3 space-y-2">
              {topContributors.map((contributor, index) => (
                <motion.div
                  key={contributor.userId}
                  initial={{ x: 50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className={`flex items-center gap-2 p-2 rounded-lg ${
                    index === 0 ? "bg-yellow-500/20 border border-yellow-500/30" :
                    index === 1 ? "bg-gray-400/20 border border-gray-400/30" :
                    "bg-orange-500/20 border border-orange-500/30"
                  }`}
                >
                  <span className="text-lg">
                    {index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉"}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{contributor.username}</p>
                    <div className="flex gap-1 flex-wrap">
                      {contributor.gifts.slice(-3).map((gift, i) => (
                        <span key={i} className="text-xs">{gift.icon}</span>
                      ))}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-yellow-400">
                    {contributor.amount.toLocaleString()}
                  </span>
                </motion.div>
              ))}
            </div>

            {/* Next Level Preview */}
            {currentLevel < 5 && (
              <div className="px-3 pb-3">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span>Next:</span>
                  <span className="flex items-center gap-1">
                    {HYPE_LEVELS[currentLevel]?.badge} Level {currentLevel + 1}
                  </span>
                  <span>({HYPE_LEVELS[currentLevel]?.goal.toLocaleString()} needed)</span>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
