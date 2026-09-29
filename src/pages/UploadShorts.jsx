import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import ffmpeg, { fetchFile, loadFFmpeg } from "../utils/ffmpeg";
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

const FILTERS = [
  { name: "None", css: "", ff: {} },
  { name: "B&W", css: "grayscale(100%)", ff: { blackwhite: 1 } },
  { name: "Warm", css: "sepia(25%) saturate(140%)", ff: { warm: 0.4 } },
  {
    name: "Cool",
    css: "hue-rotate(15deg) saturate(85%) brightness(1.05)",
    ff: { cold: 0.4 },
  },
  {
    name: "Vintage",
    css: "sepia(45%) contrast(0.9)",
    ff: { vintage: 1 },
  },
  {
    name: "Dreamy",
    css: "brightness(1.15) contrast(0.85) blur(0.4px)",
    ff: {},
  },
  {
    name: "Pop",
    css: "contrast(1.4) saturate(1.5)",
    ff: { contrast: 1.4, saturation: 1.5 },
  },
  {
    name: "Neon",
    css: "hue-rotate(180deg) contrast(1.2) saturate(1.6)",
    ff: {},
  },
];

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

const SHEET_HEIGHTS = {
  mini: "12vh",
  half: "55vh",
  full: "88vh",
};

/* =========================================================
   HELPERS
========================================================= */

const getUploadUrl = () => {
  const base = String(BACKEND || "").replace(/\/+$/, "");

  if (!base) {
    return "/api/uploads";
  }

  return `${base}/api/uploads`;
};

/* =========================================================
   COMPONENT
========================================================= */

