// src/KidsPortalAll.jsx
import React, { useEffect, useState, useCallback, useRef } from "react";
import { BrowserRouter, Routes, Route, useNavigate, useParams, Link } from "react-router-dom";

/*
  CONFIG
*/
const BACKEND_URL = "https://your-backend-domain.com"; // <-- change to your backend
const CHILD_ID_KEY = "mintza_child_id";
const LOCAL_PIN_KEY = "mintza_parent_pin_local";
const LOCAL_SCHEDULE_KEY = "mintza_screen_schedule_local";

/*
  Backend endpoints expected:
  GET  /api/parent/schedule?childId=...      -> { schedule: { Monday:{start,end}, ... } }
  POST /api/parent/schedule                  -> { childId, schedule } (save)
  POST /api/parent/pin                       -> { childId, pin } (store hashed server-side)
  POST /api/parent/verify-pin                -> { childId, pin } => { ok:true }
  GET  /api/kids/video/:id                   -> video metadata { id, title, url }
  GET  /api/kids/recommended/:id             -> [videos]
  POST /api/kids/report/:id                  -> create report
  POST /api/kids/history                     -> { videoId } save watch history
  GET  /api/kids/time-left                   -> { minutesLeft }
  POST /api/parent/unlock                    -> { childId, pin } -> unlock now (server-side permission)
*/

/* ------------------ utilities ------------------ */
const WEEK_DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const hmToMinutes = (hm) => { if(!hm) return null; const [h,m]=hm.split(":").map(Number); return h*60+m; };

function isNowAllowed(schedule) {
  try {
    const now = new Date();
    const dayName = now.toLocaleString("en-US",{weekday:"long"});
    const entry = schedule?.[dayName];
    if(!entry || !entry.start || !entry.end) return { locked:true, reason:"No schedule" };
    const start=hmToMinutes(entry.start), end=hmToMinutes(entry.end);
    const cur = now.getHours()*60 + now.getMinutes();
    const allowed = start <= end ? (cur >= start && cur <= end) : (cur >= start || cur <= end);
    if(allowed) return { locked:false };
    // find next unlock minutes
    for(let offset=0; offset<8; offset++){
      const check = new Date(now.getTime() + offset*24*60*60*1000);
      const dn = check.toLocaleString("en-US",{weekday:"long"});
      const e = schedule?.[dn];
      if(!e || !e.start) continue;
      const smin = hmToMinutes(e.start);
      const absStart = new Date(check);
      absStart.setHours(Math.floor(smin/60), smin%60, 0, 0);
      if(absStart > now) {
        const minutesUntil = Math.ceil((absStart - now)/60000);
        return { locked:true, nextUnlockMinutes:minutesUntil, reason:"Outside hours" };
      }
    }
    return { locked:true, reason:"Outside hours" };
  } catch(e){
    return { locked:true, reason:"Error" };
  }
}

/* ------------------ backend helpers ------------------ */
async function fetchScheduleFromBackend(childId) {
  if(!childId) throw new Error("no child id");
  const url = `${BACKEND_URL}/api/parent/schedule?childId=${encodeURIComponent(childId)}`;
  const res = await fetch(url, { credentials: "include" });
  if(!res.ok) throw new Error("Failed to load schedule");
  return res.json();
}
async function saveScheduleToBackend(childId,schedule) {
  const url = `${BACKEND_URL}/api/parent/schedule`;
  const res = await fetch(url, {
    method:"POST", credentials:"include",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify({ childId, schedule })
  });
  if(!res.ok) throw new Error("Failed to save schedule");
  return res.json();
}
async function createPinOnBackend(childId, pin) {
  const url = `${BACKEND_URL}/api/parent/pin`;
  const res = await fetch(url, {
    method:"POST", credentials:"include",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify({ childId, pin })
  });
  if(!res.ok) throw res.json().then(j=>{ throw new Error(j.error||"create pin failed"); });
  return res.json();
}
async function verifyPinOnBackend(childId,pin) {
  const url = `${BACKEND_URL}/api/parent/verify-pin`;
  const res = await fetch(url, {
    method:"POST", credentials:"include",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify({ childId, pin })
  });
  if(!res.ok) throw res.json().then(j=>{ throw new Error(j.error||"verify pin failed"); });
  return res.json();
}
async function unlockNowOnBackend(childId,pin) {
  const url = `${BACKEND_URL}/api/parent/unlock`;
  const res = await fetch(url, {
    method:"POST", credentials:"include",
    headers:{"Content-Type":"application/json"},
    body: JSON.stringify({ childId, pin })
  });
  if(!res.ok) throw res.json().then(j=>{ throw new Error(j.error||"unlock failed"); });
  return res.json();
}

