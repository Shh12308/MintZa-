import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { createFFmpeg, fetchFile } from "@ffmpeg/ffmpeg";
import { ffmpeg } from "../utils/ffmpeg";
import UploadProgress from "../components/UploadProgress";
import {
  Upload, Play, Pause, SkipBack, SkipForward, Scissors,
  Music, Type, Palette, Download, Save, Settings, X, Plus,
  Trash2, Film, Layers, Clock, Eye, EyeOff, RefreshCw, Filter,
  Wand2, Video, Mic, Image, FileText, Sun, Moon, Sparkles,
  Check, AlertCircle, Info, Camera, CameraOff, Timer, RotateCcw,
  ChevronLeft, ChevronRight, Volume2, VolumeX, Sliders
} from "lucide-react";
import { BACKEND } from "../utils/api";

/* ================= FFmpeg Setup ================= */
const ffmpeg = createFFmpeg({
  log: true,
  corePath: 'https://unpkg.com/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js',
  wasmPath: 'https://unpkg.com/@ffmpeg/core@0.11.0/dist/ffmpeg-core.wasm',
  workerPath: 'https://unpkg.com/@ffmpeg/core@0.11.0/dist/ffmpeg-core.worker.js',
});

async function loadFFmpeg() {
  if (!ffmpeg.isLoaded()) {
    try {
      await ffmpeg.load();
    } catch (error) {
      console.error("Failed to load FFmpeg core:", error);
      throw new Error("Could not load video processing engine.");
    }
  }
}

/* ================= FILTER PRESETS ================= */
const FILTER_PRESETS = [
  { name: "Normal", css: "", ffmpeg: {} },
  { name: "B&W", css: "grayscale(100%) contrast(1.2)", ffmpeg: { blackwhite: 1 } },
  { name: "Warm", css: "sepia(30%) saturate(140%) hue-rotate(-10deg)", ffmpeg: { warm: 0.5 } },
  { name: "Cool", css: "hue-rotate(20deg) saturate(80%) brightness(1.1)", ffmpeg: { cold: 0.5 } },
  { name: "Vintage", css: "sepia(50%) contrast(0.9)", ffmpeg: { vintage: 1 } },
  { name: "Dreamy", css: "brightness(1.2) contrast(0.9) blur(0.5px)", ffmpeg: { blur: 0.5 } },
  { name: "Dramatic", css: "contrast(1.5) saturate(1.2)", ffmpeg: { contrast: 1.5, saturation: 1.2 } }
];

