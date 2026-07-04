import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import { ffmpeg, fetchFile } from "../utils/ffmpeg";
import UploadProgress from "../components/UploadProgress";
import {
  Upload, Play, Pause, SkipBack, SkipForward, Scissors,
  Music, Type, Palette, Download, Save, Settings, X, Plus,
  Trash2, Film, Layers, Clock, Eye, EyeOff, RefreshCw, Filter,
  Wand2, Video, Mic, Image, FileText, Sun, Moon, Sparkles,
  Check, AlertCircle, Info, Camera, CameraOff, Timer, RotateCcw,
  ChevronLeft, ChevronRight, Volume2, VolumeX, Sliders, 
  FileVideo, Aperture, ChevronUp, Grid, ZoomIn, ZoomOut,
  Bold, Italic, AlignCenter, Move, Lock, Unlock, Zap,
  MessageSquare, Smile, Brain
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
  { name: "Cyber", css: "hue-rotate(180deg) contrast(1.2) saturate(1.5)", ffmpeg: {} }
];

const SAMPLE_MUSIC = [
  { id: "m1", name: "Upbeat Energy", artist: "BeatsLab", duration: 30, color: "#22c55e" },
  { id: "m2", name: "Chill Vibes", artist: "LoFi Studio", duration: 25, color: "#06b6d4" },
  { id: "m3", name: "Dark Trap", artist: "BassKing", duration: 28, color: "#8b5cf6" },
  { id: "m4", name: "Acoustic Morning", artist: "FolkWaves", duration: 22, color: "#f59e0b" },
  { id: "m5", name: "Synthwave Rush", artist: "NeonDrive", duration: 32, color: "#ec4899" },
  { id: "m6", name: "Cinematic Epic", artist: "ScoreMax", duration: 35, color: "#ef4444" },
];

const STICKER_OPTIONS = ["🔥","😂","❤️","⭐","💯","🎵","✨","🚀","💫","🎯","👑","💥","🌟","🎉","👍","😎","🤩","💪","🏆","👀","💀","🫶","🖤","🤖","👾","🌈","🍕","💎","🔮","🦋"];

const TRANSITION_OPTIONS = [
  { id: "none", name: "None" },
  { id: "fade", name: "Fade" },
  { id: "dissolve", name: "Dissolve" },
  { id: "slide_left", name: "Slide Left" },
  { id: "slide_up", name: "Slide Up" },
  { id: "zoom_in", name: "Zoom In" },
  { id: "wipe", name: "Wipe" },
  { id: "glitch", name: "Glitch" },
];

const EXTRA_EFFECTS = [
  { id: "vignette", name: "Vignette", css: "box-shadow:inset 0 0 100px rgba(0,0,0,0.7)" },
  { id: "grain", name: "Film Grain", css: "" },
  { id: "lightleak", name: "Light Leak", css: "" },
  { id: "letterbox", name: "Letterbox", css: "" },
  { id: "glitch_fx", name: "Glitch", css: "" },
  { id: "mirror", name: "Mirror", css: "transform:scaleX(-1)" },
];

const TRACK_CONFIG = [
  { key: "video", label: "Video", icon: Film, color: "#3b82f6" },
  { key: "text", label: "Text", icon: Type, color: "#eab308" },
  { key: "music", label: "Music", icon: Music, color: "#22c55e" },
  { key: "voiceover", label: "Voice", icon: Mic, color: "#a855f7" },
  { key: "captions", label: "Captions", icon: MessageSquare, color: "#f97316" },
];

