// src/pages/games/WordScramble.jsx
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Coins, ArrowLeft, Lightbulb, SkipForward, Flame, Clock } from "lucide-react";

const WORDS = [
  { word: "PLANET", hint: "Earth is one" },
  { word: "GALAXY", hint: "Milky ___" },
  { word: "ROCKET", hint: "Goes to space" },
  { word: "PUZZLE", hint: "Brain teaser" },
  { word: "DRAGON", hint: "Mythical fire breather" },
  { word: "CASTLE", hint: "King lives here" },
  { word: "JUNGLE", hint: "Dense forest" },
  { word: "PIRATE", hint: "Sails the seas" },
  { word: "WIZARD", hint: "Magic user" },
  { word: "FOREST", hint: "Full of trees" },
  { word: "BRIDGE", hint: "Crosses water" },
  { word: "KNIGHT", hint: "Medieval warrior" },
  { word: "ISLAND", hint: "Surrounded by water" },
  { word: "MYSTIC", hint: "Magical, mysterious" },
  { word: "TROPHY", hint: "Winner gets this" },
  { word: "FROZEN", hint: "Very cold, or a Disney movie" },
  { word: "SHADOW", hint: "Dark outline" },
  { word: "COSMIC", hint: "Related to space" },
  { word: "VOYAGE", hint: "A long journey" },
  { word: "LEGEND", hint: "Famous story" },
  { word: "CRYSTAL", hint: "Clear gemstone" },
  { word: "THUNDER", hint: "Sound after lightning" },
  { word: "PHOENIX", hint: "Reborn from ashes" },
  { word: "COMPASS", hint: "Points north" },
  { word: "ANCHOR", hint: "Keeps a ship still" },
  { word: "BLOSSOM", hint: "Flower opens up" },
  { word: "WARRIOR", hint: "Fights in battles" },
  { word: "MONSTER", hint: "Scary creature" },
  { word: "TEMPLE", hint: "Place of worship" },
  { word: "VOYAGE", hint: "Sea journey" },
  { word: "ZOMBIE", hint: "Undead creature" },
  { word: "SPHINX", hint: "Egyptian statue" },
  { word: "TREASURE", hint: "Hidden riches" },
  { word: "KINGDOM", hint: "Royal land" },
  { word: "DUNGEON", hint: "Dark prison" },
  { word: "HARVEST", hint: "Gather crops" },
  { word: "PHANTOM", hint: "Ghost" },
  { word: "CRYSTAL", hint: "Sparkling stone" },
  { word: "GLACIER", hint: "Ice river" },
  { word: "VOLCANO", hint: "Erupts lava" },
  { word: "ECLIPSE", hint: "Moon blocks sun" },
  { word: "TORNADO", hint: "Spinning wind" },
  { word: "HORIZON", hint: "Where sky meets earth" },
  { word: "COMPASS", hint: "Navigation tool" },
  { word: "LANTERN", hint: "Portable light" },
  { word: "SAFARI", hint: "African wildlife trip" },
  { word: "GLACIER", hint: "Slow-moving ice" },
  { word: "QUANTUM", hint: "Physics concept" },
  { word: "NEBULA", hint: "Space cloud" },
  { word: "METEOR", hint: "Shooting star" },
];

const scrambleWord = (word) => {
  const arr = word.split("");
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Make sure it's different from original
  if (arr.join("") === word && word.length > 2) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr.join("");
};

