// components/ClipCreator.jsx
import { useState, useRef, useCallback, useEffect } from "react";
import { BACKEND } from "../utils/api";
import { Scissors, Play, Pause, RotateCcw, Check, X, Clock } from "lucide-react";

export default function ClipCreator({ 
  videoRef, 
  streamId, 
  streamerId, 
  onClose,
  onClipCreated 
}) {
  const [isCreating, setIsCreating] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [title, setTitle] = useState("");
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);
  const previewTimeoutRef = useRef(null);

  const MAX_CLIP_DURATION = 60; // 60 seconds max

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
      setEndTime(Math.min(30, video.duration));
    };

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("timeupdate", handleTimeUpdate);

    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("timeupdate", handleTimeUpdate);
    };
  }, [videoRef]);

  const startClipCreation = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    
    setStartTime(video.currentTime);
    setEndTime(Math.min(video.currentTime + 30, duration));
    setIsCreating(true);
  }, [videoRef, duration]);

  const cancelClip = useCallback(() => {
    setIsCreating(false);
    setStartTime(0);
    setEndTime(0);
    setTitle("");
    setError(null);
  }, []);

  const previewClip = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    setIsPreviewing(true);
    video.currentTime = startTime;
    video.play();

    // Stop at end time
    const checkTime = () => {
      if (video.currentTime >= endTime) {
        video.pause();
        setIsPreviewing(false);
        return;
      }
      previewTimeoutRef.current = requestAnimationFrame(checkTime);
    };
    previewTimeoutRef.current = requestAnimationFrame(checkTime);
  }, [videoRef, startTime, endTime]);

  const stopPreview = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      video.pause();
      cancelAnimationFrame(previewTimeoutRef.current);
    }
    setIsPreviewing(false);
  }, [videoRef]);

  const submitClip = useCallback(async () => {
    if (endTime - startTime > MAX_CLIP_DURATION) {
      setError(`Clip must be ${MAX_CLIP_DURATION} seconds or less`);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${BACKEND}/api/clips/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          streamId,
          streamerId,
          startTime,
          endTime,
          title: title || "Untitled Clip",
          duration: endTime - startTime
        })
      });

      const data = await res.json();
      
      if (data.success) {
        onClipCreated?.(data.clip);
        cancelClip();
      } else {
        setError(data.message || "Failed to create clip");
      }
    } catch (err) {
      setError("Failed to create clip");
    } finally {
      setIsSubmitting(false);
    }
  }, [streamId, streamerId, startTime, endTime, title, onClipCreated, cancelClip]);

  const clipDuration = endTime - startTime;
  const isOverLimit = clipDuration > MAX_CLIP_DURATION;

  if (!isCreating) {
    return (
      <button
        onClick={startClipCreation}
        className="flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition-colors"
        title="Create Clip"
      >
        <Scissors className="w-4 h-4" />
        Clip
      </button>
    );
  }

  return (
    <div className="absolute bottom-16 left-4 right-4 bg-gray-900/95 backdrop-blur-sm rounded-xl p-4 border border-gray-700 z-30">
      {/* Timeline */}
      <div className="mb-4">
        <div className="relative h-8 bg-gray-800 rounded-lg overflow-hidden cursor-pointer"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickPosition = (e.clientX - rect.left) / rect.width;
            const newTime = clickPosition * duration;
            
            // Set start or end based on which is closer
            if (Math.abs(newTime - startTime) < Math.abs(newTime - endTime)) {
              setStartTime(newTime);
            } else {
              setEndTime(newTime);
            }
          }}
        >
          {/* Selection Range */}
          <div
            className="absolute top-0 h-full bg-blue-500/30 border-y-2 border-blue-500"
            style={{
              left: `${(startTime / duration) * 100}%`,
              width: `${((endTime - startTime) / duration) * 100}%`
            }}
          />
          
          {/* Playhead */}
          <div
            className="absolute top-0 h-full w-0.5 bg-white z-10"
            style={{ left: `${(currentTime / duration) * 100}%` }}
          />
          
          {/* Time markers */}
          <div className="absolute inset-0 flex items-center justify-between px-2">
            <span className="text-[10px] text-gray-400 font-mono">{formatTime(startTime)}</span>
            <span className={`text-[10px] font-mono ${isOverLimit ? "text-red-400" : "text-blue-400"}`}>
              {formatTime(clipDuration)}
            </span>
            <span className="text-[10px] text-gray-400 font-mono">{formatTime(endTime)}</span>
          </div>
        </div>
        
        {/* Fine-tune controls */}
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setStartTime(Math.max(0, startTime - 0.5))}
              className="p-1 hover:bg-gray-800 rounded"
            >
              ← Start
            </button>
            <button 
              onClick={() => setStartTime(Math.min(endTime - 1, startTime + 0.5))}
              className="p-1 hover:bg-gray-800 rounded"
            >
              → Start
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setEndTime(Math.max(startTime + 1, endTime - 0.5))}
              className="p-1 hover:bg-gray-800 rounded"
            >
              ← End
            </button>
            <button 
              onClick={() => setEndTime(Math.min(duration, endTime + 0.5))}
              className="p-1 hover:bg-gray-800 rounded"
            >
              → End
            </button>
          </div>
        </div>
      </div>

      {/* Title Input */}
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Give your clip a title..."
        className="w-full p-2 bg-gray-800 rounded-lg text-sm mb-3 focus:ring-1 focus:ring-blue-500 focus:outline-none"
        maxLength={100}
      />

      {/* Error */}
      {error && (
        <p className="text-sm text-red-400 mb-2">{error}</p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2">
        {isPreviewing ? (
          <button
            onClick={stopPreview}
            className="flex items-center gap-1 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-medium transition-colors"
          >
            <Pause className="w-4 h-4" />
            Stop Preview
          </button>
        ) : (
          <button
            onClick={previewClip}
            className="flex items-center gap-1 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-sm font-medium transition-colors"
          >
            <Play className="w-4 h-4" />
            Preview
          </button>
        )}
        
        <button
          onClick={submitClip}
          disabled={isSubmitting || isOverLimit}
          className="flex items-center gap-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg text-sm font-medium transition-colors"
        >
          <Check className="w-4 h-4" />
          {isSubmitting ? "Creating..." : "Create Clip"}
        </button>

        <button
          onClick={cancelClip}
          className="flex items-center gap-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition-colors"
        >
          <X className="w-4 h-4" />
          Cancel
        </button>
      </div>
    </div>
  );
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
