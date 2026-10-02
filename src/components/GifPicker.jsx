import React, { useCallback, useEffect, useRef, useState } from "react";
import { fetchGiphyGifs } from "../utils/api";

const DEFAULT_LIMIT = 24;
const DEBOUNCE_MS = 450;

export default function GifPicker({ onSelect, onClose }) {
  const [q, setQ] = useState("");
  const [gifs, setGifs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [searchHistory, setSearchHistory] = useState([]);

  const inputRef = useRef(null);
  const modalRef = useRef(null);
  const searchTimeoutRef = useRef(null);
  const requestIdRef = useRef(0);

  // ------------------------------------------------------------
  // Search GIFs
  // ------------------------------------------------------------
  const search = useCallback(async (term = "") => {
    const query = term.trim();
    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError("");
    setActiveIndex(-1);

    try {
      const res = await fetchGiphyGifs(query);

      // Ignore stale responses
      if (requestId !== requestIdRef.current) return;

      const results = Array.isArray(res?.data) ? res.data : [];

      setGifs(results);

      // Save search history
      if (query) {
        setSearchHistory((prev) => {
          const updated = [
            query,
            ...prev.filter(
              (item) => item.toLowerCase() !== query.toLowerCase()
            ),
          ];

          return updated.slice(0, 6);
        });
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      console.error("GIF search failed:", err);
      setGifs([]);
      setError("Unable to load GIFs. Please try again.");
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setInitialLoading(false);
      }
    }
  }, []);

  // ------------------------------------------------------------
  // Initial trending GIFs
  // ------------------------------------------------------------
  useEffect(() => {
    search("");
  }, [search]);

  // ------------------------------------------------------------
  // Auto-search / debounce
  // ------------------------------------------------------------
  useEffect(() => {
    if (!q.trim()) return;

    clearTimeout(searchTimeoutRef.current);

    searchTimeoutRef.current = setTimeout(() => {
      search(q);
    }, DEBOUNCE_MS);

    return () => clearTimeout(searchTimeoutRef.current);
  }, [q, search]);

  // ------------------------------------------------------------
  // Focus input when opened
  // ------------------------------------------------------------
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // ------------------------------------------------------------
  // ESC + keyboard navigation
  // ------------------------------------------------------------
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
        return;
      }

      if (!gifs.length) return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        setActiveIndex((prev) =>
          prev >= gifs.length - 1 ? 0 : prev + 1
        );
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setActiveIndex((prev) =>
          prev <= 0 ? gifs.length - 1 : prev - 1
        );
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) =>
          prev >= gifs.length - 1 ? 0 : prev + 1
        );
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((prev) =>
          prev <= 0 ? gifs.length - 1 : prev - 1
        );
      }

      if (event.key === "Enter" && activeIndex >= 0) {
        event.preventDefault();
        onSelect?.(gifs[activeIndex]);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, gifs, onClose, onSelect]);

  // ------------------------------------------------------------
  // Click outside modal
  // ------------------------------------------------------------
  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onClose?.();
    }
  };

  // ------------------------------------------------------------
  // Clear search
  // ------------------------------------------------------------
  const clearSearch = () => {
    setQ("");
    setError("");
    search("");
    inputRef.current?.focus();
  };

  // ------------------------------------------------------------
  // Select GIF
  // ------------------------------------------------------------
  const handleSelect = (gif) => {
    if (!gif) return;

    onSelect?.(gif);
  };

  // ------------------------------------------------------------
  // GIF URL helper
  // ------------------------------------------------------------
  const getGifUrl = (gif) =>
    gif?.images?.fixed_width?.webp ||
    gif?.images?.fixed_height?.webp ||
    gif?.images?.fixed_width?.url ||
    gif?.images?.fixed_height?.url ||
    gif?.images?.original?.webp ||
    gif?.images?.original?.url;

  const getPreviewUrl = (gif) =>
    gif?.images?.fixed_width_small?.webp ||
    gif?.images?.fixed_width_small?.url ||
    getGifUrl(gif);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-md"
      onMouseDown={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label="GIF picker"
    >
      <div
        ref={modalRef}
        className="
          relative flex w-full max-w-4xl flex-col overflow-hidden
          rounded-[1.75rem] border border-white/10
          bg-[#111113] text-white shadow-2xl
          max-h-[92vh]
        "
        onMouseDown={(event) => event.stopPropagation()}
      >
        {/* ----------------------------------------------------
            Header
        ----------------------------------------------------- */}
        <div className="border-b border-white/10 bg-[#18181b]/95 p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                GIFs
              </h2>

              <p className="text-xs text-white/40">
                Find the perfect reaction
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close GIF picker"
              className="
                flex h-9 w-9 items-center justify-center rounded-full
                bg-white/5 text-white/60
                transition hover:bg-white/10 hover:text-white
              "
            >
              ×
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <div
              className="
                flex items-center gap-2 rounded-2xl
                border border-white/10 bg-[#09090b]
                px-3 transition
                focus-within:border-purple-500/60
                focus-within:ring-2 focus-within:ring-purple-500/10
              "
            >
              <span className="text-white/40">⌕</span>

              <input
                ref={inputRef}
                value={q}
                onChange={(event) => setQ(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    clearTimeout(searchTimeoutRef.current);
                    search(q);
                  }
                }}
                placeholder="Search GIFs..."
                aria-label="Search GIFs"
                className="
                  min-w-0 flex-1 bg-transparent py-3
                  text-sm outline-none
                  placeholder:text-white/25
                "
              />

              {q && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  className="
                    rounded-full px-2 py-1
                    text-white/30 transition
                    hover:bg-white/10 hover:text-white
                  "
                >
                  ×
                </button>
              )}

              <button
                type="button"
                onClick={() => search(q)}
                disabled={loading}
                className="
                  rounded-xl bg-gradient-to-r
                  from-purple-600 to-pink-600
                  px-4 py-2 text-sm font-semibold
                  transition hover:scale-[1.02]
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                {loading ? "..." : "Search"}
              </button>
            </div>
          </div>

          {/* Search history */}
          {searchHistory.length > 0 && !q && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {searchHistory.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setQ(item)}
                  className="
                    shrink-0 rounded-full border border-white/10
                    bg-white/5 px-3 py-1.5 text-xs
                    text-white/60 transition
                    hover:bg-white/10 hover:text-white
                  "
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ----------------------------------------------------
            Content
        ----------------------------------------------------- */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
          {/* Error */}
          {error && (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3">
              <span className="text-sm text-red-300">{error}</span>

              <button
                type="button"
                onClick={() => search(q)}
                className="text-xs font-semibold text-red-200 underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* Loading skeleton */}
          {(loading || initialLoading) && gifs.length === 0 ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {Array.from({ length: 12 }).map((_, index) => (
                <div
                  key={index}
                  className="
                    aspect-square animate-pulse
                    rounded-xl bg-white/5
                  "
                />
              ))}
            </div>
          ) : gifs.length > 0 ? (
            <>
              {/* Result header */}
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs text-white/35">
                  {q ? `Results for "${q}"` : "Trending GIFs"}
                </span>

                <span className="text-xs text-white/25">
                  {gifs.length} results
                </span>
              </div>

              {/* GIF grid */}
              <div
                className="
                  grid grid-cols-2 gap-2
                  sm:grid-cols-3
                  md:grid-cols-4
                "
              >
                {gifs.map((gif, index) => {
                  const url = getGifUrl(gif);
                  const preview = getPreviewUrl(gif);

                  if (!url) return null;

                  const isActive = index === activeIndex;

                  return (
                    <button
                      key={gif.id || index}
                      type="button"
                      onClick={() => handleSelect(gif)}
                      onMouseEnter={() => setActiveIndex(index)}
                      aria-label={`Select ${gif.title || "GIF"}`}
                      className={`
                        group relative aspect-square overflow-hidden
                        rounded-xl border bg-white/5
                        transition duration-200
                        hover:-translate-y-0.5
                        hover:border-purple-500/50
                        hover:shadow-lg hover:shadow-purple-500/10
                        focus:outline-none
                        focus:ring-2 focus:ring-purple-500
                        ${
                          isActive
                            ? "border-purple-500 ring-2 ring-purple-500/40"
                            : "border-white/5"
                        }
                      `}
                    >
                      <img
                        src={preview || url}
                        data-full={url}
                        alt={gif.title || "GIF"}
                        className="
                          h-full w-full object-cover
                          transition duration-300
                          group-hover:scale-105
                        "
                        loading="lazy"
                        decoding="async"
                      />

                      {/* Hover overlay */}
                      <div
                        className="
                          pointer-events-none absolute inset-0
                          bg-gradient-to-t
                          from-black/60 via-transparent to-transparent
                          opacity-0 transition
                          group-hover:opacity-100
                        "
                      />

                      {/* Play/select indicator */}
                      <div
                        className="
                          pointer-events-none absolute bottom-2 right-2
                          flex h-7 w-7 items-center justify-center
                          rounded-full bg-black/60
                          text-xs opacity-0 backdrop-blur
                          transition group-hover:opacity-100
                        "
                      >
                        ↗
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
              <div className="mb-4 text-5xl">🎬</div>

              <h3 className="font-semibold text-white/80">
                No GIFs found
              </h3>

              <p className="mt-1 max-w-sm text-sm text-white/35">
                Try searching for something different, like
                "funny", "excited", "dance", or "wow".
              </p>

              {q && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="
                    mt-5 rounded-xl bg-white/10
                    px-4 py-2 text-sm
                    transition hover:bg-white/15
                  "
                >
                  Browse trending
                </button>
              )}
            </div>
          )}
        </div>

        {/* ----------------------------------------------------
            Footer
        ----------------------------------------------------- */}
        <div
          className="
            flex flex-col gap-2 border-t border-white/10
            bg-[#18181b]/90 px-4 py-3
            text-[11px] text-white/30
            sm:flex-row sm:items-center sm:justify-between
          "
        >
          <span>
            Powered by GIPHY
          </span>

          <span className="hidden sm:block">
            ↑ ↓ ← → navigate · Enter select · Esc close
          </span>
        </div>
      </div>
    </div>
  );
}
