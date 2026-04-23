import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { createFFmpeg, fetchFile } from "@ffmpeg/ffmpeg";
import { UploadProgress } from "../components/UploadProgress"; // Assuming this component exists
import {
  Upload,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Scissors,
  Music,
  Type,
  Palette,
  Download,
  Save,
  Settings,
  X,
  Plus,
  Trash2,
  Film,
  Layers,
  Clock,
  Eye,
  EyeOff,
  RefreshCw,
  Filter,
  Wand2,
  Video,
  Mic,
  Image,
  FileText,
  Sun,
  Moon,
  Sparkles,
  Check,
  AlertCircle,
  Info,
  Camera,
  CameraOff,
  Timer,
  RotateCcw,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

/* ================= FFmpeg Setup ================= */
const ffmpeg = createFFmpeg({ log: true });

async function loadFFmpeg() {
  if (!ffmpeg.isLoaded()) await ffmpeg.load();
}

/* ================= Filter Presets ================= */
const FILTER_PRESETS = [
  { name: "Normal", css: "", ffmpeg: {} },
  { name: "B&W", css: "grayscale(100%) contrast(1.2)", ffmpeg: { blackwhite: 1 } },
  { name: "Warm", css: "sepia(30%) saturate(140%) hue-rotate(-10deg)", ffmpeg: { warm: 0.5 } },
  { name: "Cool", css: "hue-rotate(20deg) saturate(80%) brightness(1.1)", ffmpeg: { cold: 0.5 } },
  { name: "Vintage", css: "sepia(50%) contrast(0.9)", ffmpeg: { vintage: 1 } },
  { name: "Dreamy", css: "brightness(1.2) contrast(0.9) blur(0.5px)", ffmpeg: { blur: 0.5 } },
  { name: "Dramatic", css: "contrast(1.5) saturate(1.2)", ffmpeg: { contrast: 1.5, saturation: 1.2 } }
];

/* ================================================= */

export default function ProUploadStudioPage() {
  const navigate = useNavigate();
  
  // --- Refs ---
  const videoRef = useRef();
  const mediaRecorderRef = useRef();
  const streamRef = useRef();
  const recordingTimerRef = useRef();
  const fileInputRef = useRef();

  // --- State ---
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  // Metadata
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");

  // Editing / Trimming States
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(10); // Default 10s for shorts
  const [selectedTool, setSelectedTool] = useState("filters"); // filters | trim | sound
  const [activePanel, setActivePanel] = useState("edit"); // edit | trim | sound

  // Filter states
  const [activePreset, setActivePreset] = useState("Normal");
  const [filters, setFilters] = useState({ blur: 0, sharpen: 0, vintage: 0, blackwhite: 0, warm: 0, cold: 0, contrast: 1, saturation: 1, brightness: 1 });
  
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

  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatusText, setUploadStatusText] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isSuccess, setIsSuccess] = useState(false);

  // --- THEME CHECK ---
  const isBlueTheme = document.documentElement.getAttribute('data-theme') === 'blue';

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const addNotification = useCallback((message, type = "info") => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 5000);
  }, []);

  // ================= FIX: STREAM SYNCHRONIZATION =================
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
        video: { 
          facingMode: facingMode, 
          width: { ideal: 1280 }, 
          height: { ideal: 720 } 
        },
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
      streamRef.current.getTracks().forEach(track => track.stop());
      setCameraStream(null);
      if (videoRef.current) videoRef.current.srcObject = null;
    }
  };

  const switchCamera = () => {
    setFacingMode(prev => prev === "user" ? "environment" : "user");
  };

  // Re-start camera when facingMode changes or when there is no file
  useEffect(() => {
    if (!file) {
      startCamera();
    }
    return () => stopCamera();
  }, [facingMode, file]);

  const startRecording = async () => {
    if (!streamRef.current) return;
    
    const chunks = [];
    const mediaRecorder = new MediaRecorder(streamRef.current, { mimeType: 'video/webm;codecs=vp9' });
    
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      setFile(blob);
      setPreviewUrl(url);
      setCameraStream(null); 
      setRecordingDuration(0);
      if(videoRef.current) {
         setTrimEnd(videoRef.current.duration || recordingDuration);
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
    if (isRecording) {
      stopRecording();
    }
  };

  // ================= FILTER LOGIC =================

  const applyPreset = (presetName) => {
    setActivePreset(presetName);
    const preset = FILTER_PRESETS.find(p => p.name === presetName);
    
    // Reset filters
    const newFilters = { blur: 0, sharpen: 0, vintage: 0, blackwhite: 0, warm: 0, cold: 0, contrast: 1, saturation: 1, brightness: 1 };
    
    // Apply preset values
    if (preset && preset.ffmpeg) {
      Object.assign(newFilters, preset.ffmpeg);
    }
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
      setDuration(videoRef.current.duration);
      setTrimEnd(videoRef.current.duration); // Default to full video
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
    startCamera();
  };

  // ================= FFmpeg & EXPORT =================

  const uploadToS3 = async (blob, filename) => {
    setIsUploading(true);
    setUploadStatusText("Generating secure upload link...");
    setUploadProgress(0);
    
    try {
      const res = await fetch(
        `${BACKEND_URL}/api/s3-upload-url?filename=${encodeURIComponent(filename)}&filetype=${encodeURIComponent(blob.type)}`,
        { headers: getAuthHeaders() }
      );
      const data = await res.json();
      const presignedUrl = data.uploadUrl;

      setUploadStatusText("Uploading to AWS S3...");
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", presignedUrl);
        xhr.setRequestHeader("Content-Type", blob.type);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300) ? resolve() : reject(new Error("S3 Upload Failed"));
        xhr.onerror = () => reject(new Error("Network Error"));
        xhr.send(blob);
      });

      return data.finalUrl;
    } catch (error) {
      console.error("Error uploading to S3:", error);
      addNotification("Failed to upload video to cloud", "error");
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  const generateFFmpegFilterString = (currentFilters) => {
    const parts = [];
    if (currentFilters.brightness !== 1) parts.push(`brightness=${currentFilters.brightness}`);
    if (currentFilters.contrast !== 1) parts.push(`contrast=${currentFilters.contrast}`);
    if (currentFilters.saturation !== 1) parts.push(`saturation=${currentFilters.saturation}`);
    if (currentFilters.hue !== 0) parts.push(`hue=${currentFilters.hue}`);
    if (currentFilters.blur > 0) parts.push(`gblur=sigma=${currentFilters.blur}`);
    if (currentFilters.vintage > 0) parts.push(`colorchannelmixer=.393:.769:.189:.349:.686:.168:.272:.534:.131`);
    if (currentFilters.blackwhite > 0) parts.push(`format=gray`); 
    if (currentFilters.warm > 0) parts.push(`colorbalance=rs=${currentFilters.warm}:gs=0:bs=0`);
    if (currentFilters.cold > 0) parts.push(`colorbalance=rs=0:gs=0:bs=${currentFilters.cold}`);
    
    return parts.length > 0 ? parts.join(',') : null;
  };

  const exportVideo = async () => {
    if (!file) return addNotification("No video to export", "error");
    if (!title.trim()) return addNotification("Please enter a title before exporting", "error");

    setProcessing(true);
    setUploadStatusText("Applying FFmpeg processing...");
    setUploadProgress(0);

    try {
      await loadFFmpeg();
      ffmpeg.FS("writeFile", "input.mp4", await fetchFile(file));

      const command = ["-i", "input.mp4"];
      
      // Filters
      const filterStr = generateFFmpegFilterString(filters);
      if (filterStr) {
        command.push("-vf", filterStr);
      }

      // Resolution
      if (exportSettings.resolution === "4K") command.push("-vf", "scale=3840:2160");
      else if (exportSettings.resolution === "1080p") command.push("-vf", "scale=1920:1080");
      else if (exportSettings.resolution === "720p") command.push("-vf", "scale=1280:720");
      
      // Quality
      if (exportSettings.quality === "high") command.push("-crf", "18");
      else if (exportSettings.quality === "medium") command.push("-crf", "23");
      else command.push("-crf", "28");

      command.push("-b:v", `${exportSettings.bitrate}k`, "-r", exportSettings.fps.toString());
      const outputName = `output.${exportSettings.format}`;
      command.push(outputName);

      await ffmpeg.run(...command);
      const data = ffmpeg.FS("readFile", outputName);
      const finalBlob = new Blob([data.buffer], { type: `video/${exportSettings.format}` });

      const finalVideoUrl = await uploadToS3(finalBlob, `studio-export-${Date.now()}.${exportSettings.format}`);

      setUploadStatusText("Saving video details...");
      await fetch(`${BACKEND_URL}/api/videos/complete-upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          videoUrl: finalVideoUrl,
          videoKey: `videos/${Date.now()}-${outputName}`,
          title: title.trim(),
          description: description.trim(),
          category: category,
          isShort: true, 
          isPublic: true,
          ageRestriction: "none"
        })
      });

      setUploadProgress(100);
      setIsSuccess(true);
      addNotification("Video exported and published successfully!", "success");
      
    } catch (error) {
      console.error("Error exporting video:", error);
      addNotification("Failed to export video", "error");
    } finally {
      setProcessing(false);
      setIsUploading(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // ================= RENDERING =================

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6">
        <Check className="w-24 h-24 text-green-500 mb-6" />
        <h2 className="text-3xl font-bold mb-2">Export Complete!</h2>
        <p className="text-zinc-400 mb-8 text-center max-w-md">Your video has been published to the home feed.</p>
        <div className="flex gap-4">
          <button onClick={() => navigate("/")} className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-lg font-semibold transition-colors">Go to Home Feed</button>
          <button onClick={() => window.location.reload()} className="bg-zinc-800 hover:bg-zinc-700 px-8 py-3 rounded-lg font-semibold transition-colors">Create Another</button>
        </div>
      </div>
    );
  }

  // Inline Upload Progress Component (since import was present but code missing)
  const InlineUploadProgress = () => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-zinc-900 border border-zinc-700 p-6 rounded-2xl shadow-2xl flex flex-col items-center gap-4 max-w-sm w-full mx-4">
        <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
        <h3 className="text-lg font-semibold">{uploadStatusText}</h3>
        <div className="w-full bg-zinc-800 rounded-full h-2 overflow-hidden">
          <div className="h-full bg-blue-600 transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-black text-white flex flex-col" style={{ fontFamily: 'Inter, sans-serif' }}>
      
      {(isUploading || processing) && <InlineUploadProgress />}

      {/* Header */}
      <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-4 z-10 relative bg-zinc-900">
        <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold flex items-center gap-2">
                <Film className="w-6 h-6 text-red-500" />
                Shorts Studio
            </h1>
        </div>
        
        <div className="flex items-center gap-3">
            <div className="hidden lg:flex bg-zinc-800 rounded-lg px-3 py-1 text-sm text-zinc-400">
                mintza.xyz
            </div>
            <button onClick={() => navigate("/settings")} className="p-2 bg-zinc-800 rounded-full hover:bg-zinc-700 transition-colors">
                <Settings className="w-5 h-5 text-zinc-400" />
            </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        {/* Main Stage */}
        <div className="flex-1 flex flex-col bg-zinc-950 relative">
          
          {/* Video / Camera Preview Area */}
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
              // Video Playback Mode
              <div className="relative w-full max-w-3xl h-full max-h-[75vh] bg-black rounded-xl overflow-hidden shadow-2xl ring-1 ring-zinc-800">
                <video
                    ref={videoRef}
                    src={previewUrl}
                    className="w-full h-full object-contain"
                    style={{ filter: getFilterStyle() }}
                    onLoadedMetadata={handleVideoLoadedMetadata}
                    onTimeUpdate={handleVideoTimeUpdate}
                />
                
                {/* Playback Controls Overlay */}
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
                  <div className="text-center font-mono text-sm">
                    {formatTime(currentTime)} / {formatTime(duration || 0)}
                  </div>
                </div>
              </div>
            ) : (
              // Camera Record Mode
              <div className="relative w-full max-w-3xl h-[600px] bg-black rounded-xl overflow-hidden shadow-2xl ring-1 ring-zinc-800 flex flex-col items-center justify-center">
                {cameraStream ? (
                     <video 
                        ref={videoRef}
                        autoPlay 
                        muted 
                        playsInline
                        className="w-full h-full object-cover transform scale-x-[-1]"
                        style={{ filter: getFilterStyle() }}
                      />
                ) : (
                  <div className="flex flex-col items-center gap-4 animate-pulse">
                    <CameraOff className="w-12 h-12 text-zinc-600" />
                    <p className="text-zinc-500">Initializing Camera...</p>
                  </div>
                )}

                {/* Camera Controls (Overlay) */}
                <div className="absolute bottom-8 w-full px-6 flex items-center justify-between z-10">
                  <button 
                    onClick={switchCamera} 
                    className="p-3 bg-black/40 rounded-full hover:bg-black/60 transition backdrop-blur-md text-white"
                  >
                    <RotateCcw className="w-6 h-6" />
                  </button>

                  <div className="relative group">
                    <div className={`absolute inset-0 bg-red-500 rounded-full blur-lg opacity-0 ${isRecording ? 'opacity-50 animate-pulse' : ''}`}></div>
                    <button
                        onPointerDown={handleRecordButtonPress}
                        onPointerUp={handleRecordButtonRelease}
                        onPointerLeave={handleRecordButtonRelease}
                        className={`relative w-20 h-20 rounded-full border-4 flex items-center justify-center transition-all duration-200 active:scale-95 touch-none
                          ${isRecording ? 'bg-red-600 border-red-400' : 'bg-red-500 border-white'}`}
                    >
                      <div className={`w-6 h-6 bg-white rounded-full transition-all ${isRecording ? 'w-4 h-4 rounded-sm' : 'rounded-full'}`}></div>
                    </button>
                  </div>

                  <button 
                    onClick={() => setUseCountdown(!useCountdown)} 
                    className={`p-3 rounded-full hover:bg-black/60 transition backdrop-blur-md flex flex-col items-center ${useCountdown ? 'bg-white text-black' : 'bg-black/40 text-white'}`}
                  >
                    <Timer className="w-6 h-6" />
                    <span className="text-[10px] font-bold">{useCountdown ? "3s" : "OFF"}</span>
                  </button>
                </div>

                {/* Filters Carousel (Only visible when not recording) */}
                {!isRecording && (
                  <div className="absolute bottom-24 w-full overflow-x-auto flex gap-4 px-6 pb-2 no-scrollbar">
                    {FILTER_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        onClick={() => applyPreset(preset.name)}
                        className={`flex flex-col items-center gap-1 min-w-[70px] ${activePreset === preset.name ? 'opacity-100' : 'opacity-70'}`}
                      >
                        <div 
                          className={`w-14 h-14 rounded-full border-2 overflow-hidden bg-zinc-800 transition-all ${activePreset === preset.name ? 'border-blue-500 scale-110' : 'border-transparent'}`}
                          style={{ background: 'gray', filter: preset.css }}
                        >
                           {/* Mock visual preview */}
                           <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-700 to-zinc-900">
                             <Sparkles className="w-4 h-4 text-white/50" />
                           </div>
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

        {/* Right Sidebar - Metadata & Export */}
        <div className="w-full lg:w-80 bg-zinc-900 border-l border-zinc-800 overflow-y-auto">
          <div className="p-4 space-y-6">
            
            {/* Tab Switcher */}
            <div className="flex bg-zinc-800 rounded-lg p-1 mb-6">
                <button onClick={() => setActivePanel("edit")} className={`flex-1 py-2 text-sm font-medium rounded-md ${activePanel === 'edit' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-300'}`}>Edit</button>
                <button onClick={() => setActivePanel("trim")} className={`flex-1 py-2 text-sm font-medium rounded-md ${activePanel === 'trim' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-300'}`}>Trim</button>
                <button onClick={() => setActivePanel("sound")} className={`flex-1 py-2 text-sm font-medium rounded-md ${activePanel === 'sound' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-300'}`}>Sound</button>
            </div>

            {/* EDIT PANEL */}
            {activePanel === "edit" && (
              <>
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold mb-2">Details</h3>
                  <div className="space-y-3">
                    <div>
                        <label className="block text-sm font-medium text-zinc-400 mb-1">Title <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="Add a title..."
                          className="w-full bg-zinc-800 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                          maxLength={100}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-zinc-400 mb-1">Description</label>
                        <textarea
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Describe your short..."
                          rows={4}
                          className="w-full bg-zinc-800 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                          maxLength={500}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-zinc-400 mb-1">Category</label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full bg-zinc-800 rounded px-3 py-2 text-sm focus:outline-none appearance-none"
                        >
                          {["general", "gaming", "music", "education", "entertainment"].map(c => (
                            <option key={c} value={c} className="bg-zinc-800">{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                          ))}
                        </select>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* TRIM PANEL */}
            {activePanel === "trim" && (
               <div className="space-y-4">
                  <h3 className="text-lg font-semibold mb-2">Trim Video</h3>
                  <div className="flex items-center justify-between text-sm text-zinc-400 mb-2">
                    <span>Start: {formatTime(trimStart)}</span>
                    <span>End: {formatTime(trimEnd)}</span>
                  </div>
                  <div className="space-y-3">
                    <div>
                        <label className="text-xs text-zinc-500">Start Time (s)</label>
                        <input type="number" value={Math.round(trimStart)} onChange={(e) => setTrimStart(Number(e.target.value))} className="w-full bg-zinc-800 rounded px-3 py-2" />
                    </div>
                    <div>
                        <label className="text-xs text-zinc-500">End Time (s)</label>
                        <input type="number" value={Math.round(trimEnd)} onChange={(e) => setTrimEnd(Number(e.target.value))} className="w-full bg-zinc-800 rounded px-3 py-2" />
                    </div>
                  </div>
               </div>
            )}

            {/* Export Settings */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Export</h3>
              <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-zinc-400 mb-2">Resolution</label>
                    <select value={exportSettings.resolution} onChange={(e) => setExportSettings({...exportSettings, resolution: e.target.value})} className="w-full bg-zinc-800 rounded px-3 py-2 focus:outline-none appearance-none">
                        <option value="720p">720p (Standard)</option>
                        <option value="1080p">1080p (HD)</option>
                        <option value="4K">4K (UHD)</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-zinc-400 mb-2">Quality</label>
                    <select value={exportSettings.quality} onChange={(e) => setExportSettings({...exportSettings, quality: e.target.value})} className="w-full bg-zinc-800 rounded px-3 py-2 focus:outline-none appearance-none">
                        <option value="low">Low (Fast)</option>
                        <option value="medium">Medium</option>
                        <option value="high">High (Best)</option>
                    </select>
                </div>
              </div>
                
                <button
                  onClick={exportVideo}
                  disabled={processing || isUploading || !file || !title.trim()}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-zinc-700 disabled:to-zinc-800 disabled:cursor-not-allowed px-4 py-3 rounded-lg flex items-center justify-center gap-2 font-semibold transition-all shadow-lg"
                  style={{ boxShadow: isBlueTheme ? '0 4px 20px rgba(59, 130, 246, 0.3)' : '0 4px 20px rgba(16, 185, 129, 0.3)' }}
                >
                  {(processing || isUploading) ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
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

        <input ref={fileInputRef} type="file" accept="video/*" onChange={handleVideoUpload} className="hidden" />
    </div>
  );
}
