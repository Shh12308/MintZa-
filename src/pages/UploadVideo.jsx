// src/pages/VideoUploadPage.jsx
import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import UploadProgress from "../components/UploadProgress";
import {
  Upload, X, ArrowLeft, Image as ImageIcon, Loader2, CheckCircle, AlertCircle
} from "lucide-react";

const API_BASE = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function VideoUploadPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef();

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [category, setCategory] = useState("general");

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState("Uploading...");
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleFileSelect = (e) => {
    const f = e.target.files[0];
    if (f && f.type.startsWith('video/')) {
      // Check file size (2GB limit)
      if (f.size > 2 * 1024 * 1024 * 1024) {
        setError("Max file size is 2GB.");
        return;
      }
      
      setFile(f);
      setPreviewUrl(URL.createObjectURL(f));
      setError(null);
      
      // Auto-fill title if empty
      if (!title) setTitle(f.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const addTag = (e) => {
    if (e.key === "Enter" && tagInput.trim() && tags.length < 15) {
      e.preventDefault();
      const newTag = tagInput.trim().toLowerCase();
      if (!tags.includes(newTag)) {
        setTags([...tags, newTag]);
      }
      setTagInput("");
    }
  };

  const handleUpload = async () => {
    if (!file) return setError("Video file is required.");
    if (!title.trim()) return setError("Title is required.");

    setUploading(true);
    setError(null);
    setUploadProgress(0);
    setUploadStatus("Preparing upload...");

    const formData = new FormData();
    formData.append("video", file); // Matches backend upload.single("video")
    formData.append("title", title.trim());
    formData.append("description", description.trim());
    
    // Append tags as array (matches backend expectation of tags[] or tags)
    tags.forEach(tag => formData.append("tags", tag));
    
    formData.append("category", category);
    formData.append("isShort", "false"); // Standard video upload
    formData.append("isPublic", "true");
    formData.append("ageRestriction", "none");

    try {
      // Use the backend endpoint that handles Multer -> S3 upload
      await axios.post(`${API_BASE}/api/videos/upload`, formData, {
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percent);
            setUploadStatus(`Uploading video... ${percent}%`);
          }
        },
      });

      setUploadProgress(100);
      setUploadStatus("Upload complete! Processing started...");
      setSuccess(true);
      
    } catch (err) {
      console.error("Upload error:", err.response || err);
      setError(err.response?.data?.error || err.message || "Upload failed.");
      setUploading(false);
    }
  };

  if (success) return (
    <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col items-center justify-center p-6">
      <CheckCircle className="w-20 h-20 text-green-500 mb-6" />
      <h2 className="text-2xl font-bold mb-2">Video Uploaded!</h2>
      <p className="text-zinc-400 mb-8 text-center max-w-md">
        Your video has been successfully uploaded. It is now being processed. 
        It will appear on the home feed once processing is complete.
      </p>
      <button 
        onClick={() => navigate("/")} 
        className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-full font-semibold"
      >
        Go to Home Feed
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      {uploading && <UploadProgress progress={uploadProgress} status={uploadStatus} />}
      
      <header className="sticky top-0 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/5 z-40 px-4 py-3 flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="text-zinc-400 hover:text-white">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-lg font-bold">Upload Video</h1>
      </header>

      <div className="max-w-5xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Preview */}
        <div className="space-y-4">
          <div className="aspect-video bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 flex items-center justify-center">
            {previewUrl ? (
              <video src={previewUrl} controls className="w-full h-full object-cover" />
            ) : (
              <label className="cursor-pointer flex flex-col items-center text-zinc-500 hover:text-zinc-300 transition-colors w-full h-full justify-center">
                <Upload className="w-12 h-12 mb-2" />
                <span className="text-sm">Select Video File</span>
                <span className="text-xs text-zinc-600 mt-1">(MP4, WebM, MOV up to 2GB)</span>
                <input 
                  ref={fileInputRef} 
                  type="file" 
                  accept="video/*" 
                  onChange={handleFileSelect} 
                  className="hidden" 
                  disabled={uploading} 
                />
              </label>
            )}
          </div>
          
          {/* Thumbnail generation info */}
          <div className="text-xs text-zinc-500 p-3 bg-zinc-900/50 rounded-lg border border-zinc-800 flex gap-2">
            <ImageIcon className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Thumbnails are generated automatically after upload. You can edit them later in Studio.</span>
          </div>
        </div>

        {/* Right: Form */}
        <div className="space-y-5">
          {error && (
            <div className="bg-red-900/30 border border-red-800 text-red-400 text-sm p-3 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">
              Title <span className="text-red-400">*</span>
            </label>
            <input 
              value={title} 
              onChange={(e) => setTitle(e.target.value.slice(0, 100))} 
              placeholder="Add a title that describes your video" 
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500" 
              maxLength={100} 
              disabled={uploading} 
            />
            <p className="text-xs text-zinc-600 text-right mt-1">{title.length}/100</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Description</label>
            <textarea 
              value={description} 
              onChange={(e) => setDescription(e.target.value.slice(0, 5000))} 
              placeholder="Tell viewers about your video" 
              rows={6} 
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 resize-none" 
              maxLength={5000} 
              disabled={uploading} 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Category</label>
            <select 
              value={category} 
              onChange={(e) => setCategory(e.target.value)} 
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none appearance-none" 
              disabled={uploading}
            >
              {["general", "gaming", "music", "education", "sports", "entertainment"].map(c => (
                <option key={c} value={c} className="bg-zinc-900">
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Tags</label>
            <input 
              value={tagInput} 
              onChange={(e) => setTagInput(e.target.value)} 
              onKeyDown={addTag} 
              placeholder="Press Enter to add" 
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500" 
              disabled={uploading} 
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {tags.map(t => (
                <span key={t} className="bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded text-xs flex items-center gap-1">
                  #{t} 
                  <button 
                    onClick={() => setTags(tags.filter(x => x !== t))} 
                    className="text-zinc-500 hover:text-red-400"
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          </div>

          <button 
            onClick={handleUpload} 
            disabled={uploading || !file || !title.trim()} 
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-800 disabled:text-zinc-600 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
            {uploading ? "Uploading..." : "Upload Video"}
          </button>
        </div>
      </div>
    </div>
  );
}
