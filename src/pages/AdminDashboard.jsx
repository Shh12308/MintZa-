import React, { useEffect, useState, useRef, useCallback } from "react";
import io from "socket.io-client"; // Keeping import for structure, but mocking logic below

/*
  AdminDashboard.jsx
  - Full Admin Dashboard for Media Platform (YouTube/TikTok/Twitch/Spotify/IG)
  - ** UPDATED: INCLUDES FULL MOCK DATA SYSTEM **
  - No backend required to run.
*/

// --- CONFIGURATION ---
const API_BASE = "https://your-backend.example.com"; // Placeholder
const BACKEND_URL = "https://your-backend.example.com"; // Placeholder
// const socket = io(BACKEND_URL); // Disabled for mock mode

// --- MOCK DATA GENERATORS ---

const mockDelay = (ms = 500) => new Promise(res => setTimeout(res, ms));

const randomId = () => Math.random().toString(36).substring(2, 15);

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const firstNames = ["Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Jamie", "Skyler", "Drew", "Quinn"];
const lastNames = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez"];
const domains = ["gmail.com", "yahoo.com", "outlook.com", "mail.com", "proton.me"];

const genUsername = () => `${pickRandom(firstNames)}${pickRandom(lastNames)}${Math.floor(Math.random() * 999)}`;

// In-memory Mock Database
let MOCK_DB = {
  users: Array.from({ length: 50 }, (_, i) => ({
    id: `user_${i}`,
    username: genUsername(),
    email: `${genUsername().toLowerCase()}@${pickRandom(domains)}`,
    role: Math.random() > 0.9 ? 'creator' : 'user',
    verified: Math.random() > 0.7,
    banned: Math.random() > 0.9,
    shadowbanned: Math.random() > 0.95,
    createdAt: new Date(Date.now() - Math.random() * 10000000000).toISOString(),
    lastLogin: new Date().toISOString(),
  })),
  content: Array.from({ length: 20 }, (_, i) => ({
    id: `content_${i}`,
    type: pickRandom(['video', 'music', 'reel', 'post']),
    title: `Amazing Content Piece #${i + 1}`,
    description: "This is a generated description for the content.",
    author_name: genUsername(),
    views: Math.floor(Math.random() * 500000),
    likes: Math.floor(Math.random() * 10000),
    featured: Math.random() > 0.8,
    createdAt: new Date().toISOString(),
  })),
  livestreams: Array.from({ length: 4 }, (_, i) => ({
    id: `stream_${i}`,
    title: `Live Session ${i + 1}: Chill Vibes & Chat`,
    author_name: genUsername(),
    viewers: Math.floor(Math.random() * 5000),
    startedAt: new Date(Date.now() - Math.random() * 3600000).toISOString(),
  })),
  messages: Array.from({ length: 30 }, (_, i) => ({
    id: `msg_${i}`,
    sender_name: genUsername(),
    sender_id: `user_${Math.floor(Math.random() * 50)}`,
    recipient_name: "Admin",
    content: `Sample message content number ${i}. ${Math.random() > 0.5 ? 'Check this out!' : 'I need help.'}`,
    timestamp: new Date(Date.now() - Math.random() * 86400000).toISOString(),
  })),
  reports: Array.from({ length: 10 }, (_, i) => ({
    id: `report_${i}`,
    reporter_name: genUsername(),
    target_type: pickRandom(['User', 'Video', 'Comment', 'Stream']),
    reason: pickRandom(['Spam', 'Harassment', 'Inappropriate Content', 'Copyright']),
    target_content: `<div class="p-2 bg-gray-100 rounded">Reported content snippet ${i}</div>`,
    status: 'open',
  })),
  payouts: Array.from({ length: 8 }, (_, i) => ({
    id: `payout_${i}`,
    creator_name: genUsername(),
    amount: (Math.random() * 500 + 50).toFixed(2),
    method: pickRandom(['PayPal', 'Bank Transfer', 'Crypto']),
    account_details: '****' + Math.floor(Math.random() * 9999),
    status: pickRandom(['pending', 'completed', 'processing']),
    requestedAt: new Date().toISOString(),
  })),
  analytics: {
    totalUsers: 15840,
    activeNow: 342,
    watchTime: 12500,
    revenue: 8450.50,
    messagesPerDay: 4520,
  },
  banAnalytics: {
    total: 45,
    reasons: {
      "Spam": 15,
      "Harassment": 12,
      "Inappropriate Content": 10,
      "Copyright": 8
    }
  },
  admins: [
    { id: 'admin_1', email: 'admin@mintza.xyz', role: 'super_admin' },
    { id: 'admin_2', email: 'mod@mintza.xyz', role: 'moderator' },
  ]
};

