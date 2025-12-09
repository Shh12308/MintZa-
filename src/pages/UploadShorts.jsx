import { useState, useRef } from "react";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

export default function ShortsUploader() {
  const [recording, setRecording] = useState(false);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [isForKids, setIsForKids] = useState(false);
  const [cameraFacing, setCameraFacing] = useState("user"); // user/front or environment/back
  const [status, setStatus] = useState({
    upload: "idle",
    thumbnail: "idle",
    transcription: "idle",
    textModeration: "idle",
  });
  const [thumbnails, setThumbnails] = useState([]);
  const [transcript, setTranscript] = useState("");
  const [textMod, setTextMod] = useState(null);
  const [safe, setSafe] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const videoRef = useRef();
  const mediaRecorderRef = useRef();
  const chunksRef = useRef([]);
  const recordingTimeoutRef = useRef();

  const startRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return alert("Camera not supported");
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: cameraFacing },
      audio: true,
    });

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

    // Stop automatically after 10 minutes
    recordingTimeoutRef.current = setTimeout(stopRecording, 10 * 60 * 1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
    setRecording(false);
    clearTimeout(recordingTimeoutRef.current);
  };

  const switchCamera = () => {
    setCameraFacing(prev => (prev === "user" ? "environment" : "user"));
  };

  const uploadVideo = async () => {
    if (!file) return alert("No video to upload");

    setUploading(true);
    setStatus({ upload: "loading", thumbnail: "idle", transcription: "idle", textModeration: "idle" });

    try {
      const filename = `shorts-${Date.now()}.webm`;

      // 1) Get presigned URL
      const res = await fetch(`${BACKEND_URL}/api/s3-upload-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename, filetype: file.type }),
      });
      const { url, key } = await res.json();

      // 2) Upload to S3 with progress
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", url);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => (xhr.status === 200 ? resolve() : reject(xhr.statusText));
        xhr.onerror = () => reject("Upload failed");
        xhr.setRequestHeader("Content-Type", file.type);
        xhr.send(file);
      });

      setStatus((s) => ({ ...s, upload: "done" }));

      // 3) SSE for moderation
      const sse = new EventSource(`${BACKEND_URL}/moderate-video-sse?key=${key}&isForKids=${isForKids}&shorts=true`);
      
      sse.addEventListener("thumbnail", (e) => {
        const data = JSON.parse(e.data);
        setStatus((s) => ({ ...s, thumbnail: data.status }));
        if (data.thumbnails) setThumbnails(data.thumbnails);
      });

      sse.addEventListener("transcription", (e) => {
        const data = JSON.parse(e.data);
        setStatus((s) => ({ ...s, transcription: data.status }));
        if (data.transcript) setTranscript(data.transcript);
      });

      sse.addEventListener("textModeration", (e) => {
        const data = JSON.parse(e.data);
        setStatus((s) => ({ ...s, textModeration: data.status }));
        if (data.textMod) setTextMod(data.textMod);
      });

      sse.addEventListener("result", (e) => {
        const data = JSON.parse(e.data);
        setSafe(data.safe);
        sse.close();
      });

      sse.addEventListener("error", (e) => {
        console.error("SSE error", e);
        sse.close();
      });

    } catch (err) {
      console.error(err);
      alert("Upload failed");
      setStatus({ upload: "failed", thumbnail: "failed", transcription: "failed", textModeration: "failed" });
    } finally {
      setUploading(false);
    }
  };

  const renderSpinner = (step) => {
    const color = {
      idle: "gray",
      loading: "blue",
      done: "green",
      failed: "red",
    }[step];

    return (
      <span
        style={{
          display: "inline-block",
          width: 16,
          height: 16,
          borderRadius: "50%",
          backgroundColor: color,
          marginRight: 8,
          animation: step === "loading" ? "spin 1s linear infinite" : "none",
        }}
      />
    );
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center p-4 space-y-4">
      <h1 className="text-2xl font-bold">Record a Short</h1>

      {/* Video Container */}
      <div className="video-container w-full max-w-[420px] aspect-[9/16] relative bg-gray-800 rounded-lg overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          src={previewUrl}
          className="w-full h-full object-cover"
        />
        {recording && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-red-500 font-bold">
            Recording...
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-6 mt-2">
        {!recording ? (
          <button
            onClick={startRecording}
            className="w-16 h-16 rounded-full bg-red-600 animate-pulse"
          />
        ) : (
          <button
            onClick={stopRecording}
            className="w-16 h-16 rounded-full bg-gray-700 flex items-center justify-center text-white"
          >
            ■
          </button>
        )}

        <button
          onClick={switchCamera}
          className="px-3 py-1 bg-gray-700 rounded"
        >
          Switch Camera
        </button>

        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={isForKids}
            onChange={(e) => setIsForKids(e.target.checked)}
          />
          Made for Kids
        </label>
      </div>

      {/* Upload */}
      {file && (
        <button
          onClick={uploadVideo}
          disabled={uploading}
          className="bg-blue-500 hover:bg-blue-600 px-6 py-2 rounded mt-2"
        >
          {uploading ? `Uploading ${uploadProgress}%` : "Upload Short"}
        </button>
      )}

      {/* Moderation Status */}
      <div className="space-y-1 mt-4 w-full max-w-[420px]">
        <div>{renderSpinner(status.upload)} Upload</div>
        <div>{renderSpinner(status.thumbnail)} Thumbnails</div>
        <div>{renderSpinner(status.transcription)} Transcription</div>
        <div>{renderSpinner(status.textModeration)} Text Moderation</div>
      </div>

      {/* Thumbnails */}
      {thumbnails.length > 0 && (
        <div className="grid grid-cols-3 gap-1 w-full max-w-[420px] mt-2">
          {thumbnails.map((t, i) => (
            <img key={i} src={`data:image/jpeg;base64,${t}`} className="w-full h-auto rounded" alt={`Thumbnail ${i + 1}`} />
          ))}
        </div>
      )}

      {/* Transcript */}
      {transcript && (
        <div className="p-2 bg-gray-800 rounded w-full max-w-[420px] mt-2">
          <h2 className="font-bold mb-1">Transcript</h2>
          <pre className="text-xs">{transcript}</pre>
        </div>
      )}

      {/* Text Moderation */}
      {textMod && (
        <div className="p-2 bg-gray-800 rounded w-full max-w-[420px] mt-2">
          <h2 className="font-bold mb-1">Text Moderation</h2>
          <pre className="text-xs">{JSON.stringify(textMod, null, 2)}</pre>
        </div>
      )}

      {/* Final Safety */}
      {safe !== null && (
        <div className={`p-2 rounded w-full max-w-[420px] mt-2 text-center ${safe ? "bg-green-600" : "bg-red-600"}`}>
          <h2 className="font-bold">{safe ? "✅ Video is Safe" : "❌ Video is Not Safe"}</h2>
        </div>
      )}

      <style>{`
        @keyframes spin { 
          from { transform: rotate(0deg); } 
          to { transform: rotate(360deg); } 
        }
      `}</style>
    </div>
  );
}
