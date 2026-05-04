import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import UploadProgress from "../components/UploadProgress";
import {
  Upload, X, ArrowLeft, Music, Image as ImageIcon, Loader2, CheckCircle, AlertCircle, User
} from "lucide-react";

const API_BASE = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function MusicUploadPage() {
  const navigate = useNavigate();
  const audioInputRef = useRef();
  const coverInputRef = useRef();

  const [user, setUser] = useState(null); // Stores fetched user data
  const [loadingUser, setLoadingUser] = useState(true);

  const [audioFile, setAudioFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);

  const [title, setTitle] = useState("");
  const [album, setAlbum] = useState("");
  const [genre, setGenre] = useState("");
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [explicit, setExplicit] = useState(false);

  // 'uploading' state toggles the UploadProgress component
  const [uploading, setUploading] = useState(false); 
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // --- AUTOMATIC USER FETCHING ---
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await axios.get(`${API_BASE}/api/users/me`, { // Updated to /api/users/me usually
          headers: getAuthHeaders()
        });
        setUser(response.data.user || response.data); // Handle both response structures
      } catch (err) {
        console.error("Failed to fetch user profile:", err);
        // Fallback to local storage if API fails
        const localUser = JSON.parse(localStorage.getItem("user") || "{}");
        setUser(localUser);
      } finally {
        setLoadingUser(false);
      }
    };
    fetchUser();
  }, []);

  const handleAudioSelect = (e) => {
    const f = e.target.files[0];
    if (f && f.type.startsWith('audio/')) {
      if (f.size > 100 * 1024 * 1024) return setError("Max audio size is 100MB.");
      setAudioFile(f);
      setError(null);
      if (!title) setTitle(f.name.replace(/\.[^/.]+$/, ""));
    } else {
      setError("Please select a valid audio file.");
    }
  };

  const handleCoverSelect = (e) => {
    const f = e.target.files[0];
    if (f && f.type.startsWith('image/')) {
      setCoverFile(f);
      setCoverPreview(URL.createObjectURL(f));
    }
  };

  const addTag = (e) => {
    if (e.key === "Enter" && tagInput.trim() && tags.length < 15) {
      e.preventDefault();
      if (!tags.includes(tagInput.trim().toLowerCase())) {
        setTags([...tags, tagInput.trim().toLowerCase()]);
      }
      setTagInput("");
    }
  };

  const handleUpload = async () => {
    const artistName = user?.name || user?.username || "Unknown";
    
    if (!audioFile || !title.trim()) {
      return setError("Audio file and Title are required.");
    }

    setUploading(true); // Show UploadProgress component
    setError(null);

    const formData = new FormData();
    formData.append("audio", audioFile);
    if (coverFile) formData.append("cover", coverFile);
    
    formData.append("title", title.trim());
    formData.append("artist", artistName.trim()); // AUTOMATIC ARTIST
    formData.append("album", album.trim());
    formData.append("genre", genre);
    formData.append("explicit", explicit ? "true" : "false");
    formData.append("tags", JSON.stringify(tags)); 

    try {
      // This triggers the backend pipeline: Hive -> Deep -> Sight -> S3
      // The UploadProgress component will listen for socket events
      await axios.post(`${API_BASE}/api/music/upload`, formData, {
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "multipart/form-data",
        },
        // We keep Axios onUploadProgress just as a fallback or for general upload feel,
        // but the 4-color bars will be driven by Socket events from Backend
      });

      setSuccess(true);
      
    } catch (err) {
      console.error("Upload error:", err.response || err);
      setError(err.response?.data?.error || err.message || "Upload failed.");
      setUploading(false); // Close modal on error
    }
  };

  if (success) return (
    <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col items-center justify-center p-6">
      <CheckCircle className="w-20 h-20 text-green-500 mb-6" />
      <h2 className="text-2xl font-bold mb-2">Track Uploaded!</h2>
      <p className="text-zinc-400 mb-8">Your music has been added to your profile.</p>
      <button onClick={() => navigate("/")} className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-full font-semibold">Go to Home Feed</button>
    </div>
  );

  if (loadingUser) {
      return (
        <div className="min-h-screen bg-[#0f0f0f] text-white flex items-center justify-center">
             <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
      )
  }

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      {/* Socket-based Progress Component (4 Bars) */}
      {uploading && <UploadProgress onClose={() => setUploading(false)} />}
      
      <header className="sticky top-0 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/5 z-40 px-4 py-3 flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="text-zinc-400 hover:text-white">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-lg font-bold">Upload Music</h1>
      </header>

      <div className="max-w-4xl mx-auto p-4 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left: Cover Art */}
        <div className="space-y-4 flex flex-col items-center">
          <div className="w-48 h-48 aspect-square bg-zinc-900 rounded-lg overflow-hidden border border-zinc-800 relative shadow-lg">
            {coverPreview ? (
              <img src={coverPreview} className="w-full h-full object-cover" alt="Cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-900">
                <Music className="w-12 h-12 text-zinc-600" />
              </div>
            )}
          </div>
          <label className="cursor-pointer text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1">
            <ImageIcon className="w-4 h-4" /> Change Cover Art
            <input ref={coverInputRef} type="file" accept="image/*" onChange={handleCoverSelect} className="hidden" disabled={uploading} />
          </label>
          
          {/* Audio Select */}
          <div className="w-full mt-4">
            <label className="block text-sm font-medium text-zinc-400 mb-1">Audio File</label>
            <button 
              onClick={() => audioInputRef.current?.click()} 
              className="w-full bg-zinc-800 border border-dashed border-zinc-600 rounded-lg px-4 py-8 text-center hover:border-blue-500 transition-colors"
              disabled={uploading}
            >
              <Music className="w-8 h-8 mx-auto mb-2 text-zinc-400" />
              {audioFile ? <span className="text-sm text-white truncate block px-2">{audioFile.name}</span> : <span className="text-sm text-zinc-400">Select MP3, WAV</span>}
            </button>
            <input ref={audioInputRef} type="file" accept="audio/*" onChange={handleAudioSelect} className="hidden" disabled={uploading} />
          </div>
        </div>

        {/* Right: Form */}
        <div className="md:col-span-2 space-y-5">
          {error && <div className="bg-red-900/30 border border-red-800 text-red-400 text-sm p-3 rounded-lg flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">Title <span className="text-red-400">*</span></label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Song Title" className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500" disabled={uploading} />
            </div>
            
            {/* AUTOMATIC ARTIST FIELD */}
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1 flex items-center gap-1">
                Artist <span className="text-xs bg-blue-900/50 text-blue-300 px-1.5 py-0.5 rounded border border-blue-800">Automatic</span>
              </label>
              <div className="relative">
                 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="w-4 h-4 text-zinc-500" />
                 </div>
                 <input 
                    value={user?.name || user?.username || ""} 
                    placeholder="Loading artist..." 
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 pl-9 text-sm text-zinc-400 cursor-not-allowed focus:outline-none opacity-80" 
                    disabled
                    readOnly
                  />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">Album</label>
              <input value={album} onChange={(e) => setAlbum(e.target.value)} placeholder="Album Name (Optional)" className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500" disabled={uploading} />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">Genre</label>
              <select value={genre} onChange={(e) => setGenre(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none appearance-none" disabled={uploading}>
                <option value="">Select Genre</option>
                {["Pop", "Hip-Hop", "Rock", "Electronic", "R&B", "Country", "Classical", "Jazz", "Other"].map(g => <option key={g} value={g.toLowerCase()} className="bg-zinc-900">{g}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Tags</label>
            <input value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={addTag} placeholder="Press Enter to add" className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500" disabled={uploading} />
            <div className="flex flex-wrap gap-2 mt-2">
              {tags.map(t => (
                <span key={t} className="bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded text-xs flex items-center gap-1">#{t} <button onClick={() => setTags(tags.filter(x=>x!==t))} className="text-zinc-500 hover:text-red-400">&times;</button></span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 mt-2">
            <input type="checkbox" id="explicit" checked={explicit} onChange={(e) => setExplicit(e.target.checked)} className="w-4 h-4 rounded bg-zinc-900 border border-zinc-700 text-blue-600 focus:ring-blue-500" disabled={uploading} />
            <label htmlFor="explicit" className="text-sm text-zinc-400">Explicit Content</label>
          </div>

          <button onClick={handleUpload} disabled={uploading || !audioFile || !title.trim()} className="w-full bg-green-600 hover:bg-green-700 disabled:bg-zinc-800 disabled:text-zinc-600 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors">
            {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
            {uploading ? "Uploading..." : "Publish Track"}
          </button>
        </div>
      </div>
    </div>
  );
}
