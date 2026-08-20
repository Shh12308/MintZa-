// src/pages/FaithBookmarks.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bookmark, Trash2, ExternalLink } from "lucide-react";

export default function FaithBookmarks() {
  const navigate = useNavigate();
  const [bookmarks, setBookmarks] = useState(() => {
    try { return JSON.parse(localStorage.getItem("bible_bookmarks") || "[]"); }
    catch { return []; }
  });

  const deleteBookmark = (reference) => {
    const updated = bookmarks.filter((b) => b.reference !== reference);
    setBookmarks(updated);
    localStorage.setItem("bible_bookmarks", JSON.stringify(updated));
  };

  const navigateToBookmark = (reference) => {
    const match = reference.match(/(.+?)\s+(\d+)/);
    if (match) {
      navigate(`/faith/read/${match[1]}/${match[2]}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate("/faith")} className="flex items-center gap-2 text-[#adadb8] hover:text-white">
            <ArrowLeft /> Back
          </button>
        </div>

        <h1 className="text-2xl font-black text-center mb-6 flex items-center justify-center gap-2">
          <Bookmark className="text-purple-400" /> Bookmarks
        </h1>

        {bookmarks.length === 0 ? (
          <div className="text-center py-16">
            <Bookmark className="w-12 h-12 text-[#2f2f35] mx-auto mb-4" />
            <p className="text-[#adadb8] mb-2">No bookmarks yet</p>
            <p className="text-sm text-[#56565f]">Bookmark chapters while reading the Bible</p>
          </div>
        ) : (
          <div className="space-y-3">
            {bookmarks.map((bookmark, i) => (
              <div
                key={i}
                className="bg-[#18181b] border border-[#2f2f35] rounded-xl p-4 flex items-center justify-between"
              >
                <button
                  onClick={() => navigateToBookmark(bookmark.reference)}
                  className="text-left flex-1"
                >
                  <p className="font-bold text-purple-400">{bookmark.reference}</p>
                  <p className="text-sm text-[#56565f] truncate">{bookmark.text}</p>
                  <p className="text-xs text-[#2f2f35] mt-1">
                    {new Date(bookmark.date).toLocaleDateString()}
                  </p>
                </button>
                <button
                  onClick={() => deleteBookmark(bookmark.reference)}
                  className="p-2 text-[#56565f] hover:text-red-400 rounded-lg transition ml-2"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
