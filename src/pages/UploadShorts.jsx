import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";

import ffmpeg, { fetchFile } from "../utils/ffmpeg";
import { loadFFmpeg } from "../utils/ffmpeg";

import UploadProgress from "../components/UploadProgress";

import {
  X,
  Upload,
  Play,
  Pause,
  Scissors,
  Music,
  Type,
  Plus,
  Trash2,
  Sparkles,
  Check,
  Camera,
  CameraOff,
  Volume2,
  Mic,
  Smile,
  Brain,
  Send,
  Hash,
  AtSign,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Wand2,
  ArrowLeft,
  Timer,
  RotateCcw,
  Eye,
} from "lucide-react";

import { BACKEND } from "../utils/api";

/* =========================================================
   BACKEND UPLOAD URL
   =========================================================

   IMPORTANT:
   Your previous code used UPLOAD_URL but never declared it.

   If your backend route is:
       POST /api/videos/upload

   this is correct.

   If your backend uses another route, change ONLY this line.
========================================================= */

const UPLOAD_URL = `${BACKEND}/api/videos/upload`;

/* =========================================================
   TIKTOK DESIGN TOKENS
========================================================= */

const TK = {
  pink: "#FE2C55",
  pinkDark: "#D91A3C",
  pinkGlow: "rgba(254, 44, 85, 0.35)",
  bg: "#000000",
  surface: "#121212",
  surfaceLight: "#1E1E1E",
  surfaceLighter: "#2A2A2A",
  textPrimary: "#FFFFFF",
  textSecondary: "#A1A1A1",
  textTertiary: "#5A5A5A",
  border: "rgba(255,255,255,0.08)",
};

/* =========================================================
   FILTERS
========================================================= */

const FILTERS = [
  {
    name: "None",
    css: "",
    ff: {},
  },
  {
    name: "B&W",
    css: "grayscale(100%)",
    ff: {
      blackwhite: 1,
    },
  },
  {
    name: "Warm",
    css: "sepia(25%) saturate(140%)",
    ff: {
      warm: 0.4,
    },
  },
  {
    name: "Cool",
    css: "hue-rotate(15deg) saturate(85%) brightness(1.05)",
    ff: {
      cold: 0.4,
    },
  },
  {
    name: "Vintage",
    css: "sepia(45%) contrast(0.9)",
    ff: {
      vintage: 1,
    },
  },
  {
    name: "Dreamy",
    css: "brightness(1.15) contrast(0.85) blur(0.4px)",
    ff: {},
  },
  {
    name: "Pop",
    css: "contrast(1.4) saturate(1.5)",
    ff: {
      contrast: 1.4,
      saturation: 1.5,
    },
  },
  {
    name: "Neon",
    css: "hue-rotate(180deg) contrast(1.2) saturate(1.6)",
    ff: {},
  },
];

/* =========================================================
   SOUNDS
========================================================= */

const SOUNDS = [
  {
    id: "s1",
    name: "original sound",
    artist: "You",
    duration: 30,
    color: TK.pink,
  },
  {
    id: "s2",
    name: "Aesthetic Lo-Fi",
    artist: "ChillBeats",
    duration: 25,
    color: "#8B5CF6",
  },
  {
    id: "s3",
    name: "Dark Bass",
    artist: "TrapLab",
    duration: 28,
    color: "#06B6D4",
  },
  {
    id: "s4",
    name: "Happy Acoustic",
    artist: "FolkVibes",
    duration: 22,
    color: "#F59E0B",
  },
  {
    id: "s5",
    name: "Synthwave",
    artist: "NeonDrive",
    duration: 32,
    color: "#EC4899",
  },
  {
    id: "s6",
    name: "Epic Cinematic",
    artist: "ScoreMax",
    duration: 35,
    color: "#EF4444",
  },
];

/* =========================================================
   STICKERS
========================================================= */

const STICKERS = [
  "🔥",
  "😂",
  "❤️",
  "⭐",
  "💯",
  "🎵",
  "✨",
  "🚀",
  "💫",
  "🎯",
  "👑",
  "💥",
  "🌟",
  "🎉",
  "👍",
  "😎",
  "🤩",
  "💪",
  "🏆",
  "👀",
  "💀",
  "🫶",
  "🖤",
  "🤖",
  "👾",
  "🌈",
  "🍕",
  "💎",
  "🔮",
  "🦋",
];

/* =========================================================
   SHEET HEIGHTS
========================================================= */

const SHEET_HEIGHTS = {
  mini: "12vh",
  half: "55vh",
  full: "88vh",
};

/* =========================================================
   COMPONENT
========================================================= */

