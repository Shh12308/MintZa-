// src/pages/FaithSearch.jsx
import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search, Loader2, Bookmark, ChevronRight } from "lucide-react";
import { searchBible } from "../utils/bibleApi";

export default function FaithSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  const handleSearch = async (searchQuery) => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setResults(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await searchBible(searchQuery.trim());
      setResults(data);
    } catch (err) {
      setError("Search failed. Please try again.");
      setResults(null);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const value = e.target.value;
    setQuery(value);

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      handleSearch(value);
    }, 500);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    clearTimeout(debounceRef.current);
    handleSearch(query);
  };

  const navigateToVerse = (reference) => {
    // Parse "Genesis 1:1" format
    const match = reference.match(/(.+?)\s+(\d+)(?::(\d+))?/);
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

        <h1 className="text-2xl font-black text-center mb-6">Search Scripture</h1>

        {/* Search Input */}
        <form onSubmit={handleSubmit} className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#56565f]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleChange}
            placeholder="Search for words, phrases, or verses..."
            className="w-full bg-[#18181b] border border-[#2f2f35] rounded-xl pl-12 pr-4 py-4 text-lg focus:outline-none focus:border-amber-500/50"
            autoFocus
          />
        </form>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
            <span className="ml-2 text-[#adadb8]">Searching...</span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="text-center py-12 text-red-400">{error}</div>
        )}

        {/* Results */}
        {results && !loading && (
          <div>
            <p className="text-sm text-[#adadb8] mb-4">
              {results.results?.length || 0} results found
            </p>

            {results.verses && results.verses.length > 0 ? (
              <div className="space-y-3">
                {results.verses.map((verse, i) => (
                  <button
                    key={i}
                    onClick={() => navigateToVerse(verse.reference)}
                    className="w-full text-left bg-[#18181b] border border-[#2f2f35] hover:border-amber-500/30 rounded-xl p-4 transition"
                  >
                    <p className="text-amber-400 font-bold text-sm mb-2">{verse.reference}</p>
                    <p className="text-[#adadb8] leading-relaxed">
                      ...{verse.text}...
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-[#56565f]">
                No results found. Try different keywords.
              </div>
            )}
          </div>
        )}

        {/* Empty State */}
        {!results && !loading && !error && (
          <div className="text-center py-12">
            <Search className="w-12 h-12 text-[#2f2f35] mx-auto mb-4" />
            <p className="text-[#56565f]">Type to search the Bible</p>
            <div className="mt-6 space-y-2">
              <p className="text-xs text-[#56565f]">Popular searches:</p>
              {["love", "faith", "hope", "peace", "grace", "forgiveness"].map((term) => (
                <button
                  key={term}
                  onClick={() => { setQuery(term); handleSearch(term); }}
                  className="inline-block px-3 py-1 bg-[#18181b] text-[#adadb8] rounded-full text-sm hover:text-white transition"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
