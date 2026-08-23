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
import {
  Mic,
  MicOff,
  Camera,
  CameraOff,
  Monitor,
  MonitorOff,
  Maximize,
  Minimize,
  Settings,
  X,
  Send,
  Gift,
  Users,
  Layout,
  Volume2,
  VolumeX,
  LogOut,
  AlertCircle,
  MessageCircle,
  Gamepad2,
  Music,
  Palette,
  GraduationCap,
} from "lucide-react";

// =============================================================================
// CONSTANTS
// =============================================================================

const MAX_MESSAGE_LENGTH = 500;
const GIFT_ANIMATION_DURATION = 4000;

const STREAM_TYPES = [
  { id: "camera", name: "Camera LIVE", icon: Camera, description: "TikTok style", orientation: "portrait" },
  { id: "gaming", name: "Gaming", icon: Gamepad2, description: "Twitch style", orientation: "landscape" },
  { id: "screen", name: "Screen Share", icon: Monitor, description: "Presentation", orientation: "landscape" },
  { id: "music", name: "Music", icon: Music, description: "Audio focus", orientation: "landscape" },
  { id: "art", name: "Art / Draw", icon: Palette, description: "Creative", orientation: "landscape" },
  { id: "education", name: "Education", icon: GraduationCap, description: "Teaching", orientation: "landscape" },
  { id: "talk", name: "Just Talking", icon: MessageCircle, description: "Podcast style", orientation: "landscape" },
];

const LAYOUTS = [
  { id: "fullscreen", name: "Fullscreen" },
  { id: "corner-cam", name: "Corner Cam" },
  { id: "side-cam", name: "Side Cam" },
];

const GIFTS = [
  { id: 1, name: "Rose", price: 10, icon: "🌹", sound: "/sounds/rose.mp3" },
  { id: 2, name: "Heart", price: 25, icon: "❤️", sound: "/sounds/heart.mp3" },
  { id: 3, name: "Star", price: 50, icon: "⭐", sound: "/sounds/star.mp3" },
  { id: 4, name: "Rocket", price: 100, icon: "🚀", sound: "/sounds/rocket.mp3" },
  { id: 5, name: "Diamond", price: 500, icon: "💎", sound: "/sounds/diamond.mp3" },
  { id: 6, name: "Universe", price: 1000, icon: "🪐", sound: "/sounds/universe.mp3" },
];

const CATEGORIES = ["gaming", "music", "art", "education", "entertainment", "sports", "tech", "general", "podcast", "irl"];
const PRIVACY_OPTIONS = ["public", "private", "unlisted"];

const streamFormSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(100),
  category: z.enum(CATEGORIES),
  tags: z.string().transform((v) => v.split(",").map((t) => t.trim()).filter(Boolean)),
  privacy: z.enum(PRIVACY_OPTIONS),
  delay: z.coerce.number().min(0).max(300),
  autoRecord: z.boolean(),
  thumbnailFile: z.instanceof(File).nullable().optional(),
  agreed: z.literal(true, { errorMap: () => ({ message: "You must agree to the terms" }) }),
});

// =============================================================================
// AGORA STUDIO HOOK
// =============================================================================

