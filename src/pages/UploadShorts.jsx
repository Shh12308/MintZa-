import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom"; // Added for navigation
import { createFFmpeg, fetchFile } from "@ffmpeg/ffmpeg";
import UploadProgress from "../components/UploadProgress"; // Added your component
import {
  Upload,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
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
  Sliders,
  Film,
  Layers,
  Zap,
  Clock,
  Eye,
  EyeOff,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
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
  Info
} from "lucide-react";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

/* ================= FFmpeg Setup ================= */
const ffmpeg = createFFmpeg({ log: true });

async function loadFFmpeg() {
  if (!ffmpeg.isLoaded()) await ffmpeg.load();
}

/* ================================================= */

export default function ProUploadStudioPage() {
  const navigate = useNavigate(); // Added for redirecting after success
  const videoRef = useRef();
  const canvasRef = useRef();
  const timelineRef = useRef();
  const fileInputRef = useRef();

  // File and preview states
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  // Video Metadata States (Required for saving to DB)
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");

  // Editing states
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(10);
  const [selectedTool, setSelectedTool] = useState("trim");
  const [activePanel, setActivePanel] = useState("edit");
  const [zoomLevel, setZoomLevel] = useState(1);

  // Audio states
  const [audioTracks, setAudioTracks] = useState([]);
  const [selectedAudioTrack, setSelectedAudioTrack] = useState(0);

  // Caption states
  const [captions, setCaptions] = useState([]);
  const [selectedCaption, setSelectedCaption] = useState(null);
  const [captionStyle, setCaptionStyle] = useState({
    fontSize: 16,
    color: "#FFFFFF",
    backgroundColor: "rgba(0,0,0,0.5)",
    position: "bottom"
  });

  // Color grading states
  const [color, setColor] = useState({ brightness: 1, contrast: 1, saturation: 1, hue: 0, gamma: 1 });

  // Filter states
  const [filters, setFilters] = useState({ blur: 0, sharpen: 0, vintage: 0, blackwhite: 0, warm: 0, cold: 0 });

  // Export states
  const [exportSettings, setExportSettings] = useState({
    resolution: "1080p",
    format: "mp4",
    quality: "high",
    fps: 30,
    bitrate: 5000
  });

  // UI & Upload Flow states
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatusText, setUploadStatusText] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [showTimeline, setShowTimeline] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [isSuccess, setIsSuccess] = useState(false); // Added for success screen

  // Timeline states
  const [timelineScale, setTimelineScale] = useState(1);
  const [timelinePosition, setTimelinePosition] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Add notification
  const addNotification = useCallback((message, type = "info") => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 5000);
  }, []);

  // Handle video upload (Increased size limit for Pro Studio)
  const handleVideoUpload = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith('video/')) return addNotification("Please upload a valid video file", "error");
    if (f.size > 2 * 1024 * 1024 * 1024) return addNotification("File size exceeds 2GB limit", "error");

    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    addNotification("Video loaded into studio", "success");
    setCurrentTime(0);
    setTrimStart(0);
    setTrimEnd(10);
    setCaptions([]);
    setIsSuccess(false); // Reset success state if new file added
  };

  const handleVideoLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      setTrimEnd(videoRef.current.duration);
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

  const changeVolume = (newVolume) => {
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setVolume(newVolume);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const changePlaybackRate = (rate) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
      setPlaybackRate(rate);
    }
  };

  // --- FFmpeg Processing Functions ---

  const trimVideo = async () => {
    if (!file) return;
    setProcessing(true);
    addNotification("Processing video trim...", "info");
    try {
      await loadFFmpeg();
      ffmpeg.FS("writeFile", "input.mp4", await fetchFile(file));
      await ffmpeg.run("-i", "input.mp4", "-ss", `${trimStart}`, "-to", `${trimEnd}`, "-c:v", "libx264", "-c:a", "aac", "-preset", "fast", "output.mp4");
      const data = ffmpeg.FS("readFile", "output.mp4");
      const blob = new Blob([data.buffer], { type: "video/mp4" });
      setFile(blob);
      setPreviewUrl(URL.createObjectURL(blob));
      addNotification("Video trimmed successfully", "success");
    } catch (error) {
      console.error("Error trimming video:", error);
      addNotification("Failed to trim video", "error");
    } finally {
      setProcessing(false);
    }
  };

  const addAudioTrack = (e) => {
    const f = e.target.files[0];
    if (!f || !f.type.startsWith('audio/')) return addNotification("Please upload a valid audio file", "error");
    setAudioTracks(prev => [...prev, { id: Date.now(), file: f, name: f.name, gain: 1, mute: false, solo: false }]);
    addNotification("Audio track added", "success");
  };

  const updateAudioTrack = (id, property, value) => {
    setAudioTracks(prev => prev.map(track => track.id === id ? { ...track, [property]: value } : track));
  };

  const removeAudioTrack = (id) => {
    setAudioTracks(prev => prev.filter(track => track.id !== id));
    addNotification("Audio track removed", "info");
  };

  const generateCaptions = async () => {
    if (!file) return;
    setProcessing(true);
    addNotification("Generating captions...", "info");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${BACKEND_URL}/api/whisper`, { method: "POST", body: form });
      const data = await res.json();
      setCaptions(data.segments || []);
      addNotification("Captions generated successfully", "success");
    } catch (error) {
      console.error("Error generating captions:", error);
      addNotification("Failed to generate captions", "error");
    } finally {
      setProcessing(false);
    }
  };

  const removeCaption = (id) => setCaptions(prev => prev.filter(caption => caption.id !== id));

  const applyColorGrading = async () => {
    if (!file) return;
    setProcessing(true);
    addNotification("Applying color grading...", "info");
    try {
      await loadFFmpeg();
      ffmpeg.FS("writeFile", "input.mp4", await fetchFile(file));
      const filterString = [`brightness=${color.brightness}`, `contrast=${color.contrast}`, `saturation=${color.saturation}`, `hue=${color.hue}`, `gamma=${color.gamma}`].join(',');
      await ffmpeg.run("-i", "input.mp4", "-vf", `eq=${filterString}`, "-c:v", "libx264", "-c:a", "aac", "-preset", "fast", "output.mp4");
      const data = ffmpeg.FS("readFile", "output.mp4");
      const blob = new Blob([data.buffer], { type: "video/mp4" });
      setFile(blob);
      setPreviewUrl(URL.createObjectURL(blob));
      addNotification("Color grading applied successfully", "success");
    } catch (error) {
      console.error("Error applying color grading:", error);
      addNotification("Failed to apply color grading", "error");
    } finally {
      setProcessing(false);
    }
  };

  const applyFilters = async () => {
    if (!file) return;
    setProcessing(true);
    addNotification("Applying filters...", "info");
    try {
      await loadFFmpeg();
      ffmpeg.FS("writeFile", "input.mp4", await fetchFile(file));
      const filterString = [];
      if (filters.blur > 0) filterString.push(`gblur=sigma=${filters.blur}`);
      if (filters.sharpen > 0) filterString.push(`unsharp=5:5:${filters.sharpen}:5:5:${filters.sharpen}:0`);
      if (filters.vintage > 0) filterString.push(`colorchannelmixer=.393:.769:.189:.349:.686:.168:.272:.534:.131`);
      if (filters.blackwhite > 0) filterString.push(`colorchannelmixer=.299:.587:.114:.299:.587:.114:.299:.587:.114`);
      if (filters.warm > 0) filterString.push(`colorbalance=rs=${filters.warm}:gs=0:bs=0`);
      if (filters.cold > 0) filterString.push(`colorbalance=rs=0:gs=0:bs=${filters.cold}`);
      await ffmpeg.run("-i", "input.mp4", "-vf", filterString.join(','), "-c:v", "libx264", "-c:a", "aac", "-preset", "fast", "output.mp4");
      const data = ffmpeg.FS("readFile", "output.mp4");
      const blob = new Blob([data.buffer], { type: "video/mp4" });
      setFile(blob);
      setPreviewUrl(URL.createObjectURL(blob));
      addNotification("Filters applied successfully", "success");
    } catch (error) {
      console.error("Error applying filters:", error);
      addNotification("Failed to apply filters", "error");
    } finally {
      setProcessing(false);
    }
  };

  // --- FIXED S3 Upload & Export Logic ---

  const uploadToS3 = async (blob, filename) => {
    setIsUploading(true);
    setUploadStatusText("Generating secure upload link...");
    setUploadProgress(0);
    
    try {
      // 1. Get Presigned URL (Backend expects GET with query params)
      const res = await fetch(
        `${BACKEND_URL}/api/s3-upload-url?filename=${encodeURIComponent(filename)}&filetype=${encodeURIComponent(blob.type)}`,
        { headers: getAuthHeaders() }
      );
      const data = await res.json();
      const presignedUrl = data.uploadUrl;

      // 2. Upload directly to S3 via XHR for accurate progress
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

      // Return the final public URL so we can save it to the DB
      return data.finalUrl;
    } catch (error) {
      console.error("Error uploading to S3:", error);
      addNotification("Failed to upload video to cloud", "error");
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  const exportVideo = async () => {
    if (!file) return addNotification("No video to export", "error");
    if (!title.trim()) return addNotification("Please enter a title before exporting", "error");

    setProcessing(true);
    setUploadStatusText("Applying FFmpeg processing...");
    setUploadProgress(0);

    try {
      await loadFFmpeg();
      ffmpeg.FS("writeFile", "final.mp4", await fetchFile(file));

      const command = ["-i", "final.mp4"];
      if (exportSettings.resolution === "4K") command.push("-vf", "scale=3840:2160");
      else if (exportSettings.resolution === "720p") command.push("-vf", "scale=1280:720");
      
      if (exportSettings.quality === "high") command.push("-crf", "18");
      else if (exportSettings.quality === "medium") command.push("-crf", "23");
      else command.push("-crf", "28");

      command.push("-b:v", `${exportSettings.bitrate}k`, "-r", exportSettings.fps.toString());
      const outputName = `output.${exportSettings.format}`;
      command.push(outputName);

      await ffmpeg.run(...command);
      const data = ffmpeg.FS("readFile", outputName);
      const finalBlob = new Blob([data.buffer], { type: `video/${exportSettings.format}` });

      // Upload processed video to S3
      const finalVideoUrl = await uploadToS3(finalBlob, `studio-export-${Date.now()}.${exportSettings.format}`);

      // Save metadata to Database (isShort: false because this is the Pro Studio)
      setUploadStatusText("Saving video details...");
      await fetch(`${BACKEND_URL}/api/videos/complete-upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({
          videoUrl: finalVideoUrl,
          videoKey: `videos/${Date.now()}-${outputName}`, // Approximate matching backend logic
          title: title.trim(),
          description: description.trim(),
          category: category,
          isShort: false,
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

  const renderToolPanel = () => {
  switch (selectedTool) {
    case "trim":
      return <div className="text-gray-400">Trim panel loading...</div>;

    case "audio":
      return <div className="text-gray-400">Audio panel loading...</div>;

    case "captions":
      return <div className="text-gray-400">Captions panel loading...</div>;

    case "color":
      return <div className="text-gray-400">Color panel loading...</div>;

    case "filters":
      return <div className="text-gray-400">Filters panel loading...</div>;

    default:
      return null;
  }
};

  // Success Screen Overlay
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6">
        <Check className="w-24 h-24 text-green-500 mb-6" />
        <h2 className="text-3xl font-bold mb-2">Export Complete!</h2>
        <p className="text-zinc-400 mb-8 text-center max-w-md">Your professional video has been processed and published to the home feed.</p>
        <div className="flex gap-4">
          <button onClick={() => navigate("/")} className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-lg font-semibold">Go to Home Feed</button>
          <button onClick={() => window.location.reload()} className="bg-zinc-800 hover:bg-zinc-700 px-8 py-3 rounded-lg font-semibold">Create Another</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* --- ADDED: Floating Upload Progress Component --- */}
      {(isUploading || processing) && (
        <UploadProgress progress={uploadProgress} status={uploadStatusText} />
      )}

      <header className="bg-gray-900 border-b border-gray-800 p-4 z-10 relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Film className="w-6 h-6" />
              Pro Video Studio
            </h1>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              {file && <span>{file.name}</span>}
              {file && <span>•</span>}
              {file && <span>{(file.size / 1024 / 1024).toFixed(1)} MB</span>}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button onClick={() => setShowPreview(!showPreview)} className={`p-2 rounded ${showPreview ? 'bg-gray-700' : 'bg-gray-800'}`} title="Toggle Preview">
              {showPreview ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
            </button>
            <button onClick={() => setShowTimeline(!showTimeline)} className={`p-2 rounded ${showTimeline ? 'bg-gray-700' : 'bg-gray-800'}`} title="Toggle Timeline">
              <Clock className="w-5 h-5" />
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="bg-blue-600 hover:bg-blue-700 p-2 rounded" title="Upload Video">
              <Upload className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Sidebar - Tools (Unchanged) */}
        <div className="w-full lg:w-64 bg-gray-900 border-r border-gray-800 overflow-y-auto">
          <div className="p-4">
            <h2 className="text-lg font-semibold mb-4">Editing Tools</h2>
            <div className="space-y-1">
              {["trim", "audio", "captions", "color", "filters"].map((tool) => (
                <button
                  key={tool}
                  onClick={() => setSelectedTool(tool)}
                  className={`w-full flex items-center gap-3 p-3 rounded capitalize ${selectedTool === tool ? 'bg-gray-800' : 'hover:bg-gray-800'}`}
                >
                  {tool === "trim" && <Scissors className="w-5 h-5" />}
                  {tool === "audio" && <Music className="w-5 h-5" />}
                  {tool === "captions" && <Type className="w-5 h-5" />}
                  {tool === "color" && <Palette className="w-5 h-5" />}
                  {tool === "filters" && <Filter className="w-5 h-5" />}
                  {tool}
                </button>
              ))}
            </div>
          </div>
          <div className="p-4 border-t border-gray-800">{renderToolPanel()}</div>
        </div>

        {/* Center - Video Preview (Unchanged) */}
        <div className="flex-1 flex flex-col">
          {showPreview && (
            <div className="flex-1 flex items-center justify-center p-4 bg-gray-950">
              {previewUrl ? (
                <div className="relative w-full max-w-4xl">
                  <video
                    ref={videoRef}
                    src={previewUrl}
                    className="w-full rounded-lg shadow-2xl"
                    style={{ filter: `brightness(${color.brightness}) contrast(${color.contrast}) saturate(${color.saturation}) hue-rotate(${color.hue}deg) gamma(${color.gamma}) blur(${filters.blur}px)` }}
                    onLoadedMetadata={handleVideoLoadedMetadata}
                    onTimeUpdate={handleVideoTimeUpdate}
                  />
                  {/* (Keep your existing video controls overlay here exactly as you had it) */}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4">
                    {/* Play/Pause, Seek, Volume controls... */}
                  </div>
                  {selectedTool === "trim" && (/* Trim Markers */)}
                </div>
              ) : (
                <div className="text-center">
                  <div className="w-64 h-64 mx-auto mb-4 bg-gray-800 rounded-lg flex items-center justify-center">
                    <Video className="w-16 h-16 text-gray-600" />
                  </div>
                  <p className="text-gray-400 mb-4">No video loaded</p>
                  <button onClick={() => fileInputRef.current?.click()} className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded flex items-center gap-2 mx-auto">
                    <Upload className="w-4 h-4" /> Upload Video
                  </button>
                </div>
              )}
            </div>
          )}
          {/* (Keep existing Timeline UI here) */}
        </div>

        {/* Right Sidebar - Metadata & Export */}
        <div className="w-full lg:w-80 bg-gray-900 border-l border-gray-800 overflow-y-auto">
          <div className="p-4 space-y-6">
            
            {/* --- ADDED: Video Metadata Section --- */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Video Details</h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Title <span className="text-red-400">*</span></label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value.slice(0, 100))}
                    placeholder="Add a title for your video..."
                    className="w-full bg-gray-800 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    maxLength={100}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value.slice(0, 5000))}
                    placeholder="Tell viewers about your video..."
                    rows={4}
                    className="w-full bg-gray-800 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                    maxLength={5000}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-gray-800 rounded px-3 py-2 text-sm focus:outline-none appearance-none"
                  >
                    {["general", "gaming", "music", "education", "entertainment"].map(c => (
                      <option key={c} value={c} className="bg-gray-800">{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-gray-800" />

            {/* Export Settings */}
            <div>
              <h2 className="text-lg font-semibold mb-4">Export Settings</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Resolution</label>
                  <select value={exportSettings.resolution} onChange={(e) => setExportSettings({...exportSettings, resolution: e.target.value})} className="w-full bg-gray-800 rounded px-3 py-2">
                    <option value="720p">720p (1280×720)</option>
                    <option value="1080p">1080p (1920×1080)</option>
                    <option value="4K">4K (3840×2160)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Format</label>
                  <select value={exportSettings.format} onChange={(e) => setExportSettings({...exportSettings, format: e.target.value})} className="w-full bg-gray-800 rounded px-3 py-2">
                    <option value="mp4">MP4</option>
                    <option value="webm">WebM</option>
                    <option value="mov">MOV</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Quality</label>
                  <select value={exportSettings.quality} onChange={(e) => setExportSettings({...exportSettings, quality: e.target.value})} className="w-full bg-gray-800 rounded px-3 py-2">
                    <option value="low">Low (Smaller File)</option>
                    <option value="medium">Medium</option>
                    <option value="high">High (Larger File)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Frame Rate</label>
                  <select value={exportSettings.fps} onChange={(e) => setExportSettings({...exportSettings, fps: parseInt(e.target.value)})} className="w-full bg-gray-800 rounded px-3 py-2">
                    <option value="24">24 fps</option>
                    <option value="30">30 fps</option>
                    <option value="60">60 fps</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Bitrate (kbps): {exportSettings.bitrate}</label>
                  <input type="range" min="1000" max="20000" step="500" value={exportSettings.bitrate} onChange={(e) => setExportSettings({...exportSettings, bitrate: parseInt(e.target.value)})} className="w-full" />
                </div>
                
                {/* Updated Export Button */}
                <button
                  onClick={exportVideo}
                  disabled={processing || isUploading || !file || !title.trim()}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed px-4 py-3 rounded-lg flex items-center justify-center gap-2 font-semibold transition-colors"
                >
                  {(processing || isUploading) ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                  Process, Export & Publish
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="fixed bottom-4 right-4 space-y-2 z-50 pointer-events-none">
        {notifications.map(notification => (
          <div key={notification.id} className={`p-3 rounded-lg shadow-lg flex items-start gap-2 max-w-sm pointer-events-auto ${notification.type === 'error' ? 'bg-red-900' : notification.type === 'success' ? 'bg-green-900' : 'bg-blue-900'}`}>
            {notification.type === 'error' && <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />}
            {notification.type === 'success' && <Check className="w-5 h-5 flex-shrink-0 mt-0.5" />}
            {notification.type === 'info' && <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />}
            <p className="text-sm">{notification.message}</p>
          </div>
        ))}
      </div>

      <input ref={fileInputRef} type="file" accept="video/*" onChange={handleVideoUpload} className="hidden" />
    </div>
  );
}
