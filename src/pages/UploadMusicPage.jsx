import { useState, useRef } from "react";
import axios from "axios";
import WaveSurfer from "wavesurfer.js";

const API_BASE = process.env.REACT_APP_API_BASE;

export default function UploadMusicWithModeration() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState("");
  const [tags, setTags] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  // Moderation states
  const [moderation, setModeration] = useState({
    explicit: "idle",
    copyright: "idle",
    quality: "idle",
    metadata: "idle",
  });

  const waveformRef = useRef();
  const wavesurferRef = useRef();

  const handleAudioUpload = (e) => {
    const file = e.target.files[0];
    setAudioFile(file);

    if (wavesurferRef.current) wavesurferRef.current.destroy();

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

  const handleCoverUpload = (e) => {
    setCoverFile(e.target.files[0]);
  };

  const runModeration = async () => {
    // Reset moderation
    setModeration({ explicit: "loading", copyright: "loading", quality: "loading", metadata: "loading" });

    // Simulate moderation checks (replace with real API calls)
    await new Promise((r) => setTimeout(r, 1000));
    setModeration((prev) => ({ ...prev, explicit: "safe" }));

    await new Promise((r) => setTimeout(r, 1000));
    setModeration((prev) => ({ ...prev, copyright: "safe" }));

    await new Promise((r) => setTimeout(r, 1000));
    setModeration((prev) => ({ ...prev, quality: "safe" }));

    await new Promise((r) => setTimeout(r, 1000));
    setModeration((prev) => ({ ...prev, metadata: "safe" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!audioFile) return alert("Upload audio first!");

    setUploading(true);
    setProgress(0);

    // 1️⃣ Run moderation first
    await runModeration();

    // 2️⃣ Submit upload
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
          if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
        },
      });

      alert("Music uploaded successfully!");
      setTitle("");
      setDescription("");
      setGenre("");
      setTags("");
      setAudioFile(null);
      setCoverFile(null);
      setProgress(0);
      setModeration({ explicit: "idle", copyright: "idle", quality: "idle", metadata: "idle" });
      if (wavesurferRef.current) wavesurferRef.current.destroy();
    } catch (err) {
      console.error(err);
      alert("Upload failed!");
    } finally {
      setUploading(false);
    }
  };

  const renderSpinner = (status) => {
    const color = { idle: "gray", loading: "blue", safe: "green", unsafe: "red" }[status];
    return (
      <span
        style={{
          display: "inline-block",
          width: 16,
          height: 16,
          borderRadius: "50%",
          backgroundColor: color,
          marginRight: 8,
          animation: status === "loading" ? "spin 1s linear infinite" : "none",
        }}
      />
    );
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 flex flex-col items-center space-y-6">
      <h1 className="text-3xl font-bold">Upload Music</h1>

      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg space-y-5 bg-gray-900 p-6 rounded-lg"
      >
        {/* Cover */}
        <label className="block mb-4 cursor-pointer">
          {coverFile ? (
            <img
              src={URL.createObjectURL(coverFile)}
              className="w-32 h-32 object-cover rounded"
              alt="Cover"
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
          type="text"
          placeholder="Song Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full p-3 bg-gray-800 rounded"
          required
        />
        <textarea
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full p-3 bg-gray-800 rounded h-24"
        />
        <select
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
          className="w-full p-3 bg-gray-800 rounded"
        >
          <option>Select Genre</option>
          <option>Hip-Hop</option>
          <option>Pop</option>
          <option>EDM</option>
          <option>Classical</option>
          <option>Rock</option>
          <option>Instrumental</option>
        </select>
        <input
          type="text"
          placeholder="Tags (comma separated)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          className="w-full p-3 bg-gray-800 rounded"
        />

        {/* Audio */}
        <label className="block bg-gray-800 p-3 rounded cursor-pointer text-center">
          {audioFile ? audioFile.name : "Upload Audio (mp3, wav, flac)"}
          <input type="file" accept="audio/*" hidden onChange={handleAudioUpload} />
        </label>

        {/* Waveform */}
        {audioFile && <div ref={waveformRef} className="mt-4 w-full" />}

        {/* Upload Button */}
        <button
          type="submit"
          disabled={uploading}
          className="w-full bg-green-500 hover:bg-green-600 p-3 rounded font-bold text-lg"
        >
          {uploading ? `Uploading ${progress}%` : "Upload Song"}
        </button>

        {/* Moderation Status */}
        <div className="flex flex-col mt-4 space-y-1">
          {["explicit", "copyright", "quality", "metadata"].map((key) => (
            <div key={key} className="flex items-center">
              {renderSpinner(moderation[key])}
              <span className="capitalize">
                {key} check:{" "}
                {moderation[key] === "loading"
                  ? "Checking..."
                  : moderation[key] === "safe"
                  ? "✅ Safe"
                  : moderation[key] === "unsafe"
                  ? "❌ Issue detected"
                  : ""}
              </span>
            </div>
          ))}
        </div>
      </form>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