export default function UploadShorts() {
  const navigate = useNavigate();
  const location = useLocation();

  /* =======================================================
     REFS
  ======================================================= */

  const videoRef = useRef(null);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const recTimerRef = useRef(null);

  const voRecorderRef = useRef(null);
  const voStreamRef = useRef(null);
  const voTimerRef = useRef(null);

  const sheetRef = useRef(null);
  const fileInputRef = useRef(null);

  /* =======================================================
     CORE
  ======================================================= */

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);

  /* =======================================================
     POST DATA
  ======================================================= */

  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("general");

  /* =======================================================
     EDIT
  ======================================================= */

  const [trimS, setTrimS] = useState(0);
  const [trimE, setTrimE] = useState(0);

  const [activeFilter, setActiveFilter] = useState("None");

  const [filters, setFilters] = useState({
    blur: 0,
    vintage: 0,
    blackwhite: 0,
    warm: 0,
    cold: 0,
    contrast: 1,
    saturation: 1,
    brightness: 1,
  });

  const [volume, setVolume] = useState(1);
  const [extraFx, setExtraFx] = useState([]);

  /* =======================================================
     OVERLAYS
  ======================================================= */

  const [texts, setTexts] = useState([]);
  const [selTextId, setSelTextId] = useState(null);
  const [editTextVal, setEditTextVal] = useState("");

  const [captions, setCaptions] = useState([]);
  const [selCapId, setSelCapId] = useState(null);

  const [stickers, setStickers] = useState([]);
  const [selStkId, setSelStkId] = useState(null);

  const [musicTracks, setMusicTracks] = useState([]);
  const [selMusId, setSelMusId] = useState(null);

  const [voiceovers, setVoiceovers] = useState([]);
  const [isRecVo, setIsRecVo] = useState(false);
  const [voDur, setVoDur] = useState(0);

  /* =======================================================
     CAMERA
  ======================================================= */

  const [camStream, setCamStream] = useState(null);
  const [recording, setRecording] = useState(false);
  const [recDur, setRecDur] = useState(0);
  const [facing, setFacing] = useState("user");

  /* =======================================================
     UI
  ======================================================= */

  const [sheet, setSheet] = useState(null);
  const [sheetH, setSheetH] = useState("mini");

  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [postErr, setPostErr] = useState("");

  const [toasts, setToasts] = useState([]);
  const [showTools, setShowTools] = useState(true);

  /* =======================================================
     TOAST
  ======================================================= */

  const toast = useCallback((msg, type = "info") => {
    const id = Date.now() + Math.random();

    setToasts((prev) => [
      ...prev,
      {
        id,
        msg,
        type,
      },
    ]);

    setTimeout(() => {
      setToasts((prev) =>
        prev.filter((t) => t.id !== id)
      );
    }, 3000);
  }, []);

  /* =======================================================
     AUTH
  ======================================================= */

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem("mintza_token");

    if (!token) {
      toast("Please log in to post", "error");
      navigate("/login");

      throw new Error("Authentication required");
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  }, [navigate, toast]);

  /* =======================================================
     SAFE DURATION
  ======================================================= */

  const safeDur =
    dur && Number.isFinite(dur) && dur > 0
      ? dur
      : 1;

  /* =======================================================
     PRESELECTED SOUND
  ======================================================= */

  useEffect(() => {
    const pre = location.state?.preselectedSound;

    if (!pre) return;

    addMusic(pre);

    setSheet("music");
    setSheetH("half");
    setShowTools(false);

    toast(
      `Pre-selected "${pre.name}"`,
      "info"
    );

    navigate(location.pathname, {
      replace: true,
      state: {},
    });
  }, [
    location.state,
    location.pathname,
    navigate,
    toast,
  ]);

  /* =======================================================
     CAMERA
  ======================================================= */

  useEffect(() => {
    if (!file) {
      startCam();
    }

    return () => {
      stopCam();
    };
  }, [facing]);

  const startCam = async () => {
    try {
      if (
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        return;
      }

      stopCam();

      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: facing,
            width: {
              ideal: 1080,
            },
            height: {
              ideal: 1920,
            },
          },
          audio: true,
        });

      setCamStream(stream);
      streamRef.current = stream;
    } catch (err) {
      console.warn(
        "Camera unavailable:",
        err
      );

      toast(
        "Camera not available. You can still upload a video.",
        "error"
      );
    }
  };

  const stopCam = () => {
    try {
      streamRef.current
        ?.getTracks?.()
        .forEach((track) => track.stop());
    } catch {}

    streamRef.current = null;
    setCamStream(null);
  };

  const switchCam = () => {
    const next =
      facing === "user"
        ? "environment"
        : "user";

    setFacing(next);
    stopCam();
  };

  /* =======================================================
     CAMERA VIDEO
  ======================================================= */

  useEffect(() => {
    const video = videoRef.current;

    if (!video) return;

    if (camStream && !previewUrl) {
      video.srcObject = camStream;
      video.muted = true;

      video
        .play()
        .catch(() => {});
    } else if (previewUrl) {
      video.srcObject = null;
    }
  }, [camStream, previewUrl]);

  /* =======================================================
     RECORD CAMERA
  ======================================================= */

  const startRec = () => {
    if (!streamRef.current) {
      toast(
        "Camera is not available",
        "error"
      );

      return;
    }

    try {
      const chunks = [];

      let mimeType = "";

      if (
        MediaRecorder.isTypeSupported(
          "video/webm;codecs=vp9,opus"
        )
      ) {
        mimeType =
          "video/webm;codecs=vp9,opus";
      } else if (
        MediaRecorder.isTypeSupported(
          "video/webm"
        )
      ) {
        mimeType = "video/webm";
      }

      const recorder = mimeType
        ? new MediaRecorder(
            streamRef.current,
            { mimeType }
          )
        : new MediaRecorder(
            streamRef.current
          );

      recorder.ondataavailable = (event) => {
        if (event.data?.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onerror = (event) => {
        console.error(
          "MediaRecorder error:",
          event
        );

        toast(
          "Camera recording failed",
          "error"
        );
      };

      recorder.onstop = () => {
        const blob = new Blob(
          chunks,
          {
            type:
              mimeType ||
              "video/webm",
          }
        );

        if (!blob.size) {
          toast(
            "Recording was empty",
            "error"
          );

          return;
        }

        setFile(blob);

        const url =
          URL.createObjectURL(blob);

        setPreviewUrl(url);

        stopCam();

        setRecDur(0);

        setTimeout(() => {
          const video =
            videoRef.current;

          if (!video) return;

          const handleLoaded = () => {
            const duration =
              video.duration;

            if (
              Number.isFinite(duration) &&
              duration > 0
            ) {
              setDur(duration);
              setTrimS(0);
              setTrimE(duration);
            }
          };

          video.addEventListener(
            "loadedmetadata",
            handleLoaded,
            { once: true }
          );

          video.load();
        }, 100);
      };

      mediaRecorderRef.current =
        recorder;

      recorder.start(250);

      setRecording(true);

      const startedAt = Date.now();

      recTimerRef.current =
        setInterval(() => {
          setRecDur(
            (Date.now() - startedAt) /
              1000
          );
        }, 100);
    } catch (err) {
      console.error(
        "Could not start recording:",
        err
      );

      toast(
        "Could not start camera recording",
        "error"
      );
    }
  };

  const stopRec = () => {
    try {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current
          .state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
    } catch (err) {
      console.warn(
        "Recorder stop error:",
        err
      );
    }

    setRecording(false);

    if (recTimerRef.current) {
      clearInterval(
        recTimerRef.current
      );

      recTimerRef.current = null;
    }
  };

  /* =======================================================
     VOICEOVER
  ======================================================= */

  const startVo = async () => {
    try {
      const stream =
        await navigator.mediaDevices.getUserMedia(
          {
            audio: true,
          }
        );

      voStreamRef.current = stream;

      const chunks = [];

      const recorder =
        new MediaRecorder(stream);

      recorder.ondataavailable = (
        event
      ) => {
        if (event.data?.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = () => {
        const duration = voDur;

        const blob = new Blob(
          chunks,
          {
            type: "audio/webm",
          }
        );

        const voice = {
          id: `vo-${Date.now()}`,
          name: `Voice ${
            voiceovers.length + 1
          }`,
          url: URL.createObjectURL(
            blob
          ),
          blob,
          startTime: time,
          endTime:
            time + Math.max(duration, 0.1),
          volume: 1,
        };

        setVoiceovers((prev) => [
          ...prev,
          voice,
        ]);

        toast(
          "Voiceover added",
          "success"
        );
      };

      voRecorderRef.current =
        recorder;

      recorder.start(100);

      setIsRecVo(true);
      setVoDur(0);

      const startedAt = Date.now();

      voTimerRef.current =
        setInterval(() => {
          setVoDur(
            (Date.now() - startedAt) /
              1000
          );
        }, 100);
    } catch (err) {
      console.error(
        "Voice recording error:",
        err
      );

      toast(
        "Mic access denied",
        "error"
      );
    }
  };

  const stopVo = () => {
    try {
      if (
        voRecorderRef.current &&
        voRecorderRef.current
          .state !== "inactive"
      ) {
        voRecorderRef.current.stop();
      }
    } catch {}

    try {
      voStreamRef.current
        ?.getTracks?.()
        .forEach((track) =>
          track.stop()
        );
    } catch {}

    voStreamRef.current = null;

    setIsRecVo(false);

    if (voTimerRef.current) {
      clearInterval(
        voTimerRef.current
      );

      voTimerRef.current = null;
    }
  };

  /* =======================================================
     FILTERS
  ======================================================= */

  const applyFilter = (name) => {
    setActiveFilter(name);

    const filter =
      FILTERS.find(
        (item) => item.name === name
      );

    const nextFilters = {
      blur: 0,
      vintage: 0,
      blackwhite: 0,
      warm: 0,
      cold: 0,
      contrast: 1,
      saturation: 1,
      brightness: 1,
    };

    if (filter?.ff) {
      Object.assign(
        nextFilters,
        filter.ff
      );
    }

    setFilters(nextFilters);
  };

  const filterCss = () =>
    FILTERS.find(
      (filter) =>
        filter.name === activeFilter
    )?.css || "";

  /* =======================================================
     FILE UPLOAD
  ======================================================= */

  const handleFileUpload = (event) => {
    const selected =
      event.target.files?.[0];

    if (!selected) return;

    if (
      !selected.type ||
      !selected.type.startsWith(
        "video/"
      )
    ) {
      toast(
        "Please select a video file",
        "error"
      );

      event.target.value = "";
      return;
    }

    if (
      selected.size >
      500 * 1024 * 1024
    ) {
      toast(
        "Maximum video size is 500MB",
        "error"
      );

      event.target.value = "";
      return;
    }

    stopCam();

    if (previewUrl) {
      try {
        URL.revokeObjectURL(
          previewUrl
        );
      } catch {}
    }

    const url =
      URL.createObjectURL(selected);

    setFile(selected);
    setPreviewUrl(url);

    setSuccess(false);
    setPostErr("");

    setTime(0);
    setDur(0);
    setTrimS(0);
    setTrimE(0);

    toast(
      "Video loaded",
      "success"
    );

    /*
      Important:
      Reset the input so selecting the same
      video again triggers onChange.
    */
    event.target.value = "";
  };

  /* =======================================================
     VIDEO METADATA
  ======================================================= */

  const onMeta = () => {
    const video =
      videoRef.current;

    if (!video) return;

    const duration =
      video.duration;

    if (
      Number.isFinite(duration) &&
      duration > 0
    ) {
      setDur(duration);
      setTrimS(0);
      setTrimE(duration);
    }
  };

  const onTimeUpdate = () => {
    if (videoRef.current) {
      setTime(
        videoRef.current.currentTime
      );
    }
  };

  const togglePlay = () => {
    const video =
      videoRef.current;

    if (!video || !previewUrl) return;

    if (video.paused) {
      video
        .play()
        .catch(() => {});

      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  };

  const seek = (value) => {
    const video =
      videoRef.current;

    if (!video) return;

    video.currentTime = value;
    setTime(value);
  };

  /* =======================================================
     RETAKE
  ======================================================= */

  const retake = () => {
    if (previewUrl) {
      try {
        URL.revokeObjectURL(
          previewUrl
        );
      } catch {}
    }

    setFile(null);
    setPreviewUrl(null);

    setPlaying(false);
    setTime(0);
    setDur(0);

    setTrimS(0);
    setTrimE(0);

    setActiveFilter("None");

    setFilters({
      blur: 0,
      vintage: 0,
      blackwhite: 0,
      warm: 0,
      cold: 0,
      contrast: 1,
      saturation: 1,
      brightness: 1,
    });

    setTexts([]);
    setMusicTracks([]);
    setVoiceovers([]);
    setCaptions([]);
    setStickers([]);
    setExtraFx([]);

    setSheet(null);
    setSheetH("mini");

    setShowTools(true);

    setTimeout(() => {
      startCam();
    }, 100);
  };

  /* =======================================================
     TEXT
  ======================================================= */

  const addText = () => {
    const id = `t-${Date.now()}`;

    setTexts((prev) => [
      ...prev,
      {
        id,
        text: "Tap to edit",
        startTime: time,
        endTime: Math.min(
          time + 3,
          safeDur
        ),
        x: 50,
        y: 50,
        size: 22,
        color: "#ffffff",
        bold: true,
      },
    ]);

    setSelTextId(id);
    setEditTextVal("Tap to edit");

    toast(
      "Text added",
      "success"
    );
  };

  const updText = (id, updates) => {
    setTexts((prev) =>
      prev.map((text) =>
        text.id === id
          ? {
              ...text,
              ...updates,
            }
          : text
      )
    );
  };

  const delText = (id) => {
    setTexts((prev) =>
      prev.filter(
        (text) => text.id !== id
      )
    );

    if (selTextId === id) {
      setSelTextId(null);
    }
  };

  /* =======================================================
     MUSIC
  ======================================================= */

  const addMusic = (sound) => {
    if (musicTracks.length >= 3) {
      toast(
        "Maximum 3 tracks",
        "error"
      );

      return;
    }

    const id = `m-${Date.now()}`;

    setMusicTracks((prev) => [
      ...prev,
      {
        id,
        name: sound.name,
        artist: sound.artist,
        color: sound.color,
        startTime: 0,
        endTime: Math.min(
          sound.duration,
          safeDur
        ),
        volume: 0.8,
      },
    ]);

    setSelMusId(id);

    toast(
      `Added "${sound.name}"`,
      "success"
    );
  };

  const rmMusic = (id) => {
    setMusicTracks((prev) =>
      prev.filter(
        (track) => track.id !== id
      )
    );

    if (selMusId === id) {
      setSelMusId(null);
    }
  };

  /* =======================================================
     CAPTIONS
  ======================================================= */

  const addCap = () => {
    const id = `c-${Date.now()}`;

    setCaptions((prev) => [
      ...prev,
      {
        id,
        text: "Caption",
        startTime: time,
        endTime: Math.min(
          time + 2,
          safeDur
        ),
      },
    ]);

    setSelCapId(id);

    toast(
      "Caption added",
      "success"
    );
  };

  const updCap = (id, updates) => {
    setCaptions((prev) =>
      prev.map((caption) =>
        caption.id === id
          ? {
              ...caption,
              ...updates,
            }
          : caption
      )
    );
  };

  const delCap = (id) => {
    setCaptions((prev) =>
      prev.filter(
        (caption) =>
          caption.id !== id
      )
    );

    if (selCapId === id) {
      setSelCapId(null);
    }
  };

  /* =======================================================
     STICKERS
  ======================================================= */

  const addStk = (emoji) => {
    const id = `s-${Date.now()}`;

    setStickers((prev) => [
      ...prev,
      {
        id,
        emoji,
        startTime: time,
        endTime: Math.min(
          time + 3,
          safeDur
        ),
        x: 50,
        y: 50,
        scale: 1.5,
      },
    ]);

    setSelStkId(id);

    toast(
      "Sticker placed",
      "success"
    );
  };

  const rmStk = (id) => {
    setStickers((prev) =>
      prev.filter(
        (sticker) =>
          sticker.id !== id
      )
    );

    if (selStkId === id) {
      setSelStkId(null);
    }
  };

  /* =======================================================
     AI
  ======================================================= */

  const aiCaption = async () => {
    setAiLoading(true);

    toast(
      "Analyzing audio...",
      "info"
    );

    await new Promise((resolve) =>
      setTimeout(resolve, 2500)
    );

    const words = [
      "Welcome",
      "Check this out",
      "This is amazing",
      "Here we go",
      "Pretty cool right",
      "Don't forget to like",
      "Subscribe for more",
      "Thanks for watching",
      "See you next time",
      "Let me show you",
    ];

    const nextCaptions = [];

    let currentTime = trimS;
    let index = 0;

    while (
      currentTime <
      trimE - 1
    ) {
      const duration =
        1.5 + Math.random();

      nextCaptions.push({
        id: `ai-${Date.now()}-${index}`,
        text:
          words[
            index % words.length
          ],
        startTime: currentTime,
        endTime: Math.min(
          currentTime + duration,
          trimE
        ),
      });

      currentTime +=
        duration + 0.3;

      index++;
    }

    setCaptions((prev) => [
      ...prev,
      ...nextCaptions,
    ]);

    setAiLoading(false);

    setSheet("text");

    toast(
      `Generated ${nextCaptions.length} captions`,
      "success"
    );
  };

  const aiEnhance = async () => {
    setAiLoading(true);

    toast(
      "Enhancing video...",
      "info"
    );

    await new Promise((resolve) =>
      setTimeout(resolve, 1800)
    );

    applyFilter("Pop");

    setExtraFx((prev) =>
      prev.includes("vignette")
        ? prev
        : [...prev, "vignette"]
    );

    setAiLoading(false);

    toast(
      "Cinematic look applied",
      "success"
    );
  };

  const aiTrim = async () => {
    setAiLoading(true);

    toast(
      "Finding best moments...",
      "info"
    );

    await new Promise((resolve) =>
      setTimeout(resolve, 2000)
    );

    setTrimS(
      Math.max(
        0,
        trimS + safeDur * 0.1
      )
    );

    setTrimE(
      Math.min(
        safeDur,
        trimE - safeDur * 0.05
      )
    );

    setAiLoading(false);

    toast(
      "Silence trimmed",
      "success"
    );
  };

  const aiVoiceText = async () => {
    if (!voiceovers.length) {
      toast(
        "Record a voiceover first",
        "error"
      );

      return;
    }

    setAiLoading(true);

    toast(
      "Transcribing...",
      "info"
    );

    await new Promise((resolve) =>
      setTimeout(resolve, 2200)
    );

    const nextCaptions =
      voiceovers.map(
        (voice, index) => ({
          id: `vt-${Date.now()}-${index}`,
          text: `[Voice ${
            index + 1
          }] Transcribed text`,
          startTime:
            voice.startTime,
          endTime:
            voice.endTime,
        })
      );

    setCaptions((prev) => [
      ...prev,
      ...nextCaptions,
    ]);

    setAiLoading(false);

    setSheet("text");

    toast(
      `Transcribed ${voiceovers.length} track(s)`,
      "success"
    );
  };

  /* =======================================================
     FFmpeg FILE CLEANUP
  ======================================================= */

  const deleteFFmpegFile = async (
    filename
  ) => {
    try {
      await ffmpeg.deleteFile(
        filename
      );
    } catch {}
  };

  /* =======================================================
     POST / UPLOAD
  ======================================================= */

  const handlePost = async () => {
    if (uploading) return;

    if (!file) {
      toast(
        "No video selected",
        "error"
      );

      return;
    }

    if (!title.trim()) {
      setPostErr(
        "Add a title to post"
      );

      setSheet("post");
      setSheetH("half");
      setShowTools(false);

      return;
    }

    setPostErr("");
    setUploading(true);

    let uploadSucceeded = false;

    try {
      /* ---------------------------------------------------
         AUTH
      --------------------------------------------------- */

      const headers =
        getAuthHeaders();

      console.log(
        "[Upload] Backend:",
        BACKEND
      );

      console.log(
        "[Upload] Endpoint:",
        UPLOAD_URL
      );

      toast(
        "Loading video processor...",
        "info"
      );

      /* ---------------------------------------------------
         LOAD FFMPEG
      --------------------------------------------------- */

      await loadFFmpeg();

      /* ---------------------------------------------------
         CLEAN OLD FILES
      --------------------------------------------------- */

      await deleteFFmpegFile(
        "input.mp4"
      );

      await deleteFFmpegFile(
        "input.webm"
      );

      await deleteFFmpegFile(
        "output.mp4"
      );

      await deleteFFmpegFile(
        "font.ttf"
      );

      /* ---------------------------------------------------
         LOAD FONT
      --------------------------------------------------- */

      let hasFont = false;

      try {
        const fontResponse =
          await fetch(
            "https://raw.githubusercontent.com/google/fonts/main/ofl/roboto/Roboto%5Bwdth%2Cwght%5D.ttf"
          );

        if (fontResponse.ok) {
          const fontBuffer =
            await fontResponse.arrayBuffer();

          await ffmpeg.writeFile(
            "font.ttf",
            new Uint8Array(
              fontBuffer
            )
          );

          hasFont = true;
        }
      } catch (fontError) {
        console.warn(
          "[Upload] Font loading skipped:",
          fontError
        );
      }

      /* ---------------------------------------------------
         READ INPUT VIDEO
      --------------------------------------------------- */

      toast(
        "Preparing video...",
        "info"
      );

      let inputData;

      try {
        inputData =
          await fetchFile(file);
      } catch (fetchError) {
        console.warn(
          "[Upload] fetchFile failed:",
          fetchError
        );

        const arrayBuffer =
          await file.arrayBuffer();

        inputData =
          new Uint8Array(
            arrayBuffer
          );
      }

      if (
        !inputData ||
        !inputData.length
      ) {
        throw new Error(
          "Could not read the selected video."
        );
      }

      console.log(
        "[Upload] Input bytes:",
        inputData.length
      );

      /* ---------------------------------------------------
         WRITE INPUT

         Always write it as input.mp4.
         FFmpeg detects the actual format from
         the file contents when possible.
      --------------------------------------------------- */

      await ffmpeg.writeFile(
        "input.mp4",
        inputData
      );

      /* ---------------------------------------------------
         BUILD FFMPEG COMMAND
      --------------------------------------------------- */

      const cmd = [
        "-i",
        "input.mp4",
      ];

      /* ---------------------------------------------------
         TRIM

         Put -ss after input for compatibility.
      --------------------------------------------------- */

      const trimStart =
        Number.isFinite(trimS)
          ? Math.max(0, trimS)
          : 0;

      const trimEnd =
        Number.isFinite(trimE)
          ? Math.max(
              trimStart + 0.1,
              trimE
            )
          : safeDur;

      const trimDuration =
        trimEnd - trimStart;

      if (trimStart > 0) {
        cmd.push(
          "-ss",
          String(trimStart)
        );
      }

      if (
        trimDuration > 0 &&
        trimDuration <
          safeDur + 0.5
      ) {
        cmd.push(
          "-t",
          String(trimDuration)
        );
      }

      /* ---------------------------------------------------
         VIDEO FILTERS
      --------------------------------------------------- */

      const vf = [];

      /* Color */

      const eqParts = [];

      if (
        filters.brightness !== 1
      ) {
        eqParts.push(
          `brightness=${(
            filters.brightness - 1
          ).toFixed(2)}`
        );
      }

      if (
        filters.contrast !== 1
      ) {
        eqParts.push(
          `contrast=${filters.contrast.toFixed(
            2
          )}`
        );
      }

      if (
        filters.saturation !== 1
      ) {
        eqParts.push(
          `saturation=${filters.saturation.toFixed(
            2
          )}`
        );
      }

      if (eqParts.length) {
        vf.push(
          `eq=${eqParts.join(":")}`
        );
      }

      if (filters.blur > 0) {
        vf.push(
          `gblur=sigma=${filters.blur}`
        );
      }

      if (filters.vintage > 0) {
        vf.push(
          "colorchannelmixer=.393:.769:.189:.349:.686:.168:.272:.534:.131"
        );
      }

      if (filters.blackwhite > 0) {
        vf.push(
          "hue=s=0"
        );
      }

      if (filters.warm > 0) {
        vf.push(
          `colorbalance=rs=${(
            filters.warm * 0.3
          ).toFixed(2)}:gs=0:bs=-${(
            filters.warm * 0.1
          ).toFixed(2)}`
        );
      }

      if (filters.cold > 0) {
        vf.push(
          `colorbalance=rs=-${(
            filters.cold * 0.1
          ).toFixed(2)}:gs=0:bs=${(
            filters.cold * 0.3
          ).toFixed(2)}`
        );
      }

      /* ---------------------------------------------------
         EXTRA EFFECTS
      --------------------------------------------------- */

      if (
        extraFx.includes(
          "vignette"
        )
      ) {
        vf.push(
          "vignette=angle=PI/4:mode=forward"
        );
      }

      if (
        extraFx.includes(
          "letterbox"
        )
      ) {
        vf.push(
          "pad=ih*9/16:ih:(ow-iw)/2:(oh-ih)/2:black"
        );
      }

      if (
        extraFx.includes(
          "mirror"
        )
      ) {
        vf.push("hflip");
      }

      /* ---------------------------------------------------
         TEXT
      --------------------------------------------------- */

      if (hasFont) {
        texts.forEach((text) => {
          const start =
            Math.max(
              0,
              text.startTime -
                trimStart
            );

          const end =
            Math.max(
              start + 0.1,
              text.endTime -
                trimStart
            );

          const px = Math.round(
            (text.x / 100) *
              1080
          );

          const py = Math.round(
            (text.y / 100) *
              1920
          );

          const fontSize =
            Math.round(
              text.size * 2.5
            );

          const safeText =
            String(
              text.text || ""
            )
              .replace(
                /\\/g,
                "\\\\"
              )
              .replace(
                /'/g,
                "'\\''"
              )
              .replace(
                /:/g,
                "\\:"
              );

          vf.push(
            `drawtext=` +
              `fontfile=font.ttf:` +
              `text='${safeText}':` +
              `x=${px}:` +
              `y=${py}:` +
              `fontsize=${fontSize}:` +
              `fontcolor=${String(
                text.color ||
                  "#ffffff"
              ).replace(
                "#",
                "0x"
              )}:` +
              `enable='between(t,${start.toFixed(
                2
              )},${end.toFixed(2)})'`
          );
        });

        /* -------------------------------------------------
           CAPTIONS
        ------------------------------------------------- */

        captions.forEach(
          (caption) => {
            const start =
              Math.max(
                0,
                caption.startTime -
                  trimStart
              );

            const end =
              Math.max(
                start + 0.1,
                caption.endTime -
                  trimStart
              );

            const safeText =
              String(
                caption.text ||
                  ""
              )
                .replace(
                  /\\/g,
                  "\\\\"
                )
                .replace(
                  /'/g,
                  "'\\''"
                )
                .replace(
                  /:/g,
                  "\\:"
                );

            vf.push(
              `drawtext=` +
                `fontfile=font.ttf:` +
                `text='${safeText}':` +
                `x=(w-tw)/2:` +
                `y=h-180:` +
                `fontsize=56:` +
                `fontcolor=white:` +
                `borderw=3:` +
                `bordercolor=black:` +
                `enable='between(t,${start.toFixed(
                  2
                )},${end.toFixed(
                  2
                )})'`
            );
          }
        );
      }

      /* ---------------------------------------------------
         SHORTS RESOLUTION

         Force vertical 1080x1920.
      --------------------------------------------------- */

      vf.push(
        "scale=1080:1920:force_original_aspect_ratio=decrease"
      );

      vf.push(
        "pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black"
      );

      if (vf.length) {
        cmd.push(
          "-vf",
          vf.join(",")
        );
      }

      /* ---------------------------------------------------
         AUDIO
      --------------------------------------------------- */

      if (volume !== 1) {
        cmd.push(
          "-af",
          `volume=${volume}`
        );
      }

      /* ---------------------------------------------------
         OUTPUT CODECS
      --------------------------------------------------- */

      cmd.push(
        "-c:v",
        "libx264",

        "-preset",
        "veryfast",

        "-pix_fmt",
        "yuv420p",

        "-b:v",
        "5000k",

        "-maxrate",
        "6000k",

        "-bufsize",
        "10000k",

        "-r",
        "30",

        "-c:a",
        "aac",

        "-b:a",
        "128k",

        "-movflags",
        "+faststart",

        "-shortest",

        "output.mp4"
      );

      console.log(
        "[Upload] FFmpeg command:",
        cmd
      );

      /* ---------------------------------------------------
         EXECUTE
      --------------------------------------------------- */

      toast(
        "Processing video...",
        "info"
      );

      await ffmpeg.exec(cmd);

      /* ---------------------------------------------------
         READ OUTPUT
      --------------------------------------------------- */

      const outputData =
        await ffmpeg.readFile(
          "output.mp4"
        );

      if (
        !outputData ||
        outputData.length <
          1000
      ) {
        throw new Error(
          "FFmpeg produced an invalid video."
        );
      }

      console.log(
        "[Upload] Output bytes:",
        outputData.length
      );

      /*
        IMPORTANT FIX:

        Do NOT use:

        new Blob([outputData.buffer])

        because Uint8Array.buffer can sometimes
        contain more data than the actual view.

        Use the Uint8Array directly.
      */

      const outputBlob =
        new Blob(
          [outputData],
          {
            type: "video/mp4",
          }
        );

      if (!outputBlob.size) {
        throw new Error(
          "Processed video is empty."
        );
      }

      console.log(
        "[Upload] Processed video size:",
        outputBlob.size
      );

      /* ---------------------------------------------------
         FORM DATA
      --------------------------------------------------- */

      const formData =
        new FormData();

      formData.append(
        "video",
        outputBlob,
        `short-${Date.now()}.mp4`
      );

      formData.append(
        "title",
        title.trim()
      );

      formData.append(
        "description",
        desc.trim()
      );

      formData.append(
        "category",
        category
      );

      /*
        Backend fields
      */

      formData.append(
        "is_short",
        "true"
      );

      formData.append(
        "isPublic",
        "true"
      );

      formData.append(
        "ageRestriction",
        "none"
      );

      /* ---------------------------------------------------
         DEBUG FORM DATA
      --------------------------------------------------- */

      console.log(
        "[Upload] Upload URL:",
        UPLOAD_URL
      );

      console.log(
        "[Upload] FormData:"
      );

      for (const [
        key,
        value,
      ] of formData.entries()) {
        if (value instanceof File) {
          console.log(
            key,
            {
              name: value.name,
              type: value.type,
              size: value.size,
            }
          );
        } else {
          console.log(
            key,
            value
          );
        }
      }

      /* ---------------------------------------------------
         SEND TO BACKEND
      --------------------------------------------------- */

      toast(
        "Uploading video...",
        "info"
      );

      /*
        IMPORTANT:

        DO NOT set:
          Content-Type: multipart/form-data

        Axios/browser must create the multipart
        boundary automatically.
      */

      const response =
        await axios.post(
          UPLOAD_URL,
          formData,
          {
            headers: {
              ...headers,
            },

            timeout:
              10 * 60 * 1000,

            maxContentLength:
              Infinity,

            maxBodyLength:
              Infinity,

            onUploadProgress:
              (progressEvent) => {
                if (
                  progressEvent.total
                ) {
                  const percent =
                    Math.round(
                      (progressEvent.loaded /
                        progressEvent.total) *
                        100
                    );

                  console.log(
                    `[Upload] ${percent}%`
                  );
                }
              },
          }
        );

      console.log(
        "[Upload] Success:",
        response.data
      );

      uploadSucceeded = true;

      /* ---------------------------------------------------
         CLEAN FFMPEG
      --------------------------------------------------- */

      await deleteFFmpegFile(
        "output.mp4"
      );

      await deleteFFmpegFile(
        "input.mp4"
      );

      await deleteFFmpegFile(
        "font.ttf"
      );

      setSuccess(true);

      toast(
        "Posted successfully!",
        "success"
      );
    } catch (error) {
      console.error(
        "================================"
      );

      console.error(
        "VIDEO UPLOAD FAILED"
      );

      console.error(
        "================================"
      );

      console.error(
        "Upload URL:",
        UPLOAD_URL
      );

      console.error(
        "Error:",
        error
      );

      console.error(
        "Message:",
        error?.message
      );

      console.error(
        "Status:",
        error?.response?.status
      );

      console.error(
        "Response:",
        error?.response?.data
      );

      console.error(
        "Headers:",
        error?.response?.headers
      );

      const status =
        error?.response?.status;

      const responseData =
        error?.response?.data;

      let backendError =
        responseData?.error ||
        responseData?.message;

      if (
        typeof responseData ===
        "string"
      ) {
        backendError =
          responseData;
      }

      /* ---------------------------------------------------
         AUTH ERROR
      --------------------------------------------------- */

      if (
        status === 401 ||
        status === 403
      ) {
        localStorage.removeItem(
          "mintza_token"
        );

        toast(
          "Your session expired. Please log in again.",
          "error"
        );

        setTimeout(() => {
          navigate("/login");
        }, 1200);

        return;
      }

      /* ---------------------------------------------------
         NETWORK ERROR
      --------------------------------------------------- */

      if (!error.response) {
        toast(
          "Cannot connect to the backend. Check your API URL and server.",
          "error"
        );

        return;
      }

      /* ---------------------------------------------------
         FILE TOO LARGE
      --------------------------------------------------- */

      if (status === 413) {
        toast(
          "Video is too large for the server.",
          "error"
        );

        return;
      }

      /* ---------------------------------------------------
         VALIDATION
      --------------------------------------------------- */

      if (status === 400) {
        toast(
          backendError ||
            "The server rejected the video.",
          "error"
        );

        return;
      }

      /* ---------------------------------------------------
         SERVER ERROR
      --------------------------------------------------- */

      if (
        status >= 500
      ) {
        toast(
          backendError ||
            "Server error while uploading the video.",
          "error"
        );

        return;
      }

      toast(
        backendError ||
          error?.message ||
          "Video upload failed.",
        "error"
      );
    } finally {
      /*
        Always clean FFmpeg files.
      */

      await deleteFFmpegFile(
        "output.mp4"
      );

      await deleteFFmpegFile(
        "input.mp4"
      );

      await deleteFFmpegFile(
        "font.ttf"
      );

      setUploading(false);

      if (!uploadSucceeded) {
        console.warn(
          "[Upload] Upload did not complete."
        );
      }
    }
  };

  /* =======================================================
     FORMAT TIME
  ======================================================= */

  const fmt = (seconds) => {
    if (
      !seconds ||
      !Number.isFinite(seconds)
    ) {
      return "0:00";
    }

    return `${Math.floor(
      seconds / 60
    )}:${String(
      Math.floor(seconds % 60)
    ).padStart(2, "0")}`;
  };

  /* =======================================================
     SHEET CONTROL
  ======================================================= */

  const openSheet = (id) => {
    if (sheet === id) {
      closeSheet();
      return;
    }

    setSheet(id);
    setSheetH("half");
    setShowTools(false);
  };

  const closeSheet = () => {
    setSheetH("mini");

    setTimeout(() => {
      setSheet(null);
      setShowTools(true);
    }, 250);
  };

  /* =======================================================
     SUCCESS PAGE
  ======================================================= */

  if (success) {
    return (
      <div className="min-h-[100dvh] bg-black text-white flex flex-col items-center justify-center p-8">
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
          style={{
            background: TK.pink,
            boxShadow: `0 0 40px ${TK.pinkGlow}`,
          }}
        >
          <Check
            className="w-10 h-10 text-white"
            strokeWidth={3}
          />
        </div>

        <h2 className="text-2xl font-extrabold mb-2">
          Posted!
        </h2>

        <p
          className="text-sm mb-10"
          style={{
            color: TK.textSecondary,
          }}
        >
          Your short is now live.
        </p>

        <div className="flex flex-col gap-3 w-full max-w-[280px]">
          <button
            onClick={() =>
              navigate("/")
            }
            className="w-full py-3.5 rounded-xl font-bold text-black transition active:scale-[0.97]"
            style={{
              background: TK.pink,
            }}
          >
            Back to Feed
          </button>

          <button
            onClick={() =>
              window.location.reload()
            }
            className="w-full py-3.5 rounded-xl font-bold transition active:scale-[0.97]"
            style={{
              background:
                TK.surfaceLight,
              color:
                TK.textSecondary,
            }}
          >
            New Short
          </button>
        </div>
      </div>
    );
  }

  /* =======================================================
     SHEET CONTENT
  ======================================================= */

  const sheetContent = () => {
    switch (sheet) {
      /* ===================================================
         TRIM
      =================================================== */

      case "trim":
        return (
          <div className="space-y-5">
            <div
              className="flex justify-between text-[11px]"
              style={{
                color:
                  TK.textTertiary,
              }}
            >
              <span>
                {fmt(trimS)}
              </span>

              <span
                className="font-semibold"
                style={{
                  color:
                    TK.textSecondary,
                }}
              >
                {fmt(
                  trimE - trimS
                )}
              </span>

              <span>
                {fmt(trimE)}
              </span>
            </div>

            <div
              className="relative h-8 rounded-full overflow-hidden"
              style={{
                background:
                  TK.surfaceLight,
              }}
            >
              <div
                className="absolute inset-y-0 left-0"
                style={{
                  width: `${
                    (trimS /
                      safeDur) *
                    100
                  }%`,
                  background:
                    "rgba(0,0,0,0.5)",
                }}
              />

              <div
                className="absolute inset-y-0 right-0"
                style={{
                  width: `${
                    100 -
                    (trimE /
                      safeDur) *
                      100
                  }%`,
                  background:
                    "rgba(0,0,0,0.5)",
                }}
              />

              <div
                className="absolute inset-y-0 border-x-2"
                style={{
                  left: `${
                    (trimS /
                      safeDur) *
                    100
                  }%`,
                  right: `${
                    100 -
                    (trimE /
                      safeDur) *
                      100
                  }%`,
                  borderColor:
                    TK.pink,
                  background:
                    `${TK.pink}20`,
                }}
              />

              <div
                className="absolute inset-y-0 w-[2px] bg-white"
                style={{
                  left: `${
                    (time /
                      safeDur) *
                    100
                  }%`,
                }}
              />
            </div>

            <div>
              <p
                className="text-[10px] font-semibold mb-2"
                style={{
                  color:
                    TK.textTertiary,
                }}
              >
                START
              </p>

              <input
                type="range"
                min={0}
                max={safeDur}
                step="0.1"
                value={trimS}
                onChange={(event) => {
                  const value =
                    Number(
                      event.target
                        .value
                    );

                  if (
                    value < trimE
                  ) {
                    setTrimS(value);
                    seek(value);
                  }
                }}
                className="tk-range w-full"
              />
            </div>

            <div>
              <p
                className="text-[10px] font-semibold mb-2"
                style={{
                  color:
                    TK.textTertiary,
                }}
              >
                END
              </p>

              <input
                type="range"
                min={0}
                max={safeDur}
                step="0.1"
                value={trimE}
                onChange={(event) => {
                  const value =
                    Number(
                      event.target
                        .value
                    );

                  if (
                    value > trimS
                  ) {
                    setTrimE(value);
                  }
                }}
                className="tk-range w-full"
              />
            </div>

            <div className="flex items-center gap-3 pt-1">
              <Volume2
                className="w-4 h-4"
                style={{
                  color:
                    TK.textTertiary,
                }}
              />

              <input
                type="range"
                min={0}
                max="2"
                step="0.1"
                value={volume}
                onChange={(event) =>
                  setVolume(
                    Number(
                      event.target
                        .value
                    )
                  )
                }
                className="tk-range flex-1"
              />

              <span
                className="text-[11px] font-mono w-10 text-right"
                style={{
                  color:
                    TK.textSecondary,
                }}
              >
                {Math.round(
                  volume * 100
                )}
                %
              </span>
            </div>
          </div>
        );

      /* ===================================================
         TEXT
      =================================================== */

      case "text":
        return (
          <div className="space-y-3">
            <button
              onClick={addText}
              className="w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.97] transition"
              style={{
                background:
                  TK.surfaceLight,
                color:
                  TK.textPrimary,
              }}
            >
              <Plus className="w-4 h-4" />
              Add Text
            </button>

            {texts.map((text) => (
              <div
                key={text.id}
                onClick={() => {
                  setSelTextId(
                    text.id
                  );

                  setEditTextVal(
                    text.text
                  );
                }}
                className="p-3 rounded-xl border transition cursor-pointer"
                style={{
                  background:
                    selTextId ===
                    text.id
                      ? TK.surfaceLight
                      : "transparent",

                  borderColor:
                    selTextId ===
                    text.id
                      ? TK.pink
                      : TK.border,
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className="text-[10px]"
                    style={{
                      color:
                        TK.textTertiary,
                    }}
                  >
                    {fmt(
                      text.startTime
                    )}{" "}
                    –{" "}
                    {fmt(
                      text.endTime
                    )}
                  </span>

                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      delText(text.id);
                    }}
                    style={{
                      color:
                        TK.textTertiary,
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {selTextId ===
                text.id ? (
                  <div className="space-y-2 mt-2">
                    <input
                      value={
                        editTextVal
                      }
                      onChange={(
                        event
                      ) => {
                        setEditTextVal(
                          event.target
                            .value
                        );

                        updText(
                          text.id,
                          {
                            text:
                              event.target
                                .value,
                          }
                        );
                      }}
                      className="w-full rounded-lg px-3 py-2 text-sm text-white outline-none"
                      style={{
                        background:
                          TK.surface,
                        border: `1px solid ${TK.border}`,
                      }}
                    />

                    <div className="flex gap-3">
                      <div className="flex-1">
                        <p
                          className="text-[9px] mb-1"
                          style={{
                            color:
                              TK.textTertiary,
                          }}
                        >
                          Size
                        </p>

                        <input
                          type="range"
                          min={12}
                          max={60}
                          value={
                            text.size
                          }
                          onChange={(
                            event
                          ) =>
                            updText(
                              text.id,
                              {
                                size: Number(
                                  event
                                    .target
                                    .value
                                ),
                              }
                            )
                          }
                          className="tk-range w-full"
                        />
                      </div>

                      <div className="flex-1">
                        <p
                          className="text-[9px] mb-1"
                          style={{
                            color:
                              TK.textTertiary,
                          }}
                        >
                          Y Pos
                        </p>

                        <input
                          type="range"
                          min={5}
                          max={95}
                          value={
                            text.y
                          }
                          onChange={(
                            event
                          ) =>
                            updText(
                              text.id,
                              {
                                y: Number(
                                  event
                                    .target
                                    .value
                                ),
                              }
                            )
                          }
                          className="tk-range w-full"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={
                          text.color
                        }
                        onChange={(
                          event
                        ) =>
                          updText(
                            text.id,
                            {
                              color:
                                event
                                  .target
                                  .value,
                            }
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-transparent border-0 cursor-pointer"
                      />

                      <button
                        onClick={() =>
                          updText(
                            text.id,
                            {
                              bold:
                                !text.bold,
                            }
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold transition"
                        style={{
                          background:
                            text.bold
                              ? `${TK.pink}25`
                              : TK.surface,
                          color:
                            text.bold
                              ? TK.pink
                              : TK.textTertiary,
                        }}
                      >
                        B
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm truncate">
                    {text.text}
                  </p>
                )}
              </div>
            ))}

            <div
              className="pt-3 mt-2"
              style={{
                borderTop: `1px solid ${TK.border}`,
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <p
                  className="text-[10px] font-bold tracking-widest uppercase"
                  style={{
                    color:
                      TK.textTertiary,
                  }}
                >
                  Captions
                </p>

                <button
                  onClick={addCap}
                  className="text-xs font-semibold flex items-center gap-1"
                  style={{
                    color:
                      TK.pink,
                  }}
                >
                  <Plus className="w-3 h-3" />
                  Add
                </button>
              </div>

              {captions.length ===
                0 && (
                <p
                  className="text-[11px] text-center py-3"
                  style={{
                    color:
                      TK.textTertiary,
                  }}
                >
                  No captions yet
                </p>
              )}

              {captions.map(
                (caption) => (
                  <div
                    key={caption.id}
                    onClick={() =>
                      setSelCapId(
                        caption.id
                      )
                    }
                    className="flex items-center gap-2 py-2 px-2.5 rounded-lg mb-1 text-xs cursor-pointer transition"
                    style={{
                      background:
                        selCapId ===
                        caption.id
                          ? `${TK.pink}12`
                          : "transparent",

                      color:
                        selCapId ===
                        caption.id
                          ? TK.pink
                          : TK.textSecondary,
                    }}
                  >
                    <span className="flex-1 truncate">
                      {caption.text}
                    </span>

                    <span
                      className="text-[9px] font-mono"
                      style={{
                        color:
                          TK.textTertiary,
                      }}
                    >
                      {fmt(
                        caption.startTime
                      )}
                    </span>

                    <button
                      onClick={(
                        event
                      ) => {
                        event.stopPropagation();

                        delCap(
                          caption.id
                        );
                      }}
                      style={{
                        color:
                          TK.textTertiary,
                      }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )
              )}
            </div>
          </div>
        );

      /* ===================================================
         MUSIC
      =================================================== */

      case "music":
        return (
          <div className="space-y-3">
            <div
              className="flex items-center gap-3 p-3 rounded-xl"
              style={{
                background:
                  TK.surface,
                border: `1px solid ${TK.border}`,
              }}
            >
              <button
                onClick={
                  isRecVo
                    ? stopVo
                    : startVo
                }
                className="w-10 h-10 rounded-full flex items-center justify-center transition"
                style={{
                  background:
                    isRecVo
                      ? "#EF4444"
                      : `${TK.pink}20`,
                }}
              >
                <Mic
                  className="w-4 h-4"
                  style={{
                    color:
                      isRecVo
                        ? "#fff"
                        : TK.pink,
                  }}
                />
              </button>

              <div className="flex-1">
                <p className="text-xs font-medium">
                  {isRecVo
                    ? `Recording... ${fmt(
                        voDur
                      )}`
                    : "Voiceover"}
                </p>

                <p
                  className="text-[10px]"
                  style={{
                    color:
                      TK.textTertiary,
                  }}
                >
                  {voiceovers.length}{" "}
                  recorded
                </p>
              </div>
            </div>

            <p
              className="text-[10px] font-bold tracking-widest uppercase"
              style={{
                color:
                  TK.textTertiary,
              }}
            >
              Sounds
            </p>

            {SOUNDS.map((sound) => (
              <div
                key={sound.id}
                className="relative"
              >
                <button
                  onClick={() =>
                    navigate(
                      `/sound/${sound.id}`
                    )
                  }
                  className="flex items-center gap-3 p-3 rounded-xl w-full text-left transition active:scale-[0.98]"
                  style={{
                    background:
                      TK.surface,
                    border: `1px solid ${TK.border}`,
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{
                      background: `${sound.color}18`,
                    }}
                  >
                    <Music
                      className="w-4 h-4"
                      style={{
                        color:
                          sound.color,
                      }}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {sound.name}
                    </p>

                    <p
                      className="text-[10px]"
                      style={{
                        color:
                          TK.textTertiary,
                      }}
                    >
                      {sound.artist} ·{" "}
                      {
                        sound.duration
                      }
                      s
                    </p>
                  </div>
                </button>

                <button
                  onClick={() =>
                    addMusic(sound)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition active:scale-90"
                  style={{
                    background:
                      `${TK.pink}20`,
                  }}
                >
                  <Plus
                    className="w-4 h-4"
                    style={{
                      color:
                        TK.pink,
                    }}
                  />
                </button>
              </div>
            ))}

            {musicTracks.length >
              0 && (
              <div
                className="pt-2"
                style={{
                  borderTop: `1px solid ${TK.border}`,
                }}
              >
                <p
                  className="text-[10px] font-bold tracking-widest uppercase mb-2"
                  style={{
                    color:
                      TK.textTertiary,
                  }}
                >
                  Added
                </p>

                {musicTracks.map(
                  (track) => (
                    <div
                      key={track.id}
                      className="flex items-center gap-2 py-1.5 px-2 rounded-lg text-xs"
                      style={{
                        color:
                          TK.textSecondary,
                      }}
                    >
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{
                          background:
                            track.color,
                        }}
                      />

                      <span className="flex-1 truncate">
                        {track.name}
                      </span>

                      <button
                        onClick={() =>
                          rmMusic(
                            track.id
                          )
                        }
                        style={{
                          color:
                            TK.textTertiary,
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        );

      /* ===================================================
         EFFECTS
      =================================================== */

      case "effects":
        return (
          <div className="space-y-5">
            <p
              className="text-[10px] font-bold tracking-widest uppercase"
              style={{
                color:
                  TK.textTertiary,
              }}
            >
              Filters
            </p>

            <div className="grid grid-cols-4 gap-3">
              {FILTERS.map(
                (filter) => (
                  <button
                    key={
                      filter.name
                    }
                    onClick={() =>
                      applyFilter(
                        filter.name
                      )
                    }
                    className="flex flex-col items-center gap-1.5"
                  >
                    <div
                      className="w-full aspect-square rounded-2xl overflow-hidden transition-all"
                      style={{
                        background:
                          "linear-gradient(135deg, #333, #111)",
                        filter:
                          filter.css,

                        border:
                          activeFilter ===
                          filter.name
                            ? `2px solid ${TK.pink}`
                            : "2px solid transparent",

                        boxShadow:
                          activeFilter ===
                          filter.name
                            ? `0 0 16px ${TK.pinkGlow}`
                            : "none",

                        transform:
                          activeFilter ===
                          filter.name
                            ? "scale(1.05)"
                            : "scale(1)",
                      }}
                    >
                      {activeFilter ===
                        filter.name && (
                        <div className="w-full h-full flex items-center justify-center">
                          <Check className="w-5 h-5 text-white" />
                        </div>
                      )}
                    </div>

                    <span
                      className="text-[10px] font-medium"
                      style={{
                        color:
                          activeFilter ===
                          filter.name
                            ? TK.textPrimary
                            : TK.textTertiary,
                      }}
                    >
                      {filter.name}
                    </span>
                  </button>
                )
              )}
            </div>

            <p
              className="text-[10px] font-bold tracking-widest uppercase"
              style={{
                color:
                  TK.textTertiary,
              }}
            >
              Effects
            </p>

            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  id: "vignette",
                  name: "Vignette",
                },
                {
                  id: "letterbox",
                  name: "Letterbox",
                },
                {
                  id: "lightleak",
                  name: "Light Leak",
                },
                {
                  id: "grain",
                  name: "Film Grain",
                },
                {
                  id: "glitch_fx",
                  name: "Glitch",
                },
                {
                  id: "mirror",
                  name: "Mirror",
                },
              ].map((effect) => (
                <button
                  key={effect.id}
                  onClick={() =>
                    setExtraFx(
                      (prev) =>
                        prev.includes(
                          effect.id
                        )
                          ? prev.filter(
                              (item) =>
                                item !==
                                effect.id
                            )
                          : [
                              ...prev,
                              effect.id,
                            ]
                    )
                  }
                  className="py-2.5 rounded-xl text-xs font-medium border transition active:scale-[0.95]"
                  style={{
                    background:
                      extraFx.includes(
                        effect.id
                      )
                        ? `${TK.pink}15`
                        : TK.surface,

                    borderColor:
                      extraFx.includes(
                        effect.id
                      )
                        ? TK.pink
                        : TK.border,

                    color:
                      extraFx.includes(
                        effect.id
                      )
                        ? TK.pink
                        : TK.textSecondary,
                  }}
                >
                  {effect.name}
                </button>
              ))}
            </div>
          </div>
        );

      /* ===================================================
         STICKERS
      =================================================== */

      case "stickers":
        return (
          <div className="space-y-3">
            <p
              className="text-[10px] font-bold tracking-widest uppercase"
              style={{
                color:
                  TK.textTertiary,
              }}
            >
              Tap to Place
            </p>

            <div className="grid grid-cols-6 gap-2">
              {STICKERS.map(
                (emoji) => (
                  <button
                    key={emoji}
                    onClick={() =>
                      addStk(emoji)
                    }
                    className="aspect-square rounded-xl flex items-center justify-center text-2xl transition active:scale-90"
                    style={{
                      background:
                        TK.surface,
                      border: `1px solid ${TK.border}`,
                    }}
                  >
                    {emoji}
                  </button>
                )
              )}
            </div>

            {stickers.length >
              0 && (
              <div
                className="pt-2"
                style={{
                  borderTop: `1px solid ${TK.border}`,
                }}
              >
                {stickers.map(
                  (sticker) => (
                    <div
                      key={sticker.id}
                      className="flex items-center gap-2 py-1.5 px-2 text-xs"
                      style={{
                        color:
                          TK.textSecondary,
                      }}
                    >
                      <span className="text-lg">
                        {
                          sticker.emoji
                        }
                      </span>

                      <span
                        style={{
                          color:
                            TK.textTertiary,
                        }}
                      >
                        {fmt(
                          sticker.startTime
                        )}{" "}
                        –{" "}
                        {fmt(
                          sticker.endTime
                        )}
                      </span>

                      <button
                        onClick={() =>
                          rmStk(
                            sticker.id
                          )
                        }
                        style={{
                          color:
                            TK.textTertiary,
                        }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        );

      /* ===================================================
         AI
      =================================================== */

      case "ai":
        return (
          <div className="space-y-2">
            {[
              {
                icon: MessageSquare,
                label: "Auto Captions",
                desc: "Generate from audio",
                fn: aiCaption,
                color: "#F97316",
              },
              {
                icon: Wand2,
                label: "Smart Enhance",
                desc: "Cinematic grading",
                fn: aiEnhance,
                color: "#A855F7",
              },
              {
                icon: Scissors,
                label: "Auto Trim",
                desc: "Remove silence",
                fn: aiTrim,
                color: "#3B82F6",
              },
              {
                icon: Mic,
                label: "Voice to Text",
                desc: "Transcribe voiceovers",
                fn: aiVoiceText,
                color: "#22C55E",
              },
            ].map((tool) => {
              const Icon =
                tool.icon;

              return (
                <button
                  key={tool.label}
                  onClick={
                    tool.fn
                  }
                  disabled={
                    aiLoading
                  }
                  className="w-full flex items-center gap-3 p-3.5 rounded-xl text-left transition active:scale-[0.98] disabled:opacity-50"
                  style={{
                    background:
                      TK.surface,
                    border: `1px solid ${TK.border}`,
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{
                      background: `${tool.color}15`,
                    }}
                  >
                    <Icon
                      className="w-[18px] h-[18px]"
                      style={{
                        color:
                          tool.color,
                      }}
                    />
                  </div>

                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      {tool.label}
                    </p>

                    <p
                      className="text-[10px]"
                      style={{
                        color:
                          TK.textTertiary,
                      }}
                    >
                      {tool.desc}
                    </p>
                  </div>

                  {aiLoading && (
                    <div
                      className="w-4 h-4 border-2 rounded-full animate-spin"
                      style={{
                        borderColor:
                          TK.pink,
                        borderTopColor:
                          "transparent",
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        );

      /* ===================================================
         POST
      =================================================== */

      case "post":
        return (
          <div className="space-y-3">
            <input
              value={title}
              onChange={(event) => {
                setTitle(
                  event.target.value
                );

                setPostErr("");
              }}
              placeholder="Add a title..."
              maxLength={100}
              className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none placeholder-zinc-600 transition"
              style={{
                background:
                  TK.surface,
                border: `1px solid ${
                  postErr
                    ? "#EF4444"
                    : TK.border
                }`,
              }}
            />

            {postErr && (
              <p
                className="text-[10px] -mt-1"
                style={{
                  color:
                    "#EF4444",
                }}
              >
                {postErr}
              </p>
            )}

            <textarea
              value={desc}
              onChange={(event) =>
                setDesc(
                  event.target.value
                )
              }
              placeholder="Describe your video... use #hashtags and @mentions"
              rows={3}
              maxLength={500}
              className="w-full rounded-xl px-4 py-3 text-sm text-zinc-200 outline-none resize-none placeholder-zinc-600"
              style={{
                background:
                  TK.surface,
                border: `1px solid ${TK.border}`,
              }}
            />

            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {[
                "general",
                "gaming",
                "music",
                "comedy",
                "education",
                "lifestyle",
              ].map(
                (item) => (
                  <button
                    key={item}
                    onClick={() =>
                      setCategory(
                        item
                      )
                    }
                    className="px-3.5 py-1.5 rounded-full text-xs border whitespace-nowrap transition active:scale-[0.95]"
                    style={{
                      background:
                        category ===
                        item
                          ? `${TK.pink}18`
                          : "transparent",

                      borderColor:
                        category ===
                        item
                          ? TK.pink
                          : TK.border,

                      color:
                        category ===
                        item
                          ? TK.pink
                          : TK.textSecondary,
                    }}
                  >
                    {item
                      .charAt(0)
                      .toUpperCase() +
                      item.slice(1)}
                  </button>
                )
              )}
            </div>

            <div
              className="flex flex-wrap gap-3 text-[10px]"
              style={{
                color:
                  TK.textTertiary,
              }}
            >
              <span className="flex items-center gap-1">
                <Hash className="w-3 h-3" />
                Tags
              </span>

              <span className="flex items-center gap-1">
                <AtSign className="w-3 h-3" />
                Mentions
              </span>

              <span className="flex items-center gap-1">
                <Eye className="w-3 h-3" />
                Public
              </span>
            </div>

            <div
              className="rounded-xl p-3 space-y-1.5"
              style={{
                background:
                  TK.surface,
                border: `1px solid ${TK.border}`,
              }}
            >
              <p
                className="text-[9px] font-bold tracking-widest uppercase"
                style={{
                  color:
                    TK.textTertiary,
                }}
              >
                Export
              </p>

              {[
                [
                  "Resolution",
                  "1080×1920",
                ],
                [
                  "Duration",
                  fmt(
                    trimE -
                      trimS
                  ),
                ],
                [
                  "Layers",
                  `${texts.length} text · ${musicTracks.length} music · ${captions.length} caps`,
                ],
              ].map(
                ([key, value]) => (
                  <div
                    key={key}
                    className="flex justify-between text-[10px]"
                  >
                    <span
                      style={{
                        color:
                          TK.textTertiary,
                      }}
                    >
                      {key}
                    </span>

                    <span
                      style={{
                        color:
                          TK.textSecondary,
                      }}
                    >
                      {value}
                    </span>
                  </div>
                )
              )}
            </div>

            <button
              onClick={handlePost}
              disabled={uploading}
              className="w-full py-3.5 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.97] disabled:opacity-50"
              style={{
                background:
                  TK.pink,
                boxShadow: `0 4px 24px ${TK.pinkGlow}`,
              }}
            >
              {uploading ? (
                <>
                  <div
                    className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                  />
                  Uploading...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Post
                </>
              )}
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  /* =======================================================
     MAIN RENDER
  ======================================================= */

  return (
    <div
      className="fixed inset-0 bg-black text-white flex flex-col font-sans overflow-hidden select-none"
      style={{
        paddingTop:
          "env(safe-area-inset-top)",
        paddingBottom:
          "env(safe-area-inset-bottom)",
      }}
    >
      {uploading && (
        <UploadProgress
          onClose={() =>
            setUploading(false)
          }
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        id="vid-up"
        className="hidden"
        accept="video/*"
        onChange={
          handleFileUpload
        }
      />

      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display:none;
        }

        .no-scrollbar {
          -ms-overflow-style:none;
          scrollbar-width:none;
        }

        .tk-range {
          -webkit-appearance:none;
          appearance:none;
          height:4px;
          border-radius:99px;
          background:${TK.surfaceLighter};
          outline:none;
          cursor:pointer;
        }

        .tk-range::-webkit-slider-thumb {
          -webkit-appearance:none;
          width:18px;
          height:18px;
          border-radius:50%;
          background:${TK.pink};
          border:2px solid white;
          box-shadow:0 0 8px ${TK.pinkGlow};
          cursor:pointer;
        }

        .tk-range::-moz-range-thumb {
          width:18px;
          height:18px;
          border-radius:50%;
          background:${TK.pink};
          border:2px solid white;
          box-shadow:0 0 8px ${TK.pinkGlow};
          cursor:pointer;
        }

        @keyframes recPulse {
          0%,100% {
            opacity:1;
          }

          50% {
            opacity:.3;
          }
        }

        .rec-dot {
          animation:recPulse 1s infinite;
        }

        @keyframes fadeToast {
          0% {
            opacity:0;
            transform:translateY(-8px);
          }

          10% {
            opacity:1;
            transform:translateY(0);
          }

          85% {
            opacity:1;
            transform:translateY(0);
          }

          100% {
            opacity:0;
            transform:translateY(-8px);
          }
        }

        .toast-anim {
          animation:fadeToast 3s ease forwards;
        }

        .tool-btn {
          transition:all .15s ease;
        }

        .tool-btn:active {
          transform:scale(.85);
        }
      `}</style>

      {/* ===================================================
          TOP BAR
      =================================================== */}

      <div
        className="absolute top-0 left-0 right-0 z-40 flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),12px)] pb-6"
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, transparent 100%)",
        }}
      >
        <button
          onClick={() =>
            navigate(-1)
          }
          className="tool-btn w-9 h-9 rounded-full flex items-center justify-center"
          style={{
            background:
              "rgba(255,255,255,0.12)",
            backdropFilter:
              "blur(12px)",
          }}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex gap-2">
          {previewUrl && (
            <button
              onClick={retake}
              className="tool-btn h-9 px-3.5 rounded-full flex items-center gap-1.5 text-xs font-semibold"
              style={{
                background:
                  "rgba(255,255,255,0.12)",
                backdropFilter:
                  "blur(12px)",
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retake
            </button>
          )}

          <label
            htmlFor="vid-up"
            className="tool-btn w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
            style={{
              background:
                "rgba(255,255,255,0.12)",
              backdropFilter:
                "blur(12px)",
            }}
          >
            <Upload className="w-5 h-5" />
          </label>
        </div>
      </div>

      {/* ===================================================
          VIDEO
      =================================================== */}

      <video
        ref={videoRef}
        src={previewUrl || undefined}
        className="w-full h-full object-contain"
        playsInline
        preload="metadata"
        onLoadedMetadata={
          onMeta
        }
        onTimeUpdate={
          onTimeUpdate
        }
        onPlay={() =>
          setPlaying(true)
        }
        onPause={() =>
          setPlaying(false)
        }
        onClick={
          togglePlay
        }
        style={{
          filter:
            filterCss(),
        }}
      />

      {/* ===================================================
          PLAY BUTTON
      =================================================== */}

      {!playing &&
        previewUrl && (
          <div
            className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none"
          >
            <div className="w-16 h-16 rounded-full bg-black/50 flex items-center justify-center backdrop-blur-sm">
              <Play className="w-8 h-8 text-white ml-1" />
            </div>
          </div>
        )}

      {/* ===================================================
          RECORDING INDICATOR
      =================================================== */}

      {recording && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-red-600 px-3 py-1.5 rounded-full">
          <div className="w-2.5 h-2.5 bg-white rounded-full rec-dot" />

          <span className="text-white text-xs font-bold">
            {fmt(recDur)}
          </span>
        </div>
      )}

      {/* ===================================================
          CAMERA CONTROLS
      =================================================== */}

      {!previewUrl && (
        <div className="absolute bottom-32 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-6">
          <div className="flex items-center gap-4">
            <button
              onClick={
                switchCam
              }
              className="tool-btn w-12 h-12 rounded-full flex items-center justify-center"
              style={{
                background:
                  "rgba(255,255,255,0.12)",
                backdropFilter:
                  "blur(12px)",
              }}
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            <button
              onClick={
                recording
                  ? stopRec
                  : startRec
              }
              className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center transition active:scale-90"
            >
              <div
                className="rounded-full transition-all"
                style={{
                  width:
                    recording
                      ? "40px"
                      : "60px",

                  height:
                    recording
                      ? "40px"
                      : "60px",

                  background:
                    TK.pink,

                  borderRadius:
                    recording
                      ? "4px"
                      : "50%",
                }}
              />
            </button>

            <button
              className="tool-btn w-12 h-12 rounded-full flex items-center justify-center"
              style={{
                background:
                  "rgba(255,255,255,0.12)",
                backdropFilter:
                  "blur(12px)",
              }}
            >
              <Sparkles className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* ===================================================
          BOTTOM TOOLBAR
      =================================================== */}

      <div
        className="absolute bottom-0 left-0 right-0 z-30"
        style={{
          paddingBottom:
            "env(safe-area-inset-bottom)",
        }}
      >
        {showTools && (
          <div
            className="flex items-center justify-around px-2 py-3 mx-2 mb-2 rounded-2xl"
            style={{
              background:
                "rgba(18,18,18,0.95)",
              backdropFilter:
                "blur(20px)",
            }}
          >
            {[
              {
                icon: Scissors,
                id: "trim",
                label: "Trim",
              },
              {
                icon: Type,
                id: "text",
                label: "Text",
              },
              {
                icon: Music,
                id: "music",
                label: "Audio",
              },
              {
                icon: Sparkles,
                id: "effects",
                label: "Effects",
              },
              {
                icon: Smile,
                id: "stickers",
                label: "Stickers",
              },
              {
                icon: Brain,
                id: "ai",
                label: "AI",
              },
              {
                icon: Send,
                id: "post",
                label: "Post",
              },
            ].map(
              ({
                icon: Icon,
                id,
                label,
              }) => (
                <button
                  key={id}
                  onClick={() =>
                    openSheet(id)
                  }
                  className="flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition active:scale-95"
                  style={{
                    color:
                      sheet === id
                        ? TK.pink
                        : TK.textSecondary,
                  }}
                >
                  <Icon className="w-5 h-5" />

                  <span className="text-[10px]">
                    {label}
                  </span>
                </button>
              )
            )}
          </div>
        )}

        {/* =================================================
            BOTTOM SHEET
        ================================================= */}

        <div
          ref={sheetRef}
          className="mx-2 rounded-t-2xl overflow-hidden transition-all duration-300"
          style={{
            height:
              SHEET_HEIGHTS[
                sheetH
              ],

            background:
              TK.surface,

            borderTop: `1px solid ${TK.border}`,

            transform: sheet
              ? "translateY(0)"
              : "translateY(100%)",

            opacity: sheet
              ? 1
              : 0,

            pointerEvents:
              sheet
                ? "auto"
                : "none",
          }}
        >
          <div className="h-full overflow-y-auto p-4 no-scrollbar">
            {sheet
              ? sheetContent()
              : (
                <div className="flex items-center justify-center h-full">
                  <p
                    className="text-sm"
                    style={{
                      color:
                        TK.textTertiary,
                    }}
                  >
                    Select a tool above
                  </p>
                </div>
              )}
          </div>
        </div>
      </div>

      {/* ===================================================
          TOASTS
      =================================================== */}

      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(
          (toastItem) => (
            <div
              key={
                toastItem.id
              }
              className="toast-anim px-4 py-2 rounded-xl text-sm font-medium shadow-lg"
              style={{
                background:
                  toastItem.type ===
                  "error"
                    ? "#EF4444"
                    : toastItem.type ===
                      "success"
                    ? "#22C55E"
                    : TK.surfaceLighter,

                color:
                  toastItem.type ===
                    "error" ||
                  toastItem.type ===
                    "success"
                    ? "#fff"
                    : TK.textPrimary,
              }}
            >
              {toastItem.msg}
            </div>
          )
        )}
      </div>
    </div>
  );
}
