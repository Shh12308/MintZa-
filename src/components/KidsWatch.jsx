import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import shaka from "shaka-player";
import Hls from "hls.js";
import { BACKEND } from "../utils/api";

/*
  KidsWatch.jsx

  Assumes these are defined/imported elsewhere in your app:
  - CHILD_ID_KEY
  - LOCAL_PIN_KEY
  - LOCAL_SCHEDULE_KEY
  - unlockNowOnBackend()
  - isNowAllowed()

  Dark YouTube Kids-inspired design.
  No emoji characters — all UI icons are SVG.
*/

const API_BASE = String(BACKEND || "").replace(/\/$/, "");

/* =========================================================
   SVG ICONS
========================================================= */

function Icon({
  name,
  size = 22,
  strokeWidth = 2,
  className = ""
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": true
  };

  switch (name) {
    case "back":
      return (
        <svg {...common}>
          <path d="M19 12H5" />
          <path d="M12 19l-7-7 7-7" />
        </svg>
      );

    case "lock":
      return (
        <svg {...common}>
          <rect x="4" y="10" width="16" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          <path d="M12 14v3" />
        </svg>
      );

    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );

    case "flag":
      return (
        <svg {...common}>
          <path d="M5 21V4" />
          <path d="M5 4c4-3 6 3 14 0v9c-8 3-10-3-14 0" />
        </svg>
      );

    case "play":
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M8 5.5v13L19 12 8 5.5z" />
        </svg>
      );

    case "clock":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7v5l3 2" />
        </svg>
      );

    case "x":
      return (
        <svg {...common}>
          <path d="M6 6l12 12" />
          <path d="M18 6L6 18" />
        </svg>
      );

    case "check":
      return (
        <svg {...common}>
          <path d="M5 12l4 4L19 6" />
        </svg>
      );

    case "chevron":
      return (
        <svg {...common}>
          <path d="M9 18l6-6-6-6" />
        </svg>
      );

    case "video":
      return (
        <svg {...common}>
          <rect x="3" y="6" width="13" height="12" rx="2" />
          <path d="M16 10l5-3v10l-5-3z" />
        </svg>
      );

    case "alert":
      return (
        <svg {...common}>
          <path d="M12 3L2.8 19h18.4L12 3z" />
          <path d="M12 9v4" />
          <path d="M12 16h.01" />
        </svg>
      );

    default:
      return null;
  }
}

/* =========================================================
   HELPERS
========================================================= */

function getVideoUrl(video) {
  return video?.url || video?.video_url || video?.videoUrl || "";
}

function getThumbnail(video) {
  return (
    video?.thumbnail_url ||
    video?.thumbnail ||
    video?.thumbnailUrl ||
    ""
  );
}

function getTitle(video) {
  return video?.title || "Untitled video";
}

/* =========================================================
   KIDS WATCH
========================================================= */

