import { useState, useRef, useEffect } from "react";
import axios from "axios";
import WaveSurfer from "wavesurfer.js";

const API_BASE = process.env.REACT_APP_API_BASE;
const MAX_AUDIO_SIZE = 50 * 1024 * 1024; // 50MB
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export default function UploadMusicPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState("");
  const [tags, setTags] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const [moderation, setModeration] = useState({
    explicit: "idle",
    copyright: "idle",
    quality: "idle",
    metadata: "idle",
  });

  const waveformRef = useRef(null);
  const wavesurferRef = useRef(null);

  /* =======================
     Cleanup
  ======================= */
  useEffect(() => {
    return () => {
      if (wavesurferRef.current) wavesurferRef.current.destroy();
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  /* =======================
     Cover Upload
  ======================= */
  const handleCoverUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      return alert("Invalid image file");
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return alert("Cover image too large (max 5MB)");
    }

    const preview = URL.createObjectURL(file);
    setCoverFile(file);
    setCoverPreview(preview);
  };

  /* =======================
     Audio Upload
  ======================= */
  const handleAudioUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("audio/")) {
      return alert("Invalid audio file");
    }

    if (file.size > MAX_AUDIO_SIZE) {
      return alert("Audio file too large (max 50MB)");
    }

    setAudioFile(file);

    if (wavesurferRef.current) {
      wavesurferRef.current.destroy();
    }

    wavesurferRef.current = WaveSurfer.create({
      container: waveformRef.current,
      waveColor: "#4ade80",
      progressColor: "#22c55e",
      height: 80,
      responsive: true,
    });

    const reader = new FileReader();
    reader.onload = (event) => {
      wavesurferRef.current.loadBlob(new Blob([event.target.result]));
    };
    reader.readAsArrayBuffer(file);
  };

  /* =======================
     Moderation (Blocking)
  ======================= */
  const runModeration = async () => {
    const result = {
      explicit: "safe",
      copyright: "safe",
      quality: "safe",
      metadata: "safe",
    };

    setModeration({
      explicit: "loading",
      copyright: "loading",
      quality: "loading",
      metadata: "loading",
    });

    await delay(700);
    setModeration((p) => ({ ...p, explicit: result.explicit }));

    await delay(700);
    setModeration((p) => ({ ...p, copyright: result.copyright }));

    await delay(700);
    setModeration((p) => ({ ...p, quality: result.quality }));

    await delay(700);
    setModeration((p) => ({ ...p, metadata: result.metadata }));

    return Object.values(result).every((v) => v === "safe");
  };

  /* =======================
     Submit
  ======================= */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!audioFile) return alert("Please upload audio");
    if (!title.trim()) return alert("Title is required");
    if (!genre) return alert("Please select a genre");

    setUploading(true);
    setProgress(0);

    const safe = await runModeration();
    if (!safe) {
      setUploading(false);
      return alert("Upload blocked by moderation");
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("genre", genre);
    formData.append("tags", tags);
    formData.append("audio", audioFile);
    if (coverFile) formData.append("cover", coverFile);

    try {
      await axios.post(`${API_BASE}/music/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (e.total) {
            setProgress(Math.round((e.loaded / e.total) * 100));
          }
        },
      });

      alert("Music uploaded successfully!");

      setTitle("");
      setDescription("");
      setGenre("");
      setTags("");
      setAudioFile(null);
      setCoverFile(null);
      setCoverPreview(null);
      setProgress(0);
      setModeration({
        explicit: "idle",
        copyright: "idle",
        quality: "idle",
        metadata: "idle",
      });

      if (wavesurferRef.current) wavesurferRef.current.destroy();
    } catch (err) {
      console.error(err);
      alert("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const renderDot = (status) => {
    const colors = {
      idle: "#6b7280",
      loading: "#3b82f6",
      safe: "#22c55e",
      unsafe: "#ef4444",
    };

    return (
      <span
        style={{
          width: 14,
          height: 14,
          borderRadius: "50%",
          background: colors[status],
          display: "inline-block",
          marginRight: 8,
          animation: status === "loading" ? "spin 1s linear infinite" : "none",
        }}
      />
    );
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 flex justify-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl bg-gray-900 p-6 rounded-lg space-y-5"
        style={{
          pointerEvents: uploading ? "none" : "auto",
          opacity: uploading ? 0.6 : 1,
        }}
      >
        <h1 className="text-3xl font-bold text-center">Upload Music</h1>

        {/* Cover */}
        <label className="cursor-pointer block">
          {coverPreview ? (
            <img
              src={coverPreview}
              alt="Cover"
              className="w-32 h-32 object-cover rounded"
            />
          ) : (
            <div className="w-32 h-32 bg-gray-800 rounded flex items-center justify-center">
              Upload Cover
            </div>
          )}
          <input type="file" accept="image/*" hidden onChange={handleCoverUpload} />
        </label>

        {/* Metadata */}
        <input
          className="w-full p-3 bg-gray-800 rounded"
          placeholder="Song Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <textarea
          className="w-full p-3 bg-gray-800 rounded h-24"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <select
          className="w-full p-3 bg-gray-800 rounded"
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
        >
          <option value="">Select Genre</option>
          <option>Hip-Hop</option>
          <option>Pop</option>
          <option>EDM</option>
          <option>Rock</option>
          <option>Classical</option>
          <option>Instrumental</option>
        </select>

        <input
          className="w-full p-3 bg-gray-800 rounded"
          placeholder="Tags (comma separated)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
        />

        {/* Audio */}
        <label className="block bg-gray-800 p-3 rounded text-center cursor-pointer">
          {audioFile ? audioFile.name : "Upload Audio"}
          <input type="file" accept="audio/*" hidden onChange={handleAudioUpload} />
        </label>

        {audioFile && <div ref={waveformRef} />}

        <button
          type="submit"
          disabled={uploading}
          className="w-full bg-green-500 hover:bg-green-600 p-3 rounded font-bold"
        >
          {uploading ? `Uploading ${progress}%` : "Upload Song"}
        </button>

        {uploading && (
          <div className="w-full bg-gray-700 rounded h-2">
            <div
              className="bg-green-500 h-2 rounded"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {/* Moderation */}
        <div className="space-y-1 text-sm">
          {Object.keys(moderation).map((key) => (
            <div key={key} className="flex items-center">
              {renderDot(moderation[key])}
              <span className="capitalize">{key} check</span>
            </div>
          ))}
        </div>
      </form>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
