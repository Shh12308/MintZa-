import React, { useState } from "react";
import { fetchGiphyGifs } from "../utils/api";

export default function GifPicker({ onSelect, onClose }) {
  const [q, setQ] = useState("");
  const [gifs, setGifs] = useState([]);
  const [loading, setLoading] = useState(false);

  const search = async (term) => {
    setLoading(true);

    try {
      const res = await fetchGiphyGifs(term);
      setGifs(res.data || []);
    } catch (err) {
      console.error("GIF search failed:", err);
      setGifs([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
      <div className="bg-[#18181b] text-white rounded-[2rem] w-full max-w-3xl p-6 border border-white/10 shadow-2xl">
        <div className="flex gap-2 mb-4">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") search(q);
            }}
            placeholder="Search GIFs"
            className="flex-1 p-3 bg-[#09090b] rounded-xl border border-white/10 focus:border-purple-500 outline-none placeholder-white/30"
          />

          <button
            onClick={() => search(q)}
            className="px-5 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl font-bold"
          >
            Search
          </button>

          <button
            onClick={onClose}
            className="px-4 py-3 bg-[#27272a] rounded-xl hover:bg-[#3f3f46] transition"
          >
            Close
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-white/40">
            Loading...
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 max-h-96 overflow-auto">
            {gifs.map((g) => {
              const url =
                g.images?.fixed_height?.url ||
                g.images?.fixed_width?.url ||
                g.images?.original?.url;

              return url ? (
                <button
                  key={g.id}
                  onClick={() => onSelect(g)}
                  className="rounded-xl overflow-hidden hover:opacity-80 transition"
                >
                  <img
                    src={url}
                    alt={g.title || "GIF"}
                    className="w-full h-32 object-cover"
                    loading="lazy"
                  />
                </button>
              ) : null;
            })}

            {gifs.length === 0 && (
              <div className="col-span-3 text-center text-white/40 py-12">
                Search for GIFs above
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
