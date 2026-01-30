import { useState, useRef, useEffect } from "react";
import { createFFmpeg, fetchFile } from "@ffmpeg/ffmpeg";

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

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(10);

  const [audioTracks, setAudioTracks] = useState([]);
  const [captions, setCaptions] = useState([]);
  const [color, setColor] = useState({
    brightness: 1,
    contrast: 1,
    saturation: 1
  });

  const [export4K, setExport4K] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processing, setProcessing] = useState(false);

  /* ================= FILE LOAD ================= */

  const handleVideoUpload = (e) => {
    const f = e.target.files[0];
    if (!f) return;

    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  };

  /* ================= TRIM USING FFMPEG ================= */

  const trimVideo = async () => {
    if (!file) return;
    setProcessing(true);

    await loadFFmpeg();

    ffmpeg.FS("writeFile", "input.mp4", await fetchFile(file));

    await ffmpeg.run(
      "-i", "input.mp4",
      "-ss", `${trimStart}`,
      "-to", `${trimEnd}`,
      "-c:v", "libx264",
      "-c:a", "aac",
      "output.mp4"
    );

    const data = ffmpeg.FS("readFile", "output.mp4");
    const blob = new Blob([data.buffer], { type: "video/mp4" });

    setFile(blob);
    setPreviewUrl(URL.createObjectURL(blob));
    setProcessing(false);
  };

  /* ================= MULTI TRACK AUDIO MIXER ================= */

  const addAudioTrack = (e) => {
    const f = e.target.files[0];
    if (!f) return;

    setAudioTracks(prev => [
      ...prev,
      { file: f, gain: 1, mute: false }
    ]);
  };

  /* ================= WHISPER CAPTIONS ================= */

  const generateCaptions = async () => {
    if (!file) return;

    const form = new FormData();
    form.append("file", file);

    const res = await fetch(`${BACKEND_URL}/api/whisper`, {
      method: "POST",
      body: form
    });

    const data = await res.json();
    setCaptions(data.segments || []);
  };

  /* ================= EXPORT ================= */

  const exportVideo = async () => {
    if (!file) return;

    setProcessing(true);
    await loadFFmpeg();

    ffmpeg.FS("writeFile", "final.mp4", await fetchFile(file));

    if (export4K) {
      await ffmpeg.run(
        "-i", "final.mp4",
        "-vf", "scale=3840:2160",
        "-c:v", "libx264",
        "4k.mp4"
      );
    }

    const outputName = export4K ? "4k.mp4" : "final.mp4";
    const data = ffmpeg.FS("readFile", outputName);
    const finalBlob = new Blob([data.buffer], { type: "video/mp4" });

    await uploadToS3(finalBlob);
    setProcessing(false);
  };

  /* ================= UPLOAD ================= */

  const uploadToS3 = async (blob) => {

    const filename = `video-${Date.now()}.mp4`;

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

      xhr.onload = () =>
        xhr.status === 200 ? resolve() : reject();

      xhr.onerror = reject;
      xhr.setRequestHeader("Content-Type", blob.type);
      xhr.send(blob);
    });
  };

  /* ================= RENDER ================= */

  return (
    <div className="min-h-screen bg-black text-white p-6 space-y-6">

      <h1 className="text-3xl font-bold">Pro Video Upload Studio</h1>

      {/* Upload */}
      <input type="file" accept="video/*" onChange={handleVideoUpload} />

      {previewUrl && (
        <video
          ref={videoRef}
          src={previewUrl}
          controls
          className="w-full max-w-2xl rounded"
          style={{
            filter: `
              brightness(${color.brightness})
              contrast(${color.contrast})
              saturate(${color.saturation})
            `
          }}
        />
      )}

      {/* Trim */}
      <div className="space-y-2">
        <h2 className="font-bold">Trim</h2>
        <input type="number" value={trimStart}
          onChange={(e) => setTrimStart(e.target.value)} />
        <input type="number" value={trimEnd}
          onChange={(e) => setTrimEnd(e.target.value)} />
        <button onClick={trimVideo} className="bg-blue-600 px-4 py-2 rounded">
          Apply Trim
        </button>
      </div>

      {/* Audio */}
      <div>
        <h2 className="font-bold">Multi Track Audio</h2>
        <input type="file" accept="audio/*" onChange={addAudioTrack} />
        {audioTracks.map((track, i) => (
          <div key={i} className="flex gap-3 items-center">
            <span>{track.file.name}</span>
            <input type="range" min="0" max="2" step="0.1"
              value={track.gain}
              onChange={(e) => {
                const newTracks = [...audioTracks];
                newTracks[i].gain = e.target.value;
                setAudioTracks(newTracks);
              }}
            />
          </div>
        ))}
      </div>

      {/* Captions */}
      <div>
        <h2 className="font-bold">AI Captions</h2>
        <button onClick={generateCaptions}
          className="bg-purple-600 px-4 py-2 rounded">
          Generate Captions
        </button>

        {captions.map((c, i) => (
          <div key={i} className="text-sm text-gray-300">
            {c.start} - {c.end}: {c.text}
          </div>
        ))}
      </div>

      {/* Color Grading */}
      <div>
        <h2 className="font-bold">Color Grading</h2>
        Brightness
        <input type="range" min="0" max="2" step="0.1"
          value={color.brightness}
          onChange={(e) =>
            setColor({ ...color, brightness: e.target.value })
          }
        />
        Contrast
        <input type="range" min="0" max="2" step="0.1"
          value={color.contrast}
          onChange={(e) =>
            setColor({ ...color, contrast: e.target.value })
          }
        />
        Saturation
        <input type="range" min="0" max="3" step="0.1"
          value={color.saturation}
          onChange={(e) =>
            setColor({ ...color, saturation: e.target.value })
          }
        />
      </div>

      {/* Export */}
      <div>
        <label className="flex items-center gap-2">
          <input type="checkbox"
            checked={export4K}
            onChange={(e) => setExport4K(e.target.checked)} />
          Export in 4K
        </label>

        <button
          onClick={exportVideo}
          disabled={processing}
          className="bg-green-600 px-6 py-2 rounded mt-2">
          {processing ? "Processing..." : "Export & Upload"}
        </button>
      </div>

      {/* Upload Progress */}
      {uploadProgress > 0 && (
        <div className="w-full bg-gray-800 rounded h-3 mt-4">
          <div
            className="bg-green-500 h-3 rounded"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}

    </div>
  );
}
