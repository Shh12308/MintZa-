// src/pages/games/MemoryMatch.jsx
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Coins, ArrowLeft, Clock, Zap, Star } from "lucide-react";

const EMOJI_SETS = {
  animals: ["🐱", "🐶", "🐰", "🦊", "🐻", "🐼", "🐨", "🦁"],
  food: ["🍕", "🍔", "🌮", "🍣", "🍩", "🧁", "🍪", "🚀"],
  nature: ["🌸", "🌻", "🌈", "⭐", "🌙", "🔥", "💧", "🌿"],
  space: ["🚀", "🌍", "🌙", "⭐", "🪐", "☄️", "👽", "🛸"],
  gaming: ["🎮", "🎯", "🏆", "🎲", "🃏", "🎪", "🎭", "🎵"],
};

const GRID_SIZES = {
  easy: { pairs: 6, cols: 4, rows: 3 },
  medium: { pairs: 8, cols: 4, rows: 4 },
  hard: { pairs: 12, cols: 6, rows: 4 },
  expert: { pairs: 18, cols: 6, rows: 6 },
};

export default function MemoryMatch({ balance, onUpdateBalance }) {
  const navigate = useNavigate();
  const [difficulty, setDifficulty] = useState(null);
  const [theme, setTheme] = useState("animals");
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState(new Set());
  const [moves, setMoves] = useState(0);
  const [timer, setTimer] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameComplete, setGameComplete] = useState(false);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const timerRef = useRef(null);
  const lockRef = useRef(false);

  const startGame = (diff) => {
    setDifficulty(diff);
    const config = GRID_SIZES[diff];
    const emojis = EMOJI_SETS[theme].slice(0, config.pairs);
    const deck = [...emojis, ...emojis]
      .sort(() => Math.random() - 0.5)
      .map((emoji, i) => ({ id: i, emoji, matched: false }));

    setCards(deck);
    setFlipped([]);
    setMatched(new Set());
    setMoves(0);
    setTimer(0);
    setCombo(0);
    setScore(0);
    setGameComplete(false);
    setIsPlaying(false);
    setShowPreview(true);
    lockRef.current = true;

    // Show all cards briefly
    setTimeout(() => {
      setShowPreview(false);
      lockRef.current = false;
    }, 1500 + config.pairs * 100);
  };

  useEffect(() => {
    if (isPlaying && !gameComplete) {
      timerRef.current = setInterval(() => setTimer((t) => t + 1), 1000);
      return () => clearInterval(timerRef.current);
    }
  }, [isPlaying, gameComplete]);

  const handleCardClick = (index) => {
    if (lockRef.current) return;
    if (flipped.includes(index)) return;
    if (matched.has(index)) return;
    if (!isPlaying) setIsPlaying(true);

    const newFlipped = [...flipped, index];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      lockRef.current = true;
      setMoves((m) => m + 1);

      const [first, second] = newFlipped;
      if (cards[first].emoji === cards[second].emoji) {
        // Match!
        const newMatched = new Set(matched);
        newMatched.add(first);
        newMatched.add(second);
        setMatched(newMatched);
        setFlipped([]);
        lockRef.current = false;

        const newCombo = combo + 1;
        setCombo(newCombo);
        const comboBonus = Math.floor(newCombo * 2);
        const movePoints = 10;
        const points = movePoints + comboBonus;
        setScore((s) => s + points);

        // Check win
        if (newMatched.size === cards.length) {
          clearInterval(timerRef.current);
          const timeBonus = Math.max(0, 300 - timer * 2);
          const moveBonus = Math.max(0, (cards.length - moves) * 5);
          const finalScore = score + points + timeBonus + moveBonus;
          setScore(finalScore);
          setGameComplete(true);
          onUpdateBalance?.(balance + finalScore);
        }
      } else {
        // No match
        setCombo(0);
        setTimeout(() => {
          setFlipped([]);
          lockRef.current = false;
        }, 800);
      }
    }
  };

  const getReward = () => {
    if (!difficulty) return { coins: 0, stars: 0 };
    const base = { easy: 50, medium: 100, hard: 200, expert: 400 };
    const stars = moves <= cards.length ? 3 : moves <= cards.length * 1.5 ? 2 : 1;
    return { coins: score, stars };
  };

  const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  // Theme Selection
  if (!difficulty) {
    return (
      <div className="min-h-screen bg-[#0e0e10] text-white p-6">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between mb-8">
            <button onClick={() => navigate("/games")} className="flex items-center gap-2 text-[#adadb8] hover:text-white">
              <ArrowLeft /> Back
            </button>
            <div className="flex items-center gap-2 text-yellow-400 font-bold">
              <Coins className="w-5 h-5" />
              {balance.toLocaleString()}
            </div>
          </div>

          <h1 className="text-2xl font-black text-center mb-8">Memory Match</h1>

          {/* Theme Selection */}
          <div className="mb-8">
            <h3 className="text-sm font-bold text-[#adadb8] mb-3">Choose Theme</h3>
            <div className="grid grid-cols-5 gap-2">
              {Object.entries(EMOJI_SETS).map(([key, emojis]) => (
                <button
                  key={key}
                  onClick={() => setTheme(key)}
                  className={`p-3 rounded-xl border text-center transition ${
                    theme === key
                      ? "border-[#9146FF] bg-[#9146FF]/10"
                      : "border-[#2f2f35] bg-[#18181b] hover:border-[#adadb8]"
                  }`}
                >
                  <div className="text-2xl">{emojis[0]}</div>
                  <div className="text-[10px] text-[#adadb8] capitalize mt-1">{key}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty Selection */}
          <div className="space-y-3">
            {Object.entries(GRID_SIZES).map(([key, config]) => (
              <button
                key={key}
                onClick={() => startGame(key)}
                className="w-full flex items-center justify-between p-4 bg-[#18181b] border border-[#2f2f35] hover:border-[#9146FF] rounded-xl transition"
              >
                <div className="text-left">
                  <div className="font-bold capitalize">{key}</div>
                  <div className="text-xs text-[#adadb8]">
                    {config.pairs} pairs • {config.cols}×{config.rows}
                  </div>
                </div>
                <div className="flex gap-1">
                  {key === "easy" && <span className="text-yellow-400">⭐</span>}
                  {key === "medium" && <><span className="text-yellow-400">⭐</span><span className="text-yellow-400">⭐</span></>}
                  {key === "hard" && <><span className="text-yellow-400">⭐</span><span className="text-yellow-400">⭐</span><span className="text-yellow-400">⭐</span></>}
                  {key === "expert" && <><span className="text-yellow-400">⭐</span><span className="text-yellow-400">⭐</span><span className="text-yellow-400">⭐</span><span className="text-yellow-400">⭐</span></>}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const config = GRID_SIZES[difficulty];
  const reward = getReward();

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white p-6">
      <div className="max-w-lg mx-auto">
        {/* Header Stats */}
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => { setDifficulty(null); clearInterval(timerRef.current); }} className="text-[#adadb8] hover:text-white">
            <ArrowLeft />
          </button>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4 text-[#adadb8]" />
              <span>{formatTime(timer)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Zap className="w-4 h-4 text-yellow-400" />
              <span>{moves} moves</span>
            </div>
            {combo > 1 && (
              <div className="flex items-center gap-1 text-orange-400">
                🔥 {combo}×
              </div>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="h-2 bg-[#18181b] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#9146FF] to-pink-500 rounded-full transition-all duration-300"
              style={{ width: `${(matched.size / cards.length) * 100}%` }}
            />
          </div>
          <div className="text-xs text-[#adadb8] mt-1 text-center">
            {matched.size / 2} / {config.pairs} pairs found
          </div>
        </div>

        {/* Card Grid */}
        <div
          className="grid gap-2 mb-6"
          style={{ gridTemplateColumns: `repeat(${config.cols}, 1fr)` }}
        >
          {cards.map((card, index) => {
            const isFlipped = flipped.includes(index) || matched.has(index) || showPreview;
            
            return (
              <button
                key={card.id}
                onClick={() => handleCardClick(index)}
                className={`aspect-square rounded-xl text-3xl sm:text-4xl flex items-center justify-center transition-all duration-300 ${
                  isFlipped
                    ? matched.has(index)
                      ? "bg-green-500/20 border-2 border-green-500/50 scale-95"
                      : "bg-[#18181b] border-2 border-[#9146FF] scale-105"
                    : "bg-gradient-to-br from-[#9146FF] to-[#6B21A8] border-2 border-[#9146FF]/50 hover:border-[#9146FF] hover:scale-105 cursor-pointer"
                }`}
              >
                {isFlipped ? card.emoji : "?"}
              </button>
            );
          })}
        </div>

        {/* Game Complete Modal */}
        {gameComplete && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-[#18181b] rounded-2xl p-6 max-w-sm w-full border border-[#2f2f35] text-center">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-black mb-2">Complete!</h2>
              
              <div className="flex justify-center gap-1 mb-4">
                {[...Array(3)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-8 h-8 ${i < reward.stars ? "text-yellow-400 fill-yellow-400" : "text-[#2f2f35]"}`}
                  />
                ))}
              </div>

              <div className="space-y-2 mb-6 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#adadb8]">Time</span>
                  <span>{formatTime(timer)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#adadb8]">Moves</span>
                  <span>{moves}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#adadb8]">Score</span>
                  <span className="text-yellow-400 font-bold">{reward.coins} coins</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => { setDifficulty(null); }}
                  className="flex-1 py-3 rounded-xl border border-[#2f2f35] font-bold"
                >
                  Menu
                </button>
                <button
                  onClick={() => startGame(difficulty)}
                  className="flex-1 py-3 rounded-xl bg-[#9146FF] hover:bg-[#7c3aed] font-bold transition"
                >
                  Play Again
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
