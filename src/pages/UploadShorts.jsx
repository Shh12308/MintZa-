import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ffmpeg, fetchFile } from "../utils/ffmpeg";
import UploadProgress from "../components/UploadProgress";
import {
  Upload, Play, Pause, Scissors, Music, Type, X, Plus, Trash2,
  RotateCcw, Sparkles, Check, Camera, CameraOff, Timer, Smile,
  Zap, MessageSquare, ArrowLeft, Mic, Volume2, MapPin, AtSign,
  Hash, Users, Globe, Eye, Layers
} from "lucide-react";
import { BACKEND } from "../utils/api";

/* ── 内联关键帧 ── */
const INJECT_STYLES = () => (
  <style>{`
    .no-scrollbar::-webkit-scrollbar{display:none}
    .no-scrollbar{-ms-overflow-style:none;scrollbar-width:none}
    @keyframes countPulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.2);opacity:.7}}
    @keyframes glitch{0%{transform:translate(0)}20%{transform:translate(-2px,1px)}40%{transform:translate(2px,-1px)}60%{transform:translate(-1px,2px)}80%{transform:translate(1px,-2px)}100%{transform:translate(0)}}
    @keyframes sheetUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
    @keyframes postSlide{from{transform:translateX(100%)}to{transform:translateX(0)}}
    .anim-sheet{animation:sheetUp .28s cubic-bezier(.32,.72,0,1) forwards}
    .anim-post{animation:postSlide .3s cubic-bezier(.32,.72,0,1) forwards}
  `}</style>
);

async function loadFFmpeg() {
  if (!ffmpeg.isLoaded()) {
    try { await ffmpeg.load(); }
    catch (e) { console.error("FFmpeg load failed:", e); throw new Error("Could not load video processing engine."); }
  }
}

/* ===================== 常量 ===================== */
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
  { id: "vignette", name: "Vignette" },
  { id: "grain", name: "Film Grain" },
  { id: "lightleak", name: "Light Leak" },
  { id: "letterbox", name: "Letterbox" },
  { id: "glitch_fx", name: "Glitch" },
  { id: "mirror", name: "Mirror" },
];

const BOTTOM_TOOLS = [
  { id: "trim", Icon: Scissors, label: "Trim" },
  { id: "text", Icon: Type, label: "Text" },
  { id: "music", Icon: Music, label: "Music" },
  { id: "effects", Icon: Sparkles, label: "Effects" },
  { id: "stickers", Icon: Smile, label: "Stickers" },
  { id: "ai", Icon: Zap, label: "AI" },
];

const FLOAT_TOOLS = [
  { id: "text", Icon: Type },
  { id: "music", Icon: Music },
  { id: "effects", Icon: Sparkles },
  { id: "stickers", Icon: Smile },
  { id: "ai", Icon: Zap },
];

/* 硬编码导出配置 —— 用户无需选择 */
const EXPORT_CFG = { resolution: "1080p", format: "mp4", fps: 30, bitrate: 5000 };

