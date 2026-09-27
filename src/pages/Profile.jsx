import React, {
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";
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
  Camera,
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
  Plus,
} from "lucide-react";

import {
  useMusicPlayer,
} from "../context/MusicPlayerContext";

import {
  BACKEND,
} from "../utils/api";

// ============================================================
// API
// ============================================================

const getToken = () => {
  return localStorage.getItem(
    "mintza_token"
  );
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
    const isFormData =
      typeof FormData !== "undefined" &&
      config.data instanceof FormData;

    const response = await axios({
      baseURL: BACKEND,
      ...config,

      headers: {
        Accept: "application/json",

        ...(config.headers || {}),

        ...getAuthHeaders(),

        // IMPORTANT:
        // Never manually set Content-Type for FormData.
        ...(isFormData
          ? {}
          : {
              "Content-Type":
                "application/json",
            }),
      },
    });

    return response.data;
  } catch (error) {
    console.error(
      "API request failed:",
      {
        url: config.url,
        method: config.method,
        status:
          error?.response?.status,
        data:
          error?.response?.data,
      }
    );

    throw error;
  }
};

// ============================================================
// PROFILE API
// ============================================================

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

// ============================================================
// FOLLOWERS
// ============================================================

const fetchFollowers = (userId) =>
  api({
    url: `/api/users/${userId}/followers`,
    method: "GET",
  });

// ============================================================
// FOLLOWING
// ============================================================

const fetchFollowing = (userId) =>
  api({
    url: `/api/users/${userId}/following`,
    method: "GET",
  });

// ============================================================
// VIDEOS
// ============================================================

const fetchMyVideos = () =>
  api({
    url: "/api/users/my/videos",
    method: "GET",
  });

// ============================================================
// SHORTS
// ============================================================

const fetchMyShorts = () =>
  api({
    url: "/api/users/my/shorts",
    method: "GET",
  });

// ============================================================
// PROFILE PICTURE
// ============================================================

const uploadProfilePicture = (
  file
) => {
  if (!file) {
    throw new Error(
      "No profile picture selected"
    );
  }

  const formData =
    new FormData();

  formData.append(
    "profile_pic",
    file,
    file.name
  );

  return api({
    url: "/api/users/profile/pic",
    method: "POST",
    data: formData,
  });
};

// ============================================================
// COVER PHOTO
// ============================================================

const uploadCoverPicture = (
  file
) => {
  if (!file) {
    throw new Error(
      "No cover photo selected"
    );
  }

  const formData =
    new FormData();

  formData.append(
    "cover_photo",
    file,
    file.name
  );

  return api({
    url: "/api/users/cover",
    method: "POST",
    data: formData,
  });
};

// ============================================================
// LOGOUT
// ============================================================

const logoutUser = async () => {
  try {
    await api({
      url: "/api/auth/logout",
      method: "POST",
    });
  } catch (error) {
    console.warn(
      "Backend logout failed:",
      error
    );
  }

  localStorage.removeItem(
    "mintza_token"
  );
};

// ============================================================
// HELPERS
// ============================================================

const formatNumber = (num) => {
  const n = Number(num) || 0;

  if (n >= 1000000000) {
    return `${(
      n / 1000000000
    )
      .toFixed(1)
      .replace(/\.0$/, "")}B`;
  }

  if (n >= 1000000) {
    return `${(
      n / 1000000
    )
      .toFixed(1)
      .replace(/\.0$/, "")}M`;
  }

  if (n >= 1000) {
    return `${(
      n / 1000
    )
      .toFixed(1)
      .replace(/\.0$/, "")}K`;
  }

  return String(n);
};

const formatDuration = (
  seconds
) => {
  const s = Number(seconds);

  if (
    !Number.isFinite(s) ||
    s <= 0
  ) {
    return "0:00";
  }

  const hours = Math.floor(
    s / 3600
  );

  const minutes = Math.floor(
    (s % 3600) / 60
  );

  const secs = Math.floor(
    s % 60
  )
    .toString()
    .padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${minutes
      .toString()
      .padStart(2, "0")}:${secs}`;
  }

  return `${minutes}:${secs}`;
};

const getArray = (
  data,
  keys = []
) => {
  if (Array.isArray(data)) {
    return data;
  }

  for (const key of keys) {
    if (
      Array.isArray(data?.[key])
    ) {
      return data[key];
    }
  }

  return [];
};

const getProfileObject = (
  data
) => {
  if (!data) {
    return null;
  }

  if (
    data.user &&
    typeof data.user ===
      "object"
  ) {
    return data.user;
  }

  if (
    data.profile &&
    typeof data.profile ===
      "object"
  ) {
    return data.profile;
  }

  if (
    data.data?.user &&
    typeof data.data.user ===
      "object"
  ) {
    return data.data.user;
  }

  if (
    data.data?.profile &&
    typeof data.data.profile ===
      "object"
  ) {
    return data.data.profile;
  }

  if (
    data.data &&
    typeof data.data ===
      "object" &&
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

const normalizeProfile = (
  raw
) => {
  const d =
    getProfileObject(raw);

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

    email:
      d.email ?? "",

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
            d.followers ??
            0
        ) || 0,

      following:
        Number(
          d.following_count ??
            d.followingCount ??
            d.following ??
            0
        ) || 0,

      totalViews:
        Number(
          d.total_views ??
            d.views_count ??
            d.totalViews ??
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
      d.role ?? "user",
  };
};

const normalizeWebsite = (
  website
) => {
  if (!website) {
    return "";
  }

  const value =
    website.trim();

  if (!value) {
    return "";
  }

  if (
    /^https?:\/\//i.test(
      value
    )
  ) {
    return value;
  }

  return `https://${value}`;
};

