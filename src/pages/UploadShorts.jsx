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
  FileVideo, Aperture, ChevronUp, Grid
} from "lucide-react";
import { BACKEND } from "../utils/api";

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
  { name: "Dramatic", css: "contrast(1.5) saturate(1.2)", ffmpeg: { contrast: 1.5, saturation: 1.2 } },
  { name: "Cyber", css: "hue-rotate(180deg) contrast(1.2) saturate(1.5)", ffmpeg: {} }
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
  const [trimEnd, setTrimEnd] = useState(0);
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

  const [activeTab, setActiveTab] = useState("edit"); 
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
    // Don't show notification for smooth UI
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
    setActiveTab("edit"); // Reset to edit tab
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
    if (currentFilters.brightness !== 1) parts.push(`brightness=${currentFilters.brightness}`);
    if (currentFilters.contrast !== 1) parts.push(`contrast=${currentFilters.contrast}`);
    if (currentFilters.saturation !== 1) parts.push(`saturation=${currentFilters.saturation}`);
    if (currentFilters.blur > 0) parts.push(`gblur=sigma=${currentFilters.blur}`);
    if (currentFilters.vintage > 0) parts.push(`colorchannelmixer=.393:.769:.189:.349:.686:.168:.272:.534:.131`);
    if (currentFilters.blackwhite > 0) parts.push(`format=gray`); 
    if (currentFilters.warm > 0) parts.push(`colorbalance=rs=${currentFilters.warm}:gs=0:bs=0`);
    if (currentFilters.cold > 0) parts.push(`colorbalance=rs=0:gs=0:bs=${currentFilters.cold}`);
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
        <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mb-6 shadow-[0_0_20px_rgba(34,197,94,0.6)]">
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

  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col items-center justify-center font-sans overflow-hidden">
      {uploading && <UploadProgress onClose={() => setUploading(false)} />}

      {/* Hidden File Input */}
      <input type="file" id="video-upload" className="hidden" accept="video/*" onChange={handleVideoUpload} />

      {/* Main Container - "The Phone" */}
      <div className="relative w-full h-full md:w-[400px] md:h-[850px] bg-zinc-950 md:rounded-[3rem] md:border-[8px] md:border-zinc-900 shadow-2xl overflow-hidden flex flex-col">
        
        {/* Top Bar */}
        <div className="absolute top-0 left-0 right-0 z-20 flex justify-between items-center p-4 pt-8 bg-gradient-to-b from-black/80 to-transparent">
            <button onClick={() => navigate(-1)} className="p-2 bg-black/30 backdrop-blur-sm rounded-full hover:bg-black/50 transition">
                <X className="w-5 h-5 text-white" />
            </button>
            <div className="flex gap-4">
                 <label htmlFor="video-upload" className="p-2 bg-black/30 backdrop-blur-sm rounded-full hover:bg-black/50 transition cursor-pointer">
                    <Upload className="w-5 h-5 text-white" />
                </label>
                <button onClick={() => navigate("/settings")} className="p-2 bg-black/30 backdrop-blur-sm rounded-full hover:bg-black/50 transition">
                    <Music className="w-5 h-5 text-white" /> {/* Placeholder for More */}
                </button>
            </div>
        </div>

        {/* Video Area (Full Height) */}
        <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
          
          {/* Recording Timer */}
          {isRecording && (
              <div className="absolute top-20 left-4 bg-red-600/90 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider z-20 flex items-center gap-1">
                 <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                 REC {formatTime(recordingDuration)}
              </div>
          )}

          {/* Video Player / Camera Feed */}
          <div className="absolute inset-0 w-full h-full bg-black">
            {previewUrl ? (
              <video
                  ref={videoRef}
                  src={previewUrl}
                  className="w-full h-full object-cover"
                  style={{ filter: getFilterStyle() }}
                  onLoadedMetadata={handleVideoLoadedMetadata}
                  onTimeUpdate={handleVideoTimeUpdate}
                  loop
              />
            ) : (
              cameraStream ? (
                  <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]" style={{ filter: getFilterStyle() }} />
              ) : (
                  <div className="flex flex-col items-center justify-center h-full bg-zinc-900 text-zinc-500">
                      <CameraOff className="w-10 h-10 mb-2" />
                      <span className="text-xs">Camera Loading...</span>
                  </div>
              )
            )}
          </div>

          {/* Center Overlay: Countdown */}
          {countdownVal > 0 && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
              <span className="text-8xl font-black text-white drop-shadow-lg animate-bounce">{countdownVal}</span>
            </div>
          )}

          {/* Center Overlay: Play Controls (Only when paused video) */}
          {previewUrl && !isPlaying && (
             <div className="absolute inset-0 flex items-center justify-center z-10">
                 <button onClick={togglePlayPause} className="bg-white/20 backdrop-blur-md p-4 rounded-full hover:bg-white/30 transition border border-white/10">
                    <Play className="w-8 h-8 text-white fill-current ml-1" />
                 </button>
             </div>
          )}

          {/* Right Side: Floating Retake/Check Buttons (Edit Mode) */}
          {previewUrl && (
              <div className="absolute right-4 bottom-[25%] flex flex-col gap-4 z-20">
                  <button onClick={handleRetake} className="bg-black/40 backdrop-blur-md p-2.5 rounded-full border border-white/10 hover:bg-black/60 transition">
                      <RotateCcw className="w-5 h-5 text-white" />
                  </button>
              </div>
          )}

          {/* Recording Mode UI (Bottom Center) */}
          {!previewUrl && (
             <div className="absolute bottom-[25%] w-full flex justify-center items-center gap-8 z-20">
                <button onClick={switchCamera} className="p-3 bg-black/40 backdrop-blur-md rounded-full border border-white/10 hover:bg-black/60 transition">
                    <RotateCcw className="w-6 h-6 text-white" />
                </button>
                
                <div className="relative">
                    <div className={`absolute -inset-4 bg-red-500 rounded-full blur-xl opacity-0 ${isRecording ? 'opacity-40 animate-pulse' : ''} transition-opacity`}></div>
                    <button 
                        onPointerDown={handleRecordButtonPress} 
                        onPointerUp={handleRecordButtonRelease} 
                        onPointerLeave={handleRecordButtonRelease}
                        className={`relative w-20 h-20 rounded-full border-4 flex items-center justify-center transition-all duration-200 active:scale-95 touch-none ${isRecording ? 'bg-red-600 border-white scale-90' : 'bg-red-500 border-white'}`}
                    >
                        <div className={`bg-white transition-all duration-200 ${isRecording ? 'w-6 h-6 rounded-sm' : 'w-7 h-7 rounded-full'}`}></div>
                    </button>
                </div>

                <button onClick={() => setUseCountdown(!useCountdown)} className={`p-3 bg-black/40 backdrop-blur-md rounded-full border border-white/10 hover:bg-black/60 transition flex flex-col items-center justify-center ${useCountdown ? 'bg-white/20' : ''}`}>
                    <Timer className="w-5 h-5 text-white mb-0.5" />
                    {useCountdown && <span className="text-[8px] font-bold">3s</span>}
                </button>
             </div>
          )}

          {/* Filter Carousel (Edit Mode / Camera Mode) */}
          <div className="absolute bottom-[15%] w-full z-20">
             <div className="flex overflow-x-auto px-6 gap-4 pb-4 no-scrollbar snap-x">
                {FILTER_PRESETS.map((preset) => (
                  <button 
                    key={preset.name} 
                    onClick={() => applyPreset(preset.name)} 
                    className={`flex flex-col items-center gap-1.5 min-w-[60px] snap-center cursor-pointer group`}
                  >
                    <div 
                        className={`w-14 h-14 rounded-full border-2 overflow-hidden bg-zinc-800 transition-all relative ${activePreset === preset.name ? 'border-pink-500 scale-110 shadow-[0_0_15px_rgba(236,72,153,0.5)]' : 'border-transparent opacity-70 group-hover:opacity-100'}`} 
                        style={{ background: 'linear-gradient(135deg, #333, #111)', filter: preset.css }}
                    >
                       <div className="w-full h-full flex items-center justify-center">
                          {activePreset === preset.name ? <Check className="w-4 h-4 text-white drop-shadow-md" /> : <Sparkles className="w-4 h-4 text-white/50" />}
                       </div>
                    </div>
                    <span className={`text-[10px] font-medium whitespace-nowrap ${activePreset === preset.name ? 'text-white' : 'text-zinc-400'}`}>{preset.name}</span>
                  </button>
                ))}
             </div>
          </div>

        </div>

        {/* Bottom Sheet / Controls */}
        {previewUrl && (
            <div className="h-[35%] bg-zinc-900/95 backdrop-blur-xl border-t border-white/5 flex flex-col animate-in slide-in-from-bottom-10 duration-300">
                
                {/* Timeline Strip */}
                <div className="h-8 bg-black/50 w-full flex items-center px-4 gap-2 border-b border-white/5">
                    <button onClick={() => seekVideo(currentTime - 5)} className="text-zinc-400 hover:text-white"><SkipBack className="w-4 h-4" /></button>
                    <div className="flex-1 h-1 bg-zinc-700 rounded-full overflow-hidden relative group cursor-pointer" onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const pos = (e.clientX - rect.left) / rect.width;
                        seekVideo(pos * duration);
                    }}>
                        <div className="absolute top-0 left-0 h-full bg-pink-500" style={{ width: `${(currentTime / duration) * 100}%` }}></div>
                    </div>
                    <button onClick={() => seekVideo(currentTime + 5)} className="text-zinc-400 hover:text-white"><SkipForward className="w-4 h-4" /></button>
                    <span className="text-[10px] font-mono text-zinc-400 w-20 text-right">{formatTime(currentTime)}</span>
                </div>

                {/* Tabs Navigation */}
                <div className="flex justify-around items-center py-2 border-b border-white/5 bg-zinc-900">
                    {[
                        { id: 'edit', label: 'Details', icon: Type },
                        { id: 'trim', label: 'Adjust', icon: Scissors },
                        { id: 'sound', label: 'Audio', icon: Music }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex flex-col items-center justify-center w-full h-12 space-y-1 transition-colors ${activeTab === tab.id ? 'text-pink-500' : 'text-zinc-500'}`}
                        >
                            <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'stroke-[2.5px]' : 'stroke-[2px]'}`} />
                            <span className="text-[9px] font-medium tracking-wide uppercase">{tab.label}</span>
                            {activeTab === tab.id && <div className="w-1 h-1 bg-pink-500 rounded-full" />}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {activeTab === 'edit' && (
                        <div className="space-y-3 animate-in fade-in duration-200">
                            <input 
                                type="text" 
                                value={title} 
                                onChange={(e) => setTitle(e.target.value)} 
                                placeholder="Title for your short..." 
                                className="w-full bg-transparent text-white placeholder-zinc-600 text-lg font-semibold focus:outline-none border-b border-zinc-700 pb-2 focus:border-pink-500 transition-colors" 
                                maxLength={100} 
                            />
                            <textarea 
                                value={description} 
                                onChange={(e) => setDescription(e.target.value)} 
                                placeholder="Add a description #hashtags" 
                                rows={2} 
                                className="w-full bg-zinc-800/50 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-pink-500 resize-none placeholder-zinc-500 text-zinc-200" 
                                maxLength={500} 
                            />
                            <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                                {["general", "gaming", "music", "comedy", "education"].map(c => (
                                    <button 
                                        key={c} 
                                        onClick={() => setCategory(c)}
                                        className={`px-3 py-1 rounded-full text-xs border whitespace-nowrap transition ${category === c ? 'bg-pink-500/20 border-pink-500 text-pink-300' : 'bg-transparent border-zinc-700 text-zinc-400'}`}
                                    >
                                        {c.charAt(0).toUpperCase() + c.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeTab === 'trim' && (
                        <div className="space-y-4 animate-in fade-in duration-200">
                            <div className="flex justify-between items-center text-xs text-zinc-400 px-1">
                                <span>Start: {formatTime(trimStart)}</span>
                                <span>End: {formatTime(trimEnd)}</span>
                            </div>
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <div className="w-full h-1 bg-zinc-800 rounded-full relative">
                                        <div className="absolute top-0 bottom-0 bg-gradient-to-r from-pink-500 to-purple-500 opacity-50" style={{ left: `${(trimStart/duration)*100}%`, right: `${100 - (trimEnd/duration)*100}%` }}></div>
                                    </div>
                                    <input 
                                        type="range" min="0" max={duration} step="0.1" value={trimStart} 
                                        onChange={(e) => { setTrimStart(parseFloat(e.target.value)); seekVideo(parseFloat(e.target.value)); }}
                                        className="w-full h-1 appearance-none bg-transparent cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-lg"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <input 
                                        type="range" min="0" max={duration} step="0.1" value={trimEnd} 
                                        onChange={(e) => { setTrimEnd(parseFloat(e.target.value)); seekVideo(parseFloat(e.target.value)); }}
                                        className="w-full h-1 appearance-none bg-transparent cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-lg"
                                    />
                                </div>
                            </div>
                            <button onClick={() => { setTrimStart(0); setTrimEnd(duration); }} className="w-full py-2 text-xs bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-400 transition font-medium">Reset Trim</button>
                        </div>
                    )}

                    {activeTab === 'sound' && (
                        <div className="space-y-4 animate-in fade-in duration-200">
                            <div className="bg-zinc-800/50 p-3 rounded-xl border border-white/5 flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-pink-500/20 flex items-center justify-center text-pink-500">
                                    <Music className="w-4 h-4" />
                                </div>
                                <div className="flex-1">
                                    <div className="text-xs font-bold text-white">Original Sound</div>
                                    <div className="text-[10px] text-zinc-400">Recorded with Mintza</div>
                                </div>
                                <Volume2 className="w-4 h-4 text-zinc-500" />
                            </div>
                            <div className="space-y-2">
                                <div className="flex justify-between text-xs text-zinc-400 font-medium">
                                    <span>Volume</span>
                                    <span>{Math.round(audioVolume * 100)}%</span>
                                </div>
                                <input 
                                    type="range" min="0" max="2" step="0.1" value={audioVolume} 
                                    onChange={(e) => setAudioVolume(parseFloat(e.target.value))}
                                    className="w-full h-1.5 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-pink-500"
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Post Button Area */}
                <div className="p-3 border-t border-white/5 bg-zinc-900 flex items-center gap-3">
                    <select value={exportSettings.resolution} onChange={(e) => setExportSettings({...exportSettings, resolution: e.target.value})} className="bg-black/30 text-xs text-zinc-300 rounded px-2 py-1.5 focus:outline-none border border-white/5">
                        <option value="720p">720p</option>
                        <option value="1080p">1080p</option>
                        <option value="4K">4K</option>
                    </select>
                    <button 
                        onClick={exportVideo} 
                        disabled={uploading || !file || !title.trim()} 
                        className="flex-1 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 disabled:from-zinc-700 disabled:to-zinc-800 disabled:cursor-not-allowed py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-pink-900/20 transition-all flex items-center justify-center gap-2"
                    >
                        {uploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        Post Short
                    </button>
                </div>
            </div>
        )}
      </div>

      {/* Notifications Toast */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[90%] max-w-sm pointer-events-none">
          {notifications.map(notification => (
            <div key={notification.id} className={`p-3 rounded-xl shadow-2xl flex items-start gap-3 pointer-events-auto backdrop-blur-md border border-white/10 ${notification.type === 'error' ? 'bg-red-900/80' : notification.type === 'success' ? 'bg-green-900/80' : 'bg-blue-900/80'}`}>
              {notification.type === 'error' && <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-400" />}
              {notification.type === 'success' && <Check className="w-5 h-5 flex-shrink-0 mt-0.5 text-green-400" />}
              {notification.type === 'info' && <Info className="w-5 h-5 flex-shrink-0 mt-0.5 text-blue-400" />}
              <p className="text-sm font-medium text-white">{notification.message}</p>
            </div>
          ))}
      </div>
    </div>
  );
}
