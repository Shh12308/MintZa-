import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import { socket } from "../utils/socket";
import { z } from "zod";
import { AgoraVideoPlayer } from "agora-rtc-react";
import { BACKEND } from "../utils/api";

// =============================================================================
// CONSTANTS
// =============================================================================

const MAX_MESSAGE_LENGTH = 500;
const GIFT_ANIMATION_DURATION = 4000;

const STREAM_TYPES = [
  {
    id: "camera",
    name: "Camera LIVE",
    icon: "🎥",
    description: "TikTok-style vertical streaming",
    defaultOrientation: "portrait",
    sources: { camera: true, microphone: true, screen: false },
  },
  {
    id: "gaming",
    name: "Gaming",
    icon: "🎮",
    description: "Twitch-style game streaming",
    defaultOrientation: "landscape",
    sources: { camera: true, microphone: true, screen: true },
  },
  {
    id: "screen",
    name: "Share Screen",
    icon: "🖥️",
    description: "Presentations & tutorials",
    defaultOrientation: "landscape",
    sources: { camera: false, microphone: true, screen: true },
  },
  {
    id: "music",
    name: "Music",
    icon: "🎤",
    description: "Singing & music performance",
    defaultOrientation: "portrait",
    sources: { camera: true, microphone: true, screen: false },
  },
  {
    id: "art",
    name: "Art / Draw",
    icon: "🎨",
    description: "Digital art & drawing",
    defaultOrientation: "landscape",
    sources: { camera: false, microphone: true, screen: true },
  },
  {
    id: "education",
    name: "Education",
    icon: "📚",
    description: "Teaching & tutorials",
    defaultOrientation: "landscape",
    sources: { camera: true, microphone: true, screen: true },
  },
  {
    id: "podcast",
    name: "Podcast",
    icon: "🎙️",
    description: "Audio-focused conversation",
    defaultOrientation: "landscape",
    sources: { camera: true, microphone: true, screen: false },
  },
  {
    id: "general",
    name: "General",
    icon: "🌐",
    description: "Anything goes",
    defaultOrientation: "landscape",
    sources: { camera: true, microphone: true, screen: false },
  },
];

const LAYOUT_OPTIONS = [
  { id: "fullscreen", name: "Fullscreen", icon: "⬜" },
  { id: "camera-corner", name: "Camera Corner", icon: "🔲" },
  { id: "side-by-side", name: "Side by Side", icon: "▯▋" },
  { id: "camera-bottom", name: "Camera Bottom", icon: "⊟" },
];

const CATEGORIES = [
  "gaming", "music", "art", "education", "entertainment", "sports", "tech", "general",
];

const PRIVACY_OPTIONS = ["public", "private", "unlisted"];

const GIFTS = [
  { id: 1, name: "Rose", price: 10, icon: "🌹", sound: "/sounds/rose.mp3" },
  { id: 2, name: "Heart", price: 25, icon: "❤️", sound: "/sounds/heart.mp3" },
  { id: 3, name: "Star", price: 75, icon: "⭐", sound: "/sounds/star.mp3" },
  { id: 4, name: "Rocket", price: 50, icon: "🚀", sound: "/sounds/rocket.mp3" },
  { id: 5, name: "Diamond", price: 100, icon: "💎", sound: "/sounds/diamond.mp3" },
  { id: 6, name: "Universe", price: 500, icon: "🪐", sound: "/sounds/universe.mp3" },
];

// =============================================================================
// VALIDATION
// =============================================================================

const streamFormSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(100),
  category: z.enum(CATEGORIES),
  tags: z.string().transform(v => v.split(",").map(t => t.trim()).filter(Boolean)),
  privacy: z.enum(PRIVACY_OPTIONS),
  delay: z.coerce.number().min(0).max(300),
  autoRecord: z.boolean(),
  thumbnailFile: z.instanceof(File).nullable().optional(),
  agreed: z.literal(true, { errorMap: () => ({ message: "You must agree to the terms" }) }),
});

// =============================================================================
// UUID TO NUMBER (for Agora UID)
// =============================================================================

function uuidToNumber(uuid) {
  let hash = 0;
  for (let i = 0; i < uuid.length; i++) {
    hash = ((hash << 5) - hash) + uuid.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash) % 2147483647;
}

// =============================================================================
// STREAM DATA HOOK
// =============================================================================

const useStreamData = (streamId) => {
  const [viewers, setViewers] = useState(0);
  const [messages, setMessages] = useState([]);
  const [topGifters, setTopGifters] = useState([]);
  const [recentDonations, setRecentDonations] = useState([]);
  const [joinRequests, setJoinRequests] = useState([]);
  const [chatMode, setChatMode] = useState(null);
  const [chatError, setChatError] = useState(null);

  useEffect(() => {
    if (!streamId) {
      setViewers(0);
      setMessages([]);
      setTopGifters([]);
      setRecentDonations([]);
      setJoinRequests([]);
      setChatMode(null);
      setChatError(null);
      return undefined;
    }

    const handlers = {
      "viewer-count": (count) => setViewers(Number(count) || 0),
      "chat-message": (msg) => setMessages(prev => [...prev.slice(-99), msg]),
      "top-gifters": (g) => setTopGifters(Array.isArray(g) ? g : []),
      "recent-donations": (d) => setRecentDonations(Array.isArray(d) ? d : []),
      "join-request": (req) => {
        setJoinRequests(prev => {
          if (req?.userId && prev.some(i => i.userId === req.userId)) return prev;
          return [...prev, req];
        });
      },
      "chat-mode-updated": (mode) => setChatMode(mode),
      "chat-error": (err) => { setChatError(err.message); setTimeout(() => setChatError(null), 3000); },
      "super-chat": (msg) => setMessages(prev => [...prev.slice(-99), { ...msg, type: "super_chat", text: msg.message }]),
      "gift-sent": (msg) => setMessages(prev => [...prev.slice(-99), { id: `gift-${msg.timestamp}`, userId: msg.userId, username: msg.username, type: "gift", gift: msg.gift, amount: msg.amount, text: `sent ${msg.gift?.icon} ${msg.gift?.name}`, timestamp: msg.timestamp }]),
      "message-deleted": (d) => setMessages(prev => prev.filter(m => m.id !== d.messageId)),
      "user-timed-out": (d) => setMessages(prev => prev.filter(m => m.userId !== d.userId)),
      "user-banned": (d) => setMessages(prev => prev.filter(m => m.userId !== d.userId)),
      "raid-received": (d) => setMessages(prev => [...prev.slice(-99), { id: `raid-${Date.now()}`, userId: d.raiderId, username: d.raiderUsername, type: "raid", text: ` raided with ${d.viewerCount} viewers!`, timestamp: Date.now() }]),
    };

    Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
    return () => Object.entries(handlers).forEach(([event, handler]) => socket.off(event, handler));
  }, [streamId]);

  return { viewers, messages, topGifters, recentDonations, joinRequests, setJoinRequests, clearJoinRequests: useCallback(() => setJoinRequests([]), []), chatMode, chatError };
};

