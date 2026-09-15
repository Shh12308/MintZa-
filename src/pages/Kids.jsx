import React, { useEffect, useState } from "react";
import {
  Routes,
  Route,
  useNavigate,
  useParams,
  Link,
} from "react-router-dom";
import { BACKEND } from "../utils/api";

/* ---------------- CONFIG ---------------- */

const LOCAL_SCHEDULE_KEY = "mintza_screen_schedule_local";

/* ---------------- LIVE CLOCK ---------------- */

function useLiveTime() {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return now;
}

/* ---------------- TIME LOGIC ---------------- */

const WEEK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const hmToMinutes = (hm) => {
  if (!hm) return null;

  const [hours, minutes] = hm.split(":").map(Number);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes)
  ) {
    return null;
  }

  return hours * 60 + minutes;
};

function isNowAllowed(schedule) {
  try {
    if (!schedule || typeof schedule !== "object") {
      return { locked: false };
    }

    const now = new Date();

    const day = now.toLocaleString("en-US", {
      weekday: "long",
    });

    const entry = schedule?.[day];

    if (!entry) {
      return { locked: false };
    }

    const start = hmToMinutes(entry.start);
    const end = hmToMinutes(entry.end);

    if (start === null || end === null) {
      return { locked: false };
    }

    const current =
      now.getHours() * 60 + now.getMinutes();

    const allowed =
      start <= end
        ? current >= start && current <= end
        : current >= start || current <= end;

    return {
      locked: !allowed,
    };
  } catch (error) {
    console.error("Schedule check failed:", error);
    return { locked: false };
  }
}

/* ---------------- API HELPERS ---------------- */

async function apiFetch(path) {
  const cleanBackend = String(BACKEND || "").replace(/\/$/, "");

  const cleanPath = path.startsWith("/")
    ? path
    : `/${path}`;

  const response = await fetch(
    `${cleanBackend}${cleanPath}`
  );

  if (!response.ok) {
    throw new Error(
      `Request failed: ${response.status}`
    );
  }

  return response.json();
}

/* ---------------- SHARED UI ---------------- */

function KidsLogo() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2 no-underline"
    >
      <div className="w-11 h-11 rounded-full bg-red-500 flex items-center justify-center shadow-md">
        <span className="text-white text-xl">
          ▶
        </span>
      </div>

      <div>
        <div className="font-black text-2xl tracking-tight text-gray-900 leading-none">
          MintZa
        </div>

        <div className="font-bold text-sm text-red-500 leading-none mt-1">
          KIDS
        </div>
      </div>
    </Link>
  );
}

function KidsHeader() {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <KidsLogo />

        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-full bg-yellow-300 hover:bg-yellow-400 text-gray-900 font-bold transition"
          >
            🏠 Home
          </Link>

          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-black">
            K
          </div>
        </div>
      </div>
    </header>
  );
}

function CategoryBar() {
  const categories = [
    ["🌟", "All"],
    ["🎵", "Music"],
    ["🐻", "Animals"],
    ["🚗", "Cars"],
    ["🎨", "Art"],
    ["⚽", "Sports"],
    ["🔬", "Learning"],
    ["🎮", "Games"],
  ];

  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
      {categories.map(([icon, label]) => (
        <button
          key={label}
          className="flex-shrink-0 px-5 py-2.5 rounded-full bg-white border border-gray-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition font-bold text-gray-700"
        >
          <span className="mr-1">{icon}</span>
          {label}
        </button>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="py-20 text-center">
      <div className="text-6xl mb-4">🎈</div>

      <h2 className="text-2xl font-black text-gray-800">
        No videos yet
      </h2>

      <p className="text-gray-500 mt-2">
        Check back soon for more fun videos!
      </p>
    </div>
  );
}

function LoadingCards() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse"
        >
          <div className="aspect-video rounded-2xl bg-gray-200" />

          <div className="h-4 bg-gray-200 rounded mt-3 w-4/5" />

          <div className="h-3 bg-gray-200 rounded mt-2 w-2/5" />
        </div>
      ))}
    </div>
  );
}

/* ---------------- VIDEO CARD ---------------- */

function VideoCard({ video }) {
  const thumbnail =
    video.thumbnail_url ||
    video.thumbnail ||
    video.poster ||
    "";

  return (
    <Link
      to={`/watch/${video.id}`}
      className="group block no-underline"
    >
      <div className="relative overflow-hidden rounded-2xl bg-gray-200 aspect-video shadow-sm group-hover:shadow-xl transition-all duration-200">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={video.title || "Kids video"}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-yellow-300 via-pink-300 to-blue-400 flex items-center justify-center">
            <span className="text-5xl">▶️</span>
          </div>
        )}

        <div className="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-black/80 text-white text-xs font-bold">
          ▶ Watch
        </div>
      </div>

      <div className="pt-3 px-1">
        <h3 className="font-black text-gray-800 text-base sm:text-lg leading-tight line-clamp-2 group-hover:text-red-500 transition">
          {video.title || "Untitled video"}
        </h3>

        <div className="flex items-center gap-2 mt-2 text-sm text-gray-500">
          <div className="w-7 h-7 rounded-full bg-blue-400 flex items-center justify-center text-white text-xs font-bold">
            K
          </div>

          <span className="truncate">
            {video.author_name ||
              video.channel_name ||
              "MintZa Kids"}
          </span>
        </div>

        {(video.views !== undefined ||
          video.view_count !== undefined) && (
          <div className="text-xs text-gray-400 mt-1 ml-9">
            {Number(
              video.views ?? video.view_count ?? 0
            ).toLocaleString()}{" "}
            views
          </div>
        )}
      </div>
    </Link>
  );
}

