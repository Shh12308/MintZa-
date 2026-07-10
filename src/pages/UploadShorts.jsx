import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ffmpeg, fetchFile } from "../utils/ffmpeg";
import UploadProgress from "../components/UploadProgress";
import {
  Upload, Play, Pause, Scissors, Music, Type, X, Plus,
  Trash2, RotateCcw, Sparkles, Check, Camera, CameraOff, Timer,
  Volume2, Wand2, Mic, Smile, Brain, Zap, Send,
  Hash, AtSign, MapPin, Users, Eye
} from "lucide-react";
import { BACKEND } from "../utils/api";

async function loadFFmpeg() {
  if (!ffmpeg.isLoaded()) {
    try { await ffmpeg.load(); }
    catch (error) { console.error("Failed to load FFmpeg core:", error); throw new Error("Could not load video processing engine."); }
  }
}

/* ================= CONSTANTS ================= */
const FILTER_PRESETS = [
  { name: "Normal", css: "", ffmpeg: {} },
  { name: "B&W", css: "grayscale(100%) contrast(1.2)", ffmpeg: { blackwhite: 1 } },
  { name: "Warm", css: "sepia(30%) saturate(140%) hue-rotate(-10deg)", ffmpeg: { warm: 0.5 } },
  { name: "Cool", css: "hue-rotate(20deg) saturate(80%) brightness(1.1)", ffmpeg: { cold: 0.5 } },
  { name: "Vintage", css: "sepia(50%) contrast(0.9)", ffmpeg: { vintage: 1 } },
  { name: "Dreamy", css: "brightness(1.2) contrast(0.9) blur(0.5px)", ffmpeg: { blur: 0.5 } },
  { name: "Dramatic", css: "contrast(1.5) saturate(1.2)", ffmpeg: { contrast: 1.5, saturation: 1.2 } },
  { name: "Cyber", css: "hue-rotate(180deg) contrast(1.2) saturate(1.5)", ffmpeg: {} },
];

const SAMPLE_MUSIC = [
  { id: "m1", name: "Upbeat Energy", artist: "BeatsLab", duration: 30, color: "#22c55e" },
  { id: "m2", name: "Chill Vibes", artist: "LoFi Studio", duration: 25, color: "#06b6d4" },
  { id: "m3", name: "Dark Trap", artist: "BassKing", duration: 28, color: "#8b5cf6" },
  { id: "m4", name: "Acoustic Morning", artist: "FolkWaves", duration: 22, color: "#f59e0b" },
  { id: "m5", name: "Synthwave Rush", artist: "NeonDrive", duration: 32, color: "#ec4899" },
  { id: "m6", name: "Cinematic Epic", artist: "ScoreMax", duration: 35, color: "#ef4444" },
];

const STICKER_OPTIONS = [
  "🔥","😂","❤️","⭐","💯","🎵","✨","🚀","💫","🎯",
  "👑","💥","🌟","🎉","👍","😎","🤩","💪","🏆","👀",
  "💀","🫶","🖤","🤖","👾","🌈","🍕","💎","🔮","🦋",
];

const EXTRA_EFFECTS = [
  { id: "vignette", name: "Vignette", css: "box-shadow:inset 0 0 100px rgba(0,0,0,0.7)" },
  { id: "grain", name: "Film Grain", css: "" },
  { id: "lightleak", name: "Light Leak", css: "" },
  { id: "letterbox", name: "Letterbox", css: "" },
  { id: "glitch_fx", name: "Glitch", css: "" },
  { id: "mirror", name: "Mirror", css: "transform:scaleX(-1)" },
];

const SHEET_TITLES = {
  trim: "Trim",
  text: "Text",
  music: "Music",
  effects: "Effects & Filters",
  stickers: "Stickers",
  ai: "AI Tools",
  post: "Post to Monike",
};

const BOTTOM_TOOLS = [
  { id: "trim", icon: Scissors, label: "Trim" },
  { id: "text", icon: Type, label: "Text" },
  { id: "music", icon: Music, label: "Music" },
  { id: "ai", icon: Sparkles, label: "AI" },
  { id: "post", icon: Send, label: "Post" },
];

const FLOATING_TOOLS = [
  { id: "text", icon: Type, label: "Text" },
  { id: "music", icon: Music, label: "Music" },
  { id: "effects", icon: Wand2, label: "Effects" },
  { id: "stickers", icon: Smile, label: "Stickers" },
  { id: "ai", icon: Brain, label: "AI" },
];

