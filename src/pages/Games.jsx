import React from "react";
import { useNavigate } from "react-router-dom";
import { 
  Coins, MousePointer, ArrowDown, Brain, Star, Trophy
} from "lucide-react";
import { useGameBalance } from "../../context/GameContext";

const GAMES = [
  {
    id: "clicker",
    name: "Coin Clicker",
    desc: "Click, upgrade, prestige! The ultimate idle game.",
    icon: MousePointer,
    color: "from-yellow-500 to-orange-500",
    bg: "bg-yellow-500/10",
    border: "border-yellow-500/30",
    badge: "🔥 ENDLESS",
    badgeColor: "bg-orange-500",
  },
  {
    id: "catcher",
    name: "Coin Catcher",
    desc: "Catch falling coins, avoid bombs!",
    icon: ArrowDown,
    color: "from-green-500 to-emerald-500",
    bg: "bg-green-500/10",
    border: "border-green-500/30",
    badge: "🎮 ARCADE",
    badgeColor: "bg-green-500",
  },
  {
    id: "memory",
    name: "Memory Match",
    desc: "Find all pairs! Train your brain.",
    icon: Brain,
    color: "from-purple-500 to-pink-500",
    bg: "bg-purple-500/10",
    border: "border-purple-500/30",
    badge: "🧠 PUZZLE",
    badgeColor: "bg-purple-500",
  },
  {
    id: "wordscramble",
    name: "Word Scramble",
    desc: "Unscramble words to earn coins!",
    icon: Star,
    color: "from-blue-500 to-cyan-500",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
    badge: "📝 WORD",
    badgeColor: "bg-blue-500",
  },
];

export default function GamesHub() {
  const navigate = useNavigate();
  const { balance } = useGameBalance();

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white p-6">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black flex items-center gap-3">
              <Trophy className="text-yellow-400" /> Games
            </h1>
            <p className="text-[#adadb8] mt-1">Play games, earn coins, have fun!</p>
          </div>
          <div className="bg-[#18181b] border border-[#2f2f35] rounded-xl px-5 py-3">
            <div className="text-xs text-[#adadb8]">Balance</div>
            <div className="flex items-center gap-2 text-xl font-bold text-yellow-400">
              <Coins className="w-5 h-5" />
              {(balance ?? 0).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Games Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          {GAMES.map((game) => (
            <button
              key={game.id}
              onClick={() => navigate(`/games/${game.id}`)}
              className={`${game.bg} border ${game.border} rounded-2xl p-6 text-left hover:scale-[1.02] transition-all group relative overflow-hidden`}
            >
              {/* Badge */}
              <div className={`absolute top-3 right-3 ${game.badgeColor} text-white text-[10px] font-bold px-2 py-0.5 rounded-full`}>
                {game.badge}
              </div>
              
              <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${game.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <game.icon className="w-7 h-7 text-white" />
              </div>
              
              <h3 className="text-xl font-bold mb-2">{game.name}</h3>
              <p className="text-sm text-[#adadb8]">{game.desc}</p>
            </button>
          ))}
        </div>

        {/* Info */}
        <div className="mt-8 text-center text-xs text-[#56565f]">
          <p>All games are free to play. Coins earned are added to your balance.</p>
        </div>
      </div>
    </div>
  );
}