const getErrorMessage = (
  error,
  fallback
) => {
  return (
    error?.response?.data
      ?.error ||
    error?.response?.data
      ?.message ||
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
      <div className="w-12 h-12 border-2 border-gray-700 border-t-blue-500 rounded-full animate-spin mb-4" />

      <p className="text-gray-400 animate-pulse">
        Loading your profile...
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
    <div className="w-full text-center py-20 px-6 text-gray-500 border border-dashed border-gray-800 rounded-2xl flex flex-col items-center justify-center gap-4">
      {icon}

      <p className="text-sm">
        {message}
      </p>
    </div>
  );
}

// ============================================================
// FOLLOWERS / FOLLOWING MODAL
// ============================================================

function FollowListModal({
  isOpen,
  onClose,
  profile,
  type,
  onNavigate,
}) {
  const [users, setUsers] =
    useState([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (
      !isOpen ||
      !profile?.id ||
      !type
    ) {
      return;
    }

    let cancelled = false;

    const loadUsers =
      async () => {
        setLoading(true);
        setError("");

        try {
          const response =
            type ===
            "followers"
              ? await fetchFollowers(
                  profile.id
                )
              : await fetchFollowing(
                  profile.id
                );

          if (cancelled) {
            return;
          }

          const list =
            response?.users ||
            response?.data ||
            response?.followers ||
            response?.following ||
            [];

          setUsers(
            Array.isArray(list)
              ? list
              : []
          );
        } catch (err) {
          if (cancelled) {
            return;
          }

          console.error(
            `Failed to load ${type}:`,
            err
          );

          setError(
            getErrorMessage(
              err,
              `Failed to load ${type}.`
            )
          );
        } finally {
          if (!cancelled) {
            setLoading(false);
          }
        }
      };

    loadUsers();

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    profile?.id,
    type,
  ]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleEscape = (
      event
    ) => {
      if (
        event.key === "Escape"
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
  }, [isOpen, onClose]);

  if (
    !isOpen ||
    !profile
  ) {
    return null;
  }

  const title =
    type === "followers"
      ? "Followers"
      : "Following";

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(
        event
      ) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md bg-[#111113] border border-white/10 rounded-2xl overflow-hidden shadow-2xl max-h-[80vh] flex flex-col">
        {/* HEADER */}

        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="text-lg font-bold text-white">
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-full transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* CONTENT */}

        <div className="overflow-y-auto">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-8 h-8 border-2 border-gray-700 border-t-blue-500 rounded-full animate-spin mb-4" />

              <p className="text-sm text-gray-500">
                Loading{" "}
                {title.toLowerCase()}
                ...
              </p>
            </div>
          )}

          {!loading &&
            error && (
              <div className="px-5 py-12 text-center">
                <p className="text-red-400 text-sm">
                  {error}
                </p>
              </div>
            )}

          {!loading &&
            !error &&
            users.length ===
              0 && (
              <div className="px-5 py-16 text-center">
                <Users
                  size={40}
                  className="mx-auto text-gray-700 mb-4"
                />

                <p className="text-gray-400 text-sm">
                  {type ===
                  "followers"
                    ? "No followers yet"
                    : "Not following anyone yet"}
                </p>
              </div>
            )}

          {!loading &&
            !error &&
            users.length >
              0 && (
              <div className="py-2">
                {users.map(
                  (user) => {
                    const displayName =
                      user.display_name ||
                      user.displayName ||
                      user.name ||
                      user.username ||
                      "User";

                    const username =
                      user.username ||
                      user.user_name ||
                      "";

                    const avatar =
                      user.profile_url ||
                      user.profile_pic ||
                      user.profile_picture ||
                      user.avatar_url ||
                      user.avatar ||
                      null;

                    const verified =
                      user.is_verified ===
                        true ||
                      user.is_verified ===
                        1 ||
                      user.is_verified ===
                        "1" ||
                      user.verified ===
                        true;

                    return (
                      <button
                        type="button"
                        key={
                          user.id
                        }
                        onClick={() => {
                          onClose();

                          onNavigate(
                            username,
                            user.id
                          );
                        }}
                        className="w-full flex items-center gap-3 px-5 py-3 hover:bg-white/5 transition text-left"
                      >
                        {/* AVATAR */}

                        <div className="w-11 h-11 rounded-full overflow-hidden bg-gradient-to-br from-blue-600 to-purple-600 flex-shrink-0">
                          {avatar ? (
                            <img
                              src={
                                avatar
                              }
                              alt={
                                displayName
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
                            <div className="w-full h-full flex items-center justify-center text-white font-bold">
                              {displayName
                                .charAt(
                                  0
                                )
                                .toUpperCase()}
                            </div>
                          )}
                        </div>

                        {/* USER INFO */}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-white font-semibold text-sm truncate">
                              {
                                displayName
                              }
                            </p>

                            {verified && (
                              <Verified
                                size={
                                  14
                                }
                                className="text-blue-400 flex-shrink-0"
                                fill="currentColor"
                              />
                            )}
                          </div>

                          <p className="text-gray-500 text-xs truncate">
                            @
                            {
                              username
                            }
                          </p>
                        </div>

                        <ExternalLink
                          size={
                            16
                          }
                          className="text-gray-600 flex-shrink-0"
                        />
                      </button>
                    );
                  }
                )}
              </div>
            )}
        </div>
      </div>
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
      touchStartY -
      touchEndY;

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
    } else if (
      repeat === "all"
    ) {
      setRepeat("one");
    } else {
      setRepeat("none");
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black flex flex-col items-center justify-between text-white z-[100]"
      onTouchStart={
        handleTouchStart
      }
      onTouchMove={
        handleTouchMove
      }
      onTouchEnd={
        handleTouchEnd
      }
    >
      <div
        className="absolute inset-0 bg-cover bg-center blur-3xl opacity-30 scale-110"
        style={{
          backgroundImage: `url(${cover})`,
        }}
      />

      <div className="absolute inset-0 bg-black/50" />

      <button
        type="button"
        onClick={() =>
          setShowFull(false)
        }
        className="absolute top-5 left-5 z-20 p-2.5 bg-gray-800/80 backdrop-blur rounded-full hover:bg-gray-700 transition"
      >
        <Minimize size={22} />
      </button>

      <div className="relative z-10 w-full h-full flex flex-col p-5 sm:p-6 max-w-xl mx-auto">
        <div className="h-10 shrink-0" />

        <div className="flex-1 flex items-center justify-center w-full px-2 sm:px-4 min-h-0">
          <img
            src={cover}
            alt={
              currentTrack.title ||
              "Now playing"
            }
            className="w-full max-w-[520px] aspect-square object-cover rounded-2xl shadow-2xl bg-gray-900"
            onError={(
              event
            ) => {
              event.currentTarget.src =
                "/default-cover.jpg";
            }}
          />
        </div>

        <div className="text-center mt-5 mb-4 px-3">
          <h2 className="text-xl sm:text-2xl font-bold truncate">
            {currentTrack.title ||
              "Unknown track"}
          </h2>

          <p className="text-sm sm:text-lg text-gray-300 truncate mt-1">
            {currentTrack.artist ||
              currentTrack.artist_name ||
              "You"}
          </p>
        </div>

        <div className="w-full mb-5 px-2">
          <input
            type="range"
            min="0"
            max={duration || 100}
            value={Math.min(
              progress || 0,
              duration || 100
            )}
            onChange={(
              event
            ) =>
              seek(
                Number(
                  event.target.value
                )
              )
            }
            className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-white"
          />

          <div className="flex justify-between text-xs text-gray-400 mt-2 font-mono">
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

        <div className="w-full flex items-center justify-between px-2 sm:px-4 mb-6">
          <button
            type="button"
            onClick={() =>
              setShuffle(
                !shuffle
              )
            }
            className={`p-3 rounded-full transition ${
              shuffle
                ? "text-blue-500"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Shuffle
              size={22}
              fill={
                shuffle
                  ? "currentColor"
                  : "none"
              }
            />
          </button>

          <button
            type="button"
            onClick={prevTrack}
            className="p-3 text-gray-300 hover:text-white"
          >
            <SkipBack
              size={26}
              fill="currentColor"
            />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            className="w-16 h-16 rounded-full bg-white text-black hover:scale-105 transition shadow-lg flex items-center justify-center"
          >
            {playing ? (
              <Pause
                size={30}
                fill="currentColor"
              />
            ) : (
              <Play
                size={30}
                className="ml-1"
                fill="currentColor"
              />
            )}
          </button>

          <button
            type="button"
            onClick={nextTrack}
            className="p-3 text-gray-300 hover:text-white"
          >
            <SkipForward
              size={26}
              fill="currentColor"
            />
          </button>

          <button
            type="button"
            onClick={
              cycleRepeat
            }
            className={`p-3 rounded-full transition ${
              repeat !== "none"
                ? "text-blue-500"
                : "text-gray-400 hover:text-white"
            }`}
          >
            {repeat ===
            "one" ? (
              <Repeat1 size={22} />
            ) : (
              <Repeat
                size={22}
                fill={
                  repeat ===
                  "all"
                    ? "currentColor"
                    : "none"
                }
              />
            )}
          </button>
        </div>

        <div className="w-full flex items-center justify-between px-3 pb-3">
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
            className={`transition ${
              isFav
                ? "text-red-500"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Heart
              size={23}
              fill={
                isFav
                  ? "currentColor"
                  : "none"
              }
            />
          </button>

          <div className="flex items-center gap-2 w-1/2 sm:w-1/3">
            <button
              type="button"
              onClick={() =>
                changeVolume(
                  volume === 0
                    ? 0.8
                    : 0
                )
              }
              className="text-gray-400 hover:text-white"
            >
              {volume === 0 ? (
                <VolumeX size={20} />
              ) : volume <
                0.5 ? (
                <Volume1 size={20} />
              ) : (
                <Volume2 size={20} />
              )}
            </button>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(
                event
              ) =>
                changeVolume(
                  Number(
                    event.target.value
                  )
                )
              }
              className="flex-1 h-1 bg-gray-600 rounded-full appearance-none cursor-pointer"
            />
          </div>

          <button
            type="button"
            className="text-gray-400 hover:text-white"
          >
            <MoreHorizontal
              size={23}
            />
          </button>
        </div>
      </div>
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
    if (
      !isOpen ||
      !profile
    ) {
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

    if (
      profilePicRef.current
    ) {
      profilePicRef.current.value =
        "";
    }

    if (
      coverPhotoRef.current
    ) {
      coverPhotoRef.current.value =
        "";
    }
  }, [
    isOpen,
    profile,
  ]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleEscape = (
      event
    ) => {
      if (
        event.key ===
          "Escape" &&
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

  const handleChange = (
    event
  ) => {
    const {
      name,
      value,
    } = event.target;

    setFormData(
      (previous) => ({
        ...previous,
        [name]: value,
      })
    );
  };

  const handleSave =
    async () => {
      if (saving) {
        return;
      }

      setSaving(true);
      setSaveError("");

      try {
        await onSave(
          formData
        );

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
            "Something went wrong. Please try again."
          )
        );
      } finally {
        setSaving(false);
      }
    };

  if (
    !isOpen ||
    !profile
  ) {
    return null;
  }

  const busy =
    saving ||
    uploadingProfilePic ||
    uploadingCoverPhoto;

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onMouseDown={(
        event
      ) => {
        if (
          event.target ===
            event.currentTarget &&
          !busy
        ) {
          onClose();
        }
      }}
    >
      <div className="bg-[#111113] border border-white/10 rounded-2xl w-full max-w-xl my-4 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="text-lg sm:text-xl font-bold text-white">
            Edit Profile
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-full transition disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {saveError && (
          <div className="mx-5 mt-4 bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl px-4 py-3">
            {saveError}
          </div>
        )}

        <div className="p-5 sm:p-6 space-y-6">
          {/* COVER */}

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Cover photo
            </label>

            <div className="relative w-full h-32 sm:h-44 bg-gray-900 rounded-xl overflow-hidden border border-white/10 group">
              {profile.coverPhoto ? (
                <img
                  src={
                    profile.coverPhoto
                  }
                  alt="Cover"
                  className="w-full h-full object-cover"
                  onError={(
                    event
                  ) => {
                    event.currentTarget.style.display =
                      "none";
                  }}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-blue-900 via-purple-900 to-black" />
              )}

              <label
                htmlFor="cover-upload"
                className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
              >
                <span className="bg-white text-black px-4 py-2 rounded-full flex items-center gap-2 text-sm font-semibold">
                  <Camera size={16} />

                  {uploadingCoverPhoto
                    ? "Uploading..."
                    : "Change cover"}
                </span>
              </label>

              <input
                ref={
                  coverPhotoRef
                }
                id="cover-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                disabled={busy}
              />
            </div>
          </div>

          {/* PROFILE PHOTO */}

          <div className="flex items-center gap-5">
            <div className="relative">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 bg-black border-4 border-[#18181b] shadow-xl overflow-hidden">
                {profile.profilePicture ? (
                  <img
                    src={
                      profile.profilePicture
                    }
                    alt={
                      profile.displayName
                    }
                    className="w-full h-full rounded-full object-cover"
                    onError={(
                      event
                    ) => {
                      event.currentTarget.style.display =
                        "none";
                    }}
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-3xl font-bold">
                    {profile.displayName
                      ?.charAt(
                        0
                      )
                      ?.toUpperCase() ||
                      "U"}
                  </div>
                )}
              </div>

              <label
                htmlFor="profile-upload"
                className="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full cursor-pointer shadow-lg transition"
              >
                <Camera size={16} />
              </label>

              <input
                ref={
                  profilePicRef
                }
                id="profile-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                disabled={busy}
              />
            </div>

            <div>
              <p className="text-white font-semibold">
                Profile picture
              </p>

              <p className="text-gray-500 text-xs mt-1">
                JPG, PNG, WEBP or GIF
              </p>
            </div>
          </div>

          {/* FIELDS */}

          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Name
              </label>

              <input
                type="text"
                name="displayName"
                value={
                  formData.displayName
                }
                onChange={
                  handleChange
                }
                maxLength={80}
                className="w-full bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 transition"
                placeholder="Your name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                Bio
              </label>

              <textarea
                name="bio"
                value={
                  formData.bio
                }
                onChange={
                  handleChange
                }
                rows={4}
                maxLength={500}
                className="w-full bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 transition resize-none"
                placeholder="Tell people about yourself..."
              />

              <p className="text-right text-xs text-gray-600 mt-1">
                {
                  formData.bio
                    .length
                }
                /500
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-400 mb-2">
                  <MapPin
                    size={15}
                  />
                  Location
                </label>

                <input
                  type="text"
                  name="location"
                  value={
                    formData.location
                  }
                  onChange={
                    handleChange
                  }
                  maxLength={100}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 transition"
                  placeholder="London, UK"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-400 mb-2">
                  <ExternalLink
                    size={15}
                  />
                  Website
                </label>

                <input
                  type="text"
                  name="website"
                  value={
                    formData.website
                  }
                  onChange={
                    handleChange
                  }
                  maxLength={200}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 transition"
                  placeholder="https://example.com"
                />
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER */}

        <div className="px-5 py-4 border-t border-white/10 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-5 py-2.5 rounded-xl text-gray-300 hover:text-white hover:bg-white/5 transition disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={
              handleSave
            }
            disabled={busy}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-900 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl flex items-center gap-2 font-semibold transition"
          >
            {busy && (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}

            {busy
              ? "Saving..."
              : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// SHORTS GRID
// ============================================================

function ShortsGrid({
  shorts,
  onPlay,
}) {
  if (!shorts.length) {
    return null;
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
      {shorts.map(
        (item) => (
          <div
            key={item.id}
            className="group cursor-pointer"
            onClick={() =>
              onPlay?.(item.id)
            }
          >
            <div className="relative aspect-[9/16] rounded-xl overflow-hidden bg-gray-900 border border-white/5 group-hover:border-pink-500/50 transition-all">
              {item.thumbnail_url ? (
                <img
                  src={
                    item.thumbnail_url
                  }
                  alt={
                    item.title ||
                    "Short"
                  }
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-purple-900 to-pink-900 flex items-center justify-center">
                  <Play size={32} />
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />

              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20">
                  <Play
                    className="text-white"
                    size={22}
                    fill="currentColor"
                  />
                </div>
              </div>

              <div className="absolute bottom-0 left-0 right-0 p-3">
                <p className="text-white text-xs font-semibold leading-tight line-clamp-2">
                  {item.title ||
                    "Untitled short"}
                </p>

                <div className="flex items-center gap-1 mt-2">
                  <Eye
                    size={11}
                    className="text-white/60"
                  />

                  <span className="text-white/70 text-[10px]">
                    {formatNumber(
                      item.views
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )
      )}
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
  const [
    hoveredId,
    setHoveredId,
  ] = useState(null);

  return (
    <div>
      <div className="grid grid-cols-[35px_minmax(0,1fr)_110px_70px_35px] sm:grid-cols-[40px_minmax(0,1fr)_1fr_100px_50px] items-center gap-3 px-3 sm:px-4 py-3 border-b border-white/10 text-gray-500 text-[10px] sm:text-xs uppercase tracking-wider font-semibold">
        <span className="text-center">
          #
        </span>

        <span>Title</span>

        <span className="hidden sm:block">
          Added
        </span>

        <span className="text-right">
          <Clock
            size={13}
            className="inline"
          />
        </span>

        <span />
      </div>

      <div className="space-y-1 mt-2">
        {tracks.map(
          (
            track,
            index
          ) => {
            const isHovered =
              hoveredId ===
              track.id;

            const isPlaying =
              currentTrackId ===
              track.id;

            const image =
              track.thumbnail_url ||
              track.cover ||
              "/default-cover.jpg";

            return (
              <div
                key={track.id}
                className={`group grid grid-cols-[35px_minmax(0,1fr)_110px_70px_35px] sm:grid-cols-[40px_minmax(0,1fr)_1fr_100px_50px] items-center gap-3 px-3 sm:px-4 py-2.5 rounded-xl cursor-pointer transition ${
                  isPlaying
                    ? "bg-white/10"
                    : "hover:bg-white/5"
                }`}
                onMouseEnter={() =>
                  setHoveredId(
                    track.id
                  )
                }
                onMouseLeave={() =>
                  setHoveredId(
                    null
                  )
                }
                onClick={() =>
                  onPlay(track)
                }
              >
                <div className="flex items-center justify-center">
                  {isPlaying ? (
                    <div className="flex items-end gap-[2px] h-4">
                      <span className="w-[3px] bg-green-500 rounded-full animate-bounce h-3" />
                      <span className="w-[3px] bg-green-500 rounded-full animate-bounce h-4 [animation-delay:150ms]" />
                      <span className="w-[3px] bg-green-500 rounded-full animate-bounce h-2 [animation-delay:300ms]" />
                    </div>
                  ) : isHovered ? (
                    <Play
                      size={15}
                      fill="currentColor"
                    />
                  ) : (
                    <span className="text-gray-500 text-sm">
                      {index +
                        1}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-md flex-shrink-0 overflow-hidden bg-gray-800">
                    <img
                      src={image}
                      alt={
                        track.title ||
                        "Track"
                      }
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        isPlaying
                          ? "text-green-500"
                          : "text-white"
                      }`}
                    >
                      {track.title ||
                        "Untitled track"}
                    </p>

                    <p className="text-xs text-gray-500 truncate">
                      {track.artist ||
                        track.artist_name ||
                        "You"}
                    </p>
                  </div>
                </div>

                <div className="hidden sm:block text-xs text-gray-500 truncate">
                  {track.created_at
                    ? new Date(
                        track.created_at
                      ).toLocaleDateString(
                        undefined,
                        {
                          month:
                            "short",
                          day: "numeric",
                          year: "numeric",
                        }
                      )
                    : ""}
                </div>

                <div className="text-right text-xs text-gray-500 font-mono">
                  {formatDuration(
                    track.duration
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={(
                      event
                    ) =>
                      event.stopPropagation()
                    }
                    className="text-gray-500 hover:text-white p-1"
                  >
                    <MoreHorizontal
                      size={17}
                    />
                  </button>
                </div>
              </div>
            );
          }
        )}
      </div>
    </div>
  );
}

// ============================================================
// MUSIC FEATURED CARD
// ============================================================

function MusicFeaturedCard({
  track,
  onPlay,
  isPlaying,
}) {
  const image =
    track.thumbnail_url ||
    track.cover ||
    "/default-cover.jpg";

  return (
    <div
      className={`group bg-white/5 hover:bg-white/10 rounded-xl p-3 sm:p-4 cursor-pointer transition ${
        isPlaying
          ? "ring-1 ring-green-500"
          : ""
      }`}
      onClick={() =>
        onPlay(track)
      }
    >
      <div className="relative aspect-square rounded-lg overflow-hidden mb-3 shadow-xl bg-gray-900">
        <img
          src={image}
          alt={
            track.title ||
            "Track"
          }
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        <div
          className={`absolute bottom-2 right-2 w-11 h-11 rounded-full bg-green-500 flex items-center justify-center shadow-xl transition ${
            isPlaying
              ? "opacity-100"
              : "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0"
          }`}
        >
          <Play
            className="text-black ml-0.5"
            size={20}
            fill="currentColor"
          />
        </div>
      </div>

      <p className="text-white text-sm font-bold truncate">
        {track.title ||
          "Untitled track"}
      </p>

      <p className="text-gray-400 text-xs mt-1 truncate">
        {track.artist ||
          track.artist_name ||
          "By you"}
      </p>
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
    followList,
    setFollowList,
  ] = useState(null);

  const [isLoading, setIsLoading] =
    useState(true);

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
  // AUTH CHECK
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

  const handleSaveProfile =
    async (data) => {
      try {
        await updateProfile({
          display_name:
            data.displayName.trim(),

          bio:
            data.bio.trim(),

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

          throw err;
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
          data.profileUrl ||
          data.profile_pic ||
          data.profile_picture ||
          data.avatar ||
          data.profilePicture ||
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
          data.coverUrl ||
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
  // PLAY MUSIC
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
  // FOLLOW LIST
  // ==========================================================

  const openFollowers =
    () => {
      setFollowList(
        "followers"
      );
    };

  const openFollowing =
    () => {
      setFollowList(
        "following"
      );
    };

  const handleNavigateUser = (
    username,
    userId
  ) => {
    if (username) {
      navigate(
        `/profile/${encodeURIComponent(
          username
        )}`
      );
      return;
    }

    if (userId) {
      navigate(
        `/profile/${userId}`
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
        <div className="w-full max-w-md text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
            <X
              size={28}
              className="text-red-400"
            />
          </div>

          <h2 className="text-xl font-bold mb-2">
            Could not load
            profile
          </h2>

          <p className="text-gray-400 text-sm mb-6">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              loadProfile()
            }
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 rounded-xl font-semibold transition"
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
  // TABS
  // ==========================================================

  const tabs = [
    {
      key: "videos",
      label: "Videos",
      icon: Grid,
      count: videos.length,
    },
    {
      key: "shorts",
      label: "Shorts",
      icon: Play,
      count: shorts.length,
    },
    {
      key: "music",
      label: "Music",
      icon: Music,
      count: tracks.length,
    },
  ];

  const totalMusicViews =
    tracks.reduce(
      (
        total,
        track
      ) =>
        total +
        (Number(
          track.views
        ) || 0),
      0
    );

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      {/* ======================================================
          HEADER
      ====================================================== */}

      <header className="sticky top-0 z-30 bg-black/90 backdrop-blur-xl border-b border-white/5">
        <div className="container mx-auto max-w-5xl px-4 py-3 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 text-blue-500 font-bold text-xl"
          >
            <span className="text-2xl">
              🟣
            </span>

            <span>
              MintZa
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="relative hidden sm:block">
              <input
                type="text"
                placeholder="Search..."
                className="bg-[#18181b] text-white placeholder-white/40 rounded-full pl-4 pr-10 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-56 md:w-64 border border-white/10"
                onKeyDown={(
                  event
                ) => {
                  if (
                    event.key ===
                      "Enter" &&
                    event.currentTarget.value.trim()
                  ) {
                    navigate(
                      `/search?q=${encodeURIComponent(
                        event.currentTarget.value.trim()
                      )}`
                    );
                  }
                }}
              />

              <Search className="absolute right-3 top-2.5 text-white/40 w-4 h-4" />
            </div>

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
              className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/10 transition"
              title="Refresh profile"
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
                <path d="M20 11a8.1 8.1 0 0 0-15.5-2M4 5v4h4" />
                <path d="M4 13a8.1 8.1 0 0 0 15.5 2M20 19v-4h-4" />
              </svg>
            </button>

            <button
              type="button"
              onClick={
                handleLogout
              }
              disabled={
                loggingOut
              }
              className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/10 transition"
              title="Logout"
            >
              {loggingOut ? (
                <div className="w-5 h-5 border-2 border-gray-400/30 border-t-gray-400 rounded-full animate-spin" />
              ) : (
                <LogOut
                  size={20}
                />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ======================================================
          PROFILE
      ====================================================== */}

      <main className="container mx-auto max-w-5xl px-4">
        <section className="pt-8 sm:pt-10">
          <div className="flex flex-col sm:flex-row gap-6 sm:gap-10 items-center sm:items-start">
            {/* PROFILE PHOTO */}

            <button
              type="button"
              onClick={() =>
                setShowEditProfile(
                  true
                )
              }
              className="relative flex-shrink-0 group"
            >
              <div className="w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 rounded-full p-[3px] bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600">
                <div className="w-full h-full rounded-full bg-black p-[3px]">
                  <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-blue-600 to-purple-600">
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

              <div className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                <Camera
                  size={26}
                />
              </div>
            </button>

            {/* PROFILE DETAILS */}

            <div className="flex-1 min-w-0 w-full">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-2 min-w-0">
                  <h1 className="text-2xl font-semibold truncate">
                    @
                    {
                      profile.username
                    }
                  </h1>

                  {profile.is_verified && (
                    <Verified
                      className="w-5 h-5 text-blue-400 flex-shrink-0"
                      fill="currentColor"
                    />
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setShowEditProfile(
                        true
                      )
                    }
                    className="px-5 py-2 bg-white text-black hover:bg-gray-200 rounded-lg font-semibold text-sm transition"
                  >
                    Edit Profile
                  </button>

                  <Link
                    to="/story/create"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold text-sm transition flex items-center gap-2"
                  >
                    <Plus
                      size={17}
                    />

                    Create Story
                  </Link>
                </div>
              </div>

              <h2 className="text-white font-semibold mt-4">
                {
                  profile.displayName
                }
              </h2>

              {/* ==================================================
                  FOLLOWER / FOLLOWING STATS
                  ================================================== */}

              <div className="flex items-center gap-5 sm:gap-8 mt-4 flex-wrap">
                <div>
                  <span className="font-bold text-white">
                    {
                      videos.length
                    }
                  </span>

                  <span className="text-gray-400 ml-1">
                    posts
                  </span>
                </div>

                <button
                  type="button"
                  onClick={
                    openFollowers
                  }
                  className="text-left group"
                >
                  <span className="font-bold text-white group-hover:text-blue-400 transition">
                    {formatNumber(
                      profile
                        .stats
                        .subscribers
                    )}
                  </span>

                  <span className="text-gray-400 ml-1 group-hover:text-white transition">
                    followers
                  </span>
                </button>

                <button
                  type="button"
                  onClick={
                    openFollowing
                  }
                  className="text-left group"
                >
                  <span className="font-bold text-white group-hover:text-blue-400 transition">
                    {formatNumber(
                      profile
                        .stats
                        .following
                    )}
                  </span>

                  <span className="text-gray-400 ml-1 group-hover:text-white transition">
                    following
                  </span>
                </button>

                <div>
                  <span className="font-bold text-white">
                    {formatNumber(
                      profile
                        .stats
                        .totalViews
                    )}
                  </span>

                  <span className="text-gray-400 ml-1">
                    views
                  </span>
                </div>
              </div>

              {/* BIO */}

              <div className="mt-4 max-w-xl">
                {profile.bio && (
                  <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-line">
                    {
                      profile.bio
                    }
                  </p>
                )}

                {profile.location && (
                  <div className="flex items-center gap-1.5 text-gray-400 text-sm mt-2">
                    <MapPin
                      size={14}
                    />

                    <span>
                      {
                        profile.location
                      }
                    </span>
                  </div>
                )}

                {profile.website && (
                  <a
                    href={normalizeWebsite(
                      profile.website
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 text-sm mt-1"
                  >
                    <ExternalLink
                      size={14}
                    />

                    <span className="truncate">
                      {
                        profile.website
                      }
                    </span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* STORY */}

          <div className="mt-8 flex items-center gap-5 overflow-x-auto pb-3 scrollbar-hide">
            <Link
              to="/story/create"
              className="flex flex-col items-center gap-2 flex-shrink-0 group"
            >
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-2 border-dashed border-gray-600 group-hover:border-blue-500 transition flex items-center justify-center bg-gray-900">
                <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
                  <Plus
                    size={23}
                    className="text-white"
                  />
                </div>
              </div>

              <span className="text-xs text-gray-400 group-hover:text-white">
                Create Story
              </span>
            </Link>
          </div>
        </section>

        {/* ======================================================
            TABS
        ====================================================== */}

        <div className="mt-8 border-t border-white/10">
          <div className="flex items-center justify-center gap-10 sm:gap-16">
            {tabs.map(
              (tab) => {
                const Icon =
                  tab.icon;

                return (
                  <button
                    type="button"
                    key={
                      tab.key
                    }
                    onClick={() =>
                      setActiveTab(
                        tab.key
                      )
                    }
                    className={`relative flex items-center gap-2 py-4 text-xs sm:text-sm uppercase tracking-wide font-semibold transition ${
                      activeTab ===
                      tab.key
                        ? "text-white"
                        : "text-gray-500 hover:text-gray-300"
                    }`}
                  >
                    <Icon
                      size={16}
                    />

                    <span className="hidden sm:inline">
                      {
                        tab.label
                      }
                    </span>

                    {activeTab ===
                      tab.key && (
                      <span className="absolute left-0 right-0 top-0 h-[2px] bg-white" />
                    )}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* ======================================================
            CONTENT
        ====================================================== */}

        <main className="py-6 pb-24">
          {/* VIDEOS */}

          {activeTab ===
            "videos" && (
            <>
              {videos.length >
              0 ? (
                <div className="grid grid-cols-3 gap-1 sm:gap-2 md:gap-3">
                  {videos.map(
                    (
                      item
                    ) => (
                      <div
                        key={
                          item.id
                        }
                        className="group cursor-pointer"
                        onClick={() =>
                          navigate(
                            `/watch/${item.id}`
                          )
                        }
                      >
                        <div className="relative aspect-square bg-gray-900 overflow-hidden">
                          {item.thumbnail_url ? (
                            <img
                              src={
                                item.thumbnail_url
                              }
                              alt={
                                item.title ||
                                "Video"
                              }
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-950 flex items-center justify-center">
                              <Play
                                size={
                                  32
                                }
                                className="text-gray-600"
                              />
                            </div>
                          )}

                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                            <div className="flex items-center gap-5 text-white font-bold">
                              <span className="flex items-center gap-1.5">
                                <Heart
                                  size={
                                    20
                                  }
                                  fill="white"
                                />

                                {formatNumber(
                                  item.likes ||
                                    0
                                )}
                              </span>

                              <span className="flex items-center gap-1.5">
                                <Eye
                                  size={
                                    20
                                  }
                                />

                                {formatNumber(
                                  item.views ||
                                    0
                                )}
                              </span>
                            </div>
                          </div>

                          {Number(
                            item.duration
                          ) >
                            0 && (
                            <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs font-medium px-1.5 py-0.5 rounded">
                              {formatDuration(
                                item.duration
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <EmptyState
                  message="No videos uploaded yet"
                  icon={
                    <Grid
                      size={
                        48
                      }
                      className="text-gray-700"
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
                <ShortsGrid
                  shorts={shorts}
                  onPlay={(id) =>
                    navigate(
                      `/shorts/${id}`
                    )
                  }
                />
              ) : (
                <EmptyState
                  message="No shorts uploaded yet"
                  icon={
                    <Play
                      size={
                        48
                      }
                      className="text-gray-700"
                    />
                  }
                />
              )}
            </>
          )}

          {/* MUSIC */}

          {activeTab ===
            "music" && (
            <>
              <div className="flex flex-col md:flex-row items-center md:items-end gap-6 mb-10">
                <div className="w-44 h-44 sm:w-48 sm:h-48 md:w-52 md:h-52 rounded-xl overflow-hidden bg-gray-900 shadow-2xl flex-shrink-0">
                  {tracks.length >
                  0 ? (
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
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Music
                        size={
                          50
                        }
                        className="text-gray-700"
                      />
                    </div>
                  )}
                </div>

                <div className="text-center md:text-left">
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-500">
                    Music
                  </p>

                  <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white mt-2">
                    My Music
                  </h2>

                  <p className="text-gray-400 text-sm mt-3">
                    {
                      tracks.length
                    }{" "}
                    {tracks.length ===
                    1
                      ? "track"
                      : "tracks"}{" "}
                    ·{" "}
                    {formatNumber(
                      totalMusicViews
                    )}{" "}
                    total plays
                  </p>
                </div>
              </div>

              {tracks.length >
              0 ? (
                <>
                  <div className="flex items-center gap-4 mb-7">
                    <button
                      type="button"
                      onClick={() =>
                        handlePlayMusic(
                          tracks[0]
                        )
                      }
                      className="w-14 h-14 rounded-full bg-green-500 hover:bg-green-400 text-black flex items-center justify-center shadow-lg shadow-green-500/20 hover:scale-105 transition"
                    >
                      <Play
                        className="ml-1"
                        size={
                          24
                        }
                        fill="currentColor"
                      />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-8">
                    {tracks
                      .slice(
                        0,
                        5
                      )
                      .map(
                        (
                          track
                        ) => (
                          <MusicFeaturedCard
                            key={
                              track.id
                            }
                            track={
                              track
                            }
                            onPlay={
                              handlePlayMusic
                            }
                            isPlaying={
                              currentTrack?.id ===
                              track.id
                            }
                          />
                        )
                      )}
                  </div>

                  <div className="border-t border-white/10 my-7" />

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
                      size={
                        48
                      }
                      className="text-gray-700"
                    />
                  }
                />
              )}
            </>
          )}
        </main>
      </main>

      {/* ======================================================
          FOLLOWERS / FOLLOWING MODAL
      ====================================================== */}

      <FollowListModal
        isOpen={Boolean(
          followList
        )}
        onClose={() =>
          setFollowList(null)
        }
        profile={profile}
        type={followList}
        onNavigate={
          handleNavigateUser
        }
      />

      {/* ======================================================
          EDIT PROFILE MODAL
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
          FULL MUSIC PLAYER
      ====================================================== */}

      {showFull &&
        currentTrack && (
          <NowPlaying />
        )}
    </div>
  );
}