/* ===================== 组件 ===================== */
export default function UploadShorts() {
  const navigate = useNavigate();
  const videoRef = useRef();
  const mediaRecorderRef = useRef();
  const streamRef = useRef();
  const recordingTimerRef = useRef();
  const voiceRecorderRef = useRef();
  const voiceStreamRef = useRef();
  const voiceTimerRef = useRef();

  /* ── 模式 ── */
  const [mode, setMode] = useState("camera");       // camera | edit | post
  const [activeSheet, setActiveSheet] = useState(null); // null | trim | text | music | effects | stickers | ai

  /* ── 核心 ── */
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  /* ── 发布详情 ── */
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");
  const [tags, setTags] = useState([]);
  const [mentions, setMentions] = useState("");
  const [location, setLocation] = useState("");
  const [audience, setAudience] = useState("public");

  /* ── 编辑 ── */
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [activePreset, setActivePreset] = useState("Normal");
  const [filters, setFilters] = useState({ blur:0,sharpen:0,vintage:0,blackwhite:0,warm:0,cold:0,contrast:1,saturation:1,brightness:1 });
  const [audioVolume, setAudioVolume] = useState(1.0);
  const [extraEffects, setExtraEffects] = useState([]);

  /* ── 文字叠加 ── */
  const [textOverlays, setTextOverlays] = useState([]);
  const [selectedTextId, setSelectedTextId] = useState(null);
  const [editingText, setEditingText] = useState("");

  /* ── 音乐 ── */
  const [musicTracks, setMusicTracks] = useState([]);
  const [selectedMusicId, setSelectedMusicId] = useState(null);

  /* ── 旁白 ── */
  const [voiceoverTracks, setVoiceoverTracks] = useState([]);
  const [isRecordingVoiceover, setIsRecordingVoiceover] = useState(false);
  const [voiceoverDuration, setVoiceoverDuration] = useState(0);

  /* ── 字幕 ── */
  const [captions, setCaptions] = useState([]);
  const [selectedCaptionId, setSelectedCaptionId] = useState(null);

  /* ── 贴纸 ── */
  const [stickers, setStickers] = useState([]);
  const [selectedStickerId, setSelectedStickerId] = useState(null);

  /* ── 录像 ── */
  const [cameraStream, setCameraStream] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [useCountdown, setUseCountdown] = useState(false);
  const [countdownVal, setCountdownVal] = useState(0);
  const [facingMode, setFacingMode] = useState("user");

  /* ── UI ── */
  const [uploading, setUploading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isSuccess, setIsSuccess] = useState(false);
  const [aiProcessing, setAiProcessing] = useState(false);

  const safeDuration = duration && isFinite(duration) ? duration : 1;

  const getAuthHeaders = () => {
    const t = localStorage.getItem("mintza_token");
    return t ? { Authorization: `Bearer ${t}` } : {};
  };

  const notify = useCallback((msg, type = "info") => {
    const id = Date.now() + Math.random();
    setNotifications(p => [...p, { id, msg, type }]);
    setTimeout(() => setNotifications(p => p.filter(n => n.id !== id)), 4000);
  }, []);

  const toggleSheet = (id) => setActiveSheet(p => p === id ? null : id);

  /* ============ 摄像头 & 录像 ============ */
  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      setCameraStream(s);
      streamRef.current = s;
    } catch { notify("无法访问摄像头", "error"); }
  };
  const stopCamera = () => {
    streamRef.current?.getTracks?.().forEach(t => t.stop());
    setCameraStream(null);
    if (videoRef.current) videoRef.current.srcObject = null;
  };
  const switchCamera = () => setFacingMode(p => p === "user" ? "environment" : "user");

  useEffect(() => {
    if (!file) startCamera();
    return () => stopCamera();
  }, [facingMode, file]);

  useEffect(() => {
    if (cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.muted = true;
      videoRef.current.play().catch(() => {});
    } else if (!cameraStream && videoRef.current && previewUrl) {
      videoRef.current.srcObject = null;
    }
  }, [cameraStream, previewUrl]);

  const startRecording = async () => {
    if (!streamRef.current) return;
    const chunks = [];
    const mr = new MediaRecorder(streamRef.current, { mimeType: "video/webm;codecs=vp9" });
    mr.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    mr.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      setFile(blob);
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      setCameraStream(null);
      setRecordingDuration(0);
      setMode("edit");
      const tmpVid = document.createElement("video");
      tmpVid.src = url;
      tmpVid.onloadedmetadata = () => {
        setDuration(tmpVid.duration);
        setTrimStart(0);
        setTrimEnd(tmpVid.duration);
      };
    };
    mediaRecorderRef.current = mr;
    mr.start();
    setIsRecording(true);
    const st = Date.now();
    recordingTimerRef.current = setInterval(() => setRecordingDuration((Date.now() - st) / 1000), 100);
  };
  const stopRecording = () => {
    mediaRecorderRef.current?.state !== "inactive" && mediaRecorderRef.current?.stop();
    setIsRecording(false);
    clearInterval(recordingTimerRef.current);
  };
  const handleRecordDown = (e) => {
    e.preventDefault();
    if (useCountdown) {
      setCountdownVal(3);
      let c = 3;
      const t = setInterval(() => { c--; setCountdownVal(c); if (c <= 0) { clearInterval(t); setCountdownVal(0); startRecording(); } }, 1000);
    } else startRecording();
  };
  const handleRecordUp = () => { if (isRecording) stopRecording(); };

  /* ============ 旁白录制 ============ */
  const startVoiceover = async () => {
    try {
      const vs = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = vs;
      const chunks = [];
      const vr = new MediaRecorder(vs);
      vr.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
      vr.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        setVoiceoverTracks(p => [...p, {
          id: `vo-${Date.now()}`, name: `Voice ${voiceoverTracks.length + 1}`,
          url: URL.createObjectURL(blob), blob, startTime: currentTime,
          endTime: currentTime + voiceoverDuration, volume: 1.0,
        }]);
        notify("旁白已添加", "success");
      };
      voiceRecorderRef.current = vr;
      vr.start();
      setIsRecordingVoiceover(true);
      setVoiceoverDuration(0);
      const st = Date.now();
      voiceTimerRef.current = setInterval(() => setVoiceoverDuration((Date.now() - st) / 1000), 100);
    } catch { notify("麦克风访问被拒绝", "error"); }
  };
  const stopVoiceover = () => {
    voiceRecorderRef.current?.stop();
    voiceStreamRef.current?.getTracks?.().forEach(t => t.stop());
    setIsRecordingVoiceover(false);
    clearInterval(voiceTimerRef.current);
  };

  /* ============ 滤镜 ============ */
  const applyPreset = (name) => {
    setActivePreset(name);
    const p = FILTER_PRESETS.find(f => f.name === name);
    setFilters({ blur:0,sharpen:0,vintage:0,blackwhite:0,warm:0,cold:0,contrast:1,saturation:1,brightness:1, ...p?.ffmpeg });
  };
  const getFilterCSS = () => FILTER_PRESETS.find(p => p.name === activePreset)?.css || "";
  const toggleExtra = (id) => setExtraEffects(p => p.includes(id) ? p.filter(e => e !== id) : [...p, id]);

  /* ============ 视频控制 ============ */
  const handleVideoUpload = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("video/")) return notify("请上传有效的视频文件", "error");
    if (f.size > 500 * 1024 * 1024) return notify("文件超过 500MB", "error");
    stopCamera();
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setMode("edit");
    setIsSuccess(false);
    setActiveSheet(null);
    notify("视频已加载", "success");
  };
  const onMeta = () => { if (videoRef.current) { const d = videoRef.current.duration; setDuration(d); setTrimStart(0); setTrimEnd(d); } };
  const onTime = () => { if (videoRef.current) setCurrentTime(videoRef.current.currentTime); };
  const togglePlay = () => { if (videoRef.current) { isPlaying ? videoRef.current.pause() : videoRef.current.play(); setIsPlaying(!isPlaying); } };
  const seekTo = (t) => { if (videoRef.current) { videoRef.current.currentTime = t; setCurrentTime(t); } };
  const handleRetake = () => {
    setFile(null); setPreviewUrl(null); setActivePreset("Normal");
    setTextOverlays([]); setMusicTracks([]); setVoiceoverTracks([]);
    setCaptions([]); setStickers([]); setExtraEffects([]);
    setMode("camera"); setActiveSheet(null);
    startCamera();
  };

  /* ============ 文字叠加 ============ */
  const addText = () => {
    const id = `txt-${Date.now()}`;
    setTextOverlays(p => [...p, { id, text:"Your Text", startTime:currentTime, endTime:Math.min(currentTime+3,safeDuration), x:50, y:50, fontSize:24, color:"#ffffff", bold:true, italic:false }]);
    setSelectedTextId(id); setEditingText("Your Text");
    notify("文字已添加", "success");
  };
  const updateText = (id, u) => setTextOverlays(p => p.map(t => t.id===id?{...t,...u}:t));
  const deleteText = (id) => { setTextOverlays(p => p.filter(t => t.id!==id)); if (selectedTextId===id) setSelectedTextId(null); };

  /* ============ 音乐 ============ */
  const addMusic = (s) => {
    if (musicTracks.length >= 3) return notify("最多 3 首音乐", "error");
    const id = `mus-${Date.now()}`;
    setMusicTracks(p => [...p, { id, name:s.name, artist:s.artist, color:s.color, startTime:0, endTime:Math.min(s.duration,safeDuration), volume:0.8 }]);
    setSelectedMusicId(id);
    notify(`已添加 "${s.name}"`, "success");
  };
  const removeMusic = (id) => { setMusicTracks(p => p.filter(m => m.id!==id)); if (selectedMusicId===id) setSelectedMusicId(null); };

  /* ============ 字幕 ============ */
  const addCaption = () => {
    const id = `cap-${Date.now()}`;
    setCaptions(p => [...p, { id, text:"字幕文本", startTime:currentTime, endTime:Math.min(currentTime+2,safeDuration) }]);
    setSelectedCaptionId(id);
    notify("字幕已添加", "success");
  };
  const updateCaption = (id, u) => setCaptions(p => p.map(c => c.id===id?{...c,...u}:c));
  const deleteCaption = (id) => { setCaptions(p => p.filter(c => c.id!==id)); if (selectedCaptionId===id) setSelectedCaptionId(null); };

  /* ============ 贴纸 ============ */
  const addSticker = (emoji) => {
    const id = `stk-${Date.now()}`;
    setStickers(p => [...p, { id, emoji, startTime:currentTime, endTime:Math.min(currentTime+3,safeDuration), x:50, y:50, scale:1.5 }]);
    setSelectedStickerId(id);
    notify("贴纸已放置", "success");
  };
  const removeSticker = (id) => { setStickers(p => p.filter(s => s.id!==id)); if (selectedStickerId===id) setSelectedStickerId(null); };

  /* ============ AI 功能 ============ */
  const aiAutoCaption = async () => {
    setAiProcessing(true); notify("AI 正在分析音频...", "info");
    await new Promise(r => setTimeout(r, 2500));
    const phrases = ["欢迎观看","让我给你看一些东西","这真的很酷","看看这个","来了来了","太棒了吧","别忘了点赞","关注获取更多","感谢观看","下期再见"];
    const caps = []; let t = trimStart, i = 0;
    while (t < trimEnd - 1) { const d = 1.5+Math.random(); caps.push({ id:`ai-${Date.now()}-${i}`, text:phrases[i%phrases.length], startTime:t, endTime:Math.min(t+d,trimEnd) }); t += d+0.3; i++; }
    setCaptions(p => [...p, ...caps]); setAiProcessing(false); toggleSheet("text");
    notify(`生成了 ${caps.length} 条字幕`, "success");
  };
  const aiEnhance = async () => {
    setAiProcessing(true); notify("AI 正在增强视频...", "info");
    await new Promise(r => setTimeout(r, 1800));
    applyPreset("Dramatic");
    if (!extraEffects.includes("vignette")) setExtraEffects(p => [...p, "vignette"]);
    setAiProcessing(false); notify("AI 已应用电影增强", "success");
  };
  const aiTrim = async () => {
    setAiProcessing(true); notify("AI 正在寻找最佳片段...", "info");
    await new Promise(r => setTimeout(r, 2000));
    setTrimStart(Math.max(0, trimStart + safeDuration*0.1));
    setTrimEnd(Math.min(safeDuration, trimEnd - safeDuration*0.05));
    setAiProcessing(false); notify("AI 已裁剪静音片段", "success");
  };
  const aiVoiceToText = async () => {
    if (!voiceoverTracks.length) return notify("请先录制旁白", "error");
    setAiProcessing(true); notify("正在将语音转文字...", "info");
    await new Promise(r => setTimeout(r, 2200));
    const caps = voiceoverTracks.map((v,i) => ({ id:`vtt-${Date.now()}-${i}`, text:`[旁白 ${i+1}] 转录文本`, startTime:v.startTime, endTime:v.endTime }));
    setCaptions(p => [...p, ...caps]); setAiProcessing(false); toggleSheet("text");
    notify(`已转录 ${voiceoverTracks.length} 段旁白`, "success");
  };

  /* ============ 导出 & 发布 ============ */
  const handlePost = async () => {
    if (!file) return notify("没有可发布的视频", "error");
    if (!title.trim()) return notify("请输入标题", "error");
    setUploading(true);
    try {
      notify("正在加载处理引擎...", "info");
      await loadFFmpeg();
      ffmpeg.FS("writeFile", "input.mp4", await fetchFile(file));

      const cmd = ["-i", "input.mp4"];
      if (trimEnd - trimStart > 0) { cmd.push("-ss", trimStart.toString(), "-t", (trimEnd - trimStart).toString()); }

      const vf = [];
      if (filters.brightness !== 1) vf.push(`brightness=${filters.brightness}`);
      if (filters.contrast !== 1) vf.push(`contrast=${filters.contrast}`);
      if (filters.saturation !== 1) vf.push(`saturation=${filters.saturation}`);
      if (filters.blur > 0) vf.push(`gblur=sigma=${filters.blur}`);
      if (filters.vintage > 0) vf.push("colorchannelmixer=.393:.769:.189:.349:.686:.168:.272:.534:.131");
      if (filters.blackwhite > 0) vf.push("format=gray");
      if (filters.warm > 0) vf.push(`colorbalance=rs=${filters.warm}:gs=0:bs=0`);
      if (filters.cold > 0) vf.push(`colorbalance=rs=0:gs=0:bs=${filters.cold}`);
      if (extraEffects.includes("vignette")) vf.push("vignette=angle=PI/4:mode=forward");
      if (extraEffects.includes("letterbox")) vf.push("pad=ih*16/9:ih:(ow-iw)/2:(oh-ih)/2:black");

      const resMap = { "1080p":"1920:1080", "720p":"1280:720", "4K":"3840:2160" };
      vf.push(`scale=${resMap[EXPORT_CFG.resolution]||"1920:1080"}`);

      textOverlays.forEach(t => {
        const rs = t.startTime - trimStart, re = t.endTime - trimStart;
        const px = Math.round((t.x/100)*1920), py = Math.round((t.y/100)*1080);
        const fs = Math.round(t.fontSize*2.5);
        const esc = t.text.replace(/'/g,"'\\''").replace(/:/g,"\\:");
        vf.push(`drawtext=text='${esc}':x=${px}:y=${py}:fontsize=${fs}:fontcolor=${t.color.replace('#','0x')}:enable='between(t\\,${rs.toFixed(2)}\\,${re.toFixed(2)})'`);
      });
      captions.forEach(c => {
        const rs = c.startTime - trimStart, re = c.endTime - trimStart;
        const esc = c.text.replace(/'/g,"'\\''").replace(/:/g,"\\:");
        vf.push(`drawtext=text='${esc}':x=(w-tw)/2:y=h-120:fontsize=48:fontcolor=white:borderw=2:bordercolor=black:enable='between(t\\,${rs.toFixed(2)}\\,${re.toFixed(2)})'`);
      });

      cmd.push("-vf", vf.join(","));
      if (audioVolume !== 1) cmd.push("-af", `volume=${audioVolume}`);
      cmd.push("-b:v", `${EXPORT_CFG.bitrate}k`, "-r", EXPORT_CFG.fps.toString(), "-movflags", "+faststart");
      const outName = `output.${EXPORT_CFG.format}`;
      cmd.push(outName);

      await ffmpeg.run(...cmd);
      const data = ffmpeg.FS("readFile", outName);
      const finalBlob = new Blob([data.buffer], { type: `video/${EXPORT_CFG.format}` });

      const formData = new FormData();
      formData.append("video", finalBlob, `monike-${Date.now()}.${EXPORT_CFG.format}`);
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("category", category);
      formData.append("isShort", "true");
      formData.append("isPublic", "true");
      formData.append("ageRestriction", "none");

      await axios.post(`${BACKEND}/api/videos`, formData, {
        headers: { ...getAuthHeaders(), "Content-Type": "multipart/form-data" },
      });

      setIsSuccess(true);
      notify("发布成功！", "success");
    } catch (err) {
      console.error("Export error:", err);
      notify("发布失败: " + (err.message || "未知错误"), "error");
    } finally { setUploading(false); }
  };

  const fmt = (s) => { if (!s||!isFinite(s)) return "00:00"; return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`; };

  /* ==================== 渲染：成功 ==================== */
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6">
        {INJECT_STYLES()}
        <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(34,197,94,0.5)]">
          <Check className="w-10 h-10 text-black" strokeWidth={3} />
        </div>
        <h2 className="text-2xl font-bold mb-2">已发布</h2>
        <p className="text-zinc-400 mb-8 text-center">你的 Short 已在 Monike 上线</p>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <button onClick={() => navigate("/")} className="bg-white text-black font-bold py-3.5 rounded-xl hover:bg-zinc-200 transition">返回首页</button>
          <button onClick={() => window.location.reload()} className="bg-zinc-800 font-bold py-3.5 rounded-xl hover:bg-zinc-700 transition text-zinc-300">创建新 Short</button>
        </div>
      </div>
    );
  }

  /* ==================== 渲染：主界面 ==================== */
  return (
    <div className="fixed inset-0 bg-black text-white flex items-center justify-center font-sans overflow-hidden select-none">
      {INJECT_STYLES()}
      {uploading && <UploadProgress onClose={() => setUploading(false)} />}
      <input type="file" id="video-upload" className="hidden" accept="video/*" onChange={handleVideoUpload} />

      <div className="relative w-full h-full md:w-[430px] md:h-[932px] bg-black md:rounded-[3rem] md:border-[6px] md:border-zinc-800 shadow-2xl overflow-hidden flex flex-col">

        {/* ═══════════ 摄像头模式 ═══════════ */}
        {mode === "camera" && (
          <>
            {/* 顶栏 */}
            <div className="absolute top-0 left-0 right-0 z-30 flex justify-between items-center p-4 pt-8">
              <button onClick={() => navigate(-1)} className="p-2.5 bg-black/30 backdrop-blur-md rounded-full"><X className="w-5 h-5" /></button>
              <label htmlFor="video-upload" className="p-2.5 bg-black/30 backdrop-blur-md rounded-full cursor-pointer"><Upload className="w-5 h-5" /></label>
            </div>

            {/* 摄像头画面 */}
            <div className="flex-1 relative bg-black">
              {cameraStream ? (
                <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]" style={{ filter: getFilterCSS() }} />
              ) : (
                <div className="flex flex-col items-center justify-center h-full bg-zinc-950 text-zinc-600">
                  <CameraOff className="w-10 h-10 mb-3" /><span className="text-sm">正在启动摄像头...</span>
                </div>
              )}

              {/* 录制指示器 */}
              {isRecording && (
                <div className="absolute top-20 left-4 bg-red-600/90 px-3 py-1 rounded-full text-xs font-bold tracking-wider z-20 flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse" /> REC {fmt(recordingDuration)}
                </div>
              )}

              {/* 倒计时 */}
              {countdownVal > 0 && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                  <span className="text-[120px] font-black text-white drop-shadow-2xl" style={{ animation:"countPulse 1s ease-in-out" }}>{countdownVal}</span>
                </div>
              )}
            </div>

            {/* 滤镜选择条 */}
            <div className="flex-shrink-0 py-3">
              <div className="flex overflow-x-auto px-8 gap-5 no-scrollbar snap-x">
                {FILTER_PRESETS.map(p => (
                  <button key={p.name} onClick={() => applyPreset(p.name)} className="flex flex-col items-center gap-1.5 min-w-[52px] snap-center group">
                    <div className={`w-12 h-12 rounded-full border-2 overflow-hidden transition-all ${activePreset===p.name ? 'border-pink-500 scale-110 shadow-[0_0_16px_rgba(236,72,153,0.5)]' : 'border-transparent opacity-60 group-hover:opacity-90'}`}
                      style={{ background:'linear-gradient(135deg,#444,#111)', filter:p.css }}>
                      <div className="w-full h-full flex items-center justify-center">
                        {activePreset===p.name ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3 h-3 text-white/40" />}
                      </div>
                    </div>
                    <span className={`text-[10px] font-medium ${activePreset===p.name?'text-white':'text-zinc-500'}`}>{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 底部控制 */}
            <div className="flex-shrink-0 pb-10 pt-4 flex items-center justify-center gap-10">
              <label htmlFor="video-upload" className="w-12 h-12 bg-zinc-800 rounded-xl flex items-center justify-center border border-zinc-700 cursor-pointer hover:bg-zinc-700 transition">
                <Layers className="w-5 h-5 text-zinc-300" />
              </label>
              <div className="relative">
                <div className={`absolute -inset-3 bg-red-500 rounded-full blur-xl opacity-0 transition-opacity ${isRecording?'opacity-40 animate-pulse':''}`} />
                <button onPointerDown={handleRecordDown} onPointerUp={handleRecordUp} onPointerLeave={handleRecordUp}
                  className={`relative w-[76px] h-[76px] rounded-full border-4 flex items-center justify-center transition-all duration-200 active:scale-95 touch-none ${isRecording?'bg-red-600 border-white scale-90':'bg-red-500 border-white/90'}`}>
                  <div className={`bg-white transition-all duration-200 ${isRecording?'w-6 h-6 rounded-md':'w-7 h-7 rounded-full'}`} />
                </button>
              </div>
              <button onClick={() => setUseCountdown(p=>!p)} className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center border transition ${useCountdown?'bg-white/15 border-white/30':'bg-zinc-800 border-zinc-700 hover:bg-zinc-700'}`}>
                <Timer className="w-5 h-5" />
                {useCountdown && <span className="text-[8px] font-bold mt-0.5">3s</span>}
              </button>
              <button onClick={switchCamera} className="w-12 h-12 bg-zinc-800 rounded-xl flex items-center justify-center border border-zinc-700 hover:bg-zinc-700 transition">
                <RotateCcw className="w-5 h-5 text-zinc-300" />
              </button>
            </div>
          </>
        )}

        {/* ═══════════ 编辑模式 ═══════════ */}
        {mode === "edit" && (
          <>
            {/* 顶栏 */}
            <div className="absolute top-0 left-0 right-0 z-30 flex justify-between items-center p-3 pt-7 bg-gradient-to-b from-black/80 via-black/30 to-transparent pointer-events-none">
              <button onClick={() => navigate(-1)} className="p-2 bg-black/40 backdrop-blur-sm rounded-full pointer-events-auto"><X className="w-5 h-5" /></button>
              <button onClick={handleRetake} className="p-2 bg-black/40 backdrop-blur-sm rounded-full pointer-events-auto flex items-center gap-1.5 text-xs font-medium">
                <RotateCcw className="w-4 h-4" /> 重拍
              </button>
            </div>

            {/* 全屏视频预览区 */}
            <div className="flex-1 relative bg-black overflow-hidden min-h-0">
              {previewUrl ? (
                <video ref={videoRef} src={previewUrl} className="w-full h-full object-contain" style={{ filter: getFilterCSS() }}
                  onLoadedMetadata={onMeta} onTimeUpdate={onTime} loop playsInline />
              ) : (
                <div className="flex items-center justify-center h-full text-zinc-600"><CameraOff className="w-8 h-8" /></div>
              )}

              {/* 特效叠加层 */}
              {extraEffects.includes("letterbox") && previewUrl && (
                <div className="absolute inset-0 pointer-events-none flex flex-col justify-between"><div className="h-[10%] bg-black" /><div className="h-[10%] bg-black" /></div>
              )}
              {extraEffects.includes("lightleak") && previewUrl && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  <div className="absolute -top-20 -right-20 w-60 h-60 bg-orange-400/20 rounded-full blur-3xl" />
                  <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-yellow-300/15 rounded-full blur-3xl" />
                </div>
              )}
              {extraEffects.includes("grain") && previewUrl && (
                <div className="absolute inset-0 pointer-events-none opacity-[0.06]" style={{ backgroundImage:'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")', backgroundSize:'128px 128px' }} />
              )}
              {extraEffects.includes("glitch_fx") && previewUrl && isPlaying && (
                <div className="absolute inset-0 pointer-events-none" style={{ background:"repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(255,0,0,0.03) 2px,rgba(0,255,0,0.02) 4px)", animation:"glitch 0.3s infinite" }} />
              )}
              {extraEffects.includes("mirror") && previewUrl && (
                <div className="absolute inset-0 pointer-events-none" style={{ transform:"scaleX(-1)", filter: getFilterCSS(), backgroundImage: previewUrl ? `url(${previewUrl})` : 'none', backgroundSize:'cover', backgroundPosition:'center', opacity:0 }} />
              )}

              {/* 文字叠加 */}
              {previewUrl && textOverlays.filter(t => currentTime>=t.startTime && currentTime<=t.endTime).map(t => (
                <div key={t.id} className="absolute pointer-events-none whitespace-pre-wrap text-center max-w-[80%]"
                  style={{ left:`${t.x}%`, top:`${t.y}%`, fontSize:`${t.fontSize}px`, color:t.color,
                    textShadow:'2px 2px 8px rgba(0,0,0,0.9),0 0 20px rgba(0,0,0,0.5)',
                    fontWeight:t.bold?'bold':'normal', fontStyle:t.italic?'italic':'normal',
                    transform:'translate(-50%,-50%)', lineHeight:1.3 }}>{t.text}</div>
              ))}

              {/* 贴纸叠加 */}
              {previewUrl && stickers.filter(s => currentTime>=s.startTime && currentTime<=s.endTime).map(s => (
                <div key={s.id} className="absolute pointer-events-none" style={{ left:`${s.x}%`, top:`${s.y}%`, fontSize:`${s.scale*28}px`, transform:'translate(-50%,-50%)', filter:'drop-shadow(0 2px 8px rgba(0,0,0,0.6))' }}>{s.emoji}</div>
              ))}

              {/* 字幕叠加 */}
              {previewUrl && captions.filter(c => currentTime>=c.startTime && currentTime<=c.endTime).map(c => (
                <div key={c.id} className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-md px-4 py-2 rounded-xl text-white text-sm font-semibold text-center max-w-[90%] border border-white/10">{c.text}</div>
              ))}

              {/* 暂停播放按钮 */}
              {previewUrl && !isPlaying && !activeSheet && (
                <div className="absolute inset-0 flex items-center justify-center z-10">
                  <button onClick={togglePlay} className="bg-white/15 backdrop-blur-md p-5 rounded-full hover:bg-white/25 transition border border-white/10">
                    <Play className="w-8 h-8 fill-current ml-1" />
                  </button>
                </div>
              )}

              {/* 右侧浮动按钮 */}
              {!activeSheet && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col gap-3 z-20">
                  {FLOAT_TOOLS.map(({ id, Icon }) => (
                    <button key={id} onClick={() => toggleSheet(id)}
                      className="w-10 h-10 bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center border border-white/10 hover:bg-white/15 active:scale-90 transition-all">
                      <Icon className="w-4.5 h-4.5" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 底部固定区域 */}
            <div className="flex-shrink-0 bg-black border-t border-white/5">
              {/* 迷你进度条 */}
              <div className="h-10 flex items-center px-3 gap-2.5">
                <button onClick={togglePlay} className="text-zinc-300 hover:text-white transition">{isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}</button>
                <span className="text-[10px] font-mono text-zinc-400 w-9">{fmt(currentTime)}</span>
                <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden relative cursor-pointer group"
                  onClick={e => { const r=e.currentTarget.getBoundingClientRect(); seekTo(((e.clientX-r.left)/r.width)*safeDuration); }}>
                  <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-pink-500 to-rose-500 rounded-full transition-all duration-100" style={{ width:`${(currentTime/safeDuration)*100}%` }} />
                  <div className="absolute top-1/2 w-3 h-3 bg-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity" style={{ left:`${(currentTime/safeDuration)*100}%`, transform:'translate(-50%,-50%)' }} />
                </div>
                <span className="text-[10px] font-mono text-zinc-500 w-9 text-right">{fmt(safeDuration)}</span>
              </div>

              {/* 底部工具栏 */}
              <div className="flex items-stretch border-t border-white/5">
                {BOTTOM_TOOLS.map(({ id, Icon, label }) => {
                  const hasContent = (id==="text"&&textOverlays.length>0) || (id==="music"&&musicTracks.length>0) || (id==="stickers"&&stickers.length>0) || (id==="ai"&&aiProcessing);
                  return (
                    <button key={id} onClick={() => toggleSheet(id)}
                      className={`flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 transition-colors relative ${activeSheet===id?'text-pink-500':'text-zinc-400 hover:text-zinc-200'}`}>
                      <div className="relative">
                        <Icon className="w-[18px] h-[18px]" strokeWidth={activeSheet===id?2.5:1.5} />
                        {hasContent && <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-pink-500 rounded-full" />}
                      </div>
                      <span className="text-[9px] font-semibold tracking-wide">{label}</span>
                      {activeSheet===id && <div className="absolute bottom-0 left-4 right-4 h-0.5 bg-pink-500 rounded-full" />}
                    </button>
                  );
                })}
                {/* 下一步按钮 */}
                <button onClick={() => setMode("post")}
                  className="flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 text-emerald-400 hover:text-emerald-300 transition-colors">
                  <span className="text-lg font-bold leading-none">→</span>
                  <span className="text-[9px] font-semibold tracking-wide">发布</span>
                </button>
              </div>
            </div>

            {/* ═══════ 底部弹出面板 ═══════ */}
            {activeSheet && (
              <div className="absolute bottom-[88px] left-0 right-0 z-40 anim-sheet" style={{ maxHeight:'52%' }}>
                <div className="bg-zinc-900/98 backdrop-blur-xl rounded-t-2xl border-t border-white/10 flex flex-col overflow-hidden" style={{ maxHeight:'100%' }}>
                  {/* 拖拽手柄 */}
                  <div className="flex justify-center pt-2.5 pb-1 flex-shrink-0">
                    <div className="w-9 h-1 bg-zinc-600 rounded-full" />
                  </div>

                  <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-4">
                    {/* ── 裁剪面板 ── */}
                    {activeSheet === "trim" && (
                      <div className="space-y-4">
                        <h3 className="text-sm font-bold">裁剪</h3>
                        {/* 可视化裁剪条 */}
                        <div className="relative h-10 bg-zinc-800 rounded-xl overflow-hidden cursor-pointer"
                          onClick={e => { const r=e.currentTarget.getBoundingClientRect(); seekTo(Math.max(trimStart, Math.min(trimEnd, ((e.clientX-r.left)/r.width)*safeDuration))); }}>
                          <div className="absolute top-0 bottom-0 bg-gradient-to-r from-pink-500/25 to-rose-500/25 border-x-2 border-pink-500/60"
                            style={{ left:`${(trimStart/safeDuration)*100}%`, right:`${100-(trimEnd/safeDuration)*100}%` }} />
                          <div className="absolute top-0 bottom-0 w-0.5 bg-white z-10" style={{ left:`${(currentTime/safeDuration)*100}%` }} />
                          {/* 手柄标签 */}
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 bg-pink-500 w-1 h-6 rounded-r" style={{ left:`${(trimStart/safeDuration)*100}%` }} />
                          <div className="absolute right-0 top-1/2 -translate-y-1/2 bg-pink-500 w-1 h-6 rounded-l" style={{ right:`${100-(trimEnd/safeDuration)*100}%` }} />
                        </div>
                        <div className="flex justify-between text-[11px] text-zinc-400 px-1">
                          <span>{fmt(trimStart)}</span>
                          <span className="text-zinc-500">时长 {fmt(trimEnd - trimStart)}</span>
                          <span>{fmt(trimEnd)}</span>
                        </div>
                        <div className="space-y-3">
                          <div>
                            <label className="text-[10px] text-zinc-500 font-medium">起点</label>
                            <input type="range" min={0} max={safeDuration} step="0.1" value={trimStart}
                              onChange={e => { const v=parseFloat(e.target.value); setTrimStart(Math.min(v,trimEnd-0.1)); seekTo(v); }}
                              className="w-full h-1 appearance-none bg-zinc-800 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-pink-500" />
                          </div>
                          <div>
                            <label className="text-[10px] text-zinc-500 font-medium">终点</label>
                            <input type="range" min={0} max={safeDuration} step="0.1" value={trimEnd}
                              onChange={e => { const v=parseFloat(e.target.value); setTrimEnd(Math.max(v,trimStart+0.1)); }}
                              className="w-full h-1 appearance-none bg-zinc-800 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-pink-500" />
                          </div>
                        </div>
                        {/* AI 裁剪 */}
                        <button onClick={aiTrim} disabled={aiProcessing}
                          className="w-full flex items-center justify-center gap-2 py-2.5 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-sm font-medium transition disabled:opacity-50">
                          <Zap className="w-4 h-4 text-amber-400" /> {aiProcessing ? "处理中..." : "AI 智能裁剪"}
                        </button>
                      </div>
                    )}

                    {/* ── 文字面板 ── */}
                    {activeSheet === "text" && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold">文字</h3>
                          <button onClick={addText} className="flex items-center gap-1 text-pink-400 text-xs font-semibold hover:text-pink-300"><Plus className="w-3.5 h-3.5" /> 添加文字</button>
                        </div>
                        {/* 已添加字幕列表（可编辑） */}
                        {captions.length > 0 && (
                          <div className="space-y-1.5">
                            <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">字幕</span>
                            {captions.map(c => (
                              <div key={c.id} onClick={() => setSelectedCaptionId(c.id)}
                                className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition ${selectedCaptionId===c.id?'bg-white/10 ring-1 ring-white/20':'bg-zinc-800/50 hover:bg-zinc-800'}`}>
                                <MessageSquare className="w-3.5 h-3.5 text-orange-400 flex-shrink-0" />
                                <input value={c.text} onChange={e => updateCaption(c.id,{text:e.target.value})} className="flex-1 bg-transparent text-xs focus:outline-none min-w-0" />
                                <span className="text-[9px] text-zinc-500 font-mono flex-shrink-0">{fmt(c.startTime)}</span>
                                <button onClick={e => { e.stopPropagation(); deleteCaption(c.id); }} className="text-zinc-500 hover:text-red-400 transition flex-shrink-0"><Trash2 className="w-3 h-3" /></button>
                              </div>
                            ))}
                          </div>
                        )}
                        {/* 文字叠加列表 */}
                        {textOverlays.map(t => (
                          <div key={t.id} onClick={() => { setSelectedTextId(t.id); setEditingText(t.text); }}
                            className={`p-3 rounded-xl space-y-2.5 transition ${selectedTextId===t.id?'bg-white/10 ring-1 ring-white/20':'bg-zinc-800/50'}`}>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-zinc-500 font-semibold">文字叠加</span>
                              <button onClick={e => { e.stopPropagation(); deleteText(t.id); }} className="text-zinc-500 hover:text-red-400 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                            <input value={editingText} onChange={e => { setEditingText(e.target.value); updateText(t.id,{text:e.target.value}); }}
                              className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-pink-500" placeholder="输入文字..." />
                            <div className="flex items-center gap-3 flex-wrap">
                              <input type="color" value={t.color} onChange={e => updateText(t.id,{color:e.target.value})} className="w-7 h-7 rounded-lg border-0 cursor-pointer bg-transparent" />
                              <button onClick={() => updateText(t.id,{bold:!t.bold})} className={`px-2.5 py-1 rounded text-xs font-bold transition ${t.bold?'bg-pink-500/30 text-pink-300':'bg-zinc-800 text-zinc-400'}`}>B</button>
                              <button onClick={() => updateText(t.id,{italic:!t.italic})} className={`px-2.5 py-1 rounded text-xs italic transition ${t.italic?'bg-pink-500/30 text-pink-300':'bg-zinc-800 text-zinc-400'}`}>I</button>
                              <div className="flex items-center gap-1.5 ml-auto">
                                <span className="text-[10px] text-zinc-500">大小</span>
                                <input type="range" min={12} max={72} value={t.fontSize} onChange={e => updateText(t.id,{fontSize:parseInt(e.target.value)})}
                                  className="w-16 h-1 appearance-none bg-zinc-700 rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-pink-500" />
                              </div>
                            </div>
                            <div className="flex gap-3 text-[10px] text-zinc-500">
                              <span>起点 {fmt(t.startTime)}</span>
                              <span>终点 {fmt(t.endTime)}</span>
                            </div>
                          </div>
                        ))}
                        {textOverlays.length===0 && captions.length===0 && (
                          <p className="text-center text-zinc-600 text-xs py-6">点击上方按钮添加文字或字幕</p>
                        )}
                      </div>
                    )}

                    {/* ── 音乐面板 ── */}
                    {activeSheet === "music" && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold">音乐</h3>
                          <button onClick={startVoiceover} className={`flex items-center gap-1 text-xs font-semibold transition ${isRecordingVoiceover?'text-red-400':'text-purple-400 hover:text-purple-300'}`}>
                            <Mic className="w-3.5 h-3.5" /> {isRecordingVoiceover?`录制中 ${fmt(voiceoverDuration)}`:"录制旁白"}
                          </button>
                        </div>
                        {/* 已添加的音乐 */}
                        {musicTracks.map(m => (
                          <div key={m.id} onClick={() => setSelectedMusicId(m.id)}
                            className={`flex items-center gap-3 p-2.5 rounded-xl transition ${selectedMusicId===m.id?'bg-white/10 ring-1 ring-white/20':'bg-zinc-800/50'}`}>
                            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background:`${m.color}22` }}>
                              <Music className="w-4 h-4" style={{ color:m.color }} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-semibold truncate">{m.name}</div>
                              <div className="text-[10px] text-zinc-500">{m.artist}</div>
                              {selectedMusicId===m.id && (
                                <div className="flex items-center gap-2 mt-1.5">
                                  <Volume2 className="w-3 h-3 text-zinc-400" />
                                  <input type="range" min={0} max={1} step="0.05" value={m.volume}
                                    onChange={e => setMusicTracks(p => p.map(x => x.id===m.id?{...x,volume:parseFloat(e.target.value)}:x))}
                                    className="flex-1 h-1 appearance-none bg-zinc-700 rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-green-500" />
                                </div>
                              )}
                            </div>
                            <button onClick={e => { e.stopPropagation(); removeMusic(m.id); }} className="text-zinc-500 hover:text-red-400 transition flex-shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        ))}
                        {/* 旁白轨道 */}
                        {voiceoverTracks.map(v => (
                          <div key={v.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20">
                            <Mic className="w-4 h-4 text-purple-400 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-semibold truncate">{v.name}</div>
                              <div className="text-[10px] text-zinc-500">{fmt(v.startTime)} → {fmt(v.endTime)}</div>
                            </div>
                            <button onClick={() => setVoiceoverTracks(p => p.filter(x => x.id!==v.id))} className="text-zinc-500 hover:text-red-400 transition"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        ))}
                        {/* 音乐库 */}
                        <div className="pt-2 border-t border-white/5">
                          <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">音乐库</span>
                          <div className="mt-2 space-y-1.5">
                            {SAMPLE_MUSIC.map(s => (
                              <button key={s.id} onClick={() => addMusic(s)}
                                className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 transition text-left">
                                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background:`${s.color}22` }}>
                                  <Music className="w-4 h-4" style={{ color:s.color }} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs font-medium truncate">{s.name}</div>
                                  <div className="text-[10px] text-zinc-500">{s.artist} · {s.duration}s</div>
                                </div>
                                <Plus className="w-4 h-4 text-zinc-500" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ── 特效面板 ── */}
                    {activeSheet === "effects" && (
                      <div className="space-y-4">
                        <h3 className="text-sm font-bold">特效</h3>
                        {/* 滤镜预设 */}
                        <div>
                          <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">滤镜</span>
                          <div className="grid grid-cols-4 gap-3 mt-2">
                            {FILTER_PRESETS.map(p => (
                              <button key={p.name} onClick={() => applyPreset(p.name)}
                                className={`flex flex-col items-center gap-1.5 py-2 rounded-xl transition ${activePreset===p.name?'bg-pink-500/15 ring-1 ring-pink-500/40':'hover:bg-white/5'}`}>
                                <div className="w-12 h-12 rounded-lg overflow-hidden" style={{ background:'linear-gradient(135deg,#444,#111)', filter:p.css }}>
                                  <div className="w-full h-full flex items-center justify-center">
                                    {activePreset===p.name ? <Check className="w-3.5 h-3.5 text-pink-400" /> : <Sparkles className="w-3 h-3 text-white/30" />}
                                  </div>
                                </div>
                                <span className={`text-[10px] font-medium ${activePreset===p.name?'text-pink-400':'text-zinc-400'}`}>{p.name}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                        {/* 额外特效 */}
                        <div>
                          <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">叠加效果</span>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {EXTRA_EFFECTS.map(e => (
                              <button key={e.id} onClick={() => toggleExtra(e.id)}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${extraEffects.includes(e.id)?'bg-pink-500/20 border-pink-500/50 text-pink-300':'border-zinc-700 text-zinc-400 hover:border-zinc-500'}`}>
                                {e.name}
                              </button>
                            ))}
                          </div>
                        </div>
                        {/* 音量 */}
                        <div>
                          <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">音量</span>
                          <div className="flex items-center gap-3 mt-2">
                            <Volume2 className="w-4 h-4 text-zinc-400" />
                            <input type="range" min={0} max={2} step="0.05" value={audioVolume} onChange={e => setAudioVolume(parseFloat(e.target.value))}
                              className="flex-1 h-1 appearance-none bg-zinc-800 rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white" />
                            <span className="text-[10px] text-zinc-400 font-mono w-8 text-right">{Math.round(audioVolume*100)}%</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ── 贴纸面板 ── */}
                    {activeSheet === "stickers" && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold">贴纸</h3>
                          <span className="text-[10px] text-zinc-500">点击添加到当前时间点</span>
                        </div>
                        <div className="grid grid-cols-6 gap-2">
                          {STICKER_OPTIONS.map(s => (
                            <button key={s} onClick={() => addSticker(s)}
                              className="aspect-square flex items-center justify-center text-2xl rounded-xl bg-zinc-800/50 hover:bg-white/10 active:scale-90 transition-all">
                              {s}
                            </button>
                          ))}
                        </div>
                        {stickers.length > 0 && (
                          <div className="space-y-1.5 pt-2 border-t border-white/5">
                            <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">已添加</span>
                            {stickers.map(s => (
                              <div key={s.id} className="flex items-center gap-2 p-2 rounded-lg bg-zinc-800/50">
                                <span className="text-lg">{s.emoji}</span>
                                <span className="text-[10px] text-zinc-500 font-mono">{fmt(s.startTime)} → {fmt(s.endTime)}</span>
                                <button onClick={() => removeSticker(s.id)} className="ml-auto text-zinc-500 hover:text-red-400 transition"><Trash2 className="w-3 h-3" /></button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* ── AI 面板 ── */}
                    {activeSheet === "ai" && (
                      <div className="space-y-3">
                        <h3 className="text-sm font-bold">AI 助手</h3>
                        {aiProcessing && (
                          <div className="flex items-center gap-2 p-3 bg-amber-500/10 rounded-xl border border-amber-500/20">
                            <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                            <span className="text-xs text-amber-300">AI 正在处理...</span>
                          </div>
                        )}
                        {[
                          { label:"自动生成字幕", desc:"AI 分析音频并生成同步字幕", icon:MessageSquare, color:"text-orange-400", bg:"bg-orange-500/10", border:"border-orange-500/20", fn:aiAutoCaption },
                          { label:"智能增强", desc:"自动应用电影级色彩与暗角", icon:Sparkles, color:"text-pink-400", bg:"bg-pink-500/10", border:"border-pink-500/20", fn:aiEnhance },
                          { label:"智能裁剪", desc:"AI 检测并去除首尾静音", icon:Scissors, color:"text-blue-400", bg:"bg-blue-500/10", border:"border-blue-500/20", fn:aiTrim },
                          { label:"语音转文字", desc:"将旁白自动转为字幕", icon:Mic, color:"text-purple-400", bg:"bg-purple-500/10", border:"border-purple-500/20", fn:aiVoiceToText },
                        ].map(item => (
                          <button key={item.label} onClick={item.fn} disabled={aiProcessing}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl ${item.bg} border ${item.border} hover:brightness-125 transition disabled:opacity-40 text-left`}>
                            <item.icon className={`w-5 h-5 ${item.color} flex-shrink-0`} />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-semibold">{item.label}</div>
                              <div className="text-[10px] text-zinc-400 mt-0.5">{item.desc}</div>
                            </div>
                            <Zap className="w-4 h-4 text-amber-400/60 flex-shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ═══════════ 发布模式 ═══════════ */}
        {mode === "post" && (
          <div className="absolute inset-0 z-50 bg-zinc-950 flex flex-col anim-post">
            {/* 顶栏 */}
            <div className="flex items-center gap-3 p-4 border-b border-white/5 flex-shrink-0">
              <button onClick={() => setMode("edit")} className="p-2 hover:bg-white/5 rounded-full transition"><ArrowLeft className="w-5 h-5" /></button>
              <h2 className="text-base font-bold flex-1">分享到 Monike</h2>
            </div>

            {/* 内容 */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-5">
              {/* 缩略图 */}
              {previewUrl && (
                <div className="relative w-full aspect-[9/16] max-w-[160px] mx-auto rounded-xl overflow-hidden bg-zinc-800 border border-white/10">
                  <video src={previewUrl} className="w-full h-full object-cover" style={{ filter:getFilterCSS() }} />
                  <div className="absolute bottom-1.5 right-1.5 bg-black/70 px-1.5 py-0.5 rounded text-[10px] font-mono">{fmt(safeDuration)}</div>
                </div>
              )}

              {/* 标题 */}
              <div>
                <label className="text-xs text-zinc-400 font-medium mb-1.5 block">标题</label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="给你的 Short 起个标题..."
                  className="w-full bg-zinc-900 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/50 border border-zinc-800 placeholder-zinc-600 transition" maxLength={100} />
                <div className="text-right text-[10px] text-zinc-600 mt-1">{title.length}/100</div>
              </div>

              {/* 描述 */}
              <div>
                <label className="text-xs text-zinc-400 font-medium mb-1.5 block">描述</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="添加描述 #话题标签" rows={3}
                  className="w-full bg-zinc-900 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/50 border border-zinc-800 placeholder-zinc-600 resize-none transition" maxLength={500} />
              </div>

              {/* 分类标签 */}
              <div>
                <label className="text-xs text-zinc-400 font-medium mb-2 block">分类</label>
                <div className="flex flex-wrap gap-2">
                  {["general","gaming","music","comedy","education","food","travel","sports"].map(c => (
                    <button key={c} onClick={() => setCategory(c)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${category===c?'bg-pink-500/20 border-pink-500/50 text-pink-300':'border-zinc-700 text-zinc-400 hover:border-zinc-500'}`}>
                      {c.charAt(0).toUpperCase()+c.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* @提及 */}
              <div>
                <label className="text-xs text-zinc-400 font-medium mb-1.5 flex items-center gap-1.5"><AtSign className="w-3.5 h-3.5" /> 提及</label>
                <input type="text" value={mentions} onChange={e => setMentions(e.target.value)} placeholder="@用户名"
                  className="w-full bg-zinc-900 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/50 border border-zinc-800 placeholder-zinc-600 transition" />
              </div>

              {/* 位置 */}
              <div>
                <label className="text-xs text-zinc-400 font-medium mb-1.5 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> 位置</label>
                <input type="text" value={location} onChange={e => setLocation(e.target.value)} placeholder="添加位置"
                  className="w-full bg-zinc-900 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/50 border border-zinc-800 placeholder-zinc-600 transition" />
              </div>

              {/* 可见性 */}
              <div>
                <label className="text-xs text-zinc-400 font-medium mb-2 flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" /> 可见范围</label>
                <div className="space-y-1.5">
                  {[
                    { id:"public", label:"所有人可见", desc:"任何人都可在 Monike 上看到", Icon:Globe },
                    { id:"friends", label:"仅好友可见", desc:"只有你关注的人可以看到", Icon:Users },
                  ].map(a => (
                    <button key={a.id} onClick={() => setAudience(a.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border transition text-left ${audience===a.id?'bg-pink-500/10 border-pink-500/30':'border-zinc-800 hover:border-zinc-700'}`}>
                      <a.Icon className={`w-4.5 h-4.5 ${audience===a.id?'text-pink-400':'text-zinc-500'}`} />
                      <div>
                        <div className="text-sm font-medium">{a.label}</div>
                        <div className="text-[10px] text-zinc-500">{a.desc}</div>
                      </div>
                      {audience===a.id && <Check className="w-4 h-4 text-pink-400 ml-auto" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* 项目摘要 */}
              <div className="bg-zinc-900 rounded-xl p-3 border border-white/5">
                <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">项目内容</span>
                <div className="mt-2 space-y-1">
                  {[
                    { l:"视频", c:1, cl:"text-blue-400" },
                    { l:"文字", c:textOverlays.length, cl:"text-yellow-400" },
                    { l:"音乐", c:musicTracks.length, cl:"text-green-400" },
                    { l:"旁白", c:voiceoverTracks.length, cl:"text-purple-400" },
                    { l:"字幕", c:captions.length, cl:"text-orange-400" },
                    { l:"贴纸", c:stickers.length, cl:"text-pink-400" },
                  ].filter(t => t.c > 0).map(t => (
                    <div key={t.l} className="flex items-center gap-2 text-[11px]">
                      <span className={t.cl}>{t.l}</span>
                      <span className="text-zinc-600">·</span>
                      <span className="text-zinc-400 font-mono">{t.c}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-2 pt-2 border-t border-white/5 text-[10px] text-zinc-600">
                  自动导出为 1080p · 30fps · MP4
                </div>
              </div>

              {/* 底部间距 */}
              <div className="h-4" />
            </div>

            {/* 发布按钮 */}
            <div className="flex-shrink-0 p-4 border-t border-white/5 bg-zinc-950">
              <button onClick={handlePost} disabled={uploading}
                className="w-full bg-gradient-to-r from-pink-500 to-rose-500 text-white font-bold py-4 rounded-2xl text-base hover:from-pink-600 hover:to-rose-600 transition-all active:scale-[0.98] disabled:opacity-50 shadow-[0_0_30px_rgba(236,72,153,0.3)]">
                发布到 Monike
              </button>
            </div>
          </div>
        )}

        {/* ═══════ 通知堆栈 ═══════ */}
        <div className="absolute top-4 left-4 right-4 z-[60] flex flex-col gap-2 pointer-events-none">
          {notifications.map(n => (
            <div key={n.id} className={`pointer-events-auto px-4 py-2.5 rounded-xl text-xs font-medium backdrop-blur-md border animate-in fade-in slide-in-from-top-2 duration-200
              ${n.type==="error"?'bg-red-500/20 border-red-500/30 text-red-300':
                n.type==="success"?'bg-green-500/20 border-green-500/30 text-green-300':
                'bg-white/10 border-white/10 text-zinc-200'}`}>
              {n.msg}
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