export default function WordScramble({ balance, onUpdateBalance }) {
  const navigate = useNavigate();
  const [currentWord, setCurrentWord] = useState(null);
  const [guess, setGuess] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(parseInt(localStorage.getItem("wordScramble_bestStreak") || "0"));
  const [hintsUsed, setHintsUsed] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [message, setMessage] = useState(null);
  const [wordsCompleted, setWordsCompleted] = useState(0);
  const [usedWords, setUsedWords] = useState(new Set());
  const inputRef = useRef(null);

  const getNextWord = () => {
    let available = WORDS.filter((w) => !usedWords.has(w.word));
    if (available.length === 0) {
      setUsedWords(new Set());
      available = WORDS;
    }
    const word = available[Math.floor(Math.random() * available.length)];
    setUsedWords((prev) => new Set([...prev, word.word]));
    setCurrentWord({ ...word, scrambled: scrambleWord(word.word) });
    setGuess("");
    setShowHint(false);
    setMessage(null);
    inputRef.current?.focus();
  };

  useEffect(() => {
    getNextWord();
  }, []);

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
      setBestStreak((b) => Math.max(b, streak + 1));
      setWordsCompleted((w) => w + 1);
      setHintsUsed(0);
      
      setMessage({ type: "success", text: `Correct! +${points} coins`, points });
      localStorage.setItem("wordScramble_bestStreak", Math.max(bestStreak, streak + 1).toString());

      setTimeout(() => getNextWord(), 1200);
    } else {
      setStreak(0);
      setMessage({ type: "wrong", text: "Not quite! Try again." });
    }
  };

  const handleHint = () => {
    setShowHint(true);
    setHintsUsed((h) => h + 1);
  };

  const handleSkip = () => {
    setStreak(0);
    setSkipped((s) => s + 1);
    setHintsUsed(0);
    getNextWord();
  };

  // Save coins periodically
  useEffect(() => {
    if (score > 0 && wordsCompleted % 5 === 0) {
      onUpdateBalance?.(balance + score);
    }
  }, [wordsCompleted]);

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white p-6">
      <div className="max-w-md mx-auto">
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => navigate("/games")} className="flex items-center gap-2 text-[#adadb8] hover:text-white">
            <ArrowLeft /> Back
          </button>
          <div className="flex items-center gap-4">
            {streak > 2 && (
              <div className="flex items-center gap-1 text-orange-400 text-sm font-bold">
                <Flame /> {streak}
              </div>
            )}
            <div className="flex items-center gap-2 text-yellow-400 font-bold">
              <Coins className="w-5 h-5" />
              {score}
            </div>
          </div>
        </div>

        <h1 className="text-2xl font-black text-center mb-8">Word Scramble</h1>

        {currentWord && (
          <div className="bg-[#18181b] rounded-2xl p-6 border border-[#2f2f35] mb-6">
            {/* Scrambled Word */}
            <div className="flex justify-center gap-2 mb-6">
              {currentWord.scrambled.split("").map((letter, i) => (
                <div
                  key={i}
                  className="w-12 h-14 bg-[#9146FF] rounded-xl flex items-center justify-center text-2xl font-black animate-bounce"
                  style={{ animationDelay: `${i * 0.1}s`, animationDuration: "2s" }}
                >
                  {letter}
                </div>
              ))}
            </div>

            {/* Hint */}
            {showHint && (
              <div className="text-center mb-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
                <p className="text-sm text-yellow-400 flex items-center justify-center gap-1">
                  <Lightbulb className="w-4 h-4" />
                  {currentWord.hint}
                </p>
              </div>
            )}

            {/* Message */}
            {message && (
              <div className={`text-center mb-4 p-3 rounded-xl ${
                message.type === "success"
                  ? "bg-green-500/10 border border-green-500/30 text-green-400"
                  : "bg-red-500/10 border border-red-500/30 text-red-400"
              }`}>
                {message.text}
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
                className="flex-1 bg-[#0e0e10] border border-[#2f2f35] rounded-xl px-4 py-3 text-lg font-bold text-center uppercase tracking-widest focus:outline-none focus:border-[#9146FF]"
                maxLength={currentWord.word.length}
                autoComplete="off"
              />
              <button
                type="submit"
                className="bg-[#9146FF] hover:bg-[#7c3aed] px-6 rounded-xl font-bold transition"
              >
                ✓
              </button>
            </form>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <button
                onClick={handleHint}
                disabled={showHint}
                className="flex-1 flex items-center justify-center gap-2 py-2 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 rounded-xl text-sm font-bold disabled:opacity-50 transition"
              >
                <Lightbulb className="w-4 h-4" /> Hint
              </button>
              <button
                onClick={handleSkip}
                className="flex-1 flex items-center justify-center gap-2 py-2 bg-[#2f2f35] hover:bg-[#3f3f45] text-[#adadb8] rounded-xl text-sm font-bold transition"
              >
                <SkipForward className="w-4 h-4" /> Skip
              </button>
            </div>
          </div>
        )}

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

        {/* Scoring Info */}
        <div className="bg-[#18181b] rounded-xl p-4 text-sm text-[#adadb8]">
          <h3 className="font-bold text-white mb-2">How to Score</h3>
          <ul className="space-y-1">
            <li>• Correct word: 10 points</li>
            <li>• Each hint used: -3 points</li>
            <li>• Streak bonus: +2 per streak</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
