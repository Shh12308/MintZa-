import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BACKEND } from "../utils/api";

/* -------------------------------------------------------
   SVG ICONS
------------------------------------------------------- */

function Icon({ name, size = 22, stroke = "currentColor", fill = "none" }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill,
    stroke,
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  switch (name) {
    case "home":
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
          <path d="M9 21v-6h6v6" />
        </svg>
      );

    case "play":
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M8 5.2v13.6c0 .9 1 1.45 1.8.98l10.3-6.8c.75-.5.75-1.48 0-1.96L9.8 4.22C9 3.75 8 4.3 8 5.2Z" />
        </svg>
      );

    case "search":
      return (
        <svg {...common}>
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 5 5" />
        </svg>
      );

    case "lock":
      return (
        <svg {...common}>
          <rect x="5" y="10" width="14" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
      );

    case "user":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );

    case "clock":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );

    case "chevron":
      return (
        <svg {...common}>
          <path d="m9 6 6 6-6 6" />
        </svg>
      );

    case "playCircle":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m10 8 6 4-6 4V8Z" fill="currentColor" stroke="none" />
        </svg>
      );

    case "filter":
      return (
        <svg {...common}>
          <path d="M4 6h16" />
          <path d="M7 12h10" />
          <path d="M10 18h4" />
        </svg>
      );

    default:
      return null;
  }
}

/* -------------------------------------------------------
   CATEGORY DATA
------------------------------------------------------- */

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "video", label: "Videos" },
  { id: "music", label: "Music" },
  { id: "learning", label: "Learning" },
  { id: "games", label: "Games" },
  { id: "stories", label: "Stories" },
];

/* -------------------------------------------------------
   HELPERS
------------------------------------------------------- */

function getThumbnail(video) {
  return (
    video?.thumbnail_url ||
    video?.thumbnail ||
    video?.poster ||
    video?.image_url ||
    ""
  );
}

function getCategory(video) {
  return (
    video?.category ||
    video?.type ||
    video?.content_type ||
    "video"
  ).toString().toLowerCase();
}

function formatViews(value) {
  const views = Number(value || 0);

  if (views >= 1000000) {
    return `${(views / 1000000).toFixed(1)}M`;
  }

  if (views >= 1000) {
    return `${(views / 1000).toFixed(1)}K`;
  }

  return views.toString();
}

/* -------------------------------------------------------
   VIDEO CARD
------------------------------------------------------- */

