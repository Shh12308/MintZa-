import React, { useEffect, useState } from "react";
import { Routes, Route, useNavigate, useParams, Link, useLocation } from "react-router-dom";

/* ---------------- CONFIG ---------------- */
const BACKEND_URL = "https://quick-production-b60d.up.railway.app";
const LOCAL_SCHEDULE_KEY = "mintza_screen_schedule_local";

/* ---------------- LIVE CLOCK ---------------- */
function useLiveTime() {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  return now;
}

/* ---------------- TIME LOGIC ---------------- */
const WEEK_DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

const hmToMinutes = (hm) => {
  if (!hm) return null;
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
};

function isNowAllowed(schedule) {
  try {
    const now = new Date();
    const day = now.toLocaleString("en-US", { weekday: "long" });

    const entry = schedule?.[day];
    if (!entry) return { locked: false };

    const start = hmToMinutes(entry.start);
    const end = hmToMinutes(entry.end);
    const cur = now.getHours() * 60 + now.getMinutes();

    const allowed = start <= end
      ? cur >= start && cur <= end
      : cur >= start || cur <= end;

    return { locked: !allowed };
  } catch {
    return { locked: false };
  }
}

/* ---------------- KIDS BROWSE ---------------- */
function KidsBrowse() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/kids/videos`);
        if (!res.ok) throw new Error("API error");
        const data = await res.json();

        setVideos(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error("Video load failed:", e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <div style={{ padding: 20, minHeight: "100vh", background: "#0f172a", color: "white" }}>
      <h1>Kids Videos</h1>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px,1fr))", gap: 12 }}>
          {videos.map((v, i) => (
            <Link key={i} to={`/watch/${v.id}`} style={{ textDecoration: "none", color: "white" }}>
              <div style={{ background: "#1e293b", padding: 10, borderRadius: 12 }}>
                <div style={{ height: 90, background: "#334155", borderRadius: 8, marginBottom: 8 }} />
                <div style={{ fontSize: 14 }}>{v.title || "Untitled"}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- WATCH PAGE (FIXED) ---------------- */
function KidsWatch() {
  const { id } = useParams();
  const navigate = useNavigate();

  const now = useLiveTime();

  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);

  const [startTime] = useState(Date.now());
  const limit = 60 * 1000; // demo 60s

  const timeLeft = Math.max(0, Math.floor((limit - (now - startTime)) / 1000));

  useEffect(() => {
    const loadVideo = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/kids/video/${id}`);
        if (!res.ok) throw new Error("video error");

        const data = await res.json();
        setVideo(data);
      } catch (e) {
        console.error("Video failed:", e);
      } finally {
        setLoading(false);
      }
    };

    loadVideo();
  }, [id]);

  // LIVE schedule enforcement
  useEffect(() => {
    const stored = localStorage.getItem(LOCAL_SCHEDULE_KEY);
    if (!stored) return;

    const status = isNowAllowed(JSON.parse(stored));
    setLocked(status.locked);
  }, [now]);

  // auto lock when time ends
  useEffect(() => {
    if (timeLeft <= 0) setLocked(true);
  }, [timeLeft]);

  if (locked) {
    return (
      <div style={{ background: "#0f172a", color: "white", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
        <h2>🚫 Locked</h2>
        <button onClick={() => navigate("/")} style={{ marginTop: 20, padding: 10 }}>
          Go Home
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: 20, background: "#1e293b", minHeight: "100vh", color: "white" }}>
      
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <button onClick={() => navigate("/")}>⬅ Back</button>
        <div>⏱ {timeLeft}s</div>
      </div>

      <div style={{ marginTop: 20 }}>
        {loading ? (
          <p>Loading...</p>
        ) : video?.video_url ? (
          <video
            controls
            style={{ width: "100%", borderRadius: 12 }}
            src={video.video_url}
            poster={video.thumbnail_url}
            onError={(e) => console.log("Video error", e)}
          />
        ) : (
          <p>Video unavailable</p>
        )}
      </div>

      <h3>{video?.title}</h3>

      <button style={{ width: "100%", marginTop: 20, padding: 12, background: "#ef4444", border: "none", color: "white" }}>
        Report
      </button>
    </div>
  );
}

/* ---------------- MAIN PORTAL ---------------- */
function KidsPortal() {
  const now = useLiveTime();

  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(LOCAL_SCHEDULE_KEY);
    if (!stored) return;

    const status = isNowAllowed(JSON.parse(stored));
    setLocked(status.locked);
  }, [now]);

  if (locked) {
    return (
      <div style={{ background: "#0f172a", color: "white", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <h2>🔒 Time Locked</h2>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<KidsBrowse />} />
      <Route path="/watch/:id" element={<KidsWatch />} />
    </Routes>
  );
}

export default KidsPortal;
