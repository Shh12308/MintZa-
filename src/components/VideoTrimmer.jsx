// src/components/VideoTrimmer.jsx
import React, { useRef, useState, useEffect } from "react";

/**
 * Minimal video trimmer UI using HTMLVideoElement.
 * For production use proper trimming with ffmpeg.wasm or server-side trimming.
 */

export default function VideoTrimmer({ file, onDone, onCancel }) {
  const videoRef = useRef(null);
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const v = videoRef.current;
    v.src = url;
    v.onloadedmetadata = () => {
      setDuration(v.duration);
      setEnd(v.duration);
    };
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const exportTrim = async () => {
    // Without ffmpeg.wasm we can't re-encode on client — fallback: send start/end to backend to trim or upload full file
    // Here we just call onDone with { file, start, end } for backend trimming.
    onDone({ file, start, end });
  };

  return (
    <div className="video-trimmer fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4">
      <div className="bg-white rounded-lg p-4 w-full max-w-3xl">
        <video ref={videoRef} controls className="w-full rounded mb-3" />
        <div className="flex items-center gap-2 mb-3">
          <label>Start</label>
          <input type="range" min={0} max={duration} step={0.1} value={start} onChange={(e) => setStart(parseFloat(e.target.value))} />
          <span>{start.toFixed(1)}s</span>
        </div>
        <div className="flex items-center gap-2 mb-3">
          <label>End</label>
          <input type="range" min={0} max={duration} step={0.1} value={end} onChange={(e) => setEnd(parseFloat(e.target.value))} />
          <span>{end.toFixed(1)}s</span>
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="px-3 py-2 bg-gray-300 rounded">Cancel</button>
          <button onClick={exportTrim} className="px-3 py-2 bg-green-600 text-white rounded">Trim & Upload</button>
        </div>
      </div>
    </div>
  );
}