// --- MOCK API HANDLERS ---

async function mockApiGet(path) {
  await mockDelay(300);
  if (path.includes('/users')) return MOCK_DB.users;
  if (path.includes('/messages')) return MOCK_DB.messages;
  if (path.includes('/reports')) return MOCK_DB.reports;
  if (path.includes('/analytics')) return MOCK_DB.analytics;
  if (path.includes('/bans/analytics')) return MOCK_DB.banAnalytics;
  if (path.includes('/content-creators')) return MOCK_DB.users.filter(u => u.role === 'creator');
  if (path.includes('/admins')) return MOCK_DB.admins;
  if (path.includes('/content')) return MOCK_DB.content;
  if (path.includes('/livestreams')) return MOCK_DB.livestreams;
  if (path.includes('/payouts')) return MOCK_DB.payouts;
  if (path.includes('/files')) return [];
  if (path.includes('/settings')) return { globalChatEnabled: true, maintenance: false };
  if (path.includes('/security')) return { blockedIPs: ['192.168.1.1', '10.0.0.5'] };
  if (path.includes('/call-recordings')) return { calls: Array.from({length: 5}, (_, i) => ({
    id: `rec_${i}`,
    chat_code: `CALL-${randomId()}`,
    call_type: pickRandom(['video', 'audio']),
    recording_url: "https://www.w3schools.com/html/mov_bbb.mp4", // Sample video
    recording_thumbnail_url: "https://via.placeholder.com/400x300",
    started_at: new Date().toISOString()
  }))};
  return {};
}

async function mockApiPost(path, body) {
  await mockDelay(200);
  // Simulate actions
  if (path.includes('/ban')) {
    const id = path.split('/')[3]; // naive extraction
    const user = MOCK_DB.users.find(u => u.id === id);
    if (user) user.banned = true;
    return { success: true };
  }
  if (path.includes('/unban')) {
    const id = path.split('/')[3];
    const user = MOCK_DB.users.find(u => u.id === id);
    if (user) user.banned = false;
    return { success: true };
  }
  if (path.includes('/verify')) {
    const id = path.split('/')[3];
    const user = MOCK_DB.users.find(u => u.id === id);
    if (user) user.verified = true;
    return { success: true };
  }
  if (path.includes('/shadowban')) {
    const id = path.split('/')[3];
    const user = MOCK_DB.users.find(u => u.id === id);
    if (user) user.shadowbanned = true;
    return { success: true };
  }
  if (path.includes('/kill')) {
    const id = path.split('/')[3];
    MOCK_DB.livestreams = MOCK_DB.livestreams.filter(s => s.id !== id);
    return { success: true };
  }
  if (path.includes('/approve')) {
    const id = path.split('/')[3];
    const payout = MOCK_DB.payouts.find(p => p.id === id);
    if(payout) payout.status = 'completed';
    return { success: true };
  }
  if (path.includes('/feature')) {
    const id = path.split('/')[3];
    const content = MOCK_DB.content.find(c => c.id === id);
    if(content) content.featured = true;
    return { success: true };
  }
  return { success: true };
}

async function mockApiDelete(path) {
  await mockDelay(200);
  // Simulate delete
  if (path.includes('/users')) {
    const id = path.split('/')[3];
    MOCK_DB.users = MOCK_DB.users.filter(u => u.id !== id);
  }
  if (path.includes('/content')) {
    const id = path.split('/')[3];
    MOCK_DB.content = MOCK_DB.content.filter(c => c.id !== id);
  }
  if (path.includes('/messages')) {
    const id = path.split('/')[3];
    MOCK_DB.messages = MOCK_DB.messages.filter(m => m.id !== id);
  }
  return { success: true };
}

// --- HELPERS ---

function useAdminAuth() {
  const [admin, setAdmin] = useState(null);
  useEffect(() => {
    // Immediately set mock admin
    setAdmin({ email: "admin@mintza.xyz", role: "super_admin" });
  }, []);
  return admin;
}

