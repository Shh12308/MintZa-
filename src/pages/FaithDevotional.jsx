// src/pages/FaithDevotional.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Sun, ChevronLeft, ChevronRight, Share2, Heart, Bookmark } from "lucide-react";
import { getRandomVerse } from "../utils/bibleApi";

const DEVOTIONALS = [
  {
    title: "The Power of Gratitude",
    content: "Gratitude transforms our perspective. When we focus on what we have rather than what we lack, we open our hearts to God's abundance. Take a moment today to thank God for three specific blessings in your life.",
    reflection: "What are you grateful for right now? How does gratitude change your attitude?",
    prayer: "Lord, thank You for Your countless blessings. Help me to see Your goodness in every situation and to have a heart of gratitude. Amen.",
  },
  {
    title: "Trust in the Storm",
    content: "Life's storms are inevitable, but so is God's presence. Just as Jesus calmed the sea with a word, He can bring peace to your chaotic circumstances. The key is keeping your eyes on Him, not the waves.",
    reflection: "What storm are you facing? Where is your focus — on the problem or on God?",
    prayer: "Father, when the storms of life rage around me, help me to trust in Your power and presence. You are the calm in my storm. Amen.",
  },
  {
    title: "Walking by Faith",
    content: "Faith isn't the absence of doubt — it's choosing to trust God despite uncertainty. Abraham didn't know where he was going, but he trusted the One who was leading. Sometimes the most faithful step is the next one.",
    reflection: "What step of faith is God asking you to take today?",
    prayer: "God, strengthen my faith. Help me to take the next step even when I can't see the whole path. I trust You. Amen.",
  },
  {
    title: "The Gift of Rest",
    content: "In a world that glorifies hustle, God invites us to rest. Sabbath isn't just a day — it's a posture of trust. It says, 'God, I believe You're in control even when I stop working.' Rest is holy.",
    reflection: "Where do you need to practice rest in your life? What are you trying to control that you need to release to God?",
    prayer: "Lord, teach me to rest in You. Help me to release my need to control everything and to trust that You are working even when I'm still. Amen.",
  },
  {
    title: "Love in Action",
    content: "Love isn't just a feeling — it's a choice and an action. Jesus showed us that the greatest love is laying down our lives for others. Look for opportunities today to put love into action, no matter how small.",
    reflection: "Who needs to experience God's love through you today? What small act of kindness can you do?",
    prayer: "Father, fill me with Your love so that it overflows to everyone I encounter. Show me who needs Your love today and give me the courage to act. Amen.",
  },
  {
    title: "Finding Purpose",
    content: "Your purpose isn't something you create — it's something you discover in God. He knit you together with intention. The more you seek Him, the more your unique purpose becomes clear. You were made for such a time as this.",
    reflection: "What passions has God placed in your heart? How might they connect to His purpose for your life?",
    prayer: "God, reveal Your purpose for my life. Help me to use the gifts You've given me for Your glory. I want my life to count for eternity. Amen.",
  },
  {
    title: "Overcoming Fear",
    content: "Fear is a liar that tells us God isn't big enough. But the most repeated command in Scripture is 'Do not fear.' Not because there's nothing to be afraid of, but because God is bigger than everything we fear.",
    reflection: "What fear is holding you back? What truth about God can counter that fear?",
    prayer: "Lord, You have not given me a spirit of fear, but of power, love, and a sound mind. Replace my fear with faith and my anxiety with Your peace. Amen.",
  },
];

export default function FaithDevotional() {
  const navigate = useNavigate();
  const [verse, setVerse] = useState(null);
  const [loading, setLoading] = useState(true);

  // Get devotional for today (cycles weekly)
  const dayOfWeek = new Date().getDay();
  const devotional = DEVOTIONALS[dayOfWeek];

  useEffect(() => {
    getRandomVerse().then((v) => {
      setVerse(v);
      setLoading(false);
    }).catch(() => {
      setVerse(null);
      setLoading(false);
    });
  }, []);

  const share = () => {
    const text = `${devotional.title}\n\n"${verse?.text || ''}" — ${verse?.reference || ''}\n\n${devotional.content}`;
    if (navigator.share) {
      navigator.share({ title: devotional.title, text });
    } else {
      navigator.clipboard.writeText(text);
      alert("Devotional copied!");
    }
  };

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate("/faith")} className="flex items-center gap-2 text-[#adadb8] hover:text-white">
            <ArrowLeft /> Back
          </button>
          <button onClick={share} className="text-[#adadb8] hover:text-white">
            <Share2 className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 mb-6">
          <Sun className="w-6 h-6 text-amber-400" />
          <span className="text-amber-400 font-bold">Daily Devotional</span>
          <span className="text-[#56565f] text-sm">• {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</span>
        </div>

        {/* Title */}
        <h1 className="text-3xl font-black mb-8">{devotional.title}</h1>

        {/* Scripture */}
        <div className="bg-gradient-to-br from-amber-500/10 to-orange-500/5 border border-amber-500/20 rounded-2xl p-6 mb-8">
          {loading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-5 bg-[#2f2f35] rounded" />
              <div className="h-5 bg-[#2f2f35] rounded w-3/4" />
              <div className="h-4 bg-[#2f2f35] rounded w-1/3 mt-3" />
            </div>
          ) : verse ? (
            <>
              <p className="text-xl leading-relaxed font-serif mb-3">{verse.text}</p>
              <p className="text-amber-400 font-bold text-sm">— {verse.reference}</p>
            </>
          ) : null}
        </div>

        {/* Content */}
        <div className="space-y-8">
          <div>
            <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-3">Today's Word</h3>
            <p className="text-lg leading-relaxed text-[#d4d4d8]">{devotional.content}</p>
          </div>

          <div className="bg-[#18181b] border border-[#2f2f35] rounded-xl p-5">
            <h3 className="text-sm font-bold text-purple-400 uppercase tracking-wider mb-3">Reflect</h3>
            <p className="text-[#adadb8] leading-relaxed">{devotional.reflection}</p>
          </div>

          <div className="bg-[#18181b] border border-pink-500/20 rounded-xl p-5">
            <h3 className="text-sm font-bold text-pink-400 uppercase tracking-wider mb-3">Prayer</h3>
            <p className="text-[#d4d4d8] leading-relaxed italic font-serif">{devotional.prayer}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
