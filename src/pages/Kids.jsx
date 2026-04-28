import React, { useEffect, useState, useCallback, useRef } from "react";
import { Routes, Route, useNavigate, useParams, Link, useLocation } from "react-router-dom";

/*
  CONFIG
*/
const BACKEND_URL = "https://quick-production-b60d.up.railway.app";
const CHILD_ID_KEY = "mintza_child_id";
const LOCAL_PIN_KEY = "mintza_parent_pin_local";
const LOCAL_SCHEDULE_KEY = "mintza_screen_schedule_local";

/* ------------------ Utilities ------------------ */
const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const hmToMinutes = (hm) => {
  if (!hm) return null;
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
};

function isNowAllowed(schedule) {
  try {
    const now = new Date();
    const dayName = now.toLocaleString("en-US", { weekday: "long" });
    const entry = schedule?.[dayName];
    if (!entry || !entry.start || !entry.end) return { locked: true, reason: "No schedule" };
    
    const start = hmToMinutes(entry.start), end = hmToMinutes(entry.end);
    const cur = now.getHours() * 60 + now.getMinutes();
    
    const allowed = start <= end ? (cur >= start && cur <= end) : (cur >= start || cur <= end);
    if (allowed) return { locked: false };
    
    // Find next unlock
    for (let offset = 0; offset < 8; offset++) {
      const check = new Date(now.getTime() + offset * 24 * 60 * 60 * 1000);
      const dn = check.toLocaleString("en-US", { weekday: "long" });
      const e = schedule?.[dn];
      if (!e || !e.start) continue;
      const smin = hmToMinutes(e.start);
      const absStart = new Date(check);
      absStart.setHours(Math.floor(smin / 60), smin % 60, 0, 0);
      if (absStart > now) {
        const minutesUntil = Math.ceil((absStart - now) / 60000);
        return { locked: true, nextUnlockMinutes: minutesUntil, reason: "Outside hours" };
      }
    }
    return { locked: true, reason: "Outside hours" };
  } catch (e) {
    return { locked: true, reason: "Error" };
  }
}

/* ------------------ Backend Helpers ------------------ */
async function fetchScheduleFromBackend(childId) {
  if (!childId) throw new Error("no child id");
  const url = `${BACKEND_URL}/api/parent/schedule?childId=${encodeURIComponent(childId)}`;
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to load schedule");
  return res.json();
}
async function saveScheduleToBackend(childId, schedule) {
  const url = `${BACKEND_URL}/api/parent/schedule`;
  const res = await fetch(url, {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ childId, schedule })
  });
  if (!res.ok) throw new Error("Failed to save schedule");
  return res.json();
}
async function createPinOnBackend(childId, pin) {
  const url = `${BACKEND_URL}/api/parent/pin`;
  const res = await fetch(url, {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ childId, pin })
  });
  if (!res.ok) throw res.json().then(j => { throw new Error(j.error || "create pin failed"); });
  return res.json();
}
async function verifyPinOnBackend(childId, pin) {
  const url = `${BACKEND_URL}/api/parent/verify-pin`;
  const res = await fetch(url, {
    method: "POST", credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ childId, pin })
  });
  if (!res.ok) throw res.json().then(j => { throw new Error(j.error || "verify pin failed"); });
  return res.json();
}

/* ------------------ LockScreen Component ------------------ */
function LockScreen({ nextUnlockMinutes }) {
  const [minutesLeft, setMinutesLeft] = useState(nextUnlockMinutes || null);
  
  useEffect(() => {
    if (!minutesLeft) return;
    const t = setInterval(() => setMinutesLeft(m => (m && m > 0 ? m - 1 : 0)), 60000);
    return () => clearInterval(t);
  }, [minutesLeft]);

  const fmt = (min) => {
    if (!min) return "Soon";
    const h = Math.floor(min / 60), m = min % 60;
    return h ? `${h}h ${m}m` : `${m}m`;
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "linear-gradient(135deg, #0f2027, #203a43, #2c5364)",
      color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
      flexDirection: "column", zIndex: 2000, textAlign: "center"
    }}>
      <h2 style={{ fontSize: 36, marginBottom: 10 }}>🔒 Time's Up!</h2>
      <p style={{ opacity: 0.9, fontSize: 18, marginBottom: 20 }}>Screen time is over for now.</p>
      <div style={{ padding: 15, background: "rgba(255,255,255,0.1)", borderRadius: 12 }}>
        <p>Unlock in:</p>
        <strong style={{ fontSize: 32, color: "#38bdf8" }}>{fmt(minutesLeft)}</strong>
      </div>
    </div>
  );
}

