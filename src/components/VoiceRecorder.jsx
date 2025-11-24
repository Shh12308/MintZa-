// src/components/VoiceRecorder.jsx
import React, { useState, useRef } from "react";

export default function VoiceRecorder({ onRecordingComplete }) {
  const [recording, setRecording] = useState(false);
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return alert("Microphone not supported");
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    mediaRef.current = recorder;
    chunksRef.current = [];
    recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      onRecordingComplete && onRecordingComplete(blob);
      stream.getTracks().forEach(t => t.stop());
    };
    recorder.start();
    setRecording(true);
  };

  const stop = () => {
    if (mediaRef.current && mediaRef.current.state !== "inactive") {
      mediaRef.current.stop();
      setRecording(false);
    }
  };

  return (
    <div className="voice-recorder inline-flex items-center gap-2">
      {!recording ? (
        <button onClick={start} className="px-3 py-2 bg-gray-800 rounded">🎙️</button>
      ) : (
        <button onClick={stop} className="px-3 py-2 bg-red-600 rounded">■ Stop</button>
      )}
    </div>
  );
}