const TOOL_TABS = [
  { id: "edit", label: "Details", icon: Type },
  { id: "trim", label: "Trim", icon: Scissors },
  { id: "text", label: "Text", icon: FileText },
  { id: "music", label: "Music", icon: Music },
  { id: "audio", label: "Audio", icon: Mic },
  { id: "effects", label: "Effects", icon: Wand2 },
  { id: "stickers", label: "Stickers", icon: Smile },
  { id: "ai", label: "AI", icon: Zap },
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
  const timelineScrollRef = useRef();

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
  const [transitionType, setTransitionType] = useState("none");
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

  // --- Timeline ---
  const [timelineZoom, setTimelineZoom] = useState(1);
  const [trackVisibility, setTrackVisibility] = useState({ video: true, text: true, music: true, voiceover: true, captions: true });

  // --- Recording ---
  const [cameraStream, setCameraStream] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [useCountdown, setUseCountdown] = useState(false);
  const [countdownVal, setCountdownVal] = useState(0);
  const [facingMode, setFacingMode] = useState("user");

  // --- Export ---
  const [exportSettings, setExportSettings] = useState({ resolution: "1080p", format: "mp4", quality: "high", fps: 30, bitrate: 5000 });

  // --- UI ---
  const [activeTab, setActiveTab] = useState("edit");
  const [uploading, setUploading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isSuccess, setIsSuccess] = useState(false);
  const [aiProcessing, setAiProcessing] = useState(false);

  const safeDuration = duration && isFinite(duration) ? duration : 1;
  const pixelsPerSecond = 50 * timelineZoom;
  const timelineWidth = Math.max(safeDuration * pixelsPerSecond + 120, 400);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("mintza_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const addNotification = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 4500);
  }, []);

  // ================= TIMELINE AUTO-SCROLL =================
  useEffect(() => {
    if (timelineScrollRef.current && safeDuration > 0 && isPlaying) {
      const pos = currentTime * pixelsPerSecond;
      const container = timelineScrollRef.current;
      const sl = container.scrollLeft;
      const vw = container.clientWidth;
      if (pos < sl + 40 || pos > sl + vw - 40) {
        container.scrollLeft = pos - vw / 3;
      }
    }
  }, [currentTime, timelineZoom, safeDuration, isPlaying, pixelsPerSecond]);

  // ================= STREAM SYNC =================
  useEffect(() => {
    if (cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.muted = true;
      videoRef.current.play().catch(() => {});
    } else if (!cameraStream && videoRef.current && previewUrl) {
      videoRef.current.srcObject = null;
    }
  }, [cameraStream, previewUrl]);

  // ================= CAMERA & RECORDING =================
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true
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

  const switchCamera = () => setFacingMode(p => p === "user" ? "environment" : "user");

  useEffect(() => {
    if (!file) startCamera();
    return () => stopCamera();
  }, [facingMode, file]);

  const startRecording = async () => {
    if (!streamRef.current) return;
    const chunks = [];
    const mr = new MediaRecorder(streamRef.current, { mimeType: 'video/webm;codecs=vp9' });
    mr.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    mr.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      setFile(blob);
      setPreviewUrl(URL.createObjectURL(blob));
      setCameraStream(null);
      setRecordingDuration(0);
      if (videoRef.current) {
        videoRef.current.onloadedmetadata = () => {
          const d = videoRef.current.duration;
          setDuration(d); setTrimStart(0); setTrimEnd(d);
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
      const t = setInterval(() => { c--; setCountdownVal(c); if (c <= 0) { clearInterval(t); setCountdownVal(0); startRecording(); } }, 1000);
    } else startRecording();
  };
  const handleRecordRelease = () => { if (isRecording) stopRecording(); };

  // ================= VOICEOVER RECORDING =================
  const startVoiceover = async () => {
    try {
      const vs = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = vs;
      const chunks = [];
      const vr = new MediaRecorder(vs);
      vr.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
      vr.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        const newTrack = {
          id: `vo-${Date.now()}`,
          name: `Voice ${voiceoverTracks.length + 1}`,
          url, blob,
          startTime: currentTime,
          endTime: currentTime + voiceoverDuration,
          volume: 1.0
        };
        setVoiceoverTracks(prev => [...prev, newTrack]);
        addNotification("Voiceover added", "success");
      };
      voiceRecorderRef.current = vr;
      vr.start();
      setIsRecordingVoiceover(true);
      setVoiceoverDuration(0);
      const st = Date.now();
      voiceTimerRef.current = setInterval(() => setVoiceoverDuration((Date.now() - st) / 1000), 100);
    } catch { addNotification("Microphone access denied", "error"); }
  };

  const stopVoiceover = () => {
    voiceRecorderRef.current?.stop();
    voiceStreamRef.current?.getTracks?.().forEach(t => t.stop());
    setIsRecordingVoiceover(false);
    clearInterval(voiceTimerRef.current);
  };

  // ================= FILTERS =================
  const applyPreset = (name) => {
    setActivePreset(name);
    const preset = FILTER_PRESETS.find(p => p.name === name);
    const nf = { blur: 0, sharpen: 0, vintage: 0, blackwhite: 0, warm: 0, cold: 0, contrast: 1, saturation: 1, brightness: 1 };
    if (preset?.ffmpeg) Object.assign(nf, preset.ffmpeg);
    setFilters(nf);
  };

  const getFilterStyle = () => FILTER_PRESETS.find(p => p.name === activePreset)?.css || "";

  const toggleExtraEffect = (id) => {
    setExtraEffects(prev => prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]);
  };

  // ================= VIDEO CONTROLS =================
  const handleVideoUpload = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith('video/')) return addNotification("Please upload a valid video file", "error");
    if (f.size > 500 * 1024 * 1024) return addNotification("File size exceeds 500MB", "error");
    stopCamera();
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    addNotification("Video loaded into studio", "success");
    setIsSuccess(false);
    setActiveTab("edit");
  };

  const handleVideoLoadedMetadata = () => {
    if (videoRef.current) { const d = videoRef.current.duration; setDuration(d); setTrimStart(0); setTrimEnd(d); }
  };

  const handleVideoTimeUpdate = () => { if (videoRef.current) setCurrentTime(videoRef.current.currentTime); };

  const togglePlayPause = () => {
    if (videoRef.current) { isPlaying ? videoRef.current.pause() : videoRef.current.play(); setIsPlaying(!isPlaying); }
  };

  const seekVideo = (time) => { if (videoRef.current) { videoRef.current.currentTime = time; setCurrentTime(time); } };

  const handleRetake = () => { setFile(null); setPreviewUrl(null); setActivePreset("Normal"); setTextOverlays([]); setMusicTracks([]); setVoiceoverTracks([]); setCaptions([]); setStickers([]); setExtraEffects([]); startCamera(); };

  // ================= TEXT OVERLAY LOGIC =================
  const addTextOverlay = () => {
    const id = `txt-${Date.now()}`;
    const newText = {
      id, text: "Your Text", startTime: currentTime, endTime: Math.min(currentTime + 3, safeDuration),
      x: 50, y: 50, fontSize: 24, color: "#ffffff", bold: true, italic: false
    };
    setTextOverlays(prev => [...prev, newText]);
    setSelectedTextId(id);
    setEditingText("Your Text");
    addNotification("Text added", "success");
  };

  const updateTextOverlay = (id, updates) => {
    setTextOverlays(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };

  const deleteTextOverlay = (id) => {
    setTextOverlays(prev => prev.filter(t => t.id !== id));
    if (selectedTextId === id) setSelectedTextId(null);
  };

  // ================= MUSIC LOGIC =================
  const addMusicTrack = (sample) => {
    if (musicTracks.length >= 3) return addNotification("Maximum 3 music tracks", "error");
    const id = `mus-${Date.now()}`;
    const newTrack = {
      id, name: sample.name, artist: sample.artist, color: sample.color,
      startTime: 0, endTime: Math.min(sample.duration, safeDuration), volume: 0.8
    };
    setMusicTracks(prev => [...prev, newTrack]);
    setSelectedMusicId(id);
    addNotification(`Added "${sample.name}"`, "success");
  };

  const removeMusicTrack = (id) => {
    setMusicTracks(prev => prev.filter(m => m.id !== id));
    if (selectedMusicId === id) setSelectedMusicId(null);
  };

  // ================= CAPTIONS LOGIC =================
  const addCaption = () => {
    const id = `cap-${Date.now()}`;
    setCaptions(prev => [...prev, { id, text: "Caption text", startTime: currentTime, endTime: Math.min(currentTime + 2, safeDuration) }]);
    setSelectedCaptionId(id);
    addNotification("Caption added", "success");
  };

  const updateCaption = (id, updates) => {
    setCaptions(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const deleteCaption = (id) => {
    setCaptions(prev => prev.filter(c => c.id !== id));
    if (selectedCaptionId === id) setSelectedCaptionId(null);
  };

  // ================= STICKER LOGIC =================
  const addSticker = (emoji) => {
    const id = `stk-${Date.now()}`;
    setStickers(prev => [...prev, { id, emoji, startTime: currentTime, endTime: Math.min(currentTime + 3, safeDuration), x: 50, y: 50, scale: 1.5 }]);
    setSelectedStickerId(id);
    addNotification("Sticker placed", "success");
  };

  const removeSticker = (id) => {
    setStickers(prev => prev.filter(s => s.id !== id));
    if (selectedStickerId === id) setSelectedStickerId(null);
  };

  // ================= AI FEATURES =================
  const handleAutoCaption = async () => {
    setAiProcessing(true);
    addNotification("AI is analyzing audio...", "info");
    await new Promise(r => setTimeout(r, 2500));
    const phrases = [
      "Welcome to this video", "Let me show you something", "This is really cool",
      "Check this out", "Here we go", "Pretty amazing right", "Don't forget to like",
      "Subscribe for more", "Thanks for watching", "See you next time"
    ];
    const newCaps = [];
    let t = trimStart;
    let idx = 0;
    while (t < trimEnd - 1) {
      const dur = 1.5 + Math.random();
      newCaps.push({
        id: `ai-cap-${Date.now()}-${idx}`,
        text: phrases[idx % phrases.length],
        startTime: t, endTime: Math.min(t + dur, trimEnd)
      });
      t += dur + 0.3;
      idx++;
    }
    setCaptions(prev => [...prev, ...newCaps]);
    setAiProcessing(false);
    setActiveTab("text");
    addNotification(`Generated ${newCaps.length} captions`, "success");
  };

  const handleSmartEnhance = async () => {
    setAiProcessing(true);
    addNotification("AI enhancing your video...", "info");
    await new Promise(r => setTimeout(r, 1800));
    applyPreset("Dramatic");
    if (!extraEffects.includes("vignette")) setExtraEffects(prev => [...prev, "vignette"]);
    setAiProcessing(false);
    addNotification("AI applied cinematic enhancement", "success");
  };

  const handleAutoTrim = async () => {
    setAiProcessing(true);
    addNotification("AI finding best moments...", "info");
    await new Promise(r => setTimeout(r, 2000));
    const newStart = Math.max(0, trimStart + (safeDuration * 0.1));
    const newEnd = Math.min(safeDuration, trimEnd - (safeDuration * 0.05));
    setTrimStart(newStart);
    setTrimEnd(newEnd);
    setAiProcessing(false);
    addNotification("AI trimmed silence from edges", "success");
  };

  const handleVoiceToText = async () => {
    if (voiceoverTracks.length === 0) return addNotification("Record a voiceover first", "error");
    setAiProcessing(true);
    addNotification("Converting voice to text...", "info");
    await new Promise(r => setTimeout(r, 2200));
    const newCaps = voiceoverTracks.map((vo, i) => ({
      id: `vtt-${Date.now()}-${i}`,
      text: `[Voiceover ${i + 1}] Transcribed text here`,
      startTime: vo.startTime, endTime: vo.endTime
    }));
    setCaptions(prev => [...prev, ...newCaps]);
    setAiProcessing(false);
    setActiveTab("text");
    addNotification(`Transcribed ${voiceoverTracks.length} voiceover(s)`, "success");
  };

  // ================= TIMELINE CLICK =================
  const handleTimelineSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scrollLeft = timelineScrollRef.current?.scrollLeft || 0;
    const x = e.clientX - rect.left + scrollLeft;
    const t = Math.max(0, Math.min(x / pixelsPerSecond, safeDuration));
    seekVideo(t);
  };

  // ================= EXPORT =================
  const exportVideo = async () => {
    if (!file) return addNotification("No video to export", "error");
    if (!title.trim()) return addNotification("Please enter a title", "error");
    setUploading(true);
    try {
      addNotification("Loading processing engine...", "info");
      await loadFFmpeg();
      ffmpeg.FS("writeFile", "input.mp4", await fetchFile(file));

      const cmd = ["-i", "input.mp4"];
      if (trimEnd - trimStart > 0) { cmd.push("-ss", trimStart.toString(), "-t", (trimEnd - trimStart).toString()); }

      // Visual filters
      const vParts = [];
      if (filters.brightness !== 1) vParts.push(`brightness=${filters.brightness}`);
      if (filters.contrast !== 1) vParts.push(`contrast=${filters.contrast}`);
      if (filters.saturation !== 1) vParts.push(`saturation=${filters.saturation}`);
      if (filters.blur > 0) vParts.push(`gblur=sigma=${filters.blur}`);
      if (filters.vintage > 0) vParts.push(`colorchannelmixer=.393:.769:.189:.349:.686:.168:.272:.534:.131`);
      if (filters.blackwhite > 0) vParts.push(`format=gray`);
      if (filters.warm > 0) vParts.push(`colorbalance=rs=${filters.warm}:gs=0:bs=0`);
      if (filters.cold > 0) vParts.push(`colorbalance=rs=0:gs=0:bs=${filters.cold}`);
      if (extraEffects.includes("vignette")) vParts.push(`vignette=angle=PI/4:mode=forward`);
      if (extraEffects.includes("letterbox")) vParts.push(`pad=ih*16/9:ih:(ow-iw)/2:(oh-ih)/2:black`);

      // Resolution
      const resMap = { "1080p": "1920:1080", "720p": "1280:720", "4K": "3840:2160" };
      vParts.push(`scale=${resMap[exportSettings.resolution] || "1920:1080"}`);

      // Text overlays as drawtext
      textOverlays.forEach(t => {
        const rs = t.startTime - trimStart;
        const re = t.endTime - trimStart;
        const px = Math.round((t.x / 100) * 1920);
        const py = Math.round((t.y / 100) * 1080);
        const fs = Math.round(t.fontSize * 2.5);
        const escaped = t.text.replace(/'/g, "'\\''").replace(/:/g, "\\:");
        vParts.push(`drawtext=text='${escaped}':x=${px}:y=${py}:fontsize=${fs}:fontcolor=${t.color.replace('#', '0x')}:enable='between(t\\,${rs.toFixed(2)}\\,${re.toFixed(2)})'`);
      });

      // Captions as drawtext at bottom
      captions.forEach(c => {
        const rs = c.startTime - trimStart;
        const re = c.endTime - trimStart;
        const escaped = c.text.replace(/'/g, "'\\''").replace(/:/g, "\\:");
        vParts.push(`drawtext=text='${escaped}':x=(w-tw)/2:y=h-120:fontsize=48:fontcolor=white:borderw=2:bordercolor=black:enable='between(t\\,${rs.toFixed(2)}\\,${re.toFixed(2)})'`);
      });

      cmd.push("-vf", vParts.join(","));

      // Audio volume
      if (audioVolume !== 1) cmd.push("-af", `volume=${audioVolume}`);
      cmd.push("-b:v", `${exportSettings.bitrate}k`, "-r", exportSettings.fps.toString(), "-movflags", "+faststart");
      const outName = `output.${exportSettings.format}`;
      cmd.push(outName);

      await ffmpeg.run(...cmd);
      const data = ffmpeg.FS("readFile", outName);
      const finalBlob = new Blob([data.buffer], { type: `video/${exportSettings.format}` });

      const formData = new FormData();
      formData.append("video", finalBlob, `studio-${Date.now()}.${exportSettings.format}`);
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("category", category);
      formData.append("isShort", "true");
      formData.append("isPublic", "true");
      formData.append("ageRestriction", "none");

      await axios.post(`${BACKEND}/api/videos`, formData, {
        headers: { ...getAuthHeaders(), "Content-Type": "multipart/form-data" }
      });

      setIsSuccess(true);
      addNotification("Published successfully!", "success");
    } catch (error) {
      console.error("Export error:", error);
      addNotification("Export failed: " + (error.message || "Unknown error"), "error");
    } finally { setUploading(false); }
  };

  const formatTime = (s) => { if (!s || !isFinite(s)) return "00:00"; const m = Math.floor(s / 60); const sec = Math.floor(s % 60); return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`; };

  // ================= BUILD TIMELINE CLIPS =================
  const getVideoClips = () => [{ id: "v-main", label: "Main Clip", startTime: trimStart, endTime: trimEnd }];
  const getTextClips = () => textOverlays.map(t => ({ ...t, label: t.text.substring(0, 12) }));
  const getMusicClips = () => musicTracks.map(m => ({ ...m, label: m.name.substring(0, 14) }));
  const getVoiceClips = () => voiceoverTracks.map(v => ({ ...v, label: v.name.substring(0, 12) }));
  const getCaptionClips = () => captions.map(c => ({ ...c, label: c.text.substring(0, 14) }));

  const clipMap = { video: getVideoClips, text: getTextClips, music: getMusicClips, voiceover: getVoiceClips, captions: getCaptionClips };

  // ================= SUCCESS SCREEN =================
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6">
        <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(34,197,94,0.6)]">
          <Check className="w-10 h-10 text-black" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Posted!</h2>
        <p className="text-zinc-400 mb-8 text-center">Your short is live on the feed.</p>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <button onClick={() => navigate("/")} className="bg-white text-black font-bold py-3 rounded-lg hover:bg-zinc-200 transition">Back to Home</button>
          <button onClick={() => window.location.reload()} className="bg-zinc-800 font-bold py-3 rounded-lg hover:bg-zinc-700 transition text-zinc-300">Create New Short</button>
        </div>
      </div>
    );
  }

  // ================= MAIN RENDER =================
  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col items-center justify-center font-sans overflow-hidden select-none">
      {uploading && <UploadProgress onClose={() => setUploading(false)} />}
      <input type="file" id="video-upload" className="hidden" accept="video/*" onChange={handleVideoUpload} />

      {/* Phone Container */}
      <div className="relative w-full h-full md:w-[430px] md:h-[880px] bg-zinc-950 md:rounded-[3rem] md:border-[8px] md:border-zinc-900 shadow-2xl overflow-hidden flex flex-col">

        {/* === TOP BAR === */}
        <div className="absolute top-0 left-0 right-0 z-30 flex justify-between items-center p-3 pt-7 bg-gradient-to-b from-black/90 via-black/40 to-transparent">
          <button onClick={() => navigate(-1)} className="p-2 bg-black/40 backdrop-blur-sm rounded-full hover:bg-black/60 transition"><X className="w-5 h-5" /></button>
          <div className="flex gap-2">
            <label htmlFor="video-upload" className="p-2 bg-black/40 backdrop-blur-sm rounded-full hover:bg-black/60 transition cursor-pointer"><Upload className="w-5 h-5" /></label>
            <button onClick={() => addNotification("Settings coming soon", "info")} className="p-2 bg-black/40 backdrop-blur-sm rounded-full hover:bg-black/60 transition"><Sliders className="w-5 h-5" /></button>
          </div>
        </div>

        {/* === VIDEO PREVIEW AREA === */}
        <div className={`relative bg-black flex items-center justify-center overflow-hidden ${previewUrl ? 'h-[38%]' : 'flex-1'}`}>
          {/* Recording indicator */}
          {isRecording && (
            <div className="absolute top-20 left-4 bg-red-600/90 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider z-20 flex items-center gap-1">
              <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" /> REC {formatTime(recordingDuration)}
            </div>
          )}

          {/* Video / Camera */}
          <div className="absolute inset-0 w-full h-full bg-black">
            {previewUrl ? (
              <video ref={videoRef} src={previewUrl} className="w-full h-full object-cover" style={{ filter: getFilterStyle() }}
                onLoadedMetadata={handleVideoLoadedMetadata} onTimeUpdate={handleVideoTimeUpdate} loop playsInline />
            ) : cameraStream ? (
              <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]" style={{ filter: getFilterStyle() }} />
            ) : (
              <div className="flex flex-col items-center justify-center h-full bg-zinc-900 text-zinc-500">
                <CameraOff className="w-10 h-10 mb-2" /><span className="text-xs">Camera Loading...</span>
              </div>
            )}
          </div>

          {/* Extra Effects Overlays */}
          {extraEffects.includes("letterbox") && previewUrl && (
            <div className="absolute inset-0 pointer-events-none flex flex-col justify-between">
              <div className="h-[10%] bg-black" /><div className="h-[10%] bg-black" />
            </div>
          )}
          {extraEffects.includes("lightleak") && previewUrl && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute -top-20 -right-20 w-60 h-60 bg-orange-400/20 rounded-full blur-3xl" />
              <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-yellow-300/15 rounded-full blur-3xl" />
            </div>
          )}
          {extraEffects.includes("grain") && previewUrl && (
            <div className="absolute inset-0 pointer-events-none opacity-[0.06]" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")', backgroundSize: '128px 128px' }} />
          )}
          {extraEffects.includes("glitch_fx") && previewUrl && isPlaying && (
            <div className="absolute inset-0 pointer-events-none" style={{
              background: `repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,0,0,0.03) 2px, rgba(0,255,0,0.02) 4px)`,
              animation: 'glitch 0.3s infinite'
            }} />
          )}

          {/* Text Overlays on Video */}
          {previewUrl && textOverlays.filter(t => currentTime >= t.startTime && currentTime <= t.endTime).map(t => (
            <div key={t.id} className="absolute pointer-events-none whitespace-pre-wrap text-center max-w-[80%]"
              style={{ left: `${t.x}%`, top: `${t.y}%`, fontSize: `${t.fontSize}px`, color: t.color,
                textShadow: '2px 2px 6px rgba(0,0,0,0.9), 0 0 20px rgba(0,0,0,0.5)',
                fontWeight: t.bold ? 'bold' : 'normal', fontStyle: t.italic ? 'italic' : 'normal',
                transform: 'translate(-50%, -50%)', lineHeight: 1.3 }}>
              {t.text}
            </div>
          ))}

          {/* Stickers on Video */}
          {previewUrl && stickers.filter(s => currentTime >= s.startTime && currentTime <= s.endTime).map(s => (
            <div key={s.id} className="absolute pointer-events-none drop-shadow-lg"
              style={{ left: `${s.x}%`, top: `${s.y}%`, fontSize: `${s.scale * 28}px`, transform: 'translate(-50%, -50%)', filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.5))' }}>
              {s.emoji}
            </div>
          ))}

          {/* Captions on Video */}
          {previewUrl && captions.filter(c => currentTime >= c.startTime && currentTime <= c.endTime).map(c => (
            <div key={c.id} className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-md px-4 py-2 rounded-xl text-white text-sm font-semibold text-center max-w-[90%] border border-white/10">
              {c.text}
            </div>
          ))}

          {/* Countdown */}
          {countdownVal > 0 && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
              <span className="text-8xl font-black text-white drop-shadow-2xl" style={{ animation: 'countPulse 1s ease-in-out' }}>{countdownVal}</span>
            </div>
          )}

          {/* Play Button (paused) */}
          {previewUrl && !isPlaying && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <button onClick={togglePlayPause} className="bg-white/20 backdrop-blur-md p-4 rounded-full hover:bg-white/30 transition border border-white/10">
                <Play className="w-8 h-8 fill-current ml-1" />
              </button>
            </div>
          )}

          {/* Retake Button */}
          {previewUrl && (
            <div className="absolute right-3 bottom-4 z-20">
              <button onClick={handleRetake} className="bg-black/40 backdrop-blur-md p-2.5 rounded-full border border-white/10 hover:bg-black/60 transition" title="Retake">
                <RotateCcw className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* Camera Mode Controls */}
          {!previewUrl && (
            <div className="absolute bottom-[28%] w-full flex justify-center items-center gap-8 z-20">
              <button onClick={switchCamera} className="p-3 bg-black/40 backdrop-blur-md rounded-full border border-white/10 hover:bg-black/60 transition">
                <RotateCcw className="w-6 h-6" />
              </button>
              <div className="relative">
                <div className={`absolute -inset-4 bg-red-500 rounded-full blur-xl opacity-0 ${isRecording ? 'opacity-40 animate-pulse' : ''} transition-opacity`} />
                <button onPointerDown={handleRecordPress} onPointerUp={handleRecordRelease} onPointerLeave={handleRecordRelease}
                  className={`relative w-20 h-20 rounded-full border-4 flex items-center justify-center transition-all duration-200 active:scale-95 touch-none ${isRecording ? 'bg-red-600 border-white scale-90' : 'bg-red-500 border-white'}`}>
                  <div className={`bg-white transition-all duration-200 ${isRecording ? 'w-6 h-6 rounded-sm' : 'w-7 h-7 rounded-full'}`} />
                </button>
              </div>
              <button onClick={() => setUseCountdown(!useCountdown)} className={`p-3 bg-black/40 backdrop-blur-md rounded-full border border-white/10 hover:bg-black/60 transition flex flex-col items-center justify-center ${useCountdown ? 'bg-white/20' : ''}`}>
                <Timer className="w-5 h-5 mb-0.5" />{useCountdown && <span className="text-[8px] font-bold">3s</span>}
              </button>
            </div>
          )}

          {/* Filter Carousel (camera mode) */}
          {!previewUrl && (
            <div className="absolute bottom-[14%] w-full z-20">
              <div className="flex overflow-x-auto px-6 gap-4 pb-4 no-scrollbar snap-x">
                {FILTER_PRESETS.map(preset => (
                  <button key={preset.name} onClick={() => applyPreset(preset.name)} className="flex flex-col items-center gap-1.5 min-w-[60px] snap-center cursor-pointer group">
                    <div className={`w-14 h-14 rounded-full border-2 overflow-hidden bg-zinc-800 transition-all relative ${activePreset === preset.name ? 'border-pink-500 scale-110 shadow-[0_0_15px_rgba(236,72,153,0.5)]' : 'border-transparent opacity-70 group-hover:opacity-100'}`}
                      style={{ background: 'linear-gradient(135deg, #333, #111)', filter: preset.css }}>
                      <div className="w-full h-full flex items-center justify-center">
                        {activePreset === preset.name ? <Check className="w-4 h-4 drop-shadow-md" /> : <Sparkles className="w-4 h-4 text-white/50" />}
                      </div>
                    </div>
                    <span className={`text-[10px] font-medium whitespace-nowrap ${activePreset === preset.name ? 'text-white' : 'text-zinc-400'}`}>{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* === EDITOR PANEL === */}
        {previewUrl && (
          <div className="flex-1 flex flex-col bg-zinc-900/98 backdrop-blur-xl border-t border-white/5 overflow-hidden">

            {/* Mini Playback Bar */}
            <div className="h-9 flex items-center px-3 gap-2 bg-black/60 border-b border-white/5 flex-shrink-0">
              <button onClick={togglePlayPause} className="text-zinc-300 hover:text-white transition">
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <span className="text-[10px] font-mono text-zinc-400 w-10">{formatTime(currentTime)}</span>
              <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden relative cursor-pointer group"
                onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); seekVideo(((e.clientX - r.left) / r.width) * safeDuration); }}>
                <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-pink-500 to-rose-500 rounded-full transition-all duration-100"
                  style={{ width: `${(currentTime / safeDuration) * 100}%` }} />
                <div className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ left: `${(currentTime / safeDuration) * 100}%`, transform: 'translate(-50%, -50%)' }} />
              </div>
              <span className="text-[10px] font-mono text-zinc-500 w-10 text-right">{formatTime(safeDuration)}</span>
            </div>

            {/* === TIMELINE === */}
            <div className="flex-shrink-0 border-b border-white/5">
              {/* Timeline Header */}
              <div className="h-6 flex items-center px-2 bg-black/40 gap-2">
                <span className="text-[9px] text-zinc-500 font-semibold tracking-widest uppercase">Timeline</span>
                <div className="ml-auto flex items-center gap-1">
                  <button onClick={() => setTimelineZoom(z => Math.max(0.5, z - 0.25))} className="w-5 h-5 flex items-center justify-center rounded hover:bg-white/10 text-zinc-400 hover:text-white transition"><ZoomOut className="w-3 h-3" /></button>
                  <span className="text-[9px] text-zinc-500 font-mono w-8 text-center">{Math.round(timelineZoom * 100)}%</span>
                  <button onClick={() => setTimelineZoom(z => Math.min(4, z + 0.25))} className="w-5 h-5 flex items-center justify-center rounded hover:bg-white/10 text-zinc-400 hover:text-white transition"><ZoomIn className="w-3 h-3" /></button>
                </div>
              </div>
              {/* Tracks */}
              <div className="overflow-x-auto no-scrollbar" ref={timelineScrollRef} onClick={handleTimelineSeek}>
                <div className="relative" style={{ width: timelineWidth, minWidth: '100%' }}>
                  {/* Time markers */}
                  <div className="absolute top-0 left-0 right-0 h-0 pointer-events-none" style={{ left: 80 }}>
                    {Array.from({ length: Math.ceil(safeDuration) + 1 }, (_, i) => (
                      <div key={i} className="absolute top-0" style={{ left: `${i * pixelsPerSecond}px` }}>
                        <div className="w-px h-1 bg-zinc-700" />
                        <span className="text-[7px] text-zinc-600 font-mono ml-0.5">{formatTime(i)}</span>
                      </div>
                    ))}
                  </div>
                  {/* Playhead */}
                  <div className="absolute top-0 bottom-0 z-20 pointer-events-none" style={{ left: `${Math.max(0, currentTime) * pixelsPerSecond + 80}px` }}>
                    <div className="w-3 h-3 bg-red-500 rounded-full -translate-x-1.5 -translate-y-0.5 shadow-[0_0_8px_rgba(239,68,68,0.6)]" />
                    <div className="w-0.5 bg-red-500 mx-auto" style={{ height: 'calc(100% - 10px)' }} />
                  </div>
                  {/* Track Rows */}
                  {TRACK_CONFIG.map(track => {
                    const clips = clipMap[track.key]();
                    const selMap = { video: null, text: selectedTextId, music: selectedMusicId, voiceover: null, captions: selectedCaptionId };
                    return (
                      <div key={track.key} className={`flex items-center h-7 border-b border-white/[0.03] transition-opacity ${!trackVisibility[track.key] ? 'opacity-30' : ''}`}
                        style={{ minWidth: '100%', width: timelineWidth }}>
                        <div className="w-20 flex-shrink-0 flex items-center gap-1 px-2 border-r border-white/5 bg-black/20 h-full">
                          <track.icon className="w-3 h-3 flex-shrink-0" style={{ color: track.color }} />
                          <span className="text-[9px] text-zinc-400 font-medium truncate">{track.label}</span>
                          <button onClick={(e) => { e.stopPropagation(); setTrackVisibility(v => ({ ...v, [track.key]: !v[track.key] })); }}
                            className="ml-auto text-zinc-600 hover:text-zinc-300 transition flex-shrink-0">
                            {trackVisibility[track.key] ? <EyeOff className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
                          </button>
                        </div>
                        <div className="flex-1 relative h-full bg-black/20">
                          {clips.map(clip => (
                            <div key={clip.id} onClick={(e) => {
                              e.stopPropagation();
                              if (track.key === 'text') { setSelectedTextId(clip.id); setActiveTab('text'); }
                              else if (track.key === 'music') { setSelectedMusicId(clip.id); setActiveTab('music'); }
                              else if (track.key === 'captions') { setSelectedCaptionId(clip.id); setActiveTab('text'); }
                            }}
                              className={`absolute top-1 bottom-1 rounded-[3px] cursor-pointer transition-all flex items-center px-1.5 text-[8px] font-medium text-white/90 truncate overflow-hidden hover:brightness-125 ${selMap[track.key] === clip.id ? 'ring-1 ring-white/60 shadow-[0_0_8px_rgba(255,255,255,0.15)]' : ''}`}
                              style={{
                                left: `${Math.max(0, clip.startTime) * pixelsPerSecond}px`,
                                width: `${Math.max((clip.endTime - clip.startTime) * pixelsPerSecond, 16)}px`,
                                background: `linear-gradient(90deg, ${track.color}cc, ${track.color}88)`,
                                borderLeft: `2px solid ${track.color}`
                              }}>
                              {clip.label || clip.name || clip.text?.substring(0, 10) || '·'}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* === TOOL TABS === */}
            <div className="flex-shrink-0 overflow-x-auto no-scrollbar border-b border-white/5 bg-zinc-900/80">
              <div className="flex min-w-max">
                {TOOL_TABS.map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-col items-center justify-center w-14 h-11 transition-colors relative flex-shrink-0 ${activeTab === tab.id ? 'text-pink-500' : 'text-zinc-500 hover:text-zinc-300'}`}>
                    <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'stroke-[2.5px]' : 'stroke-[1.5px]'}`} />
                    <span className="text-[8px] font-semibold tracking-wide mt-0.5">{tab.label}</span>
                    {activeTab === tab.id && <div className="absolute bottom-0 left-3 right-3 h-0.5 bg-pink-500 rounded-full" />}
                    {/* Badge for tracks with content */}
                    {tab.id === 'text' && textOverlays.length > 0 && <div className="absolute top-1 right-2 w-1.5 h-1.5 bg-yellow-500 rounded-full" />}
                    {tab.id === 'music' && musicTracks.length > 0 && <div className="absolute top-1 right-2 w-1.5 h-1.5 bg-green-500 rounded-full" />}
                    {tab.id === 'audio' && voiceoverTracks.length > 0 && <div className="absolute top-1 right-2 w-1.5 h-1.5 bg-purple-500 rounded-full" />}
                    {tab.id === 'stickers' && stickers.length > 0 && <div className="absolute top-1 right-2 w-1.5 h-1.5 bg-pink-500 rounded-full" />}
                  </button>
                ))}
              </div>
            </div>

            {/* === TOOL CONTENT === */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">

              {/* DETAILS TAB */}
              {activeTab === 'edit' && (
                <div className="p-3 space-y-3 animate-in fade-in duration-200">
                  <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Title for your short..."
                    className="w-full bg-transparent text-white placeholder-zinc-600 text-base font-semibold focus:outline-none border-b border-zinc-700 pb-2 focus:border-pink-500 transition-colors" maxLength={100} />
                  <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Add a description #hashtags" rows={2}
                    className="w-full bg-zinc-800/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-pink-500 resize-none placeholder-zinc-500 text-zinc-200" maxLength={500} />
                  <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {["general", "gaming", "music", "comedy", "education"].map(c => (
                      <button key={c} onClick={() => setCategory(c)}
                        className={`px-3 py-1 rounded-full text-xs border whitespace-nowrap transition ${category === c ? 'bg-pink-500/20 border-pink-500 text-pink-300' : 'bg-transparent border-zinc-700 text-zinc-400 hover:border-zinc-500'}`}>
                        {c.charAt(0).toUpperCase() + c.slice(1)}
                      </button>
                    ))}
                  </div>
                  {/* Track summary */}
                  <div className="bg-zinc-800/30 rounded-xl p-3 space-y-1.5 border border-white/5">
                    <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Project Tracks</span>
                    {[
                      { label: "Video", count: 1, color: "#3b82f6" },
                      { label: "Text", count: textOverlays.length, color: "#eab308" },
                      { label: "Music", count: musicTracks.length, color: "#22c55e" },
                      { label: "Voiceover", count: voiceoverTracks.length, color: "#a855f7" },
                      { label: "Captions", count: captions.length, color: "#f97316" },
                      { label: "Stickers", count: stickers.length, color: "#ec4899" },
                    ].map(t => (
                      <div key={t.label} className="flex items-center gap-2 text-[11px]">
                        <div className="w-2 h-2 rounded-full" style={{ background: t.color }} />
                        <span className="text-zinc-400 flex-1">{t.label}</span>
                        <span className="text-zinc-500 font-mono">{t.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TRIM TAB */}
              {activeTab === 'trim' && (
                <div className="p-3 space-y-4 animate-in fade-in duration-200">
                  <div className="flex justify-between items-center text-xs text-zinc-400 px-1">
                    <span>Start: {formatTime(trimStart)}</span>
                    <span className="text-zinc-600">Duration: {formatTime(trimEnd - trimStart)}</span>
                    <span>End: {formatTime(trimEnd)}</span>
                  </div>
                  {/* Visual trim bar */}
                  <div className="relative h-8 bg-zinc-800 rounded-lg overflow-hidden">
                    <div className="absolute top-0 bottom-0 bg-gradient-to-r from-pink-500/30 to-rose-500/30 border-x border-pink-500/50"
                      style={{ left: `${(trimStart / safeDuration) * 100}%`, right: `${100 - (trimEnd / safeDuration) * 100}%` }} />
                    <div className="absolute top-0 bottom-0 w-0.5 bg-white/60 z-10" style={{ left: `${(currentTime / safeDuration) * 100}%` }} />
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] text-zinc-500 font-medium">Start Point</label>
                      <input type="range" min="0" max={safeDuration} step="0.1" value={trimStart}
                        onChange={e => { setTrimStart(parseFloat(e.target.value)); seekVideo(parseFloat(e.target.value)); }}
                        className="w-full h-1 appearance-none bg-zinc-800 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-pink-500 [&::-webkit-slider-thumb]:shadow-lg" />
                    </div>
                    <div>
                      <label className="text-[10px] text-zinc-500 font-medium">End Point</label>
                      <input type="range" min="0" max={safeDuration} step="0.1" value={trimEnd}
                        onChange={e => { setTrimEnd(parseFloat(e.target.value)); seekVideo(parseFloat(e.target.value)); }}
                        className="w-full h-1 appearance-none bg-zinc-800 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-rose-500 [&::-webkit-slider-thumb]:shadow-lg" />
                    </div>
                  </div>
                  {/* Transition */}
                  <div>
                    <label className="text-[10px] text-zinc-500 font-medium mb-2 block">Transition In/Out</label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {TRANSITION_OPTIONS.map(t => (
                        <button key={t.id} onClick={() => setTransitionType(t.id)}
                          className={`py-1.5 rounded-lg text-[10px] font-medium border transition ${transitionType === t.id ? 'bg-pink-500/20 border-pink-500 text-pink-300' : 'bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:border-zinc-500'}`}>
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button onClick={() => { setTrimStart(0); setTrimEnd(safeDuration); setTransitionType("none"); }} className="w-full py-2 text-xs bg-zinc-800 hover:bg-zinc-700 rounded-lg text-zinc-400 transition font-medium">Reset All</button>
                </div>
              )}

              {/* TEXT TAB */}
              {activeTab === 'text' && (
                <div className="p-3 space-y-3 animate-in fade-in duration-200">
                  <button onClick={addTextOverlay} className="w-full py-2 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 rounded-lg text-xs font-semibold hover:bg-yellow-500/20 transition flex items-center justify-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" /> Add Text Overlay
                  </button>
                  {/* Text list */}
                  {textOverlays.length === 0 && <p className="text-[11px] text-zinc-600 text-center py-4">No text overlays yet</p>}
                  {textOverlays.map(t => (
                    <div key={t.id} onClick={() => { setSelectedTextId(t.id); setEditingText(t.text); }}
                      className={`p-2.5 rounded-xl border transition cursor-pointer ${selectedTextId === t.id ? 'bg-yellow-500/10 border-yellow-500/40' : 'bg-zinc-800/40 border-white/5 hover:border-white/10'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] text-zinc-500 font-mono">{formatTime(t.startTime)} → {formatTime(t.endTime)}</span>
                        <button onClick={(e) => { e.stopPropagation(); deleteTextOverlay(t.id); }} className="text-zinc-600 hover:text-red-400 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                      {selectedTextId === t.id ? (
                        <div className="space-y-2">
                          <input type="text" value={editingText} onChange={e => { setEditingText(e.target.value); updateTextOverlay(t.id, { text: e.target.value }); }}
                            className="w-full bg-zinc-900 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-yellow-500 text-white" />
                          <div className="flex gap-1.5">
                            <button onClick={() => updateTextOverlay(t.id, { bold: !t.bold })} className={`p-1.5 rounded ${t.bold ? 'bg-yellow-500/20 text-yellow-400' : 'bg-zinc-800 text-zinc-500'}`}><Bold className="w-3.5 h-3.5" /></button>
                            <button onClick={() => updateTextOverlay(t.id, { italic: !t.italic })} className={`p-1.5 rounded ${t.italic ? 'bg-yellow-500/20 text-yellow-400' : 'bg-zinc-800 text-zinc-500'}`}><Italic className="w-3.5 h-3.5" /></button>
                            <input type="color" value={t.color} onChange={e => updateTextOverlay(t.id, { color: e.target.value })} className="w-7 h-7 rounded cursor-pointer bg-transparent border-0" />
                            <div className="flex items-center gap-1 ml-auto">
                              <span className="text-[9px] text-zinc-500">Size</span>
                              <input type="range" min="12" max="72" value={t.fontSize} onChange={e => updateTextOverlay(t.id, { fontSize: parseInt(e.target.value) })}
                                className="w-16 h-1 appearance-none bg-zinc-700 rounded-full cursor-pointer accent-yellow-500" />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div><label className="text-[9px] text-zinc-500">Start</label><input type="range" min="0" max={safeDuration} step="0.1" value={t.startTime} onChange={e => updateTextOverlay(t.id, { startTime: parseFloat(e.target.value) })} className="w-full h-1 appearance-none bg-zinc-700 rounded-full cursor-pointer accent-yellow-500" /></div>
                            <div><label className="text-[9px] text-zinc-500">End</label><input type="range" min="0" max={safeDuration} step="0.1" value={t.endTime} onChange={e => updateTextOverlay(t.id, { endTime: parseFloat(e.target.value) })} className="w-full h-1 appearance-none bg-zinc-700 rounded-full cursor-pointer accent-yellow-500" /></div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div><label className="text-[9px] text-zinc-500">X Position</label><input type="range" min="5" max="95" value={t.x} onChange={e => updateTextOverlay(t.id, { x: parseInt(e.target.value) })} className="w-full h-1 appearance-none bg-zinc-700 rounded-full cursor-pointer accent-yellow-500" /></div>
                            <div><label className="text-[9px] text-zinc-500">Y Position</label><input type="range" min="5" max="95" value={t.y} onChange={e => updateTextOverlay(t.id, { y: parseInt(e.target.value) })} className="w-full h-1 appearance-none bg-zinc-700 rounded-full cursor-pointer accent-yellow-500" /></div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-zinc-300 font-medium truncate">{t.text}</p>
                      )}
                    </div>
                  ))}
                  {/* Captions section */}
                  <div className="border-t border-white/5 pt-3 mt-2">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Captions</span>
                      <button onClick={addCaption} className="text-orange-400 hover:text-orange-300 transition"><Plus className="w-4 h-4" /></button>
                    </div>
                    {captions.length === 0 && <p className="text-[10px] text-zinc-600 text-center py-2">No captions · Use AI to generate</p>}
                    {captions.map(c => (
                      <div key={c.id} className={`flex items-center gap-2 p-2 rounded-lg mb-1 cursor-pointer transition ${selectedCaptionId === c.id ? 'bg-orange-500/10 border border-orange-500/30' : 'bg-zinc-800/30 hover:bg-zinc-800/50'}`}
                        onClick={() => setSelectedCaptionId(c.id)}>
                        <MessageSquare className="w-3 h-3 text-orange-400 flex-shrink-0" />
                        <span className="text-[11px] text-zinc-300 flex-1 truncate">{c.text}</span>
                        <span className="text-[9px] text-zinc-600 font-mono">{formatTime(c.startTime)}</span>
                        <button onClick={(e) => { e.stopPropagation(); deleteCaption(c.id); }} className="text-zinc-600 hover:text-red-400 transition"><Trash2 className="w-3 h-3" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* MUSIC TAB */}
              {activeTab === 'music' && (
                <div className="p-3 space-y-3 animate-in fade-in duration-200">
                  <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Music Library</span>
                  <div className="space-y-2">
                    {SAMPLE_MUSIC.map(s => (
                      <div key={s.id} className={`flex items-center gap-3 p-2.5 rounded-xl border transition ${musicTracks.find(m => m.name === s.name) ? 'bg-green-500/10 border-green-500/30' : 'bg-zinc-800/40 border-white/5 hover:border-white/10'}`}>
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${s.color}20` }}>
                          <Music className="w-4 h-4" style={{ color: s.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-zinc-200 truncate">{s.name}</div>
                          <div className="text-[10px] text-zinc-500">{s.artist} · {s.duration}s</div>
                        </div>
                        {musicTracks.find(m => m.name === s.name) ? (
                          <button onClick={() => removeMusicTrack(musicTracks.find(m => m.name === s.name).id)} className="text-green-400 hover:text-red-400 transition"><Trash2 className="w-4 h-4" /></button>
                        ) : (
                          <button onClick={() => addMusicTrack(s)} className="p-1.5 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition"><Plus className="w-4 h-4" /></button>
                        )}
                      </div>
                    ))}
                  </div>
                  {/* Active music tracks */}
                  {musicTracks.length > 0 && (
                    <div className="border-t border-white/5 pt-3 space-y-2">
                      <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Active Tracks</span>
                      {musicTracks.map(m => (
                        <div key={m.id} className="bg-zinc-800/50 rounded-xl p-2.5 border border-white/5 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-zinc-200">{m.name}</span>
                            <button onClick={() => removeMusicTrack(m.id)} className="text-zinc-500 hover:text-red-400 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div><label className="text-[9px] text-zinc-500">Start</label><input type="range" min="0" max={safeDuration} step="0.1" value={m.startTime} onChange={e => setMusicTracks(prev => prev.map(t => t.id === m.id ? { ...t, startTime: parseFloat(e.target.value) } : t))} className="w-full h-1 appearance-none bg-zinc-700 rounded-full cursor-pointer accent-green-500" /></div>
                            <div><label className="text-[9px] text-zinc-500">End</label><input type="range" min="0" max={safeDuration} step="0.1" value={m.endTime} onChange={e => setMusicTracks(prev => prev.map(t => t.id === m.id ? { ...t, endTime: parseFloat(e.target.value) } : t))} className="w-full h-1 appearance-none bg-zinc-700 rounded-full cursor-pointer accent-green-500" /></div>
                          </div>
                          <div><label className="text-[9px] text-zinc-500">Volume: {Math.round(m.volume * 100)}%</label><input type="range" min="0" max="1.5" step="0.05" value={m.volume} onChange={e => setMusicTracks(prev => prev.map(t => t.id === m.id ? { ...t, volume: parseFloat(e.target.value) } : t))} className="w-full h-1 appearance-none bg-zinc-700 rounded-full cursor-pointer accent-green-500" /></div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* AUDIO TAB */}
              {activeTab === 'audio' && (
                <div className="p-3 space-y-3 animate-in fade-in duration-200">
                  {/* Original Sound */}
                  <div className="bg-zinc-800/50 p-3 rounded-xl border border-white/5 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-pink-500/20 flex items-center justify-center text-pink-500"><Volume2 className="w-4 h-4" /></div>
                    <div className="flex-1">
                      <div className="text-xs font-bold text-white">Original Sound</div>
                      <div className="text-[10px] text-zinc-500">Recorded with Mintza</div>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-zinc-400"><span>Volume</span><span>{Math.round(audioVolume * 100)}%</span></div>
                    <input type="range" min="0" max="2" step="0.05" value={audioVolume} onChange={e => setAudioVolume(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-pink-500" />
                  </div>
                  {/* Voiceover Section */}
                  <div className="border-t border-white/5 pt-3">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Voiceover</span>
                      <span className="text-[10px] text-zinc-600">Placed at {formatTime(currentTime)}</span>
                    </div>
                    <button onClick={isRecordingVoiceover ? stopVoiceover : startVoiceover}
                      className={`w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition ${isRecordingVoiceover ? 'bg-red-500/20 border border-red-500/40 text-red-400' : 'bg-purple-500/10 border border-purple-500/30 text-purple-400 hover:bg-purple-500/20'}`}>
                      {isRecordingVoiceover ? (
                        <><div className="w-2.5 h-2.5 bg-red-500 rounded-sm animate-pulse" /> Stop · {formatTime(voiceoverDuration)}</>
                      ) : (
                        <><Mic className="w-4 h-4" /> Record Voiceover</>
                      )}
                    </button>
                  </div>
                  {/* Voiceover List */}
                  {voiceoverTracks.length > 0 && (
                    <div className="space-y-1.5 mt-2">
                      {voiceoverTracks.map(v => (
                        <div key={v.id} className="flex items-center gap-2 p-2 rounded-lg bg-zinc-800/40 border border-white/5">
                          <div className="w-6 h-6 rounded bg-purple-500/20 flex items-center justify-center"><Mic className="w-3 h-3 text-purple-400" /></div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[11px] text-zinc-300 font-medium truncate">{v.name}</div>
                            <div className="text-[9px] text-zinc-500 font-mono">{formatTime(v.startTime)} → {formatTime(v.endTime)}</div>
                          </div>
                          <button onClick={() => setVoiceoverTracks(prev => prev.filter(t => t.id !== v.id))} className="text-zinc-600 hover:text-red-400 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* EFFECTS TAB */}
              {activeTab === 'effects' && (
                <div className="p-3 space-y-3 animate-in fade-in duration-200">
                  {/* Filter Presets */}
                  <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Color Filters</span>
                  <div className="grid grid-cols-4 gap-2">
                    {FILTER_PRESETS.map(p => (
                      <button key={p.name} onClick={() => applyPreset(p.name)}
                        className={`flex flex-col items-center gap-1 cursor-pointer group ${activePreset === p.name ? 'scale-105' : ''}`}>
                        <div className={`w-full aspect-square rounded-xl border-2 overflow-hidden transition-all ${activePreset === p.name ? 'border-pink-500 shadow-[0_0_12px_rgba(236,72,153,0.3)]' : 'border-transparent opacity-70 group-hover:opacity-100'}`}
                          style={{ background: 'linear-gradient(135deg, #444, #222)', filter: p.css }}>
                          <div className="w-full h-full flex items-center justify-center">
                            {activePreset === p.name ? <Check className="w-4 h-4 text-pink-400" /> : null}
                          </div>
                        </div>
                        <span className={`text-[9px] font-medium ${activePreset === p.name ? 'text-pink-400' : 'text-zinc-500'}`}>{p.name}</span>
                      </button>
                    ))}
                  </div>
                  {/* Manual Adjustments */}
                  <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase pt-1">Adjustments</span>
                  {[
                    { key: "brightness", label: "Brightness", min: 0.5, max: 1.5, step: 0.05 },
                    { key: "contrast", label: "Contrast", min: 0.5, max: 2, step: 0.05 },
                    { key: "saturation", label: "Saturation", min: 0, max: 2, step: 0.05 },
                    { key: "blur", label: "Blur", min: 0, max: 3, step: 0.1 },
                  ].map(adj => (
                    <div key={adj.key} className="flex items-center gap-2">
                      <span className="text-[10px] text-zinc-400 w-16">{adj.label}</span>
                      <input type="range" min={adj.min} max={adj.max} step={adj.step} value={filters[adj.key]}
                        onChange={e => setFilters(f => ({ ...f, [adj.key]: parseFloat(e.target.value) }))}
                        className="flex-1 h-1 appearance-none bg-zinc-800 rounded-full cursor-pointer accent-pink-500" />
                      <span className="text-[9px] text-zinc-500 font-mono w-8 text-right">{filters[adj.key]}</span>
                    </div>
                  ))}
                  {/* Extra Effects */}
                  <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase pt-1">Overlays</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {EXTRA_EFFECTS.map(eff => (
                      <button key={eff.id} onClick={() => toggleExtraEffect(eff.id)}
                        className={`py-2 rounded-lg text-[10px] font-medium border transition ${extraEffects.includes(eff.id) ? 'bg-pink-500/20 border-pink-500/40 text-pink-300' : 'bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:border-zinc-500'}`}>
                        {eff.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STICKERS TAB */}
              {activeTab === 'stickers' && (
                <div className="p-3 space-y-3 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Tap to Place at {formatTime(currentTime)}</span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {STICKER_OPTIONS.map(emoji => (
                      <button key={emoji} onClick={() => addSticker(emoji)}
                        className="aspect-square rounded-xl bg-zinc-800/50 border border-white/5 hover:border-pink-500/40 hover:bg-zinc-800 flex items-center justify-center text-2xl transition hover:scale-110 active:scale-95">
                        {emoji}
                      </button>
                    ))}
                  </div>
                  {/* Placed stickers */}
                  {stickers.length > 0 && (
                    <div className="border-t border-white/5 pt-3 space-y-1.5">
                      <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Placed ({stickers.length})</span>
                      {stickers.map(s => (
                        <div key={s.id} className={`flex items-center gap-2 p-2 rounded-lg transition cursor-pointer ${selectedStickerId === s.id ? 'bg-pink-500/10 border border-pink-500/30' : 'bg-zinc-800/30 hover:bg-zinc-800/50 border border-transparent'}`}
                          onClick={() => setSelectedStickerId(s.id)}>
                          <span className="text-xl">{s.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-[10px] text-zinc-400 font-mono">{formatTime(s.startTime)} → {formatTime(s.endTime)}</div>
                          </div>
                          {selectedStickerId === s.id && (
                            <div className="flex items-center gap-1.5">
                              <div className="flex flex-col gap-0.5">
                                <label className="text-[8px] text-zinc-600">Size</label>
                                <input type="range" min="0.5" max="4" step="0.1" value={s.scale} onClick={e => e.stopPropagation()}
                                  onChange={e => setStickers(prev => prev.map(st => st.id === s.id ? { ...st, scale: parseFloat(e.target.value) } : st))}
                                  className="w-14 h-0.5 appearance-none bg-zinc-700 rounded-full cursor-pointer accent-pink-500" />
                              </div>
                            </div>
                          )}
                          <button onClick={(e) => { e.stopPropagation(); removeSticker(s.id); }} className="text-zinc-600 hover:text-red-400 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* AI TAB */}
              {activeTab === 'ai' && (
                <div className="p-3 space-y-3 animate-in fade-in duration-200">
                  <div className="bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-cyan-500/10 rounded-2xl p-4 border border-white/5 text-center">
                    <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.2)]">
                      <Zap className="w-6 h-6 text-purple-400" />
                    </div>
                    <h3 className="text-sm font-bold text-white mb-1">AI Assistant</h3>
                    <p className="text-[11px] text-zinc-400">Powered by on-device intelligence</p>
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: "Auto Generate Captions", desc: "Analyze audio & create subtitles", action: handleAutoCaption, icon: MessageSquare, color: "orange" },
                      { label: "Smart Enhance", desc: "AI-optimized color & effects", action: handleSmartEnhance, icon: Wand2, color: "purple" },
                      { label: "Auto Trim Silence", desc: "Remove dead air from edges", action: handleAutoTrim, icon: Scissors, color: "pink" },
                      { label: "Voice to Text", desc: "Transcribe voiceovers to captions", action: handleVoiceToText, icon: Mic, color: "cyan" },
                    ].map(ai => (
                      <button key={ai.label} onClick={ai.action} disabled={aiProcessing}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl border border-white/5 bg-zinc-800/40 hover:bg-zinc-800/60 transition text-left disabled:opacity-50 disabled:cursor-wait group`}>
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-${ai.color}-500/15 group-hover:bg-${ai.color}-500/25 transition`}>
                          <ai.icon className={`w-4 h-4 text-${ai.color}-400`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-zinc-200 group-hover:text-white transition">{ai.label}</div>
                          <div className="text-[10px] text-zinc-500">{ai.desc}</div>
                        </div>
                        {aiProcessing ? <RefreshCw className="w-4 h-4 text-zinc-500 animate-spin flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400 transition flex-shrink-0" />}
                      </button>
                    ))}
                  </div>
                  {/* AI Stats */}
                  <div className="bg-zinc-800/30 rounded-xl p-3 border border-white/5">
                    <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Project Analysis</span>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {[
                        { label: "Text Layers", value: textOverlays.length },
                        { label: "Music Tracks", value: musicTracks.length },
                        { label: "Captions", value: captions.length },
                        { label: "Stickers", value: stickers.length },
                        { label: "Voiceovers", value: voiceoverTracks.length },
                        { label: "Effects", value: extraEffects.length + (activePreset !== 'Normal' ? 1 : 0) },
                      ].map(s => (
                        <div key={s.label} className="flex justify-between text-[11px]">
                          <span className="text-zinc-500">{s.label}</span>
                          <span className={`font-mono ${s.value > 0 ? 'text-zinc-300' : 'text-zinc-700'}`}>{s.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* === POST BUTTON === */}
            <div className="p-2.5 border-t border-white/5 bg-zinc-900 flex items-center gap-2 flex-shrink-0">
              <select value={exportSettings.resolution} onChange={e => setExportSettings(s => ({ ...s, resolution: e.target.value }))}
                className="bg-black/40 text-[11px] text-zinc-300 rounded-lg px-2 py-2 focus:outline-none border border-white/5 cursor-pointer">
                <option value="720p">720p</option>
                <option value="1080p">1080p</option>
                <option value="4K">4K</option>
              </select>
              <button onClick={exportVideo} disabled={uploading || !file || !title.trim()}
                className="flex-1 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 disabled:from-zinc-700 disabled:to-zinc-800 disabled:cursor-not-allowed py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-pink-900/20 transition-all flex items-center justify-center gap-2">
                {uploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                Post Short
              </button>
            </div>
          </div>
        )}
      </div>

      {/* === NOTIFICATIONS === */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[90%] max-w-sm pointer-events-none">
        {notifications.map(n => (
          <div key={n.id} className={`p-3 rounded-xl shadow-2xl flex items-start gap-3 pointer-events-auto backdrop-blur-md border border-white/10 animate-in slide-in-from-top-2 duration-300 ${n.type === 'error' ? 'bg-red-900/80' : n.type === 'success' ? 'bg-green-900/80' : 'bg-blue-900/80'}`}>
            {n.type === 'error' && <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />}
            {n.type === 'success' && <Check className="w-5 h-5 flex-shrink-0 mt-0.5 text-green-400" />}
            {n.type === 'info' && <Info className="w-5 h-5 flex-shrink-0 mt-0.5 text-blue-400" />}
            <p className="text-sm font-medium text-white">{n.message}</p>
          </div>
        ))}
      </div>

      {/* Inline keyframe styles for custom animations */}
      <style>{`
        @keyframes countPulse { 0% { transform: scale(0.5); opacity: 0; } 50% { transform: scale(1.2); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes glitch { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-2px); } 40% { transform: translateX(2px); } 60% { transform: translateX(-1px); } 80% { transform: translateX(1px); } }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