/* ---------------- KIDS BROWSE ---------------- */

function KidsBrowse() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadVideos() {
      try {
        setLoading(true);
        setError("");

        const data = await apiFetch(
          "/api/kids/videos"
        );

        if (cancelled) return;

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.videos)
          ? data.videos
          : Array.isArray(data?.data)
          ? data.data
          : [];

        setVideos(list);
      } catch (err) {
        console.error(
          "Kids videos failed:",
          err
        );

        if (!cancelled) {
          setError(
            "We couldn't load the videos right now."
          );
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

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-gray-900">
      <KidsHeader />

      {/* Hero */}

      <section className="bg-gradient-to-r from-yellow-300 via-pink-300 to-blue-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-white/80 px-4 py-2 rounded-full font-black text-sm mb-4">
              🌈 Welcome to MintZa Kids
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-gray-900">
              Fun videos.
              <br />
              Happy learning.
            </h1>

            <p className="text-lg sm:text-xl font-semibold text-gray-700 mt-4 max-w-xl">
              Discover kid-friendly videos made for
              little explorers.
            </p>
          </div>
        </div>
      </section>

      {/* Content */}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7">
        <CategoryBar />

        <div className="mt-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black">
              🎬 Recommended for you
            </h2>

            <p className="text-gray-500 mt-1">
              Pick something fun to watch!
            </p>
          </div>

          <div className="hidden sm:block text-sm font-bold text-gray-400">
            {videos.length} videos
          </div>
        </div>

        <div className="mt-6">
          {loading ? (
            <LoadingCards />
          ) : error ? (
            <div className="bg-white rounded-3xl p-10 text-center shadow-sm">
              <div className="text-5xl mb-3">
                😕
              </div>

              <h3 className="font-black text-xl">
                Oops!
              </h3>

              <p className="text-gray-500 mt-1">
                {error}
              </p>

              <button
                onClick={() =>
                  window.location.reload()
                }
                className="mt-5 px-6 py-3 rounded-full bg-red-500 hover:bg-red-600 text-white font-black"
              >
                Try Again
              </button>
            </div>
          ) : videos.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-8">
              {videos.map((video, index) => (
                <VideoCard
                  key={video.id ?? index}
                  video={video}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

/* ---------------- LOCK SCREEN ---------------- */

function KidsLockScreen({
  title = "Screen time is finished",
  message = "Come back when your next watch time starts!",
  onHome,
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-400 via-purple-400 to-pink-400 flex items-center justify-center p-5">
      <div className="bg-white rounded-[2rem] shadow-2xl max-w-md w-full p-8 sm:p-10 text-center">
        <div className="text-7xl mb-5">
          🔒
        </div>

        <h1 className="text-3xl font-black text-gray-900">
          {title}
        </h1>

        <p className="text-gray-500 font-medium mt-3">
          {message}
        </p>

        <button
          onClick={onHome}
          className="mt-7 w-full py-3.5 rounded-full bg-yellow-300 hover:bg-yellow-400 text-gray-900 font-black transition"
        >
          🏠 Go Home
        </button>
      </div>
    </div>
  );
}

/* ---------------- WATCH PAGE ---------------- */

function KidsWatch() {
  const { id } = useParams();
  const navigate = useNavigate();
  const now = useLiveTime();

  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [scheduleLocked, setScheduleLocked] =
    useState(false);

  /*
    Demo watch limit.

    Change this to the real value later, or remove
    the timer if the backend controls screen time.
  */
  const [startTime] = useState(() =>
    Date.now()
  );

  const limit = 60 * 1000;

  const timeLeft = Math.max(
    0,
    Math.floor(
      (limit - (now - startTime)) / 1000
    )
  );

  /* Load video */

  useEffect(() => {
    let cancelled = false;

    async function loadVideo() {
      try {
        setLoading(true);
        setError("");

        const data = await apiFetch(
          `/api/kids/video/${encodeURIComponent(id)}`
        );

        if (!cancelled) {
          setVideo(
            data?.video ??
              data?.data ??
              data
          );
        }
      } catch (err) {
        console.error(
          "Kids video failed:",
          err
        );

        if (!cancelled) {
          setError(
            "This video could not be loaded."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (id) {
      loadVideo();
    }

    return () => {
      cancelled = true;
    };
  }, [id]);

  /* Schedule */

  useEffect(() => {
    function checkSchedule() {
      try {
        const stored =
          localStorage.getItem(
            LOCAL_SCHEDULE_KEY
          );

        if (!stored) {
          setScheduleLocked(false);
          return;
        }

        const schedule = JSON.parse(stored);

        setScheduleLocked(
          isNowAllowed(schedule).locked
        );
      } catch (error) {
        console.error(
          "Schedule parse failed:",
          error
        );

        setScheduleLocked(false);
      }
    }

    checkSchedule();

    const timer = setInterval(
      checkSchedule,
      1000
    );

    return () => clearInterval(timer);
  }, []);

  const locked =
    scheduleLocked || timeLeft <= 0;

  if (locked) {
    return (
      <KidsLockScreen
        onHome={() => navigate("/")}
      />
    );
  }

  const videoUrl =
    video?.video_url ||
    video?.videoUrl ||
    video?.url;

  const thumbnail =
    video?.thumbnail_url ||
    video?.thumbnail ||
    video?.poster;

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <KidsHeader />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
        {/* Top controls */}

        <div className="flex items-center justify-between gap-3 mb-5">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white rounded-full border border-gray-200 shadow-sm hover:shadow-md font-black text-gray-700 transition"
          >
            ← Back
          </button>

          <div className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-yellow-300 text-gray-900 font-black shadow-sm">
            ⏱ {timeLeft}s
          </div>
        </div>

        {/* Video */}

        <div className="bg-black rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl">
          {loading ? (
            <div className="aspect-video flex items-center justify-center text-white">
              <div className="text-center">
                <div className="text-5xl mb-3 animate-bounce">
                  🎬
                </div>

                <p className="font-bold">
                  Loading video...
                </p>
              </div>
            </div>
          ) : error ? (
            <div className="aspect-video flex items-center justify-center text-white px-6">
              <div className="text-center">
                <div className="text-5xl mb-3">
                  😕
                </div>

                <p className="font-bold">
                  {error}
                </p>

                <button
                  onClick={() =>
                    window.location.reload()
                  }
                  className="mt-4 px-5 py-2 rounded-full bg-white text-gray-900 font-black"
                >
                  Try Again
                </button>
              </div>
            </div>
          ) : videoUrl ? (
            <video
              controls
              playsInline
              preload="metadata"
              poster={thumbnail}
              className="w-full aspect-video object-contain bg-black"
              src={videoUrl}
              onError={(event) => {
                console.error(
                  "Video playback error",
                  event
                );
              }}
            />
          ) : (
            <div className="aspect-video flex items-center justify-center text-white">
              <div className="text-center">
                <div className="text-5xl mb-3">
                  🎈
                </div>

                <p className="font-bold">
                  Video unavailable
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Video information */}

        {!loading && video && (
          <div className="mt-5 bg-white rounded-3xl p-5 sm:p-7 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-gray-900">
                  {video.title ||
                    "Untitled video"}
                </h1>

                <div className="flex items-center gap-3 mt-4">
                  <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-black">
                    K
                  </div>

                  <div>
                    <div className="font-black text-gray-800">
                      {video.author_name ||
                        video.channel_name ||
                        "MintZa Kids"}
                    </div>

                    <div className="text-xs text-gray-400">
                      Kid-friendly channel
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  className="px-5 py-2.5 rounded-full bg-yellow-300 hover:bg-yellow-400 font-black transition"
                  onClick={() =>
                    alert(
                      "Thanks! A parent or guardian can review this report."
                    )
                  }
                >
                  🚩 Report
                </button>
              </div>
            </div>

            {video.description && (
              <div className="mt-5 pt-5 border-t border-gray-100">
                <p className="text-gray-600 whitespace-pre-wrap leading-relaxed">
                  {video.description}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Related videos */}

        <div className="mt-8">
          <h2 className="text-2xl font-black text-gray-900 mb-5">
            🌟 More fun videos
          </h2>

          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-red-500 hover:bg-red-600 text-white font-black transition"
          >
            See all videos →
          </Link>
        </div>
      </main>
    </div>
  );
}

/* ---------------- MAIN PORTAL ---------------- */

function KidsPortal() {
  const now = useLiveTime();
  const navigate = useNavigate();

  const [locked, setLocked] = useState(false);

  useEffect(() => {
    function checkSchedule() {
      try {
        const stored =
          localStorage.getItem(
            LOCAL_SCHEDULE_KEY
          );

        if (!stored) {
          setLocked(false);
          return;
        }

        const schedule = JSON.parse(stored);

        setLocked(
          isNowAllowed(schedule).locked
        );
      } catch (error) {
        console.error(
          "Portal schedule check failed:",
          error
        );

        setLocked(false);
      }
    }

    checkSchedule();

    const timer = setInterval(
      checkSchedule,
      1000
    );

    return () => clearInterval(timer);
  }, [now]);

  if (locked) {
    return (
      <KidsLockScreen
        onHome={() => navigate("/")}
        title="Time for a break!"
        message="Your MintZa Kids screen time is currently locked."
      />
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={<KidsBrowse />}
      />

      <Route
        path="/watch/:id"
        element={<KidsWatch />}
      />
    </Routes>
  );
}

export default KidsPortal;
