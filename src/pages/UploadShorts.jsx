import { useState, useRef } from "react";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

export default function ShortsRecorder() {
  const [recording, setRecording] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const videoRef = useRef();
  const mediaRecorderRef = useRef();
  const chunksRef = useRef([]);

  const startRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return alert("Camera not supported on this device");
    }

    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    videoRef.current.srcObject = stream;

    mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: "video/webm" });
    chunksRef.current = [];

    mediaRecorderRef.current.ondataavailable = (e) => chunksRef.current.push(e.data);
    mediaRecorderRef.current.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      setFile(blob);
      setPreviewUrl(URL.createObjectURL(blob));
    };

    mediaRecorderRef.current.start();
    setRecording(true);
  };

  const stopRecording = () => {
    mediaRecorderRef.current.stop();
    videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    setRecording(false);
  };

  const uploadVideo = async () => {
    if (!file) return alert("No video to upload");
    if (file.size > 100 * 1024 * 1024) return alert("File too large (max 100MB)");

    setUploading(true);

    // 1️⃣ Get pre-signed S3 URL from backend
    const filename = `shorts-${Date.now()}.webm`;
    const res = await fetch(`${BACKEND_URL}/api/s3-upload-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename, filetype: file.type }),
      credentials: "include",
    });

    const { url, key } = await res.json();
    if (!url) return alert("Failed to get upload URL");

    // 2️⃣ Upload video to S3
    await fetch(url, { method: "PUT", body: file, headers: { "Content-Type": file.type } });

    // 3️⃣ Notify backend that upload completed
    const metaRes = await fetch(`${BACKEND_URL}/api/shorts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, title: "My Short Video" }),
      credentials: "include",
    });

    const data = await metaRes.json();
    setUploading(false);

    if (data.success) {
      alert("Upload successful!");
      setFile(null);
      setPreviewUrl("");
    } else {
      alert("Upload failed: " + data.error);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 space-y-4">
      <h2 className="text-2xl font-bold">Record a Short</h2>

      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-80 h-144 bg-gray-800 rounded-lg"
        src={previewUrl}
      />

      <div className="flex items-center gap-4">
        {!recording ? (
          <button
            onClick={startRecording}
            className="w-16 h-16 rounded-full bg-red-600 animate-pulse flex items-center justify-center"
          />
        ) : (
          <button
            onClick={stopRecording}
            className="w-16 h-16 rounded-full bg-gray-700 flex items-center justify-center"
          >
            ■
          </button>
        )}
      </div>

      {file && (
        <div className="flex flex-col items-center gap-2">
          <button
            onClick={uploadVideo}
            disabled={uploading}
            className="bg-blue-500 hover:bg-blue-600 px-6 py-2 rounded"
          >
            {uploading ? "Uploading..." : "Upload Short"}
          </button>
        </div>
      )}

      {/* Placeholder for side options */}
      <div className="flex gap-4 mt-4">
        <button className="px-3 py-1 bg-gray-700 rounded">Add Music</button>
        <button className="px-3 py-1 bg-gray-700 rounded">Filters/Effects</button>
        <button className="px-3 py-1 bg-gray-700 rounded">Preview</button>
      </div>
    </div>
  );
}