function VideoCard({ video }) {
  const thumbnail = getThumbnail(video);

  return (
    <Link
      to={`/kids/watch/${video.id}`}
      style={{
        textDecoration: "none",
        color: "inherit",
        display: "block",
      }}
    >
      <article style={styles.card}>
        <div style={styles.thumbnailWrapper}>
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={video.title || "Kids video"}
              style={styles.thumbnailImage}
              loading="lazy"
            />
          ) : (
            <div style={styles.thumbnailFallback}>
              <Icon name="play" size={42} />
            </div>
          )}

          <div style={styles.playButton}>
            <Icon name="play" size={18} />
          </div>

          {video.duration && (
            <span style={styles.duration}>
              {video.duration}
            </span>
          )}
        </div>

        <div style={styles.cardInfo}>
          <h3 style={styles.cardTitle}>
            {video.title || "Untitled video"}
          </h3>

          <div style={styles.cardMeta}>

            {video.views !== undefined && (
              <span>{formatViews(video.views)} views</span>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
}

/* -------------------------------------------------------
   MAIN BROWSE PAGE
------------------------------------------------------- */

export default function KidsBrowse() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [error, setError] = useState("");
  const [authRequired, setAuthRequired] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadVideos() {
      setLoading(true);
      setError("");
      setAuthRequired(false);

      try {
        const kidsToken = localStorage.getItem("kids_token");
        if (!kidsToken) {
          if (!cancelled) {
            setAuthRequired(true);
            setError("Please sign in with your Kids account to view videos.");
            setVideos([]);
          }
          return;
        }

        const response = await fetch(`${BACKEND}/api/kids/videos`, {
          credentials: "include",
          headers: { Authorization: `Bearer ${kidsToken}` },
        });

        if (response.status === 401 || response.status === 403) {
          if (response.status === 401) {
            localStorage.removeItem("kids_token");
          }

          if (!cancelled) {
            setAuthRequired(true);
            setError(
              response.status === 401
                ? "Your Kids session has expired. Please sign in again."
                : "This Kids account cannot access videos right now. Please sign in or ask a parent or guardian for help."
            );
            setVideos([]);
          }
          return;
        }

        if (!response.ok) throw new Error("Unable to load videos");

        const data = await response.json();

        if (!cancelled) {
          setVideos(Array.isArray(data.videos) ? data.videos : []);
        }
      } catch (err) {
        console.error("Kids videos failed:", err);

        if (!cancelled) {
          setError("We couldn't load the videos right now.");
          setVideos([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadVideos();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredVideos = useMemo(() => {
    const query = search.trim().toLowerCase();

    return videos.filter((video) => {
      const matchesSearch =
        !query ||
        video?.title?.toLowerCase().includes(query) ||
        video?.description?.toLowerCase().includes(query);

      const videoCategory = getCategory(video);

      const matchesCategory =
        category === "all" ||
        videoCategory === category ||
        videoCategory.includes(category);

      return matchesSearch && matchesCategory;
    });
  }, [videos, search, category]);

  return (
    <div style={styles.page}>
      {/* -------------------------------------------------
          TOP NAV
      ------------------------------------------------- */}

      <header style={styles.header}>
        <div style={styles.headerInner}>
          <Link to="/" style={styles.logoLink}>
            <div style={styles.logoMark}>
              <Icon name="play" size={22} />
            </div>

            <div>
              <div style={styles.logoText}>
                MintZa
              </div>

              <div style={styles.logoKids}>
                KIDS
              </div>
            </div>
          </Link>

          <div style={styles.searchContainer}>
            <Icon
              name="search"
              size={20}
              stroke="#8b96aa"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search videos"
              style={styles.searchInput}
            />

            {search && (
              <button
                onClick={() => setSearch("")}
                style={styles.clearSearch}
              >
                ×
              </button>
            )}
          </div>

          <div style={styles.headerActions}>
            <Link
              to="/"
              style={{
                ...styles.iconButton,
                background: "#20293b",
              }}
              title="Home"
            >
              <Icon name="home" size={20} />
            </Link>

            <button
              type="button"
              style={styles.parentButton}
              title="Parent controls"
            >
              <Icon name="lock" size={18} />
              <span>Parent</span>
            </button>
          </div>
        </div>
      </header>

      {/* -------------------------------------------------
          HERO
      ------------------------------------------------- */}

      <section style={styles.hero}>
        <div style={styles.heroGlowOne} />
        <div style={styles.heroGlowTwo} />

        <div style={styles.heroContent}>
          <div style={styles.heroText}>
            <div style={styles.smallLabel}>
              SAFE VIDEO FOR KIDS
            </div>

            <h1 style={styles.heroTitle}>
              Watch. Learn.
              <br />
              <span style={styles.heroAccent}>Have fun.</span>
            </h1>

            <p style={styles.heroDescription}>
              Kid-friendly videos selected for a safer,
              calmer viewing experience.
            </p>

            <div style={styles.heroButtons}>
              <button
                type="button"
                onClick={() => {
                  const first = filteredVideos[0];

                  if (first?.id) {
                    window.location.href = `/kids/watch/${first.id}`;
                  }
                }}
                style={styles.watchButton}
              >
                <Icon name="play" size={19} />
                Watch now
              </button>

              <div style={styles.safeBadge}>
                <Icon name="lock" size={15} />
                Kid mode
              </div>
            </div>
          </div>

          <div style={styles.heroArtwork}>
            <div style={styles.artworkCircle}>
              <div style={styles.artworkScreen}>
                <Icon
                  name="play"
                  size={46}
                />
              </div>

              <div style={styles.artworkDotOne} />
              <div style={styles.artworkDotTwo} />
              <div style={styles.artworkDotThree} />
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------
          CATEGORY NAV
      ------------------------------------------------- */}

      <section style={styles.categorySection}>
        <div style={styles.categoryInner}>
          <div style={styles.categoryTitle}>
            <Icon name="filter" size={18} />
            <span>Explore</span>
          </div>

          <div style={styles.categories}>
            {CATEGORIES.map((item) => {
              const active = category === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => setCategory(item.id)}
                  type="button"
                  style={{
                    ...styles.categoryButton,
                    ...(active
                      ? styles.categoryButtonActive
                      : {}),
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------
          VIDEO CONTENT
      ------------------------------------------------- */}

      <main style={styles.content}>
        <div style={styles.sectionHeader}>
          <div>
            <h2 style={styles.sectionTitle}>
              {search
                ? "Search results"
                : category === "all"
                ? "Recommended for you"
                : category}
            </h2>

            <p style={styles.sectionSubtitle}>
              {loading
                ? "Finding some great videos..."
                : `${filteredVideos.length} videos`}
            </p>
          </div>

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              style={styles.resetButton}
            >
              Clear search
            </button>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div style={styles.grid}>
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} style={styles.skeletonCard}>
                <div style={styles.skeletonThumbnail} />
                <div style={styles.skeletonLineLarge} />
                <div style={styles.skeletonLineSmall} />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div style={styles.emptyState}>
            <div style={styles.emptyIcon}>
              <Icon name="play" size={28} />
            </div>

            <h3 style={styles.emptyTitle}>
              {authRequired ? "Kids sign-in required" : "Videos aren't available"}
            </h3>

            <p style={styles.emptyText}>
              {error}
            </p>

            {authRequired ? (
              <Link to="/auth" style={styles.retryButton}>
                Kids sign in
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={styles.retryButton}
              >
                Try again
              </button>
            )}
          </div>
        )}

        {/* No results */}
        {!loading &&
          !error &&
          filteredVideos.length === 0 && (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>
                <Icon name="search" size={28} />
              </div>

              <h3 style={styles.emptyTitle}>
                No videos found
              </h3>

              <p style={styles.emptyText}>
                Try another search or choose a different category.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("all");
                }}
                style={styles.retryButton}
              >
                Show all videos
              </button>
            </div>
          )}

        {/* Videos */}
        {!loading &&
          !error &&
          filteredVideos.length > 0 && (
            <div style={styles.grid}>
              {filteredVideos.map((video) => (
                <VideoCard
                  key={video.id}
                  video={video}
                />
              ))}
            </div>
          )}
      </main>

      {/* -------------------------------------------------
          FOOTER
      ------------------------------------------------- */}

      <footer style={styles.footer}>
        <div style={styles.footerInner}>
          <div style={styles.footerLogo}>
            <div style={styles.footerMark}>
              <Icon name="play" size={15} />
            </div>

            <span>MintZa Kids</span>
          </div>

          <div style={styles.footerRight}>
            <Icon name="lock" size={14} />
            <span>Parent-controlled viewing</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* -------------------------------------------------------
   STYLES
------------------------------------------------------- */

const styles = {
  page: {
    minHeight: "100vh",
    background: "#080b12",
    color: "#f8fafc",
    fontFamily:
      "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  },

  header: {
    position: "sticky",
    top: 0,
    zIndex: 100,
    background: "rgba(8, 11, 18, 0.94)",
    backdropFilter: "blur(18px)",
    borderBottom: "1px solid #1b2332",
  },

  headerInner: {
    maxWidth: 1400,
    margin: "0 auto",
    padding: "12px 22px",
    display: "flex",
    alignItems: "center",
    gap: 24,
  },

  logoLink: {
    display: "flex",
    alignItems: "center",
    gap: 9,
    color: "white",
    textDecoration: "none",
    minWidth: 155,
  },

  logoMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    background: "#ff385c",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "white",
    boxShadow: "0 8px 25px rgba(255, 56, 92, .25)",
  },

  logoText: {
    fontSize: 19,
    lineHeight: 18,
    fontWeight: 900,
    letterSpacing: "-0.5px",
  },

  logoKids: {
    fontSize: 9,
    fontWeight: 900,
    letterSpacing: 2,
    color: "#8b96aa",
    marginTop: 3,
  },

  searchContainer: {
    flex: 1,
    maxWidth: 620,
    margin: "0 auto",
    height: 44,
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "0 14px",
    background: "#111722",
    border: "1px solid #273143",
    borderRadius: 14,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    background: "transparent",
    border: "none",
    outline: "none",
    color: "white",
    fontSize: 14,
  },

  clearSearch: {
    border: "none",
    background: "transparent",
    color: "#8b96aa",
    fontSize: 22,
    cursor: "pointer",
  },

  headerActions: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    minWidth: 155,
    justifyContent: "flex-end",
  },

  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#dbe4f2",
    textDecoration: "none",
    border: "1px solid #293345",
  },

  parentButton: {
    height: 42,
    padding: "0 14px",
    borderRadius: 12,
    border: "1px solid #3b2d40",
    background: "#211522",
    color: "#f7c5d7",
    display: "flex",
    alignItems: "center",
    gap: 7,
    cursor: "pointer",
    fontWeight: 700,
  },

  hero: {
    position: "relative",
    overflow: "hidden",
    background:
      "linear-gradient(135deg, #101827 0%, #111321 48%, #17101b 100%)",
    borderBottom: "1px solid #1c2636",
  },

  heroGlowOne: {
    position: "absolute",
    width: 380,
    height: 380,
    borderRadius: "50%",
    background: "rgba(255, 56, 92, .12)",
    filter: "blur(80px)",
    right: "10%",
    top: "-180px",
  },

  heroGlowTwo: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: "50%",
    background: "rgba(80, 120, 255, .10)",
    filter: "blur(70px)",
    left: "-100px",
    bottom: "-160px",
  },

  heroContent: {
    position: "relative",
    zIndex: 1,
    maxWidth: 1400,
    minHeight: 330,
    margin: "0 auto",
    padding: "48px 22px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 40,
  },

  heroText: {
    maxWidth: 620,
  },

  smallLabel: {
    fontSize: 11,
    fontWeight: 900,
    letterSpacing: 2,
    color: "#ff6683",
    marginBottom: 12,
  },

  heroTitle: {
    margin: 0,
    fontSize: "clamp(38px, 5vw, 62px)",
    lineHeight: 1,
    letterSpacing: "-2.5px",
    fontWeight: 900,
  },

  heroAccent: {
    color: "#ff5576",
  },

  heroDescription: {
    maxWidth: 520,
    margin: "18px 0 0",
    color: "#aab4c5",
    lineHeight: 1.6,
    fontSize: 15,
  },

  heroButtons: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginTop: 24,
  },

  watchButton: {
    border: "none",
    background: "#ff385c",
    color: "white",
    borderRadius: 13,
    padding: "12px 18px",
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontWeight: 800,
    cursor: "pointer",
    boxShadow: "0 8px 24px rgba(255, 56, 92, .2)",
  },

  safeBadge: {
    border: "1px solid #303a4d",
    background: "#111722",
    color: "#b8c3d5",
    borderRadius: 13,
    padding: "11px 15px",
    display: "flex",
    alignItems: "center",
    gap: 7,
    fontSize: 13,
    fontWeight: 700,
  },

  heroArtwork: {
    width: 300,
    height: 240,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  artworkCircle: {
    position: "relative",
    width: 210,
    height: 210,
    borderRadius: "50%",
    background:
      "linear-gradient(145deg, #1e293b, #121827)",
    border: "1px solid #354158",
    boxShadow:
      "0 30px 70px rgba(0,0,0,.45), inset 0 0 50px rgba(255,255,255,.025)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  artworkScreen: {
    width: 105,
    height: 72,
    borderRadius: 18,
    background: "#ff385c",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "white",
    boxShadow: "0 15px 35px rgba(255,56,92,.25)",
  },

  artworkDotOne: {
    position: "absolute",
    width: 15,
    height: 15,
    borderRadius: "50%",
    background: "#fbbf24",
    top: 15,
    right: 32,
  },

  artworkDotTwo: {
    position: "absolute",
    width: 11,
    height: 11,
    borderRadius: "50%",
    background: "#60a5fa",
    bottom: 28,
    left: 30,
  },

  artworkDotThree: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: "50%",
    background: "#34d399",
    top: 58,
    left: 15,
  },

  categorySection: {
    background: "#0b0f17",
    borderBottom: "1px solid #1a2331",
  },

  categoryInner: {
    maxWidth: 1400,
    margin: "0 auto",
    padding: "15px 22px",
    display: "flex",
    alignItems: "center",
    gap: 20,
    overflowX: "auto",
  },

  categoryTitle: {
    display: "flex",
    alignItems: "center",
    gap: 7,
    color: "#8e9aae",
    fontSize: 13,
    fontWeight: 800,
    flexShrink: 0,
  },

  categories: {
    display: "flex",
    gap: 8,
  },

  categoryButton: {
    border: "1px solid #283244",
    background: "#121824",
    color: "#9ba7ba",
    borderRadius: 999,
    padding: "8px 15px",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },

  categoryButtonActive: {
    background: "#f8fafc",
    color: "#0b0f17",
    borderColor: "#f8fafc",
  },

  content: {
    maxWidth: 1400,
    margin: "0 auto",
    padding: "32px 22px 60px",
  },

  sectionHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  sectionTitle: {
    margin: 0,
    fontSize: 22,
    fontWeight: 900,
    letterSpacing: "-0.5px",
    textTransform: "capitalize",
  },

  sectionSubtitle: {
    margin: "5px 0 0",
    color: "#68758a",
    fontSize: 12,
  },

  resetButton: {
    border: "1px solid #303b4d",
    background: "#121824",
    color: "#c5cedc",
    borderRadius: 10,
    padding: "8px 12px",
    cursor: "pointer",
  },

  grid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fill, minmax(220px, 1fr))",
    gap: 22,
  },

  card: {
    cursor: "pointer",
  },

  thumbnailWrapper: {
    position: "relative",
    width: "100%",
    aspectRatio: "16 / 9",
    overflow: "hidden",
    borderRadius: 16,
    background: "#151d2b",
    border: "1px solid #222d3e",
  },

  thumbnailImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },

  thumbnailFallback: {
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#738197",
    background:
      "linear-gradient(135deg, #182235, #101722)",
  },

  playButton: {
    position: "absolute",
    left: 10,
    bottom: 10,
    width: 34,
    height: 34,
    borderRadius: "50%",
    background: "rgba(0,0,0,.72)",
    backdropFilter: "blur(5px)",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  duration: {
    position: "absolute",
    right: 9,
    bottom: 9,
    background: "rgba(0,0,0,.8)",
    color: "white",
    borderRadius: 6,
    padding: "3px 6px",
    fontSize: 10,
    fontWeight: 800,
  },

  cardInfo: {
    padding: "10px 3px 0",
  },

  cardTitle: {
    margin: 0,
    fontSize: 14,
    lineHeight: 1.35,
    fontWeight: 800,
    color: "#e9edf5",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
  },

  cardMeta: {
    marginTop: 6,
    display: "flex",
    gap: 7,
    color: "#69768a",
    fontSize: 11,
  },

  skeletonCard: {
    overflow: "hidden",
  },

  skeletonThumbnail: {
    width: "100%",
    aspectRatio: "16 / 9",
    borderRadius: 16,
    background: "#151c29",
    border: "1px solid #202a39",
  },

  skeletonLineLarge: {
    width: "82%",
    height: 12,
    borderRadius: 5,
    background: "#151c29",
    marginTop: 12,
  },

  skeletonLineSmall: {
    width: "45%",
    height: 9,
    borderRadius: 5,
    background: "#111824",
    marginTop: 8,
  },

  emptyState: {
    minHeight: 320,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    border: "1px dashed #2a3547",
    borderRadius: 20,
    background: "#0d131e",
    padding: 30,
  },

  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    background: "#172131",
    color: "#8c9ab0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },

  emptyTitle: {
    margin: 0,
    fontSize: 18,
  },

  emptyText: {
    color: "#748196",
    fontSize: 13,
    margin: "7px 0 16px",
  },

  retryButton: {
    border: "none",
    background: "#ff385c",
    color: "white",
    borderRadius: 10,
    padding: "10px 16px",
    fontWeight: 800,
    cursor: "pointer",
  },

  footer: {
    borderTop: "1px solid #1b2432",
    background: "#080b12",
  },

  footerInner: {
    maxWidth: 1400,
    margin: "0 auto",
    padding: "20px 22px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    color: "#68758a",
    fontSize: 12,
  },

  footerLogo: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    color: "#a8b3c4",
    fontWeight: 800,
  },

  footerMark: {
    width: 25,
    height: 25,
    borderRadius: 8,
    background: "#ff385c",
    color: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  footerRight: {
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
};