const useAgoraStudio = () => {
  const clientRef = useRef(null);
  const tracksRef = useRef({ cameraTrack: null, microphoneTrack: null, screenTrack: null, screenAudioTrack: null });
  const [tracks, setTracks] = useState({ cameraTrack: null, microphoneTrack: null, screenTrack: null, screenAudioTrack: null });
  const [state, setState] = useState({ joined: false, cameraEnabled: false, microphoneEnabled: false, screenSharing: false });
  const [remoteUsers, setRemoteUsers] = useState([]);

  useEffect(() => {
    const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
    clientRef.current = client;
    client.on("user-published", async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);
        setRemoteUsers((prev) => {
          const exists = prev.find((u) => u.uid === user.uid);
          return exists ? prev.map((u) => (u.uid === user.uid ? user : u)) : [...prev, user];
        });
      } catch (err) { console.error("Subscribe error:", err); }
    });
    client.on("user-unpublished", (user) => setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid)));
    client.on("user-left", (user) => setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid)));
    return () => {
      client.off("user-published");
      client.off("user-unpublished");
      client.off("user-left");
      if (client.connectionState !== "DISCONNECTED") client.leave().catch(() => {});
      clientRef.current = null;
    };
  }, []);

  const joinChannel = useCallback(async (channel, token, appId, uid) => {
    const client = clientRef.current;
    if (!client || !channel || !appId) throw new Error("Invalid params");
    const safeChannel = String(channel).substring(0, 64);
    const numericUid = typeof uid === "number" ? uid : parseInt(uid) || 0;
    if (client.connectionState !== "DISCONNECTED") await client.leave();
    await client.join(appId, safeChannel, token || null, numericUid);
    setState((s) => ({ ...s, joined: true }));
  }, []);

  const leaveChannel = useCallback(async () => {
    const client = clientRef.current;
    const t = tracksRef.current;
    try {
      if (t.cameraTrack) { t.cameraTrack.stop(); t.cameraTrack.close(); }
      if (t.microphoneTrack) { t.microphoneTrack.stop(); t.microphoneTrack.close(); }
      if (t.screenTrack) { t.screenTrack.stop(); t.screenTrack.close(); }
      if (t.screenAudioTrack) { t.screenAudioTrack.stop(); t.screenAudioTrack.close(); }
    } catch (err) { console.warn("Track cleanup:", err); }
    tracksRef.current = { cameraTrack: null, microphoneTrack: null, screenTrack: null, screenAudioTrack: null };
    setTracks({ cameraTrack: null, microphoneTrack: null, screenTrack: null, screenAudioTrack: null });
    setState({ joined: false, cameraEnabled: false, microphoneEnabled: false, screenSharing: false });
    if (client && client.connectionState !== "DISCONNECTED") await client.leave();
    setRemoteUsers([]);
  }, []);

  const startCamera = useCallback(async () => {
    const client = clientRef.current;
    if (!client) return;
    const [micTrack, camTrack] = await AgoraRTC.createMicrophoneAndCameraTracks({}, { encoderConfig: "720p_1" });
    tracksRef.current = { cameraTrack: camTrack, microphoneTrack: micTrack };
    setTracks({ cameraTrack: camTrack, microphoneTrack: micTrack });
    setState((s) => ({ ...s, cameraEnabled: true, microphoneEnabled: true }));
    await client.publish([micTrack, camTrack]);
  }, []);

  const stopCamera = useCallback(async () => {
    const client = clientRef.current;
    const t = tracksRef.current;
    try {
      if (t.cameraTrack && client) await client.unpublish(t.cameraTrack);
      t.cameraTrack?.stop(); t.cameraTrack?.close();
    } catch (err) { console.warn("Stop camera:", err); }
    tracksRef.current.cameraTrack = null;
    setTracks((t) => ({ ...t, cameraTrack: null }));
    setState((s) => ({ ...s, cameraEnabled: false }));
  }, []);

  const startScreenShare = useCallback(async () => {
    const client = clientRef.current;
    if (!client) return;
    const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { width: 1920, height: 1080, frameRate: 30 }, audio: true });
    const screenTrack = AgoraRTC.createCustomVideoTrack({ mediaStreamTrack: screenStream.getVideoTracks()[0] });
    let audioTrack = null;
    const audioTracks = screenStream.getAudioTracks();
    if (audioTracks.length > 0) audioTrack = AgoraRTC.createCustomAudioTrack({ mediaStreamTrack: audioTracks[0] });
    tracksRef.current = { ...tracksRef.current, screenTrack, screenAudioTrack: audioTrack };
    setTracks((t) => ({ ...t, screenTrack, screenAudioTrack: audioTrack }));
    setState((s) => ({ ...s, screenSharing: true }));
    const toPublish = [screenTrack];
    if (audioTrack) toPublish.push(audioTrack);
    await client.publish(toPublish);
    screenStream.getVideoTracks()[0].onended = () => stopScreenShare();
  }, []);

  const stopScreenShare = useCallback(async () => {
    const client = clientRef.current;
    const t = tracksRef.current;
    try {
      if (t.screenTrack && client) await client.unpublish(t.screenTrack);
      if (t.screenAudioTrack && client) await client.unpublish(t.screenAudioTrack);
      t.screenTrack?.stop(); t.screenTrack?.close();
      t.screenAudioTrack?.stop(); t.screenAudioTrack?.close();
    } catch (err) { console.warn("Stop screen:", err); }
    tracksRef.current = { ...tracksRef.current, screenTrack: null, screenAudioTrack: null };
    setTracks((t) => ({ ...t, screenTrack: null, screenAudioTrack: null }));
    setState((s) => ({ ...s, screenSharing: false }));
  }, []);

  const toggleMicrophone = useCallback(() => {
    const track = tracksRef.current.microphoneTrack;
    if (!track) return;
    const enabled = !track.enabled;
    track.setEnabled(enabled);
    setState((s) => ({ ...s, microphoneEnabled: enabled }));
    return enabled;
  }, []);

  const toggleCamera = useCallback(() => {
    const track = tracksRef.current.cameraTrack;
    if (!track) return;
    const enabled = !track.enabled;
    track.setEnabled(enabled);
    setState((s) => ({ ...s, cameraEnabled: enabled }));
    return enabled;
  }, []);

  return { tracks, state, remoteUsers, joinChannel, leaveChannel, startCamera, stopCamera, startScreenShare, stopScreenShare, toggleMicrophone, toggleCamera };
};

// =============================================================================
// STREAM DATA HOOK
// =============================================================================