export default function UploadShorts() {
  const navigate = useNavigate();
  
  // --- Refs ---
  const videoRef = useRef();
  const mediaRecorderRef = useRef();
  const streamRef = useRef();
  const recordingTimerRef = useRef();

  // --- State ---
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Metadata
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");

  // Editing / Trimming States
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0); // Default to 0, set on load
  const [activePreset, setActivePreset] = useState("Normal");
  const [filters, setFilters] = useState({ blur: 0, sharpen: 0, vintage: 0, blackwhite: 0, warm: 0, cold: 0, contrast: 1, saturation: 1, brightness: 1 });
  
  // Sound States
  const [audioVolume, setAudioVolume] = useState(1.0);
  
  // Recording States
  const [cameraStream, setCameraStream] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [useCountdown, setUseCountdown] = useState(false);
  const [countdownVal, setCountdownVal] = useState(0);
  const [facingMode, setFacingMode] = useState("user");

  // Export/Upload states
  const [exportSettings, setExportSettings] = useState({
    resolution: "1080p",
    format: "mp4",
    quality: "high",
    fps: 30,
    bitrate: 5000
  });

  const [activeTab, setActiveTab] = useState("edit"); // 'edit', 'trim', 'sound'
  const [uploading, setUploading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isSuccess, setIsSuccess] = useState(false);

  const isBlueTheme = document.documentElement.getAttribute('data-theme') === 'blue';

   const getAuthHeaders = () => {
    const token = localStorage.getItem("mintza_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const addNotification = useCallback((message, type = "info") => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 5000);
  }, []);

  // ================= STREAM SYNCHRONIZATION =================
  useEffect(() => {
    if (cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.muted = true;
      videoRef.current.play().catch(e => console.log("Auto-play prevented", e));
    } else if (!cameraStream && videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [cameraStream]);

  // ================= CAMERA & RECORDING LOGIC =================
  const startCamera = async () => {
    try {
      const constraints = {
        video: { facingMode: facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setCameraStream(stream);
      streamRef.current = stream;
    } catch (err) {
      console.error("Camera error:", err);
      addNotification("Could not access camera", "error");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      if (typeof streamRef.current.getTracks === 'function') {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      setCameraStream(null);
      if (videoRef.current) videoRef.current.srcObject = null;
    }
  };

  const switchCamera = () => {
    setFacingMode(prev => prev === "user" ? "environment" : "user");
  };

  useEffect(() => {
    if (!file) startCamera();
    return () => stopCamera();
  }, [facingMode, file]);

  const startRecording = async () => {
    if (!streamRef.current) return;
    const chunks = [];
    const mediaRecorder = new MediaRecorder(streamRef.current, { mimeType: 'video/webm;codecs=vp9' });
    mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      setFile(blob);
      setPreviewUrl(url);
      setCameraStream(null); 
      setRecordingDuration(0);
      if(videoRef.current) {
          videoRef.current.onloadedmetadata = () => {
              const d = videoRef.current.duration;
              setDuration(d);
              setTrimStart(0);
              setTrimEnd(d);
          };
      }
    };
    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start();
    setIsRecording(true);
    const startTime = Date.now();
    recordingTimerRef.current = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      setRecordingDuration(elapsed);
    }, 100);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    clearInterval(recordingTimerRef.current);
  };

  const handleRecordButtonPress = (e) => {
    e.preventDefault();
    const triggerStart = async () => {
      if (useCountdown) {
        setCountdownVal(3);
        let count = 3;
        const timer = setInterval(() => {
          count--;
          setCountdownVal(count);
          if (count <= 0) {
            clearInterval(timer);
            setCountdownVal(0);
            startRecording();
          }
        }, 1000);
      } else {
        startRecording();
      }
    };
    triggerStart();
  };

  const handleRecordButtonRelease = () => {
    if (isRecording) stopRecording();
  };

  // ================= FILTER LOGIC =================
  const applyPreset = (presetName) => {
    setActivePreset(presetName);
    const preset = FILTER_PRESETS.find(p => p.name === presetName);
    const newFilters = { blur: 0, sharpen: 0, vintage: 0, blackwhite: 0, warm: 0, cold: 0, contrast: 1, saturation: 1, brightness: 1 };
    if (preset && preset.ffmpeg) Object.assign(newFilters, preset.ffmpeg);
    setFilters(newFilters);
    addNotification(`Applied filter: ${presetName}`, "success");
  };

  const getFilterStyle = () => {
    const preset = FILTER_PRESETS.find(p => p.name === activePreset);
    return preset ? preset.css : "";
  };

  // ================= VIDEO EDITING LOGIC =================
  const handleVideoUpload = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith('video/')) return addNotification("Please upload a valid video file", "error");
    if (f.size > 500 * 1024 * 1024) return addNotification("File size exceeds 500MB limit", "error");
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
    if (videoRef.current) { videoRef.current.currentTime = time; setCurrentTime(time); }
  };

  const handleRetake = () => {
    setFile(null);
    setPreviewUrl(null);
    setActivePreset("Normal");
    startCamera();
  };

  // ================= UPDATED EXPORT LOGIC =================
  const exportVideo = async () => {
    if (!file) return addNotification("No video to export", "error");
    if (!title.trim()) return addNotification("Please enter a title before exporting", "error");

    setUploading(true);

    try {
      addNotification("Loading video processing engine...", "info");
      await loadFFmpeg();
      
      ffmpeg.FS("writeFile", "input.mp4", await fetchFile(file));

      const command = ["-i", "input.mp4"];
      
      // 1. Trimming Logic
      // Using -ss before -i is faster but less accurate, after -i is accurate.
      // Given we are re-encoding anyway for filters, we put it after -i for frame accuracy.
      if (trimEnd - trimStart > 0) {
         command.push("-ss", trimStart.toString());
         command.push("-t", (trimEnd - trimStart).toString());
      }

      // 2. Filters (Visual + Audio)
      const filterStr = generateFFmpegFilterString(filters, audioVolume);
      
      // 3. Resolution Scaling
      let scaleFilter = "";
      if (exportSettings.resolution === "1080p") scaleFilter = "scale=1920:1080";
      else if (exportSettings.resolution === "720p") scaleFilter = "scale=1280:720";
      else if (exportSettings.resolution === "4K") scaleFilter = "scale=3840:2160";

      if (filterStr || scaleFilter) {
        const combinedFilters = [filterStr, scaleFilter].filter(Boolean).join(",");
        command.push("-vf", combinedFilters);
      }
      
      command.push("-b:v", `${exportSettings.bitrate}k`, "-r", exportSettings.fps.toString());
      
      // Faststart for web playback
      command.push("-movflags", "+faststart");
      
      const outputName = `output.${exportSettings.format}`;
      command.push(outputName);

      await ffmpeg.run(...command);
      
      const data = ffmpeg.FS("readFile", outputName);
      const finalBlob = new Blob([data.buffer], { type: `video/${exportSettings.format}` });

      const formData = new FormData();
      formData.append("video", finalBlob, `studio-export-${Date.now()}.${exportSettings.format}`);
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("category", category);
      formData.append("isShort", "true");
      formData.append("isPublic", "true");
      formData.append("ageRestriction", "none");

      await axios.post(`${BACKEND}/api/videos`, formData, {
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "multipart/form-data"
        }
      });

      setIsSuccess(true);
      addNotification("Video exported and published successfully!", "success");
      
    } catch (error) {
      console.error("Error exporting video:", error);
      const msg = error.message || "Unknown error";
      addNotification("Failed to export video: " + msg, "error");
    } finally {
      setUploading(false);
    }
  };

  const generateFFmpegFilterString = (currentFilters, volume) => {
    const parts = [];
    // Visual Filters
    if (currentFilters.brightness !== 1) parts.push(`brightness=${currentFilters.brightness}`);
    if (currentFilters.contrast !== 1) parts.push(`contrast=${currentFilters.contrast}`);
    if (currentFilters.saturation !== 1) parts.push(`saturation=${currentFilters.saturation}`);
    if (currentFilters.blur > 0) parts.push(`gblur=sigma=${currentFilters.blur}`);
    if (currentFilters.vintage > 0) parts.push(`colorchannelmixer=.393:.769:.189:.349:.686:.168:.272:.534:.131`);
    if (currentFilters.blackwhite > 0) parts.push(`format=gray`); 
    if (currentFilters.warm > 0) parts.push(`colorbalance=rs=${currentFilters.warm}:gs=0:bs=0`);
    if (currentFilters.cold > 0) parts.push(`colorbalance=rs=0:gs=0:bs=${currentFilters.cold}`);

    // Audio Volume (appended to video filter chain)
    if (volume !== 1) parts.push(`volume=${volume}`);

    return parts.length > 0 ? parts.join(',') : null;
  };

  const formatTime = (seconds) => {
    if (!seconds) return "00:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6">
        <Check className="w-24 h-24 text-green-500 mb-6" />
        <h2 className="text-3xl font-bold mb-2">Export Complete!</h2>
        <p className="text-zinc-400 mb-8 text-center max-w-md">Your video has been published to home feed.</p>
        <div className="flex gap-4">
          <button onClick={() => navigate("/")} className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-lg font-semibold transition-colors">Go to Home Feed</button>
          <button onClick={() => window.location.reload()} className="bg-zinc-800 hover:bg-zinc-700 px-8 py-3 rounded-lg font-semibold transition-colors">Create Another</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col" style={{ fontFamily: 'Inter, sans-serif' }}>
      {uploading && <UploadProgress onClose={() => setUploading(false)} />}

      <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-4 z-10 relative bg-zinc-900">
        <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold flex items-center gap-2">
                <Film className="w-6 h-6 text-red-500" />
                Shorts Studio
            </h1>
        </div>
        <div className="flex items-center gap-3">
            <div className="hidden lg:flex bg-zinc-800 rounded-lg px-3 py-1 text-sm text-zinc-400">mintza.xyz</div>
            <button onClick={() => navigate("/settings")} className="p-2 bg-zinc-800 rounded-full hover:bg-zinc-700 transition-colors">
                <Settings className="w-5 h-5 text-zinc-400" />
            </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Main Stage */}
        <div className="flex-1 flex flex-col bg-zinc-950 relative">
          <div className="flex-1 flex items-center justify-center p-4 relative overflow-hidden">
            {/* Countdown Overlay */}
            {countdownVal > 0 && (
              <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                <span className="text-9xl font-bold animate-pulse">{countdownVal}</span>
              </div>
            )}

            {/* Recording Timer Overlay */}
            {isRecording && (
              <div className="absolute top-4 left-4 bg-red-600/90 px-3 py-1 rounded-md flex items-center gap-2">
                 <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                 <span className="text-sm font-mono font-bold tracking-widest">{formatTime(recordingDuration)}</span>
                 <button onClick={stopRecording} className="bg-red-600 hover:bg-red-700 px-2 py-0.5 rounded text-xs font-bold ml-2">FINISH</button>
              </div>
            )}

            {previewUrl ? (
              <div className="relative w-full max-w-3xl h-full max-h-[75vh] bg-black rounded-xl overflow-hidden shadow-2xl ring-1 ring-zinc-800">
                <video
                    ref={videoRef}
                    src={previewUrl}
                    className="w-full h-full object-contain"
                    style={{ filter: getFilterStyle() }}
                    onLoadedMetadata={handleVideoLoadedMetadata}
                    onTimeUpdate={handleVideoTimeUpdate}
                />
                <div className="absolute inset-0 flex flex-col justify-between p-4 bg-gradient-to-b from-black/60 via-transparent to-black/60 opacity-0 hover:opacity-100 transition-opacity">
                  <div className="flex justify-end">
                    <button onClick={handleRetake} className="bg-zinc-800/80 hover:bg-zinc-800 px-3 py-1 rounded-full text-xs flex items-center gap-1 backdrop-blur-md border border border-zinc-700">
                      <RotateCcw className="w-3 h-3" /> Retake
                    </button>
                  </div>
                  <div className="flex justify-center items-center gap-4">
                    <button onClick={() => seekVideo(currentTime - 5)} className="p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors"><SkipBack className="w-5 h-5" /></button>
                    <button onClick={togglePlayPause} className="bg-white text-black rounded-full p-3 hover:scale-105 transition-transform">
                      {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                    </button>
                    <button onClick={() => seekVideo(currentTime + 5)} className="p-2 bg-black/40 hover:bg-black/60 rounded-full transition-colors"><SkipForward className="w-5 h-5" /></button>
                  </div>
                  <div className="text-center font-mono text-sm">{formatTime(currentTime)} / {formatTime(duration || 0)}</div>
                </div>
              </div>
            ) : (
              <div className="relative w-full max-w-3xl h-[600px] bg-black rounded-xl overflow-hidden shadow-2xl ring-1 ring-zinc-800 flex flex-col items-center justify-center">
                {cameraStream ? (
                     <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]" style={{ filter: getFilterStyle() }} />
                ) : (
                  <div className="flex flex-col items-center gap-4 animate-pulse">
                    <CameraOff className="w-12 h-12 text-zinc-600" />
                    <p className="text-zinc-500">Initializing Camera...</p>
                  </div>
                )}
                <div className="absolute bottom-8 w-full px-6 flex items-center justify-between z-10">
                  <button onClick={switchCamera} className="p-3 bg-black/40 rounded-full hover:bg-black/60 transition backdrop-blur-md text-white">
                    <RotateCcw className="w-6 h-6" />
                  </button>
                  <div className="relative group">
                    <div className={`absolute inset-0 bg-red-500 rounded-full blur-lg opacity-0 ${isRecording ? 'opacity-50 animate-pulse' : ''}`}></div>
                    <button onPointerDown={handleRecordButtonPress} onPointerUp={handleRecordButtonRelease} onPointerLeave={handleRecordButtonRelease}
                        className={`relative w-20 h-20 rounded-full border-4 flex items-center justify-center transition-all duration-200 active:scale-95 touch-none ${isRecording ? 'bg-red-600 border-red-400' : 'bg-red-500 border-white'}`}>
                      <div className={`w-6 h-6 bg-white rounded-full transition-all ${isRecording ? 'w-4 h-4 rounded-sm' : 'rounded-full'}`}></div>
                    </button>
                  </div>
                  <button onClick={() => setUseCountdown(!useCountdown)} className={`p-3 rounded-full hover:bg-black/60 transition backdrop-blur-md flex flex-col items-center ${useCountdown ? 'bg-white text-black' : 'bg-black/40 text-white'}`}>
                    <Timer className="w-6 h-6" />
                    <span className="text-[10px] font-bold">{useCountdown ? "3s" : "OFF"}</span>
                  </button>
                </div>
                {!isRecording && (
                  <div className="absolute bottom-24 w-full overflow-x-auto flex gap-4 px-6 pb-2 no-scrollbar">
                    {FILTER_PRESETS.map((preset) => (
                      <button key={preset.name} onClick={() => applyPreset(preset.name)} className={`flex flex-col items-center gap-1 min-w-[70px] ${activePreset === preset.name ? 'opacity-100' : 'opacity-70'}`}>
                        <div className={`w-14 h-14 rounded-full border-2 overflow-hidden bg-zinc-800 transition-all ${activePreset === preset.name ? 'border-blue-500 scale-110' : 'border-transparent'}`} style={{ background: 'gray', filter: preset.css }}>
                           <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-700 to-zinc-900"><Sparkles className="w-4 h-4 text-white/50" /></div>
                        </div>
                        <span className={`text-[10px] ${activePreset === preset.name ? (isBlueTheme ? 'text-blue-400' : 'text-green-400') : 'text-zinc-400'} font-bold`}>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="w-full lg:w-80 bg-zinc-900 border-l border-zinc-800 overflow-y-auto flex flex-col">
          <div className="p-4 space-y-6 flex-1">
            
            {/* Tab Navigation */}
            <div className="flex bg-zinc-800 rounded-lg p-1 mb-6 shadow-inner">
                {['edit', 'trim', 'sound'].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`flex-1 py-2 text-sm font-medium rounded-md transition-all capitalize flex items-center justify-center gap-2 ${
                            activeTab === tab 
                            ? 'bg-zinc-700 text-white shadow-sm' 
                            : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                        }`}
                    >
                        {tab === 'edit' && <Type className="w-3 h-3" />}
                        {tab === 'trim' && <Scissors className="w-3 h-3" />}
                        {tab === 'sound' && <Music className="w-3 h-3" />}
                        {tab}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              {activeTab === 'edit' && (
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Details</h3>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-sm font-medium text-zinc-400 mb-1">Title <span className="text-red-500">*</span></label>
                            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a title..." className="w-full bg-zinc-800 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" maxLength={100} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-zinc-400 mb-1">Description</label>
                            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your short..." rows={4} className="w-full bg-zinc-800 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none" maxLength={500} />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-zinc-400 mb-1">Category</label>
                            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-zinc-800 rounded px-3 py-2 text-sm focus:outline-none appearance-none">
                            {["general", "gaming", "music", "education", "entertainment"].map(c => (
                                <option key={c} value={c} className="bg-zinc-800">{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                            ))}
                            </select>
                        </div>
                    </div>
                </div>
              )}

              {activeTab === 'trim' && (
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold flex items-center gap-2"><Scissors className="w-4 h-4" /> Trim Video</h3>
                    {!file && <p className="text-zinc-500 text-sm text-center py-4">Upload or record a video to trim.</p>}
                    {file && (
                        <>
                            <div className="flex justify-between text-sm text-zinc-400">
                                <span>Start: {formatTime(trimStart)}</span>
                                <span>End: {formatTime(trimEnd)}</span>
                            </div>
                            <div className="space-y-6 pt-2">
                                <div>
                                    <label className="block text-xs font-medium text-zinc-500 mb-1">Start Time</label>
                                    <input 
                                        type="range" 
                                        min="0" 
                                        max={duration} 
                                        step="0.1" 
                                        value={trimStart} 
                                        onChange={(e) => {
                                            const val = parseFloat(e.target.value);
                                            setTrimStart(val);
                                            if (trimEnd < val) setTrimEnd(val + 1);
                                            seekVideo(val);
                                        }}
                                        className="w-full h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-zinc-500 mb-1">End Time</label>
                                    <input 
                                        type="range" 
                                        min="0" 
                                        max={duration} 
                                        step="0.1" 
                                        value={trimEnd} 
                                        onChange={(e) => {
                                            const val = parseFloat(e.target.value);
                                            setTrimEnd(val);
                                            if (trimStart > val) setTrimStart(val - 1 > 0 ? val - 1 : 0);
                                        }}
                                        className="w-full h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                    />
                                </div>
                            </div>
                            <button onClick={() => { setTrimStart(0); setTrimEnd(duration); }} className="w-full py-2 text-xs bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-300 transition">Reset Trim</button>
                        </>
                    )}
                </div>
              )}

              {activeTab === 'sound' && (
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold flex items-center gap-2"><Music className="w-4 h-4" /> Audio Settings</h3>
                    <div className="space-y-4 pt-2">
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <label className="text-sm font-medium text-zinc-400">Volume</label>
                                <span className="text-xs text-zinc-500">{Math.round(audioVolume * 100)}%</span>
                            </div>
                            <div className="flex items-center gap-3">
                                {audioVolume === 0 ? <VolumeX className="w-4 h-4 text-zinc-500" /> : <Volume2 className="w-4 h-4 text-zinc-500" />}
                                <input 
                                    type="range" 
                                    min="0" 
                                    max="2" 
                                    step="0.1" 
                                    value={audioVolume} 
                                    onChange={(e) => setAudioVolume(parseFloat(e.target.value))}
                                    className="flex-1 h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                                />
                            </div>
                        </div>
                        <div className="p-3 bg-zinc-800/50 rounded border border-zinc-800">
                            <p className="text-xs text-zinc-400">
                                Adjust the master volume of the exported video. This will permanently change the audio level in the final file.
                            </p>
                        </div>
                    </div>
                </div>
              )}
            </div>

            {/* Export Settings (Always Visible) */}
            <div className="pt-6 border-t border-zinc-800">
              <h3 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-4">Export Options</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">Resolution</label>
                    <select value={exportSettings.resolution} onChange={(e) => setExportSettings({...exportSettings, resolution: e.target.value})} className="w-full bg-zinc-800 rounded px-2 py-1.5 text-sm focus:outline-none appearance-none">
                        <option value="720p">720p</option>
                        <option value="1080p">1080p</option>
                        <option value="4K">4K</option>
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">Quality</label>
                    <select value={exportSettings.quality} onChange={(e) => setExportSettings({...exportSettings, quality: e.target.value})} className="w-full bg-zinc-800 rounded px-2 py-1.5 text-sm focus:outline-none appearance-none">
                        <option value="low">Low</option>
                        <option value="medium">Med</option>
                        <option value="high">High</option>
                    </select>
                </div>
              </div>
                <button onClick={exportVideo} disabled={uploading || !file || !title.trim()} className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-zinc-700 disabled:to-zinc-800 disabled:cursor-not-allowed px-4 py-3 rounded-lg flex items-center justify-center gap-2 font-semibold transition-all shadow-lg" style={{ boxShadow: isBlueTheme ? '0 4px 20px rgba(59, 130, 246, 0.3)' : '0 4px 20px rgba(16, 185, 129, 0.3)' }}>
                  {uploading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                  Publish Video
                </button>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="fixed bottom-4 right-4 space-y-2 z-50 pointer-events-none">
          {notifications.map(notification => (
            <div key={notification.id} className={`p-3 rounded-lg shadow-lg flex items-start gap-2 max-w-sm pointer-events-auto ${notification.type === 'error' ? 'bg-red-900' : notification.type === 'success' ? 'bg-green-900' : 'bg-blue-900'}`}>
              {notification.type === 'error' && <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />}
              {notification.type === 'success' && <Check className="w-5 h-5 flex-shrink-0 mt-0.5 text-green-400" />}
              {notification.type === 'info' && <Info className="w-5 h-5 flex-shrink-0 mt-0.5 text-blue-400" />}
              <p className="text-sm">{notification.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
