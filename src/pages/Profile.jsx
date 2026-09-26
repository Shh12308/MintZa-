import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import {
  Play,
  Grid,
  Music,
  LogOut,
  Verified,
  Search,
  MapPin,
  Users,
  Eye,
  ExternalLink,
  Mail,
  Camera,
  Pencil,
  Heart,
  Clock,
  MoreHorizontal,
  X,
  Minimize,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  VolumeX,
  Volume1,
  Volume2,
  Share2,
  UserPlus,
  Settings,
} from "lucide-react";

import { useMusicPlayer } from "../context/MusicPlayerContext";
import { BACKEND } from "../utils/api";

// ============================================================
// API
// ============================================================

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

const api = async (config) => {
  try {
    const response = await axios({
      baseURL: BACKEND,
      ...config,
      headers: {
        Accept: "application/json",
        ...(config.headers || {}),
        ...getAuthHeaders(),
      },
    });

    return response.data;
  } catch (error) {
    console.error("API request failed:", {
      url: config.url,
      method: config.method,
      status: error?.response?.status,
      data: error?.response?.data,
    });

    throw error;
  }
};

// ------------------------------------------------------------
// PROFILE
// ------------------------------------------------------------

const fetchProfile = () =>
  api({
    url: "/api/users/profile",
    method: "GET",
  });

const updateProfile = (data) =>
  api({
    url: "/api/users/profile",
    method: "PUT",
    data,
  });

// ------------------------------------------------------------
// VIDEOS
// ------------------------------------------------------------

const fetchMyVideos = () =>
  api({
    url: "/api/users/my/videos",
    method: "GET",
  });

// ------------------------------------------------------------
// SHORTS
// ------------------------------------------------------------

const fetchMyShorts = () =>
  api({
    url: "/api/users/my/shorts",
    method: "GET",
  });

// ------------------------------------------------------------
// PROFILE PICTURE
// ------------------------------------------------------------

const uploadProfilePicture = (file) => {
  const formData = new FormData();

  formData.append("profile_pic", file);

  return api({
    url: "/api/users/profile/pic",
    method: "POST",
    data: formData,
  });
};

// ------------------------------------------------------------
// COVER PHOTO
// ------------------------------------------------------------

const uploadCoverPicture = (file) => {
  const formData = new FormData();

  formData.append("cover_photo", file);

  return api({
    url: "/api/users/cover",
    method: "POST",
    data: formData,
  });
};

// ------------------------------------------------------------
// LOGOUT
// ------------------------------------------------------------

const logoutUser = async () => {
  try {
    await api({
      url: "/api/auth/logout",
      method: "POST",
    });
  } catch (error) {
    console.warn("Backend logout failed:", error);
  }

  localStorage.removeItem("mintza_token");
};

// ============================================================
// HELPERS
// ============================================================

const formatNumber = (num) => {
  const n = Number(num) || 0;

  if (n >= 1000000000) {
    return `${(n / 1000000000)
      .toFixed(1)
      .replace(/\.0$/, "")}B`;
  }

  if (n >= 1000000) {
    return `${(n / 1000000)
      .toFixed(1)
      .replace(/\.0$/, "")}M`;
  }

  if (n >= 1000) {
    return `${(n / 1000)
      .toFixed(1)
      .replace(/\.0$/, "")}K`;
  }

  return String(n);
};

const formatDuration = (seconds) => {
  const s = Number(seconds);

  if (!Number.isFinite(s) || s <= 0) {
    return "0:00";
  }

  const hours = Math.floor(s / 3600);

  const minutes = Math.floor(
    (s % 3600) / 60
  );

  const secs = Math.floor(s % 60)
    .toString()
    .padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${minutes
      .toString()
      .padStart(2, "0")}:${secs}`;
  }

  return `${minutes}:${secs}`;
};

const getArray = (data, keys = []) => {
  if (Array.isArray(data)) {
    return data;
  }

  for (const key of keys) {
    if (Array.isArray(data?.[key])) {
      return data[key];
    }
  }

  return [];
};

const getProfileObject = (data) => {
  if (!data) {
    return null;
  }

  if (
    data.user &&
    typeof data.user === "object"
  ) {
    return data.user;
  }

  if (
    data.profile &&
    typeof data.profile === "object"
  ) {
    return data.profile;
  }

  if (
    data.data?.user &&
    typeof data.data.user === "object"
  ) {
    return data.data.user;
  }

  if (
    data.data?.profile &&
    typeof data.data.profile === "object"
  ) {
    return data.data.profile;
  }

  if (
    data.data &&
    typeof data.data === "object" &&
    !Array.isArray(data.data)
  ) {
    return data.data;
  }

  if (
    typeof data === "object" &&
    !Array.isArray(data)
  ) {
    return data;
  }

  return null;
};

const normalizeProfile = (raw) => {
  const d = getProfileObject(raw);

  if (!d) {
    return null;
  }

  return {
    id:
      d.id ??
      d.user_id ??
      d.userId ??
      null,

    username:
      d.username ??
      d.user_name ??
      d.handle ??
      "",

    displayName:
      d.display_name ??
      d.displayName ??
      d.name ??
      d.username ??
      d.user_name ??
      "User",

    email: d.email ?? "",

    bio:
      d.bio ??
      d.description ??
      "",

    location:
      d.location ??
      "",

    website:
      d.website ??
      "",

    is_verified:
      d.is_verified === true ||
      d.is_verified === 1 ||
      d.is_verified === "1" ||
      d.verified === true,

    profilePicture:
      d.profile_url ??
      d.profile_pic ??
      d.profile_picture ??
      d.avatar_url ??
      d.avatar ??
      null,

    coverPhoto:
      d.cover_url ??
      d.cover_photo ??
      d.coverPhoto ??
      null,

    stats: {
      subscribers:
        Number(
          d.subscribers_count ??
          d.subscriber_count ??
          d.followers_count ??
          0
        ) || 0,

      following:
        Number(
          d.following_count ??
          0
        ) || 0,

      totalViews:
        Number(
          d.total_views ??
          d.views_count ??
          d.totalViews ??
          0
        ) || 0,

      likes:
        Number(
          d.likes_count ??
          d.total_likes ??
          0
        ) || 0,

      videoCount:
        Number(
          d.video_count ??
          d.videos_count ??
          0
        ) || 0,

      shortCount:
        Number(
          d.short_count ??
          d.shorts_count ??
          0
        ) || 0,
    },

    role:
      d.role ??
      "user",
  };
};

const normalizeWebsite = (website) => {
  if (!website) {
    return "";
  }

  const value = website.trim();

  if (!value) {
    return "";
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `https://${value}`;
};

