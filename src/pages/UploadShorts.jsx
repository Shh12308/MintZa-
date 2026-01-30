import { useState, useRef, useEffect, useCallback } from "react";
import { createFFmpeg, fetchFile } from "@ffmpeg/ffmpeg";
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
  const [color, setColor] = useState({
    brightness: 1,
    contrast: 1,
    saturation: 1,
    hue: 0,
    gamma: 1
  });

  // Filter states
  const [filters, setFilters] = useState({
    blur: 0,
    sharpen: 0,
    vintage: 0,
    blackwhite: 0,
    warm: 0,
    cold: 0
  });

  // Export states
  const [exportSettings, setExportSettings] = useState({
    resolution: "1080p",
    format: "mp4",
    quality: "high",
    fps: 30,
    bitrate: 5000
  });

  // UI states
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [showTimeline, setShowTimeline] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [notifications, setNotifications] = useState([]);

  // Timeline states
  const [timelineScale, setTimelineScale] = useState(1);
  const [timelinePosition, setTimelinePosition] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  // Add notification
  const addNotification = useCallback((message, type = "info") => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  }, []);

  // Handle video upload
  const handleVideoUpload = (e) => {
    const f = e.target.files[0];
    if (!f) return;

    // Check file type
    if (!f.type.startsWith('video/')) {
      addNotification("Please upload a valid video file", "error");
      return;
    }

    // Check file size (max 500MB)
    if (f.size > 500 * 1024 * 1024) {
      addNotification("File size exceeds 500MB limit", "error");
      return;
    }

    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    addNotification("Video uploaded successfully", "success");

    // Reset video metadata when new video is loaded
    setCurrentTime(0);
    setTrimStart(0);
    setTrimEnd(10);
    setCaptions([]);
  };

  // Handle video metadata loaded
  const handleVideoLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      setTrimEnd(videoRef.current.duration);
    }
  };

  // Handle video time update
  const handleVideoTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  // Play/pause video
  const togglePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  // Seek video
  const seekVideo = (time) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  // Change volume
  const changeVolume = (newVolume) => {
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setVolume(newVolume);
    }
  };

  // Toggle mute
  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  // Change playback rate
  const changePlaybackRate = (rate) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
      setPlaybackRate(rate);
    }
  };

  // Trim video using FFmpeg
  const trimVideo = async () => {
    if (!file) return;
    setProcessing(true);
    addNotification("Processing video trim...", "info");

    try {
      await loadFFmpeg();
      ffmpeg.FS("writeFile", "input.mp4", await fetchFile(file));

      await ffmpeg.run(
        "-i", "input.mp4",
        "-ss", `${trimStart}`,
        "-to", `${trimEnd}`,
        "-c:v", "libx264",
        "-c:a", "aac",
        "-preset", "fast",
        "output.mp4"
      );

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

  // Add audio track
  const addAudioTrack = (e) => {
    const f = e.target.files[0];
    if (!f) return;

    if (!f.type.startsWith('audio/')) {
      addNotification("Please upload a valid audio file", "error");
      return;
    }

    setAudioTracks(prev => [
      ...prev,
      {
        id: Date.now(),
        file: f,
        name: f.name,
        gain: 1,
        mute: false,
        solo: false
      }
    ]);
    addNotification("Audio track added", "success");
  };

  // Update audio track property
  const updateAudioTrack = (id, property, value) => {
    setAudioTracks(prev => prev.map(track => 
      track.id === id ? { ...track, [property]: value } : track
    ));
  };

  // Remove audio track
  const removeAudioTrack = (id) => {
    setAudioTracks(prev => prev.filter(track => track.id !== id));
    addNotification("Audio track removed", "info");
  };

  // Generate captions using Whisper
  const generateCaptions = async () => {
    if (!file) return;
    setProcessing(true);
    addNotification("Generating captions...", "info");

    try {
      const form = new FormData();
      form.append("file", file);

      const res = await fetch(`${BACKEND_URL}/api/whisper`, {
        method: "POST",
        body: form
      });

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

  // Update caption
  const updateCaption = (id, property, value) => {
    setCaptions(prev => prev.map(caption => 
      caption.id === id ? { ...caption, [property]: value } : caption
    ));
  };

  // Remove caption
  const removeCaption = (id) => {
    setCaptions(prev => prev.filter(caption => caption.id !== id));
  };

  // Apply color grading
  const applyColorGrading = async () => {
    if (!file) return;
    setProcessing(true);
    addNotification("Applying color grading...", "info");

    try {
      await loadFFmpeg();
      ffmpeg.FS("writeFile", "input.mp4", await fetchFile(file));

      const filterString = [
        `brightness=${color.brightness}`,
        `contrast=${color.contrast}`,
        `saturation=${color.saturation}`,
        `hue=${color.hue}`,
        `gamma=${color.gamma}`
      ].join(',');

      await ffmpeg.run(
        "-i", "input.mp4",
        "-vf", `eq=${filterString}`,
        "-c:v", "libx264",
        "-c:a", "aac",
        "-preset", "fast",
        "output.mp4"
      );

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

  // Apply filters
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

      await ffmpeg.run(
        "-i", "input.mp4",
        "-vf", filterString.join(','),
        "-c:v", "libx264",
        "-c:a", "aac",
        "-preset", "fast",
        "output.mp4"
      );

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

  // Export video
  const exportVideo = async () => {
    if (!file) return;
    setProcessing(true);
    addNotification("Exporting video...", "info");

    try {
      await loadFFmpeg();
      ffmpeg.FS("writeFile", "final.mp4", await fetchFile(file));

      // Build export command based on settings
      const command = ["-i", "final.mp4"];
      
      // Add resolution
      if (exportSettings.resolution === "4K") {
        command.push("-vf", "scale=3840:2160");
      } else if (exportSettings.resolution === "720p") {
        command.push("-vf", "scale=1280:720");
      }

      // Add quality settings
      if (exportSettings.quality === "high") {
        command.push("-crf", "18");
      } else if (exportSettings.quality === "medium") {
        command.push("-crf", "23");
      } else {
        command.push("-crf", "28");
      }

      // Add bitrate
      command.push("-b:v", `${exportSettings.bitrate}k`);
      
      // Add fps
      command.push("-r", exportSettings.fps.toString());

      // Add output format
      const outputName = `output.${exportSettings.format}`;
      command.push(outputName);

      await ffmpeg.run(...command);

      const data = ffmpeg.FS("readFile", outputName);
      const finalBlob = new Blob([data.buffer], { type: `video/${exportSettings.format}` });

      await uploadToS3(finalBlob, `video-${Date.now()}.${exportSettings.format}`);
      addNotification("Video exported and uploaded successfully", "success");
    } catch (error) {
      console.error("Error exporting video:", error);
      addNotification("Failed to export video", "error");
    } finally {
      setProcessing(false);
    }
  };

  // Upload to S3
  const uploadToS3 = async (blob, filename) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/s3-upload-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename, filetype: blob.type })
      });

      const { url } = await res.json();

      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", url);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable)
            setUploadProgress(Math.round((e.loaded / e.total) * 100));
        };

        xhr.onload = () => xhr.status === 200 ? resolve() : reject();
        xhr.onerror = reject;
        xhr.setRequestHeader("Content-Type", blob.type);
        xhr.send(blob);
      });
    } catch (error) {
      console.error("Error uploading to S3:", error);
      addNotification("Failed to upload video", "error");
    }
  };

  // Format time for display
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Render tool panel based on selected tool
  const renderToolPanel = () => {
    switch (selectedTool) {
      case "trim":
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Scissors className="w-5 h-5" />
              Trim Video
            </h3>
            
            <div className="space-y-2">
              <div className="flex justify-between">
                <label>Start Time</label>
                <span>{formatTime(trimStart)}</span>
              </div>
              <input
                type="range"
                min="0"
                max={duration}
                step="0.1"
                value={trimStart}
                onChange={(e) => setTrimStart(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between">
                <label>End Time</label>
                <span>{formatTime(trimEnd)}</span>
              </div>
              <input
                type="range"
                min="0"
                max={duration}
                step="0.1"
                value={trimEnd}
                onChange={(e) => setTrimEnd(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
            
            <button
              onClick={trimVideo}
              disabled={processing}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-4 py-2 rounded flex items-center justify-center gap-2"
            >
              {processing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Scissors className="w-4 h-4" />}
              Apply Trim
            </button>
          </div>
        );
        
      case "audio":
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Music className="w-5 h-5" />
              Audio Tracks
            </h3>
            
            <div className="border-2 border-dashed border-gray-600 rounded-lg p-4 text-center">
              <input
                type="file"
                accept="audio/*"
                onChange={addAudioTrack}
                className="hidden"
                id="audio-upload"
              />
              <label htmlFor="audio-upload" className="cursor-pointer">
                <Music className="w-8 h-8 mx-auto mb-2" />
                <p>Click to upload audio</p>
              </label>
            </div>
            
            {audioTracks.length > 0 && (
              <div className="space-y-3">
                {audioTracks.map((track, i) => (
                  <div key={track.id} className="bg-gray-800 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium truncate">{track.name}</span>
                      <button
                        onClick={() => removeAudioTrack(track.id)}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Volume2 className="w-4 h-4" />
                        <input
                          type="range"
                          min="0"
                          max="2"
                          step="0.1"
                          value={track.gain}
                          onChange={(e) => updateAudioTrack(track.id, 'gain', parseFloat(e.target.value))}
                          className="flex-1"
                        />
                        <span className="text-sm w-10">{track.gain.toFixed(1)}</span>
                      </div>
                      
                      <div className="flex gap-2">
                        <button
                          onClick={() => updateAudioTrack(track.id, 'mute', !track.mute)}
                          className={`flex-1 py-1 px-2 rounded text-sm ${
                            track.mute ? 'bg-red-600' : 'bg-gray-600'
                          }`}
                        >
                          {track.mute ? 'Muted' : 'Mute'}
                        </button>
                        <button
                          onClick={() => updateAudioTrack(track.id, 'solo', !track.solo)}
                          className={`flex-1 py-1 px-2 rounded text-sm ${
                            track.solo ? 'bg-blue-600' : 'bg-gray-600'
                          }`}
                        >
                          {track.solo ? 'Solo' : 'Solo'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
        
      case "captions":
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Type className="w-5 h-5" />
              Captions
            </h3>
            
            <button
              onClick={generateCaptions}
              disabled={processing}
              className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 px-4 py-2 rounded flex items-center justify-center gap-2"
            >
              {processing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              Generate AI Captions
            </button>
            
            {captions.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium">Caption Style</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-sm">Font Size</label>
                    <input
                      type="number"
                      min="10"
                      max="50"
                      value={captionStyle.fontSize}
                      onChange={(e) => setCaptionStyle({...captionStyle, fontSize: parseInt(e.target.value)})}
                      className="w-full bg-gray-800 rounded px-2 py-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm">Color</label>
                    <input
                      type="color"
                      value={captionStyle.color}
                      onChange={(e) => setCaptionStyle({...captionStyle, color: e.target.value})}
                      className="w-full h-8 bg-gray-800 rounded"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="text-sm">Position</label>
                  <select
                    value={captionStyle.position}
                    onChange={(e) => setCaptionStyle({...captionStyle, position: e.target.value})}
                    className="w-full bg-gray-800 rounded px-2 py-1"
                  >
                    <option value="top">Top</option>
                    <option value="center">Center</option>
                    <option value="bottom">Bottom</option>
                  </select>
                </div>
              </div>
            )}
            
            {captions.length > 0 && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {captions.map((caption) => (
                  <div
                    key={caption.id}
                    className={`p-2 rounded cursor-pointer ${
                      selectedCaption?.id === caption.id ? 'bg-gray-700' : 'bg-gray-800'
                    }`}
                    onClick={() => setSelectedCaption(caption)}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="text-xs text-gray-400">
                          {formatTime(caption.start)} - {formatTime(caption.end)}
                        </div>
                        <div className="mt-1">{caption.text}</div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeCaption(caption.id);
                        }}
                        className="text-red-400 hover:text-red-300 ml-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
        
      case "color":
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Palette className="w-5 h-5" />
              Color Grading
            </h3>
            
            <div className="space-y-3">
              <div>
                <div className="flex justify-between mb-1">
                  <label>Brightness</label>
                  <span>{color.brightness.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={color.brightness}
                  onChange={(e) => setColor({...color, brightness: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <label>Contrast</label>
                  <span>{color.contrast.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={color.contrast}
                  onChange={(e) => setColor({...color, contrast: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <label>Saturation</label>
                  <span>{color.saturation.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="3"
                  step="0.1"
                  value={color.saturation}
                  onChange={(e) => setColor({...color, saturation: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <label>Hue</label>
                  <span>{color.hue.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="-180"
                  max="180"
                  step="1"
                  value={color.hue}
                  onChange={(e) => setColor({...color, hue: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <label>Gamma</label>
                  <span>{color.gamma.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="3"
                  step="0.1"
                  value={color.gamma}
                  onChange={(e) => setColor({...color, gamma: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
            </div>
            
            <button
              onClick={applyColorGrading}
              disabled={processing}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-4 py-2 rounded flex items-center justify-center gap-2"
            >
              {processing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Palette className="w-4 h-4" />}
              Apply Color Grading
            </button>
          </div>
        );
        
      case "filters":
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Video Filters
            </h3>
            
            <div className="space-y-3">
              <div>
                <div className="flex justify-between mb-1">
                  <label>Blur</label>
                  <span>{filters.blur.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="0.1"
                  value={filters.blur}
                  onChange={(e) => setFilters({...filters, blur: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <label>Sharpen</label>
                  <span>{filters.sharpen.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="5"
                  step="0.1"
                  value={filters.sharpen}
                  onChange={(e) => setFilters({...filters, sharpen: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <label>Vintage</label>
                  <span>{(filters.vintage * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={filters.vintage}
                  onChange={(e) => setFilters({...filters, vintage: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <label>Black & White</label>
                  <span>{(filters.blackwhite * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={filters.blackwhite}
                  onChange={(e) => setFilters({...filters, blackwhite: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <label>Warm</label>
                  <span>{(filters.warm * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={filters.warm}
                  onChange={(e) => setFilters({...filters, warm: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <label>Cold</label>
                  <span>{(filters.cold * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={filters.cold}
                  onChange={(e) => setFilters({...filters, cold: parseFloat(e.target.value)})}
                  className="w-full"
                />
              </div>
            </div>
            
            <button
              onClick={applyFilters}
              disabled={processing}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 px-4 py-2 rounded flex items-center justify-center gap-2"
            >
              {processing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Filter className="w-4 h-4" />}
              Apply Filters
            </button>
          </div>
        );
        
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800 p-4">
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
            <button
              onClick={() => setShowPreview(!showPreview)}
              className={`p-2 rounded ${showPreview ? 'bg-gray-700' : 'bg-gray-800'}`}
              title="Toggle Preview"
            >
              {showPreview ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
            </button>
            <button
              onClick={() => setShowTimeline(!showTimeline)}
              className={`p-2 rounded ${showTimeline ? 'bg-gray-700' : 'bg-gray-800'}`}
              title="Toggle Timeline"
            >
              <Clock className="w-5 h-5" />
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-600 hover:bg-blue-700 p-2 rounded"
              title="Upload Video"
            >
              <Upload className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Sidebar - Tools */}
        <div className="w-full lg:w-64 bg-gray-900 border-r border-gray-800 overflow-y-auto">
          <div className="p-4">
            <h2 className="text-lg font-semibold mb-4">Editing Tools</h2>
            
            <div className="space-y-1">
              <button
                onClick={() => setSelectedTool("trim")}
                className={`w-full flex items-center gap-3 p-3 rounded ${
                  selectedTool === "trim" ? "bg-gray-800" : "hover:bg-gray-800"
                }`}
              >
                <Scissors className="w-5 h-5" />
                Trim
              </button>
              
              <button
                onClick={() => setSelectedTool("audio")}
                className={`w-full flex items-center gap-3 p-3 rounded ${
                  selectedTool === "audio" ? "bg-gray-800" : "hover:bg-gray-800"
                }`}
              >
                <Music className="w-5 h-5" />
                Audio
              </button>
              
              <button
                onClick={() => setSelectedTool("captions")}
                className={`w-full flex items-center gap-3 p-3 rounded ${
                  selectedTool === "captions" ? "bg-gray-800" : "hover:bg-gray-800"
                }`}
              >
                <Type className="w-5 h-5" />
                Captions
              </button>
              
              <button
                onClick={() => setSelectedTool("color")}
                className={`w-full flex items-center gap-3 p-3 rounded ${
                  selectedTool === "color" ? "bg-gray-800" : "hover:bg-gray-800"
                }`}
              >
                <Palette className="w-5 h-5" />
                Color
              </button>
              
              <button
                onClick={() => setSelectedTool("filters")}
                className={`w-full flex items-center gap-3 p-3 rounded ${
                  selectedTool === "filters" ? "bg-gray-800" : "hover:bg-gray-800"
                }`}
              >
                <Filter className="w-5 h-5" />
                Filters
              </button>
            </div>
          </div>
          
          {/* Tool Panel */}
          <div className="p-4 border-t border-gray-800">
            {renderToolPanel()}
          </div>
        </div>

        {/* Center - Video Preview */}
        <div className="flex-1 flex flex-col">
          {showPreview && (
            <div className="flex-1 flex items-center justify-center p-4 bg-gray-950">
              {previewUrl ? (
                <div className="relative w-full max-w-4xl">
                  <video
                    ref={videoRef}
                    src={previewUrl}
                    className="w-full rounded-lg shadow-2xl"
                    style={{
                      filter: `
                        brightness(${color.brightness})
                        contrast(${color.contrast})
                        saturate(${color.saturation})
                        hue-rotate(${color.hue}deg)
                        gamma(${color.gamma})
                        blur(${filters.blur}px)
                      `
                    }}
                    onLoadedMetadata={handleVideoLoadedMetadata}
                    onTimeUpdate={handleVideoTimeUpdate}
                  />
                  
                  {/* Video Controls Overlay */}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => seekVideo(Math.max(0, currentTime - 10))}
                        className="p-2 rounded-full bg-black bg-opacity-50 hover:bg-opacity-70"
                      >
                        <SkipBack className="w-4 h-4" />
                      </button>
                      
                      <button
                        onClick={togglePlayPause}
                        className="p-3 rounded-full bg-black bg-opacity-50 hover:bg-opacity-70"
                      >
                        {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                      </button>
                      
                      <button
                        onClick={() => seekVideo(Math.min(duration, currentTime + 10))}
                        className="p-2 rounded-full bg-black bg-opacity-50 hover:bg-opacity-70"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                      
                      <div className="flex-1">
                        <div className="relative">
                          <div className="h-1 bg-gray-600 rounded">
                            <div
                              className="h-1 bg-red-500 rounded"
                              style={{ width: `${(currentTime / duration) * 100}%` }}
                            />
                          </div>
                          <input
                            type="range"
                            min="0"
                            max={duration}
                            value={currentTime}
                            onChange={(e) => seekVideo(parseFloat(e.target.value))}
                            className="absolute inset-0 w-full opacity-0 cursor-pointer"
                          />
                        </div>
                        <div className="flex justify-between text-xs mt-1">
                          <span>{formatTime(currentTime)}</span>
                          <span>{formatTime(duration)}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button
                          onClick={toggleMute}
                          className="p-2 rounded-full bg-black bg-opacity-50 hover:bg-opacity-70"
                        >
                          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        </button>
                        
                        <div className="w-24">
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={volume}
                            onChange={(e) => changeVolume(parseFloat(e.target.value))}
                            className="w-full"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Trim Markers */}
                  {selectedTool === "trim" && (
                    <div className="absolute top-0 bottom-0 left-0 right-0 pointer-events-none">
                      <div
                        className="absolute top-0 bottom-0 bg-blue-500 bg-opacity-20 border-l-2 border-blue-500"
                        style={{ left: `${(trimStart / duration) * 100}%` }}
                      >
                        <div className="absolute top-4 -left-1 bg-blue-500 text-white text-xs px-1 py-0.5 rounded">
                          Start
                        </div>
                      </div>
                      
                      <div
                        className="absolute top-0 bottom-0 bg-red-500 bg-opacity-20 border-r-2 border-red-500"
                        style={{ left: `${(trimEnd / duration) * 100}%` }}
                      >
                        <div className="absolute top-4 -right-1 bg-red-500 text-white text-xs px-1 py-0.5 rounded">
                          End
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center">
                  <div className="w-64 h-64 mx-auto mb-4 bg-gray-800 rounded-lg flex items-center justify-center">
                    <Video className="w-16 h-16 text-gray-600" />
                  </div>
                  <p className="text-gray-400 mb-4">No video loaded</p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded flex items-center gap-2 mx-auto"
                  >
                    <Upload className="w-4 h-4" />
                    Upload Video
                  </button>
                </div>
              )}
            </div>
          )}
          
          {/* Timeline */}
          {showTimeline && (
            <div className="h-48 bg-gray-900 border-t border-gray-800 p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium">Timeline</h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setTimelineScale(Math.max(0.5, timelineScale - 0.5))}
                    className="p-1 rounded hover:bg-gray-800"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <span className="text-xs">{Math.round(timelineScale * 100)}%</span>
                  <button
                    onClick={() => setTimelineScale(Math.min(3, timelineScale + 0.5))}
                    className="p-1 rounded hover:bg-gray-800"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="relative h-32 bg-gray-800 rounded overflow-hidden" ref={timelineRef}>
                {previewUrl && (
                  <div
                    className="absolute inset-0 flex"
                    style={{
                      transform: `scaleX(${timelineScale})`,
                      transformOrigin: 'left center'
                    }}
                  >
                    {/* Video Track */}
                    <div className="h-8 bg-blue-600 relative">
                      <div className="absolute inset-0 flex items-center justify-center text-xs">
                        Main Video
                      </div>
                    </div>
                    
                    {/* Audio Tracks */}
                    {audioTracks.map((track, i) => (
                      <div
                        key={track.id}
                        className={`h-6 ${track.mute ? 'bg-gray-600' : 'bg-green-600'} relative`}
                        style={{ top: `${(i + 1) * 32}px` }}
                      >
                        <div className="absolute inset-0 flex items-center justify-between px-2 text-xs">
                          <span className="truncate">{track.name}</span>
                          {track.mute && <VolumeX className="w-3 h-3" />}
                        </div>
                      </div>
                    ))}
                    
                    {/* Caption Track */}
                    {captions.length > 0 && (
                      <div className="h-6 bg-purple-600 relative" style={{ top: `${(audioTracks.length + 1) * 32}px` }}>
                        <div className="absolute inset-0 flex items-center px-2 text-xs">
                          Captions
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar - Export Settings */}
        <div className="w-full lg:w-80 bg-gray-900 border-l border-gray-800 overflow-y-auto">
          <div className="p-4">
            <h2 className="text-lg font-semibold mb-4">Export Settings</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Resolution</label>
                <select
                  value={exportSettings.resolution}
                  onChange={(e) => setExportSettings({...exportSettings, resolution: e.target.value})}
                  className="w-full bg-gray-800 rounded px-3 py-2"
                >
                  <option value="720p">720p (1280×720)</option>
                  <option value="1080p">1080p (1920×1080)</option>
                  <option value="4K">4K (3840×2160)</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Format</label>
                <select
                  value={exportSettings.format}
                  onChange={(e) => setExportSettings({...exportSettings, format: e.target.value})}
                  className="w-full bg-gray-800 rounded px-3 py-2"
                >
                  <option value="mp4">MP4</option>
                  <option value="webm">WebM</option>
                  <option value="mov">MOV</option>
                  <option value="avi">AVI</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Quality</label>
                <select
                  value={exportSettings.quality}
                  onChange={(e) => setExportSettings({...exportSettings, quality: e.target.value})}
                  className="w-full bg-gray-800 rounded px-3 py-2"
                >
                  <option value="low">Low (Smaller File)</option>
                  <option value="medium">Medium</option>
                  <option value="high">High (Larger File)</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Frame Rate</label>
                <select
                  value={exportSettings.fps}
                  onChange={(e) => setExportSettings({...exportSettings, fps: parseInt(e.target.value)})}
                  className="w-full bg-gray-800 rounded px-3 py-2"
                >
                  <option value="24">24 fps</option>
                  <option value="30">30 fps</option>
                  <option value="60">60 fps</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">
                  Bitrate (kbps): {exportSettings.bitrate}
                </label>
                <input
                  type="range"
                  min="1000"
                  max="20000"
                  step="500"
                  value={exportSettings.bitrate}
                  onChange={(e) => setExportSettings({...exportSettings, bitrate: parseInt(e.target.value)})}
                  className="w-full"
                />
              </div>
              
              <button
                onClick={exportVideo}
                disabled={processing || !file}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 px-4 py-2 rounded flex items-center justify-center gap-2"
              >
                {processing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Export & Upload
              </button>
              
              {uploadProgress > 0 && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Upload Progress</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-800 rounded h-2">
                    <div
                      className="bg-green-500 h-2 rounded"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="fixed bottom-4 right-4 space-y-2 z-50">
        {notifications.map(notification => (
          <div
            key={notification.id}
            className={`p-3 rounded-lg shadow-lg flex items-start gap-2 max-w-sm ${
              notification.type === 'error' ? 'bg-red-900' :
              notification.type === 'success' ? 'bg-green-900' :
              'bg-blue-900'
            }`}
          >
            {notification.type === 'error' && <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />}
            {notification.type === 'success' && <Check className="w-5 h-5 flex-shrink-0 mt-0.5" />}
            {notification.type === 'info' && <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />}
            <p className="text-sm">{notification.message}</p>
          </div>
        ))}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        onChange={handleVideoUpload}
        className="hidden"
      />
    </div>
  );
}