/* ------------------ LockScreen ------------------ */
function LockScreen({ nextUnlockMinutes }) {
  const [minutesLeft, setMinutesLeft] = useState(nextUnlockMinutes || null);
  useEffect(()=>{
    if(!minutesLeft) return;
    const t = setInterval(()=>setMinutesLeft(m => (m && m>0 ? m-1 : 0)), 60000);
    return ()=>clearInterval(t);
  },[minutesLeft]);
  const fmt = (min)=> {
    if(!min) return "Soon";
    const h=Math.floor(min/60), m=min%60;
    return h?`${h}h ${m}m`:`${m}m`;
  };
  return (
    <div style={{position:"fixed",inset:0,background:"#04202a",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",zIndex:2000}}>
      <h2 style={{fontSize:28}}>Come back later</h2>
      <p style={{opacity:0.9}}>This device is currently locked outside allowed screen time.</p>
      <p style={{marginTop:12}}>Next unlock: <strong>{fmt(minutesLeft)}</strong></p>
    </div>
  );
}

/* ------------------ KidsBrowse ------------------ */
function KidsBrowse() {
  const navigate = useNavigate();
  const videos = [
    { id:"v1", title:"Alphabet Fun" },
    { id:"v2", title:"Counting with Animals" },
    { id:"v3", title:"Space for Kids" },
  ];
  return (
    <div style={{padding:20}}>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <h1 style={{color:"#022c43"}}>MintZa Kids</h1>
        <div>
          <Link to="/kids-account"><button style={{padding:"8px 12px",borderRadius:6}}>Account</button></Link>
        </div>
      </header>

      <section style={{marginTop:20}}>
        <p>Recommended:</p>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:12,marginTop:12}}>
          {videos.map(v=>(
            <div key={v.id} style={{background:"#fff",borderRadius:8,padding:12}}>
              <div style={{height:110, background:"#e2e8f0",borderRadius:6, marginBottom:8}}></div>
              <div style={{fontWeight:700}}>{v.title}</div>
              <button style={{marginTop:8}} onClick={()=>window.location.href=`/kids-watch/${v.id}`}>Watch</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ------------------ KidsWatch ------------------ */
function KidsWatch() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [video, setVideo] = useState(null);
  const [recommended, setRecommended] = useState([]);
  const [timeLeft, setTimeLeft] = useState(null);
  const [locked, setLocked] = useState(false);
  const [reported, setReported] = useState(false);

  useEffect(()=>{
    (async ()=>{
      try {
        const res = await fetch(`${BACKEND_URL}/api/kids/video/${id}`);
        if(res.ok) setVideo(await res.json());
      } catch(e){}
      try {
        const res2 = await fetch(`${BACKEND_URL}/api/kids/recommended/${id}`);
        if(res2.ok) setRecommended(await res2.json());
      } catch(e){}
      try {
        const r = await fetch(`${BACKEND_URL}/api/kids/time-left`,{credentials:"include"});
        if(r.ok){ const j = await r.json(); setTimeLeft(j.minutesLeft); if(!j.minutesLeft) setLocked(true); }
      } catch(e){
        const local = JSON.parse(localStorage.getItem(LOCAL_SCHEDULE_KEY));
        if(!local) setTimeLeft(0);
        else {
          const st = isNowAllowed(local);
          if(st.locked) setLocked(true);
          else setTimeLeft(9999); // unknown long
        }
      }
    })();
  },[id]);

  useEffect(()=>{
    if(!timeLeft || timeLeft<=0) return;
    const t = setInterval(()=>{
      setTimeLeft(prev => {
        if(!prev) { setLocked(true); return 0; }
        if(prev<=1){ setLocked(true); return 0; }
        return prev-1;
      });
    },60000);
    return ()=>clearInterval(t);
  },[timeLeft]);

  async function reportVideo(){
    try {
      await fetch(`${BACKEND_URL}/api/kids/report/${id}`,{ method:"POST", credentials:"include" });
      setReported(true);
    } catch(e){ alert("Report failed"); }
  }
  async function saveWatchHistory() {
    try {
      await fetch(`${BACKEND_URL}/api/kids/history`,{
        method:"POST", credentials:"include",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ videoId:id })
      });
    } catch(e){}
  }

  if(locked) return <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center"}}><h2>⏳ Time's up — ask a parent to unlock</h2></div>;
  if(!video) return <div style={{padding:20}}>Loading...</div>;

  return (
    <div style={{padding:20}}>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <button onClick={()=>navigate(-1)}>⬅ Back</button>
        <div>Time left: {typeof timeLeft==="number"? `${timeLeft} min` : "—"}</div>
      </header>

      <div style={{marginTop:16}}>
        <video src={video.url} controls style={{width:"100%",maxHeight:420}} onPlay={saveWatchHistory} />
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:8}}>
          <h3>{video.title}</h3>
          <button disabled={reported} onClick={reportVideo} style={{background:"#ef4444",color:"#fff",padding:"6px 10px",borderRadius:6}}>
            {reported ? "Reported" : "Report"}
          </button>
        </div>
      </div>

      <section style={{marginTop:20}}>
        <h4>More videos</h4>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:12,marginTop:8}}>
          {recommended.map(rv=>(
            <div key={rv.id} onClick={()=>window.location.href=`/kids-watch/${rv.id}`} style={{background:"#fff",padding:8,borderRadius:8}}>
              <div style={{height:90,background:"#e2e8f0",marginBottom:8}}></div>
              <div style={{fontWeight:700}}>{rv.title}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ------------------ PinGate ------------------ */
function PinGate({ childId, isNew, onSuccess, onCancel }) {
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async () => {
    if(!/^\d{6}$/.test(pin)) return alert("PIN must be 6 digits");
    setLoading(true);
    try {
      if(isNew) {
        try {
          await createPinOnBackend(childId, pin);
          localStorage.setItem(LOCAL_PIN_KEY, pin);
          onSuccess();
        } catch(e) {
          // fallback to local store
          localStorage.setItem(LOCAL_PIN_KEY, pin);
          onSuccess();
        }
      } else {
        try {
          await verifyPinOnBackend(childId, pin);
          onSuccess();
        } catch(e) {
          const local = localStorage.getItem(LOCAL_PIN_KEY);
          if(local && local === pin) { onSuccess(); }
          else { alert("PIN verification failed"); }
        }
      }
    } finally { setLoading(false); }
  };
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(2,6,23,0.85)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1500}}>
      <div style={{background:"#fff",color:"#000",padding:20,borderRadius:8,width:340}}>
        <h3>{isNew? "Create a 6-digit parent PIN":"Enter Parent PIN"}</h3>
        <input value={pin} onChange={(e)=>setPin(e.target.value.replace(/\D/g,""))} maxLength={6} placeholder="123456" style={{fontSize:20,padding:8,width:"100%",textAlign:"center",marginTop:12}} />
        <div style={{display:"flex",gap:8,marginTop:12}}>
          <button onClick={submit} disabled={loading} style={{flex:1,background:"#06b6d4",border:"none",padding:10,borderRadius:6}}>Continue</button>
          <button onClick={onCancel} style={{flex:1,background:"#ef4444",color:"#fff",border:"none",padding:10,borderRadius:6}}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

/* ------------------ ParentControls (both simple and visual editors) ------------------ */
function TimeRangeInput({ day, value, onChange }) {
  return (
    <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:8}}>
      <div style={{width:110,fontWeight:700}}>{day}</div>
      <input type="time" value={value.start} onChange={(e)=>onChange(day,{...value,start:e.target.value})} />
      <div>-</div>
      <input type="time" value={value.end} onChange={(e)=>onChange(day,{...value,end:e.target.value})} />
    </div>
  );
}