export default function UploadShorts() {
  const navigate = useNavigate();
  const location = useLocation();

  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const recTimerRef = useRef(null);

  const voRecorderRef = useRef(null);
  const voStreamRef = useRef(null);
  const voTimerRef = useRef(null);

  /* -------------------------------------------------------
     CORE
  ------------------------------------------------------- */

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);

  /* -------------------------------------------------------
     POST DATA
  ------------------------------------------------------- */

  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("general");

  /* -------------------------------------------------------
     EDIT
  ------------------------------------------------------- */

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

  /* -------------------------------------------------------
     OVERLAYS
  ------------------------------------------------------- */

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

  /* -------------------------------------------------------
     CAMERA
  ------------------------------------------------------- */

  const [camStream, setCamStream] = useState(null);
  const [recording, setRecording] = useState(false);
  const [recDur, setRecDur] = useState(0);
  const [facing, setFacing] = useState("user");

  /* -------------------------------------------------------
     UI
  ------------------------------------------------------- */

  const [sheet, setSheet] = useState(null);
  const [sheetH, setSheetH] = useState("mini");

  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [postErr, setPostErr] = useState("");

  const [toasts, setToasts] = useState([]);
  const [showTools, setShowTools] = useState(true);

  const safeDur = dur && isFinite(dur) && dur > 0 ? dur : 1;

  /* =========================================================
     TOAST
  ========================================================= */

  const toast = useCallback((msg, type = "info") => {
    const id = Date.now() + Math.random();

    setToasts((p) => [...p, { id, msg, type }]);

    setTimeout(() => {
      setToasts((p) => p.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  /* =========================================================
     AUTH
  ========================================================= */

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

  /* =========================================================
     PRESELECTED SOUND
  ========================================================= */

  useEffect(() => {
    const pre = location.state?.preselectedSound;

    if (pre) {
      addMusic(pre);

      setSheet("music");
      setSheetH("half");
      setShowTools(false);

      toast(`Pre-selected "${pre.name}"`, "info");

      navigate(location.pathname, {
        replace: true,
        state: {},
      });
    }
  }, [location.state]);

  /* =========================================================
     CAMERA
  ========================================================= */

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
      if (!navigator.mediaDevices?.getUserMedia) {
        toast("Camera is not supported by this browser", "error");
        return;
      }

      const s = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facing,
          width: { ideal: 1080 },
          height: { ideal: 1920 },
        },
        audio: true,
      });

      setCamStream(s);
      streamRef.current = s;
    } catch (err) {
      console.error("Camera error:", err);
      toast("Camera not available", "error");
    }
  };

  const stopCam = () => {
    streamRef.current?.getTracks?.().forEach((t) => t.stop());

    streamRef.current = null;
    setCamStream(null);
  };

  const switchCam = () => {
    const next = facing === "user" ? "environment" : "user";

    stopCam();
    setFacing(next);
  };

  /* =========================================================
     CAMERA STREAM -> VIDEO
  ========================================================= */

  useEffect(() => {
    const v = videoRef.current;

    if (!v) return;

    if (camStream && !previewUrl) {
      v.srcObject = camStream;
      v.muted = true;

      v.play().catch(() => {});
    } else if (previewUrl) {
      v.srcObject = null;
    }
  }, [camStream, previewUrl]);

  /* =========================================================
     RECORD VIDEO
  ========================================================= */

  const startRec = () => {
    if (!streamRef.current) {
      toast("Camera is not ready", "error");
      return;
    }

    let mimeType = "video/webm;codecs=vp9";

    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = "video/webm";
    }

    if (!MediaRecorder.isTypeSupported(mimeType)) {
      toast("Video recording is not supported", "error");
      return;
    }

    const chunks = [];

    try {
      const mr = new MediaRecorder(streamRef.current, {
        mimeType,
      });

      mr.ondataavailable = (e) => {
        if (e.data?.size > 0) {
          chunks.push(e.data);
        }
      };

      mr.onerror = (e) => {
        console.error("MediaRecorder error:", e);
        toast("Recording failed", "error");
      };

      mr.onstop = () => {
        const blob = new Blob(chunks, {
          type: mimeType,
        });

        if (!blob.size) {
          toast("Recording produced no video", "error");
          return;
        }

        setFile(blob);

        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);

        stopCam();

        setRecDur(0);

        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.onloadedmetadata = () => {
              const d = videoRef.current.duration;

              if (isFinite(d) && d > 0) {
                setDur(d);
                setTrimS(0);
                setTrimE(d);
              }
            };
          }
        }, 100);
      };

      mediaRecorderRef.current = mr;

      mr.start(250);

      setRecording(true);

      const st = Date.now();

      recTimerRef.current = setInterval(() => {
        setRecDur((Date.now() - st) / 1000);
      }, 100);
    } catch (err) {
      console.error("Could not start recording:", err);
      toast("Could not start recording", "error");
    }
  };

  const stopRec = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }

    setRecording(false);

    clearInterval(recTimerRef.current);
  };

  /* =========================================================
     VOICEOVER
  ========================================================= */

  const startVo = async () => {
    try {
      const vs = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      voStreamRef.current = vs;

      const chunks = [];

      const vr = new MediaRecorder(vs);

      vr.ondataavailable = (e) => {
        if (e.data?.size > 0) {
          chunks.push(e.data);
        }
      };

      vr.onstop = () => {
        const blob = new Blob(chunks, {
          type: "audio/webm",
        });

        const duration = voDur;

        setVoiceovers((p) => [
          ...p,
          {
            id: `vo-${Date.now()}`,
            name: `Voice ${p.length + 1}`,
            url: URL.createObjectURL(blob),
            blob,
            startTime: time,
            endTime: time + duration,
            volume: 1,
          },
        ]);

        toast("Voiceover added", "success");
      };

      voRecorderRef.current = vr;

      vr.start();

      setIsRecVo(true);
      setVoDur(0);

      const st = Date.now();

      voTimerRef.current = setInterval(() => {
        setVoDur((Date.now() - st) / 1000);
      }, 100);
    } catch (err) {
      console.error("Microphone error:", err);
      toast("Mic access denied", "error");
    }
  };

  const stopVo = () => {
    if (
      voRecorderRef.current &&
      voRecorderRef.current.state !== "inactive"
    ) {
      voRecorderRef.current.stop();
    }

    voStreamRef.current?.getTracks?.().forEach((t) => t.stop());

    voStreamRef.current = null;

    setIsRecVo(false);

    clearInterval(voTimerRef.current);
  };

  /* =========================================================
     FILTERS
  ========================================================= */

  const applyFilter = (name) => {
    setActiveFilter(name);

    const f = FILTERS.find((p) => p.name === name);

    const nf = {
      blur: 0,
      vintage: 0,
      blackwhite: 0,
      warm: 0,
      cold: 0,
      contrast: 1,
      saturation: 1,
      brightness: 1,
    };

    if (f?.ff) {
      Object.assign(nf, f.ff);
    }

    setFilters(nf);
  };

  const filterCss = () =>
    FILTERS.find((f) => f.name === activeFilter)?.css || "";

  /* =========================================================
     VIDEO FILE UPLOAD
  ========================================================= */

  const handleFileUpload = (e) => {
    const f = e.target.files?.[0];

    if (!f) return;

    if (!f.type.startsWith("video/")) {
      toast("Not a video file", "error");
      e.target.value = "";
      return;
    }

    if (f.size > 500 * 1024 * 1024) {
      toast("Maximum video size is 500MB", "error");
      e.target.value = "";
      return;
    }

    stopCam();

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const url = URL.createObjectURL(f);

    setFile(f);
    setPreviewUrl(url);
    setSuccess(false);
    setPostErr("");

    toast("Video loaded", "success");

    e.target.value = "";
  };

  /* =========================================================
     VIDEO METADATA
  ========================================================= */

  const onMeta = () => {
    if (!videoRef.current) return;

    const d = videoRef.current.duration;

    if (!isFinite(d) || d <= 0) {
      return;
    }

    setDur(d);
    setTrimS(0);
    setTrimE(d);
  };

  const onTimeUpdate = () => {
    if (videoRef.current) {
      setTime(videoRef.current.currentTime);
    }
  };

  const togglePlay = () => {
    if (!videoRef.current || !previewUrl) return;

    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  };

  const seek = (t) => {
    if (!videoRef.current) return;

    videoRef.current.currentTime = t;
    setTime(t);
  };

  /* =========================================================
     RETAKE
  ========================================================= */

  const retake = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setFile(null);
    setPreviewUrl(null);

    setDur(0);
    setTime(0);
    setTrimS(0);
    setTrimE(0);

    setActiveFilter("None");

    setTexts([]);
    setMusicTracks([]);
    setVoiceovers([]);
    setCaptions([]);
    setStickers([]);
    setExtraFx([]);

    setSheet(null);
    setSheetH("mini");

    setSuccess(false);
    setPostErr("");

    startCam();
  };

  /* =========================================================
     TEXT
  ========================================================= */

  const addText = () => {
    const id = `t-${Date.now()}`;

    setTexts((p) => [
      ...p,
      {
        id,
        text: "Tap to edit",
        startTime: time,
        endTime: Math.min(time + 3, safeDur),
        x: 50,
        y: 50,
        size: 22,
        color: "#fff",
        bold: true,
      },
    ]);

    setSelTextId(id);
    setEditTextVal("Tap to edit");

    toast("Text added", "success");
  };

  const updText = (id, u) => {
    setTexts((p) =>
      p.map((t) =>
        t.id === id
          ? {
              ...t,
              ...u,
            }
          : t
      )
    );
  };

  const delText = (id) => {
    setTexts((p) => p.filter((t) => t.id !== id));

    if (selTextId === id) {
      setSelTextId(null);
    }
  };

  /* =========================================================
     MUSIC
  ========================================================= */

  const addMusic = (s) => {
    if (musicTracks.length >= 3) {
      toast("Maximum 3 tracks", "error");
      return;
    }

    const id = `m-${Date.now()}`;

    setMusicTracks((p) => [
      ...p,
      {
        id,
        name: s.name,
        artist: s.artist,
        color: s.color,
        startTime: 0,
        endTime: Math.min(s.duration, safeDur),
        volume: 0.8,
      },
    ]);

    setSelMusId(id);

    toast(`Added "${s.name}"`, "success");
  };

  const rmMusic = (id) => {
    setMusicTracks((p) => p.filter((m) => m.id !== id));

    if (selMusId === id) {
      setSelMusId(null);
    }
  };

  /* =========================================================
     CAPTIONS
  ========================================================= */

  const addCap = () => {
    const id = `c-${Date.now()}`;

    setCaptions((p) => [
      ...p,
      {
        id,
        text: "Caption",
        startTime: time,
        endTime: Math.min(time + 2, safeDur),
      },
    ]);

    setSelCapId(id);

    toast("Caption added", "success");
  };

  const updCap = (id, u) => {
    setCaptions((p) =>
      p.map((c) =>
        c.id === id
          ? {
              ...c,
              ...u,
            }
          : c
      )
    );
  };

  const delCap = (id) => {
    setCaptions((p) => p.filter((c) => c.id !== id));

    if (selCapId === id) {
      setSelCapId(null);
    }
  };

  /* =========================================================
     STICKERS
  ========================================================= */

  const addStk = (emoji) => {
    const id = `s-${Date.now()}`;

    setStickers((p) => [
      ...p,
      {
        id,
        emoji,
        startTime: time,
        endTime: Math.min(time + 3, safeDur),
        x: 50,
        y: 50,
        scale: 1.5,
      },
    ]);

    setSelStkId(id);

    toast("Sticker placed", "success");
  };

  const rmStk = (id) => {
    setStickers((p) => p.filter((s) => s.id !== id));

    if (selStkId === id) {
      setSelStkId(null);
    }
  };

  /* =========================================================
     AI
  ========================================================= */

  const aiCaption = async () => {
    setAiLoading(true);

    toast("Analyzing audio...", "info");

    await new Promise((r) => setTimeout(r, 2500));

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

    const nc = [];

    let t = trimS;
    let i = 0;

    while (t < trimE - 1) {
      const d = 1.5 + Math.random();

      nc.push({
        id: `ai-${Date.now()}-${i}`,
        text: words[i % words.length],
        startTime: t,
        endTime: Math.min(t + d, trimE),
      });

      t += d + 0.3;
      i++;
    }

    setCaptions((p) => [...p, ...nc]);

    setAiLoading(false);

    setSheet("text");

    toast(`Generated ${nc.length} captions`, "success");
  };

  const aiEnhance = async () => {
    setAiLoading(true);

    toast("Enhancing video...", "info");

    await new Promise((r) => setTimeout(r, 1800));

    applyFilter("Pop");

    if (!extraFx.includes("vignette")) {
      setExtraFx((p) => [...p, "vignette"]);
    }

    setAiLoading(false);

    toast("Cinematic look applied", "success");
  };

  const aiTrim = async () => {
    setAiLoading(true);

    toast("Finding best moments...", "info");

    await new Promise((r) => setTimeout(r, 2000));

    setTrimS(Math.max(0, trimS + safeDur * 0.1));

    setTrimE(Math.min(safeDur, trimE - safeDur * 0.05));

    setAiLoading(false);

    toast("Silence trimmed", "success");
  };

  const aiVoiceText = async () => {
    if (!voiceovers.length) {
      toast("Record a voiceover first", "error");
      return;
    }

    setAiLoading(true);

    toast("Transcribing...", "info");

    await new Promise((r) => setTimeout(r, 2200));

    const nc = voiceovers.map((v, i) => ({
      id: `vt-${Date.now()}-${i}`,
      text: `[Voice ${i + 1}] Transcribed text`,
      startTime: v.startTime,
      endTime: v.endTime,
    }));

    setCaptions((p) => [...p, ...nc]);

    setAiLoading(false);

    setSheet("text");

    toast(`Transcribed ${voiceovers.length} track(s)`, "success");
  };

  /* =========================================================
     FFmpeg CLEANUP
  ========================================================= */

  const cleanupFFmpegFiles = async () => {
    const files = [
      "input.mp4",
      "output.mp4",
      "font.ttf",
    ];

    for (const name of files) {
      try {
        await ffmpeg.deleteFile(name);
      } catch {
        // File may not exist.
      }
    }
  };

  /* =========================================================
     POST / UPLOAD
  ========================================================= */

  const handlePost = async () => {
    if (uploading) {
      return;
    }

    if (!file) {
      toast("No video selected", "error");
      return;
    }

    if (!title.trim()) {
      setPostErr("Add a title to post");
      setSheet("post");
      setSheetH("half");
      return;
    }

    const uploadUrl = getUploadUrl();

    setPostErr("");
    setUploading(true);

    try {
      /* -----------------------------------------------------
         AUTH
      ----------------------------------------------------- */

      const headers = getAuthHeaders();

      console.log("========== SHORT UPLOAD ==========");
      console.log("Upload URL:", uploadUrl);
      console.log("Original file:", file.name || "recorded-video");
      console.log("Original type:", file.type);
      console.log("Original size:", file.size);

      toast("Loading processing engine...", "info");

      /* -----------------------------------------------------
         LOAD FFMPEG
      ----------------------------------------------------- */

      await loadFFmpeg();

      /* -----------------------------------------------------
         CLEAN OLD FILES
      ----------------------------------------------------- */

      await cleanupFFmpegFiles();

      /* -----------------------------------------------------
         LOAD FONT
      ----------------------------------------------------- */

      let hasFont = false;

      try {
        const fontRes = await fetch(
          "https://raw.githubusercontent.com/google/fonts/main/ofl/roboto/Roboto%5Bwdth%2Cwght%5D.ttf"
        );

        if (fontRes.ok) {
          const fontBuffer = await fontRes.arrayBuffer();

          await ffmpeg.writeFile(
            "font.ttf",
            new Uint8Array(fontBuffer)
          );

          hasFont = true;
        }
      } catch (fontErr) {
        console.warn(
          "Font loading skipped:",
          fontErr
        );
      }

      /* -----------------------------------------------------
         READ ORIGINAL VIDEO
      ----------------------------------------------------- */

      toast("Reading video...", "info");

      let inputData;

      try {
        inputData = await fetchFile(file);
      } catch (fetchErr) {
        console.warn(
          "fetchFile failed, using arrayBuffer:",
          fetchErr
        );

        if (!file.arrayBuffer) {
          throw new Error(
            "Browser could not read the selected video."
          );
        }

        const arrayBuffer = await file.arrayBuffer();

        inputData = new Uint8Array(arrayBuffer);
      }

      if (!inputData || inputData.length === 0) {
        throw new Error(
          "Could not read the selected video."
        );
      }

      await ffmpeg.writeFile(
        "input.mp4",
        inputData
      );

      /* -----------------------------------------------------
         BUILD FFMPEG COMMAND
      ----------------------------------------------------- */

      const cmd = [
        "-i",
        "input.mp4",
      ];

      /* -----------------------------------------------------
         TRIM
      ----------------------------------------------------- */

      if (trimE - trimS > 0.1) {
        cmd.push(
          "-ss",
          String(Math.max(0, trimS)),
          "-t",
          String(Math.max(0.1, trimE - trimS))
        );
      }

      const vf = [];

      /* -----------------------------------------------------
         COLOR
      ----------------------------------------------------- */

      const eqParts = [];

      if (filters.brightness !== 1) {
        eqParts.push(
          `brightness=${(
            filters.brightness - 1
          ).toFixed(2)}`
        );
      }

      if (filters.contrast !== 1) {
        eqParts.push(
          `contrast=${filters.contrast.toFixed(2)}`
        );
      }

      if (filters.saturation !== 1) {
        eqParts.push(
          `saturation=${filters.saturation.toFixed(2)}`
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
        vf.push("hue=s=0");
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

      /* -----------------------------------------------------
         EXTRA EFFECTS
      ----------------------------------------------------- */

      if (extraFx.includes("vignette")) {
        vf.push(
          "vignette=angle=PI/4:mode=forward"
        );
      }

      if (extraFx.includes("letterbox")) {
        vf.push(
          "pad=ih*9/16:ih:(ow-iw)/2:(oh-ih)/2:black"
        );
      }

      if (extraFx.includes("mirror")) {
        vf.push("hflip");
      }

      /* -----------------------------------------------------
         TEXT
      ----------------------------------------------------- */

      if (hasFont) {
        texts.forEach((t) => {
          const rs = Math.max(
            0,
            t.startTime - trimS
          );

          const re = Math.max(
            rs + 0.1,
            t.endTime - trimS
          );

          const px = Math.round(
            (t.x / 100) * 1080
          );

          const py = Math.round(
            (t.y / 100) * 1920
          );

          const fs = Math.round(
            t.size * 2.5
          );

          const esc = String(t.text || "")
            .replace(/\\/g, "\\\\")
            .replace(/'/g, "'\\''")
            .replace(/:/g, "\\:");

          vf.push(
            `drawtext=` +
              `fontfile=font.ttf:` +
              `text='${esc}':` +
              `x=${px}:` +
              `y=${py}:` +
              `fontsize=${fs}:` +
              `fontcolor=${String(
                t.color || "#fff"
              ).replace("#", "0x")}:` +
              `enable='between(t,${rs.toFixed(
                2
              )},${re.toFixed(2)})'`
          );
        });

        /* ---------------------------------------------------
           CAPTIONS
        --------------------------------------------------- */

        captions.forEach((c) => {
          const rs = Math.max(
            0,
            c.startTime - trimS
          );

          const re = Math.max(
            rs + 0.1,
            c.endTime - trimS
          );

          const esc = String(c.text || "")
            .replace(/\\/g, "\\\\")
            .replace(/'/g, "'\\''")
            .replace(/:/g, "\\:");

          vf.push(
            `drawtext=` +
              `fontfile=font.ttf:` +
              `text='${esc}':` +
              `x=(w-tw)/2:` +
              `y=h-180:` +
              `fontsize=56:` +
              `fontcolor=white:` +
              `borderw=3:` +
              `bordercolor=black:` +
              `enable='between(t,${rs.toFixed(
                2
              )},${re.toFixed(2)})'`
          );
        });
      }

      /* -----------------------------------------------------
         FORCE SHORTS RESOLUTION
      ----------------------------------------------------- */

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

      /* -----------------------------------------------------
         AUDIO
      ----------------------------------------------------- */

      if (volume !== 1) {
        cmd.push(
          "-af",
          `volume=${volume}`
        );
      }

      /* -----------------------------------------------------
         OUTPUT
      ----------------------------------------------------- */

      cmd.push(
        "-c:v",
        "libx264",

        "-preset",
        "veryfast",

        "-pix_fmt",
        "yuv420p",

        "-b:v",
        "5000k",

        "-r",
        "30",

        "-movflags",
        "+faststart",

        "-c:a",
        "aac",

        "-b:a",
        "128k",

        "output.mp4"
      );

      console.log(
        "FFmpeg command:",
        cmd.join(" ")
      );

      toast("Processing video...", "info");

      /* -----------------------------------------------------
         RUN FFMPEG
      ----------------------------------------------------- */

      await ffmpeg.exec(cmd);

      /* -----------------------------------------------------
         READ OUTPUT
      ----------------------------------------------------- */

      const outputData =
        await ffmpeg.readFile("output.mp4");

      if (
        !outputData ||
        outputData.length < 1000
      ) {
        throw new Error(
          "FFmpeg produced an invalid video."
        );
      }

      /*
       * Important:
       * Uint8Array.buffer can sometimes contain a larger
       * underlying ArrayBuffer. Use the exact byte range.
       */

      const outputBytes =
        outputData instanceof Uint8Array
          ? outputData
          : new Uint8Array(outputData);

      const outputBlob = new Blob(
        [
          outputBytes.slice(
            0,
            outputBytes.length
          ),
        ],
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
        "Processed video size:",
        outputBlob.size
      );

      /* -----------------------------------------------------
         BUILD FORM DATA
      ----------------------------------------------------- */

      const formData = new FormData();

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
       * These names match the fields you were already using.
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

      /* -----------------------------------------------------
         UPLOAD
      ----------------------------------------------------- */

      toast("Uploading short...", "info");

      console.log(
        "Uploading to:",
        uploadUrl
      );

      console.log(
        "FormData video size:",
        outputBlob.size
      );

      /*
       * DO NOT manually set Content-Type here.
       *
       * The browser/Axios must generate:
       *
       * multipart/form-data; boundary=...
       *
       * Setting Content-Type manually can break uploads.
       */

      const response = await axios.post(
        uploadUrl,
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

          validateStatus: (status) =>
            status >= 200 &&
            status < 300,
        }
      );

      console.log(
        "Upload successful:",
        response.data
      );

      /* -----------------------------------------------------
         CLEANUP
      ----------------------------------------------------- */

      await cleanupFFmpegFiles();

      setSuccess(true);

      toast(
        "Posted successfully!",
        "success"
      );
    } catch (err) {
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
        getUploadUrl()
      );

      console.error(
        "Error message:",
        err?.message
      );

      console.error(
        "Error code:",
        err?.code
      );

      console.error(
        "Status:",
        err?.response?.status
      );

      console.error(
        "Response:",
        err?.response?.data
      );

      console.error(
        "Response headers:",
        err?.response?.headers
      );

      console.error(
        "Request:",
        err?.request
      );

      /* -----------------------------------------------------
         EXTRACT BACKEND ERROR
      ----------------------------------------------------- */

      const status =
        err?.response?.status;

      const data =
        err?.response?.data;

      let backendError = "";

      if (typeof data === "string") {
        backendError = data;
      } else if (data) {
        backendError =
          data.error ||
          data.message ||
          data.detail ||
          "";
      }

      /* -----------------------------------------------------
         AUTH FAILURE
      ----------------------------------------------------- */

      if (
        status === 401 ||
        status === 403 ||
        backendError === "User not found."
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

      /* -----------------------------------------------------
         PAYLOAD / VALIDATION ERROR
      ----------------------------------------------------- */

      if (
        status === 400 ||
        status === 422
      ) {
        toast(
          backendError ||
            "The server rejected the video upload.",
          "error"
        );

        setPostErr(
          backendError ||
            "The server rejected the video upload."
        );

        return;
      }

      /* -----------------------------------------------------
         FILE TOO LARGE
      ----------------------------------------------------- */

      if (
        status === 413
      ) {
        toast(
          "Video is too large for the server.",
          "error"
        );

        return;
      }

      /* -----------------------------------------------------
         SERVER ERROR
      ----------------------------------------------------- */

      if (
        status >= 500
      ) {
        toast(
          backendError ||
            "The upload server encountered an error.",
          "error"
        );

        return;
      }

      /* -----------------------------------------------------
         NETWORK / CORS / SERVER OFFLINE
      ----------------------------------------------------- */

      if (
        !err.response
      ) {
        if (
          err.code ===
          "ECONNABORTED"
        ) {
          toast(
            "Upload timed out. Try a shorter or smaller video.",
            "error"
          );
        } else {
          toast(
            "Cannot connect to the upload server. Check your backend/API URL.",
            "error"
          );
        }

        return;
      }

      /* -----------------------------------------------------
         GENERIC
      ----------------------------------------------------- */

      toast(
        backendError ||
          err?.message ||
          "Video upload failed.",
        "error"
      );
    } finally {
      try {
        await cleanupFFmpegFiles();
      } catch {
        // Ignore cleanup errors.
      }

      setUploading(false);
    }
  };

  /* =========================================================
     FORMAT TIME
  ========================================================= */

  const fmt = (s) => {
    if (!s || !isFinite(s)) {
      return "0:00";
    }

    return `${Math.floor(
      s / 60
    )}:${String(
      Math.floor(s % 60)
    ).padStart(2, "0")}`;
  };

  /* =========================================================
     SHEETS
  ========================================================= */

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

  /* =========================================================
     SUCCESS PAGE
  ========================================================= */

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
            onClick={() => navigate("/")}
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

  /* =========================================================
     SHEET CONTENT
  ========================================================= */

  const sheetContent = () => {
    switch (sheet) {
      /* -----------------------------------------------------
         TRIM
      ----------------------------------------------------- */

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
                onChange={(e) => {
                  const v =
                    +e.target.value;

                  if (v < trimE) {
                    setTrimS(v);
                    seek(v);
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
                onChange={(e) => {
                  const v =
                    +e.target.value;

                  if (v > trimS) {
                    setTrimE(v);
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
                onChange={(e) =>
                  setVolume(
                    +e.target.value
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

      /* -----------------------------------------------------
         TEXT
      ----------------------------------------------------- */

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

            {texts.map((t) => (
              <div
                key={t.id}
                onClick={() => {
                  setSelTextId(t.id);
                  setEditTextVal(t.text);
                }}
                className="p-3 rounded-xl border transition cursor-pointer"
                style={{
                  background:
                    selTextId === t.id
                      ? TK.surfaceLight
                      : "transparent",

                  borderColor:
                    selTextId === t.id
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
                      t.startTime
                    )}{" "}
                    –{" "}
                    {fmt(t.endTime)}
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      delText(t.id);
                    }}
                    style={{
                      color:
                        TK.textTertiary,
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {selTextId === t.id ? (
                  <div className="space-y-2 mt-2">
                    <input
                      value={
                        editTextVal
                      }
                      onChange={(e) => {
                        setEditTextVal(
                          e.target.value
                        );

                        updText(
                          t.id,
                          {
                            text: e
                              .target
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
                          value={t.size}
                          onChange={(e) =>
                            updText(
                              t.id,
                              {
                                size:
                                  +e
                                    .target
                                    .value,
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
                          value={t.y}
                          onChange={(e) =>
                            updText(
                              t.id,
                              {
                                y:
                                  +e
                                    .target
                                    .value,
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
                        value={t.color}
                        onChange={(e) =>
                          updText(
                            t.id,
                            {
                              color:
                                e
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
                            t.id,
                            {
                              bold:
                                !t.bold,
                            }
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold transition"
                        style={{
                          background:
                            t.bold
                              ? `${TK.pink}25`
                              : TK.surface,
                          color:
                            t.bold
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
                    {t.text}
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

              {captions.length === 0 && (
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

              {captions.map((c) => (
                <div
                  key={c.id}
                  onClick={() =>
                    setSelCapId(c.id)
                  }
                  className="flex items-center gap-2 py-2 px-2.5 rounded-lg mb-1 text-xs cursor-pointer transition"
                  style={{
                    background:
                      selCapId === c.id
                        ? `${TK.pink}12`
                        : "transparent",

                    color:
                      selCapId === c.id
                        ? TK.pink
                        : TK.textSecondary,
                  }}
                >
                  <span className="flex-1 truncate">
                    {c.text}
                  </span>

                  <span
                    className="text-[9px] font-mono"
                    style={{
                      color:
                        TK.textTertiary,
                    }}
                  >
                    {fmt(
                      c.startTime
                    )}
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      delCap(c.id);
                    }}
                    style={{
                      color:
                        TK.textTertiary,
                    }}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        );

      /* -----------------------------------------------------
         MUSIC
      ----------------------------------------------------- */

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

            {SOUNDS.map((s) => (
              <div
                key={s.id}
                className="relative"
              >
                <button
                  onClick={() =>
                    navigate(
                      `/sound/${s.id}`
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
                      background: `${s.color}18`,
                    }}
                  >
                    <Music
                      className="w-4 h-4"
                      style={{
                        color:
                          s.color,
                      }}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {s.name}
                    </p>

                    <p
                      className="text-[10px]"
                      style={{
                        color:
                          TK.textTertiary,
                      }}
                    >
                      {s.artist} ·{" "}
                      {s.duration}s
                    </p>
                  </div>
                </button>

                <button
                  onClick={() =>
                    addMusic(s)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition active:scale-90"
                  style={{
                    background:
                      `${TK.pink}20`,
                  }}
                  title="Add to video"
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

            {musicTracks.length > 0 && (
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
                  (m) => (
                    <div
                      key={m.id}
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
                            m.color,
                        }}
                      />

                      <span className="flex-1 truncate">
                        {m.name}
                      </span>

                      <button
                        onClick={() =>
                          rmMusic(
                            m.id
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

      /* -----------------------------------------------------
         EFFECTS
      ----------------------------------------------------- */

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
              {FILTERS.map((f) => (
                <button
                  key={f.name}
                  onClick={() =>
                    applyFilter(
                      f.name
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
                        f.css,
                      border:
                        activeFilter ===
                        f.name
                          ? `2px solid ${TK.pink}`
                          : "2px solid transparent",

                      boxShadow:
                        activeFilter ===
                        f.name
                          ? `0 0 16px ${TK.pinkGlow}`
                          : "none",

                      transform:
                        activeFilter ===
                        f.name
                          ? "scale(1.05)"
                          : "scale(1)",
                    }}
                  >
                    <div className="w-full h-full flex items-center justify-center">
                      {activeFilter ===
                        f.name && (
                        <Check className="w-5 h-5 text-white drop-shadow" />
                      )}
                    </div>
                  </div>

                  <span
                    className="text-[10px] font-medium"
                    style={{
                      color:
                        activeFilter ===
                        f.name
                          ? TK.textPrimary
                          : TK.textTertiary,
                    }}
                  >
                    {f.name}
                  </span>
                </button>
              ))}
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
              ].map((fx) => (
                <button
                  key={fx.id}
                  onClick={() =>
                    setExtraFx(
                      (p) =>
                        p.includes(
                          fx.id
                        )
                          ? p.filter(
                              (e) =>
                                e !==
                                fx.id
                            )
                          : [
                              ...p,
                              fx.id,
                            ]
                    )
                  }
                  className="py-2.5 rounded-xl text-xs font-medium border transition active:scale-[0.95]"
                  style={{
                    background:
                      extraFx.includes(
                        fx.id
                      )
                        ? `${TK.pink}15`
                        : TK.surface,

                    borderColor:
                      extraFx.includes(
                        fx.id
                      )
                        ? TK.pink
                        : TK.border,

                    color:
                      extraFx.includes(
                        fx.id
                      )
                        ? TK.pink
                        : TK.textSecondary,
                  }}
                >
                  {fx.name}
                </button>
              ))}
            </div>
          </div>
        );

      /* -----------------------------------------------------
         STICKERS
      ----------------------------------------------------- */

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
              {STICKERS.map((e) => (
                <button
                  key={e}
                  onClick={() =>
                    addStk(e)
                  }
                  className="aspect-square rounded-xl flex items-center justify-center text-2xl transition active:scale-90"
                  style={{
                    background:
                      TK.surface,
                    border: `1px solid ${TK.border}`,
                  }}
                >
                  {e}
                </button>
              ))}
            </div>

            {stickers.length > 0 && (
              <div
                className="pt-2"
                style={{
                  borderTop: `1px solid ${TK.border}`,
                }}
              >
                {stickers.map(
                  (s) => (
                    <div
                      key={s.id}
                      className="flex items-center gap-2 py-1.5 px-2 text-xs"
                      style={{
                        color:
                          TK.textSecondary,
                      }}
                    >
                      <span className="text-lg">
                        {s.emoji}
                      </span>

                      <span
                        style={{
                          color:
                            TK.textTertiary,
                        }}
                      >
                        {fmt(
                          s.startTime
                        )}{" "}
                        –{" "}
                        {fmt(
                          s.endTime
                        )}
                      </span>

                      <button
                        onClick={() =>
                          rmStk(
                            s.id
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

      /* -----------------------------------------------------
         AI
      ----------------------------------------------------- */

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
            ].map((t) => (
              <button
                key={t.label}
                onClick={t.fn}
                disabled={aiLoading}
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
                    background:
                      `${t.color}15`,
                  }}
                >
                  <t.icon
                    className="w-[18px] h-[18px]"
                    style={{
                      color:
                        t.color,
                    }}
                  />
                </div>

                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {t.label}
                  </p>

                  <p
                    className="text-[10px]"
                    style={{
                      color:
                        TK.textTertiary,
                    }}
                  >
                    {t.desc}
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
            ))}
          </div>
        );

      /* -----------------------------------------------------
         POST
      ----------------------------------------------------- */

      case "post":
        return (
          <div className="space-y-3">
            <input
              value={title}
              onChange={(e) => {
                setTitle(
                  e.target.value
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
              onChange={(e) =>
                setDesc(
                  e.target.value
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
              ].map((c) => (
                <button
                  key={c}
                  onClick={() =>
                    setCategory(c)
                  }
                  className="px-3.5 py-1.5 rounded-full text-xs border whitespace-nowrap transition active:scale-[0.95]"
                  style={{
                    background:
                      category === c
                        ? `${TK.pink}18`
                        : "transparent",

                    borderColor:
                      category === c
                        ? TK.pink
                        : TK.border,

                    color:
                      category === c
                        ? TK.pink
                        : TK.textSecondary,
                  }}
                >
                  {c
                    .charAt(0)
                    .toUpperCase() +
                    c.slice(1)}
                </button>
              ))}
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
                ([k, v]) => (
                  <div
                    key={k}
                    className="flex justify-between text-[10px]"
                  >
                    <span
                      style={{
                        color:
                          TK.textTertiary,
                      }}
                    >
                      {k}
                    </span>

                    <span
                      style={{
                        color:
                          TK.textSecondary,
                      }}
                    >
                      {v}
                    </span>
                  </div>
                )
              )}
            </div>

            <button
              onClick={handlePost}
              disabled={
                uploading
              }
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

  /* =========================================================
     MAIN RENDER
  ========================================================= */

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
        type="file"
        id="vid-up"
        className="hidden"
        accept="video/*"
        onChange={
          handleFileUpload
        }
      />

      {/* =====================================================
          GLOBAL STYLES
      ===================================================== */}

      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }

        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }

        .tk-range {
          -webkit-appearance: none;
          appearance: none;
          height: 4px;
          border-radius: 99px;
          background: ${TK.surfaceLighter};
          outline: none;
          cursor: pointer;
        }

        .tk-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: ${TK.pink};
          border: 2px solid white;
          box-shadow: 0 0 8px ${TK.pinkGlow};
          cursor: pointer;
        }

        .tk-range::-moz-range-thumb {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: ${TK.pink};
          border: 2px solid white;
          box-shadow: 0 0 8px ${TK.pinkGlow};
          cursor: pointer;
        }

        @keyframes recPulse {
          0%, 100% {
            opacity: 1;
          }

          50% {
            opacity: .3;
          }
        }

        .rec-dot {
          animation: recPulse 1s infinite;
        }

        @keyframes fadeToast {
          0% {
            opacity: 0;
            transform: translateY(-8px);
          }

          10% {
            opacity: 1;
            transform: translateY(0);
          }

          85% {
            opacity: 1;
            transform: translateY(0);
          }

          100% {
            opacity: 0;
            transform: translateY(-8px);
          }
        }

        .toast-anim {
          animation: fadeToast 3s ease forwards;
        }

        .tool-btn {
          transition: all .15s ease;
        }

        .tool-btn:active {
          transform: scale(0.85);
        }
      `}</style>

      {/* =====================================================
          TOP BAR
      ===================================================== */}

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

      {/* =====================================================
          VIDEO
      ===================================================== */}

      <video
        ref={videoRef}
        src={previewUrl}
        className="w-full h-full object-contain"
        playsInline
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
        onClick={togglePlay}
        style={{
          filter: filterCss(),
        }}
      />

      {!playing && previewUrl && (
        <div
          className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none"
        >
          <div className="w-16 h-16 rounded-full bg-black/50 flex items-center justify-center backdrop-blur-sm">
            <Play className="w-8 h-8 text-white ml-1" />
          </div>
        </div>
      )}

      {/* =====================================================
          RECORDING INDICATOR
      ===================================================== */}

      {recording && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-red-600 px-3 py-1.5 rounded-full">
          <div className="w-2.5 h-2.5 bg-white rounded-full rec-dot" />

          <span className="text-white text-xs font-bold">
            {fmt(recDur)}
          </span>
        </div>
      )}

      {/* =====================================================
          CAMERA CONTROLS
      ===================================================== */}

      {!previewUrl && (
        <div className="absolute bottom-32 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-6">
          <div className="flex items-center gap-4">
            <button
              onClick={switchCam}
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

      {/* =====================================================
          BOTTOM TOOLBAR
      ===================================================== */}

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
          className="mx-2 rounded-t-2xl overflow-hidden transition-all duration-300"
          style={{
            height:
              SHEET_HEIGHTS[
                sheetH
              ],

            background:
              TK.surface,

            borderTop:
              `1px solid ${TK.border}`,

            transform: sheet
              ? "translateY(0)"
              : "translateY(100%)",

            opacity: sheet
              ? 1
              : 0,

            pointerEvents: sheet
              ? "auto"
              : "none",
          }}
        >
          <div className="h-full overflow-y-auto p-4 no-scrollbar">
            {sheet ? (
              sheetContent()
            ) : (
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

      {/* =====================================================
          TOASTS
      ===================================================== */}

      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="toast-anim px-4 py-2 rounded-xl text-sm font-medium shadow-lg"
            style={{
              background:
                t.type === "error"
                  ? "#EF4444"
                  : t.type ===
                    "success"
                  ? "#22C55E"
                  : TK.surfaceLighter,

              color:
                t.type === "error" ||
                t.type ===
                  "success"
                  ? "#fff"
                  : TK.textPrimary,
            }}
          >
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}
