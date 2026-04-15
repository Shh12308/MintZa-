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
  const thumbInputRef = useRef();

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [thumbPreview, setThumbPreview] = useState(null);
  const [thumbFile, setThumbFile] = useState(null);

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
      if (f.size > 2 * 1024 * 1024 * 1024) return setError("Max file size is 2GB.");
      setFile(f);
      setPreviewUrl(URL.createObjectURL(f));
      setError(null);
      if (!title) setTitle(f.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleThumbSelect = (e) => {
    const f = e.target.files[0];
    if (f && f.type.startsWith('image/')) {
      setThumbFile(f);
      setThumbPreview(URL.createObjectURL(f));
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

  const uploadToS3 = async (url, file, onProgress) => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", url);
      xhr.setRequestHeader("Content-Type", file.type);
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300) ? resolve() : reject(new Error("S3 Upload Failed"));
      xhr.onerror = () => reject(new Error("Network Error"));
      xhr.send(file);
    });
  };

  const handleUpload = async () => {
    if (!file || !title.trim()) return setError("Video and Title are required.");
    setUploading(true); setError(null); setUploadProgress(0);

    try {
      // 1. Get S3 URL
      setUploadStatus("Preparing secure upload link...");
      const { data: urlData } = await axios.get(`${API_BASE}/api/s3-upload-url`, {
        params: { filename: file.name, filetype: file.type }, headers: getAuthHeaders()
      });

      // 2. Upload Video to S3
      setUploadStatus("Uploading video to cloud...");
      await uploadToS3(urlData.uploadUrl, file, (p) => setUploadProgress(p * 0.8));
      setUploadProgress(82);

      // 3. Upload Thumbnail (optional)
      let thumbUrl = null;
      if (thumbFile) {
        setUploadStatus("Uploading thumbnail...");
        const { data: thumbData } = await axios.get(`${API_BASE}/api/s3-thumbnail-url`, {
          params: { filename: thumbFile.name, filetype: thumbFile.type }, headers: getAuthHeaders()
        });
        await uploadToS3(thumbData.uploadUrl, thumbFile);
        thumbUrl = thumbData.finalUrl;
        setUploadProgress(92);
      }

      // 4. Save to DB (isShort: false)
      setUploadStatus("Saving video details...");
      await axios.post(`${API_BASE}/api/videos/complete-upload`, {
        videoUrl: urlData.finalUrl, videoKey: urlData.key, title: title.trim(),
        description: description.trim(), tags, category, thumbnailUrl: thumbUrl,
        isShort: false, isPublic: true, ageRestriction: "none"
      }, { headers: { ...getAuthHeaders(), "Content-Type": "application/json" } });

      setUploadProgress(100); setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  if (success) return (
    <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col items-center justify-center p-6">
      <CheckCircle className="w-20 h-20 text-green-500 mb-6" />
      <h2 className="text-2xl font-bold mb-2">Video Published!</h2>
      <p className="text-zinc-400 mb-8">It will appear on the home feed shortly.</p>
      <button onClick={() => navigate("/")} className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-full font-semibold">Go to Home Feed</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      {uploading && <UploadProgress progress={uploadProgress} status={uploadStatus} />}
      
      <header className="sticky top-0 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/5 z-40 px-4 py-3 flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="text-zinc-400 hover:text-white"><ArrowLeft className="w-6 h-6" /></button>
        <h1 className="text-lg font-bold">Upload Video</h1>
      </header>

      <div className="max-w-5xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Preview */}
        <div className="space-y-4">
          <div className="aspect-video bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 flex items-center justify-center">
            {previewUrl ? (
              <video src={previewUrl} controls className="w-full h-full object-cover" />
            ) : (
              <label className="cursor-pointer flex flex-col items-center text-zinc-500 hover:text-zinc-300 transition-colors">
                <Upload className="w-12 h-12 mb-2" />
                <span className="text-sm">Select Video File</span>
                <span className="text-xs text-zinc-600 mt-1">(MP4, WebM, MOV up to 2GB)</span>
                <input ref={fileInputRef} type="file" accept="video/*" onChange={handleFileSelect} className="hidden" disabled={uploading} />
              </label>
            )}
          </div>

          <div>
            <p className="text-sm text-zinc-400 mb-2">Thumbnail</p>
            <div className="aspect-video max-w-xs bg-zinc-900 rounded-lg overflow-hidden border border-zinc-800 relative">
              {thumbPreview ? <img src={thumbPreview} className="w-full h-full object-cover" /> : (
                <label className="w-full h-full flex items-center justify-center cursor-pointer text-zinc-600 hover:text-zinc-400">
                  <ImageIcon className="w-8 h-8" />
                  <input ref={thumbInputRef} type="file" accept="image/*" onChange={handleThumbSelect} className="hidden" disabled={uploading} />
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Right: Form */}
        <div className="space-y-5">
          {error && <div className="bg-red-900/30 border border-red-800 text-red-400 text-sm p-3 rounded-lg flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}
          
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Title <span className="text-red-400">*</span></label>
            <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 100))} placeholder="Add a title that describes your video" className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500" maxLength={100} disabled={uploading} />
            <p className="text-xs text-zinc-600 text-right mt-1">{title.length}/100</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value.slice(0, 5000))} placeholder="Tell viewers about your video" rows={6} className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 resize-none" maxLength={5000} disabled={uploading} />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none appearance-none" disabled={uploading}>
              {["general", "gaming", "music", "education", "sports", "entertainment"].map(c => <option key={c} value={c} className="bg-zinc-900">{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
            </select>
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

          <button onClick={handleUpload} disabled={uploading || !file || !title.trim()} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-800 disabled:text-zinc-600 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors">
            {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
            {uploading ? "Publishing..." : "Publish Video"}
          </button>
        </div>
      </div>
    </div>
  );
}
