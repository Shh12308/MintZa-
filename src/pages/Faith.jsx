// src/pages/Faith.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  BookOpen, Heart, Search, Bookmark, Clock, 
  Sun, Star, Music, Users, ChevronRight
} from "lucide-react";
import { getVerseOfDay } from "../utils/bibleApi";

const FEATURES = [
  {
    id: "read",
    name: "Read the Bible",
    desc: "Old & New Testament",
    icon: BookOpen,
    color: "from-amber-500 to-orange-500",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    path: "/faith/read",
  },
  {
    id: "search",
    name: "Search Scripture",
    desc: "Find any verse instantly",
    icon: Search,
    color: "from-blue-500 to-cyan-500",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
    path: "/faith/search",
  },
  {
    id: "prayer",
    name: "Prayer Journal",
    desc: "Write & track your prayers",
    icon: Heart,
    color: "from-pink-500 to-rose-500",
    bg: "bg-pink-500/10",
    border: "border-pink-500/30",
    path: "/faith/prayers",
  },
  {
    id: "bookmarks",
    name: "Bookmarks",
    desc: "Your saved verses",
    icon: Bookmark,
    color: "from-purple-500 to-violet-500",
    bg: "bg-purple-500/10",
    border: "border-purple-500/30",
    path: "/faith/bookmarks",
  },
  {
    id: "devotionals",
    name: "Daily Devotional",
    desc: "Start your day with God",
    icon: Sun,
    color: "from-yellow-400 to-amber-500",
    bg: "bg-yellow-400/10",
    border: "border-yellow-400/30",
    path: "/faith/devotional",
  },
  {
    id: "worship",
    name: "Worship",
    desc: "Praise & worship music",
    icon: Music,
    color: "from-green-500 to-emerald-500",
    bg: "bg-green-500/10",
    border: "border-green-500/30",
    path: "/music",
  },
];

export default function Faith() {
  const navigate = useNavigate();
  const [votd, setVotd] = useState(null);
  const [loading, setLoading] = useState(true);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    // Get verse of the day
    getVerseOfDay().then((verse) => {
      setVotd(verse);
      setLoading(false);
    }).catch(() => {
      setVotd(null);
      setLoading(false);
    });

    // Get reading streak
    const saved = localStorage.getItem("faith_streak");
    if (saved) {
      const data = JSON.parse(saved);
      const lastRead = new Date(data.lastRead);
      const today = new Date();
      const diffDays = Math.floor((today - lastRead) / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) {
        setStreak(data.count);
      } else if (diffDays === 1) {
        setStreak(data.count);
      } else {
        setStreak(0);
        localStorage.setItem("faith_streak", JSON.stringify({ count: 0, lastRead: today.toISOString() }));
      }
    }
  }, []);

  const recordRead = () => {
    const today = new Date().toISOString().split("T")[0];
    const saved = localStorage.getItem("faith_streak");
    let newStreak = 1;
    
    if (saved) {
      const data = JSON.parse(saved);
      const lastRead = new Date(data.lastRead);
      const diffDays = Math.floor((new Date() - lastRead) / (1000 * 60 * 60 * 24));
      
      if (diffDays <= 1) {
        newStreak = data.count + (diffDays === 1 ? 1 : 0);
      }
    }
    
    setStreak(newStreak);
    localStorage.setItem("faith_streak", JSON.stringify({ count: newStreak, lastRead: new Date().toISOString() }));
  };

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white p-6">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black flex items-center gap-3">
              <span className="text-3xl">✝️</span> Faith
            </h1>
            <p className="text-[#adadb8] mt-1">Read, pray, grow</p>
          </div>
          {streak > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2">
              <div className="flex items-center gap-2 text-amber-400 font-bold">
                🔥 {streak} day streak
              </div>
            </div>
          )}
        </div>

        {/* Verse of the Day */}
        <div className="bg-gradient-to-br from-[#1a1520] to-[#18181b] border border-amber-500/20 rounded-2xl p-6 mb-8 relative overflow-hidden">
          <div className="absolute top-3 right-4 text-amber-500/20 text-6xl font-serif">"</div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <Sun className="w-5 h-5 text-amber-400" />
              <span className="text-amber-400 font-bold text-sm">Verse of the Day</span>
            </div>

            {loading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-6 bg-[#2f2f35] rounded w-full" />
                <div className="h-6 bg-[#2f2f35] rounded w-3/4" />
                <div className="h-4 bg-[#2f2f35] rounded w-1/3 mt-4" />
              </div>
            ) : votd ? (
              <>
                <p className="text-xl leading-relaxed font-serif mb-4">
                  {votd.text}
                </p>
                <p className="text-amber-400 font-bold">
                  — {votd.reference}
                </p>
              </>
            ) : (
              <p className="text-[#adadb8]">Could not load verse. Try again later.</p>
            )}
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((feature) => (
            <button
              key={feature.id}
              onClick={() => {
                if (feature.id === "read") recordRead();
                navigate(feature.path);
              }}
              className={`${feature.bg} border ${feature.border} rounded-2xl p-5 text-left hover:scale-[1.02] transition-all group`}
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              
              <h3 className="text-lg font-bold mb-1">{feature.name}</h3>
              <p className="text-sm text-[#adadb8]">{feature.desc}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