const useStreamData = (streamId) => {
  const [data, setData] = useState({ viewers: 0, messages: [], topGifters: [], recentDonations: [], joinRequests: [], chatMode: null, chatError: null, giftsFlying: [] });

  useEffect(() => {
    if (!streamId) {
      setData({ viewers: 0, messages: [], topGifters: [], recentDonations: [], joinRequests: [], chatMode: null, chatError: null, giftsFlying: [] });
      return undefined;
    }
    const handlers = {
      "viewer-count": (c) => setData((d) => ({ ...d, viewers: Number(c) || 0 })),
      "chat-message": (msg) => setData((d) => ({ ...d, messages: [...d.messages.slice(-99), msg] })),
      "top-gifters": (g) => setData((d) => ({ ...d, topGifters: Array.isArray(g) ? g : [] })),
      "recent-donations": (d) => setData((d) => ({ ...d, recentDonations: Array.isArray(d) ? d : [] })),
      "join-request": (r) => setData((d) => (r?.userId && d.joinRequests.some((j) => j.userId === r.userId) ? d : { ...d, joinRequests: [...d.joinRequests, r] })),
      "chat-mode-updated": (m) => setData((d) => ({ ...d, chatMode: m })),
      "chat-error": (e) => { setData((d) => ({ ...d, chatError: e.message })); setTimeout(() => setData((d) => ({ ...d, chatError: null })), 3000); },
      "super-chat": (msg) => setData((d) => ({ ...d, messages: [...d.messages.slice(-99), { ...msg, type: "super_chat", text: msg.message }] })),
      "gift-sent": (msg) => {
        const gift = GIFTS.find((g) => g.id === msg.gift?.id);
        if (gift) {
          new Audio(gift.sound).play().catch(() => {});
          const id = `${Date.now()}-${Math.random()}`;
          setData((d) => ({
            ...d,
            giftsFlying: [...d.giftsFlying, { ...gift, id, left: Math.random() * 80 + 10 }],
            messages: [...d.messages.slice(-99), { id: `gift-${msg.timestamp}`, userId: msg.userId, username: msg.username, type: "gift", gift: msg.gift, amount: msg.amount, text: `sent ${msg.gift?.icon || "🎁"}`, timestamp: msg.timestamp }],
          }));
          setTimeout(() => setData((d) => ({ ...d, giftsFlying: d.giftsFlying.filter((g) => g.id !== id) })), GIFT_ANIMATION_DURATION);
        }
      },
      "raid-received": (r) => setData((d) => ({ ...d, messages: [...d.messages.slice(-99), { id: `raid-${Date.now()}`, username: r.raiderUsername, type: "raid", text: ` raided with ${r.viewerCount} viewers!`, timestamp: Date.now() }] })),
    };
    Object.entries(handlers).forEach(([e, h]) => socket.on(e, h));
    return () => Object.entries(handlers).forEach(([e, h]) => socket.off(e, h));
  }, [streamId]);

  const clearJoinRequests = useCallback(() => setData((d) => ({ ...d, joinRequests: [] })), []);
  const setJoinRequests = useCallback((fn) => setData((d) => ({ ...d, joinRequests: fn(d.joinRequests) })), []);
  return { ...data, clearJoinRequests, setJoinRequests };
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export default function StartStream() {
  const token = useMemo(() => localStorage.getItem("mintza_token"), []);
  const [formData, setFormData] = useState({ title: "", category: "general", tags: "", privacy: "public", delay: 0, autoRecord: true, thumbnailFile: null, agreed: false });
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stream, setStream] = useState(null);
  const [streamError, setStreamError] = useState(null);
  const [streamType, setStreamType] = useState("camera");
  const [layout, setLayout] = useState("fullscreen");
  const [showSettings, setShowSettings] = useState(false);
  const [showGiftPanel, setShowGiftPanel] = useState(false);
  const [showJoinRequests, setShowJoinRequests] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [chat, setChat] = useState("");
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [balance, setBalance] = useState(0);

  const videoContainerRef = useRef(null);
  const chatContainerRef = useRef(null);

  const studio = useAgoraStudio();
  const streamData = useStreamData(stream?.stream_id || null);

  useEffect(() => {
    if (!token) return;
    fetch(`${BACKEND}/api/wallet/balance`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setBalance(d.balance || 0))
      .catch(() => {});
  }, [token, stream]);

  useEffect(() => {
    if (chatContainerRef.current) chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
  }, [streamData.messages]);

  useEffect(() => () => { studio.leaveChannel().catch(() => {}); }, []);

  useEffect(() => {
    const h = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);

  const handleInputChange = useCallback((e) => {
    const { name, value, type } = e.target;
    const next = type === "checkbox" ? e.target.checked : type === "file" ? e.target.files?.[0] || null : type === "number" ? Number(value) : value;
    setFormData((p) => ({ ...p, [name]: next }));
    if (formErrors[name]) setFormErrors((p) => ({ ...p, [name]: "" }));
  }, [formErrors]);

  const validateForm = useCallback(() => {
    const r = streamFormSchema.safeParse(formData);
    if (r.success) { setFormErrors({}); return true; }
    const errors = {};
    r.error.issues.forEach((i) => { if (i.path[0]) errors[i.path[0]] = i.message; });
    setFormErrors(errors);
    return false;
  }, [formData]);

  const startStream = useCallback(async () => {
    if (!token) return setStreamError("Please sign in.");
    if (!validateForm()) return;
    setIsSubmitting(true);
    setStreamError(null);

    try {
      let thumbnail = "";
      if (formData.thumbnailFile) {
        const uf = new FormData();
        uf.append("file", formData.thumbnailFile);
        const ur = await fetch(`${BACKEND}/api/upload/thumbnail`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: uf });
        if (!ur.ok) throw new Error("Failed to upload thumbnail");
        thumbnail = (await ur.json()).url || "";
      }

      const sr = await fetch(`${BACKEND}/api/livestreams/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: formData.title.trim(), category: formData.category, tags: formData.tags.split(",").map((t) => t.trim()).filter(Boolean), privacy: formData.privacy, delay: Number(formData.delay), autoRecord: formData.autoRecord, thumbnail, streamType }),
      });
      if (!sr.ok) { const e = await sr.json().catch(() => ({})); throw new Error(e.error || "Failed to create stream"); }
      const sd = await sr.json();
      if (!sd?.stream_id) throw new Error("No stream ID");
      setStream(sd);

      const tr = await fetch(`${BACKEND}/api/agora/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ channelName: String(sd.stream_id) }),
      });
      if (!tr.ok) { const e = await tr.json().catch(() => ({})); throw new Error(e.error || "Failed to get token"); }
      const ad = await tr.json();
      if (!ad.appId) throw new Error("No App ID");

      await studio.joinChannel(String(sd.stream_id).substring(0, 64), ad.token, ad.appId, typeof ad.uid === "number" ? ad.uid : parseInt(ad.uid) || 0);

      if (["camera", "talk", "art", "music"].includes(streamType)) {
        await studio.startCamera();
      } else if (["gaming", "screen", "education"].includes(streamType)) {
        await studio.startScreenShare();
      }

      socket.emit("join-stream", sd.stream_id);
      socket.emit("get-top-gifters", { streamId: sd.stream_id });
      socket.emit("get-recent-donations", { streamId: sd.stream_id });
    } catch (err) {
      console.error("Start error:", err);
      setStream(null);
      setStreamError(err instanceof Error ? err.message : "Failed to start");
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, token, validateForm, studio, streamType]);

  const endStream = useCallback(async () => {
    const sid = stream?.stream_id;
    try { if (sid && token) await fetch(`${BACKEND}/api/livestreams/end/${sid}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }); } catch (e) { console.error(e); }
    finally {
      await studio.leaveChannel();
      if (sid) socket.emit("leave-stream", sid);
      setStream(null);
      streamData.clearJoinRequests();
      setStreamError(null);
      setShowGiftPanel(false);
      setShowJoinRequests(false);
    }
  }, [stream, token, studio, streamData]);

  const sendMessage = useCallback(() => {
    if (!chat.trim() || !stream) return;
    if (chat.length > MAX_MESSAGE_LENGTH) { setFormErrors((p) => ({ ...p, chat: `Max ${MAX_MESSAGE_LENGTH} chars` })); return; }
    socket.emit("stream-chat-message", { streamId: stream.stream_id, text: chat.trim() });
    setChat("");
    setFormErrors((p) => ({ ...p, chat: "" }));
  }, [chat, stream]);

  const sendGift = useCallback((gift) => { if (!stream) return; socket.emit("send-gift", { streamId: stream.stream_id, giftId: gift.id, amount: gift.price }); setShowGiftPanel(false); }, [stream]);

  const acceptJoin = useCallback((req) => { if (!stream || !req?.userId) return; socket.emit("accept-join", { streamId: stream.stream_id, userId: req.userId }); streamData.setJoinRequests((p) => p.filter((r) => r.userId !== req.userId)); }, [stream, streamData]);
  const rejectJoin = useCallback((req) => { if (!stream || !req?.userId) return; socket.emit("reject-join", { streamId: stream.stream_id, userId: req.userId }); streamData.setJoinRequests((p) => p.filter((r) => r.userId !== req.userId)); }, [stream, streamData]);

  const updateChatMode = useCallback((mode) => { if (!stream) return; socket.emit("update-chat-mode", { streamId: stream.stream_id, mode }); }, [stream]);

  const toggleFullscreen = useCallback(async () => { if (!videoContainerRef.current) return; if (!document.fullscreenElement) await videoContainerRef.current.requestFullscreen(); else await document.exitFullscreen(); }, []);

  const sortedMessages = useMemo(() => [...streamData.messages].sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0)), [streamData.messages]);
  const totalEarnings = useMemo(() => streamData.recentDonations.reduce((s, d) => s + Number(d.amount || 0), 0), [streamData.recentDonations]);
  const isPortrait = STREAM_TYPES.find((t) => t.id === streamType)?.orientation === "portrait";

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black px-4">
        <div className="w-full max-w-md rounded-2xl bg-gray-900 p-8 text-center text-white">
          <Camera className="mx-auto mb-4 h-16 w-16 text-gray-600" />
          <h1 className="mb-2 text-2xl font-bold">Sign in to go live</h1>
          <p className="text-gray-400">You need to be authenticated to start streaming.</p>
        </div>
      </div>
    );
  }

  if (!stream) {
    return (
      <div className="min-h-screen bg-black text-white">
        <header className="border-b border-gray-800 bg-gray-900/50 p-4">
          <div className="mx-auto max-w-4xl">
            <h1 className="bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 bg-clip-text text-3xl font-bold text-transparent">Go LIVE</h1>
            <p className="text-sm text-gray-400">Start streaming to your audience</p>
          </div>
        </header>

        <main className="mx-auto max-w-4xl p-6">
          {streamError && (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/50 bg-red-900/20 p-4 text-red-300">
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              {streamError}
            </div>
          )}

          {/* Stream Type Selection */}
          <section className="mb-8">
            <h2 className="mb-4 text-lg font-semibold">What are you streaming?</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {STREAM_TYPES.map((type) => {
                const Icon = type.icon;
                const isSelected = selected === type.id;
                return (
                  <button key={type.id} type="button" onClick={() => setStreamType(type.id)} className={`group relative flex flex-col items-center gap-3 rounded-2xl border-2 p-4 transition-all ${isSelected ? "border-blue-500 bg-blue-500/10 shadow-lg shadow-blue-500/20" : "border-gray-700 bg-gray-800/50 hover:border-gray-500 hover:bg-gray-800"}`}>
                    <div className={`flex h-14 w-14 items-center justify-center rounded-xl transition-colors ${isSelected ? "bg-blue-500 text-white" : "bg-gray-700 text-gray-400 group-hover:bg-gray-600"}`}>
                      <Icon className="h-7 w-7" />
                    </div>
                    <div className="text-center">
                      <p className={`text-sm font-semibold ${isSelected ? "text-blue-400" : "text-white"}`}>{type.name}</p>
                      <p className="text-xs text-gray-500">{type.description}</p>
                    </div>
                    {isSelected && <div className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-white">✓</div>}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Stream Details Form */}
          <section className="rounded-2xl border border-gray-800 bg-gray-900 p-6">
            <h2 className="mb-4 text-lg font-semibold">Stream Details</h2>
            <form onSubmit={(e) => { e.preventDefault(); startStream(); }} className="space-y-4">
              <div>
                <label htmlFor="title" className="mb-2 block text-sm font-medium text-gray-300">Stream Title *</label>
                <input type="text" id="title" name="title" value={formData.title} onChange={handleInputChange} className={`w-full rounded-xl border p-3 bg-gray-800 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 ${formErrors.title ? "border-red-500" : "border-gray-700"}`} placeholder="Enter an engaging title..." maxLength={100} required />
                {formErrors.title && <p className="mt-1 text-sm text-red-400">{formErrors.title}</p>}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="category" className="mb-2 block text-sm font-medium text-gray-300">Category</label>
                  <select id="category" name="category" value={formData.category} onChange={handleInputChange} className="w-full rounded-xl border border-gray-700 bg-gray-800 p-3 text-white">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="privacy" className="mb-2 block text-sm font-medium text-gray-300">Privacy</label>
                  <select id="privacy" name="privacy" value={formData.privacy} onChange={handleInputChange} className="w-full rounded-xl border border-gray-700 bg-gray-800 p-3 text-white">
                    {PRIVACY_OPTIONS.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="tags" className="mb-2 block text-sm font-medium text-gray-300">Tags</label>
                <input type="text" id="tags" name="tags" value={formData.tags} onChange={handleInputChange} className="w-full rounded-xl border border-gray-700 bg-gray-800 p-3 text-white placeholder-gray-500" placeholder="gaming, music, live..." />
              </div>

              <div>
                <label htmlFor="thumbnail" className="mb-2 block text-sm font-medium text-gray-300">Thumbnail</label>
                <input type="file" id="thumbnail" name="thumbnailFile" onChange={handleInputChange} accept="image/*" className="w-full rounded-xl border border-gray-700 bg-gray-800 p-3 text-gray-400 file:mr-4 file:rounded-full file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-blue-700" />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="delay" className="mb-2 block text-sm font-medium text-gray-300">Stream Delay (seconds)</label>
                  <input type="number" id="delay" name="delay" value={formData.delay} onChange={handleInputChange} min="0" max="300" className="w-full rounded-xl border border-gray-700 bg-gray-800 p-3 text-white" />
                </div>
                <div className="flex items-center pt-8">
                  <input type="checkbox" id="autoRecord" name="autoRecord" checked={formData.autoRecord} onChange={handleInputChange} className="h-4 w-4 rounded border-gray-600 bg-gray-800 text-blue-600" />
                  <label htmlFor="autoRecord" className="ml-2 text-sm text-gray-300">Auto-record stream</label>
                </div>
              </div>

              <div className="flex items-start pt-2">
                <input type="checkbox" id="agreed" name="agreed" checked={formData.agreed} onChange={handleInputChange} className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-800 text-blue-600" required />
                <label htmlFor="agreed" className="ml-2 text-sm text-gray-400">I agree to the <a href="#" className="text-blue-400 hover:underline">Terms of Service</a> and <a href="#" className="text-blue-400 hover:underline">Community Guidelines</a></label>
              </div>
              {formErrors.agreed && <p className="text-sm text-red-400">{formErrors.agreed}</p>}

              <button type="submit" disabled={isSubmitting || !formData.agreed} className="w-full rounded-xl bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 py-4 text-lg font-bold text-white transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:from-gray-600 disabled:to-gray-700">
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-3">
                    <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                    Starting Stream...
                  </span>
                ) : "Go LIVE"}
              </button>
            </form>
          </section>
        </main>
      </div>
    );
  }

  // LIVE STUDIO
  const isScreenPrimary = studio.state.screenSharing;

  return (
    <div className={`min-h-screen bg-black text-white ${isPortrait ? "flex flex-col" : ""}`}>
      <header className="flex items-center justify-between border-b border-gray-800 bg-gray-900 p-3">
        <div className="flex items-center gap-3">
          <h1 className="max-w-[200px] truncate text-lg font-bold">{stream.title}</h1>
          <div className="flex items-center gap-2 rounded-full bg-red-600 px-3 py-1">
            <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
            <span className="text-sm font-medium">LIVE</span>
            <span className="text-sm">{streamData.viewers.toLocaleString()}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {streamData.joinRequests.length > 0 && (
            <button type="button" onClick={() => setShowJoinRequests(true)} className="relative rounded-lg bg-yellow-600 px-3 py-1.5 text-sm font-medium hover:bg-yellow-700">
              <Users className="mr-1 inline h-4 w-4" />{streamData.joinRequests.length}
            </button>
          )}
          <button type="button" onClick={toggleFullscreen} className="rounded-lg p-2 hover:bg-gray-800">{isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}</button>
          <button type="button" onClick={() => setShowSettings(!showSettings)} className="rounded-lg p-2 hover:bg-gray-800"><Settings className="h-5 w-5" /></button>
          <button type="button" onClick={endStream} className="rounded-lg bg-red-600 px-4 py-1.5 font-medium hover:bg-red-700"><LogOut className="mr-1 inline h-4 w-4" />End</button>
        </div>
      </header>

      <main className={`flex-1 ${isPortrait ? "flex flex-col" : "grid grid-cols-1 lg:grid-cols-[1fr_380px]"}`}>
        <div className={isPortrait ? "flex-1" : ""}>
          <div ref={videoContainerRef} className={`relative overflow-hidden bg-gray-900 ${isPortrait ? "h-[60vh]" : "aspect-video"}`}>
            {isScreenPrimary ? (
              studio.tracks.screenTrack ? <AgoraVideoPlayer videoTrack={studio.tracks.screenTrack} className="h-full w-full" /> : <div className="flex h-full w-full items-center justify-center text-gray-500"><Monitor className="mr-3 h-12 w-12 animate-pulse" />Starting screen share...</div>
            ) : studio.tracks.cameraTrack ? (
              <AgoraVideoPlayer videoTrack={studio.tracks.cameraTrack} className="h-full w-full" />
            ) : (
              <div className="flex h-full w-full items-center justify-center"><div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-blue-500" /></div>
            )}

            {isScreenPrimary && studio.tracks.cameraTrack && (
              <div className={`absolute overflow-hidden rounded-xl border-2 border-gray-700 bg-black shadow-xl ${layout === "corner-cam" ? "right-4 bottom-4 h-40 w-56" : layout === "side-cam" ? "right-4 top-4 bottom-4 w-48" : "right-4 bottom-4 h-40 w-56"}`}>
                <AgoraVideoPlayer videoTrack={studio.tracks.cameraTrack} className="h-full w-full object-cover" />
              </div>
            )}

            <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-red-600/90 px-3 py-1.5 backdrop-blur-sm">
              <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
              <span className="text-sm font-bold">LIVE</span>
              <span className="text-sm">{streamData.viewers.toLocaleString()}</span>
            </div>

            {streamData.chatMode?.mode && streamData.chatMode.mode !== "normal" && (
              <div className="absolute left-4 top-14 rounded-full bg-yellow-600/90 px-3 py-1 text-xs font-medium backdrop-blur-sm">
                {streamData.chatMode.mode === "slow" && `⏱️ Slow (${streamData.chatMode.interval}s)`}
                {streamData.chatMode.mode === "followers_only" && "🔒 Followers Only"}
                {streamData.chatMode.mode === "subscribers_only" && "⭐ Subs Only"}
                {streamData.chatMode.mode === "emote_only" && "😊 Emotes Only"}
              </div>
            )}

            <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-lg bg-black/60 px-3 py-2 backdrop-blur-sm">
              <button type="button" onClick={() => setIsMuted(!isMuted)} className="text-white hover:text-gray-300">{isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}</button>
              <input type="range" min="0" max="100" value={isMuted ? 0 : volume} onChange={(e) => { setVolume(Number(e.target.value)); setIsMuted(Number(e.target.value) === 0); }} className="h-1 w-20 cursor-pointer appearance-none rounded-lg bg-gray-600" />
            </div>

            {streamData.giftsFlying.map((gift) => (
              <div key={gift.id} className="pointer-events-none absolute" style={{ bottom: "20%", left: `${gift.left}%`, animation: `float ${GIFT_ANIMATION_DURATION}ms ease-out forwards` }}>
                <span className="text-5xl drop-shadow-lg">{gift.icon}</span>
              </div>
            ))}

            {studio.remoteUsers.length > 0 && (
              <div className="absolute right-4 top-4 flex gap-2">
                {studio.remoteUsers.map((user) => (
                  <div key={user.uid} className="h-24 w-32 overflow-hidden rounded-lg border-2 border-purple-500 bg-black">
                    <AgoraVideoPlayer videoTrack={user.videoTrack} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Source Controls */}
          <div className="flex items-center justify-between p-3">
            <div className="flex items-center gap-2 rounded-xl bg-black/60 p-2 backdrop-blur-sm">
              <button type="button" onClick={studio.toggleMicrophone} className={`rounded-lg p-2.5 transition-colors ${studio.state.microphoneEnabled ? "bg-green-600" : "bg-red-600"}`}>{studio.state.microphoneEnabled ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}</button>
              <button type="button" onClick={() => studio.state.cameraEnabled ? studio.stopCamera() : studio.startCamera()} className={`rounded-lg p-2.5 transition-colors ${studio.state.cameraEnabled ? "bg-blue-600" : "bg-gray-700"}`}>{studio.state.cameraEnabled ? <Camera className="h-5 w-5" /> : <CameraOff className="h-5 w-5" />}</button>
              <button type="button" onClick={() => studio.state.screenSharing ? studio.stopScreenShare() : studio.startScreenShare()} className={`rounded-lg p-2.5 transition-colors ${studio.state.screenSharing ? "bg-purple-600" : "bg-gray-700"}`}>{studio.state.screenSharing ? <Monitor className="h-5 w-5" /> : <MonitorOff className="h-5 w-5" />}</button>
            </div>
            <div className="flex gap-2">
              {LAYOUTS.map((l) => (
                <button key={l.id} type="button" onClick={() => setLayout(l.id)} className={`rounded-lg px-3 py-2 text-xs font-medium ${layout === l.id ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-400"}`}>{l.name}</button>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className={`flex flex-col border-l border-gray-800 bg-gray-900 ${isPortrait ? "h-[40vh] border-l-0 border-t" : "h-[calc(100vh-120px)]"}`}>
          <div className="border-b border-gray-800 p-3">
            <h3 className="flex items-center gap-2 font-semibold"><MessageCircle className="h-4 w-4 text-blue-400" />Live Chat</h3>
          </div>

          <div ref={chatContainerRef} className="flex-1 space-y-2 overflow-y-auto p-3">
            {sortedMessages.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">No messages yet</p>
            ) : (
              sortedMessages.map((msg, i) => (
                <div key={msg.id || `${msg.timestamp}-${i}`} className={`rounded-lg p-2 ${msg.type === "super_chat" ? "bg-gradient-to-r from-yellow-900/30 to-orange-900/30 border border-yellow-800/30" : msg.type === "gift" ? "bg-purple-900/30 border border-purple-800/30" : msg.type === "raid" ? "bg-blue-900/30 border border-blue-800/30 text-blue-300" : "bg-gray-800/50"}`}>
                  <div className="flex items-start gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-700 text-[10px] font-bold">{msg.avatar ? <img src={msg.avatar} alt="" className="h-full w-full rounded-full object-cover" /> : msg.username?.[0]?.toUpperCase() || "?"}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-semibold ${msg.role === "admin" || msg.role === "moderator" ? "text-red-400" : "text-blue-400"}`}>{msg.username}</span>
                        {msg.type === "super_chat" && <span className="rounded-full bg-yellow-600 px-2 text-[10px] font-bold">{msg.amount}</span>}
                        {msg.type === "gift" && <span className="rounded-full bg-purple-600 px-2 text-[10px] font-bold">{msg.gift?.icon} {msg.amount}</span>}
                      </div>
                      <p className="break-words text-sm text-gray-300">{msg.text}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {streamData.chatError && <div className="border-t border-red-800 bg-red-900/30 px-3 py-2 text-sm text-red-300">{streamData.chatError}</div>}

          <div className="border-t border-gray-800 p-3">
            <div className="flex gap-2">
              <input type="text" value={chat} onChange={(e) => setChat(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendMessage()} placeholder="Say something..." maxLength={MAX_MESSAGE_LENGTH} className="flex-1 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
              <button type="button" onClick={() => setShowGiftPanel(true)} className="rounded-lg bg-gradient-to-r from-pink-500 to-purple-500 p-2 hover:opacity-90"><Gift className="h-5 w-5" /></button>
              <button type="button" onClick={sendMessage} disabled={!chat.trim()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50"><Send className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
      </main>

      {/* Gift Modal */}
      {showGiftPanel && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80" onClick={() => setShowGiftPanel(false)}>
          <div className="w-full sm:w-[450px] rounded-t-2xl sm:rounded-2xl border border-gray-700 bg-gray-900 p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-xl font-bold"><Gift className="text-pink-500" />Send Gift</h3>
              <button type="button" onClick={() => setShowGiftPanel(false)} className="text-gray-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="mb-4 flex items-center gap-2 rounded-full bg-gray-800 px-4 py-2">
              <span className="text-sm text-gray-400">Balance:</span>
              <span className="text-lg font-bold text-yellow-400">{balance.toLocaleString()}</span>
              <span className="text-sm text-gray-500">coins</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {GIFTS.map((gift) => (
                <button key={gift.id} type="button" onClick={() => sendGift(gift)} disabled={balance < gift.price} className={`group flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all ${balance >= gift.price ? "border-gray-700 bg-gray-800 hover:border-pink-500" : "border-gray-800 bg-gray-900 opacity-50 cursor-not-allowed"}`}>
                  <span className="text-4xl group-hover:scale-110 transition-transform">{gift.icon}</span>
                  <span className="text-sm font-semibold">{gift.name}</span>
                  <span className="text-xs font-bold text-yellow-400">{gift.price}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Join Requests Modal */}
      {showJoinRequests && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" onClick={() => setShowJoinRequests(false)}>
          <div className="w-full max-w-md rounded-2xl border border-gray-700 bg-gray-900 p-6 mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-xl font-bold"><Users className="text-yellow-500" />Join Requests</h3>
              <button type="button" onClick={() => setShowJoinRequests(false)} className="text-gray-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            {streamData.joinRequests.length === 0 ? (
              <p className="py-8 text-center text-gray-500">No pending requests</p>
            ) : (
              <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                {streamData.joinRequests.map((req) => (
                  <div key={req.userId} className="flex items-center justify-between rounded-xl bg-gray-800 p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-700 overflow-hidden">
                        {req.profileUrl ? <img src={req.profileUrl} alt="" className="h-full w-full object-cover" /> : <span className="text-sm font-bold">{req.username?.[0]?.toUpperCase() || "?"}</span>}
                      </div>
                      <span className="font-medium">{req.username || "User"}</span>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => acceptJoin(req)} className="rounded-lg bg-green-600 px-4 py-1.5 text-sm font-medium hover:bg-green-700">Accept</button>
                      <button type="button" onClick={() => rejectJoin(req)} className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-medium hover:bg-red-700">Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" onClick={() => setShowSettings(false)}>
          <div className="w-full max-w-md rounded-2xl border border-gray-700 bg-gray-900 p-6 mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-bold">Settings</h3>
              <button type="button" onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="rounded-xl bg-gray-800 p-4">
                <p className="text-xs text-gray-400">Stream ID</p>
                <p className="font-mono text-sm break-all">{stream.stream_id}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-gray-800 p-4">
                  <p className="text-xs text-gray-400">Viewers</p>
                  <p className="text-2xl font-bold">{streamData.viewers.toLocaleString()}</p>
                </div>
                <div className="rounded-xl bg-gray-800 p-4">
                  <p className="text-xs text-gray-400">Earnings</p>
                  <p className="text-2xl font-bold text-green-400">${totalEarnings.toLocaleString()}</p>
                </div>
              </div>
              <div className="rounded-xl bg-gray-800 p-4">
                <p className="mb-2 text-xs text-gray-400">Chat Mode</p>
                <div className="flex flex-wrap gap-2">
                  {["normal", "slow", "followers_only", "subscribers_only", "emote_only"].map((mode) => (
                    <button key={mode} type="button" onClick={() => updateChatMode(mode)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${streamData.chatMode?.mode === mode ? "bg-blue-600 text-white" : "bg-gray-700 text-gray-400"}`}>{mode === "normal" ? "Normal" : mode === "slow" ? "⏱️ Slow" : mode === "followers_only" ? "🔒 Followers" : mode === "subscribers_only" ? "⭐ Subs" : "😊 Emotes"}</button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={() => { setShowSettings(false); endStream(); }} className="w-full rounded-xl bg-red-600 py-3 font-medium hover:bg-red-700">End Stream</button>
            </div>
          </div>
        </div>
      )}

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