function Pill({ children, color = "bg-blue-500" }) {
  return <span className={`text-xs px-2 py-1 rounded ${color} text-white`}>{children}</span>;
}

// --- COMPONENTS ---

function AdminWarningPanel({ onWarningSent }) {
  const [userId, setUserId] = useState("");
  const [reason, setReason] = useState("");
  const [warningType, setWarningType] = useState("message");
  const [loading, setLoading] = useState(false);

  const sendWarning = async () => {
    if (!userId || !reason) return alert("Fill user and reason");
    setLoading(true);
    await mockApiPost('/admin/warn', { userId, reason });
    alert("Mock Warning issued");
    setUserId(""); setReason("");
    setLoading(false);
  };

  return (
    <div className="p-4 bg-gray-50 rounded border border-gray-200">
      <h3 className="font-semibold mb-3 text-gray-800">Issue Manual Warning</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
        <input className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none" placeholder="User ID" value={userId} onChange={e=>setUserId(e.target.value)} />
        <select className="w-full p-2 border rounded" value={warningType} onChange={e=>setWarningType(e.target.value)}>
          <option value="message">Message</option>
          <option value="livestream">Livestream</option>
          <option value="video">Video</option>
        </select>
      </div>
      <textarea className="w-full p-2 border rounded mb-3" placeholder="Reason..." value={reason} onChange={e=>setReason(e.target.value)} rows={2} />
      <button className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded" onClick={sendWarning} disabled={loading}>
        {loading ? "Sending..." : "Send Warning"}
      </button>
    </div>
  );
}

function CallRecordingCard({ call }) {
  return (
    <div className="bg-gray-800 border border-gray-700 p-4 rounded-lg shadow-sm">
      <div className="flex justify-between items-start mb-3">
        <p className="text-gray-400 text-xs font-mono">{call.chat_code}</p>
        <span className={`text-xs px-2 py-0.5 rounded uppercase font-bold ${call.call_type === 'video' ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'}`}>
          {call.call_type}
        </span>
      </div>
      <video controls className="w-full rounded bg-black mb-2">
        <source src={call.recording_url} />
      </video>
      <div className="flex justify-between items-center">
        <p className="text-xs text-gray-500">{new Date(call.started_at).toLocaleString()}</p>
        <a href={call.recording_url} className="text-xs text-blue-400 hover:underline">Download</a>
      </div>
    </div>
  );
}

// --- MAIN COMPONENT ---

