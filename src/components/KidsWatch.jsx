import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import ShakaPlayer from "shaka-player/dist/shaka-player.compiled";
import Hls from "hls.js";
import fluidPlayer from "fluidplayer-react";

/*
  Assumes these constants + backend helpers are defined in the same file:
  BACKEND_URL, CHILD_ID_KEY, LOCAL_PIN_KEY, LOCAL_SCHEDULE_KEY,
  unlockNowOnBackend(childId,pin)
*/
// If they are in same module (above), this component can call them directly.

export default function KidsWatch() {
  const { id } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef(null);

  const [video, setVideo] = useState(null);
  const [recommended, setRecommended] = useState([]);
  const [timeLeft, setTimeLeft] = useState(null);
  const [locked, setLocked] = useState(false);
  const [reported, setReported] = useState(false);
  const [showCountdown, setShowCountdown] = useState(false);
  const [countdown, setCountdown] = useState(5);

  // Parental PIN modal state
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinValue, setPinValue] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinError, setPinError] = useState("");

  // Child id from localStorage (same approach used across the app)
  const childId = localStorage.getItem(CHILD_ID_KEY) || ("child-" + (Math.random()*1e6|0));

  // Load Video & Recommended List & time-left
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/kids/video/${id}`);
        if (res.ok) setVideo(await res.json());
      } catch (e) { /* ignore */ }

      try {
        const r2 = await fetch(`${BACKEND_URL}/api/kids/recommended/${id}`);
        if (r2.ok) setRecommended(await r2.json());
      } catch (e) { /* ignore */ }

      try {
        const r3 = await fetch(`${BACKEND_URL}/api/kids/time-left`, {
          credentials: "include"
        });
        if (r3.ok) {
          const j = await r3.json();
          setTimeLeft(j.minutesLeft);
          if (!j.minutesLeft) setLocked(true);
        } else {
          // fallback local schedule check
          const local = JSON.parse(localStorage.getItem(LOCAL_SCHEDULE_KEY));
          if (!local) { setTimeLeft(0); setLocked(true); }
          else {
            const st = isNowAllowed(local);
            if (st.locked) setLocked(true);
            else setTimeLeft(9999);
          }
        }
      } catch (e) {
        const local = JSON.parse(localStorage.getItem(LOCAL_SCHEDULE_KEY));
        if (!local) { setTimeLeft(0); setLocked(true); }
        else {
          const st = isNowAllowed(local);
          if (st.locked) setLocked(true);
          else setTimeLeft(9999);
        }
      }
    })();
    // ensure childId saved
    localStorage.setItem(CHILD_ID_KEY, childId);
  }, [id]);

  // Setup Player — 720p only + engine fallback
  useEffect(() => {
    if (!video || !video.url || !videoRef.current) return;

    const url = video.url.toLowerCase();
    const videoEl = videoRef.current;

    // Clean up any previous instances (hls/shaka/fluid have their own cleanup APIs; we keep simple)
    let hlsInstance = null;
    let shakaPlayer = null;
    let fluidInitialized = false;

    async function setupPlayer() {
      // DASH (.mpd) → Shaka
      if (url.endsWith(".mpd")) {
        shakaPlayer = new ShakaPlayer.Player(videoEl);
        try {
          await shakaPlayer.load(url);
        } catch (e) {
          console.error("Shaka error:", e);
        }
        return;
      }

      // HLS (.m3u8) → hls.js or native iOS
      if (url.endsWith(".m3u8")) {
        if (Hls.isSupported()) {
          hlsInstance = new Hls();
          hlsInstance.loadSource(url);
          hlsInstance.attachMedia(videoEl);
          // optionally listen for manifest parsed and start playback if desired
        } else {
          videoEl.src = url; // native on iOS/Safari
        }
        return;
      }

      // MP4 fallback -> FluidPlayer
      try {
        // fluidPlayer initialization accepts a selector or element; here we pass element id
        // ensure video element has an id
        if (!videoEl.id) videoEl.id = `kid-player-${id}`;
        fluidPlayer(videoEl.id, {
          layoutControls: {
            fillToContainer: true,
            autoPlay: false,
            controlBar: true,
            playbackRateEnabled: false,
            doubleClickFullscreen: true
          }
        });
        fluidInitialized = true;
      } catch (err) {
        console.warn("FluidPlayer init failed, setting src directly:", err);
        try { videoEl.src = video.url; } catch {}
      }
    }

    setupPlayer();

    return () => {
      // cleanup
      try { if (hlsInstance) { hlsInstance.destroy(); hlsInstance = null; } } catch {}
      try { if (shakaPlayer) { shakaPlayer.destroy(); shakaPlayer = null; } } catch {}
      try {
        if (fluidInitialized && videoEl && videoEl.player) {
          // fluid-player attaches instance differently across versions; safe best-effort
          try { videoEl.player.destroy(); } catch {}
        }
      } catch {}
    };
  }, [video, id]);

  // Save watch history when playback starts
  async function saveWatchHistory() {
    try {
      await fetch(`${BACKEND_URL}/api/kids/history`, {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId: id })
      });
    } catch (e) { /* ignore */ }
  }

  // Autoplay next video counting overlay
  function startCountdown() {
    if (!recommended || recommended.length === 0) return;
    setShowCountdown(true);
    setCountdown(5);
    let t = 5;
    const interval = setInterval(() => {
      t--;
      setCountdown(t);
      if (t <= 0) {
        clearInterval(interval);
        const nextId = recommended[0]?.id;
        if (nextId) navigate(`/kids-watch/${nextId}`);
      }
    }, 1000);
  }

  // Report video
  async function reportVideo() {
    try {
      await fetch(`${BACKEND_URL}/api/kids/report/${id}`, { method: "POST", credentials: "include" });
      setReported(true);
    } catch (e) { alert("Report failed"); }
  }

  // PIN modal submit: try server unlock -> fallback to local PIN
  async function submitUnlockPin() {
    setPinError("");
    if (!/^\d{6}$/.test(pinValue)) {
      setPinError("PIN must be 6 digits");
      return;
    }
    setPinLoading(true);
    try {
      // Try server unlock endpoint first
      try {
        await unlockNowOnBackend(childId, pinValue);
        // server accepted — child devices should be notified by server; we still locally clear lock
        handleSuccessfulUnlock();
      } catch (serverErr) {
        // server failed/unavailable — fallback local pin check
        const local = localStorage.getItem(LOCAL_PIN_KEY);
        if (local && local === pinValue) {
          // grant a local 30-minute override
          applyLocalOverrideFor30Min();
          handleSuccessfulUnlock();
        } else {
          setPinError("Unlock failed (server) or invalid PIN (local)");
        }
      }
    } finally {
      setPinLoading(false);
    }
  }

  // sets the UI unlocked and tries to resume playback; called after successful unlock
  function handleSuccessfulUnlock() {
    setShowPinModal(false);
    setPinValue("");
    setLocked(false);
    setTimeLeft(prev => (prev && prev > 0 ? prev : 30)); // if no server timeLeft, grant 30 minutes
    // attempt resume playback
    setTimeout(() => {
      try { videoRef.current?.play(); } catch (e) { /* ignore autoplay block */ }
    }, 300);
  }

  // Apply a 30 minute local override in localStorage schedule (so next checks pick it up)
  function applyLocalOverrideFor30Min() {
    try {
      const now = new Date();
      const end = new Date(now.getTime() + 30 * 60000);
      const today = now.toLocaleString("en-US", { weekday: "long" });
      const local = JSON.parse(localStorage.getItem(LOCAL_SCHEDULE_KEY)) || {};
      const copy = { ...(local) };
      copy[today] = {
        start: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
        end: `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`
      };
      localStorage.setItem(LOCAL_SCHEDULE_KEY, JSON.stringify(copy));
    } catch (e) { console.error("Failed to apply local override", e); }
  }

  if (locked) {
    return (
      <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",padding:20}}>
        <h2>⏳ Time’s Up — Ask a Parent To Unlock</h2>
        <p style={{opacity:0.8}}>Parent can press the Parent button in the child account to enter PIN and unlock.</p>
      </div>
    );
  }
  if (!video) return <div style={{padding:20}}>Loading...</div>;

  return (
    <div style={{ padding: 20, background: "#0d0d0d", color: "white", minHeight: "100vh" }}>

      {/* Header */}
      <header style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <button onClick={() => navigate(-1)} style={backBtn}>⬅ Back</button>

        <div style={{ fontSize:18 }}>{typeof timeLeft === "number" ? `⏱ ${timeLeft} min left` : "⏱ —"}</div>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={() => setShowPinModal(true)}
            style={parentLock}
            title="Parent unlock / PIN"
          >
            🔐 Parent
          </button>
        </div>
      </header>

      {/* Video Container with dim mode */}
      <div style={{ marginTop: 16, position: "relative" }}>
        <div style={{ background:"black", padding:10, borderRadius:18 }}>
          <video
            ref={videoRef}
            id={`kid-player-${id}`}
            onPlay={saveWatchHistory}
            onEnded={() => startCountdown()}
            controls
            style={{
              width: "100%",
              borderRadius: 16,
              background: "black",
              outline: "none"
            }}
          />
        </div>

        {/* Autoplay next overlay */}
        {showCountdown && recommended.length > 0 && (
          <div style={nextOverlay}>
            <h2 style={{margin:0}}>Next Video Starting...</h2>
            <h1 style={{margin:0,fontSize:48}}>{countdown}</h1>
            <div style={{marginTop:8,fontSize:14}}>{recommended[0].title}</div>
          </div>
        )}
      </div>

      {/* Title + Report */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:10 }}>
        <h2 style={{margin:0}}>{video.title}</h2>
        <button
          disabled={reported}
          onClick={reportVideo}
          style={reportBtn}
        >
          {reported ? "Reported" : "🚨 Report"}
        </button>
      </div>

      {/* Recommended grid */}
      <section style={{marginTop:24}}>
        <h3 style={{marginBottom:8}}>More Videos</h3>
        <div style={grid}>
          {recommended.map(v => (
            <div key={v.id} onClick={() => navigate(`/kids-watch/${v.id}`)} style={card}>
              <div style={thumbnail} />
              <p style={{fontSize:14, fontWeight:"bold", marginTop:8}}>{v.title}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PIN Modal */}
      {showPinModal && (
        <div style={modalShade} onMouseDown={() => { setShowPinModal(false); setPinError(""); }}>
          <div style={modalCard} onMouseDown={(e) => e.stopPropagation()}>
            <h3 style={{marginTop:0}}>Enter Parent PIN to Unlock</h3>
            <p style={{marginTop:6, color:"#ccd"}}>Enter the 6-digit parent PIN. If server is reachable, this will unlock devices via the server. Otherwise a local PIN fallback will be used.</p>

            <input
              value={pinValue}
              onChange={(e) => setPinValue(e.target.value.replace(/\D/g, "").slice(0,6))}
              placeholder="123456"
              style={{fontSize:20,padding:10,width:"100%",textAlign:"center",marginTop:12,borderRadius:8,border:"1px solid #234"}}
            />

            {pinError && <div style={{color:"#ffb4b4",marginTop:8}}>{pinError}</div>}

            <div style={{display:"flex",gap:8,marginTop:12}}>
              <button onClick={submitUnlockPin} disabled={pinLoading} style={{flex:1,background:"#06b6d4",border:"none",padding:10,borderRadius:8,color:"#012"}}>
                {pinLoading ? "Unlocking..." : "Unlock Now"}
              </button>
              <button onClick={() => { setShowPinModal(false); setPinError(""); }} style={{flex:1,background:"#ef4444",border:"none",padding:10,borderRadius:8,color:"white"}}>
                Cancel
              </button>
            </div>

            <div style={{marginTop:10,fontSize:12,color:"#8aa"}}>
              <div>Server unlock: {BACKEND_URL}/api/parent/unlock</div>
              <div style={{marginTop:6}}>Local PIN fallback available if server unreachable.</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------- STYLES -------------- */

const backBtn = {
  background:"#1e293b", color:"white", padding:"8px 16px",
  borderRadius:12, border:"none", fontSize:16
};

const parentLock = {
  background:"#e11d48", color:"white", padding:"8px 12px",
  borderRadius:12, border:"none", fontSize:16
};

const reportBtn = {
  background:"#ef4444", color:"white", padding:"6px 10px",
  borderRadius:8, border:"none"
};

const nextOverlay = {
  position:"absolute", top:0, left:0, right:0, bottom:0,
  background:"rgba(0,0,0,0.75)", display:"flex",
  flexDirection:"column", alignItems:"center", justifyContent:"center",
  borderRadius:16, color:"white", gap:8
};

const grid = {
  display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))",
  gap:12, marginTop:12
};

const card = {
  background:"#1e293b", padding:10, borderRadius:12, cursor:"pointer"
};

const thumbnail = {
  background:"#64748b", width:"100%", height:90, borderRadius:10
};

const modalShade = {
  position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", display:"flex",
  alignItems:"center", justifyContent:"center", zIndex:1500
};

const modalCard = {
  width: 380, background: "#071521", color: "white", padding: 18, borderRadius: 12,
  boxShadow: "0 8px 30px rgba(0,0,0,0.6)"
};
