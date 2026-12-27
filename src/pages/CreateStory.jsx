import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  Type,
  X,
  RotateCcw,
  Sparkles,
  Smile,
  Check,
  Upload,
  Users,
  Globe,
  Lock,
  AlertCircle,
} from "lucide-react";
import { BACKEND } from "../utils/api";

const STORY_BACKGROUNDS = [
  "linear-gradient(135deg, #0f172a, #06b6d4)",
  "linear-gradient(135deg, #312e81, #7c3aed)",
  "linear-gradient(135deg, #be123c, #f97316)",
  "linear-gradient(135deg, #065f46, #14b8a6)",
  "linear-gradient(135deg, #1e293b, #475569)",
  "linear-gradient(135deg, #111827, #ec4899)",
  "linear-gradient(135deg, #172554, #2563eb)",
  "linear-gradient(135deg, #422006, #eab308)",
];

const EMOJIS = [
  "❤️",
  "😂",
  "🔥",
  "✨",
  "😍",
  "😭",
  "🥹",
  "😎",
  "🎵",
  "🎮",
  "💙",
  "🌟",
];

export default function CreateStory() {
  const navigate = useNavigate();

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [mode, setMode] = useState("media");

  const [media, setMedia] = useState(null);
  const [mediaType, setMediaType] = useState(null);

  const [text, setText] = useState("");
  const [caption, setCaption] = useState("");

  const [background, setBackground] = useState(
    STORY_BACKGROUNDS[0]
  );

  const [showEmojiPicker, setShowEmojiPicker] =
    useState(false);

  const [selectedEmoji, setSelectedEmoji] =
    useState("");

  const [showCreateCollection, setShowCreateCollection] = useState(false);
const [newCollectionName, setNewCollectionName] = useState("");
const [newCollectionVisibility, setNewCollectionVisibility] = useState("public");
const [creatingCollection, setCreatingCollection] = useState(false);

  const [cameraOpen, setCameraOpen] =
    useState(false);

  const [cameraError, setCameraError] =
    useState("");

  const [isPublishing, setIsPublishing] =
    useState(false);

  const [publishError, setPublishError] =
    useState("");

  const [publishMessage, setPublishMessage] =
    useState("");

  // ============================================================
  // STORY COLLECTIONS
  // ============================================================

  const [storyCollections, setStoryCollections] =
    useState([]);

  const [selectedCollections, setSelectedCollections] =
    useState([]);

  const [loadingCollections, setLoadingCollections] =
    useState(true);

  const [collectionsError, setCollectionsError] =
    useState("");

  // ============================================================
  // CLEAN CAMERA + MEDIA URL
  // ============================================================

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current
          .getTracks()
          .forEach((track) => track.stop());
      }

      if (media?.url) {
        URL.revokeObjectURL(media.url);
      }
    };
  }, [media?.url]);

  // ============================================================
  // LOAD STORY COLLECTIONS
  // ============================================================

  useEffect(() => {
    loadStoryCollections();
  }, []);

  const loadStoryCollections = async () => {
    setLoadingCollections(true);
    setCollectionsError("");

    try {
      const token = localStorage.getItem("mintza_token");

const response = await fetch(
  `${BACKEND.replace(/\/$/, "")}/api/story-collections`,
  {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
    },
  }
);

      const createStoryCollection = async () => {
  if (!newCollectionName.trim()) return;

  setCreatingCollection(true);
  setCollectionsError("");

  try {
    const token = localStorage.getItem("mintza_token");

    const response = await fetch(
      `${BACKEND.replace(/\/$/, "")}/api/story-collections`,
      {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: newCollectionName.trim(),
          visibility: newCollectionVisibility,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data?.error || "Could not create collection.");
    }

    const collection = data.collection;

    setStoryCollections((current) => [
      collection,
      ...current,
    ]);

    setSelectedCollections((current) => [
      ...current,
      collection.id,
    ]);

    setNewCollectionName("");
    setShowCreateCollection(false);
  } catch (error) {
    setCollectionsError(error.message);
  } finally {
    setCreatingCollection(false);
  }
};

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
            "Failed to load your Stories."
        );
      }

      const collections =
        Array.isArray(data)
          ? data
          : Array.isArray(data.collections)
          ? data.collections
          : [];

      setStoryCollections(collections);

      // --------------------------------------------------------
      // DEFAULT SELECTION
      //
      // If there is a public collection, select it.
      // Otherwise select the first available collection.
      // --------------------------------------------------------

      if (collections.length > 0) {
        const publicCollection =
          collections.find(
            (collection) =>
              collection.visibility === "public"
          );

        if (publicCollection) {
          setSelectedCollections([
            publicCollection.id,
          ]);
        } else {
          setSelectedCollections([
            collections[0].id,
          ]);
        }
      }
    } catch (error) {
      console.error(
        "[CreateStory] Failed to load collections:",
        error
      );

      setCollectionsError(
        error.message ||
          "Failed to load your Stories."
      );
    } finally {
      setLoadingCollections(false);
    }
  };

  // ============================================================
  // COLLECTION SELECTION
  // ============================================================

  const toggleCollection = (collectionId) => {
    setSelectedCollections((current) => {
      if (current.includes(collectionId)) {
        return current.filter(
          (id) => id !== collectionId
        );
      }

      return [
        ...current,
        collectionId,
      ];
    });
  };

  // ============================================================
  // FILE HANDLING
  // ============================================================

  const handleFile = (file) => {
    if (!file) return;

    const isVideo =
      file.type.startsWith("video/");

    const isImage =
      file.type.startsWith("image/");

    if (!isVideo && !isImage) {
      setPublishError(
        "Please choose an image or video."
      );
      return;
    }

    // Revoke previous preview URL
    if (media?.url) {
      URL.revokeObjectURL(media.url);
    }

    const url =
      URL.createObjectURL(file);

    setMedia({
      file,
      url,
    });

    setMediaType(
      isVideo ? "video" : "image"
    );

    setMode("media");
    setPublishError("");
    setPublishMessage("");
  };

  const handleGallery = () => {
    fileInputRef.current?.click();
  };

  const handleCameraInput = () => {
    cameraInputRef.current?.click();
  };

  // ============================================================
  // CAMERA
  // ============================================================

  const openCamera = async () => {
    setCameraError("");

    try {
      if (
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        throw new Error(
          "Camera is not supported."
        );
      }

      const stream =
        await navigator.mediaDevices.getUserMedia(
          {
            video: {
              facingMode: "user",
            },
            audio: true,
          }
        );

      streamRef.current = stream;

      setCameraOpen(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject =
            stream;
        }
      }, 50);
    } catch (error) {
      console.error(error);

      setCameraError(
        "Camera access wasn't available. You can still choose something from your gallery."
      );
    }
  };

  const closeCamera = () => {
    if (streamRef.current) {
      streamRef.current
        .getTracks()
        .forEach((track) => track.stop());

      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraOpen(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current;

    if (!video) return;

    const canvas =
      document.createElement("canvas");

    canvas.width =
      video.videoWidth || 1080;

    canvas.height =
      video.videoHeight || 1920;

    const ctx =
      canvas.getContext("2d");

    if (!ctx) return;

    ctx.drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    canvas.toBlob(
      (blob) => {
        if (!blob) return;

        const file = new File(
          [blob],
          `mintza-story-${Date.now()}.jpg`,
          {
            type: "image/jpeg",
          }
        );

        handleFile(file);
        closeCamera();
      },
      "image/jpeg",
      0.92
    );
  };

  // ============================================================
  // TEXT STORY
  // ============================================================

  const createTextStory = () => {
    if (media?.url) {
      URL.revokeObjectURL(media.url);
    }

    setMode("text");
    setMedia(null);
    setMediaType(null);
    setPublishError("");
    setPublishMessage("");
  };

  // ============================================================
  // RESET
  // ============================================================

  const resetStory = () => {
    if (media?.url) {
      URL.revokeObjectURL(media.url);
    }

    setMedia(null);
    setMediaType(null);
    setText("");
    setCaption("");
    setSelectedEmoji("");
    setMode("media");

    setPublishError("");
    setPublishMessage("");
  };

  // ============================================================
  // PUBLISH STORY
  // ============================================================

  const publishStory = async () => {
    setPublishError("");
    setPublishMessage("");

    if (!media && !text.trim()) {
      setPublishError(
        "Add a photo, video, or text before sharing."
      );
      return;
    }

    if (
      !loadingCollections &&
      selectedCollections.length === 0
    ) {
      setPublishError(
        "Choose at least one Story to share to."
      );
      return;
    }

    setIsPublishing(true);

    try {
      const formData =
        new FormData();

      // --------------------------------------------------------
      // MEDIA
      // --------------------------------------------------------

      if (media?.file) {
        formData.append(
          "media",
          media.file
        );
      }

      // --------------------------------------------------------
      // TEXT / CAPTION
      // --------------------------------------------------------

      formData.append(
        "text",
        text.trim()
      );

      formData.append(
        "caption",
        caption.trim()
      );

      formData.append(
        "background",
        background
      );

      formData.append(
        "mediaType",
        mediaType || "text"
      );

      // --------------------------------------------------------
      // EMOJI
      // --------------------------------------------------------

      formData.append(
        "emoji",
        selectedEmoji
      );

      // --------------------------------------------------------
      // STORY COLLECTIONS
      //
      // Backend receives:
      //
      // collectionIds = [1, 2, 5]
      //
      // One Story media item can therefore belong to
      // multiple named Stories.
      // --------------------------------------------------------

      formData.append(
        "collectionIds",
        JSON.stringify(
          selectedCollections
        )
      );

      // --------------------------------------------------------
      // DURATION
      // --------------------------------------------------------

      formData.append(
        "duration",
        "15"
      );

      // --------------------------------------------------------
      // REQUEST
      // --------------------------------------------------------

      const response = await fetch(
        "/api/stories",
        {
          method: "POST",
          credentials: "include",
          body: formData,
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
            "Failed to publish Story."
        );
      }

      // ========================================================
      // MODERATION RESPONSE
      // ========================================================

      const moderationStatus =
        data?.story?.moderation_status ||
        data?.moderation_status;

      if (
        moderationStatus ===
          "review" ||
        moderationStatus ===
          "pending"
      ) {
        setPublishMessage(
          "Your Story was uploaded and is awaiting moderation."
        );

        setTimeout(() => {
          navigate("/stories");
        }, 1200);

        return;
      }

      if (
        moderationStatus ===
        "rejected"
      ) {
        setPublishError(
          data?.message ||
            "Your Story could not be published because it violates our content rules."
        );

        return;
      }

      // ========================================================
      // SUCCESS
      // ========================================================

      setPublishMessage(
        data?.message ||
          "Your Story was shared."
      );

      setTimeout(() => {
        navigate("/stories");
      }, 500);
    } catch (error) {
      console.error(
        "[CreateStory] Publish error:",
        error
      );

      setPublishError(
        error.message ||
          "Something went wrong while publishing your Story."
      );
    } finally {
      setIsPublishing(false);
    }
  };

  // ============================================================
  // CAMERA VIEW
  // ============================================================

  if (cameraOpen) {
    return (
      <div className="fixed inset-0 z-[99999] bg-black flex flex-col">
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-5">
          <button
            type="button"
            onClick={closeCamera}
            className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center"
          >
            <X size={22} />
          </button>

          <div className="px-4 py-2 rounded-full bg-black/40 backdrop-blur-md text-white text-sm font-medium">
            Create Story
          </div>

          <button
            type="button"
            className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-md text-white flex items-center justify-center"
            onClick={() => {
              closeCamera();
              setTimeout(
                openCamera,
                100
              );
            }}
          >
            <RotateCcw size={20} />
          </button>
        </div>

        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />

        <div className="absolute bottom-10 left-0 right-0 flex justify-center">
          <button
            type="button"
            onClick={capturePhoto}
            className="w-20 h-20 rounded-full border-[6px] border-white bg-white/20 backdrop-blur-sm shadow-2xl active:scale-90 transition-transform"
            aria-label="Take photo"
          >
            <span className="block w-full h-full rounded-full bg-white" />
          </button>
        </div>
      </div>
    );
  }

  // ============================================================
  // MAIN
  // ============================================================

  return (
    <div className="min-h-screen bg-[#08090d] text-white">
      {/* ======================================================
          HEADER
      ====================================================== */}

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#08090d]/85 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition"
          >
            <ArrowLeft size={20} />
          </button>

          <div className="text-center">
            <h1 className="font-bold">
              Create Story
            </h1>

            <p className="text-[11px] text-white/40">
              Share something with your friends
            </p>
          </div>

          <button
            type="button"
            onClick={publishStory}
            disabled={
  isPublishing ||
  (!media && !text.trim()) ||
  (!loadingCollections &&
    storyCollections.length > 0 &&
    selectedCollections.length === 0)
}
            className="px-4 py-2 rounded-full bg-white text-black text-sm font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 transition"
          >
            {isPublishing
              ? "Posting..."
              : "Share"}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {/* ====================================================
            CREATE OPTIONS
        ==================================================== */}

        <div className="grid grid-cols-3 gap-3 mb-6">
          <CreateOption
            icon={Camera}
            title="Camera"
            subtitle="Take a photo"
            onClick={openCamera}
          />

          <CreateOption
            icon={ImageIcon}
            title="Gallery"
            subtitle="Choose media"
            onClick={handleGallery}
          />

          <CreateOption
            icon={Type}
            title="Text"
            subtitle="Write a story"
            onClick={createTextStory}
          />
        </div>

        {/* ====================================================
            ERRORS
        ==================================================== */}

        {cameraError && (
          <div className="mb-5 rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200">
            {cameraError}
          </div>
        )}

        {publishError && (
          <div className="mb-5 rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-3 flex gap-3 text-sm text-red-200">
            <AlertCircle
              size={18}
              className="shrink-0 mt-0.5"
            />

            <span>
              {publishError}
            </span>
          </div>
        )}

        {publishMessage && (
          <div className="mb-5 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 flex gap-3 text-sm text-emerald-200">
            <Check
              size={18}
              className="shrink-0 mt-0.5"
            />

            <span>
              {publishMessage}
            </span>
          </div>
        )}

        {/* ====================================================
            HIDDEN INPUTS
        ==================================================== */}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          hidden
          onChange={(event) =>
            handleFile(
              event.target.files?.[0]
            )
          }
        />

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="user"
          hidden
          onChange={(event) =>
            handleFile(
              event.target.files?.[0]
            )
          }
        />

        {/* ====================================================
            CREATOR
        ==================================================== */}

        <div className="grid lg:grid-cols-[1fr_340px] gap-6">
          {/* ==================================================
              PREVIEW
          ================================================== */}

          <section>
            <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-3 sm:p-5">
              <div
                className="relative mx-auto overflow-hidden rounded-[24px] bg-black"
                style={{
                  width: "min(100%, 430px)",
                  aspectRatio: "9 / 16",
                }}
              >
                {/* MEDIA */}

                {media &&
                  mediaType ===
                    "image" && (
                    <img
                      src={media.url}
                      alt="Story preview"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}

                {media &&
                  mediaType ===
                    "video" && (
                    <video
                      src={media.url}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}

                {/* TEXT STORY */}

                {!media && (
                  <div
                    className="absolute inset-0 flex items-center justify-center p-8 transition-all duration-500"
                    style={{
                      background,
                    }}
                  >
                    <textarea
                      value={text}
                      onChange={(event) =>
                        setText(
                          event.target.value
                        )
                      }
                      placeholder="Say something..."
                      maxLength={180}
                      className="w-full bg-transparent border-none outline-none resize-none text-center text-3xl sm:text-4xl font-bold placeholder:text-white/40"
                      rows={5}
                    />
                  </div>
                )}

                {/* EMOJI */}

                {selectedEmoji && (
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-7xl animate-bounce">
                    {selectedEmoji}
                  </div>
                )}

                {/* TOP OVERLAY */}

                <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/60 to-transparent">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                      <Sparkles size={17} />
                    </div>

                    <div>
                      <p className="text-sm font-semibold">
                        Your Story
                      </p>

                      <p className="text-[10px] text-white/60">
                        Visible for 24 hours
                      </p>
                    </div>
                  </div>
                </div>

                {/* CAPTION */}

                {caption && (
                  <div className="absolute bottom-5 left-4 right-4">
                    <div className="rounded-2xl bg-black/45 backdrop-blur-md px-4 py-3 text-sm">
                      {caption}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ==================================================
              CONTROLS
          ================================================== */}

          <aside className="space-y-4">
            {/* ==================================================
                SHARE TO
            ================================================== */}

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-semibold">
                    Share to
                  </h2>

                  <p className="text-xs text-white/40 mt-1">
                    Choose one or more Stories
                  </p>
                </div>

                <Users
                  size={18}
                  className="text-white/50"
                />
              </div>

              {loadingCollections ? (
                <div className="rounded-2xl bg-white/5 px-4 py-4 text-sm text-white/40">
                  Loading your Stories...
                </div>
              ) : collectionsError ? (
                <div className="rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-4">
                  <p className="text-sm text-red-200">
                    {collectionsError}
                  </p>

                  <button
                    type="button"
                    onClick={
                      loadStoryCollections
                    }
                    className="mt-3 text-xs font-semibold text-white underline"
                  >
                    Try again
                  </button>
                </div>
              {storyCollections.length === 0 ? (
  <div className="rounded-2xl bg-white/5 px-4 py-4">
    <p className="text-sm text-white/60">
      You don't have any Stories yet.
    </p>

    <p className="text-xs text-white/30 mt-1">
      Create your first Story collection below.
    </p>

    <button
      type="button"
      onClick={() => setShowCreateCollection(true)}
      className="mt-4 w-full rounded-xl bg-white py-3 text-sm font-bold text-black hover:bg-cyan-100 transition"
    >
      + Create Collection
    </button>
  </div>
) : (
                <div className="space-y-2">
                  {storyCollections.map(
                    (collection) => {
                      const selected =
                        selectedCollections.includes(
                          collection.id
                        );

                      const isPublic =
                        collection.visibility ===
                        "public";

                      return (
                        <button
                          key={
                            collection.id
                          }
                          type="button"
                          onClick={() =>
                            toggleCollection(
                              collection.id
                            )
                          }
                          className={`w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                            selected
                              ? "border-white/30 bg-white/10"
                              : "border-white/10 bg-white/[0.02] hover:bg-white/[0.06]"
                          }`}
                        >
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                              selected
                                ? "bg-white text-black"
                                : "bg-white/5 text-white/60"
                            }`}
                          >
                            {isPublic ? (
                              <Globe
                                size={18}
                              />
                            ) : (
                              <Lock
                                size={18}
                              />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-sm truncate">
                              {
                                collection.name
                              }
                            </p>

                            <p className="text-xs text-white/35">
                              {isPublic
                                ? "Public"
                                : "Private"}
                            </p>
                          </div>

                          <div
                            className={`w-6 h-6 rounded-full border flex items-center justify-center ${
                              selected
                                ? "border-white bg-white text-black"
                                : "border-white/20"
                            }`}
                          >
                            {selected && (
                              <Check
                                size={14}
                              />
                            )}
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              )}

              {selectedCollections.length >
                0 && (
                <p className="text-[11px] text-white/30 mt-3">
                  Shared to{" "}
                  {
                    selectedCollections.length
                  }{" "}
                  {selectedCollections.length ===
                  1
                    ? "Story"
                    : "Stories"}
                </p>
              )}
            </div>

            {/* ==================================================
                CAPTION
            ================================================== */}

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center gap-2 mb-3">
                <Type size={18} />

                <h2 className="font-semibold">
                  Caption
                </h2>
              </div>

              <textarea
                value={caption}
                onChange={(event) =>
                  setCaption(
                    event.target.value
                  )
                }
                placeholder="Add a caption..."
                maxLength={180}
                rows={3}
                className="w-full resize-none rounded-2xl bg-white/5 border border-white/10 p-3 text-sm outline-none focus:border-white/30 transition"
              />

              <p className="text-right text-[11px] text-white/30 mt-2">
                {caption.length}/180
              </p>
            </div>

            {/* ==================================================
                BACKGROUNDS
            ================================================== */}

            {!media && (
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold">
                    Background
                  </h2>

                  <Sparkles
                    size={17}
                    className="text-white/50"
                  />
                </div>

                <div className="grid grid-cols-4 gap-3">
                  {STORY_BACKGROUNDS.map(
                    (item, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() =>
                          setBackground(
                            item
                          )
                        }
                        className={`aspect-square rounded-xl transition-transform hover:scale-105 ${
                          background ===
                          item
                            ? "ring-2 ring-white ring-offset-2 ring-offset-[#08090d]"
                            : ""
                        }`}
                        style={{
                          background: item,
                        }}
                        aria-label={`Background ${
                          index + 1
                        }`}
                      />
                    )
                  )}
                </div>
              </div>
            )}

            {/* ==================================================
                EMOJI
            ================================================== */}

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <button
                type="button"
                onClick={() =>
                  setShowEmojiPicker(
                    (value) => !value
                  )
                }
                className="w-full flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                    <Smile size={19} />
                  </div>

                  <div className="text-left">
                    <p className="font-semibold text-sm">
                      Add reaction
                    </p>

                    <p className="text-xs text-white/40">
                      Add some personality
                    </p>
                  </div>
                </div>

                <span className="text-white/30">
                  +
                </span>
              </button>

              {showEmojiPicker && (
                <div className="grid grid-cols-6 gap-2 mt-4 pt-4 border-t border-white/10">
                  {EMOJIS.map(
                    (emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          setSelectedEmoji(
                            emoji
                          );

                          setShowEmojiPicker(
                            false
                          );
                        }}
                        className="text-2xl p-2 rounded-xl hover:bg-white/10 transition hover:scale-110"
                      >
                        {emoji}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>

            {/* ==================================================
                RESET
            ================================================== */}

            <button
              type="button"
              onClick={resetStory}
              className="w-full py-3 rounded-2xl border border-white/10 text-white/50 hover:text-white hover:bg-white/5 transition text-sm"
            >
              Start over
            </button>

            {/* ==================================================
                INFO
            ================================================== */}

            <div className="rounded-2xl bg-cyan-400/5 border border-cyan-400/10 p-4">
              <div className="flex gap-3">
                <Sparkles
                  size={17}
                  className="text-cyan-300 shrink-0 mt-0.5"
                />

                <p className="text-xs leading-relaxed text-white/50">
                  Stories disappear after 24 hours.
                  Your Story is checked by our
                  moderation system before it is
                  shown to other people.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

/* =========================================================
   CREATE OPTION
========================================================= */

function CreateOption({
  icon: Icon,
  title,
  subtitle,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-3xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:border-white/20"
    >
      <div className="w-11 h-11 rounded-2xl bg-white/5 group-hover:bg-white/10 flex items-center justify-center mb-3 transition">
        <Icon size={20} />
      </div>

      <p className="font-semibold text-sm">
        {title}
      </p>

      <p className="text-xs text-white/35 mt-1">
        {subtitle}
      </p>
    </button>
  );
}