export default function AdminDashboard() {
  const admin = useAdminAuth();
  const [tab, setTab] = useState("users"); 
  
  // Data states
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reports, setReports] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [banAnalytics, setBanAnalytics] = useState({ reasons: {}, total: 0 });
  const [contentCreators, setContentCreators] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [settings, setSettings] = useState({});
  const [security, setSecurity] = useState({});
  const [files, setFiles] = useState([]);
  const [monitor, setMonitor] = useState({ online: [], typing: [] });
  const [recordings, setRecordings] = useState([]);
  
  // NEW Data states
  const [content, setContent] = useState([]);
  const [livestreams, setLivestreams] = useState([]);
  const [payouts, setPayouts] = useState([]);

  const [loading, setLoading] = useState(false);

  // Live feeds simulation
  const [liveMessages, setLiveMessages] = useState([]);

  // Mock Socket Effect
  useEffect(() => {
    const interval = setInterval(() => {
      if (tab === "monitor") {
        const newMsg = {
          id: randomId(),
          sender: genUsername(),
          content: `Simulated live message ${Math.floor(Math.random() * 100)}`,
          timestamp: new Date().toISOString()
        };
        setLiveMessages(prev => [newMsg, ...prev.slice(0, 50)]);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [tab]);

  useEffect(() => {
    (async () => {
      if (!admin) return;
      setLoading(true);
      try {
        if (tab === "users") setUsers(await mockApiGet("/api/admin/users"));
        if (tab === "messages") setMessages(await mockApiGet("/api/admin/messages"));
        if (tab === "reports") setReports(await mockApiGet("/api/admin/reports"));
        if (tab === "analytics") setAnalytics(await mockApiGet("/api/admin/analytics"));
        if (tab === "bans") setBanAnalytics(await mockApiGet("/api/admin/bans/analytics"));
        if (tab === "creators") setContentCreators(await mockApiGet("/api/admin/content-creators"));
        if (tab === "admins") setAdmins(await mockApiGet("/api/admin/admins"));
        if (tab === "settings") setSettings(await mockApiGet("/api/admin/settings"));
        if (tab === "security") setSecurity(await mockApiGet("/api/admin/security"));
        if (tab === "files") setFiles(await mockApiGet("/api/admin/files"));
        if (tab === "recordings") setRecordings((await mockApiGet("/api/admin/call-recordings")).calls);
        if (tab === "content") setContent(await mockApiGet("/api/admin/content"));
        if (tab === "livestreams") setLivestreams(await mockApiGet("/api/admin/livestreams"));
        if (tab === "payouts") setPayouts(await mockApiGet("/api/admin/payouts"));
      } catch (e) { console.error(e); }
      setLoading(false);
    })();
  }, [tab, admin]);

  // --- ACTIONS ---

  const banUser = async (userId) => {
    await mockApiPost(`/api/admin/users/${userId}/ban`);
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, banned: true } : u));
    alert("User banned (Mock)");
  };

  const verifyUser = async (userId) => {
    await mockApiPost(`/api/admin/users/${userId}/verify`);
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, verified: true } : u));
  };

  const shadowBanUser = async (userId) => {
    await mockApiPost(`/api/admin/users/${userId}/shadowban`);
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, shadowbanned: true } : u));
    alert("User Shadowbanned (Mock)");
  };

  const deleteUser = async (userId) => {
    if(!window.confirm("Delete user?")) return;
    await mockApiDelete(`/api/admin/users/${userId}`);
    setUsers(prev => prev.filter(u => u.id !== userId));
  };

  const killStream = async (streamId) => {
    await mockApiPost(`/api/admin/livestreams/${streamId}/kill`);
    setLivestreams(prev => prev.filter(s => s.id !== streamId));
    alert("Stream Killed (Mock)");
  };

  const approvePayout = async (payoutId) => {
    await mockApiPost(`/api/admin/payouts/${payoutId}/approve`);
    setPayouts(prev => prev.map(p => p.id === payoutId ? { ...p, status: "completed" } : p));
  };

  const deleteContent = async (contentId) => {
    await mockApiDelete(`/api/admin/content/${contentId}`);
    setContent(prev => prev.filter(c => c.id !== contentId));
  };

  if (admin === null) return <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">Checking Admin Privileges...</div>;

  return (
    <div className="min-h-screen flex bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 p-4 sticky top-0 h-screen overflow-auto flex flex-col">
        <div className="mb-6">
          <div className="text-xl font-bold text-gray-800">MintZa Admin</div>
          <div className="text-sm text-gray-500 truncate">Mock Mode: <strong>{admin.email}</strong></div>
        </div>
        <nav className="space-y-1 flex-1">
          {[
            ["users", "Users"],
            ["content", "Content Media"],
            ["livestreams", "Livestreams"],
            ["messages", "Messages"],
            ["reports", "Reports"],
            ["analytics", "Analytics"],
            ["bans", "Bans & Analytics"],
            ["recordings", "Call Recordings"],
            ["creators", "Creators"],
            ["payouts", "Payouts & Finance"],
            ["admins", "Admin & Roles"],
            ["settings", "Settings"],
            ["security", "Security"],
            ["monitor", "Real-Time Monitor"]
          ].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`w-full text-left px-3 py-2 rounded transition-colors ${tab === id ? "bg-yellow-400 text-black font-medium" : "text-gray-700 hover:bg-gray-50"}`}>
              {label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-auto">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold text-gray-800 capitalize">{tab}</h1>
        </header>

        <section className="bg-white rounded p-4 shadow min-h-[400px]">
          {loading && <div className="text-blue-500 mb-4">Loading Mock Data...</div>}

          {/* USERS */}
          {tab === "users" && (
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr><th className="p-2 text-left">User</th><th className="p-2 text-left">Status</th><th className="p-2 text-left">Actions</th></tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} className="border-t hover:bg-gray-50">
                      <td className="p-2">
                        <div className="font-medium flex items-center gap-1">
                          {u.username} {u.verified && <span className="text-blue-500 text-xs">✔</span>}
                        </div>
                        <div className="text-xs text-gray-500">{u.email}</div>
                      </td>
                      <td className="p-2">
                        {u.banned ? <Pill color="bg-red-500">Banned</Pill> : 
                         u.shadowbanned ? <Pill color="bg-gray-800">Shadow</Pill> : 
                         <Pill color="bg-green-500">Active</Pill>}
                      </td>
                      <td className="p-2 flex gap-1">
                        {!u.verified && <button onClick={()=>verifyUser(u.id)} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">Verify</button>}
                        {!u.banned && <button onClick={()=>banUser(u.id)} className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs">Ban</button>}
                        {!u.shadowbanned && <button onClick={()=>shadowBanUser(u.id)} className="px-2 py-1 bg-gray-800 text-white rounded text-xs">Shadow</button>}
                        <button onClick={()=>deleteUser(u.id)} className="px-2 py-1 bg-red-500 text-white rounded text-xs">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* CONTENT */}
          {tab === "content" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {content.map(item => (
                <div key={item.id} className="border rounded-lg overflow-hidden bg-gray-50 p-3">
                  <div className={`h-32 rounded flex items-center justify-center text-white font-bold ${item.type === 'video' ? 'bg-red-400' : item.type === 'music' ? 'bg-green-400' : 'bg-blue-400'}`}>
                    {item.type.toUpperCase()}
                  </div>
                  <h3 className="font-bold mt-2">{item.title}</h3>
                  <p className="text-xs text-gray-500">by {item.author_name} • {item.views.toLocaleString()} views</p>
                  <div className="mt-2 flex gap-2">
                    <button onClick={()=>deleteContent(item.id)} className="flex-1 py-1 bg-red-500 text-white rounded text-xs">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* LIVESTREAMS */}
          {tab === "livestreams" && (
            <div className="grid grid-cols-3 gap-4">
              {livestreams.map(s => (
                <div key={s.id} className="border rounded overflow-hidden relative bg-black text-white">
                  <div className="absolute top-2 left-2 bg-red-600 px-2 py-1 text-xs rounded">LIVE • {s.viewers.toLocaleString()}</div>
                  <div className="h-48 bg-gray-900 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-lg font-bold">{s.title}</div>
                      <div className="text-sm text-gray-400">{s.author_name}</div>
                    </div>
                  </div>
                  <div className="p-2 bg-white text-black flex justify-end">
                    <button onClick={()=>killStream(s.id)} className="px-3 py-1 bg-red-600 text-white rounded text-xs">Kill Stream</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* PAYOUTS */}
          {tab === "payouts" && (
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr><th>Creator</th><th>Amount</th><th>Method</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {payouts.map(p => (
                  <tr key={p.id} className="border-t">
                    <td className="p-2 font-medium">{p.creator_name}</td>
                    <td className="p-2 text-green-600">${p.amount}</td>
                    <td className="p-2">{p.method}</td>
                    <td className="p-2"><Pill color={p.status === 'completed' ? 'bg-green-500' : 'bg-yellow-500'}>{p.status}</Pill></td>
                    <td className="p-2">
                      {p.status === 'pending' && <button onClick={()=>approvePayout(p.id)} className="px-3 py-1 bg-green-600 text-white rounded text-xs">Approve</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* ANALYTICS */}
          {tab === "analytics" && analytics && (
            <div className="grid grid-cols-4 gap-4">
              <div className="p-4 border rounded bg-blue-50">
                <div className="text-sm text-gray-500">Total Users</div>
                <div className="text-2xl font-bold">{analytics.totalUsers.toLocaleString()}</div>
              </div>
              <div className="p-4 border rounded bg-green-50">
                <div className="text-sm text-gray-500">Active Now</div>
                <div className="text-2xl font-bold">{analytics.activeNow}</div>
              </div>
              <div className="p-4 border rounded bg-purple-50">
                <div className="text-sm text-gray-500">Watch Time</div>
                <div className="text-2xl font-bold">{analytics.watchTime}h</div>
              </div>
              <div className="p-4 border rounded bg-yellow-50">
                <div className="text-sm text-gray-500">Revenue</div>
                <div className="text-2xl font-bold">${analytics.revenue.toLocaleString()}</div>
              </div>
            </div>
          )}

          {/* REPORTS */}
          {tab === "reports" && (
            <div className="space-y-2">
              {reports.map(r => (
                <div key={r.id} className="p-3 border rounded bg-red-50 flex justify-between items-center">
                  <div>
                    <div className="font-bold text-red-800">{r.target_type} Report</div>
                    <div className="text-sm text-gray-600">Reason: {r.reason}</div>
                  </div>
                  <div className="flex gap-2">
                    <button className="px-3 py-1 bg-red-500 text-white rounded text-xs">Remove</button>
                    <button className="px-3 py-1 bg-gray-200 rounded text-xs">Dismiss</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* BANS */}
          {tab === "bans" && (
            <div className="grid grid-cols-2 gap-6">
              <div className="border rounded p-4">
                <h3 className="font-bold mb-2">Total Bans: {banAnalytics.total}</h3>
                {Object.entries(banAnalytics.reasons).map(([r, c]) => (
                  <div key={r} className="flex justify-between text-sm py-1 border-b"><span>{r}</span><span>{c}</span></div>
                ))}
              </div>
              <AdminWarningPanel />
            </div>
          )}

          {/* RECORDINGS */}
          {tab === "recordings" && (
            <div className="grid grid-cols-3 gap-4">
              {recordings.map(r => <CallRecordingCard key={r.id} call={r} />)}
            </div>
          )}

          {/* CREATORS */}
          {tab === "creators" && (
            <table className="w-full text-sm">
              <thead className="bg-gray-50"><tr><th>Name</th><th>Status</th><th>Earnings</th></tr></thead>
              <tbody>
                {contentCreators.map(c => (
                  <tr key={c.id} className="border-t">
                    <td className="p-2">{c.username} {c.verified && <span className="text-blue-500">✔</span>}</td>
                    <td className="p-2">{c.banned ? <Pill color="bg-red-500">Banned</Pill> : <Pill color="bg-green-500">Active</Pill>}</td>
                    <td className="p-2">${(Math.random()*1000).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* ADMINS */}
          {tab === "admins" && (
            <table className="w-full text-sm">
              <thead className="bg-gray-50"><tr><th>Email</th><th>Role</th></tr></thead>
              <tbody>
                {admins.map(a => (
                  <tr key={a.id} className="border-t">
                    <td className="p-2">{a.email}</td>
                    <td className="p-2"><Pill color="bg-black">{a.role}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* SETTINGS */}
          {tab === "settings" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 border rounded">
                <div><strong>Maintenance Mode</strong><div className="text-xs text-gray-500">Disable platform for all users</div></div>
                <button className="px-4 py-2 bg-gray-200 rounded">Toggle</button>
              </div>
              <div className="flex justify-between items-center p-4 border rounded">
                <div><strong>Global Chat</strong><div className="text-xs text-gray-500">Enable/Disable chat globally</div></div>
                <button className="px-4 py-2 bg-blue-600 text-white rounded">Enabled</button>
              </div>
            </div>
          )}

          {/* SECURITY */}
          {tab === "security" && (
            <div className="border p-4 rounded">
              <h3 className="font-bold mb-2">Blocked IPs</h3>
              <div className="flex gap-2 mb-4">
                <input className="flex-1 p-2 border rounded" placeholder="Enter IP to block" />
                <button className="px-4 py-2 bg-red-600 text-white rounded">Block</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {security.blockedIPs?.map(ip => <span key={ip} className="px-2 py-1 bg-gray-200 rounded text-xs font-mono">{ip}</span>)}
              </div>
            </div>
          )}

          {/* MONITOR */}
          {tab === "monitor" && (
            <div className="grid grid-cols-2 gap-4">
              <div className="border rounded p-4 h-64 overflow-auto bg-white">
                <h3 className="font-bold sticky top-0 bg-white pb-2">Live Message Feed</h3>
                {liveMessages.map(m => (
                  <div key={m.id} className="border-b py-1 text-sm">
                    <strong>{m.sender}:</strong> {m.content}
                  </div>
                ))}
              </div>
              <div className="border rounded p-4 bg-gray-50 flex items-center justify-center text-gray-400">
                System Health: OK (Mock)
              </div>
            </div>
          )}

        </section>
      </main>
    </div>
  );
}