export default function KidsWatch() {
  const { id } = useParams();
  const navigate = useNavigate();

  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const shakaRef = useRef(null);
  const countdownRef = useRef(null);

  const [video, setVideo] = useState(null);
  const [recommended, setRecommended] = useState([]);

  const [timeLeft, setTimeLeft] = useState(null);
  const [locked, setLocked] = useState(false);

  const [loading, setLoading] = useState(true);
  const [playerLoading, setPlayerLoading] = useState(false);

  const [reported, setReported] = useState(false);

  const [showCountdown, setShowCountdown] = useState(false);
  const [countdown, setCountdown] = useState(5);

  const [showPinModal, setShowPinModal] = useState(false);
  const [pinValue, setPinValue] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinError, setPinError] = useState("");

  const childId =
    localStorage.getItem(CHILD_ID_KEY) ||
    `child-${Math.floor(Math.random() * 1000000)}`;

  /* =======================================================
     LOAD VIDEO
  ======================================================= */

  useEffect(() => {
    let mounted = true;

    async function loadVideo() {
      setLoading(true);

      try {
        const response = await fetch(
          `${API_BASE}/api/kids/video/${id}`,
          {
            credentials: "include"
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load video");
        }

        const data = await response.json();

        if (mounted) {
          setVideo(data);
        }
      } catch (error) {
        console.error("Video load failed:", error);
      }

      try {
        const response = await fetch(
          `${API_BASE}/api/kids/recommended/${id}`,
          {
            credentials: "include"
          }
        );

        if (response.ok) {
          const data = await response.json();

          if (mounted) {
            setRecommended(Array.isArray(data) ? data : []);
          }
        }
      } catch (error) {
        console.error("Recommended videos failed:", error);
      }

      if (mounted) {
        setLoading(false);
      }
    }

    loadVideo();

    localStorage.setItem(CHILD_ID_KEY, childId);

    return () => {
      mounted = false;
    };
  }, [id]);

  /* =======================================================
     TIME / PARENTAL SCHEDULE
  ======================================================= */

  useEffect(() => {
    let mounted = true;

    async function loadTimeLeft() {
      try {
        const response = await fetch(
          `${API_BASE}/api/kids/time-left`,
          {
            credentials: "include"
          }
        );

        if (response.ok) {
          const data = await response.json();

          if (!mounted) return;

          const minutes = Number(data?.minutesLeft);

          if (!Number.isFinite(minutes) || minutes <= 0) {
            setTimeLeft(0);
            setLocked(true);
          } else {
            setTimeLeft(minutes);
            setLocked(false);
          }

          return;
        }
      } catch (error) {
        console.warn("Server time check failed");
      }

      /* Local fallback */

      try {
        const stored = localStorage.getItem(LOCAL_SCHEDULE_KEY);

        if (!stored) {
          setTimeLeft(0);
          setLocked(true);
          return;
        }

        const schedule = JSON.parse(stored);
        const status = isNowAllowed(schedule);

        if (status.locked) {
          setLocked(true);
          setTimeLeft(0);
        } else {
          setLocked(false);
          setTimeLeft(9999);
        }
      } catch (error) {
        console.error("Local schedule check failed:", error);
      }
    }

    loadTimeLeft();

    /*
      Re-check the backend periodically so the child device
      responds if a parent changes the allowance.
    */
    const interval = setInterval(loadTimeLeft, 30000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [id]);

  /* =======================================================
     PLAYER
  ======================================================= */

  useEffect(() => {
    const videoElement = videoRef.current;
    const source = getVideoUrl(video);

    if (!videoElement || !source) return;

    let cancelled = false;

    async function setupPlayer() {
      setPlayerLoading(true);

      /* Cleanup previous player */

      try {
        if (hlsRef.current) {
          hlsRef.current.destroy();
          hlsRef.current = null;
        }
      } catch {}

      try {
        if (shakaRef.current) {
          await shakaRef.current.destroy();
          shakaRef.current = null;
        }
      } catch {}

      videoElement.removeAttribute("src");
      videoElement.load();

      const lowerUrl = source.toLowerCase().split("?")[0];

      try {
        /* ================================================
           DASH
        ================================================ */

        if (lowerUrl.endsWith(".mpd")) {
          shaka.polyfill.installAll();

          if (!shaka.Player.isBrowserSupported()) {
            throw new Error("DASH is not supported in this browser");
          }

          const player = new shaka.Player(videoElement);

          shakaRef.current = player;

          player.addEventListener("error", event => {
            console.error("Shaka error:", event.detail);
          });

          await player.load(source);

          if (!cancelled) {
            setPlayerLoading(false);
          }

          return;
        }

        /* ================================================
           HLS
        ================================================ */

        if (lowerUrl.endsWith(".m3u8")) {
          if (Hls.isSupported()) {
            const hls = new Hls({
              enableWorker: true,
              lowLatencyMode: false
            });

            hlsRef.current = hls;

            hls.loadSource(source);
            hls.attachMedia(videoElement);

            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              if (!cancelled) {
                setPlayerLoading(false);
              }
            });

            hls.on(Hls.Events.ERROR, (_, data) => {
              if (data?.fatal) {
                console.error("HLS fatal error:", data);

                try {
                  hls.destroy();
                } catch {}
              }
            });

            return;
          }

          /* Safari / native HLS */

          if (videoElement.canPlayType("application/vnd.apple.mpegurl")) {
            videoElement.src = source;

            videoElement.addEventListener(
              "loadedmetadata",
              () => {
                if (!cancelled) {
                  setPlayerLoading(false);
                }
              },
              { once: true }
            );

            return;
          }
        }

        /* ================================================
           MP4 / NORMAL VIDEO
        ================================================ */

        videoElement.src = source;

        videoElement.addEventListener(
          "loadedmetadata",
          () => {
            if (!cancelled) {
              setPlayerLoading(false);
            }
          },
          { once: true }
        );

        videoElement.load();
      } catch (error) {
        console.error("Player setup failed:", error);

        if (!cancelled) {
          setPlayerLoading(false);
        }

        try {
          videoElement.src = source;
          videoElement.load();
        } catch {}
      }
    }

    setupPlayer();

    return () => {
      cancelled = true;

      try {
        if (hlsRef.current) {
          hlsRef.current.destroy();
          hlsRef.current = null;
        }
      } catch {}

      try {
        if (shakaRef.current) {
          shakaRef.current.destroy();
          shakaRef.current = null;
        }
      } catch {}

      try {
        videoElement.pause();
        videoElement.removeAttribute("src");
        videoElement.load();
      } catch {}
    };
  }, [video]);

  /* =======================================================
     WATCH HISTORY
  ======================================================= */

  async function saveWatchHistory() {
    try {
      await fetch(`${API_BASE}/api/kids/history`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          videoId: id
        })
      });
    } catch (error) {
      console.warn("Watch history failed:", error);
    }
  }

  /* =======================================================
     NEXT VIDEO
  ======================================================= */

  function cancelCountdown() {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }

    setShowCountdown(false);
    setCountdown(5);
  }

  function startCountdown() {
    if (!recommended?.length) return;

    if (countdownRef.current) {
      clearInterval(countdownRef.current);
    }

    setShowCountdown(true);
    setCountdown(5);

    let remaining = 5;

    countdownRef.current = setInterval(() => {
      remaining -= 1;

      setCountdown(remaining);

      if (remaining <= 0) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;

        const nextId = recommended[0]?.id;

        if (nextId) {
          navigate(`/kids-watch/${nextId}`);
        }
      }
    }, 1000);
  }

  useEffect(() => {
    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
      }
    };
  }, []);

  /* =======================================================
     REPORT
  ======================================================= */

  async function reportVideo() {
    if (reported) return;

    try {
      const response = await fetch(
        `${API_BASE}/api/kids/report/${id}`,
        {
          method: "POST",
          credentials: "include"
        }
      );

      if (!response.ok) {
        throw new Error("Report failed");
      }

      setReported(true);
    } catch (error) {
      console.error("Report failed:", error);
      setPinError("");
      alert("Unable to report this video right now.");
    }
  }

  /* =======================================================
     PIN UNLOCK
  ======================================================= */

  function openPinModal() {
    setPinValue("");
    setPinError("");
    setShowPinModal(true);
  }

  function closePinModal() {
    if (pinLoading) return;

    setShowPinModal(false);
    setPinValue("");
    setPinError("");
  }

  async function submitUnlockPin() {
    setPinError("");

    if (!/^\d{6}$/.test(pinValue)) {
      setPinError("Enter the 6-digit parent PIN.");
      return;
    }

    setPinLoading(true);

    try {
      try {
        await unlockNowOnBackend(childId, pinValue);

        handleSuccessfulUnlock();
        return;
      } catch (serverError) {
        console.warn("Server unlock failed:", serverError);
      }

      /* Local PIN fallback */

      const localPin = localStorage.getItem(LOCAL_PIN_KEY);

      if (localPin && localPin === pinValue) {
        applyLocalOverrideFor30Min();
        handleSuccessfulUnlock();
        return;
      }

      setPinError("That PIN could not unlock this account.");
    } finally {
      setPinLoading(false);
    }
  }

  function handleSuccessfulUnlock() {
    setShowPinModal(false);
    setPinValue("");
    setPinError("");

    setLocked(false);
    setTimeLeft(previous => {
      if (previous && previous > 0 && previous < 9999) {
        return previous;
      }

      return 30;
    });

    setTimeout(() => {
      try {
        videoRef.current?.play();
      } catch {}
    }, 300);
  }

  function applyLocalOverrideFor30Min() {
    try {
      const now = new Date();

      const end = new Date(
        now.getTime() + 30 * 60 * 1000
      );

      const today = now.toLocaleString(
        "en-US",
        {
          weekday: "long"
        }
      );

      const stored =
        localStorage.getItem(LOCAL_SCHEDULE_KEY);

      const schedule = stored
        ? JSON.parse(stored)
        : {};

      schedule[today] = {
        start: `${String(now.getHours()).padStart(2, "0")}:${String(
          now.getMinutes()
        ).padStart(2, "0")}`,

        end: `${String(end.getHours()).padStart(2, "0")}:${String(
          end.getMinutes()
        ).padStart(2, "0")}`
      };

      localStorage.setItem(
        LOCAL_SCHEDULE_KEY,
        JSON.stringify(schedule)
      );
    } catch (error) {
      console.error(
        "Failed to apply local override:",
        error
      );
    }
  }

  /* =======================================================
     LOCK SCREEN
  ======================================================= */

  if (locked) {
    return (
      <div className="kids-page">
        <div className="kids-lock-screen">
          <div className="lock-icon-circle">
            <Icon
              name="lock"
              size={42}
              strokeWidth={1.8}
            />
          </div>

          <h1>Screen time is finished</h1>

          <p>
            Ask a parent to unlock more screen time.
          </p>

          <button
            className="kids-primary-button"
            onClick={openPinModal}
          >
            <Icon name="shield" size={20} />
            Parent Unlock
          </button>

          <button
            className="kids-secondary-button"
            onClick={() => navigate("/")}
          >
            <Icon name="back" size={19} />
            Back to videos
          </button>
        </div>

        {showPinModal && (
          <PinModal
            pinValue={pinValue}
            setPinValue={setPinValue}
            pinError={pinError}
            pinLoading={pinLoading}
            onSubmit={submitUnlockPin}
            onClose={closePinModal}
          />
        )}
      </div>
    );
  }

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return (
      <div className="kids-page">
        <div className="kids-loading">
          <div className="loading-spinner" />
          <p>Loading video...</p>
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="kids-page">
        <div className="kids-error">
          <div className="error-icon">
            <Icon name="video" size={34} />
          </div>

          <h2>Video unavailable</h2>

          <p>
            We couldn't load this video right now.
          </p>

          <button
            className="kids-primary-button"
            onClick={() => navigate(-1)}
          >
            <Icon name="back" size={19} />
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const source = getVideoUrl(video);
  const thumbnail = getThumbnail(video);

  /* =======================================================
     MAIN PAGE
  ======================================================= */

  return (
    <div className="kids-page">
      <style>{styles}</style>

      {/* =================================================
          TOP NAVIGATION
      ================================================= */}

      <header className="kids-header">
        <div className="kids-header-inner">

          <button
            className="kids-back-button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <Icon name="back" size={21} />
            <span>Back</span>
          </button>

          <div className="kids-logo">
            <div className="kids-logo-mark">
              <Icon
                name="play"
                size={19}
              />
            </div>

            <span>Kids</span>
          </div>

          <div className="kids-header-actions">

            <div className="time-pill">
              <Icon name="clock" size={17} />

              <span>
                {typeof timeLeft === "number" &&
                timeLeft < 9999
                  ? `${timeLeft} min left`
                  : "Screen time"}
              </span>
            </div>

            <button
              className="parent-button"
              onClick={openPinModal}
            >
              <Icon name="shield" size={18} />
              <span>Parent</span>
            </button>

          </div>
        </div>
      </header>

      {/* =================================================
          CONTENT
      ================================================= */}

      <main className="kids-content">

        {/* VIDEO */}

        <section className="player-section">

          <div className="player-shell">

            {playerLoading && (
              <div className="player-loading">
                <div className="loading-spinner" />
              </div>
            )}

            <video
              ref={videoRef}
              key={source}
              poster={thumbnail || undefined}
              controls
              playsInline
              preload="metadata"
              className="kids-video"
              onPlay={saveWatchHistory}
              onEnded={startCountdown}
            />

            {/* NEXT VIDEO */}

            {showCountdown &&
              recommended.length > 0 && (
                <div className="next-overlay">

                  <div className="next-card">

                    <div className="next-label">
                      Up next
                    </div>

                    <div className="next-count">
                      {countdown}
                    </div>

                    <h3>
                      {getTitle(recommended[0])}
                    </h3>

                    <div className="next-actions">

                      <button
                        className="next-play-button"
                        onClick={() => {
                          const nextId =
                            recommended[0]?.id;

                          if (nextId) {
                            navigate(
                              `/kids-watch/${nextId}`
                            );
                          }
                        }}
                      >
                        <Icon
                          name="play"
                          size={18}
                        />
                        Play now
                      </button>

                      <button
                        className="next-cancel-button"
                        onClick={cancelCountdown}
                      >
                        Cancel
                      </button>

                    </div>
                  </div>

                </div>
              )}
          </div>

          {/* VIDEO INFORMATION */}

          <div className="video-info">

            <div className="video-title-area">

              <h1>{getTitle(video)}</h1>

              {video?.author_name && (
                <p className="creator-name">
                  {video.author_name}
                </p>
              )}

            </div>

            <button
              className={`report-button ${
                reported ? "reported" : ""
              }`}
              disabled={reported}
              onClick={reportVideo}
            >
              <Icon
                name={reported ? "check" : "flag"}
                size={17}
              />

              {reported
                ? "Reported"
                : "Report"}
            </button>

          </div>

          {video?.description && (
            <div className="description-card">
              {video.description}
            </div>
          )}

        </section>

        {/* =================================================
            RECOMMENDED
        ================================================= */}

        {recommended.length > 0 && (
          <section className="recommended-section">

            <div className="section-heading">

              <div>
                <h2>More videos</h2>
                <p>Find something fun to watch next.</p>
              </div>

              <Icon
                name="chevron"
                size={22}
              />

            </div>

            <div className="kids-video-grid">

              {recommended.map((item) => {

                const thumb = getThumbnail(item);

                return (
                  <button
                    key={item.id}
                    className="video-card"
                    onClick={() =>
                      navigate(
                        `/kids-watch/${item.id}`
                      )
                    }
                  >

                    <div className="thumbnail-wrapper">

                      {thumb ? (
                        <img
                          src={thumb}
                          alt=""
                          className="video-thumbnail"
                          loading="lazy"
                        />
                      ) : (
                        <div className="thumbnail-placeholder">
                          <Icon
                            name="video"
                            size={32}
                          />
                        </div>
                      )}

                      <div className="thumbnail-play">
                        <Icon
                          name="play"
                          size={17}
                        />
                      </div>

                    </div>

                    <div className="card-text">

                      <h3>
                        {getTitle(item)}
                      </h3>

                      {item?.author_name && (
                        <p>
                          {item.author_name}
                        </p>
                      )}

                    </div>

                  </button>
                );
              })}

            </div>

          </section>
        )}

      </main>

      {/* =================================================
          PIN MODAL
      ================================================= */}

      {showPinModal && (
        <PinModal
          pinValue={pinValue}
          setPinValue={setPinValue}
          pinError={pinError}
          pinLoading={pinLoading}
          onSubmit={submitUnlockPin}
          onClose={closePinModal}
        />
      )}
    </div>
  );
}