// =============================================================================
// AGORA STUDIO HOOK (Multi-Source Support)
// =============================================================================

const useAgoraStudio = () => {
  const clientRef = useRef(null);
  const tracksRef = useRef({ cameraTrack: null, microphoneTrack: null, screenTrack: null });
  const [tracks, setTracks] = useState({ cameraTrack: null, microphoneTrack: null, screenTrack: null });
  const [joined, setJoined] = useState(false);
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [sourceStates, setSourceStates] = useState({ camera: false, microphone: false, screen: false });

  useEffect(() => {
    const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
    clientRef.current = client;

    const handleUserPublished = async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);
        setRemoteUsers(prev => {
          const exists = prev.find(i => i.uid === user.uid);
          return exists ? prev.map(i => i.uid === user.uid ? user : i) : [...prev, user];
        });
      } catch (e) { console.error("Subscribe error:", e); }
    };

    const handleUserLeft = (user) => setRemoteUsers(prev => prev.filter(i => i.uid !== user.uid));
    const handleUserUnpublished = handleUserLeft;

    client.on("user-published", handleUserPublished);
    client.on("user-unpublished", handleUserUnpublished);
    client.on("user-left", handleUserLeft);

    return () => {
      client.off("user-published", handleUserPublished);
      client.off("user-unpublished", handleUserUnpublished);
      client.off("user-left", handleUserLeft);
      if (client.connectionState !== "DISCONNECTED") client.leave().catch(() => {});
      clientRef.current = null;
    };
  }, []);

  const joinChannel = useCallback(async (channel, token, appId, uid) => {
    const client = clientRef.current;
    if (!client || !channel || !appId) throw new Error("Invalid Agora config");

    const safeChannel = String(channel).substring(0, 64);
    const numericUid = typeof uid === 'number' ? uid : parseInt(uid) || 0;

    if (client.connectionState !== "DISCONNECTED") await client.leave();

    await client.join(appId, safeChannel, token || null, numericUid);
    setJoined(true);
    console.log("🔵 Joined Agora:", safeChannel, numericUid);
  }, []);

  const leaveChannel = useCallback(async () => {
    const client = clientRef.current;
    const t = tracksRef.current;

    Object.values(t).forEach(track => { if (track) { try { track.stop(); track.close(); } catch {} } });
    tracksRef.current = { cameraTrack: null, microphoneTrack: null, screenTrack: null };
    setTracks({ cameraTrack: null, microphoneTrack: null, screenTrack: null });
    setSourceStates({ camera: false, microphone: false, screen: false });

    if (client?.connectionState !== "DISCONNECTED") await client.leave();
    setJoined(false);
    setRemoteUsers([]);
  }, []);

  const startCamera = useCallback(async () => {
    const client = clientRef.current;
    if (!client || tracksRef.current.cameraTrack) return;

    const [audioTrack, videoTrack] = await AgoraRTC.createMicrophoneAndCameraTracks({}, { encoderConfig: "720p_1" });
    tracksRef.current.cameraTrack = videoTrack;
    tracksRef.current.microphoneTrack = audioTrack;
    setTracks(prev => ({ ...prev, cameraTrack: videoTrack, microphoneTrack: audioTrack }));
    setSourceStates(prev => ({ ...prev, camera: true, microphone: true }));

    await client.publish([audioTrack, videoTrack]);
    console.log("🎥 Camera started");
  }, []);

  const stopCamera = useCallback(async () => {
    const client = clientRef.current;
    const { cameraTrack, microphoneTrack } = tracksRef.current;
    if (!client || !cameraTrack) return;

    try { await client.unpublish([cameraTrack, microphoneTrack].filter(Boolean)); } catch {}
    cameraTrack?.close();
    microphoneTrack?.close();
    tracksRef.current.cameraTrack = null;
    tracksRef.current.microphoneTrack = null;
    setTracks(prev => ({ ...prev, cameraTrack: null, microphoneTrack: null }));
    setSourceStates(prev => ({ ...prev, camera: false, microphone: false }));
    console.log("🎥 Camera stopped");
  }, []);

  const toggleMicrophone = useCallback(() => {
    const track = tracksRef.current.microphoneTrack;
    if (!track) return false;
    const enabled = !track.enabled;
    track.setEnabled(enabled);
    setSourceStates(prev => ({ ...prev, microphone: enabled }));
    return enabled;
  }, []);

  const startScreenShare = useCallback(async () => {
    const client = clientRef.current;
    if (!client || tracksRef.current.screenTrack) return;

    try {
      const screenTrack = await AgoraRTC.createScreenVideoTrack({ encoderConfig: "1080p_1" }, "disable");
      tracksRef.current.screenTrack = screenTrack;
      setTracks(prev => ({ ...prev, screenTrack }));
      setSourceStates(prev => ({ ...prev, screen: true }));

      await client.publish(screenTrack);
      console.log("🖥️ Screen share started");

      // Handle browser's stop sharing
      screenTrack.on("track-ended", () => {
        tracksRef.current.screenTrack = null;
        setTracks(prev => ({ ...prev, screenTrack: null }));
        setSourceStates(prev => ({ ...prev, screen: false }));
        console.log("🖥️ Screen share stopped by user");
      });
    } catch (e) {
      console.error("Screen share error:", e);
      throw e;
    }
  }, []);

  const stopScreenShare = useCallback(async () => {
    const client = clientRef.current;
    const { screenTrack } = tracksRef.current;
    if (!client || !screenTrack) return;

    try { await client.unpublish(screenTrack); } catch {}
    screenTrack.close();
    tracksRef.current.screenTrack = null;
    setTracks(prev => ({ ...prev, screenTrack: null }));
    setSourceStates(prev => ({ ...prev, screen: false }));
    console.log("🖥️ Screen share stopped");
  }, []);

  return {
    client: clientRef.current, tracks, joined, remoteUsers, sourceStates,
    joinChannel, leaveChannel, startCamera, stopCamera, toggleMicrophone, startScreenShare, stopScreenShare,
  };
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export default function StreamerLive() {
  const token = useMemo(() => localStorage.getItem("mintza_token"), []);

  // --- Phase State ---
  const [phase, setPhase] = useState("setup"); // setup | preview | live

  // --- Stream Type ---
  const [streamType, setStreamType] = useState(null);
  const [orientation, setOrientation] = useState("landscape");
  const [layout, setLayout] = useState("fullscreen");

  // --- Form State ---
  const [formData, setFormData] = useState({
    title: "", category: "general", tags: "", privacy: "public",
    delay: 0, autoRecord: true, thumbnailFile: null, agreed: false,
  });
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- Stream State ---
  const [stream, setStream] = useState(null);
  const [streamError, setStreamError] = useState(null);

  // --- UI State ---
  const [chat, setChat] = useState("");
  const [giftsFlying, setGiftsFlying] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [showGiftPanel, setShowGiftPanel] = useState(false);
  const [showJoinRequests, setShowJoinRequests] = useState(false);
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);

  // --- Refs ---
  const mainStageRef = useRef(null);
  const chatContainerRef = useRef(null);

  // --- Hooks ---
  const { viewers, messages, topGifters, recentDonations, joinRequests, setJoinRequests, clearJoinRequests, chatMode, chatError } = useStreamData(stream?.stream_id || null);
  const { tracks, joined, remoteUsers, sourceStates, joinChannel, leaveChannel, startCamera, stopCamera, toggleMicrophone, startScreenShare, stopScreenShare } = useAgoraStudio();

  // --- Auto-scroll chat ---
  useEffect(() => {
    if (chatContainerRef.current) chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
  }, [messages]);

  // --- Cleanup on unmount ---
  useEffect(() => () => leaveChannel().catch(() => {}), [leaveChannel]);

  // --- Form handlers ---
  const handleInputChange = useCallback((e) => {
    const { name, value, type } = e.target;
    const nextValue = type === "checkbox" ? e.target.checked : type === "file" ? e.target.files?.[0] || null : type === "number" ? Number(value) : value;
    setFormData(prev => ({ ...prev, [name]: nextValue }));
    if (formErrors[name]) setFormErrors(prev => ({ ...prev, [name]: "" }));
  }, [formErrors]);

  const validateForm = useCallback(() => {
    const result = streamFormSchema.safeParse(formData);
    if (result.success) { setFormErrors({}); return true; }
    const errors = {};
    result.error.issues.forEach(i => { if (i.path[0]) errors[i.path[0]] = i.message; });
    setFormErrors(errors);
    return false;
  }, [formData]);

  // --- Select stream type ---
  const selectStreamType = useCallback((type) => {
    const typeConfig = STREAM_TYPES.find(t => t.id === type);
    if (typeConfig) {
      setStreamType(type);
      setOrientation(typeConfig.defaultOrientation);
      setLayout(type.id === "gaming" ? "camera-corner" : "fullscreen");
    }
  }, []);

  // --- Go to preview ---
  const goToPreview = useCallback(() => {
    if (!streamType) return;
    setPhase("preview");
  }, [streamType]);

  // --- Start stream ---
  const startStream = useCallback(async () => {
    if (!token) { setStreamError("Please sign in to go live."); return; }
    if (!validateForm()) return;

    setIsSubmitting(true);
    setStreamError(null);

    try {
      let thumbnail = "";
      if (formData.thumbnailFile) {
        const uploadData = new FormData();
        uploadData.append("file", formData.thumbnailFile);
        const uploadRes = await fetch(`${BACKEND}/api/upload/thumbnail`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: uploadData });
        if (!uploadRes.ok) throw new Error("Failed to upload thumbnail");
        const uploadJson = await uploadRes.json();
        thumbnail = uploadJson.url || "";
      }

      const streamRes = await fetch(`${BACKEND}/api/livestreams/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: formData.title.trim(), category: formData.category,
          tags: formData.tags.split(",").map(t => t.trim()).filter(Boolean),
          privacy: formData.privacy, delay: Number(formData.delay),
          autoRecord: formData.autoRecord, thumbnail,
          streamType, orientation, layout,
          sources: { camera: streamType !== "art", microphone: true, screen: ["gaming", "screen", "art", "education"].includes(streamType) },
        }),
      });

      if (!streamRes.ok) {
        const errData = await streamRes.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to create stream");
      }

      const streamData = await streamRes.json();
      if (!streamData?.stream_id) throw new Error("No stream ID returned");
      setStream(streamData);

      const tokenRes = await fetch(`${BACKEND}/api/agora/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ channelName: String(streamData.stream_id) }),
      });

      if (!tokenRes.ok) {
        const errData = await tokenRes.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to get Agora token");
      }

      const agoraData = await tokenRes.json();
      const { appId, token: agoraToken, uid } = agoraData;
      if (!appId) throw new Error("Agora not configured");

      const safeChannel = String(streamData.stream_id).substring(0, 64);
      const numericUid = typeof uid === 'number' ? uid : parseInt(uid) || 0;

      await joinChannel(safeChannel, agoraToken, appId, numericUid);

      // Start appropriate sources
      const typeConfig = STREAM_TYPES.find(t => t.id === streamType);
      if (typeConfig?.sources.camera) await startCamera();
      if (typeConfig?.sources.screen) await startScreenShare();

      socket.emit("join-stream", streamData.stream_id);
      socket.emit("get-top-gifters", { streamId: streamData.stream_id });
      socket.emit("get-recent-donations", { streamId: streamData.stream_id });

      setPhase("live");
    } catch (error) {
      console.error("Start stream error:", error);
      setStream(null);
      setStreamError(error instanceof Error ? error.message : "Failed to start stream");
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, token, validateForm, joinChannel, startCamera, startScreenShare, streamType]);

  // --- End stream ---
  const endStream = useCallback(async () => {
    const streamId = stream?.stream_id;
    try {
      if (streamId && token) {
        await fetch(`${BACKEND}/api/livestreams/end/${streamId}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
      }
    } finally {
      await leaveChannel();
      if (streamId) socket.emit("leave-stream", streamId);
      setStream(null);
      setPhase("setup");
      setStreamType(null);
      clearJoinRequests();
      setStreamError(null);
    }
  }, [stream, token, leaveChannel, clearJoinRequests]);

  // --- Chat ---
  const sendMessage = useCallback(() => {
    const msg = chat.trim();
    if (!msg || !stream) return;
    if (msg.length > MAX_MESSAGE_LENGTH) { setFormErrors(p => ({ ...p, chat: `Max ${MAX_MESSAGE_LENGTH} chars` })); return; }
    socket.emit("stream-chat-message", { streamId: stream.stream_id, text: msg });
    setChat("");
    setFormErrors(p => ({ ...p, chat: "" }));
  }, [chat, stream]);

  // --- Gifts ---
  const sendGift = useCallback((gift) => {
    if (!stream) return;
    const id = `${Date.now()}-${Math.random()}`;
    const audio = new Audio(gift.sound);
    audio.volume = volume / 100;
    audio.play().catch(() => {});
    setGiftsFlying(prev => [...prev, { ...gift, id, left: Math.random() * 80 + 10 }]);
    setTimeout(() => setGiftsFlying(prev => prev.filter(g => g.id !== id)), GIFT_ANIMATION_DURATION);
    socket.emit("send-gift", { streamId: stream.stream_id, giftId: gift.id, amount: gift.price });
    setShowGiftPanel(false);
  }, [stream, volume]);

  // --- Join requests ---
  const acceptJoin = useCallback((req) => {
    if (!stream || !req?.userId) return;
    socket.emit("accept-join", { streamId: stream.stream_id, userId: req.userId });
    setJoinRequests(prev => prev.filter(i => i.userId !== req.userId));
  }, [stream, setJoinRequests]);

  const rejectJoin = useCallback((req) => {
    if (!stream || !req?.userId) return;
    socket.emit("reject-join", { streamId: stream.stream_id, userId: req.userId });
    setJoinRequests(prev => prev.filter(i => i.userId !== req.userId));
  }, [stream, setJoinRequests]);

  // --- Chat mode ---
  const updateChatMode = useCallback((mode) => {
    if (stream) socket.emit("update-chat-mode", { streamId: stream.stream_id, mode });
  }, [stream]);

  // --- Memoized values ---
  const sortedMessages = useMemo(() => [...messages].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0)), [messages]);
  const totalEarnings = useMemo(() => recentDonations.reduce((sum, d) => sum + Number(d.amount || 0), 0), [recentDonations]);

  // --- Not authenticated ---
  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black px-4">
        <div className="w-full max-w-md rounded-xl bg-gray-900 p-8 text-center text-white">
          <h1 className="mb-3 text-2xl font-bold">Sign in to go live</h1>
          <p className="text-gray-400">You need to be authenticated before starting a livestream.</p>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // RENDER: SETUP PHASE - Stream Type Selection
  // ===========================================================================

  if (phase === "setup") {
    return (
      <div className="min-h-screen bg-black text-white">
        <header className="border-b border-gray-800 bg-gray-900 p-4">
          <div className="mx-auto flex max-w-5xl items-center justify-between">
            <h1 className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-2xl font-bold text-transparent">Go LIVE</h1>
          </div>
        </header>

        <main className="mx-auto max-w-5xl p-6">
          {!streamType ? (
            <>
              <h2 className="mb-2 text-3xl font-bold">What are you streaming?</h2>
              <p className="mb-8 text-gray-400">Choose your stream type to continue.</p>

              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {STREAM_TYPES.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => selectStreamType(type.id)}
                    className="group flex flex-col items-center gap-3 rounded-xl bg-gray-900 p-6 transition-all hover:bg-gray-800 hover:ring-2 hover:ring-blue-500"
                  >
                    <span className="text-5xl transition-transform group-hover:scale-110">{type.icon}</span>
                    <span className="font-bold">{type.name}</span>
                    <span className="text-center text-xs text-gray-400">{type.description}</span>
                  </button>
                ))}
              </div>

              <button type="button" onClick={() => setStreamType("general")} className="mt-6 text-gray-400 hover:text-white">
                ← Back
              </button>
            </>
          ) : (
            <div className="mx-auto max-w-2xl">
              <button type="button" onClick={() => setStreamType(null)} className="mb-6 flex items-center gap-2 text-gray-400 hover:text-white">
                ← Choose different type
              </button>

              <div className="mb-6 flex items-center gap-4">
                <span className="text-5xl">{STREAM_TYPES.find(t => t.id === streamType)?.icon}</span>
                <div>
                  <h2 className="text-2xl font-bold">{STREAM_TYPES.find(t => t.id === streamType)?.name}</h2>
                  <p className="text-gray-400">{STREAM_TYPES.find(t => t.id === streamType)?.description}</p>
                </div>
              </div>

              {streamError && (
                <div className="mb-4 rounded-lg border border-red-500 bg-red-900/50 p-4 text-red-200">{streamError}</div>
              )}

              <form onSubmit={(e) => { e.preventDefault(); goToPreview(); }} className="space-y-4">
                <div>
                  <label htmlFor="title" className="mb-2 block text-sm font-medium">Stream Title *</label>
                  <input type="text" id="title" name="title" value={formData.title} onChange={handleInputChange}
                    className={`w-full rounded-lg border p-3 bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 ${formErrors.title ? "border-red-500" : "border-gray-700"}`}
                    placeholder="Enter an engaging title..." maxLength={100} required />
                  {formErrors.title && <p className="mt-1 text-sm text-red-400">{formErrors.title}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="category" className="mb-2 block text-sm font-medium">Category</label>
                    <select id="category" name="category" value={formData.category} onChange={handleInputChange}
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="privacy" className="mb-2 block text-sm font-medium">Privacy</label>
                    <select id="privacy" name="privacy" value={formData.privacy} onChange={handleInputChange}
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {PRIVACY_OPTIONS.map(o => <option key={o} value={o}>{o.charAt(0).toUpperCase() + o.slice(1)}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="tags" className="mb-2 block text-sm font-medium">Tags</label>
                  <input type="text" id="tags" name="tags" value={formData.tags} onChange={handleInputChange}
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="gaming, music, live..." />
                </div>

                <div>
                  <label htmlFor="thumbnail" className="mb-2 block text-sm font-medium">Thumbnail</label>
                  <input type="file" id="thumbnail" name="thumbnailFile" onChange={handleInputChange} accept="image/*"
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3 file:mr-4 file:rounded-full file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-blue-700" />
                </div>

                {/* Orientation selector for camera/music */}
                {["camera", "music"].includes(streamType) && (
                  <div>
                    <label className="mb-2 block text-sm font-medium">Orientation</label>
                    <div className="flex gap-4">
                      <button type="button" onClick={() => setOrientation("portrait")}
                        className={`flex flex-1 flex-col items-center gap-2 rounded-lg p-4 ${orientation === "portrait" ? "bg-blue-600" : "bg-gray-800"}`}>
                        <span className="text-2xl">📱</span>
                        <span className="text-sm">Vertical (9:16)</span>
                      </button>
                      <button type="button" onClick={() => setOrientation("landscape")}
                        className={`flex flex-1 flex-col items-center gap-2 rounded-lg p-4 ${orientation === "landscape" ? "bg-blue-600" : "bg-gray-800"}`}>
                        <span className="text-2xl">🖥️</span>
                        <span className="text-sm">Landscape (16:9)</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Layout selector for gaming */}
                {["gaming", "education"].includes(streamType) && (
                  <div>
                    <label className="mb-2 block text-sm font-medium">Webcam Layout</label>
                    <div className="flex gap-2">
                      {LAYOUT_OPTIONS.map(l => (
                        <button key={l.id} type="button" onClick={() => setLayout(l.id)}
                          className={`flex-1 rounded-lg p-3 text-center text-sm ${layout === l.id ? "bg-blue-600" : "bg-gray-800 hover:bg-gray-700"}`}>
                          <span className="block text-xl">{l.icon}</span>
                          <span className="block text-xs">{l.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="delay" className="mb-2 block text-sm font-medium">Stream Delay (seconds)</label>
                    <input type="number" id="delay" name="delay" value={formData.delay} onChange={handleInputChange} min="0" max="300"
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="flex items-center">
                    <input type="checkbox" id="autoRecord" name="autoRecord" checked={formData.autoRecord} onChange={handleInputChange}
                      className="h-4 w-4 rounded border-gray-600 bg-gray-800 text-blue-600 focus:ring-blue-500" />
                    <label htmlFor="autoRecord" className="ml-2 text-sm font-medium">Auto-record</label>
                  </div>
                </div>

                <div className="flex items-start">
                  <input type="checkbox" id="agreed" name="agreed" checked={formData.agreed} onChange={handleInputChange}
                    className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-800 text-blue-600 focus:ring-blue-500" required />
                  <label htmlFor="agreed" className="ml-2 text-sm">
                    I agree to the <a href="#" className="text-blue-400 hover:underline">Terms of Service</a> and{" "}
                    <a href="#" className="text-blue-400 hover:underline">Community Guidelines</a>
                  </label>
                </div>
                {formErrors.agreed && <p className="text-sm text-red-400">{formErrors.agreed}</p>}

                <button type="submit" disabled={isSubmitting || !formData.agreed}
                  className="w-full rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 py-3 font-bold text-white transition-all hover:from-blue-700 hover:to-purple-700 disabled:cursor-not-allowed disabled:from-gray-600 disabled:to-gray-700">
                  {isSubmitting ? "Starting..." : "Preview & Go Live →"}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    );
  }

  // ===========================================================================
  // RENDER: PREVIEW PHASE
  // ===========================================================================

  if (phase === "preview") {
    return (
      <div className="min-h-screen bg-black text-white">
        <header className="border-b border-gray-800 bg-gray-900 p-4">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <h1 className="text-xl font-bold">Preview: {formData.title}</h1>
            <div className="flex gap-3">
              <button type="button" onClick={() => setPhase("setup")} className="rounded-lg bg-gray-700 px-4 py-2 hover:bg-gray-600">← Back</button>
              <button type="button" onClick={startStream} disabled={isSubmitting}
                className="rounded-lg bg-red-600 px-6 py-2 font-bold hover:bg-red-700 disabled:opacity-50">
                {isSubmitting ? "Starting..." : "🔴 GO LIVE"}
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl p-6">
          <div className={`mx-auto overflow-hidden rounded-xl bg-gray-900 ${orientation === "portrait" ? "max-w-sm aspect-[9/16]" : "aspect-video"}`}>
            {tracks.cameraTrack ? (
              <AgoraVideoPlayer videoTrack={tracks.cameraTrack} className="h-full w-full object-cover" />
            ) : tracks.screenTrack ? (
              <AgoraVideoPlayer videoTrack={tracks.screenTrack} className="h-full w-full" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-gray-500">
                <div className="text-center">
                  <p className="text-6xl mb-4">🎥</p>
                  <p>Preview will appear here</p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex justify-center gap-4">
            <div className="rounded-lg bg-gray-900 p-4 text-center">
              <p className="text-sm text-gray-400">Source</p>
              <p className="font-bold">{STREAM_TYPES.find(t => t.id === streamType)?.icon} {STREAM_TYPES.find(t => t.id === streamType)?.name}</p>
            </div>
            <div className="rounded-lg bg-gray-900 p-4 text-center">
              <p className="text-sm text-gray-400">Orientation</p>
              <p className="font-bold">{orientation === "portrait" ? "📱 Vertical" : "🖥️ Landscape"}</p>
            </div>
            <div className="rounded-lg bg-gray-900 p-4 text-center">
              <p className="text-sm text-gray-400">Layout</p>
              <p className="font-bold">{LAYOUT_OPTIONS.find(l => l.id === layout)?.name}</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ===========================================================================
  // RENDER: LIVE PHASE
  // ===========================================================================

  const isPortraitLive = orientation === "portrait" && !sourceStates.screen;

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900 p-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 animate-pulse rounded-full bg-red-500" />
            <h1 className="text-xl font-bold">{stream?.title}</h1>
            <span className="text-gray-400">{viewers.toLocaleString()} viewers</span>
          </div>
          <div className="flex items-center gap-2">
            {joinRequests.length > 0 && (
              <button type="button" onClick={() => setShowJoinRequests(p => !p)}
                className="relative rounded-lg bg-yellow-600 px-3 py-2 text-sm hover:bg-yellow-700">
                👥 {joinRequests.length}
              </button>
            )}
            <button type="button" onClick={() => setShowSettings(p => !p)} className="rounded-lg p-2 hover:bg-gray-800">⚙️</button>
            <button type="button" onClick={endStream} className="rounded-lg bg-red-600 px-4 py-2 font-medium hover:bg-red-700">End Stream</button>
          </div>
        </div>
      </header>

      <main className={`mx-auto max-w-7xl p-4 ${isPortraitLive ? "flex flex-col lg:flex-row gap-4" : "grid grid-cols-1 gap-4 lg:grid-cols-3"}`}>
        {/* Main Stage */}
        <div className={isPortraitLive ? "lg:flex-1" : "lg:col-span-2"}>
          <div ref={mainStageRef} className={`relative overflow-hidden rounded-xl bg-gray-900 ${isPortraitLive ? "mx-auto max-w-sm aspect-[9/16]" : "aspect-video"}`}>
            {/* Screen Share (Gaming/Education/Art) */}
            {sourceStates.screen && (
              <AgoraVideoPlayer videoTrack={tracks.screenTrack} className="h-full w-full" />
            )}

            {/* Camera (TikTok/Music/General) */}
            {!sourceStates.screen && sourceStates.camera && layout === "fullscreen" && (
              <AgoraVideoPlayer videoTrack={tracks.cameraTrack} className="h-full w-full" />
            )}

            {/* Camera Overlay (Gaming layout) */}
            {sourceStates.screen && sourceStates.camera && layout === "camera-corner" && (
              <div className="absolute bottom-4 right-4 h-32 w-44 overflow-hidden rounded-lg border-2 border-blue-500 shadow-lg">
                <AgoraVideoPlayer videoTrack={tracks.cameraTrack} className="h-full w-full object-cover" />
              </div>
            )}

            {/* Side by Side */}
            {sourceStates.screen && sourceStates.camera && layout === "side-by-side" && (
              <div className="flex h-full">
                <div className="flex-1">
                  <AgoraVideoPlayer videoTrack={tracks.screenTrack} className="h-full w-full" />
                </div>
                <div className="w-48 border-l border-gray-700">
                  <AgoraVideoPlayer videoTrack={tracks.cameraTrack} className="h-full w-full" />
                </div>
              </div>
            )}

            {/* Camera Bottom */}
            {sourceStates.screen && sourceStates.camera && layout === "camera-bottom" && (
              <div className="absolute bottom-0 left-0 right-0 h-40 border-t border-gray-700 bg-black">
                <AgoraVideoPlayer videoTrack={tracks.cameraTrack} className="h-full w-full" />
              </div>
            )}

            {/* Loading */}
            {!sourceStates.screen && !sourceStates.camera && (
              <div className="flex h-full w-full items-center justify-center">
                <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-blue-500" />
              </div>
            )}

            {/* Live Badge */}
            <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-red-600/90 px-3 py-1">
              <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
              <span className="text-sm font-medium">LIVE</span>
              <span className="text-sm">{viewers.toLocaleString()}</span>
            </div>

            {/* Chat Mode Badge */}
            {chatMode?.mode && chatMode.mode !== "normal" && (
              <div className="absolute left-4 top-14 rounded-full bg-yellow-600/90 px-3 py-1 text-xs font-medium">
                {chatMode.mode === "slow" && `⏱️ ${chatMode.interval}s`}
                {chatMode.mode === "followers_only" && "🔒 Followers"}
                {chatMode.mode === "subscribers_only" && "⭐ Subs"}
                {chatMode.mode === "emote_only" && "😊 Emotes"}
              </div>
            )}

            {/* Remote Guests */}
            {remoteUsers.length > 0 && (
              <div className="absolute right-4 top-4 flex gap-2">
                {remoteUsers.map(user => (
                  <div key={user.uid} className="h-20 w-28 overflow-hidden rounded-lg border-2 border-purple-500">
                    <AgoraVideoPlayer videoTrack={user.videoTrack} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            )}

            {/* Flying Gifts */}
            {giftsFlying.map(gift => (
              <div key={gift.id} className="pointer-events-none absolute" style={{ bottom: "20%", left: `${gift.left}%`, animation: `float ${GIFT_ANIMATION_DURATION}ms ease-out forwards` }}>
                <span className="text-4xl">{gift.icon}</span>
              </div>
            ))}
          </div>

          {/* Source Controls */}
          <div className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-gray-900 p-3">
            <button type="button" onClick={toggleMicrophone}
              className={`rounded-lg p-3 transition-colors ${sourceStates.microphone ? "bg-green-600" : "bg-red-600"}`}
              title={sourceStates.microphone ? "Mute" : "Unmute"}>
              {sourceStates.microphone ? "🎤" : "🔇"}
            </button>

            {STREAM_TYPES.find(t => t.id === streamType)?.sources.camera && (
              <button type="button" onClick={sourceStates.camera ? stopCamera : startCamera}
                className={`rounded-lg p-3 transition-colors ${sourceStates.camera ? "bg-blue-600" : "bg-gray-700"}`}
                title={sourceStates.camera ? "Stop Camera" : "Start Camera"}>
                🎥
              </button>
            )}

            {STREAM_TYPES.find(t => t.id === streamType)?.sources.screen && (
              <button type="button" onClick={sourceStates.screen ? stopScreenShare : startScreenShare}
                className={`rounded-lg p-3 transition-colors ${sourceStates.screen ? "bg-purple-600" : "bg-gray-700"}`}
                title={sourceStates.screen ? "Stop Sharing" : "Share Screen"}>
                🖥️
              </button>
            )}

            {["gaming", "education"].includes(streamType) && (
              <div className="ml-4 flex gap-1 rounded-lg bg-gray-800 p-1">
                {LAYOUT_OPTIONS.map(l => (
                  <button key={l.id} type="button" onClick={() => setLayout(l.id)}
                    className={`rounded px-2 py-1 text-xs ${layout === l.id ? "bg-blue-600" : "hover:bg-gray-700"}`}>
                    {l.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Join Requests Panel */}
          {showJoinRequests && joinRequests.length > 0 && (
            <div className="mt-4 rounded-xl bg-gray-900 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold">Join Requests</h3>
                <button type="button" onClick={() => setShowJoinRequests(false)} className="text-gray-400 hover:text-white">✕</button>
              </div>
              <div className="space-y-2">
                {joinRequests.map(req => (
                  <div key={req.userId} className="flex items-center justify-between rounded-lg bg-gray-800 p-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 overflow-hidden rounded-full bg-gray-700">
                        {req.profileUrl ? <img src={req.profileUrl} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full w-full items-center justify-center text-sm">{req.username?.[0]}</span>}
                      </div>
                      <span className="font-medium">{req.username || "User"}</span>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => acceptJoin(req)} className="rounded-lg bg-green-600 px-3 py-1 text-sm hover:bg-green-700">Accept</button>
                      <button type="button" onClick={() => rejectJoin(req)} className="rounded-lg bg-red-600 px-3 py-1 text-sm hover:bg-red-700">Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Chat */}
          <div className="overflow-hidden rounded-xl bg-gray-900">
            <div className="border-b border-gray-800 p-4">
              <h3 className="font-bold">💬 Live Chat</h3>
            </div>
            <div ref={chatContainerRef} className="h-72 space-y-2 overflow-y-auto p-4">
              {sortedMessages.length === 0 ? (
                <p className="text-center text-gray-500">No messages yet</p>
              ) : (
                sortedMessages.map((msg, i) => (
                  <div key={msg.id || i} className={`flex items-start gap-2 ${msg.type === "super_chat" ? "rounded-lg bg-yellow-900/30 p-2" : msg.type === "gift" ? "rounded-lg bg-purple-900/30 p-2" : msg.type === "raid" ? "rounded-lg bg-blue-900/30 p-2 text-blue-300" : ""}`}>
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-700 text-xs font-bold">
                      {msg.avatar ? <img src={msg.avatar} alt="" className="h-full w-full rounded-full object-cover" /> : msg.username?.[0]?.toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-semibold ${msg.role === "admin" || msg.role === "moderator" ? "text-red-400" : "text-blue-400"}`}>{msg.username}</span>
                        {msg.type === "super_chat" && <span className="rounded-full bg-yellow-600 px-2 text-[10px] font-bold">${msg.amount}</span>}
                        {msg.type === "gift" && <span className="rounded-full bg-purple-600 px-2 text-[10px] font-bold">{msg.gift?.icon} {msg.amount}</span>}
                      </div>
                      <p className="break-words text-sm text-gray-300">{msg.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            {chatError && <div className="border-t border-red-800 bg-red-900/30 px-4 py-2 text-sm text-red-300">{chatError}</div>}
            <div className="border-t border-gray-800 p-3">
              <div className="flex gap-2">
                <input type="text" value={chat} onChange={e => setChat(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage())}
                  placeholder={chatMode?.mode === "emote_only" ? "Emotes only..." : chatMode?.mode === "slow" ? `Slow mode...` : "Send a message..."}
                  maxLength={MAX_MESSAGE_LENGTH} className="flex-1 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <button type="button" onClick={() => setShowGiftPanel(p => !p)} className="rounded-lg bg-purple-600 px-3 py-2 text-sm hover:bg-purple-700">🎁</button>
                <button type="button" onClick={sendMessage} disabled={!chat.trim()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50">Send</button>
              </div>
            </div>
          </div>

          {/* Gift Panel */}
          {showGiftPanel && (
            <div className="rounded-xl bg-gray-900 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold">Send Gift</h3>
                <button type="button" onClick={() => setShowGiftPanel(false)} className="text-gray-400 hover:text-white">✕</button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {GIFTS.map(gift => (
                  <button key={gift.id} type="button" onClick={() => sendGift(gift)} className="flex flex-col items-center gap-1 rounded-lg bg-gray-800 p-3 hover:bg-gray-700">
                    <span className="text-2xl">{gift.icon}</span>
                    <span className="text-xs">{gift.name}</span>
                    <span className="text-xs text-yellow-400">{gift.price}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Top Gifters */}
          {topGifters.length > 0 && (
            <div className="rounded-xl bg-gray-900 p-4">
              <h3 className="mb-3 font-bold">🏆 Top Gifters</h3>
              <div className="space-y-2">
                {topGifters.map((g, i) => (
                  <div key={g.username || i} className="flex items-center gap-3">
                    <span className="w-6 text-center text-sm">{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}</span>
                    <div className="h-8 w-8 overflow-hidden rounded-full bg-gray-700">
                      {g.profile_url ? <img src={g.profile_url} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full w-full items-center justify-center text-xs">{g.username?.[0]}</span>}
                    </div>
                    <span className="flex-1 text-sm">{g.username}</span>
                    <span className="text-sm text-yellow-400">${Number(g.total_gifted || 0).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Donations */}
          {recentDonations.length > 0 && (
            <div className="rounded-xl bg-gray-900 p-4">
              <h3 className="mb-3 font-bold">💎 Donations</h3>
              <div className="space-y-2">
                {recentDonations.map((d, i) => (
                  <div key={d.id || i} className="rounded-lg bg-gray-800 p-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{d.username}</span>
                      <span className="text-sm font-bold text-yellow-400">${Number(d.amount || 0).toLocaleString()}</span>
                    </div>
                    {d.message && <p className="mt-1 text-xs text-gray-400">{d.message}</p>}
                  </div>
                ))}
              </div>
              {totalEarnings > 0 && (
                <div className="mt-3 border-t border-gray-700 pt-3 text-center">
                  <span className="text-sm text-gray-400">Total: </span>
                  <span className="text-lg font-bold text-green-400">${totalEarnings.toLocaleString()}</span>
                </div>
              )}
            </div>
          )}

          {/* Chat Controls */}
          <div className="rounded-xl bg-gray-900 p-4">
            <h3 className="mb-3 font-bold">⚙️ Chat Controls</h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { mode: "normal", label: "Normal" },
                { mode: "slow", label: "⏱️ Slow" },
                { mode: "followers_only", label: "🔒 Followers" },
                { mode: "subscribers_only", label: "⭐ Subs" },
                { mode: "emote_only", label: "😊 Emotes" },
              ].map(c => (
                <button key={c.mode} type="button" onClick={() => updateChatMode(c.mode)}
                  className={`rounded-lg px-3 py-2 text-xs font-medium ${!chatMode?.mode || chatMode.mode === c.mode ? "bg-blue-600" : "bg-gray-800 hover:bg-gray-700"}`}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Settings Modal */}
      {showSettings && stream && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setShowSettings(false)}>
          <div className="w-full max-w-md rounded-xl bg-gray-900 p-6" onClick={e => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">Stream Settings</h2>
              <button type="button" onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="space-y-4">
              <div className="rounded-lg bg-gray-800 p-4">
                <h3 className="mb-1 text-sm text-gray-400">Stream ID</h3>
                <p className="font-mono text-sm break-all">{stream.stream_id}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-gray-800 p-4">
                  <h3 className="mb-1 text-sm text-gray-400">Viewers</h3>
                  <p className="text-2xl font-bold">{viewers.toLocaleString()}</p>
                </div>
                <div className="rounded-lg bg-gray-800 p-4">
                  <h3 className="mb-1 text-sm text-gray-400">Earnings</h3>
                  <p className="text-2xl font-bold text-green-400">${totalEarnings.toLocaleString()}</p>
                </div>
              </div>
              <div className="rounded-lg bg-gray-800 p-4">
                <h3 className="mb-1 text-sm text-gray-400">Stream Type</h3>
                <p className="font-bold">{STREAM_TYPES.find(t => t.id === streamType)?.icon} {STREAM_TYPES.find(t => t.id === streamType)?.name}</p>
              </div>
              <div className="rounded-lg bg-gray-800 p-4">
                <h3 className="mb-1 text-sm text-gray-400">Guests</h3>
                <p className="text-sm">{remoteUsers.length} connected</p>
              </div>
              <button type="button" onClick={() => { setShowSettings(false); endStream(); }} className="w-full rounded-lg bg-red-600 py-3 font-medium hover:bg-red-700">End Stream</button>
            </div>
          </div>
        </div>
      )}

      {/* Float Animation CSS */}
      <style>{`
        @keyframes float {
          0% { transform: translateY(0) scale(0.5); opacity: 1; }
          50% { transform: translateY(-100px) scale(1.2); opacity: 0.8; }
          100% { transform: translateY(-200px) scale(0.3); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