/* ------------------ KidsBrowse (Home) ------------------ */
function KidsBrowse() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/kids/videos`);
        const data = await res.json();
        setVideos(data);
      } catch (error) {
        console.error("Failed to load videos:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
  }, []);

  return (
    <div style={{ padding: 20, minHeight: "100vh", paddingBottom: 80 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 30 }}>
        <div>
          <h1 style={{ color: "#fff", fontSize: 28, margin: 0, fontWeight: 800 }}>MintZa Kids</h1>
          <span style={{ background: "#38bdf8", color: "#000", padding: "4px 8px", borderRadius: 4, fontSize: 12, fontWeight: "bold" }}>Safe Mode</span>
        </div>
        <Link to="/kids-account">
          <button style={{
            background: "rgba(255,255,255,0.2)", border: "none", color: "white",
            padding: "10px 16px", borderRadius: 20, fontSize: 14, fontWeight: 600, cursor: "pointer"
          }}>
            Settings
          </button>
        </Link>
      </header>

      <section>
        <h3 style={{ color: "#cbd5e1", marginBottom: 12, fontSize: 18 }}>Recommended for You</h3>
        
        {loading ? (
          <div style={{ textAlign: "center", marginTop: 50 }}>Loading...</div>
        ) : (
          <div style={{
            display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
            gap: 16
          }}>
            {videos.map((v, index) => (
              <div key={v.id || index} style={{
                background: "#1e293b", borderRadius: 16, overflow: "hidden",
                boxShadow: "0 4px 6px rgba(0,0,0,0.1)", transition: "transform 0.2s", cursor: "pointer"
              }} onClick={() => window.location.href = `/kids-watch/${v.id}`}>
                <div style={{ 
                  height: 110, 
                  background: v.thumbnail_url ? `url(${v.thumbnail_url}) center/cover no-repeat` : "#475569",
                  display: "flex", alignItems: "center", justifyContent: "center"
                }}>
                  {!v.thumbnail_url && <span style={{fontSize: 24}}>▶️</span>}
                </div>
                <div style={{ padding: 12, textAlign: "center" }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "#fff", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {v.title || "Untitled Video"}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ------------------ KidsWatch ------------------ */
function KidsWatch() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [video, setVideo] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVideo = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${BACKEND_URL}/api/kids/video/${id}`);
        const data = await res.json();
        setVideo(data);
      } catch (error) {
        console.error("Failed to load video:", error);
      } finally {
        setLoading(false);
      }
    };

    const checkSchedule = () => {
      const stored = localStorage.getItem(LOCAL_SCHEDULE_KEY);
      if (!stored) {
        setTimeLeft(30);
      } else {
        const s = isNowAllowed(JSON.parse(stored));
        if (s.locked) setLocked(true);
        else setTimeLeft(60);
      }
    };

    fetchVideo();
    checkSchedule();
  }, [id]);

  useEffect(() => {
    if (!timeLeft || timeLeft <= 0) return;
    const t = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { setLocked(true); return 0; }
        return prev - 1;
      });
    }, 60000);
    return () => clearInterval(t);
  }, [timeLeft]);

  if (locked) return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      flexDirection: "column", background: "#0f172a", color: "white", padding: 20, textAlign: "center"
    }}>
      <h2>🚫 Time's Up!</h2>
      <p>Please ask a parent for more time.</p>
      <button onClick={() => navigate("/kids")} style={{ marginTop: 20, padding: 10, background: "#38bdf8", border: "none", borderRadius: 8 }}>
        Go Home
      </button>
    </div>
  );

  return (
    <div style={{ padding: 20, minHeight: "100vh", background: "#1e293b", color: "white" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <button onClick={() => navigate("/kids")} style={{ background: "transparent", border: "none", color: "white", fontSize: 16, cursor: "pointer" }}>
          ⬅ Back
        </button>
        <div style={{ background: "rgba(0,0,0,0.3)", padding: "5px 10px", borderRadius: 8 }}>
          ⏱ {timeLeft} min
        </div>
      </header>

      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300, color: "#94a3b8" }}>
          Loading Video...
        </div>
      ) : (
        <>
          <div style={{ width: "100%", aspectRatio: "16/9", background: "#000", borderRadius: 12, overflow: "hidden", marginBottom: 16, boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)" }}>
            {/* HTML5 Video Player */}
            <video 
              controls 
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
              poster={video?.thumbnail_url}
              src={video?.video_url || ""}
            >
              Your browser does not support the video tag.
            </video>
          </div>

          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 20, margin: 0 }}>{video?.title}</h2>
            {/* You could add description here if your DB has it */}
            {/* <p style={{ color: "#94a3b8", fontSize: 14, marginTop: 8 }}>{video?.description}</p> */}
          </div>

          <button
            style={{
              width: "100%", padding: 16, borderRadius: 12, background: "#ef4444", color: "white",
              fontWeight: "bold", fontSize: 16, border: "none", cursor: "pointer"
            }}
            onClick={() => alert("Reported!")}
          >
            🚩 Report Video
          </button>
        </>
      )}
    </div>
  );
}