/* =========================================================
   PIN MODAL
========================================================= */

function PinModal({
  pinValue,
  setPinValue,
  pinError,
  pinLoading,
  onSubmit,
  onClose
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !pinLoading
        ) {
          onClose();
        }
      }}
    >
      <div className="pin-modal">

        <button
          className="modal-close"
          onClick={onClose}
          disabled={pinLoading}
          aria-label="Close"
        >
          <Icon name="x" size={20} />
        </button>

        <div className="pin-icon">
          <Icon
            name="shield"
            size={30}
          />
        </div>

        <h2>Parent unlock</h2>

        <p>
          Enter the 6-digit parent PIN to add
          more screen time.
        </p>

        <input
          autoFocus
          inputMode="numeric"
          type="password"
          maxLength={6}
          value={pinValue}
          onChange={(event) =>
            setPinValue(
              event.target.value
                .replace(/\D/g, "")
                .slice(0, 6)
            )
          }
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              onSubmit();
            }
          }}
          placeholder="••••••"
          className="pin-input"
        />

        {pinError && (
          <div className="pin-error">
            <Icon name="alert" size={16} />
            {pinError}
          </div>
        )}

        <button
          className="unlock-button"
          onClick={onSubmit}
          disabled={pinLoading}
        >
          {pinLoading ? (
            <>
              <span className="button-spinner" />
              Checking...
            </>
          ) : (
            <>
              <Icon name="lock" size={18} />
              Unlock screen time
            </>
          )}
        </button>

        <button
          className="cancel-button"
          onClick={onClose}
          disabled={pinLoading}
        >
          Cancel
        </button>

      </div>
    </div>
  );
}

