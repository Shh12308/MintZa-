// src/components/GifPicker.jsx
import React, { useState } from "react";
import { fetchTenorGifs } from "../utils/api";

export default function GifPicker({ onSelect, onClose }) {
  const [q, setQ] = useState("");
  const [gifs, setGifs] = useState([]);
  const [loading, setLoading] = useState(false);

  const search = async (term) => {
    setLoading(true);
    const res = await fetchTenorGifs(term);
    setGifs(res.results || []);
    setLoading(false);
  };

  return (
    <div className="gifpicker fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white text-black rounded-lg w-full max-w-3xl p-4">
        <div className="flex gap-2 mb-3">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search GIFs" className="flex-1 p-2 border rounded" />
          <button onClick={() => search(q)} className="px-4 py-2 bg-blue-600 text-white rounded">Search</button>
          <button onClick={onClose} className="px-4 py-2 bg-gray-300 rounded">Close</button>
        </div>

        {loading ? <div>Loading...</div> : (
          <div className="grid grid-cols-3 gap-2 max-h-96 overflow-auto">
            {gifs.map(g => {
              const url = g.media && g.media[0] && (g.media[0].tinygif?.url || g.media[0].gif?.url) || g.url;
              return (
                <button key={g.id} onClick={() => onSelect(g)} className="rounded overflow-hidden">
                  <img src={url} alt={g.title || "gif"} className="w-full h-32 object-cover" />
                </button>
              );
            })}
            {gifs.length === 0 && <div className="col-span-3 text-center text-gray-600">No GIFs yet</div>}
          </div>
        )}
      </div>
    </div>
  );
}
