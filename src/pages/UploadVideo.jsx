import { useState } from "react";

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [fileURL, setFileURL] = useState(null);
  const [title, setTitle] = useState("");
  const [isForKids, setIsForKids] = useState(false);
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

  const handleUpload = async () => {
    if (!file || !title) return alert("Add a title and select a file");

    try {
      setStatus((s) => ({ ...s, upload: "loading" }));

      // 1) Get presigned URL
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/s3-upload-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, filetype: file.type }),
      });
      const { url, key } = await res.json();

      // 2) Show local preview
      setFileURL(URL.createObjectURL(file));

      // 3) Upload to S3 with progress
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

      // 4) SSE connection for moderation
      const sse = new EventSource(`${import.meta.env.VITE_BACKEND_URL}/moderate-video-sse?key=${key}&isForKids=${isForKids}`);
      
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
      alert("Upload or moderation failed");
      setStatus({ upload: "failed", thumbnail: "failed", transcription: "failed", textModeration: "failed" });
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
    <div className="min-h-screen bg-gray-900 text-white p-6 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Upload Video</h1>

      <input
        type="text"
        placeholder="Video Title"
        className="p-2 mb-4 rounded w-full text-black"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <input
        type="file"
        accept="video/*"
        onChange={(e) => setFile(e.target.files[0])}
        className="mb-4"
      />

      <div className="mb-4">
        <label>
          <input
            type="checkbox"
            checked={isForKids}
            onChange={(e) => setIsForKids(e.target.checked)}
          />{" "}
          Made for Kids
        </label>
      </div>

      <button
        className="bg-blue-500 px-4 py-2 rounded hover:bg-blue-600 mb-6"
        onClick={handleUpload}
      >
        Upload & Moderate
      </button>

      {/* Video Preview */}
      {fileURL && (
        <div className="mb-6">
          <video
            src={fileURL}
            controls
            className="w-full rounded border"
          />
        </div>
      )}

      {/* Upload Progress */}
      {status.upload === "loading" && (
        <div className="mb-4">
          <span>Upload Progress: {uploadProgress}%</span>
          <div className="w-full bg-gray-700 h-2 rounded mt-1">
            <div className="bg-blue-500 h-2 rounded" style={{ width: `${uploadProgress}%` }}></div>
          </div>
        </div>
      )}

      {/* Moderation Step Status */}
      <div className="space-y-2 mb-6">
        <div>{renderSpinner(status.thumbnail)}Thumbnail Extraction</div>
        <div>{renderSpinner(status.transcription)}Transcription</div>
        <div>{renderSpinner(status.textModeration)}Text Moderation</div>
      </div>

      {/* Thumbnail Previews */}
      {thumbnails.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-6">
          {thumbnails.map((t, i) => (
            <img key={i} src={`data:image/jpeg;base64,${t}`} className="rounded border" alt={`Thumbnail ${i + 1}`} />
          ))}
        </div>
      )}

      {/* Transcript */}
      {transcript && (
        <div className="p-4 bg-gray-800 rounded mb-4">
          <h2 className="font-bold text-xl mb-2">Transcript</h2>
          <pre className="text-sm whitespace-pre-wrap">{transcript}</pre>
        </div>
      )}

      {/* Text Moderation */}
      {textMod && (
        <div className="p-4 bg-gray-800 rounded mb-4">
          <h2 className="font-bold text-xl mb-2">Text Moderation</h2>
          <pre className="text-xs">{JSON.stringify(textMod, null, 2)}</pre>
        </div>
      )}

      {/* Final Safe / Not Safe */}
      {safe !== null && (
        <div className={`p-4 rounded ${safe ? "bg-green-600" : "bg-red-600"}`}>
          <h2 className="font-bold text-xl">{safe ? "✅ Video is Safe" : "❌ Video is Not Safe"}</h2>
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