/* =========================================================
   DARK YOUTUBE KIDS-INSPIRED STYLES
========================================================= */

const styles = `
  * {
    box-sizing: border-box;
  }

  .kids-page {
    min-height: 100vh;
    background:
      radial-gradient(
        circle at 20% 0%,
        rgba(80, 70, 160, 0.16),
        transparent 30%
      ),
      #090a0f;
    color: #f8fafc;
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      sans-serif;
  }

  /* HEADER */

  .kids-header {
    position: sticky;
    top: 0;
    z-index: 100;
    background: rgba(9, 10, 15, 0.94);
    backdrop-filter: blur(18px);
    border-bottom: 1px solid rgba(255,255,255,0.07);
  }

  .kids-header-inner {
    max-width: 1400px;
    margin: auto;
    height: 68px;
    padding: 0 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
  }

  .kids-logo {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 21px;
    font-weight: 900;
    letter-spacing: -0.6px;
  }

  .kids-logo-mark {
    width: 34px;
    height: 34px;
    border-radius: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #ff385c;
    color: white;
    box-shadow: 0 5px 20px rgba(255,56,92,0.25);
  }

  .kids-back-button,
  .parent-button,
  .report-button,
  .next-play-button,
  .next-cancel-button,
  .kids-primary-button,
  .kids-secondary-button {
    border: 0;
    cursor: pointer;
    font: inherit;
  }

  .kids-back-button {
    display: flex;
    align-items: center;
    gap: 8px;
    background: #171922;
    color: #f1f5f9;
    padding: 9px 14px;
    border-radius: 12px;
    border: 1px solid rgba(255,255,255,0.07);
    transition: 0.2s ease;
  }

  .kids-back-button:hover {
    background: #20232e;
  }

  .kids-header-actions {
    display: flex;
    align-items: center;
    gap: 9px;
  }

  .time-pill {
    display: flex;
    align-items: center;
    gap: 7px;
    background: #151720;
    color: #cbd5e1;
    padding: 9px 13px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 700;
    border: 1px solid rgba(255,255,255,0.06);
  }

  .parent-button {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 9px 14px;
    border-radius: 12px;
    background: #f43f5e;
    color: white;
    font-weight: 800;
    font-size: 13px;
    transition: 0.2s ease;
    box-shadow: 0 5px 18px rgba(244,63,94,0.18);
  }

  .parent-button:hover {
    background: #fb7185;
    transform: translateY(-1px);
  }

  /* MAIN */

  .kids-content {
    width: min(1400px, 100%);
    margin: auto;
    padding: 24px;
  }

  .player-section {
    width: 100%;
  }

  .player-shell {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    max-height: 720px;
    overflow: hidden;
    background: #000;
    border-radius: 20px;
    border: 1px solid rgba(255,255,255,0.08);
    box-shadow:
      0 20px 60px rgba(0,0,0,0.35);
  }

  .kids-video {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: contain;
    background: #000;
  }

  .player-loading {
    position: absolute;
    inset: 0;
    z-index: 5;
    pointer-events: none;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0,0,0,0.25);
  }

  .loading-spinner,
  .button-spinner {
    border: 3px solid rgba(255,255,255,0.18);
    border-top-color: #fff;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  .loading-spinner {
    width: 38px;
    height: 38px;
  }

  .button-spinner {
    width: 16px;
    height: 16px;
    border-width: 2px;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* NEXT */

  .next-overlay {
    position: absolute;
    inset: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(3,4,8,0.76);
    backdrop-filter: blur(7px);
  }

  .next-card {
    width: min(390px, 100%);
    padding: 28px;
    text-align: center;
    border-radius: 22px;
    background: #171922;
    border: 1px solid rgba(255,255,255,0.09);
    box-shadow: 0 20px 60px rgba(0,0,0,0.5);
  }

  .next-label {
    color: #a5b4fc;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    font-size: 11px;
    font-weight: 900;
  }

  .next-count {
    margin: 6px 0;
    font-size: 58px;
    line-height: 1;
    font-weight: 950;
  }

  .next-card h3 {
    margin: 8px 0 20px;
    font-size: 18px;
  }

  .next-actions {
    display: flex;
    gap: 8px;
  }

  .next-play-button,
  .next-cancel-button {
    flex: 1;
    min-height: 42px;
    border-radius: 11px;
    font-weight: 800;
  }

  .next-play-button {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 7px;
    background: #ff385c;
    color: white;
  }

  .next-cancel-button {
    background: #292c37;
    color: #e2e8f0;
  }

  /* VIDEO INFO */

  .video-info {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 20px;
    padding: 20px 3px 0;
  }

  .video-title-area {
    min-width: 0;
  }

  .video-title-area h1 {
    margin: 0;
    font-size: clamp(21px, 2.3vw, 30px);
    line-height: 1.2;
    letter-spacing: -0.7px;
  }

  .creator-name {
    margin: 8px 0 0;
    color: #94a3b8;
    font-size: 14px;
  }

  .report-button {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 9px 13px;
    border-radius: 11px;
    background: #171922;
    color: #cbd5e1;
    border: 1px solid rgba(255,255,255,0.07);
    font-size: 13px;
    font-weight: 800;
  }

  .report-button:hover:not(:disabled) {
    background: #242631;
  }

  .report-button.reported {
    color: #86efac;
  }

  .description-card {
    margin-top: 15px;
    padding: 15px;
    border-radius: 14px;
    background: #11131b;
    color: #aab4c4;
    line-height: 1.6;
    font-size: 14px;
    border: 1px solid rgba(255,255,255,0.05);
  }

  /* RECOMMENDED */

  .recommended-section {
    margin-top: 38px;
    padding-bottom: 40px;
  }

  .section-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 18px;
  }

  .section-heading h2 {
    margin: 0;
    font-size: 23px;
    letter-spacing: -0.4px;
  }

  .section-heading p {
    margin: 5px 0 0;
    color: #778296;
    font-size: 13px;
  }

  .kids-video-grid {
    display: grid;
    grid-template-columns:
      repeat(auto-fill, minmax(210px, 1fr));
    gap: 18px;
  }

  .video-card {
    padding: 0;
    border: 0;
    text-align: left;
    cursor: pointer;
    background: transparent;
    color: white;
    font: inherit;
  }

  .thumbnail-wrapper {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    border-radius: 15px;
    background: #181b25;
    border: 1px solid rgba(255,255,255,0.06);
  }

  .video-thumbnail {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: transform 0.25s ease;
  }

  .video-card:hover .video-thumbnail {
    transform: scale(1.04);
  }

  .thumbnail-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #657087;
  }

  .thumbnail-play {
    position: absolute;
    right: 9px;
    bottom: 9px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(8,9,13,0.88);
    color: white;
    opacity: 0;
    transform: translateY(4px);
    transition: 0.2s ease;
  }

  .video-card:hover .thumbnail-play {
    opacity: 1;
    transform: translateY(0);
  }

  .card-text {
    padding: 9px 3px 0;
  }

  .card-text h3 {
    margin: 0;
    font-size: 14px;
    line-height: 1.4;
    font-weight: 800;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .card-text p {
    margin: 5px 0 0;
    color: #707b8e;
    font-size: 12px;
  }

  /* LOCK */

  .kids-lock-screen,
  .kids-loading,
  .kids-error {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    text-align: center;
    padding: 24px;
  }

  .kids-lock-screen h1,
  .kids-error h2 {
    margin: 18px 0 8px;
    font-size: 28px;
    letter-spacing: -0.6px;
  }

  .kids-lock-screen p,
  .kids-error p {
    max-width: 430px;
    color: #8994a8;
    line-height: 1.6;
    margin: 0 0 20px;
  }

  .lock-icon-circle,
  .error-icon,
  .pin-icon {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .lock-icon-circle {
    width: 90px;
    height: 90px;
    border-radius: 28px;
    background: #191b26;
    color: #a5b4fc;
    border: 1px solid rgba(165,180,252,0.15);
  }

  .error-icon {
    width: 70px;
    height: 70px;
    border-radius: 22px;
    background: #191b26;
    color: #fb7185;
  }

  .kids-primary-button,
  .kids-secondary-button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-width: 190px;
    padding: 12px 18px;
    border-radius: 12px;
    font-weight: 800;
  }

  .kids-primary-button {
    background: #ff385c;
    color: white;
  }

  .kids-secondary-button {
    margin-top: 9px;
    background: #181b24;
    color: #dbe2ec;
  }

  /* MODAL */

  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(0,0,0,0.72);
    backdrop-filter: blur(8px);
  }

  .pin-modal {
    position: relative;
    width: min(410px, 100%);
    padding: 30px;
    border-radius: 23px;
    background: #12141c;
    border: 1px solid rgba(255,255,255,0.09);
    box-shadow: 0 30px 90px rgba(0,0,0,0.65);
  }

  .modal-close {
    position: absolute;
    top: 15px;
    right: 15px;
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 0;
    border-radius: 10px;
    background: #20232d;
    color: #aeb8c8;
    cursor: pointer;
  }

  .pin-icon {
    width: 58px;
    height: 58px;
    margin-bottom: 18px;
    border-radius: 18px;
    background: rgba(165,180,252,0.1);
    color: #a5b4fc;
  }

  .pin-modal h2 {
    margin: 0;
    font-size: 23px;
  }

  .pin-modal > p {
    color: #8994a8;
    font-size: 14px;
    line-height: 1.55;
    margin: 8px 0 20px;
  }

  .pin-input {
    width: 100%;
    height: 54px;
    padding: 0 14px;
    border-radius: 13px;
    border: 1px solid #2a2e3a;
    background: #090b10;
    color: white;
    outline: none;
    text-align: center;
    font-size: 25px;
    letter-spacing: 8px;
  }

  .pin-input:focus {
    border-color: #818cf8;
    box-shadow: 0 0 0 3px rgba(129,140,248,0.12);
  }

  .pin-error {
    margin-top: 9px;
    display: flex;
    align-items: center;
    gap: 7px;
    color: #fb7185;
    font-size: 13px;
  }

  .unlock-button,
  .cancel-button {
    width: 100%;
    height: 46px;
    margin-top: 13px;
    border: 0;
    border-radius: 12px;
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }

  .unlock-button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: #ff385c;
    color: white;
  }

  .unlock-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .cancel-button {
    margin-top: 8px;
    background: #20232d;
    color: #d4dbe7;
  }

  @media (max-width: 700px) {

    .kids-header-inner {
      height: 60px;
      padding: 0 13px;
    }

    .kids-logo {
      font-size: 18px;
    }

    .kids-logo-mark {
      width: 30px;
      height: 30px;
    }

    .kids-back-button span,
    .time-pill span {
      display: none;
    }

    .kids-back-button {
      width: 38px;
      height: 38px;
      padding: 0;
      justify-content: center;
    }

    .parent-button {
      width: 40px;
      height: 38px;
      padding: 0;
      justify-content: center;
    }

    .parent-button span {
      display: none;
    }

    .kids-content {
      padding: 12px;
    }

    .player-shell {
      border-radius: 13px;
    }

    .video-info {
      flex-direction: column;
      gap: 12px;
    }

    .report-button {
      width: 100%;
      justify-content: center;
    }

    .kids-video-grid {
      grid-template-columns:
        repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .thumbnail-wrapper {
      border-radius: 11px;
    }

    .card-text h3 {
      font-size: 13px;
    }

    .recommended-section {
      margin-top: 28px;
    }
  }

  @media (max-width: 420px) {

    .kids-video-grid {
      grid-template-columns: 1fr;
    }

    .next-card {
      padding: 22px;
    }

    .pin-modal {
      padding: 24px;
    }
  }
`;
