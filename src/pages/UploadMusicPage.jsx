import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import UploadProgress from "../components/UploadProgress";
import {
  Upload,
  ArrowLeft,
  Music,
  Image as ImageIcon,
  Loader2,
  CheckCircle,
  AlertCircle,
  User,
} from "lucide-react";
import { BACKEND } from "../utils/api";
const MAX_AUDIO_SIZE = 100 * 1024 * 1024;
const ALLOWED_AUDIO_EXTENSIONS = [
  "mp3",
  "wav",
  "m4a",
  "aac",
  "flac",
  "ogg",
  "oga",
  "opus",
  "webm",
];
const AUDIO_ACCEPT = [
  ".mp3",
  ".wav",
  ".m4a",
  ".aac",
  ".flac",
  ".ogg",
  ".oga",
  ".opus",
  ".webm",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/vnd.wave",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
  "audio/flac",
  "audio/ogg",
  "audio/opus",
  "audio/webm",
].join(",");
const getToken = () => {
  return localStorage.getItem("mintza_token");
};
const getAuthHeaders = () => {
  const token = getToken();
  if (!token) {
    return {};
  }
  return {
    Authorization: `Bearer ${token}`,
  };
};
export default function MusicUploadPage() {
  const navigate = useNavigate();
  const audioInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const [user, setUser] = useState(null);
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
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  // ============================================================
  // GET CURRENT USER
  // IMPORTANT:
  // Use /api/users/me because this is the endpoint that is
  // currently working in your backend.
  // ============================================================
  useEffect(() => {
    let cancelled = false;
    const fetchUser = async () => {
      setLoadingUser(true);
      setError(null);
      const token = getToken();
      if (!token) {
        if (!cancelled) {
          setError("You must be logged in to upload music.");
          setLoadingUser(false);
        }
        return;
      }
      try {
        console.log("Loading authenticated user...");
        const response = await axios.get(
          `${BACKEND}/api/users/me`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );
        if (cancelled) return;
        const currentUser = response.data?.user;
        console.log("Current user:", currentUser);
        if (!currentUser) {
          throw new Error(
            "The server did not return a user."
          );
        }
        setUser(currentUser);
      } catch (err) {
        console.error(
          "Failed to fetch current user:",
          err.response?.data || err
        );
        if (!cancelled) {
          if (
            err.response?.status === 401 ||
            err.response?.status === 403
          ) {
            setError(
              "Your session has expired. Please login again."
            );
          } else {
            setError(
              err.response?.data?.error ||
                err.response?.data?.message ||
                "Could not load your account."
            );
          }
        }
      } finally {
        if (!cancelled) {
          setLoadingUser(false);
        }
      }
    };
    fetchUser();
    return () => {
      cancelled = true;
    };
  }, []);
  // ============================================================
  // COVER PREVIEW CLEANUP
  // ============================================================
  useEffect(() => {
    return () => {
      if (coverPreview) {
        URL.revokeObjectURL(coverPreview);
      }
    };
  }, [coverPreview]);
  // ============================================================
  // AUDIO FILE
  // ============================================================
  const handleAudioSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const extension = file.name
      .split(".")
      .pop()
      ?.toLowerCase();
    if (
      !extension ||
      !ALLOWED_AUDIO_EXTENSIONS.includes(extension)
    ) {
      setAudioFile(null);
      setError(
        "Unsupported audio format. Please upload MP3, WAV, M4A, AAC, FLAC, OGG, OPUS, or WebM."
      );
      e.target.value = "";
      return;
    }
    if (file.size > MAX_AUDIO_SIZE) {
      setAudioFile(null);
      setError("Maximum audio file size is 100MB.");
      e.target.value = "";
      return;
    }
    setAudioFile(file);
    if (!title.trim()) {
      const filename = file.name.replace(/\.[^/.]+$/, "");
      setTitle(filename);
    }
  };
  // ============================================================
  // COVER
  // ============================================================
  const handleCoverSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setCoverFile(null);
      setCoverPreview(null);
      setError("Please select a valid image file.");
      e.target.value = "";
      return;
    }
    if (coverPreview) {
      URL.revokeObjectURL(coverPreview);
    }
    const previewUrl = URL.createObjectURL(file);
    setCoverFile(file);
    setCoverPreview(previewUrl);
  };
  // ============================================================
  // TAGS
  // ============================================================
  const addTag = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const newTag = tagInput.trim().toLowerCase();
    if (!newTag) return;
    if (tags.length >= 15) {
      setError("You can add a maximum of 15 tags.");
      return;
    }
    if (!tags.includes(newTag)) {
      setTags((current) => [...current, newTag]);
    }
    setTagInput("");
    setError(null);
  };
  const removeTag = (tag) => {
    setTags((current) =>
      current.filter((item) => item !== tag)
    );
  };
  // ============================================================
  // UPLOAD
  // ============================================================
  const handleUpload = async () => {
    setError(null);
    const token = getToken();
    if (!token) {
      setError(
        "Your session has expired. Please login again."
      );
      return;
    }
    if (!user) {
      setError(
        "Could not verify your account. Please login again."
      );
      return;
    }
    if (!audioFile) {
      setError("Please select an audio file.");
      return;
    }
    if (!title.trim()) {
      setError("Audio title is required.");
      return;
    }
    // Your /api/users/me endpoint returns username.
    // It does not currently return name/display_name.
    // Therefore username is the reliable artist name.
    const artistName =
      typeof user.username === "string"
        ? user.username.trim()
        : "";
    if (!artistName) {
      setError(
        "Your account does not have a username."
      );
      return;
    }
    const formData = new FormData();
    formData.append("audio", audioFile);
    if (coverFile) {
      formData.append("cover", coverFile);
    }
    formData.append("title", title.trim());
    formData.append("artist", artistName);
    formData.append("album", album.trim());
    formData.append("genre", genre);
    formData.append("explicit", String(explicit));
    formData.append("tags", JSON.stringify(tags));
    setUploading(true);
    try {
      console.log("=================================");
      console.log("Starting music upload");
      console.log("=================================");
      console.log("Endpoint:", `${BACKEND}/api/uploadm`);
      console.log("User ID:", user.id);
      console.log("Username:", user.username);
      console.log("Title:", title.trim());
      console.log("Audio:", audioFile.name);
      console.log("Audio size:", audioFile.size);
      console.log("Artist:", artistName);
      const response = await axios.post(
        `${BACKEND}/api/uploadm`,
        formData,
        {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          onUploadProgress: (progressEvent) => {
            if (!progressEvent.total) return;
            const percent = Math.round(
              (progressEvent.loaded * 100) /
                progressEvent.total
            );
            console.log(
              `Music upload progress: ${percent}%`
            );
          },
        }
      );
      console.log(
        "Music upload response:",
        response.status,
        response.data
      );
      setUploading(false);
      setSuccess(true);
    } catch (err) {
      console.error(
        "Music upload failed:",
        err.response?.data || err
      );
      const status = err.response?.status;
      let message =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Upload failed. Please check the file and try again.";
      if (status === 401) {
        message =
          "Your session has expired. Please login again.";
      }
      if (status === 403) {
        message =
          "You do not have permission to upload music.";
      }
      if (status === 413) {
        message =
          "The uploaded file is too large.";
      }
      setError(message);
      setUploading(false);
    }
  };
  // ============================================================
  // LOADING
  // ============================================================
  if (loadingUser) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] text-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }
  // ============================================================
  // SUCCESS
  // ============================================================
  if (success) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col items-center justify-center p-6">
        <CheckCircle className="w-20 h-20 text-green-500 mb-6" />
        <h2 className="text-2xl font-bold mb-2">
          Track Uploaded!
        </h2>
        <p className="text-zinc-400 mb-8 text-center">
          Your music has been added to your profile.
        </p>
        <button
          type="button"
          onClick={() => navigate("/music")}
          className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-full font-semibold transition-colors"
        >
          Go to Home Feed
        </button>
      </div>
    );
  }
  // ============================================================
  // ARTIST NAME
  // ============================================================
  const artistName =
    typeof user?.username === "string"
      ? user.username
      : "";
  // ============================================================
  // PAGE
  // ============================================================
  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      {uploading && <UploadProgress />}
      {/* HEADER */}
      <header className="sticky top-0 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/5 z-40 px-4 py-3 flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-zinc-400 hover:text-white transition-colors"
          disabled={uploading}
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-lg font-bold">
          Upload Music
        </h1>
      </header>
      <main className="max-w-4xl mx-auto p-4 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* LEFT */}
        <div className="space-y-4 flex flex-col items-center">
          {/* COVER */}
          <div className="w-48 h-48 aspect-square bg-zinc-900 rounded-lg overflow-hidden border border-zinc-800 relative shadow-lg">
            {coverPreview ? (
              <img
                src={coverPreview}
                className="w-full h-full object-cover"
                alt="Cover artwork"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-900">
                <Music className="w-12 h-12 text-zinc-600" />
              </div>
            )}
          </div>
          {/* COVER BUTTON */}
          <label
            className={`text-sm flex items-center gap-1 ${
              uploading
                ? "text-zinc-600 cursor-not-allowed"
                : "text-blue-400 hover:text-blue-300 cursor-pointer"
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            {coverFile
              ? "Change Cover Art"
              : "Add Cover Art"}
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverSelect}
              className="hidden"
              disabled={uploading}
            />
          </label>
          {/* AUDIO */}
          <div className="w-full mt-4">
            <label className="block text-sm font-medium text-zinc-400 mb-1">
              Audio File{" "}
              <span className="text-red-400">*</span>
            </label>
            <button
              type="button"
              onClick={() =>
                audioInputRef.current?.click()
              }
              className="w-full bg-zinc-800 border border-dashed border-zinc-600 rounded-lg px-4 py-8 text-center hover:border-blue-500 transition-colors disabled:opacity-50"
              disabled={uploading}
            >
              <Music className="w-8 h-8 mx-auto mb-2 text-zinc-400" />
              {audioFile ? (
                <>
                  <span className="text-sm text-white truncate block px-2">
                    {audioFile.name}
                  </span>
                  <span className="text-xs text-zinc-500 block mt-1">
                    {(
                      audioFile.size /
                      (1024 * 1024)
                    ).toFixed(1)}{" "}
                    MB
                  </span>
                </>
              ) : (
                <>
                  <span className="text-sm text-zinc-400 block">
                    Select Audio File
                  </span>
                  <span className="text-xs text-zinc-600 block mt-2">
                    MP3 • WAV • M4A • AAC • FLAC • OGG •
                    OPUS • WebM
                  </span>
                </>
              )}
            </button>
            <input
              ref={audioInputRef}
              type="file"
              accept={AUDIO_ACCEPT}
              onChange={handleAudioSelect}
              className="hidden"
              disabled={uploading}
            />
            <p className="text-xs text-zinc-600 mt-2">
              Maximum file size: 100MB
            </p>
          </div>
        </div>
        {/* RIGHT */}
        <div className="md:col-span-2 space-y-5">
          {/* ERROR */}
          {error && (
            <div className="bg-red-900/30 border border-red-800 text-red-400 text-sm p-3 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {/* TITLE / ARTIST */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">
                Title{" "}
                <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) =>
                  setTitle(e.target.value)
                }
                placeholder="Song Title"
                maxLength={200}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                disabled={uploading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1 flex items-center gap-1">
                Artist
                <span className="text-xs bg-blue-900/50 text-blue-300 px-1.5 py-0.5 rounded border border-blue-800">
                  Automatic
                </span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="w-4 h-4 text-zinc-500" />
                </div>
                <input
                  type="text"
                  value={artistName}
                  placeholder="Loading artist..."
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 pl-9 text-sm text-zinc-400 cursor-not-allowed focus:outline-none opacity-80"
                  disabled
                  readOnly
                />
              </div>
            </div>
          </div>
          {/* ALBUM / GENRE */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">
                Album
              </label>
              <input
                type="text"
                value={album}
                onChange={(e) =>
                  setAlbum(e.target.value)
                }
                placeholder="Album Name (Optional)"
                maxLength={200}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                disabled={uploading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-400 mb-1">
                Genre
              </label>
              <select
                value={genre}
                onChange={(e) =>
                  setGenre(e.target.value)
                }
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 appearance-none"
                disabled={uploading}
              >
                <option value="">
                  Select Genre
                </option>
                {[
                  "Pop",
                  "Hip-Hop",
                  "Rock",
                  "Electronic",
                  "R&B",
                  "Country",
                  "Classical",
                  "Jazz",
                  "Other",
                ].map((g) => (
                  <option
                    key={g}
                    value={g.toLowerCase()}
                  >
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {/* TAGS */}
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">
              Tags
            </label>
            <input
              type="text"
              value={tagInput}
              onChange={(e) =>
                setTagInput(e.target.value)
              }
              onKeyDown={addTag}
              placeholder={
                tags.length >= 15
                  ? "Maximum tags reached"
                  : "Press Enter to add"
              }
              maxLength={50}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500"
              disabled={
                uploading || tags.length >= 15
              }
            />
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded text-xs flex items-center gap-1"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="text-zinc-500 hover:text-red-400"
                      disabled={uploading}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
            <p className="text-xs text-zinc-600 mt-1">
              {tags.length}/15 tags
            </p>
          </div>
          {/* EXPLICIT */}
          <div className="flex items-center gap-2 mt-2">
            <input
              type="checkbox"
              id="explicit"
              checked={explicit}
              onChange={(e) =>
                setExplicit(e.target.checked)
              }
              className="w-4 h-4 rounded bg-zinc-900 border border-zinc-700 text-blue-600 focus:ring-blue-500"
              disabled={uploading}
            />
            <label
              htmlFor="explicit"
              className="text-sm text-zinc-400 cursor-pointer"
            >
              Explicit Content
            </label>
          </div>
          {/* UPLOAD */}
          <button
            type="button"
            onClick={handleUpload}
            disabled={
              uploading ||
              !audioFile ||
              !title.trim() ||
              !user
            }
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-zinc-800 disabled:text-zinc-600 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Upload className="w-5 h-5" />
            )}
            {uploading
              ? "Uploading..."
              : "Publish Track"}
          </button>
        </div>
      </main>
    </div>
  );
}