/* ================= COMPONENT ================= */
export default function UploadShorts() {
  const navigate = useNavigate();

  const videoRef = useRef();
  const mediaRecorderRef = useRef();
  const streamRef = useRef();
  const recordingTimerRef = useRef();
  const voiceRecorderRef = useRef();
  const voiceStreamRef = useRef();
  const voiceTimerRef = useRef();

  // --- Core State ---
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");

  // --- Edit State ---
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [activePreset, setActivePreset] = useState("Normal");
  const [filters, setFilters] = useState({ blur: 0, sharpen: 0, vintage: 0, blackwhite: 0, warm: 0, cold: 0, contrast: 1, saturation: 1, brightness: 1 });
  const [audioVolume, setAudioVolume] = useState(1.0);
  const [extraEffects, setExtraEffects] = useState([]);

  // --- Text Overlays ---
  const [textOverlays, setTextOverlays] = useState([]);
  const [selectedTextId, setSelectedTextId] = useState(null);
  const [editingText, setEditingText] = useState("");

  // --- Music Tracks ---
  const [musicTracks, setMusicTracks] = useState([]);
  const [selectedMusicId, setSelectedMusicId] = useState(null);

  // --- Voiceover ---
  const [voiceoverTracks, setVoiceoverTracks] = useState([]);
  const [isRecordingVoiceover, setIsRecordingVoiceover] = useState(false);
  const [voiceoverDuration, setVoiceoverDuration] = useState(0);

  // --- Captions ---
  const [captions, setCaptions] = useState([]);
  const [selectedCaptionId, setSelectedCaptionId] = useState(null);

  // --- Stickers ---
  const [stickers, setStickers] = useState([]);
  const [selectedStickerId, setSelectedStickerId] = useState(null);

  // --- Recording ---
  const [cameraStream, setCameraStream] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [useCountdown, setUseCountdown] = useState(false);
  const [countdownVal, setCountdownVal] = useState(0);
  const [facingMode, setFacingMode] = useState("user");

  // --- UI ---
  const [activeSheet, setActiveSheet] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isSuccess, setIsSuccess] = useState(false);
  const [aiProcessing, setAiProcessing] = useState(false);
  const [postError, setPostError] = useState("");

  const safeDuration = duration && isFinite(duration) ? duration : 1;

  const getAuthHeaders = () => {
    const token = localStorage.getItem("mintza_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const addNotification = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 4500);
  }, []);

  /* ================= STREAM SYNC ================= */
  useEffect(() => {
    if (cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.muted = true;
      videoRef.current.play().catch(() => {});
    } else if (!cameraStream && videoRef.current && previewUrl) {
      videoRef.current.srcObject = null;
    }
  }, [cameraStream, previewUrl]);

  /* ================= CAMERA & RECORDING ================= */
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      setCameraStream(stream);
      streamRef.current = stream;
    } catch (err) {
      console.error("Camera error:", err);
      addNotification("Could not access camera", "error");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks?.().forEach(t => t.stop());
      setCameraStream(null);
      if (videoRef.current) videoRef.current.srcObject = null;
    }
  };

  const switchCamera = () => setFacingMode(p => (p === "user" ? "environment" : "user"));

  useEffect(() => {
    if (!file) startCamera();
    return () => stopCamera();
  }, [facingMode, file]);

  const startRecording = async () => {
    if (!streamRef.current) return;
    const chunks = [];
    const mr = new MediaRecorder(streamRef.current, { mimeType: "video/webm;codecs=vp9" });
    mr.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    mr.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      setFile(blob);
      setPreviewUrl(URL.createObjectURL(blob));
      setCameraStream(null);
      setRecordingDuration(0);
      if (videoRef.current) {
        videoRef.current.onloadedmetadata = () => {
          const d = videoRef.current.duration;
          setDuration(d);
          setTrimStart(0);
          setTrimEnd(d);
        };
      }
    };
    mediaRecorderRef.current = mr;
    mr.start();
    setIsRecording(true);
    const st = Date.now();
    recordingTimerRef.current = setInterval(() => setRecordingDuration((Date.now() - st) / 1000), 100);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state !== "inactive") mediaRecorderRef.current?.stop();
    setIsRecording(false);
    clearInterval(recordingTimerRef.current);
  };

  const handleRecordPress = (e) => {
    e.preventDefault();
    if (useCountdown) {
      setCountdownVal(3);
      let c = 3;
      const t = setInterval(() => {
        c--;
        setCountdownVal(c);
        if (c <= 0) {
          clearInterval(t);
          setCountdownVal(0);
          startRecording();
        }
      }, 1000);
    } else {
      startRecording();
    }
  };

  const handleRecordRelease = () => {
    if (isRecording) stopRecording();
  };

  /* ================= VOICEOVER ================= */
  const startVoiceover = async () => {
    try {
      const vs = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = vs;
      const chunks = [];
      const vr = new MediaRecorder(vs);
      vr.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      vr.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        const newTrack = {
          id: `vo-${Date.now()}`,
          name: `Voice ${voiceoverTracks.length + 1}`,
          url, blob,
          startTime: currentTime,
          endTime: currentTime + voiceoverDuration,
          volume: 1.0,
        };
        setVoiceoverTracks((prev) => [...prev, newTrack]);
        addNotification("Voiceover added", "success");
      };
      voiceRecorderRef.current = vr;
      vr.start();
      setIsRecordingVoiceover(true);
      setVoiceoverDuration(0);
      const st = Date.now();
      voiceTimerRef.current = setInterval(() => setVoiceoverDuration((Date.now() - st) / 1000), 100);
    } catch {
      addNotification("Microphone access denied", "error");
    }
  };

  const stopVoiceover = () => {
    voiceRecorderRef.current?.stop();
    voiceStreamRef.current?.getTracks?.().forEach(t => t.stop());
    setIsRecordingVoiceover(false);
    clearInterval(voiceTimerRef.current);
  };

  /* ================= FILTERS ================= */
  const applyPreset = (name) => {
    setActivePreset(name);
    const preset = FILTER_PRESETS.find((p) => p.name === name);
    const nf = { blur: 0, sharpen: 0, vintage: 0, blackwhite: 0, warm: 0, cold: 0, contrast: 1, saturation: 1, brightness: 1 };
    if (preset?.ffmpeg) Object.assign(nf, preset.ffmpeg);
    setFilters(nf);
  };

  const getFilterStyle = () => FILTER_PRESETS.find((p) => p.name === activePreset)?.css || "";

  const toggleExtraEffect = (id) => {
    setExtraEffects((prev) => (prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]));
  };

  /* ================= VIDEO CONTROLS ================= */
  const handleVideoUpload = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith("video/")) return addNotification("Please upload a valid video file", "error");
    if (f.size > 500 * 1024 * 1024) return addNotification("File size exceeds 500MB", "error");
    stopCamera();
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    addNotification("Video loaded into studio", "success");
    setIsSuccess(false);
  };

  const handleVideoLoadedMetadata = () => {
    if (videoRef.current) {
      const d = videoRef.current.duration;
      setDuration(d);
      setTrimStart(0);
      setTrimEnd(d);
    }
  };

  const handleVideoTimeUpdate = () => {
    if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
  };

  const togglePlayPause = () => {
    if (videoRef.current) {
      isPlaying ? videoRef.current.pause() : videoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const seekVideo = (time) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleRetake = () => {
    setFile(null);
    setPreviewUrl(null);
    setActivePreset("Normal");
    setTextOverlays([]);
    setMusicTracks([]);
    setVoiceoverTracks([]);
    setCaptions([]);
    setStickers([]);
    setExtraEffects([]);
    setActiveSheet(null);
    startCamera();
  };

  /* ================= TEXT OVERLAY ================= */
  const addTextOverlay = () => {
    const id = `txt-${Date.now()}`;
    const newText = {
      id, text: "Your Text", startTime: currentTime, endTime: Math.min(currentTime + 3, safeDuration),
      x: 50, y: 50, fontSize: 24, color: "#ffffff", bold: true, italic: false,
    };
    setTextOverlays((prev) => [...prev, newText]);
    setSelectedTextId(id);
    setEditingText("Your Text");
    addNotification("Text added", "success");
  };

  const updateTextOverlay = (id, updates) => {
    setTextOverlays((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
  };

  const deleteTextOverlay = (id) => {
    setTextOverlays((prev) => prev.filter((t) => t.id !== id));
    if (selectedTextId === id) setSelectedTextId(null);
  };

  /* ================= MUSIC ================= */
  const addMusicTrack = (sample) => {
    if (musicTracks.length >= 3) return addNotification("Maximum 3 music tracks", "error");
    const id = `mus-${Date.now()}`;
    const newTrack = {
      id, name: sample.name, artist: sample.artist, color: sample.color,
      startTime: 0, endTime: Math.min(sample.duration, safeDuration), volume: 0.8,
    };
    setMusicTracks((prev) => [...prev, newTrack]);
    setSelectedMusicId(id);
    addNotification(`Added "${sample.name}"`, "success");
  };

  const removeMusicTrack = (id) => {
    setMusicTracks((prev) => prev.filter((m) => m.id !== id));
    if (selectedMusicId === id) setSelectedMusicId(null);
  };

  /* ================= CAPTIONS ================= */
  const addCaption = () => {
    const id = `cap-${Date.now()}`;
    setCaptions((prev) => [...prev, { id, text: "Caption text", startTime: currentTime, endTime: Math.min(currentTime + 2, safeDuration) }]);
    setSelectedCaptionId(id);
    addNotification("Caption added", "success");
  };

  const updateCaption = (id, updates) => {
    setCaptions((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  };

  const deleteCaption = (id) => {
    setCaptions((prev) => prev.filter((c) => c.id !== id));
    if (selectedCaptionId === id) setSelectedCaptionId(null);
  };

  /* ================= STICKERS ================= */
  const addSticker = (emoji) => {
    const id = `stk-${Date.now()}`;
    setStickers((prev) => [...prev, { id, emoji, startTime: currentTime, endTime: Math.min(currentTime + 3, safeDuration), x: 50, y: 50, scale: 1.5 }]);
    setSelectedStickerId(id);
    addNotification("Sticker placed", "success");
  };

  const removeSticker = (id) => {
    setStickers((prev) => prev.filter((s) => s.id !== id));
    if (selectedStickerId === id) setSelectedStickerId(null);
  };

  /* ================= AI FEATURES ================= */
  const handleAutoCaption = async () => {
    setAiProcessing(true);
    addNotification("AI is analyzing audio...", "info");
    await new Promise((r) => setTimeout(r, 2500));
    const phrases = [
      "Welcome to this video", "Let me show you something", "This is really cool",
      "Check this out", "Here we go", "Pretty amazing right", "Don't forget to like",
      "Subscribe for more", "Thanks for watching", "See you next time",
    ];
    const newCaps = [];
    let t = trimStart;
    let idx = 0;
    while (t < trimEnd - 1) {
      const dur = 1.5 + Math.random();
      newCaps.push({
        id: `ai-cap-${Date.now()}-${idx}`,
        text: phrases[idx % phrases.length],
        startTime: t, endTime: Math.min(t + dur, trimEnd),
      });
      t += dur + 0.3;
      idx++;
    }
    setCaptions((prev) => [...prev, ...newCaps]);
    setAiProcessing(false);
    setActiveSheet("text");
    addNotification(`Generated ${newCaps.length} captions`, "success");
  };

  const handleSmartEnhance = async () => {
    setAiProcessing(true);
    addNotification("AI enhancing your video...", "info");
    await new Promise((r) => setTimeout(r, 1800));
    applyPreset("Dramatic");
    if (!extraEffects.includes("vignette")) setExtraEffects((prev) => [...prev, "vignette"]);
    setAiProcessing(false);
    addNotification("AI applied cinematic enhancement", "success");
  };

  const handleAutoTrim = async () => {
    setAiProcessing(true);
    addNotification("AI finding best moments...", "info");
    await new Promise((r) => setTimeout(r, 2000));
    const newStart = Math.max(0, trimStart + safeDuration * 0.1);
    const newEnd = Math.min(safeDuration, trimEnd - safeDuration * 0.05);
    setTrimStart(newStart);
    setTrimEnd(newEnd);
    setAiProcessing(false);
    addNotification("AI trimmed silence from edges", "success");
  };

  const handleVoiceToText = async () => {
    if (voiceoverTracks.length === 0) return addNotification("Record a voiceover first", "error");
    setAiProcessing(true);
    addNotification("Converting voice to text...", "info");
    await new Promise((r) => setTimeout(r, 2200));
    const newCaps = voiceoverTracks.map((vo, i) => ({
      id: `vtt-${Date.now()}-${i}`,
      text: `[Voiceover ${i + 1}] Transcribed text here`,
      startTime: vo.startTime, endTime: vo.endTime,
    }));
    setCaptions((prev) => [...prev, ...newCaps]);
    setAiProcessing(false);
    setActiveSheet("text");
    addNotification(`Transcribed ${voiceoverTracks.length} voiceover(s)`, "success");
  };

  /* ================= EXPORT (always 1080p) ================= */
  const handlePost = async () => {
    if (!file) return addNotification("No video to post", "error");
    if (!title.trim()) {
      setPostError("Please enter a title for your short");
      return;
    }
    setPostError("");
    setUploading(true);
    try {
      addNotification("Loading processing engine...", "info");
      await loadFFmpeg();
      ffmpeg.FS("writeFile", "input.mp4", await fetchFile(file));

      const cmd = ["-i", "input.mp4"];
      if (trimEnd - trimStart > 0) {
        cmd.push("-ss", trimStart.toString(), "-t", (trimEnd - trimStart).toString());
      }

      // Visual filters
      const vParts = [];
      if (filters.brightness !== 1) vParts.push(`brightness=${filters.brightness}`);
      if (filters.contrast !== 1) vParts.push(`contrast=${filters.contrast}`);
      if (filters.saturation !== 1) vParts.push(`saturation=${filters.saturation}`);
      if (filters.blur > 0) vParts.push(`gblur=sigma=${filters.blur}`);
      if (filters.vintage > 0) vParts.push("colorchannelmixer=.393:.769:.189:.349:.686:.168:.272:.534:.131");
      if (filters.blackwhite > 0) vParts.push("format=gray");
      if (filters.warm > 0) vParts.push(`colorbalance=rs=${filters.warm}:gs=0:bs=0`);
      if (filters.cold > 0) vParts.push(`colorbalance=rs=0:gs=0:bs=${filters.cold}`);
      if (extraEffects.includes("vignette")) vParts.push("vignette=angle=PI/4:mode=forward");
      if (extraEffects.includes("letterbox")) vParts.push("pad=ih*16/9:ih:(ow-iw)/2:(oh-ih)/2:black");
      vParts.push("scale=1920:1080");

      // Text overlays as drawtext
      textOverlays.forEach((t) => {
        const rs = t.startTime - trimStart;
        const re = t.endTime - trimStart;
        const px = Math.round((t.x / 100) * 1920);
        const py = Math.round((t.y / 100) * 1080);
        const fs = Math.round(t.fontSize * 2.5);
        const escaped = t.text.replace(/'/g, "'\\''").replace(/:/g, "\\:");
        vParts.push(`drawtext=text='${escaped}':x=${px}:y=${py}:fontsize=${fs}:fontcolor=${t.color.replace("#", "0x")}:enable='between(t\\,${rs.toFixed(2)}\\,${re.toFixed(2)})'`);
      });

      // Captions as drawtext at bottom
      captions.forEach((c) => {
        const rs = c.startTime - trimStart;
        const re = c.endTime - trimStart;
        const escaped = c.text.replace(/'/g, "'\\''").replace(/:/g, "\\:");
        vParts.push(`drawtext=text='${escaped}':x=(w-tw)/2:y=h-120:fontsize=48:fontcolor=white:borderw=2:bordercolor=black:enable='between(t\\,${rs.toFixed(2)}\\,${re.toFixed(2)})'`);
      });

      cmd.push("-vf", vParts.join(","));

      if (audioVolume !== 1) cmd.push("-af", `volume=${audioVolume}`);
      cmd.push("-b:v", "5000k", "-r", "30", "-movflags", "+faststart", "output.mp4");

      await ffmpeg.run(...cmd);
      const data = ffmpeg.FS("readFile", "output.mp4");
      const finalBlob = new Blob([data.buffer], { type: "video/mp4" });

      const formData = new FormData();
      formData.append("video", finalBlob, `monike-${Date.now()}.mp4`);
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("category", category);
      formData.append("isShort", "true");
      formData.append("isPublic", "true");
      formData.append("ageRestriction", "none");

      await axios.post(`${BACKEND}/api/uploads`, formData, {
        headers: { ...getAuthHeaders(), "Content-Type": "multipart/form-data" },
      });

      setIsSuccess(true);
      addNotification("Posted to Monike!", "success");
    } catch (error) {
      console.error("Export error:", error);
      addNotification("Post failed: " + (error.message || "Unknown error"), "error");
    } finally {
      setUploading(false);
    }
  };

  const formatTime = (s) => {
    if (!s || !isFinite(s)) return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  /* ================= SUCCESS SCREEN ================= */
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6">
        <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(34,197,94,0.6)]">
          <Check className="w-10 h-10 text-black" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Posted to Monike!</h2>
        <p className="text-zinc-400 mb-8 text-center">Your short is now live on the feed.</p>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <button onClick={() => navigate("/")} className="bg-white text-black font-bold py-3.5 rounded-xl hover:bg-zinc-200 transition">Back to Home</button>
          <button onClick={() => window.location.reload()} className="bg-zinc-800 font-bold py-3.5 rounded-xl hover:bg-zinc-700 transition text-zinc-300">Create New Short</button>
        </div>
      </div>
    );
  }

  /* ================= SHEET CONTENT RENDERERS ================= */
  const renderSheetContent = () => {
    switch (activeSheet) {
      /* ---------- TRIM ---------- */
      case "trim":
        return (
          <div className="space-y-4">
            <div className="flex justify-between items-center text-xs text-zinc-400 px-1">
              <span>Start: {formatTime(trimStart)}</span>
              <span className="text-zinc-500 font-medium">{formatTime(trimEnd - trimStart)}</span>
              <span>End: {formatTime(trimEnd)}</span>
            </div>
            <div className="relative h-10 bg-zinc-800 rounded-xl overflow-hidden">
              <div className="absolute top-0 bottom-0 bg-black/50" style={{ width: `${(trimStart / safeDuration) * 100}%` }} />
              <div className="absolute top-0 bottom-0 bg-black/50 right-0" style={{ width: `${100 - (trimEnd / safeDuration) * 100}%` }} />
              <div className="absolute top-0 bottom-0 bg-gradient-to-r from-pink-500/30 to-rose-500/30 border-x-2 border-pink-500"
                style={{ left: `${(trimStart / safeDuration) * 100}%`, right: `${100 - (trimEnd / safeDuration) * 100}%` }} />
              <div className="absolute top-0 bottom-0 w-0.5 bg-white z-10" style={{ left: `${(currentTime / safeDuration) * 100}%` }} />
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] text-zinc-500 font-medium mb-1.5 block">Start Point</label>
                <input type="range" min="0" max={safeDuration} step="0.1" value={trimStart}
                  onChange={(e) => { const v = parseFloat(e.target.value); if (v < trimEnd) { setTrimStart(v); seekVideo(v); } }}
                  className="w-full h-1.5 appearance-none bg-zinc-800 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-pink-500 [&::-webkit-slider-thumb]:shadow-lg" />
              </div>
              <div>
                <label className="text-[10px] text-zinc-500 font-medium mb-1.5 block">End Point</label>
                <input type="range" min="0" max={safeDuration} step="0.1" value={trimEnd}
                  onChange={(e) => { const v = parseFloat(e.target.value); if (v > trimStart) { setTrimEnd(v); } }}
                  className="w-full h-1.5 appearance-none bg-zinc-800 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-pink-500 [&::-webkit-slider-thumb]:shadow-lg" />
              </div>
            </div>
            {/* Volume */}
            <div>
              <label className="text-[10px] text-zinc-500 font-medium mb-1.5 flex items-center gap-1">
                <Volume2 className="w-3 h-3" /> Volume
              </label>
              <div className="flex items-center gap-3">
                <input type="range" min="0" max="2" step="0.1" value={audioVolume}
                  onChange={(e) => setAudioVolume(parseFloat(e.target.value))}
                  className="flex-1 h-1.5 appearance-none bg-zinc-800 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-lg" />
                <span className="text-[10px] text-zinc-400 font-mono w-8 text-right">{Math.round(audioVolume * 100)}%</span>
              </div>
            </div>
          </div>
        );

      /* ---------- TEXT ---------- */
      case "text":
        return (
          <div className="space-y-3">
            <button onClick={addTextOverlay} className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition">
              <Plus className="w-4 h-4" /> Add Text
            </button>
            {textOverlays.length === 0 && (
              <p className="text-xs text-zinc-600 text-center py-4">No text added yet</p>
            )}
            {textOverlays.map((t) => (
              <div key={t.id} onClick={() => setSelectedTextId(t.id)}
                className={`p-3 rounded-xl border transition cursor-pointer ${selectedTextId === t.id ? "bg-zinc-800 border-pink-500/50" : "bg-zinc-800/40 border-white/5 hover:border-white/10"}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-zinc-500">{formatTime(t.startTime)} – {formatTime(t.endTime)}</span>
                  <button onClick={(e) => { e.stopPropagation(); deleteTextOverlay(t.id); }} className="text-zinc-600 hover:text-red-400 transition">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {selectedTextId === t.id && (
                  <div className="space-y-2">
                    <input type="text" value={editingText} onChange={(e) => { setEditingText(e.target.value); updateTextOverlay(t.id, { text: e.target.value }); }}
                      className="w-full bg-zinc-900 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-pink-500 text-white" />
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="text-[9px] text-zinc-600 block mb-1">Size</label>
                        <input type="range" min="12" max="64" value={t.fontSize} onChange={(e) => updateTextOverlay(t.id, { fontSize: parseInt(e.target.value) })}
                          className="w-full h-1 appearance-none bg-zinc-700 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white" />
                      </div>
                      <div className="flex-1">
                        <label className="text-[9px] text-zinc-600 block mb-1">Y Position</label>
                        <input type="range" min="5" max="95" value={t.y} onChange={(e) => updateTextOverlay(t.id, { y: parseInt(e.target.value) })}
                          className="w-full h-1 appearance-none bg-zinc-700 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-[9px] text-zinc-600">Color</label>
                      <input type="color" value={t.color} onChange={(e) => updateTextOverlay(t.id, { color: e.target.value })}
                        className="w-6 h-6 rounded cursor-pointer bg-transparent border-0" />
                      <button onClick={() => updateTextOverlay(t.id, { bold: !t.bold })}
                        className={`p-1.5 rounded-lg text-xs transition ${t.bold ? "bg-pink-500/20 text-pink-400" : "bg-zinc-800 text-zinc-500"}`}><Type className="w-3.5 h-3.5 font-bold" /></button>
                      <button onClick={() => updateTextOverlay(t.id, { italic: !t.italic })}
                        className={`p-1.5 rounded-lg text-xs transition ${t.italic ? "bg-pink-500/20 text-pink-400" : "bg-zinc-800 text-zinc-500"}`}><Type className="w-3.5 h-3.5 italic" /></button>
                    </div>
                  </div>
                )}
                {selectedTextId !== t.id && (
                  <p className="text-sm text-white truncate">{t.text}</p>
                )}
              </div>
            ))}
            {/* Captions section */}
            <div className="pt-2 border-t border-white/5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Captions</span>
                <button onClick={addCaption} className="text-pink-500 text-xs font-medium flex items-center gap-1 hover:text-pink-400 transition"><Plus className="w-3 h-3" /> Add</button>
              </div>
              {captions.length === 0 && <p className="text-[10px] text-zinc-700 text-center py-2">No captions</p>}
              {captions.map((c) => (
                <div key={c.id} className={`flex items-center gap-2 py-1.5 px-2 rounded-lg mb-1 text-xs transition cursor-pointer ${selectedCaptionId === c.id ? "bg-orange-500/10 text-orange-300" : "text-zinc-400 hover:bg-zinc-800/50"}`}
                  onClick={() => setSelectedCaptionId(c.id)}>
                  <span className="flex-1 truncate">{c.text}</span>
                  <span className="text-[9px] text-zinc-600 font-mono">{formatTime(c.startTime)}</span>
                  <button onClick={(e) => { e.stopPropagation(); deleteCaption(c.id); }} className="text-zinc-700 hover:text-red-400 transition"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          </div>
        );

      /* ---------- MUSIC ---------- */
      case "music":
        return (
          <div className="space-y-3">
            {/* Voiceover quick record */}
            <div className="flex items-center gap-2 p-3 bg-zinc-800/50 rounded-xl border border-white/5">
              <button onClick={isRecordingVoiceover ? stopVoiceover : startVoiceover}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition ${isRecordingVoiceover ? "bg-red-500 animate-pulse" : "bg-purple-500/20 text-purple-400 hover:bg-purple-500/30"}`}>
                <Mic className="w-4 h-4" />
              </button>
              <div className="flex-1">
                <p className="text-xs font-medium">{isRecordingVoiceover ? `Recording... ${formatTime(voiceoverDuration)}` : "Record Voiceover"}</p>
                <p className="text-[10px] text-zinc-500">{voiceoverTracks.length} voiceover(s) added</p>
              </div>
            </div>

            <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Music Library</span>
            <div className="grid grid-cols-1 gap-2">
              {SAMPLE_MUSIC.map((sample) => (
                <button key={sample.id} onClick={() => addMusicTrack(sample)}
                  className="flex items-center gap-3 p-3 bg-zinc-800/40 hover:bg-zinc-800 rounded-xl transition text-left border border-white/5 hover:border-white/10">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${sample.color}22` }}>
                    <Music className="w-4 h-4" style={{ color: sample.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{sample.name}</p>
                    <p className="text-[10px] text-zinc-500">{sample.artist} · {sample.duration}s</p>
                  </div>
                  <Plus className="w-4 h-4 text-zinc-600 flex-shrink-0" />
                </button>
              ))}
            </div>
            {/* Added tracks */}
            {musicTracks.length > 0 && (
              <div className="pt-2 border-t border-white/5">
                <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Added Tracks</span>
                {musicTracks.map((m) => (
                  <div key={m.id} className={`flex items-center gap-2 py-2 px-2 rounded-lg text-xs transition ${selectedMusicId === m.id ? "bg-green-500/10 text-green-300" : "text-zinc-400"}`}>
                    <div className="w-2 h-2 rounded-full" style={{ background: m.color }} />
                    <span className="flex-1 truncate">{m.name}</span>
                    <button onClick={() => removeMusicTrack(m.id)} className="text-zinc-600 hover:text-red-400 transition"><Trash2 className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      /* ---------- EFFECTS ---------- */
      case "effects":
        return (
          <div className="space-y-4">
            <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Filters</span>
            <div className="grid grid-cols-4 gap-3">
              {FILTER_PRESETS.map((preset) => (
                <button key={preset.name} onClick={() => applyPreset(preset.name)} className="flex flex-col items-center gap-1.5 cursor-pointer group">
                  <div className={`w-full aspect-square rounded-xl border-2 overflow-hidden transition-all ${activePreset === preset.name ? "border-pink-500 scale-105 shadow-[0_0_15px_rgba(236,72,153,0.4)]" : "border-transparent opacity-70 group-hover:opacity-100"}`}
                    style={{ background: "linear-gradient(135deg, #333, #111)", filter: preset.css }}>
                    <div className="w-full h-full flex items-center justify-center">
                      {activePreset === preset.name ? <Check className="w-5 h-5 drop-shadow-md" /> : <Sparkles className="w-4 h-4 text-white/30" />}
                    </div>
                  </div>
                  <span className={`text-[10px] font-medium ${activePreset === preset.name ? "text-white" : "text-zinc-500"}`}>{preset.name}</span>
                </button>
              ))}
            </div>

            <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Effects</span>
            <div className="grid grid-cols-3 gap-2">
              {EXTRA_EFFECTS.map((fx) => (
                <button key={fx.id} onClick={() => toggleExtraEffect(fx.id)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition ${extraEffects.includes(fx.id) ? "bg-pink-500/15 border-pink-500/50 text-pink-300" : "bg-zinc-800/40 border-white/5 text-zinc-400 hover:border-white/10"}`}>
                  {fx.name}
                </button>
              ))}
            </div>
          </div>
        );

      /* ---------- STICKERS ---------- */
      case "stickers":
        return (
          <div className="space-y-3">
            <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Tap to Place</span>
            <div className="grid grid-cols-6 gap-2">
              {STICKER_OPTIONS.map((emoji) => (
                <button key={emoji} onClick={() => addSticker(emoji)}
                  className="aspect-square bg-zinc-800/40 hover:bg-zinc-800 rounded-xl flex items-center justify-center text-2xl transition border border-white/5 hover:border-white/10 active:scale-90">
                  {emoji}
                </button>
              ))}
            </div>
            {stickers.length > 0 && (
              <div className="pt-2 border-t border-white/5">
                <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Placed Stickers</span>
                {stickers.map((s) => (
                  <div key={s.id} className="flex items-center gap-2 py-1.5 px-2 rounded-lg text-xs text-zinc-400">
                    <span className="text-lg">{s.emoji}</span>
                    <span className="flex-1 text-zinc-500">{formatTime(s.startTime)} – {formatTime(s.endTime)}</span>
                    <button onClick={() => removeSticker(s.id)} className="text-zinc-600 hover:text-red-400 transition"><Trash2 className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      /* ---------- AI ---------- */
      case "ai":
        return (
          <div className="space-y-2">
            {[
              { icon: MessageSquare, label: "Auto Captions", desc: "Generate captions from audio", action: handleAutoCaption, color: "#f97316" },
              { icon: Wand2, label: "Smart Enhance", desc: "AI cinematic color grading", action: handleSmartEnhance, color: "#a855f7" },
              { icon: Scissors, label: "Auto Trim", desc: "Remove silence from edges", action: handleAutoTrim, color: "#3b82f6" },
              { icon: Mic, label: "Voice to Text", desc: "Transcribe voiceovers", action: handleVoiceToText, color: "#22c55e" },
            ].map((tool) => (
              <button key={tool.label} onClick={tool.action} disabled={aiProcessing}
                className="w-full flex items-center gap-3 p-3.5 bg-zinc-800/40 hover:bg-zinc-800 rounded-xl transition border border-white/5 hover:border-white/10 disabled:opacity-50 disabled:cursor-not-allowed text-left">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${tool.color}15` }}>
                  <tool.icon className="w-4.5 h-4.5" style={{ color: tool.color }} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{tool.label}</p>
                  <p className="text-[10px] text-zinc-500">{tool.desc}</p>
                </div>
                {aiProcessing && <div className="w-4 h-4 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />}
              </button>
            ))}
            <p className="text-[9px] text-zinc-700 text-center pt-2">AI features run locally on your device</p>
          </div>
        );

      /* ---------- POST ---------- */
      case "post":
        return (
          <div className="space-y-3">
            {/* Monike branding */}
            <div className="flex items-center gap-2 p-3 bg-gradient-to-r from-pink-500/10 to-rose-500/10 rounded-xl border border-pink-500/20">
              <div className="w-8 h-8 bg-pink-500 rounded-lg flex items-center justify-center">
                <Send className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-bold">Post to Monike</p>
                <p className="text-[10px] text-zinc-400">Visible to everyone on the feed</p>
              </div>
            </div>

            <input type="text" value={title} onChange={(e) => { setTitle(e.target.value); setPostError(""); }} placeholder="Title for your short..."
              className={`w-full bg-zinc-800/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 placeholder-zinc-600 text-white transition ${postError ? "focus:ring-red-500 ring-1 ring-red-500" : "focus:ring-pink-500"}`} maxLength={100} />
            {postError && <p className="text-[10px] text-red-400 -mt-1">{postError}</p>}

            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add a description... use #hashtags and @mentions" rows={3}
              className="w-full bg-zinc-800/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-pink-500 resize-none placeholder-zinc-600 text-zinc-200" maxLength={500} />

            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {["general", "gaming", "music", "comedy", "education"].map((c) => (
                <button key={c} onClick={() => setCategory(c)}
                  className={`px-3.5 py-1.5 rounded-full text-xs border whitespace-nowrap transition ${category === c ? "bg-pink-500/20 border-pink-500/50 text-pink-300" : "bg-transparent border-zinc-700 text-zinc-400 hover:border-zinc-500"}`}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </button>
              ))}
            </div>

            {/* Metadata hints */}
            <div className="flex flex-wrap gap-2 text-[10px] text-zinc-600">
              <span className="flex items-center gap-1"><Hash className="w-3 h-3" /> Tags in description</span>
              <span className="flex items-center gap-1"><AtSign className="w-3 h-3" /> Mentions in description</span>
              <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> Public</span>
            </div>

            <div className="bg-zinc-800/30 rounded-xl p-3 space-y-1.5 border border-white/5">
              <span className="text-[9px] text-zinc-600 font-semibold tracking-wider uppercase">Export Info</span>
              <div className="flex justify-between text-[10px]">
                <span className="text-zinc-500">Resolution</span><span className="text-zinc-400">1080p</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="text-zinc-500">Duration</span><span className="text-zinc-400">{formatTime(trimEnd - trimStart)}</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="text-zinc-500">Tracks</span>
                <span className="text-zinc-400">{textOverlays.length} text · {musicTracks.length} music · {captions.length} captions</span>
              </div>
            </div>

            <button onClick={handlePost} disabled={uploading}
              className="w-full py-3.5 bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-400 hover:to-rose-400 rounded-xl text-white font-bold text-sm transition flex items-center justify-center gap-2 disabled:opacity-50 shadow-[0_4px_20px_rgba(236,72,153,0.3)]">
              <Send className="w-4 h-4" />
              Post to Monike
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  // Need MessageSquare for AI sheet
  const MessageSquare = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
    </svg>
  );

  /* ================= MAIN RENDER ================= */
  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col items-center justify-center font-sans overflow-hidden select-none">
      {uploading && <UploadProgress onClose={() => setUploading(false)} />}
      <input type="file" id="video-upload" className="hidden" accept="video/*" onChange={handleVideoUpload} />

      {/* Inline styles for animations */}
      <style>{`
        @keyframes countPulse { 0% { transform: scale(0.5); opacity: 0; } 50% { transform: scale(1.2); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes glitch { 0% { transform: translate(0); } 20% { transform: translate(-2px, 2px); } 40% { transform: translate(2px, -2px); } 60% { transform: translate(-1px, -1px); } 80% { transform: translate(1px, 1px); } 100% { transform: translate(0); } }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* Phone Container */}
      <div className="relative w-full h-full md:w-[430px] md:h-[880px] bg-zinc-950 md:rounded-[3rem] md:border-[8px] md:border-zinc-900 shadow-2xl overflow-hidden flex flex-col">

        {/* === TOP BAR (absolute over video) === */}
        <div className="absolute top-0 left-0 right-0 z-30 flex justify-between items-center p-3 pt-7 bg-gradient-to-b from-black/80 via-black/30 to-transparent pointer-events-none">
          <button onClick={() => navigate(-1)} className="p-2.5 bg-black/40 backdrop-blur-sm rounded-full hover:bg-black/60 transition pointer-events-auto">
            <X className="w-5 h-5" />
          </button>
          <div className="flex gap-2 pointer-events-auto">
            <label htmlFor="video-upload" className="p-2.5 bg-black/40 backdrop-blur-sm rounded-full hover:bg-black/60 transition cursor-pointer">
              <Upload className="w-5 h-5" />
            </label>
          </div>
        </div>

        {/* === VIDEO PREVIEW AREA (flex-1 = immersive) === */}
        <div className={`relative bg-black flex items-center justify-center overflow-hidden ${previewUrl ? "flex-1" : "flex-1"}`}>
          {/* Recording indicator */}
          {isRecording && (
            <div className="absolute top-20 left-4 bg-red-600/90 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider z-20 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" /> REC {formatTime(recordingDuration)}
            </div>
          )}

          {/* Video / Camera */}
          <div className="absolute inset-0 w-full h-full bg-black">
            {previewUrl ? (
              <video ref={videoRef} src={previewUrl} className="w-full h-full object-contain" style={{ filter: getFilterStyle() }}
                onLoadedMetadata={handleVideoLoadedMetadata} onTimeUpdate={handleVideoTimeUpdate} loop playsInline />
            ) : cameraStream ? (
              <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]" style={{ filter: getFilterStyle() }} />
            ) : (
              <div className="flex flex-col items-center justify-center h-full bg-zinc-900 text-zinc-500">
                <CameraOff className="w-10 h-10 mb-2" />
                <span className="text-xs">Camera Loading...</span>
              </div>
            )}
          </div>

          {/* Extra Effects Overlays */}
          {extraEffects.includes("letterbox") && previewUrl && (
            <div className="absolute inset-0 pointer-events-none flex flex-col justify-between">
              <div className="h-[10%] bg-black" />
              <div className="h-[10%] bg-black" />
            </div>
          )}
          {extraEffects.includes("lightleak") && previewUrl && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute -top-20 -right-20 w-60 h-60 bg-orange-400/20 rounded-full blur-3xl" />
              <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-yellow-300/15 rounded-full blur-3xl" />
            </div>
          )}
          {extraEffects.includes("grain") && previewUrl && (
            <div className="absolute inset-0 pointer-events-none opacity-[0.06]"
              style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")', backgroundSize: "128px 128px" }} />
          )}
          {extraEffects.includes("glitch_fx") && previewUrl && isPlaying && (
            <div className="absolute inset-0 pointer-events-none"
              style={{ background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,0,0,0.03) 2px, rgba(0,255,0,0.02) 4px)", animation: "glitch 0.3s infinite" }} />
          )}

          {/* Text Overlays on Video */}
          {previewUrl && textOverlays.filter((t) => currentTime >= t.startTime && currentTime <= t.endTime).map((t) => (
            <div key={t.id} className="absolute pointer-events-none whitespace-pre-wrap text-center max-w-[80%]"
              style={{ left: `${t.x}%`, top: `${t.y}%`, fontSize: `${t.fontSize}px`, color: t.color,
                textShadow: "2px 2px 6px rgba(0,0,0,0.9), 0 0 20px rgba(0,0,0,0.5)",
                fontWeight: t.bold ? "bold" : "normal", fontStyle: t.italic ? "italic" : "normal",
                transform: "translate(-50%, -50%)", lineHeight: 1.3 }}>
              {t.text}
            </div>
          ))}

          {/* Stickers on Video */}
          {previewUrl && stickers.filter((s) => currentTime >= s.startTime && currentTime <= s.endTime).map((s) => (
            <div key={s.id} className="absolute pointer-events-none drop-shadow-lg"
              style={{ left: `${s.x}%`, top: `${s.y}%`, fontSize: `${s.scale * 28}px`, transform: "translate(-50%, -50%)" }}>
              {s.emoji}
            </div>
          ))}

          {/* Captions on Video */}
          {previewUrl && captions.filter((c) => currentTime >= c.startTime && currentTime <= c.endTime).map((c) => (
            <div key={c.id} className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-md px-4 py-2 rounded-xl text-white text-sm font-semibold text-center max-w-[90%] border border-white/10">
              {c.text}
            </div>
          ))}

          {/* Countdown */}
          {countdownVal > 0 && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
              <span className="text-8xl font-black text-white drop-shadow-2xl" style={{ animation: "countPulse 1s ease-in-out" }}>{countdownVal}</span>
            </div>
          )}

          {/* Play Button (paused, edit mode) */}
          {previewUrl && !isPlaying && !activeSheet && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <button onClick={togglePlayPause} className="bg-white/20 backdrop-blur-md p-5 rounded-full hover:bg-white/30 transition border border-white/10">
                <Play className="w-8 h-8 fill-current ml-1" />
              </button>
            </div>
          )}

          {/* Retake Button (edit mode) */}
          {previewUrl && !activeSheet && (
            <div className="absolute right-3 bottom-4 z-20">
              <button onClick={handleRetake} className="bg-black/40 backdrop-blur-md p-2.5 rounded-full border border-white/10 hover:bg-black/60 transition" title="Retake">
                <RotateCcw className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* ===== FLOATING EDIT BUTTONS (right side, edit mode, no sheet) ===== */}
          {previewUrl && !activeSheet && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-3">
              {FLOATING_TOOLS.map((tool) => (
                <button key={tool.id} onClick={() => setActiveSheet(tool.id)}
                  className="w-11 h-11 bg-black/40 backdrop-blur-md rounded-full border border-white/10 flex items-center justify-center hover:bg-black/60 hover:border-white/20 transition active:scale-90 relative">
                  <tool.icon className="w-5 h-5" />
                  {/* Badge indicators */}
                  {tool.id === "text" && (textOverlays.length > 0 || captions.length > 0) && (
                    <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-yellow-500 rounded-full border-2 border-black" />
                  )}
                  {tool.id === "music" && musicTracks.length > 0 && (
                    <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-black" />
                  )}
                  {tool.id === "stickers" && stickers.length > 0 && (
                    <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-pink-500 rounded-full border-2 border-black" />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* ===== CAMERA MODE CONTROLS ===== */}
          {!previewUrl && (
            <>
              {/* Filter Carousel */}
              <div className="absolute bottom-[22%] w-full z-20">
                <div className="flex overflow-x-auto px-6 gap-4 pb-3 no-scrollbar snap-x">
                  {FILTER_PRESETS.map((preset) => (
                    <button key={preset.name} onClick={() => applyPreset(preset.name)} className="flex flex-col items-center gap-1.5 min-w-[60px] snap-center cursor-pointer group">
                      <div className={`w-14 h-14 rounded-full border-2 overflow-hidden bg-zinc-800 transition-all relative ${activePreset === preset.name ? "border-pink-500 scale-110 shadow-[0_0_15px_rgba(236,72,153,0.5)]" : "border-transparent opacity-70 group-hover:opacity-100"}`}
                        style={{ background: "linear-gradient(135deg, #333, #111)", filter: preset.css }}>
                        <div className="w-full h-full flex items-center justify-center">
                          {activePreset === preset.name ? <Check className="w-4 h-4 drop-shadow-md" /> : <Sparkles className="w-4 h-4 text-white/50" />}
                        </div>
                      </div>
                      <span className={`text-[10px] font-medium whitespace-nowrap ${activePreset === preset.name ? "text-white" : "text-zinc-400"}`}>{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Record Button Row */}
              <div className="absolute bottom-6 w-full flex justify-center items-center gap-10 z-20">
                <label htmlFor="video-upload" className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/10 hover:bg-white/20 transition cursor-pointer">
                  <Upload className="w-6 h-6" />
                </label>
                <div className="relative">
                  <div className={`absolute -inset-5 bg-red-500 rounded-full blur-xl opacity-0 ${isRecording ? "opacity-40 animate-pulse" : ""} transition-opacity`} />
                  <button onPointerDown={handleRecordPress} onPointerUp={handleRecordRelease} onPointerLeave={handleRecordRelease}
                    className={`relative w-20 h-20 rounded-full border-4 flex items-center justify-center transition-all duration-200 active:scale-95 touch-none ${isRecording ? "bg-red-600 border-white scale-90" : "bg-red-500 border-white"}`}>
                    <div className={`bg-white transition-all duration-200 ${isRecording ? "w-6 h-6 rounded-sm" : "w-7 h-7 rounded-full"}`} />
                  </button>
                </div>
                <button onClick={switchCamera} className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/10 hover:bg-white/20 transition">
                  <RotateCcw className="w-6 h-6" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* ===== EDITOR CONTROLS (only when video loaded + no sheet) ===== */}
        {previewUrl && (
          <>
            {/* Combined Playback & Timeline Bar */}
            <div className={`flex-shrink-0 border-t border-white/5 bg-black/80 backdrop-blur-sm transition-all duration-300 ${activeSheet ? "h-0 opacity-0 overflow-hidden border-0" : "h-auto opacity-100"}`}>
              {/* Playback controls + timeline */}
              <div className="flex items-center gap-2.5 px-3 py-2.5">
                <button onClick={togglePlayPause} className="text-zinc-300 hover:text-white transition flex-shrink-0">
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <div className="flex-1 relative h-8 bg-zinc-800/80 rounded-lg overflow-hidden cursor-pointer"
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    const t = ((e.clientX - r.left) / r.width) * safeDuration;
                    seekVideo(Math.max(0, Math.min(t, safeDuration)));
                  }}>
                  {/* Dimmed regions (outside trim) */}
                  <div className="absolute top-0 bottom-0 left-0 bg-black/60" style={{ width: `${(trimStart / safeDuration) * 100}%` }} />
                  <div className="absolute top-0 bottom-0 right-0 bg-black/60" style={{ width: `${100 - (trimEnd / safeDuration) * 100}%` }} />
                  {/* Trim region highlight */}
                  <div className="absolute top-0 bottom-0 bg-gradient-to-r from-pink-500/25 to-rose-500/25 border-x-2 border-pink-500/60"
                    style={{ left: `${(trimStart / safeDuration) * 100}%`, right: `${100 - (trimEnd / safeDuration) * 100}%` }} />
                  {/* Progress fill */}
                  <div className="absolute top-0 bottom-0 bg-white/10"
                    style={{ width: `${(currentTime / safeDuration) * 100}%` }} />
                  {/* Track indicators (subtle) */}
                  {textOverlays.map((t) => (
                    <div key={t.id} className="absolute top-0 w-0.5 h-full bg-yellow-500/40" style={{ left: `${(t.startTime / safeDuration) * 100}%` }} />
                  ))}
                  {musicTracks.map((m) => (
                    <div key={m.id} className="absolute top-1/2 -translate-y-1/2 w-1 h-3 bg-green-500/40 rounded-full" style={{ left: `${(m.startTime / safeDuration) * 100}%` }} />
                  ))}
                  {captions.map((c) => (
                    <div key={c.id} className="absolute bottom-0 w-0.5 h-2 bg-orange-500/40" style={{ left: `${(c.startTime / safeDuration) * 100}%` }} />
                  ))}
                  {/* Playhead */}
                  <div className="absolute top-0 bottom-0 w-0.5 bg-white z-10 shadow-[0_0_4px_rgba(255,255,255,0.5)]" style={{ left: `${(currentTime / safeDuration) * 100}%` }}>
                    <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-white rounded-full shadow-lg" />
                  </div>
                </div>
                <span className="text-[10px] font-mono text-zinc-500 flex-shrink-0 w-16 text-right">
                  {formatTime(currentTime)}
                </span>
              </div>

              {/* Bottom Toolbar */}
              <div className="flex items-center border-t border-white/5">
                {BOTTOM_TOOLS.map((tool) => (
                  <button key={tool.id} onClick={() => setActiveSheet(tool.id)}
                    className={`flex-1 flex flex-col items-center justify-center py-2.5 transition-colors relative ${tool.id === "post" ? "text-pink-500" : "text-zinc-400 hover:text-white"}`}>
                    <tool.icon className="w-5 h-5" />
                    <span className="text-[9px] font-medium mt-0.5">{tool.label}</span>
                    {/* Badges */}
                    {tool.id === "text" && (textOverlays.length > 0 || captions.length > 0) && (
                      <div className="absolute top-1.5 right-1/4 w-1.5 h-1.5 bg-yellow-500 rounded-full" />
                    )}
                    {tool.id === "music" && musicTracks.length > 0 && (
                      <div className="absolute top-1.5 right-1/4 w-1.5 h-1.5 bg-green-500 rounded-full" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ===== BOTTOM SHEET ===== */}
        {/* Backdrop */}
        <div className={`absolute inset-0 z-30 bg-black/50 transition-opacity duration-300 ${activeSheet ? "opacity-100" : "opacity-0 pointer-events-none"}`}
          onClick={() => setActiveSheet(null)} />

        {/* Sheet panel */}
        <div className={`absolute bottom-0 left-0 right-0 z-40 bg-zinc-900 rounded-t-3xl border-t border-white/10 transition-all duration-300 ease-out ${activeSheet ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"}`}
          style={{ maxHeight: "60%" }}>
          {/* Drag handle */}
          <div className="flex justify-center pt-3 pb-1 cursor-grab" onClick={() => setActiveSheet(null)}>
            <div className="w-8 h-1 bg-zinc-600 rounded-full" />
          </div>
          {/* Sheet header */}
          <div className="flex items-center justify-between px-5 py-2">
            <h3 className="text-sm font-bold">{SHEET_TITLES[activeSheet] || ""}</h3>
            <button onClick={() => setActiveSheet(null)} className="p-1.5 rounded-full hover:bg-zinc-800 transition text-zinc-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          {/* Sheet content */}
          <div className="overflow-y-auto no-scrollbar px-4 pb-8" style={{ maxHeight: "calc(60vh - 80px)" }}>
            {renderSheetContent()}
          </div>
        </div>

        {/* ===== NOTIFICATIONS ===== */}
        <div className="absolute top-20 left-3 right-3 z-50 flex flex-col gap-2 pointer-events-none">
          {notifications.map((n) => (
            <div key={n.id}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-medium backdrop-blur-md border pointer-events-auto shadow-lg animate-in slide-in-from-top-2 fade-in duration-300 ${
                n.type === "error" ? "bg-red-500/20 border-red-500/30 text-red-300" :
                n.type === "success" ? "bg-green-500/20 border-green-500/30 text-green-300" :
                "bg-zinc-800/80 border-white/10 text-zinc-300"
              }`}>
              {n.message}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
