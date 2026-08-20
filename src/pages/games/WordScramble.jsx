import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Coins, ArrowLeft, Lightbulb, SkipForward, Flame } from "lucide-react";
import { useGameBalance } from "../../context/GameContext";
import WORD_BANK from "./wordBank";

const scrambleWord = (word) => {
  const arr = word.split("");
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  let attempts = 0;
  while (arr.join("") === word && word.length > 2 && attempts < 20) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    attempts++;
  }
  if (arr.join("") === word && word.length > 2) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr.join("");
};

export default function WordScramble() {
  const navigate = useNavigate();
  const { balance, addBalance } = useGameBalance();
  const [currentWord, setCurrentWord] = useState(null);
  const [guess, setGuess] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(
    parseInt(localStorage.getItem("wordScramble_bestStreak") || "0")
  );
  const [hintsUsed, setHintsUsed] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [message, setMessage] = useState(null);
  const [wordsCompleted, setWordsCompleted] = useState(0);
  const [usedIndices, setUsedIndices] = useState(new Set());
  const [earnedSession, setEarnedSession] = useState(0);
  const [shakeInput, setShakeInput] = useState(false);
  const [celebrateLetters, setCelebrateLetters] = useState([]);
  const inputRef = useRef(null);

  const totalWords = WORD_BANK.length;

  const getNextWord = useCallback(() => {
    if (usedIndices.size >= totalWords) {
      setUsedIndices(new Set());
    }
    let idx;
    do {
      idx = Math.floor(Math.random() * totalWords);
    } while (usedIndices.has(idx));
    setUsedIndices((prev) => new Set([...prev, idx]));

    const entry = WORD_BANK[idx];
    const scrambled = scrambleWord(entry.word);

    setCurrentWord({
      word: String(entry.word),
      hint: String(entry.hint),
      scrambled: String(scrambled),
    });
    setGuess("");
    setShowHint(false);
    setMessage(null);
    setCelebrateLetters([]);
    setTimeout(() => inputRef.current?.focus(), 100);
  }, [usedIndices, totalWords]);

  useEffect(() => {
    if (totalWords > 0) getNextWord();
  }, []);

  useEffect(() => {
    if (message?.type === "wrong") {
      const t = setTimeout(() => setMessage(null), 1500);
      return () => clearTimeout(t);
    }
  }, [message]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentWord || !guess.trim()) return;

    const isCorrect = guess.trim().toUpperCase() === currentWord.word;

    if (isCorrect) {
      const timeBonus = Math.max(0, 10 - hintsUsed * 3);
      const streakBonus = streak * 2;
      const points = 10 + timeBonus + streakBonus;

      setScore((s) => s + points);
      setStreak((s) => s + 1);
      const newBest = Math.max(bestStreak, streak + 1);
      setBestStreak(newBest);
      setWordsCompleted((w) => w + 1);
      setHintsUsed(0);
      setEarnedSession((prev) => prev + points);
      setCelebrateLetters(
        currentWord.word.split("").map((_, i) => i)
      );

      setMessage({ type: "success", text: `Correct! +${points} coins` });
      localStorage.setItem("wordScramble_bestStreak", String(newBest));

      if ((wordsCompleted + 1) % 5 === 0) {
        addBalance(earnedSession + points);
        setEarnedSession(0);
      }

      setTimeout(() => getNextWord(), 1200);
    } else {
      setStreak(0);
      setShakeInput(true);
      setTimeout(() => setShakeInput(false), 500);
      setMessage({ type: "wrong", text: "Not quite! Try again." });
    }
  };

  const handleHint = () => {
    if (showHint) return;
    setShowHint(true);
    setHintsUsed((h) => h + 1);
  };

  const handleSkip = () => {
    setStreak(0);
    setSkipped((s) => s + 1);
    setHintsUsed(0);
    getNextWord();
  };

  useEffect(() => {
    return () => {
      if (earnedSession > 0) addBalance(earnedSession);
    };
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") handleSkip();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  if (!currentWord) return null;

  const letters = currentWord.scrambled.split("");

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white p-6">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => navigate("/games")}
            className="flex items-center gap-2 text-[#adadb8] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" /> Back
          </button>
          <div className="flex items-center gap-4">
            {streak > 2 && (
              <div className="flex items-center gap-1 text-orange-400 text-sm font-bold animate-pulse">
                <Flame className="w-4 h-4" /> {streak}
              </div>
            )}
            <div className="flex items-center gap-2 text-yellow-400 font-bold">
              <Coins className="w-5 h-5" />
              {score}
            </div>
          </div>
        </div>

        <h1 className="text-2xl font-black text-center mb-2">Word Scramble</h1>
        <p className="text-center text-xs text-[#adadb8] mb-8">
          {totalWords} words in the bank
        </p>

        {/* Word Card */}
        <div className="bg-[#18181b] rounded-2xl p-6 border border-[#2f2f35] mb-6">
          {/* Scrambled Letters */}
          <div className="flex justify-center gap-2 mb-6">
            {letters.map((letter, i) => {
              const isCelebrating = celebrateLetters.includes(i);
              return (
                <div
                  key={i}
                  className={`w-12 h-14 rounded-xl flex items-center justify-center text-2xl font-black transition-all duration-300 ${
                    isCelebrating
                      ? "bg-green-500 scale-110"
                      : "bg-[#9146FF]"
                  }`}
                  style={{
                    animation: !isCelebrating
                      ? `bounce 2s ease-in-out ${i * 0.1}s infinite`
                      : "none",
                  }}
                >
                  {String(letter)}
                </div>
              );
            })}
          </div>

          {/* Hint */}
          {showHint && (
            <div className="text-center mb-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
              <p className="text-sm text-yellow-400 flex items-center justify-center gap-1.5">
                <Lightbulb className="w-4 h-4 flex-shrink-0" />
                {String(currentWord.hint)}
              </p>
            </div>
          )}

          {/* Message */}
          {message && (
            <div
              className={`text-center mb-4 p-3 rounded-xl font-bold text-sm transition-all ${
                message.type === "success"
                  ? "bg-green-500/10 border border-green-500/30 text-green-400"
                  : "bg-red-500/10 border border-red-500/30 text-red-400"
              }`}
            >
              {String(message.text)}
            </div>
          )}

          {/* Input */}
          <form onSubmit={handleSubmit} className="flex gap-2 mb-4">
            <input
              ref={inputRef}
              type="text"
              value={guess}
              onChange={(e) => setGuess(e.target.value.toUpperCase())}
              placeholder="Type your answer..."
              className={`flex-1 bg-[#0e0e10] border rounded-xl px-4 py-3 text-lg font-bold text-center uppercase tracking-widest focus:outline-none focus:border-[#9146FF] transition-all ${
                shakeInput
                  ? "border-red-500 animate-[shake_0.5s_ease-in-out]"
                  : "border-[#2f2f35]"
              }`}
              maxLength={currentWord.word.length}
              autoComplete="off"
              autoCapitalize="characters"
            />
            <button
              type="submit"
              className="bg-[#9146FF] hover:bg-[#7c3aed] active:scale-95 px-6 rounded-xl font-bold transition-all"
            >
              ✓
            </button>
          </form>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleHint}
              disabled={showHint}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 rounded-xl text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              <Lightbulb className="w-4 h-4" />
              {showHint ? "Hint used" : "Hint"}
            </button>
            <button
              onClick={handleSkip}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#2f2f35] hover:bg-[#3f3f45] active:scale-95 text-[#adadb8] rounded-xl text-sm font-bold transition-all"
            >
              <SkipForward className="w-4 h-4" /> Skip
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-[#18181b] rounded-xl p-3 text-center">
            <div className="text-xs text-[#adadb8]">Words</div>
            <div className="text-xl font-bold">{wordsCompleted}</div>
          </div>
          <div className="bg-[#18181b] rounded-xl p-3 text-center">
            <div className="text-xs text-[#adadb8]">Best Streak</div>
            <div className="text-xl font-bold text-orange-400">{bestStreak}</div>
          </div>
          <div className="bg-[#18181b] rounded-xl p-3 text-center">
            <div className="text-xs text-[#adadb8]">Skipped</div>
            <div className="text-xl font-bold text-[#adadb8]">{skipped}</div>
          </div>
        </div>

        {/* How to Score */}
        <div className="bg-[#18181b] rounded-xl p-4 text-sm text-[#adadb8]">
          <h3 className="font-bold text-white mb-2">How to Score</h3>
          <ul className="space-y-1">
            <li>• Correct word: 10 points</li>
            <li>• Each hint used: -3 points</li>
            <li>• Streak bonus: +2 per streak</li>
          </ul>
        </div>
      </div>

      {/* Shake animation keyframes */}
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
      `}</style>
    </div>
  );
}