/* ------------------ KidsAccount ------------------ */
function KidsAccount() {
  const navigate = useNavigate();
  return (
    <div style={{ padding: 20, minHeight: "100vh", color: "white" }}>
      <header style={{ marginBottom: 20 }}>
        <h1>Account</h1>
      </header>
      <div style={{ background: "#1e293b", padding: 20, borderRadius: 12, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Parental Controls</h3>
        <p style={{ color: "#94a3b8", marginBottom: 16 }}>Manage screen time and unlock content.</p>
        <button
          onClick={() => navigate("/kids-parent-controls")}
          style={{
            width: "100%", padding: 12, background: "#38bdf8", border: "none", borderRadius: 8,
            fontWeight: "bold", color: "#0f172a", cursor: "pointer"
          }}
        >
          Enter Parent Controls
        </button>
      </div>
      <button onClick={() => { localStorage.clear(); window.location.href = "/login"; }} style={{ color: "#94a3b8", background: "none", border: "none", cursor: "pointer" }}>
        Sign Out
      </button>
    </div>
  );
}

/* ------------------ ParentControls ------------------ */
function ParentControls() {
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState(() => {
    const saved = localStorage.getItem(LOCAL_SCHEDULE_KEY);
    return saved ? JSON.parse(saved) : WEEK_DAYS.reduce((acc, d) => { acc[d] = { start: "09:00", end: "19:00" }; return acc; }, {});
  });
  const [saving, setSaving] = useState(false);

  const handleTimeChange = (day, type, value) => {
    setSchedule(prev => ({
      ...prev,
      [day]: { ...prev[day], [type]: value }
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveScheduleToBackend("child-1", schedule);
      localStorage.setItem(LOCAL_SCHEDULE_KEY, JSON.stringify(schedule));
    } catch (e) {
      // Fallback to local if backend fails
      localStorage.setItem(LOCAL_SCHEDULE_KEY, JSON.stringify(schedule));
    }
    setTimeout(() => setSaving(false), 1000);
  };

  return (
    <div style={{ padding: 20, minHeight: "100vh", color: "white" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h2>Parent Controls</h2>
        <button onClick={() => navigate("/kids")} style={{ background: "transparent", border: "none", color: "#38bdf8", cursor: "pointer" }}>Close</button>
      </header>

      <div style={{ background: "#1e293b", padding: 16, borderRadius: 12, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0, marginBottom: 16 }}>Screen Time Schedule</h3>
        {WEEK_DAYS.map(day => (
          <div key={day} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
            <span style={{ width: 100, fontWeight: "bold" }}>{day}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input 
                type="time" 
                value={schedule[day].start} 
                onChange={(e) => handleTimeChange(day, "start", e.target.value)}
                style={{ padding: 6, borderRadius: 4, border: "none" }}
              />
              <span>-</span>
              <input 
                type="time" 
                value={schedule[day].end} 
                onChange={(e) => handleTimeChange(day, "end", e.target.value)}
                style={{ padding: 6, borderRadius: 4, border: "none" }}
              />
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        style={{
          width: "100%", padding: 16, background: "#22c55e", color: "white", border: "none",
          borderRadius: 12, fontSize: 18, fontWeight: "bold", cursor: "pointer"
        }}
      >
        {saving ? "Saving..." : "Save Schedule"}
      </button>
    </div>
  );
}

/* ------------------ Main Portal Wrapper ------------------ */
function KidsPortal() {
  const [locked, setLocked] = useState(false);
  const [schedule, setSchedule] = useState(null);
  const [nextUnlock, setNextUnlock] = useState(null);
  const location = useLocation();

  useEffect(() => {
    // Mock fetching schedule logic (reuses stored local for performance)
    const stored = localStorage.getItem(LOCAL_SCHEDULE_KEY);
    const currentSchedule = stored ? JSON.parse(stored) : WEEK_DAYS.reduce((acc, d) => { acc[d] = { start: "09:00", end: "19:00" }; return acc; }, {});
    
    setSchedule(currentSchedule);
    
    const status = isNowAllowed(currentSchedule);
    if (status.locked) {
      setLocked(true);
      setNextUnlock(status.nextUnlockMinutes);
    } else {
      setLocked(false);
    }
  }, [location]); // Re-check on route change

  if (locked) {
    return <LockScreen nextUnlockMinutes={nextUnlock} />;
  }

  return (
    <div style={{ fontFamily: "'Segoe UI', sans-serif", background: "#0f172a", minHeight: "100vh" }}>
      <Routes>
        <Route path="/" element={<KidsBrowse />} />
        <Route path="/watch/:id" element={<KidsWatch />} />
        <Route path="/account" element={<KidsAccount />} />
        <Route path="/parent-controls" element={<ParentControls />} />
      </Routes>
    </div>
  );
}

export default KidsPortal;
