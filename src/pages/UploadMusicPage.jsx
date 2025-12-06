import { useState } from "react";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_BASE;

export default function UploadMusicPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState("");
  const [tags, setTags] = useState("");

  const [audioFile, setAudioFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [audioPreview, setAudioPreview] = useState("");

  const handleAudioUpload = (e) => {
    const file = e.target.files[0];
    setAudioFile(file);
    setAudioPreview(URL.createObjectURL(file));
  };

  const handleCoverUpload = (e) => {
    setCoverFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!audioFile) return alert("Upload audio file first!");

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("genre", genre);
    formData.append("tags", tags);
    formData.append("audio", audioFile);
    formData.append("cover", coverFile);

    try {
      await axios.post(`${API_BASE}/music/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("Music uploaded successfully!");
      setTitle("");
      setDescription("");
      setGenre("");
      setTags("");
      setAudioFile(null);
      setCoverFile(null);
      setAudioPreview("");
    } catch (error) {
      console.error(error);
      alert("Upload failed!");
    }
  };

  return (
    <div className="w-screen h-screen bg-black text-white p-6 overflow-y-auto">
      <h1 className="text-3xl font-bold mb-6">Upload Music</h1>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* COVER ART */}
        <div className="flex items-center gap-4">
          <label className="w-32 h-32 bg-gray-800 flex items-center justify-center rounded cursor-pointer border border-gray-600 text-center">
            {coverFile ? (
              <img
                src={URL.createObjectURL(coverFile)}
                className="w-full h-full object-cover rounded"
              />
            ) : (
              "Upload Cover"
            )}
            <input type="file" accept="image/*" hidden onChange={handleCoverUpload} />
          </label>

          <div className="flex-1 space-y-3">
            <input
              type="text"
              placeholder="Song Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-3 bg-gray-800 rounded"
              required
            />

            <select
              className="w-full p-3 bg-gray-800 rounded"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
            >
              <option>Select Genre</option>
              <option>Hip-Hop</option>
              <option>Pop</option>
              <option>EDM</option>
              <option>Classical</option>
              <option>Rock</option>
              <option>Instrumental</option>
            </select>
          </div>
        </div>

        {/* DESCRIPTION */}
        <textarea
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full p-3 bg-gray-800 rounded h-28"
        />

        {/* TAGS */}
        <input
          type="text"
          placeholder="Tags (comma separated)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          className="w-full p-3 bg-gray-800 rounded"
        />

        {/* AUDIO UPLOAD */}
        <label className="block bg-gray-900 p-4 text-center rounded cursor-pointer border border-gray-600">
          {audioFile ? audioFile.name : "Upload Audio File (mp3, wav)"}
          <input type="file" accept="audio/*" hidden onChange={handleAudioUpload} />
        </label>

        {/* AUDIO PREVIEW */}
        {audioPreview && (
          <div className="mt-4">
            <p className="text-sm opacity-60 mb-1">Preview</p>
            <audio controls src={audioPreview} className="w-full" />
          </div>
        )}

        {/* WAVEFORM FAKE PREVIEW */}
        {audioPreview && (
          <div className="h-20 bg-gray-800 rounded mt-4 animate-pulse flex items-center justify-center text-xs opacity-60">
            Waveform will be generated here
          </div>
        )}

        <button
          type="submit"
          className="w-full p-3 bg-green-500 rounded font-bold text-lg hover:bg-green-600"
        >
          Upload Song
        </button>
      </form>
    </div>
  );
}