/* Visual grid editor:
   - displays 7x24 grid (columns = days, rows = hours)
   - clicking / dragging marks hours as allowed
   - stores schedule as per-day start/end pairs (coalesce contiguous hours)
*/
function VisualGridEditor({ schedule, setSchedule }) {
  const [grid, setGrid] = useState(() => {
    // create 7 x 24 boolean grid from schedule
    const g = {};
    WEEK_DAYS.forEach(day => {
      g[day] = new Array(24).fill(false);
      const s = schedule?.[day];
      if(s && s.start && s.end) {
        const a = hmToMinutes(s.start)/60;
        const b = hmToMinutes(s.end)/60;
        if(a<=b){
          for(let h=Math.floor(a); h<=Math.floor(b); h++) g[day][h] = true;
        } else { // overnight
          for(let h=Math.floor(a); h<24; h++) g[day][h] = true;
          for(let h=0; h<=Math.floor(b); h++) g[day][h] = true;
        }
      }
    });
    return g;
  });
  const dragging = useRef(false);
  const paintValue = useRef(true);

  useEffect(()=> {
    // whenever grid changes, coalesce to schedule with start/end times (nearest hour)
    const newSched = {};
    WEEK_DAYS.forEach(day => {
      const arr = grid[day];
      // find first true block and last contiguous true range — but we'll make single range per day for simplicity
      let first = -1, last = -1;
      for(let i=0;i<24;i++){
        if(arr[i] && first===-1) first=i;
        if(arr[i] && first!==-1) last=i;
      }
      if(first===-1) newSched[day] = { start: "00:00", end: "00:00" };
      else newSched[day] = { start: `${String(first).padStart(2,'0')}:00`, end: `${String(last+1).padStart(2,'0')}:00` };
    });
    setSchedule(newSched);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid]);

  function handleMouseDown(day,h) {
    dragging.current = true;
    paintValue.current = !grid[day][h];
    setGrid(prev => ({...prev, [day]: prev[day].map((v,idx)=> idx===h ? paintValue.current : v)}));
  }
  function handleMouseEnter(day,h) {
    if(!dragging.current) return;
    setGrid(prev => ({...prev, [day]: prev[day].map((v,idx)=> idx===h ? paintValue.current : v)}));
  }
  function handleMouseUp() { dragging.current = false; }

  useEffect(()=> {
    window.addEventListener("mouseup", handleMouseUp);
    return ()=>window.removeEventListener("mouseup", handleMouseUp);
  },[]);

  return (
    <div style={{overflowX:"auto"}}>
      <div style={{display:"flex",gap:8,alignItems:"center"}}>
        <div style={{width:80}}></div>
        {WEEK_DAYS.map(d=> <div key={d} style={{width:40,textAlign:"center",fontWeight:700}}>{d.slice(0,3)}</div>)}
      </div>

      <div style={{display:"grid",gridTemplateColumns:`80px repeat(${WEEK_DAYS.length},40px)`,gap:8,marginTop:8}}>
        {[...Array(24).keys()].map(hour=>(
          <React.Fragment key={hour}>
            <div style={{height:28,lineHeight:"28px"}}>{String(hour).padStart(2,'0')}:00</div>
            {WEEK_DAYS.map(day=>(
              <div key={day+hour}
                   onMouseDown={()=>handleMouseDown(day,hour)}
                   onMouseEnter={()=>handleMouseEnter(day,hour)}
                   style={{width:40,height:28,background:grid[day][hour] ? "#38bdf8" : "#e6e6e6",cursor:"pointer",borderRadius:4}} />
            ))}
          </React.Fragment>
        ))}
      </div>
      <div style={{marginTop:8,fontSize:13,color:"#666"}}>Drag across hours to set allowed time. This produces one contiguous allowed range per day (coalesced).</div>
    </div>
  );
}

