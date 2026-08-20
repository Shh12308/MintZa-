// src/pages/FaithPrayers.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  ArrowLeft, Plus, Heart, CheckCircle, Clock, 
  Trash2, Edit3, X, Save, Loader2
} from "lucide-react";
import { BACKEND } from "../utils/api";

const getToken = () => localStorage.getItem("token") || localStorage.getItem("mintza_token");

const PRAYER_CATEGORIES = [
  { id: "gratitude", emoji: "🙏", label: "Gratitude" },
  { id: "guidance", emoji: "🧭", label: "Guidance" },
  { id: "healing", emoji: "💚", label: "Healing" },
  { id: "protection", emoji: "🛡️", label: "Protection" },
  { id: "family", emoji: "👨‍👩‍👧‍👦", label: "Family" },
  { id: "forgiveness", emoji: "🕊️", label: "Forgiveness" },
  { id: "strength", emoji: "💪", label: "Strength" },
  { id: "wisdom", emoji: "📖", label: "Wisdom" },
  { id: "other", emoji: "✨", label: "Other" },
];

export default function FaithPrayers() {
  const navigate = useNavigate();
  const [prayers, setPrayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ title: "", content: "", category: "gratitude", is_private: true });
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("all");

  const fetchPrayers = async () => {
    setLoading(true);
    try {
      const token = getToken();
      if (!token) {
        // Load from localStorage as fallback
        const saved = localStorage.getItem("prayers_local");
        setPrayers(saved ? JSON.parse(saved) : []);
        setLoading(false);
        return;
      }

      const res = await fetch(`${BACKEND}/api/faith/prayers`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      });

      if (res.ok) {
        const data = await res.json();
        setPrayers(Array.isArray(data) ? data : data.data || []);
      } else {
        const saved = localStorage.getItem("prayers_local");
        setPrayers(saved ? JSON.parse(saved) : []);
      }
    } catch {
      const saved = localStorage.getItem("prayers_local");
      setPrayers(saved ? JSON.parse(saved) : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrayers();
  }, []);

  const savePrayer = async () => {
    if (!form.title.trim() || !form.content.trim()) return;

    setSaving(true);
    const token = getToken();

    try {
      if (token) {
        const url = editingId
          ? `${BACKEND}/api/faith/prayers/${editingId}`
          : `${BACKEND}/api/faith/prayers`;
        
        const res = await fetch(url, {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          credentials: 'include',
          body: JSON.stringify(form),
        });

        if (res.ok) {
          const data = await res.json();
          if (editingId) {
            setPrayers((prev) => prev.map((p) => (p.id === editingId ? { ...p, ...form } : p)));
          } else {
            setPrayers((prev) => [data.data || data, ...prev]);
          }
        } else {
          // Fallback to local
          saveLocal();
        }
      } else {
        saveLocal();
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ title: "", content: "", category: "gratitude", is_private: true });
    } catch {
      saveLocal();
    } finally {
      setSaving(false);
    }
  };

  const saveLocal = () => {
    const newPrayer = {
      id: Date.now().toString(),
      ...form,
      answered: false,
      created_at: new Date().toISOString(),
    };

    if (editingId) {
      setPrayers((prev) => {
        const updated = prev.map((p) => (p.id === editingId ? { ...p, ...form } : p));
        localStorage.setItem("prayers_local", JSON.stringify(updated));
        return updated;
      });
    } else {
      setPrayers((prev) => {
        const updated = [newPrayer, ...prev];
        localStorage.setItem("prayers_local", JSON.stringify(updated));
        return updated;
      });
    }
  };

  const toggleAnswered = async (prayer) => {
    const updated = !prayer.answered;
    
    setPrayers((prev) => {
      const newPrayers = prev.map((p) => (p.id === prayer.id ? { ...p, answered: updated } : p));
      localStorage.setItem("prayers_local", JSON.stringify(newPrayers));
      return newPrayers;
    });

    const token = getToken();
    if (token) {
      try {
        await fetch(`${BACKEND}/api/faith/prayers/${prayer.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          credentials: 'include',
          body: JSON.stringify({ answered: updated }),
        });
      } catch {}
    }
  };

  const deletePrayer = async (id) => {
    setPrayers((prev) => {
      const newPrayers = prev.filter((p) => p.id !== id);
      localStorage.setItem("prayers_local", JSON.stringify(newPrayers));
      return newPrayers;
    });

    const token = getToken();
    if (token) {
      try {
        await fetch(`${BACKEND}/api/faith/prayers/${id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include',
        });
      } catch {}
    }
  };

  const startEdit = (prayer) => {
    setForm({
      title: prayer.title,
      content: prayer.content,
      category: prayer.category || "gratitude",
      is_private: prayer.is_private ?? true,
    });
    setEditingId(prayer.id);
    setShowForm(true);
  };

  const filteredPrayers = filter === "all"
    ? prayers
    : filter === "answered"
    ? prayers.filter((p) => p.answered)
    : filter === "active"
    ? prayers.filter((p) => !p.answered)
    : prayers.filter((p) => p.category === filter);

  const getCategory = (catId) => PRAYER_CATEGORIES.find((c) => c.id === catId) || PRAYER_CATEGORIES[8];

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate("/faith")} className="flex items-center gap-2 text-[#adadb8] hover:text-white">
            <ArrowLeft /> Back
          </button>
          <button
            onClick={() => {
              setForm({ title: "", content: "", category: "gratitude", is_private: true });
              setEditingId(null);
              setShowForm(true);
            }}
            className="flex items-center gap-2 bg-pink-500 hover:bg-pink-600 text-white px-4 py-2 rounded-xl font-bold text-sm transition"
          >
            <Plus className="w-4 h-4" /> New Prayer
          </button>
        </div>

        <h1 className="text-2xl font-black text-center mb-6">Prayer Journal</h1>

        {/* Filters */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {["all", "active", "answered"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`shrink-0 px-4 py-2 rounded-lg text-sm font-bold transition capitalize ${
                filter === f
                  ? "bg-pink-500/20 text-pink-400 border border-pink-500/30"
                  : "bg-[#18181b] text-[#adadb8] border border-[#2f2f35]"
              }`}
            >
              {f === "active" ? "🙏 Active" : f === "answered" ? "✅ Answered" : "📋 All"}
            </button>
          ))}
          {PRAYER_CATEGORIES.slice(0, 4).map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.id)}
              className={`shrink-0 px-3 py-2 rounded-lg text-sm transition ${
                filter === cat.id
                  ? "bg-pink-500/20 text-pink-400 border border-pink-500/30"
                  : "bg-[#18181b] text-[#adadb8] border border-[#2f2f35]"
              }`}
            >
              {cat.emoji}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-pink-400" />
          </div>
        ) : filteredPrayers.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🙏</div>
            <p className="text-[#adadb8] mb-2">No prayers yet</p>
            <p className="text-sm text-[#56565f]">Start by writing your first prayer</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPrayers.map((prayer) => {
              const cat = getCategory(prayer.category);
              return (
                <div
                  key={prayer.id}
                  className={`bg-[#18181b] border rounded-xl p-4 transition ${
                    prayer.answered
                      ? "border-green-500/20 opacity-75"
                      : "border-[#2f2f35]"
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{cat.emoji}</span>
                      <span className="text-xs text-[#56565f]">{cat.label}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => startEdit(prayer)}
                        className="p-1.5 text-[#56565f] hover:text-white rounded-lg transition"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deletePrayer(prayer.id)}
                        className="p-1.5 text-[#56565f] hover:text-red-400 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className={`font-bold mb-1 ${prayer.answered ? "line-through text-[#adadb8]" : ""}`}>
                    {prayer.answered && <CheckCircle className="w-4 h-4 inline text-green-400 mr-1" />}
                    {prayer.title}
                  </h3>
                  
                  <p className="text-sm text-[#adadb8] mb-3 line-clamp-3">{prayer.content}</p>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-[#56565f]">
                      <Clock className="w-3 h-3" />
                      {formatDate(prayer.created_at)}
                    </div>
                    <button
                      onClick={() => toggleAnswered(prayer)}
                      className={`flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-lg transition ${
                        prayer.answered
                          ? "bg-green-500/10 text-green-400 hover:bg-green-500/20"
                          : "bg-pink-500/10 text-pink-400 hover:bg-pink-500/20"
                      }`}
                    >
                      <Heart className={`w-3 h-3 ${prayer.answered ? "fill-current" : ""}`} />
                      {prayer.answered ? "Answered" : "Mark Answered"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Prayer Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/80 flex items-end sm:items-center justify-center z-50 p-4">
            <div className="bg-[#18181b] rounded-2xl p-6 max-w-lg w-full border border-[#2f2f35] max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold">{editingId ? "Edit Prayer" : "New Prayer"}</h2>
                <button onClick={() => { setShowForm(false); setEditingId(null); }} className="text-[#adadb8] hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Category Selection */}
              <div className="mb-4">
                <label className="text-xs text-[#adadb8] mb-2 block">Category</label>
                <div className="flex flex-wrap gap-2">
                  {PRAYER_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setForm((f) => ({ ...f, category: cat.id }))}
                      className={`px-3 py-1.5 rounded-lg text-sm transition ${
                        form.category === cat.id
                          ? "bg-pink-500/20 text-pink-400 border border-pink-500/30"
                          : "bg-[#2f2f35] text-[#adadb8]"
                      }`}
                    >
                      {cat.emoji} {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div className="mb-4">
                <label className="text-xs text-[#adadb8] mb-1 block">Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Prayer title..."
                  className="w-full bg-[#0e0e10] border border-[#2f2f35] rounded-xl px-4 py-3 focus:outline-none focus:border-pink-500/50"
                  maxLength={100}
                />
              </div>

              {/* Content */}
              <div className="mb-4">
                <label className="text-xs text-[#adadb8] mb-1 block">Your Prayer</label>
                <textarea
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  placeholder="Write your prayer here..."
                  rows={5}
                  className="w-full bg-[#0e0e10] border border-[#2f2f35] rounded-xl px-4 py-3 focus:outline-none focus:border-pink-500/50 resize-none"
                />
              </div>

              {/* Private Toggle */}
              <label className="flex items-center gap-3 mb-6 cursor-pointer">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={form.is_private}
                    onChange={(e) => setForm((f) => ({ ...f, is_private: e.target.checked }))}
                    className="sr-only"
                  />
                  <div className={`w-10 h-6 rounded-full transition ${form.is_private ? "bg-pink-500" : "bg-[#2f2f35]"}`}>
                    <div className={`w-4 h-4 rounded-full bg-white transform transition-transform absolute top-1 ${form.is_private ? "translate-x-5" : "translate-x-1"}`} />
                  </div>
                </div>
                <span className="text-sm text-[#adadb8]">🔒 Keep private</span>
              </label>

              {/* Submit */}
              <button
                onClick={savePrayer}
                disabled={!form.title.trim() || !form.content.trim() || saving}
                className="w-full bg-pink-500 hover:bg-pink-600 disabled:bg-[#2f2f35] disabled:text-[#56565f] text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                {editingId ? "Update Prayer" : "Save Prayer"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
