
 // src/pages/FaithRead.jsx
import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Share2,
  Settings,
  Search,
  Loader2,
  BookOpen,
} from "lucide-react";
import {
  BIBLE_BOOKS,
  TRANSLATIONS,
  fetchChapter,
} from "../utils/bibleApi";

export default function FaithRead() {
  const navigate = useNavigate();
  const { book: urlBook, chapter: urlChapter } = useParams();

  const [selectedBook, setSelectedBook] = useState(urlBook || null);
  const [selectedChapter, setSelectedChapter] = useState(
    urlChapter ? parseInt(urlChapter, 10) : 1
  );
  const [translation, setTranslation] = useState("kjv");
  const [chapterData, setChapterData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showBookList, setShowBookList] = useState(!urlBook);
  const [showSettings, setShowSettings] = useState(false);
  const [fontSize, setFontSize] = useState(18);

  // FIX: Hooks must stay at the top level of the component.
  const [filter, setFilter] = useState("all");

  const [bookmarks, setBookmarks] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("bible_bookmarks") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [highlightedVerses, setHighlightedVerses] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("bible_highlights") || "{}"
      );
    } catch {
      return {};
    }
  });

  const bookData = selectedBook
    ? BIBLE_BOOKS.find((b) => b.name === selectedBook)
    : null;

  // Load chapter
  useEffect(() => {
    if (!selectedBook || !selectedChapter) return;

    let cancelled = false;

    const loadChapter = async () => {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchChapter(
          selectedBook,
          selectedChapter,
          translation
        );

        if (!cancelled) {
          setChapterData(data);
        }
      } catch {
        if (!cancelled) {
          setError("Failed to load chapter. Please try again.");
          setChapterData(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadChapter();

    return () => {
      cancelled = true;
    };
  }, [selectedBook, selectedChapter, translation]);

  // Save bookmarks
  useEffect(() => {
    localStorage.setItem(
      "bible_bookmarks",
      JSON.stringify(bookmarks)
    );
  }, [bookmarks]);

  const toggleBookmark = () => {
    if (!selectedBook || !selectedChapter) return;

    const ref = `${selectedBook} ${selectedChapter}`;
    const exists = bookmarks.find((b) => b.reference === ref);

    if (exists) {
      setBookmarks((prev) =>
        prev.filter((b) => b.reference !== ref)
      );
    } else {
      setBookmarks((prev) => [
        ...prev,
        {
          reference: ref,
          text:
            (chapterData?.verses?.[0]?.text || "").substring(0, 50) +
            "...",
          date: new Date().toISOString(),
        },
      ]);
    }
  };

  const toggleHighlight = (verseNum) => {
    const key = `${selectedBook}_${selectedChapter}_${verseNum}`;

    setHighlightedVerses((prev) => {
      const updated = { ...prev };

      if (updated[key]) {
        delete updated[key];
      } else {
        updated[key] = "#fbbf24";
      }

      localStorage.setItem(
        "bible_highlights",
        JSON.stringify(updated)
      );

      return updated;
    });
  };

  const isBookmarked =
    selectedBook &&
    selectedChapter &&
    bookmarks.some(
      (b) => b.reference === `${selectedBook} ${selectedChapter}`
    );

  const goNextChapter = () => {
    if (!bookData) return;

    if (selectedChapter < bookData.chapters) {
      setSelectedChapter((c) => c + 1);
    } else {
      const currentIdx = BIBLE_BOOKS.findIndex(
        (b) => b.name === selectedBook
      );

      if (currentIdx < BIBLE_BOOKS.length - 1) {
        setSelectedBook(BIBLE_BOOKS[currentIdx + 1].name);
        setSelectedChapter(1);
      }
    }

    window.scrollTo(0, 0);
  };

  const goPrevChapter = () => {
    if (selectedChapter > 1) {
      setSelectedChapter((c) => c - 1);
    } else {
      const currentIdx = BIBLE_BOOKS.findIndex(
        (b) => b.name === selectedBook
      );

      if (currentIdx > 0) {
        const prevBook = BIBLE_BOOKS[currentIdx - 1];
        setSelectedBook(prevBook.name);
        setSelectedChapter(prevBook.chapters);
      }
    }

    window.scrollTo(0, 0);
  };

  const shareVerse = async () => {
    if (!chapterData?.verses?.length) return;

    const firstVerse = chapterData.verses[0];
    const text = `${firstVerse.text}\n— ${firstVerse.reference}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: firstVerse.reference,
          text,
        });
      } else {
        await navigator.clipboard.writeText(text);
        alert("Verse copied to clipboard!");
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        alert("Unable to share or copy this verse.");
      }
    }
  };

  // Book Selection Screen
  if (showBookList) {
    const filteredBooks =
      filter === "all"
        ? BIBLE_BOOKS
        : BIBLE_BOOKS.filter((b) => b.testament === filter);

    const otBooks = filteredBooks.filter(
      (b) => b.testament === "OT"
    );

    const ntBooks = filteredBooks.filter(
      (b) => b.testament === "NT"
    );

    return (
      <div className="min-h-screen bg-[#0e0e10] text-white p-6">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => navigate("/faith")}
              className="flex items-center gap-2 text-[#adadb8] hover:text-white"
            >
              <ArrowLeft /> Back
            </button>

            <button
              onClick={() => navigate("/faith/search")}
              className="flex items-center gap-2 text-[#adadb8] hover:text-white"
            >
              <Search className="w-5 h-5" /> Search
            </button>
          </div>

          <h1 className="text-2xl font-black text-center mb-6">
            Select Book
          </h1>

          {/* Filter */}
          <div className="flex gap-2 mb-6">
            {["all", "OT", "NT"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${
                  filter === f
                    ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                    : "bg-[#18181b] text-[#adadb8] border border-[#2f2f35]"
                }`}
              >
                {f === "all"
                  ? "All"
                  : f === "OT"
                  ? "Old Testament"
                  : "New Testament"}
              </button>
            ))}
          </div>

          {/* Books List */}
          <div className="space-y-6">
            {otBooks.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-[#adadb8] uppercase tracking-wider mb-3">
                  Old Testament ({otBooks.length} books)
                </h3>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {otBooks.map((book) => (
                    <button
                      key={book.name}
                      onClick={() => {
                        setSelectedBook(book.name);
                        setSelectedChapter(1);
                        setShowBookList(false);
                      }}
                      className={`p-3 rounded-xl border text-sm text-center transition ${
                        selectedBook === book.name
                          ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                          : "bg-[#18181b] border-[#2f2f35] hover:border-[#adadb8]"
                      }`}
                    >
                      <div className="font-bold text-xs">
                        {book.name}
                      </div>
                      <div className="text-[10px] text-[#56565f]">
                        {book.chapters} ch.
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {ntBooks.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-[#adadb8] uppercase tracking-wider mb-3">
                  New Testament ({ntBooks.length} books)
                </h3>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {ntBooks.map((book) => (
                    <button
                      key={book.name}
                      onClick={() => {
                        setSelectedBook(book.name);
                        setSelectedChapter(1);
                        setShowBookList(false);
                      }}
                      className={`p-3 rounded-xl border text-sm text-center transition ${
                        selectedBook === book.name
                          ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                          : "bg-[#18181b] border-[#2f2f35] hover:border-[#adadb8]"
                      }`}
                    >
                      <div className="font-bold text-xs">
                        {book.name}
                      </div>
                      <div className="text-[10px] text-[#56565f]">
                        {book.chapters} ch.
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Chapter Reader
  return (
    <div className="min-h-screen bg-[#0e0e10] text-white">
      {/* Top Bar */}
      <div className="sticky top-0 z-30 bg-[#0e0e10]/95 backdrop-blur-sm border-b border-[#2f2f35]">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setShowBookList(true)}
              className="flex items-center gap-2 text-[#adadb8] hover:text-white"
            >
              <BookOpen className="w-5 h-5" />
              <span className="font-bold">{selectedBook}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={goPrevChapter}
                disabled={
                  selectedChapter <= 1 &&
                  BIBLE_BOOKS.findIndex(
                    (b) => b.name === selectedBook
                  ) === 0
                }
                className="p-2 hover:bg-[#18181b] rounded-lg disabled:opacity-30"
                aria-label="Previous chapter"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                onClick={() => setShowBookList(true)}
                className="px-3 py-1 bg-[#18181b] rounded-lg font-bold text-sm"
              >
                Chapter {selectedChapter}
              </button>

              <button
                onClick={goNextChapter}
                disabled={
                  selectedChapter >= (bookData?.chapters || 1) &&
                  BIBLE_BOOKS.findIndex(
                    (b) => b.name === selectedBook
                  ) === BIBLE_BOOKS.length - 1
                }
                className="p-2 hover:bg-[#18181b] rounded-lg disabled:opacity-30"
                aria-label="Next chapter"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={toggleBookmark}
                className={`p-2 rounded-lg ${
                  isBookmarked
                    ? "text-amber-400"
                    : "text-[#adadb8] hover:text-white"
                }`}
                aria-label="Bookmark chapter"
              >
                <Bookmark
                  className={`w-5 h-5 ${
                    isBookmarked ? "fill-current" : ""
                  }`}
                />
              </button>

              <button
                onClick={shareVerse}
                className="p-2 text-[#adadb8] hover:text-white rounded-lg"
                aria-label="Share verse"
              >
                <Share2 className="w-5 h-5" />
              </button>

              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 text-[#adadb8] hover:text-white rounded-lg"
                aria-label="Reader settings"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Chapter Nav Strip */}
          {bookData && (
            <div className="flex gap-1 mt-2 overflow-x-auto pb-2 scrollbar-hide">
              {Array.from(
                { length: bookData.chapters },
                (_, i) => i + 1
              ).map((ch) => (
                <button
                  key={ch}
                  onClick={() => {
                    setSelectedChapter(ch);
                    window.scrollTo(0, 0);
                  }}
                  className={`shrink-0 w-9 h-9 rounded-lg text-xs font-bold transition ${
                    ch === selectedChapter
                      ? "bg-amber-500 text-black"
                      : "bg-[#18181b] text-[#adadb8] hover:bg-[#2f2f35]"
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          )}

          {/* Settings Panel */}
          {showSettings && (
            <div className="mt-3 p-4 bg-[#18181b] rounded-xl space-y-3">
              <div>
                <label className="text-xs text-[#adadb8] mb-2 block">
                  Translation
                </label>

                <div className="flex flex-wrap gap-2">
                  {TRANSLATIONS.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setTranslation(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        translation === t.id
                          ? "bg-amber-500 text-black"
                          : "bg-[#2f2f35] text-[#adadb8] hover:text-white"
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-[#adadb8] mb-2 block">
                  Font Size: {fontSize}px
                </label>
                <input
                  type="range"
                  min="14"
                  max="28"
                  value={fontSize}
                  onChange={(e) =>
                    setFontSize(parseInt(e.target.value, 10))
                  }
                  className="w-full accent-amber-500"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Chapter Content */}
      <div className="max-w-3xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
          </div>
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={() => {
                const retry = async () => {
                  setLoading(true);
                  setError(null);

                  try {
                    const data = await fetchChapter(
                      selectedBook,
                      selectedChapter,
                      translation
                    );
                    setChapterData(data);
                  } catch {
                    setError("Failed to load chapter.");
                  } finally {
                    setLoading(false);
                  }
                };

                retry();
              }}
              className="px-6 py-2 bg-amber-500 text-black font-bold rounded-xl"
            >
              Retry
            </button>
          </div>
        ) : chapterData?.verses ? (
          <div className="space-y-1">
            <h2 className="text-2xl font-black text-center mb-8">
              {selectedBook} {selectedChapter}
            </h2>

            {chapterData.verses.map((verse) => {
              const highlightKey =
                `${selectedBook}_${selectedChapter}_${verse.verse}`;
              const isHighlighted = highlightedVerses[highlightKey];

              return (
                <span
                  key={verse.verse}
                  onClick={() => toggleHighlight(verse.verse)}
                  className={`cursor-pointer leading-relaxed rounded px-1 transition ${
                    isHighlighted
                      ? "bg-amber-500/20"
                      : "hover:bg-[#18181b]"
                  }`}
                  style={{ fontSize: `${fontSize}px` }}
                >
                  <sup className="text-amber-400/60 font-bold mr-1 text-[10px]">
                    {verse.verse}
                  </sup>
                  {verse.text}{" "}
                </span>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