const getErrorMessage = (
  error,
  fallback
) => {
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

// ============================================================
// LOADING
// ============================================================

function LoadingProfile() {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center">
      <div className="w-10 h-10 border-2 border-gray-800 border-t-white rounded-full animate-spin mb-4" />

      <p className="text-gray-500 text-sm">
        Loading profile...
      </p>
    </div>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({
  message,
  icon,
}) {
  return (
    <div className="w-full py-20 flex flex-col items-center justify-center text-center">
      <div className="w-16 h-16 rounded-full border border-white/10 flex items-center justify-center mb-4">
        {icon}
      </div>

      <p className="text-gray-500 text-sm">
        {message}
      </p>
    </div>
  );
}

// ============================================================
// EDIT PROFILE MODAL
// ============================================================

function EditProfileModal({
  isOpen,
  onClose,
  profile,
  onSave,
  onUploadProfilePic,
  onUploadCoverPhoto,
  uploadingProfilePic,
  uploadingCoverPhoto,
}) {
  const [formData, setFormData] =
    useState({
      displayName: "",
      bio: "",
      location: "",
      website: "",
    });

  const [saving, setSaving] =
    useState(false);

  const [saveError, setSaveError] =
    useState("");

  const profilePicRef =
    useRef(null);

  const coverPhotoRef =
    useRef(null);

  useEffect(() => {
    if (!isOpen || !profile) {
      return;
    }

    setFormData({
      displayName:
        profile.displayName ||
        profile.username ||
        "",

      bio: profile.bio || "",

      location:
        profile.location || "",

      website:
        profile.website || "",
    });

    setSaveError("");

    if (profilePicRef.current) {
      profilePicRef.current.value = "";
    }

    if (coverPhotoRef.current) {
      coverPhotoRef.current.value = "";
    }
  }, [isOpen, profile]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleEscape = (event) => {
      if (
        event.key === "Escape" &&
        !saving
      ) {
        onClose();
      }
    };

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [
    isOpen,
    saving,
    onClose,
  ]);

  const handleChange = (event) => {
    const {
      name,
      value,
    } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSave = async () => {
    if (saving) {
      return;
    }

    setSaving(true);
    setSaveError("");

    try {
      await onSave(formData);

      const profileFile =
        profilePicRef.current
          ?.files?.[0];

      const coverFile =
        coverPhotoRef.current
          ?.files?.[0];

      if (profileFile) {
        await onUploadProfilePic(
          profileFile
        );
      }

      if (coverFile) {
        await onUploadCoverPhoto(
          coverFile
        );
      }

      onClose();
    } catch (error) {
      setSaveError(
        getErrorMessage(
          error,
          "Something went wrong."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen || !profile) {
    return null;
  }

  const busy =
    saving ||
    uploadingProfilePic ||
    uploadingCoverPhoto;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      onMouseDown={(event) => {
        if (
          event.target ===
            event.currentTarget &&
          !busy
        ) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-lg bg-[#121212] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}

        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="text-lg font-bold">
            Edit profile
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>

        {saveError && (
          <div className="mx-5 mt-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {saveError}
          </div>
        )}

        <div className="p-5 space-y-6">
          {/* Profile picture */}

          <div className="flex flex-col items-center">
            <div className="relative">
              <div className="w-28 h-28 rounded-full overflow-hidden bg-gradient-to-br from-purple-600 to-blue-600 border-4 border-[#202020]">
                {profile.profilePicture ? (
                  <img
                    src={
                      profile.profilePicture
                    }
                    alt={
                      profile.displayName
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl font-bold">
                    {profile.displayName
                      ?.charAt(0)
                      ?.toUpperCase() ||
                      "U"}
                  </div>
                )}
              </div>

              <label
                htmlFor="profile-upload"
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center cursor-pointer border-4 border-[#121212]"
              >
                <Camera size={16} />
              </label>

              <input
                ref={profilePicRef}
                id="profile-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                disabled={busy}
              />
            </div>

            <p className="text-xs text-gray-500 mt-3">
              Change profile photo
            </p>
          </div>

          {/* Cover */}

          <div>
            <label className="block text-sm text-gray-400 mb-2">
              Cover photo
            </label>

            <div className="relative h-28 rounded-xl overflow-hidden bg-gradient-to-r from-purple-950 to-blue-950 border border-white/10">
              {profile.coverPhoto && (
                <img
                  src={
                    profile.coverPhoto
                  }
                  alt="Cover"
                  className="w-full h-full object-cover"
                />
              )}

              <label
                htmlFor="cover-upload"
                className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer"
              >
                <span className="px-4 py-2 bg-black/70 rounded-full text-sm font-medium">
                  <Camera
                    size={15}
                    className="inline mr-2"
                  />
                  Change cover
                </span>
              </label>

              <input
                ref={coverPhotoRef}
                id="cover-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                disabled={busy}
              />
            </div>
          </div>

          {/* Name */}

          <div>
            <label className="block text-sm text-gray-400 mb-2">
              Name
            </label>

            <input
              type="text"
              name="displayName"
              value={
                formData.displayName
              }
              onChange={handleChange}
              maxLength={80}
              className="w-full bg-[#1b1b1b] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
              placeholder="Your name"
            />
          </div>

          {/* Bio */}

          <div>
            <label className="block text-sm text-gray-400 mb-2">
              Bio
            </label>

            <textarea
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              rows={4}
              maxLength={500}
              className="w-full bg-[#1b1b1b] border border-white/10 rounded-xl px-4 py-3 text-white resize-none focus:outline-none focus:border-blue-500"
              placeholder="Tell people about yourself..."
            />

            <div className="text-right text-xs text-gray-600 mt-1">
              {formData.bio.length}/500
            </div>
          </div>

          {/* Location / website */}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Location
              </label>

              <input
                type="text"
                name="location"
                value={
                  formData.location
                }
                onChange={handleChange}
                maxLength={100}
                className="w-full bg-[#1b1b1b] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                placeholder="London, UK"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Website
              </label>

              <input
                type="text"
                name="website"
                value={
                  formData.website
                }
                onChange={handleChange}
                maxLength={200}
                className="w-full bg-[#1b1b1b] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                placeholder="example.com"
              />
            </div>
          </div>
        </div>

        {/* Footer */}

        <div className="px-5 py-4 border-t border-white/10 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-5 py-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/5"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={busy}
            className="px-6 py-2.5 rounded-xl bg-white text-black font-semibold hover:bg-gray-200 disabled:opacity-50"
          >
            {busy
              ? "Saving..."
              : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// MEDIA GRID
// ============================================================

function MediaGrid({
  items,
  type,
  onOpen,
}) {
  if (!items.length) {
    return null;
  }

  return (
    <div className="grid grid-cols-3 gap-[2px] sm:gap-1">
      {items.map((item) => {
        const image =
          item.thumbnail_url ||
          item.thumbnail ||
          item.cover ||
          "/default-cover.jpg";

        const isVideo =
          type === "videos";

        const isShort =
          type === "shorts";

        return (
          <button
            type="button"
            key={item.id}
            onClick={() =>
              onOpen(item)
            }
            className="relative aspect-square bg-[#151515] overflow-hidden group"
          >
            <img
              src={image}
              alt={
                item.title ||
                "Post"
              }
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              onError={(event) => {
                event.currentTarget.src =
                  "/default-cover.jpg";
              }}
            />

            {/* Hover overlay */}

            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition flex items-center justify-center">
              <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-4 text-white font-semibold">
                <span className="flex items-center gap-1">
                  <Heart
                    size={18}
                    fill="currentColor"
                  />
                  {formatNumber(
                    item.likes
                  )}
                </span>

                <span className="flex items-center gap-1">
                  <Eye size={18} />
                  {formatNumber(
                    item.views
                  )}
                </span>
              </div>
            </div>

            {/* Video icon */}

            {(isVideo || isShort) && (
              <div className="absolute top-2 right-2">
                <div className="w-7 h-7 rounded-full bg-black/60 backdrop-blur flex items-center justify-center">
                  <Play
                    size={13}
                    fill="currentColor"
                  />
                </div>
              </div>
            )}

            {/* Duration */}

            {Number(
              item.duration
            ) > 0 && (
              <div className="absolute bottom-2 right-2 bg-black/75 rounded px-1.5 py-0.5 text-[10px] font-medium">
                {formatDuration(
                  item.duration
                )}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ============================================================
// MUSIC LIST
// ============================================================

function MusicList({
  tracks,
  onPlay,
  currentTrackId,
}) {
  return (
    <div className="divide-y divide-white/5">
      {tracks.map(
        (track, index) => {
          const image =
            track.thumbnail_url ||
            track.cover ||
            "/default-cover.jpg";

          const isPlaying =
            currentTrackId ===
            track.id;

          return (
            <button
              type="button"
              key={track.id}
              onClick={() =>
                onPlay(track)
              }
              className={`w-full flex items-center gap-3 py-3 text-left transition ${
                isPlaying
                  ? "bg-white/5"
                  : "hover:bg-white/5"
              }`}
            >
              <span className="w-6 text-center text-xs text-gray-600">
                {index + 1}
              </span>

              <img
                src={image}
                alt={
                  track.title ||
                  "Track"
                }
                className="w-12 h-12 rounded-lg object-cover bg-gray-900"
              />

              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium truncate ${
                    isPlaying
                      ? "text-green-400"
                      : "text-white"
                  }`}
                >
                  {track.title ||
                    "Untitled track"}
                </p>

                <p className="text-xs text-gray-500 truncate mt-1">
                  {track.artist ||
                    track.artist_name ||
                    "You"}
                </p>
              </div>

              <span className="text-xs text-gray-600">
                {formatDuration(
                  track.duration
                )}
              </span>

              <MoreHorizontal
                size={18}
                className="text-gray-600"
              />
            </button>
          );
        }
      )}
    </div>
  );
}

// ============================================================
// NOW PLAYING
// ============================================================

function NowPlaying() {
  const {
    currentTrack,
    playing,
    togglePlay,
    nextTrack,
    prevTrack,
    progress,
    duration,
    seek,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    volume,
    changeVolume,
    favorites,
    addToFavorites,
    removeFromFavorites,
    setShowFull,
  } = useMusicPlayer();

  const [
    touchStartY,
    setTouchStartY,
  ] = useState(null);

  const [
    touchEndY,
    setTouchEndY,
  ] = useState(null);

  if (!currentTrack) {
    return null;
  }

  const cover =
    currentTrack.cover ||
    currentTrack.thumbnail_url ||
    currentTrack.thumbnail ||
    "/default-cover.jpg";

  const isFav =
    Array.isArray(favorites) &&
    favorites.includes(
      currentTrack.id
    );

  const handleTouchStart = (
    event
  ) => {
    setTouchStartY(
      event.touches[0].clientY
    );

    setTouchEndY(null);
  };

  const handleTouchMove = (
    event
  ) => {
    setTouchEndY(
      event.touches[0].clientY
    );
  };

  const handleTouchEnd = () => {
    if (
      touchStartY === null ||
      touchEndY === null
    ) {
      return;
    }

    const difference =
      touchStartY - touchEndY;

    if (difference > 50) {
      nextTrack();
    }

    if (difference < -50) {
      prevTrack();
    }

    setTouchStartY(null);
    setTouchEndY(null);
  };

  const cycleRepeat = () => {
    if (repeat === "none") {
      setRepeat("all");
    } else if (repeat === "all") {
      setRepeat("one");
    } else {
      setRepeat("none");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] bg-black flex flex-col items-center justify-between text-white"
      onTouchStart={
        handleTouchStart
      }
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="absolute inset-0 bg-cover bg-center blur-3xl opacity-30 scale-110"
        style={{
          backgroundImage: `url(${cover})`,
        }}
      />

      <div className="absolute inset-0 bg-black/60" />

      <button
        type="button"
        onClick={() =>
          setShowFull(false)
        }
        className="absolute top-5 left-5 z-20 p-2.5 bg-gray-800/80 rounded-full"
      >
        <Minimize size={22} />
      </button>

      <div className="relative z-10 w-full h-full max-w-xl mx-auto p-5 flex flex-col">
        <div className="h-10" />

        <div className="flex-1 flex items-center justify-center">
          <img
            src={cover}
            alt={
              currentTrack.title ||
              "Now playing"
            }
            className="w-full max-w-[520px] aspect-square object-cover rounded-2xl shadow-2xl"
          />
        </div>

        <div className="text-center mt-5 mb-4">
          <h2 className="text-xl font-bold truncate">
            {currentTrack.title ||
              "Unknown track"}
          </h2>

          <p className="text-gray-400 mt-1">
            {currentTrack.artist ||
              currentTrack.artist_name ||
              "You"}
          </p>
        </div>

        <div className="mb-5">
          <input
            type="range"
            min="0"
            max={
              duration || 100
            }
            value={Math.min(
              progress || 0,
              duration || 100
            )}
            onChange={(event) =>
              seek(
                Number(
                  event.target.value
                )
              )
            }
            className="w-full accent-white"
          />

          <div className="flex justify-between text-xs text-gray-500">
            <span>
              {formatDuration(
                progress
              )}
            </span>

            <span>
              {formatDuration(
                duration
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={() =>
              setShuffle(!shuffle)
            }
            className={
              shuffle
                ? "text-blue-400"
                : "text-gray-500"
            }
          >
            <Shuffle size={21} />
          </button>

          <button
            type="button"
            onClick={prevTrack}
          >
            <SkipBack
              size={26}
              fill="currentColor"
            />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center"
          >
            {playing ? (
              <Pause
                size={29}
                fill="currentColor"
              />
            ) : (
              <Play
                size={29}
                fill="currentColor"
                className="ml-1"
              />
            )}
          </button>

          <button
            type="button"
            onClick={nextTrack}
          >
            <SkipForward
              size={26}
              fill="currentColor"
            />
          </button>

          <button
            type="button"
            onClick={cycleRepeat}
            className={
              repeat !== "none"
                ? "text-blue-400"
                : "text-gray-500"
            }
          >
            {repeat === "one" ? (
              <Repeat1 size={21} />
            ) : (
              <Repeat size={21} />
            )}
          </button>
        </div>

        <div className="flex items-center justify-between pb-4">
          <button
            type="button"
            onClick={() =>
              isFav
                ? removeFromFavorites(
                    currentTrack.id
                  )
                : addToFavorites(
                    currentTrack.id
                  )
            }
            className={
              isFav
                ? "text-red-500"
                : "text-gray-500"
            }
          >
            <Heart
              size={22}
              fill={
                isFav
                  ? "currentColor"
                  : "none"
              }
            />
          </button>

          <div className="flex items-center gap-2 w-1/2">
            <button
              type="button"
              onClick={() =>
                changeVolume(
                  volume === 0
                    ? 0.8
                    : 0
                )
              }
            >
              {volume === 0 ? (
                <VolumeX size={19} />
              ) : volume < 0.5 ? (
                <Volume1 size={19} />
              ) : (
                <Volume2 size={19} />
              )}
            </button>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(event) =>
                changeVolume(
                  Number(
                    event.target.value
                  )
                )
              }
              className="flex-1 accent-white"
            />
          </div>

          <MoreHorizontal size={22} />
        </div>
      </div>
    </div>
  );
}

// ============================================================
// MAIN PROFILE PAGE
// ============================================================

export default function MyProfilePage() {
  const navigate =
    useNavigate();

  const {
    tracks = [],
    playTrack,
    currentTrack,
    showFull,
  } = useMusicPlayer();

  const [profile, setProfile] =
    useState(null);

  const [videos, setVideos] =
    useState([]);

  const [shorts, setShorts] =
    useState([]);

  const [
    activeTab,
    setActiveTab,
  ] = useState("videos");

  const [
    showEditProfile,
    setShowEditProfile,
  ] = useState(false);

  const [
    isLoading,
    setIsLoading,
  ] = useState(true);

  const [error, setError] =
    useState("");

  const [
    uploadingProfilePic,
    setUploadingProfilePic,
  ] = useState(false);

  const [
    uploadingCoverPhoto,
    setUploadingCoverPhoto,
  ] = useState(false);

  const [
    loggingOut,
    setLoggingOut,
  ] = useState(false);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  // ==========================================================
  // AUTH
  // ==========================================================

  useEffect(() => {
    if (!getToken()) {
      navigate("/auth", {
        replace: true,
      });
    }
  }, [navigate]);

  // ==========================================================
  // LOAD PROFILE
  // ==========================================================

  const loadProfile = async ({
    silent = false,
  } = {}) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setError("");

      const token =
        getToken();

      if (!token) {
        navigate("/auth", {
          replace: true,
        });

        return;
      }

      const [
        profileData,
        videosData,
        shortsData,
      ] = await Promise.all([
        fetchProfile(),

        fetchMyVideos().catch(
          (error) => {
            console.warn(
              "Could not load videos:",
              error?.response
                ?.data || error
            );

            return [];
          }
        ),

        fetchMyShorts().catch(
          (error) => {
            console.warn(
              "Could not load shorts:",
              error?.response
                ?.data || error
            );

            return [];
          }
        ),
      ]);

      console.log(
        "PROFILE API RESPONSE:",
        profileData
      );

      const normalized =
        normalizeProfile(
          profileData
        );

      console.log(
        "NORMALIZED PROFILE:",
        normalized
      );

      if (!normalized) {
        throw new Error(
          "The server returned an empty profile."
        );
      }

      setProfile(
        normalized
      );

      // IMPORTANT:
      // Only set videos from videosData.
      // The old version accidentally set this twice.

      setVideos(
        getArray(
          videosData,
          [
            "videos",
            "data",
            "items",
          ]
        )
      );

      setShorts(
        getArray(
          shortsData,
          [
            "shorts",
            "data",
            "items",
          ]
        )
      );
    } catch (err) {
      console.error(
        "Failed to load profile:",
        err
      );

      const status =
        err?.response?.status;

      if (status === 401) {
        localStorage.removeItem(
          "mintza_token"
        );

        navigate("/auth", {
          replace: true,
        });

        return;
      }

      setError(
        getErrorMessage(
          err,
          "Failed to load profile. Please try again."
        )
      );
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!getToken()) {
      return;
    }

    loadProfile();
  }, []);

  // ==========================================================
  // SAVE PROFILE
  // ==========================================================

  const handleSaveProfile = async (
    data
  ) => {
    try {
      await updateProfile({
        display_name:
          data.displayName.trim(),

        bio: data.bio.trim(),

        location:
          data.location.trim(),

        website:
          data.website.trim(),
      });

      setProfile(
        (previous) =>
          previous
            ? {
                ...previous,

                displayName:
                  data.displayName.trim(),

                bio:
                  data.bio.trim(),

                location:
                  data.location.trim(),

                website:
                  data.website.trim(),
              }
            : previous
      );
    } catch (err) {
      const status =
        err?.response?.status;

      if (status === 401) {
        localStorage.removeItem(
          "mintza_token"
        );

        navigate("/auth", {
          replace: true,
        });
      }

      throw err;
    }
  };

  // ==========================================================
  // PROFILE PICTURE
  // ==========================================================

  const handleUploadProfilePic =
    async (file) => {
      if (!file) {
        return;
      }

      setUploadingProfilePic(
        true
      );

      try {
        const result =
          await uploadProfilePicture(
            file
          );

        const data =
          result?.data ||
          result ||
          {};

        const url =
          data.profile_url ||
          data.profile_pic ||
          data.profile_picture ||
          data.url;

        if (url) {
          setProfile(
            (previous) =>
              previous
                ? {
                    ...previous,
                    profilePicture: `${url}${
                      url.includes(
                        "?"
                      )
                        ? "&"
                        : "?"
                    }v=${Date.now()}`,
                  }
                : previous
          );
        }
      } catch (err) {
        const status =
          err?.response
            ?.status;

        if (status === 401) {
          localStorage.removeItem(
            "mintza_token"
          );

          navigate("/auth", {
            replace: true,
          });
        }

        throw err;
      } finally {
        setUploadingProfilePic(
          false
        );
      }
    };

  // ==========================================================
  // COVER PHOTO
  // ==========================================================

  const handleUploadCoverPhoto =
    async (file) => {
      if (!file) {
        return;
      }

      setUploadingCoverPhoto(
        true
      );

      try {
        const result =
          await uploadCoverPicture(
            file
          );

        const data =
          result?.data ||
          result ||
          {};

        const url =
          data.cover_url ||
          data.cover_photo ||
          data.coverPhoto ||
          data.url;

        if (url) {
          setProfile(
            (previous) =>
              previous
                ? {
                    ...previous,
                    coverPhoto: `${url}${
                      url.includes(
                        "?"
                      )
                        ? "&"
                        : "?"
                    }v=${Date.now()}`,
                  }
                : previous
          );
        }
      } catch (err) {
        const status =
          err?.response
            ?.status;

        if (status === 401) {
          localStorage.removeItem(
            "mintza_token"
          );

          navigate("/auth", {
            replace: true,
          });
        }

        throw err;
      } finally {
        setUploadingCoverPhoto(
          false
        );
      }
    };

  // ==========================================================
  // LOGOUT
  // ==========================================================

  const handleLogout =
    async () => {
      if (loggingOut) {
        return;
      }

      setLoggingOut(true);

      try {
        await logoutUser();
      } finally {
        navigate("/auth", {
          replace: true,
        });
      }
    };

  // ==========================================================
  // MEDIA OPEN
  // ==========================================================

  const handleOpenVideo = (
    item
  ) => {
    if (!item?.id) {
      return;
    }

    navigate(
      `/watch/${item.id}`
    );
  };

  const handleOpenShort = (
    item
  ) => {
    if (!item?.id) {
      return;
    }

    navigate(
      `/shorts/${item.id}`
    );
  };

  // ==========================================================
  // MUSIC
  // ==========================================================

  const handlePlayMusic = (
    track
  ) => {
    if (!track) {
      return;
    }

    playTrack(track);
  };

  // ==========================================================
  // SHARE PROFILE
  // ==========================================================

  const handleShareProfile =
    async () => {
      const url =
        window.location.href;

      try {
        if (
          navigator.share
        ) {
          await navigator.share(
            {
              title:
                profile.displayName,

              text: `Check out @${profile.username} on MintZa`,

              url,
            }
          );

          return;
        }

        if (
          navigator.clipboard
        ) {
          await navigator.clipboard.writeText(
            url
          );

          alert(
            "Profile link copied!"
          );
        }
      } catch (error) {
        console.warn(
          "Share cancelled or failed:",
          error
        );
      }
    };

  // ==========================================================
  // LOADING
  // ==========================================================

  if (isLoading) {
    return (
      <LoadingProfile />
    );
  }

  // ==========================================================
  // ERROR
  // ==========================================================

  if (
    error &&
    !profile
  ) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-5">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-full border border-red-500/20 bg-red-500/10 mx-auto mb-5 flex items-center justify-center">
            <X
              size={28}
              className="text-red-400"
            />
          </div>

          <h2 className="text-xl font-bold mb-2">
            Could not load profile
          </h2>

          <p className="text-gray-500 text-sm mb-6">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              loadProfile()
            }
            className="px-6 py-2.5 rounded-xl bg-white text-black font-semibold"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  // ==========================================================
  // TOTAL LIKES
  // ==========================================================

  const totalLikes =
    profile.stats.likes ||
    [...videos, ...shorts]
      .reduce(
        (total, item) =>
          total +
          (Number(
            item.likes
          ) || 0),
        0
      );

  const followerCount =
    profile.stats.subscribers;

  const followingCount =
    profile.stats.following;

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="min-h-screen bg-black text-white">
      {/* ======================================================
          TOP BAR
      ====================================================== */}

      <header className="sticky top-0 z-40 bg-black/90 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="font-black text-xl tracking-tight"
          >
            <span className="text-purple-500">
              ●
            </span>{" "}
            MintZa
          </Link>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                loadProfile({
                  silent: true,
                })
              }
              disabled={
                refreshing
              }
              className="p-2.5 text-gray-400 hover:text-white rounded-full hover:bg-white/10"
              title="Refresh"
            >
              <svg
                className={`w-5 h-5 ${
                  refreshing
                    ? "animate-spin"
                    : ""
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M20 11a8 8 0 0 0-15.5-2M4 5v4h4" />
                <path d="M4 13a8 8 0 0 0 15.5 2M20 19v-4h-4" />
              </svg>
            </button>

            <button
              type="button"
              onClick={() =>
                setShowEditProfile(
                  true
                )
              }
              className="p-2.5 text-gray-400 hover:text-white rounded-full hover:bg-white/10"
              title="Settings"
            >
              <Settings size={20} />
            </button>

            <button
              type="button"
              onClick={
                handleLogout
              }
              disabled={
                loggingOut
              }
              className="p-2.5 text-gray-400 hover:text-white rounded-full hover:bg-white/10"
              title="Logout"
            >
              <LogOut size={19} />
            </button>
          </div>
        </div>
      </header>

      {/* ======================================================
          PROFILE HEADER
      ====================================================== */}

      <main className="max-w-4xl mx-auto">
        <section className="px-4 pt-8 pb-5 sm:pt-10">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar */}

            <button
              type="button"
              onClick={() =>
                setShowEditProfile(
                  true
                )
              }
              className="relative flex-shrink-0"
            >
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full p-[3px] bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600">
                <div className="w-full h-full rounded-full bg-black p-[3px]">
                  <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-purple-600 to-blue-600">
                    {profile.profilePicture ? (
                      <img
                        src={
                          profile.profilePicture
                        }
                        alt={
                          profile.displayName
                        }
                        className="w-full h-full object-cover"
                        onError={(
                          event
                        ) => {
                          event.currentTarget.style.display =
                            "none";
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl font-bold">
                        {profile.displayName
                          ?.charAt(
                            0
                          )
                          ?.toUpperCase() ||
                          "U"}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="absolute bottom-0 right-1 w-8 h-8 rounded-full bg-blue-600 border-4 border-black flex items-center justify-center">
                <Pencil size={13} />
              </div>
            </button>

            {/* Details */}

            <div className="flex-1 w-full text-center sm:text-left">
              {/* Username */}

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center justify-center sm:justify-start gap-1.5">
                  <h1 className="text-xl sm:text-2xl font-bold">
                    @{profile.username}
                  </h1>

                  {profile.is_verified && (
                    <Verified
                      size={19}
                      className="text-blue-400"
                      fill="currentColor"
                    />
                  )}
                </div>

                <div className="hidden sm:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setShowEditProfile(
                        true
                      )
                    }
                    className="px-5 py-2 rounded-lg bg-white text-black text-sm font-bold hover:bg-gray-200"
                  >
                    Edit profile
                  </button>

                  <button
                    type="button"
                    onClick={
                      handleShareProfile
                    }
                    className="p-2 rounded-lg bg-white/10 hover:bg-white/15"
                  >
                    <Share2
                      size={17}
                    />
                  </button>
                </div>
              </div>

              {/* Stats */}

              <div className="flex justify-center sm:justify-start gap-7 sm:gap-8 mt-5">
                <div className="text-center sm:text-left">
                  <p className="font-bold text-base">
                    {formatNumber(
                      videos.length +
                        shorts.length
                    )}
                  </p>

                  <p className="text-xs text-gray-500">
                    Posts
                  </p>
                </div>

                <div className="text-center sm:text-left">
                  <p className="font-bold text-base">
                    {formatNumber(
                      followerCount
                    )}
                  </p>

                  <p className="text-xs text-gray-500">
                    Followers
                  </p>
                </div>

                <div className="text-center sm:text-left">
                  <p className="font-bold text-base">
                    {formatNumber(
                      followingCount
                    )}
                  </p>

                  <p className="text-xs text-gray-500">
                    Following
                  </p>
                </div>

                <div className="text-center sm:text-left">
                  <p className="font-bold text-base">
                    {formatNumber(
                      totalLikes
                    )}
                  </p>

                  <p className="text-xs text-gray-500">
                    Likes
                  </p>
                </div>
              </div>

              {/* Mobile actions */}

              <div className="flex sm:hidden gap-2 mt-5">
                <button
                  type="button"
                  onClick={() =>
                    setShowEditProfile(
                      true
                    )
                  }
                  className="flex-1 py-2 rounded-lg bg-white text-black text-sm font-bold"
                >
                  Edit profile
                </button>

                <button
                  type="button"
                  onClick={
                    handleShareProfile
                  }
                  className="px-4 rounded-lg bg-white/10"
                >
                  <Share2
                    size={17}
                  />
                </button>
              </div>

              {/* Name / bio */}

              <div className="mt-5">
                <p className="font-semibold">
                  {profile.displayName}
                </p>

                {profile.bio && (
                  <p className="text-sm text-gray-300 whitespace-pre-line mt-1 max-w-xl">
                    {profile.bio}
                  </p>
                )}

                {profile.location && (
                  <p className="flex items-center justify-center sm:justify-start gap-1 text-xs text-gray-500 mt-2">
                    <MapPin
                      size={13}
                    />
                    {
                      profile.location
                    }
                  </p>
                )}

                {profile.website && (
                  <a
                    href={normalizeWebsite(
                      profile.website
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-blue-400 hover:text-blue-300 mt-2"
                  >
                    <ExternalLink
                      size={13}
                    />
                    {
                      profile.website
                    }
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================
            TABS
        ==================================================== */}

        <div className="border-b border-white/10 sticky top-14 z-30 bg-black/95 backdrop-blur-xl">
          <div className="grid grid-cols-4">
            <button
              type="button"
              onClick={() =>
                setActiveTab(
                  "videos"
                )
              }
              className={`h-12 flex items-center justify-center border-b-2 transition ${
                activeTab ===
                "videos"
                  ? "border-white text-white"
                  : "border-transparent text-gray-600"
              }`}
            >
              <Grid size={20} />
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveTab(
                  "shorts"
                )
              }
              className={`h-12 flex items-center justify-center border-b-2 transition ${
                activeTab ===
                "shorts"
                  ? "border-white text-white"
                  : "border-transparent text-gray-600"
              }`}
            >
              <Play
                size={20}
              />
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveTab(
                  "music"
                )
              }
              className={`h-12 flex items-center justify-center border-b-2 transition ${
                activeTab ===
                "music"
                  ? "border-white text-white"
                  : "border-transparent text-gray-600"
              }`}
            >
              <Music
                size={20}
              />
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveTab(
                  "about"
                )
              }
              className={`h-12 flex items-center justify-center border-b-2 transition ${
                activeTab ===
                "about"
                  ? "border-white text-white"
                  : "border-transparent text-gray-600"
              }`}
            >
              <MoreHorizontal
                size={21}
              />
            </button>
          </div>
        </div>

        {/* ====================================================
            CONTENT
        ==================================================== */}

        <section className="pb-20">
          {/* VIDEOS */}

          {activeTab ===
            "videos" && (
            <>
              {videos.length >
              0 ? (
                <MediaGrid
                  items={videos}
                  type="videos"
                  onOpen={
                    handleOpenVideo
                  }
                />
              ) : (
                <EmptyState
                  message="No posts yet"
                  icon={
                    <Grid
                      size={28}
                      className="text-gray-600"
                    />
                  }
                />
              )}
            </>
          )}

          {/* SHORTS */}

          {activeTab ===
            "shorts" && (
            <>
              {shorts.length >
              0 ? (
                <MediaGrid
                  items={shorts}
                  type="shorts"
                  onOpen={
                    handleOpenShort
                  }
                />
              ) : (
                <EmptyState
                  message="No shorts yet"
                  icon={
                    <Play
                      size={28}
                      className="text-gray-600"
                    />
                  }
                />
              )}
            </>
          )}

          {/* MUSIC */}

          {activeTab ===
            "music" && (
            <div className="px-4 py-6">
              {tracks.length >
              0 ? (
                <>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-900 flex-shrink-0">
                      <img
                        src={
                          tracks[0]
                            .thumbnail_url ||
                          tracks[0]
                            .cover ||
                          "/default-cover.jpg"
                        }
                        alt="My Music"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-wider text-gray-600 font-bold">
                        Music
                      </p>

                      <h2 className="text-xl font-bold mt-1">
                        My tracks
                      </h2>

                      <p className="text-xs text-gray-500 mt-1">
                        {
                          tracks.length
                        }{" "}
                        tracks
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handlePlayMusic(
                          tracks[0]
                        )
                      }
                      className="ml-auto w-11 h-11 rounded-full bg-green-500 text-black flex items-center justify-center flex-shrink-0"
                    >
                      <Play
                        size={19}
                        fill="currentColor"
                        className="ml-0.5"
                      />
                    </button>
                  </div>

                  <MusicList
                    tracks={
                      tracks
                    }
                    onPlay={
                      handlePlayMusic
                    }
                    currentTrackId={
                      currentTrack?.id
                    }
                  />
                </>
              ) : (
                <EmptyState
                  message="No music uploaded yet"
                  icon={
                    <Music
                      size={28}
                      className="text-gray-600"
                    />
                  }
                />
              )}
            </div>
          )}

          {/* ABOUT */}

          {activeTab ===
            "about" && (
            <div className="px-4 py-7 space-y-6">
              <div>
                <h3 className="font-bold text-lg">
                  About
                </h3>

                <p className="text-gray-400 text-sm leading-relaxed mt-3 whitespace-pre-line">
                  {profile.bio ||
                    "No bio yet."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {profile.email && (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                    <Mail
                      size={16}
                      className="text-gray-500 mb-2"
                    />

                    <p className="text-xs text-gray-600">
                      Email
                    </p>

                    <p className="text-sm mt-1 break-all">
                      {
                        profile.email
                      }
                    </p>
                  </div>
                )}

                {profile.location && (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                    <MapPin
                      size={16}
                      className="text-gray-500 mb-2"
                    />

                    <p className="text-xs text-gray-600">
                      Location
                    </p>

                    <p className="text-sm mt-1">
                      {
                        profile.location
                      }
                    </p>
                  </div>
                )}

                {profile.website && (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                    <ExternalLink
                      size={16}
                      className="text-gray-500 mb-2"
                    />

                    <p className="text-xs text-gray-600">
                      Website
                    </p>

                    <a
                      href={normalizeWebsite(
                        profile.website
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-400 hover:underline break-all"
                    >
                      {
                        profile.website
                      }
                    </a>
                  </div>
                )}

                <div className="p-4 rounded-xl bg-white/5 border border-white/5">
                  <Users
                    size={16}
                    className="text-gray-500 mb-2"
                  />

                  <p className="text-xs text-gray-600">
                    Role
                  </p>

                  <p className="text-sm mt-1 capitalize">
                    {
                      profile.role
                    }
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* ======================================================
          EDIT PROFILE
      ====================================================== */}

      <EditProfileModal
        isOpen={
          showEditProfile
        }
        onClose={() =>
          setShowEditProfile(
            false
          )
        }
        profile={profile}
        onSave={
          handleSaveProfile
        }
        onUploadProfilePic={
          handleUploadProfilePic
        }
        onUploadCoverPhoto={
          handleUploadCoverPhoto
        }
        uploadingProfilePic={
          uploadingProfilePic
        }
        uploadingCoverPhoto={
          uploadingCoverPhoto
        }
      />

      {/* ======================================================
          MUSIC PLAYER
      ====================================================== */}

      {showFull &&
        currentTrack && (
          <NowPlaying />
        )}
    </div>
  );
}