function ParentControlsPanel({ childId, onClose }) {
  const defaultSchedule = WEEK_DAYS.reduce((acc,d)=> { acc[d] = { start:"15:00", end:"20:00" }; return acc; }, {});
  const [schedule, setSchedule] = useState(() => JSON.parse(localStorage.getItem(LOCAL_SCHEDULE_KEY)) || defaultSchedule);
  const [mode, setMode] = useState("simple"); // "simple" or "visual"
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [pinMode, setPinMode] = useState(!localStorage.getItem(LOCAL_PIN_KEY) ? "create" : "verify");
  const [showPinGate, setShowPinGate] = useState(false);
  const [unlockPin, setUnlockPin] = useState("");

  useEffect(()=>{
    (async ()=>{
      try {
        const j = await fetchScheduleFromBackend(childId);
        if(j && j.schedule) { setSchedule(j.schedule); localStorage.setItem(LOCAL_SCHEDULE_KEY, JSON.stringify(j.schedule)); }
      } catch(e) { /* ignore */ }
    })();
  },[childId]);

  async function save() {
    setSaving(true); setMessage("");
    try {
      await saveScheduleToBackend(childId, schedule);
      localStorage.setItem(LOCAL_SCHEDULE_KEY, JSON.stringify(schedule));
      setMessage("Saved to server");
    } catch(e){
      localStorage.setItem(LOCAL_SCHEDULE_KEY, JSON.stringify(schedule));
      setMessage("Saved locally (server unavailable)");
    } finally { setSaving(false); }
  }

  async function handleCreatePin(pin) {
    try {
      await createPinOnBackend(childId, pin);
      localStorage.setItem(LOCAL_PIN_KEY, pin);
      setPinMode("verify");
      setShowPinGate(false);
      alert("Pin saved");
    } catch(e) {
      // fallback local
      localStorage.setItem(LOCAL_PIN_KEY, pin);
      setPinMode("verify");
      setShowPinGate(false);
      alert("Pin saved locally (server unavailable)");
    }
  }
  async function handleVerifyPin(pin) {
    try {
      await verifyPinOnBackend(childId, pin);
      setShowPinGate(false);
      alert("Pin verified");
    } catch(e) {
      const local = localStorage.getItem(LOCAL_PIN_KEY);
      if(local && local === pin) { setShowPinGate(false); alert("Pin verified (local)"); }
      else alert("Pin verification failed");
    }
  }

  async function handleUnlockNow() {
    if(!/^\d{6}$/.test(unlockPin)) return alert("Enter 6-digit PIN");
    try {
      await unlockNowOnBackend(childId, unlockPin);
      // Optionally clear or mark lock override — here we just inform parent to close.
      alert("Unlock request sent to child device(s)");
    } catch(e) {
      const local = localStorage.getItem(LOCAL_PIN_KEY);
      if(local && local === unlockPin) {
        // set local override: set schedule to allow now for a short window (e.g., 30 minutes)
        const temp = {...schedule};
        const today = new Date().toLocaleString("en-US",{weekday:"long"});
        const now = new Date();
        const end = new Date(now.getTime() + 30*60000);
        temp[today] = { start: `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`, end: `${String(end.getHours()).padStart(2,"0")}:${String(end.getMinutes()).padStart(2,"0")}` };
        setSchedule(temp);
        localStorage.setItem(LOCAL_SCHEDULE_KEY, JSON.stringify(temp));
        alert("Locally unlocked for 30 minutes (server unavailable)");
      } else {
        alert("Unlock failed");
      }
    }
  }

  return (
    <div style={{position:"fixed",inset:0,background:"#0b1c25",color:"#fff",zIndex:1200,padding:20,overflowY:"auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <h2>Parental Controls</h2>
        <div>
          <button onClick={onClose} style={{marginLeft:8}}>Close</button>
        </div>
      </div>

      <div style={{marginTop:12}}>
        <h4>PIN</h4>
        {pinMode==="create" ? (
          <div>
            <p>Create a 6-digit PIN for parental controls.</p>
            <button onClick={()=>setShowPinGate(true)} style={{padding:8}}>Create PIN</button>
          </div>
        ) : (
          <div>
            <p>PIN already set. Use the "Verify" flow in child account to open controls.</p>
            <button onClick={()=>setShowPinGate(true)} style={{padding:8}}>Verify PIN</button>
          </div>
        )}
      </div>

      <hr style={{margin:"12px 0",borderColor:"#153141"}} />

      <div style={{display:"flex",gap:12,alignItems:"center"}}>
        <label style={{marginRight:8}}>Editor Mode:</label>
        <button onClick={()=>setMode("simple")} style={{padding:8,background: mode==="simple"?"#38bdf8":"#072833"}}>Simple</button>
        <button onClick={()=>setMode("visual")} style={{padding:8,background: mode==="visual"?"#38bdf8":"#072833"}}>Visual</button>
      </div>

      <div style={{marginTop:12}}>
        {mode==="simple" ? (
          <div>
            <h4>Simple weekly inputs</h4>
            {WEEK_DAYS.map(d=>(
              <TimeRangeInput key={d} day={d} value={schedule[d]} onChange={(day,val)=>setSchedule(s=>({...s,[day]:val}))} />
            ))}
          </div>
        ) : (
          <div>
            <h4>Visual grid editor</h4>
            <VisualGridEditor schedule={schedule} setSchedule={setSchedule} />
            <div style={{marginTop:8,color:"#aaa"}}>Grid produces a single allowed contiguous range per day (coalesced).</div>
          </div>
        )}
      </div>

      <div style={{marginTop:16,display:"flex",gap:8}}>
        <button onClick={save} disabled={saving} style={{padding:"10px 12px",background:"#38bdf8",border:"none"}}>{saving ? "Saving..." : "Save Schedule"}</button>
        <button onClick={()=>{ localStorage.setItem(LOCAL_SCHEDULE_KEY, JSON.stringify(schedule)); setMessage("Saved locally"); }} style={{padding:"10px 12px"}}>Save Locally</button>
      </div>
      {message && <div style={{marginTop:8,color:"#9fe8ff"}}>{message}</div>}

      <hr style={{margin:"12px 0",borderColor:"#153141"}} />

      <div style={{marginTop:8}}>
        <h4>Unlock now</h4>
        <p>Enter PIN to unlock child device(s) immediately (server-supported) or grant 30 min local override if server is unreachable.</p>
        <input value={unlockPin} onChange={(e)=>setUnlockPin(e.target.value.replace(/\D/g,""))} placeholder="6-digit PIN" maxLength={6} style={{padding:8}} />
        <button onClick={handleUnlockNow} style={{marginLeft:8,padding:8,background:"#06b6d4",border:"none"}}>Unlock</button>
      </div>

      {showPinGate && (
        <PinGate childId={childId} isNew={pinMode==="create"} onSuccess={(pin)=>{ if(pinMode==="create") handleCreatePin(pin); else handleVerifyPin(pin); }} onCancel={()=>setShowPinGate(false)} />
      )}
    </div>
  );
}

/* ------------------ KidsAccount Page ------------------ */
function KidsAccount() {
  const navigate = useNavigate();
  const childId = localStorage.getItem(CHILD_ID_KEY) || ("child-" + (Math.random()*1e6|0));
  useEffect(()=>{ localStorage.setItem(CHILD_ID_KEY, childId); },[childId]);

  const [showPinEntry, setShowPinEntry] = useState(false);
  const [pinValue, setPinValue] = useState("");

  async function handleEnterPin() {
    // call backend to verify or fallback to local
    try {
      const res = await fetch(`${BACKEND_URL}/api/parent/verify-pin`, {
        method:"POST", credentials:"include", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ childId, pin: pinValue })
      });
      if(res.ok){ setShowPinEntry(false); window.location.href="/parent-controls"; return; }
      throw new Error("invalid");
    } catch(e){
      const local = localStorage.getItem(LOCAL_PIN_KEY);
      if(local && local === pinValue) { setShowPinEntry(false); window.location.href="/parent-controls"; }
      else alert("Invalid PIN");
    }
  }

  return (
    <div style={{padding:20}}>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <h1>Account</h1>
        <button onClick={()=>{ localStorage.clear(); window.location.reload(); }}>Sign out</button>
      </header>

      <div style={{marginTop:20}}>
        <h3>Parental Controls</h3>
        <p>To access parental controls, enter the parent PIN or create one if this is the first time.</p>
        <div style={{display:"flex",gap:8,marginTop:12}}>
          <button onClick={()=>setShowPinEntry(true)} style={{padding:10}}>Enter PIN</button>
        </div>
      </div>

      {showPinEntry && (
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <div style={{background:"#fff",padding:20,borderRadius:8,width:320}}>
            <h4>Parent PIN</h4>
            <input value={pinValue} onChange={(e)=>setPinValue(e.target.value.replace(/\D/g,""))} maxLength={6} placeholder="123456" style={{width:"100%",padding:8}} />
            <div style={{display:"flex",gap:8,marginTop:10}}>
              <button onClick={handleEnterPin} style={{flex:1}}>Verify</button>
              <button onClick={()=>setShowPinEntry(false)} style={{flex:1}}>Cancel</button>
            </div>
            <div style={{marginTop:10}}>
              <small>If no PIN exists, enter a new 6-digit PIN and it will be created (server or local fallback).</small>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------ App wrapper ------------------ */
export default function KidsPortalAll() {
  const childIdInit = localStorage.getItem(CHILD_ID_KEY) || ("child-" + (Math.random()*1e6|0));
  const [childId] = useState(childIdInit);
  const [schedule, setSchedule] = useState(()=> JSON.parse(localStorage.getItem(LOCAL_SCHEDULE_KEY)) || null);
  const [lockedState, setLockedState] = useState({ locked:false });

  useEffect(()=> {
    localStorage.setItem(CHILD_ID_KEY, childId);
    (async ()=>{
      try {
        const json = await fetchScheduleFromBackend(childId);
        if(json && json.schedule){ setSchedule(json.schedule); localStorage.setItem(LOCAL_SCHEDULE_KEY, JSON.stringify(json.schedule)); }
      } catch(e){
        const local = JSON.parse(localStorage.getItem(LOCAL_SCHEDULE_KEY));
        if(local) setSchedule(local);
      }
    })();
  },[childId]);

  // check lock every 30s
  useEffect(()=>{
    const check = () => {
      const s = schedule || JSON.parse(localStorage.getItem(LOCAL_SCHEDULE_KEY)) || {};
      const st = isNowAllowed(s);
      setLockedState(st);
    };
    check();
    const t = setInterval(check, 30*1000);
    return ()=>clearInterval(t);
  },[schedule]);

  return (
    <BrowserRouter>
      {lockedState?.locked && <LockScreen nextUnlockMinutes={lockedState.nextUnlockMinutes} />}
      <Routes>
        <Route path="/" element={<KidsBrowse />} />
        <Route path="/kids-account" element={<KidsAccount />} />
        <Route path="/parent-controls" element={<ParentControlsWrapper childId={childId} />} />
        <Route path="/kids-watch/:id" element={<KidsWatch />} />
        <Route path="*" element={<KidsBrowse />} />
      </Routes>
    </BrowserRouter>
  );
}

/* small wrapper to include ParentControlsPanel with proper close nav */
function ParentControlsWrapper({ childId }) {
  const navigate = useNavigate();
  return <ParentControlsPanel childId={childId} onClose={() => navigate(-1)} />;
}
