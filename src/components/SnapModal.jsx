
import PhotoEditor from "./PhotoEditor.jsx";
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

const BACKEND =
  "https://quick-production-b60d.up.railway.app";

const MAX_VIDEO_SECONDS = 60;
const MAX_MEDIA_BYTES = 100 * 1024 * 1024;
const HOLD_DELAY_MS = 200;

export default function SnapModal({
  isOpen,
  onClose,
  chatId,
  streak = 0,
  onSent,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const recordingStartedAtRef = useRef(null);

  const previewUrlRef = useRef("");
  const captureHoldTimerRef = useRef(null);
  const captureTriggeredRef = useRef(false);
  const capturePointerRef = useRef(null);
  const cancelledRecordingRef = useRef(false);
  const mountedRef = useRef(false);
  const cameraRequestRef = useRef(0);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [facingMode, setFacingMode] = useState("user");
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [maxZoom, setMaxZoom] = useState(1);

  const [mediaFile, setMediaFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [editingPhoto, setEditingPhoto] = useState(false);

  const [snapTimer, setSnapTimer] = useState(5);
  const [viewMode, setViewMode] = useState("once");
  const [selectedSound, setSelectedSound] = useState(null);
  const [isVideo, setIsVideo] = useState(false);

  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [isHoldingCapture, setIsHoldingCapture] = useState(false);

  // ============================================================
  // PREVIEW URL MANAGEMENT
  // ============================================================

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
  }, []);

  const setFilePreview = useCallback(
    (file) => {
      revokePreview();

      const url = URL.createObjectURL(file);
      previewUrlRef.current = url;

      setMediaFile(file);
      setPreviewUrl(url);
    },
    [revokePreview]
  );

  // ============================================================
  // RECORDING TIMER
  // ============================================================

  const stopRecordingTimer = useCallback(() => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }, []);

  const clearCaptureHold = useCallback(() => {
    if (captureHoldTimerRef.current) {
      clearTimeout(captureHoldTimerRef.current);
      captureHoldTimerRef.current = null;
    }
  }, []);

  // ============================================================
  // STOP CAMERA
  // ============================================================

  const stopCamera = useCallback(() => {
    cameraRequestRef.current += 1;
    stopRecordingTimer();

    const stream = streamRef.current;
    streamRef.current = null;

    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraReady(false);
    setFlashEnabled(false);
    setRecording(false);
    setRecordingSeconds(0);
  }, [stopRecordingTimer]);

  // ============================================================
  // VIDEO MIME TYPE
  // ============================================================

  const getSupportedVideoMimeType = useCallback(() => {
    if (typeof MediaRecorder === "undefined") {
      return "";
    }

    const types = [
      "video/mp4;codecs=h264,aac",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];

    for (const type of types) {
      try {
        if (MediaRecorder.isTypeSupported(type)) {
          return type;
        }
      } catch {}
    }

    return "";
  }, []);

  // ============================================================
  // START CAMERA
  // ============================================================

  const startCamera = useCallback(async () => {
    if (!isOpen || mediaFile) return;

    if (
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        "Camera access requires a supported browser and HTTPS."
      );
      return;
    }

    const requestId = ++cameraRequestRef.current;

    setCameraError("");
    setCameraReady(false);

    const previousStream = streamRef.current;
    streamRef.current = null;

    if (previousStream) {
      previousStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
    }

    try {
      const stream =
        await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            frameRate: { ideal: 30, max: 60 },
          },
        });

      // Ignore stale camera requests after close/switch.
      if (
        requestId !== cameraRequestRef.current ||
        !mountedRef.current ||
        !isOpen
      ) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      const track = stream.getVideoTracks()[0];

      try {
        const capabilities = track?.getCapabilities?.();

        if (capabilities?.zoom) {
          setZoom(capabilities.zoom.min ?? 1);
          setMaxZoom(Math.min(capabilities.zoom.max ?? 1, 5));
        } else {
          setZoom(1);
          setMaxZoom(1);
        }
      } catch {
        setZoom(1);
        setMaxZoom(1);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        videoRef.current.playsInline = true;

        try {
          await videoRef.current.play();
        } catch {}
      }

      if (requestId === cameraRequestRef.current) {
        setCameraReady(true);
      }
    } catch (error) {
      if (requestId !== cameraRequestRef.current) return;

      console.error("Snap camera error:", error);

      const messages = {
        NotAllowedError:
          "Camera permission was denied. Allow camera access in your browser settings.",
        NotFoundError:
          "No camera was found on this device.",
        NotReadableError:
          "The camera is already being used by another app.",
        OverconstrainedError:
          "The requested camera settings are not available.",
        SecurityError:
          "Camera access requires a secure HTTPS connection.",
      };

      setCameraError(
        messages[error?.name] ||
          "Unable to access the camera."
      );
      setCameraReady(false);
    }
  }, [isOpen, mediaFile, facingMode]);

  // ============================================================
  // CAMERA LIFECYCLE
  // ============================================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    if (!mediaFile) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [
    isOpen,
    facingMode,
    mediaFile,
    startCamera,
    stopCamera,
  ]);

  // ============================================================
  // ZOOM
  // ============================================================

  const applyZoom = useCallback(
    async (value) => {
      const track =
        streamRef.current?.getVideoTracks?.()[0];

      if (!track) return;

      const nextZoom = Math.max(
        1,
        Math.min(maxZoom || 1, value)
      );

      try {
        await track.applyConstraints({
          advanced: [{ zoom: nextZoom }],
        });

        setZoom(nextZoom);
      } catch {
        setCameraError("Zoom is not supported by this camera.");
      }
    },
    [maxZoom]
  );

  // ============================================================
  // FLASH
  // ============================================================

  const toggleFlash = async () => {
    const track =
      streamRef.current?.getVideoTracks?.()[0];

    if (!track) return;

    try {
      const capabilities = track.getCapabilities?.();

      if (!capabilities?.torch) {
        setCameraError(
          "Flash is not supported by this camera."
        );
        return;
      }

      const next = !flashEnabled;

      await track.applyConstraints({
        advanced: [{ torch: next }],
      });

      setFlashEnabled(next);
      setCameraError("");
    } catch {
      setCameraError("Could not change the flash setting.");
    }
  };

  // ============================================================
  // SWITCH CAMERA
  // ============================================================

  const switchCamera = () => {
    if (recording || sending) return;

    setFlashEnabled(false);
    setZoom(1);
    setFacingMode((current) =>
      current === "user" ? "environment" : "user"
    );
  };

  // ============================================================
  // TAKE PHOTO
  // ============================================================

  const takePhoto = useCallback(() => {
    if (
      !cameraReady ||
      !videoRef.current ||
      !canvasRef.current ||
      recording ||
      mediaFile
    ) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const width = video.videoWidth;
    const height = video.videoHeight;

    if (!width || !height) {
      setCameraError("Camera is not ready yet.");
      return;
    }

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d", {
      alpha: false,
    });

    if (!context) return;

    context.save();

    if (facingMode === "user") {
      context.translate(width, 0);
      context.scale(-1, 1);
    }

    context.drawImage(video, 0, 0, width, height);
    context.restore();

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError("Could not capture the photo.");
          return;
        }

        const file = new File(
          [blob],
          `snap-${Date.now()}.jpg`,
          {
            type: "image/jpeg",
            lastModified: Date.now(),
          }
        );

        stopCamera();
        setFilePreview(file);
        setIsVideo(false);
        setSendError("");
        setCameraError("");
      },
      "image/jpeg",
      0.96
    );
  }, [
    cameraReady,
    recording,
    mediaFile,
    facingMode,
    stopCamera,
    setFilePreview,
  ]);

  // ============================================================
  // START RECORDING
  // ============================================================

  const startRecording = useCallback(() => {
    if (
      !streamRef.current ||
      recording ||
      !cameraReady ||
      mediaFile
    ) {
      return;
    }

    if (typeof MediaRecorder === "undefined") {
      setCameraError(
        "Video recording is not supported on this device."
      );
      return;
    }

    const mimeType = getSupportedVideoMimeType();
    let recorder;

    try {
      recorder = mimeType
        ? new MediaRecorder(streamRef.current, {
            mimeType,
            videoBitsPerSecond: 5_000_000,
          })
        : new MediaRecorder(streamRef.current);
    } catch (error) {
      console.error("MediaRecorder creation failed:", error);
      setCameraError(
        "Video recording is not supported on this device."
      );
      return;
    }

    cancelledRecordingRef.current = false;
    recordedChunksRef.current = [];

    recorder.ondataavailable = (event) => {
      if (event.data?.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    recorder.onerror = (event) => {
      console.error("Snap recording error:", event);
      stopRecordingTimer();
      mediaRecorderRef.current = null;
      setRecording(false);
      setIsHoldingCapture(false);
      setCameraError("Something went wrong while recording.");
    };

    recorder.onstop = () => {
      stopRecordingTimer();

      const cancelled = cancelledRecordingRef.current;
      const chunks = recordedChunksRef.current;
      recordedChunksRef.current = [];

      if (mediaRecorderRef.current === recorder) {
        mediaRecorderRef.current = null;
      }

      setRecording(false);
      setRecordingSeconds(0);
      setIsHoldingCapture(false);

      if (cancelled || !chunks.length) return;

      const actualMime =
        recorder.mimeType ||
        chunks.find((chunk) => chunk.type)?.type ||
        "video/webm";

      const extension = actualMime.includes("mp4")
        ? "mp4"
        : "webm";

      const blob = new Blob(chunks, {
        type: actualMime,
      });

      if (!blob.size) {
        setCameraError("The recording was empty. Please try again.");
        return;
      }

      if (blob.size > MAX_MEDIA_BYTES) {
        setCameraError(
          "This video exceeds the 100 MB upload limit. Please record a shorter clip."
        );
        return;
      }

      const file = new File(
        [blob],
        `snap-${Date.now()}.${extension}`,
        {
          type: actualMime,
          lastModified: Date.now(),
        }
      );

      setFilePreview(file);
      setIsVideo(true);
      setSendError("");
    };

    try {
      recorder.start(250);
    } catch (error) {
      console.error("Failed to start recording:", error);
      setCameraError("Unable to start video recording.");
      return;
    }

    mediaRecorderRef.current = recorder;
    recordingStartedAtRef.current = Date.now();

    setRecording(true);
    setRecordingSeconds(0);
    setCameraError("");

    recordingTimerRef.current = setInterval(() => {
      const elapsed = Math.floor(
        (Date.now() - recordingStartedAtRef.current) / 1000
      );

      setRecordingSeconds(elapsed);

      if (elapsed >= MAX_VIDEO_SECONDS) {
        if (recorder.state === "recording") {
          recorder.stop();
        }
      }
    }, 250);
  }, [
    cameraReady,
    recording,
    mediaFile,
    getSupportedVideoMimeType,
    stopRecordingTimer,
    setFilePreview,
  ]);

  // ============================================================
  // STOP RECORDING
  // ============================================================

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;

    if (!recorder) return;

    stopRecordingTimer();

    try {
      if (recorder.state === "recording") {
        recorder.stop();
      }
    } catch (error) {
      console.warn("Could not stop recording:", error);
    }
  }, [stopRecordingTimer]);

  // ============================================================
  // TAP PHOTO / HOLD VIDEO
  // ============================================================

  const handleCapturePointerDown = (event) => {
    if (
      !cameraReady ||
      mediaFile ||
      sending ||
      recording
    ) {
      return;
    }

    event.preventDefault();

    capturePointerRef.current = event.pointerId;
    captureTriggeredRef.current = false;

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}

    setIsHoldingCapture(true);

    captureHoldTimerRef.current = setTimeout(() => {
      captureHoldTimerRef.current = null;
      captureTriggeredRef.current = true;
      startRecording();
    }, HOLD_DELAY_MS);
  };

  const handleCapturePointerUp = (event) => {
    event.preventDefault();

    if (
      capturePointerRef.current !== null &&
      event.pointerId !== capturePointerRef.current
    ) {
      return;
    }

    clearCaptureHold();
    capturePointerRef.current = null;
    setIsHoldingCapture(false);

    if (captureTriggeredRef.current) {
      captureTriggeredRef.current = false;
      stopRecording();
    } else if (
      cameraReady &&
      !mediaFile &&
      !sending
    ) {
      takePhoto();
    }
  };

  const handleCapturePointerCancel = () => {
    clearCaptureHold();
    capturePointerRef.current = null;
    setIsHoldingCapture(false);

    if (captureTriggeredRef.current) {
      captureTriggeredRef.current = false;
      stopRecording();
    }
  };

  // ============================================================
  // GALLERY
  // ============================================================

  const handleFileSelected = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (
      !file.type.startsWith("image/") &&
      !file.type.startsWith("video/")
    ) {
      setSendError("Please select an image or video.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_MEDIA_BYTES) {
      setSendError("Please choose a file smaller than 100 MB.");
      event.target.value = "";
      return;
    }

    cancelledRecordingRef.current = true;
    stopCamera();
    clearCaptureHold();
    revokePreview();

    setFilePreview(file);
    setIsVideo(file.type.startsWith("video/"));
    setCaption("");
    setSendError("");
    setCameraError("");
    setEditingPhoto(false);

    event.target.value = "";
  };

  // ============================================================
  // RETAKE
  // ============================================================

  const resetSnap = useCallback(() => {
    clearCaptureHold();
    captureTriggeredRef.current = false;
    capturePointerRef.current = null;
    cancelledRecordingRef.current = true;

    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {}
    }

    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];

    stopCamera();
    revokePreview();

    setMediaFile(null);
    setPreviewUrl("");
    setCaption("");
    setIsVideo(false);
    setSending(false);
    setSendError("");
    setCameraError("");
    setRecordingSeconds(0);
    setFlashEnabled(false);
    setZoom(1);
    setEditingPhoto(false);
  }, [
    clearCaptureHold,
    stopCamera,
    revokePreview,
  ]);

  // ============================================================
  // CLOSE
  // ============================================================

  const handleClose = useCallback(() => {
    clearCaptureHold();
    captureTriggeredRef.current = false;
    capturePointerRef.current = null;
    cancelledRecordingRef.current = true;

    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {}
    }

    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];

    stopCamera();
    revokePreview();

    setMediaFile(null);
    setPreviewUrl("");
    setCaption("");
    setSendError("");
    setCameraError("");
    setIsVideo(false);
    setEditingPhoto(false);
    setSnapTimer(5);
    setViewMode("once");
    setSelectedSound(null);
    setIsHoldingCapture(false);

    onClose?.();
  }, [
    clearCaptureHold,
    stopCamera,
    revokePreview,
    onClose,
  ]);

  // ============================================================
  // SEND SNAP
  // ============================================================

  const sendSnap = async () => {
    if (sending) return;

    if (!chatId) {
      setSendError("Chat ID is missing.");
      return;
    }

    if (!mediaFile) {
      setSendError("Take a photo or video first.");
      return;
    }

    if (mediaFile.size > MAX_MEDIA_BYTES) {
      setSendError("This file exceeds the 100 MB upload limit.");
      return;
    }

    const token = localStorage.getItem("mintza_token");

    if (!token) {
      setSendError("You are not logged in. Please log in again.");
      return;
    }

    try {
      setSending(true);
      setSendError("");

      const formData = new FormData();

      formData.append("media", mediaFile, mediaFile.name);
      formData.append("chatId", String(chatId));
      formData.append("type", isVideo ? "video" : "image");

      if (caption.trim()) {
        formData.append("caption", caption.trim());
      }

      formData.append(
        "timer",
        snapTimer == null ? "0" : String(snapTimer)
      );

      formData.append("viewMode", viewMode);

      if (selectedSound) {
        formData.append("soundId", selectedSound.id);
        formData.append("soundName", selectedSound.name);
        formData.append("soundArtist", selectedSound.artist);
      }

      const response = await fetch(
        `${BACKEND}/api/chats/${encodeURIComponent(chatId)}/snaps`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const text = await response.text();

      let data = {};

      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { message: text };
      }

      if (!response.ok) {
        throw new Error(
          data?.error ||
            data?.message ||
            `Failed to send Snap (${response.status})`
        );
      }

      onSent?.(data);
      handleClose();
    } catch (error) {
      console.error("Failed to send Snap:", error);

      setSendError(
        error?.message || "Failed to send Snap."
      );
    } finally {
      setSending(false);
    }
  };

  // ============================================================
  // UNMOUNT CLEANUP
  // ============================================================

  useEffect(() => {
    return () => {
      clearCaptureHold();
      stopCamera();
      revokePreview();

      cancelledRecordingRef.current = true;

      const recorder = mediaRecorderRef.current;

      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {}
      }

      mediaRecorderRef.current = null;
      recordedChunksRef.current = [];
    };
  }, [
    clearCaptureHold,
    stopCamera,
    revokePreview,
  ]);

  // ============================================================
  // DON'T RENDER
  // ============================================================

  if (!isOpen) return null;

  const formattedSeconds = String(
    recordingSeconds
  ).padStart(2, "0");

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div
      className="fixed inset-0 z-[9999] bg-[#05080b] text-white overflow-hidden select-none"
      style={{ touchAction: "none" }}
    >
      <div className="absolute inset-0 bg-[#05080b]">
        {previewUrl ? (
          isVideo ? (
            <video
              src={previewUrl}
              className="w-full h-full object-contain"
              autoPlay
              muted
              loop
              playsInline
              controls
            />
          ) : (
            <img
              src={previewUrl}
              alt="Snap preview"
              className="w-full h-full object-contain"
            />
          )
        ) : (
          <>
            <video
              ref={videoRef}
              muted
              playsInline
              autoPlay
              className={`w-full h-full object-cover ${
                facingMode === "user" ? "scale-x-[-1]" : ""
              }`}
            />

            <canvas ref={canvasRef} className="hidden" />
          </>
        )}

        <div className="absolute inset-x-0 top-0 h-48 pointer-events-none bg-gradient-to-b from-black/70 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 h-72 pointer-events-none bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      </div>

      {/* TOP CONTROLS */}

      <div
        className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4"
        style={{
          paddingTop: "calc(env(safe-area-inset-top) + 14px)",
        }}
      >
        <button
          type="button"
          onClick={handleClose}
          disabled={sending}
          className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-xl border border-white/15 flex items-center justify-center text-3xl font-light active:scale-90 transition-transform hover:bg-black/65 disabled:opacity-50"
          aria-label="Close"
        >
          ×
        </button>

        {streak > 0 && (
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#101b1b]/85 backdrop-blur-xl border border-orange-300/25 shadow-lg shadow-black/20">
            <span className="text-lg">🔥</span>
            <span className="font-bold text-sm">{streak}</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          {!previewUrl && (
            <>
              <button
                type="button"
                onClick={toggleFlash}
                className={`w-11 h-11 rounded-full backdrop-blur-xl border border-white/10 flex items-center justify-center text-lg ${
                  flashEnabled
                    ? "bg-white text-black"
                    : "bg-black/35 text-white"
                }`}
                aria-label="Toggle flash"
              >
                ⚡
              </button>

              <button
                type="button"
                onClick={switchCamera}
                disabled={recording || sending}
                className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-xl border border-white/10 flex items-center justify-center text-xl disabled:opacity-30"
                aria-label="Switch camera"
              >
                ↻
              </button>
            </>
          )}

          {previewUrl && !isVideo && !editingPhoto && (
            <button
              type="button"
              onClick={() => setEditingPhoto(true)}
              className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-xl border border-white/15 flex items-center justify-center text-lg"
              aria-label="Edit photo"
            >
              ✎
            </button>
          )}
        </div>
      </div>

      {/* RECORDING INDICATOR */}

      {recording && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2 rounded-full bg-black/55 backdrop-blur-xl border border-white/10">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
          <span className="font-semibold text-sm tabular-nums">
            0:{formattedSeconds}
          </span>
          <span className="text-xs text-white/60">
            / {MAX_VIDEO_SECONDS}s
          </span>
        </div>
      )}

      {/* CAMERA ERROR */}

      {cameraError && !previewUrl && (
        <div className="absolute left-5 right-5 top-28 z-30">
          <div className="rounded-2xl bg-black/70 backdrop-blur-xl border border-red-400/30 p-4 text-sm text-red-200">
            {cameraError}
          </div>
        </div>
      )}

      {!previewUrl && !cameraReady && !cameraError && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="rounded-full bg-black/50 px-4 py-2 text-sm text-white/80">
            Starting camera…
          </div>
        </div>
      )}

      {/* ZOOM */}

      {!previewUrl && cameraReady && maxZoom > 1 && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-48 z-30">
          <div className="flex items-center gap-1 rounded-full bg-black/45 backdrop-blur-xl border border-white/10 p-1">
            {[1, 2, 3].map((level) => {
              if (level > maxZoom) return null;

              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => applyZoom(Math.min(level, maxZoom))}
                  className={`min-w-9 h-9 px-2 rounded-full text-xs font-bold ${
                    Math.abs(zoom - level) < 0.15
                      ? "bg-white text-black"
                      : "text-white"
                  }`}
                >
                  {level}×
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PREVIEW UI */}

      {previewUrl ? (
        <div
          className="absolute bottom-0 left-0 right-0 z-30 px-4"
          style={{
            paddingBottom: "calc(env(safe-area-inset-bottom) + 18px)",
          }}
        >
          <div className="mb-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => !isVideo && setEditingPhoto(true)}
              disabled={isVideo}
              className={`flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-xs font-bold ${
                isVideo ? "opacity-60" : ""
              }`}
            >
              <span>⏱</span>
              <span>{snapTimer == null ? "∞" : `${snapTimer}s`}</span>
            </button>

            <button
              type="button"
              onClick={() => !isVideo && setEditingPhoto(true)}
              disabled={isVideo}
              className={`flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-xs font-bold ${
                isVideo ? "opacity-60" : ""
              }`}
            >
              <span>{viewMode === "once" ? "1️⃣" : viewMode === "replay" ? "🔁" : "♾️"}</span>
              <span className="capitalize">{viewMode}</span>
            </button>

            {selectedSound && (
              <span className="rounded-full border border-[#00D6A0]/30 bg-[#00D6A0]/10 px-3 py-1.5 text-xs">
                🎵 {selectedSound.name}
              </span>
            )}
          </div>

          <div className="mb-3">
            <input
              type="text"
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={200}
              placeholder="Add a caption…"
              aria-label="Snap caption"
              className="w-full rounded-2xl bg-black/55 backdrop-blur-xl border border-white/15 px-4 py-3.5 text-white placeholder-white/55 outline-none focus:border-[#00D6A0]"
            />

            <div className="mt-1.5 flex justify-end px-1 text-[11px] text-white/55">
              {caption.length}/200
            </div>
          </div>

          {sendError && (
            <div className="mb-3 rounded-2xl bg-red-500/15 border border-red-500/20 px-4 py-3 text-sm text-red-200">
              {sendError}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetSnap}
              disabled={sending}
              className="shrink-0 rounded-2xl bg-white/10 border border-white/15 text-white px-5 py-4 font-bold text-sm disabled:opacity-50"
            >
              Retake
            </button>

            <button
              type="button"
              onClick={sendSnap}
              disabled={sending}
              className="flex-1 rounded-2xl bg-[#00D6A0] text-[#04110e] py-4 font-extrabold text-base shadow-xl disabled:opacity-50"
            >
              {sending
                ? "Sending…"
                : `Send${snapTimer == null ? "" : ` · ${snapTimer}s`}${streak > 0 ? " 🔥" : ""}`}
            </button>
          </div>
        </div>
      ) : (
        /* CAMERA CONTROLS */

        <div
          className="absolute bottom-0 left-0 right-0 z-30"
          style={{
            paddingBottom: "calc(env(safe-area-inset-bottom) + 18px)",
          }}
        >
          <div className="absolute left-5 bottom-5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-12 h-12 rounded-full bg-black/50 backdrop-blur-xl border border-white/15 flex items-center justify-center"
              aria-label="Open gallery"
            >
              <span className="text-xl">🖼️</span>
            </button>
          </div>

          <div className="flex flex-col items-center">
            <button
              type="button"
              disabled={!cameraReady || sending}
              onPointerDown={handleCapturePointerDown}
              onPointerUp={handleCapturePointerUp}
              onPointerCancel={handleCapturePointerCancel}
              onLostPointerCapture={handleCapturePointerCancel}
              onContextMenu={(event) => event.preventDefault()}
              className={`relative w-[82px] h-[82px] rounded-full border-[5px] border-white/95 flex items-center justify-center transition-transform disabled:opacity-40 ${
                recording ? "scale-105" : "active:scale-95"
              }`}
              style={{
                touchAction: "none",
                WebkitTouchCallout: "none",
              }}
              aria-label="Tap to take photo, hold to record video"
            >
              <div
                className={`rounded-full transition-all duration-150 ${
                  recording
                    ? "w-8 h-8 rounded-xl bg-red-500"
                    : "w-[68px] h-[68px] bg-white"
                }`}
              />

              {recording && (
                <svg
                  className="absolute inset-[-5px] w-[92px] h-[92px] -rotate-90 pointer-events-none"
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="46"
                    fill="none"
                    stroke="white"
                    strokeWidth="4"
                    strokeDasharray="289"
                    strokeDashoffset={
                      289 -
                      (recordingSeconds / MAX_VIDEO_SECONDS) * 289
                    }
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </button>

            <div className="mt-3 text-[11px] font-semibold tracking-wide text-white/75">
              Tap photo · Hold video
            </div>
          </div>
        </div>
      )}

      {/* PHOTO EDITOR */}

      {editingPhoto && previewUrl && !isVideo && (
        <PhotoEditor
          src={previewUrl}
          initialTimer={snapTimer}
          initialViewMode={viewMode}
          initialSound={selectedSound}
          onCancel={() => setEditingPhoto(false)}
          onDone={(blob, meta) => {
            if (!blob) return;

            const editedFile = new File(
              [blob],
              `mintza-snap-${Date.now()}.jpg`,
              {
                type: "image/jpeg",
                lastModified: Date.now(),
              }
            );

            if (editedFile.size > MAX_MEDIA_BYTES) {
              setSendError("Edited image exceeds the 100 MB limit.");
              return;
            }

            setFilePreview(editedFile);

            if (meta?.timer !== undefined) {
              setSnapTimer(meta.timer);
            }

            if (meta?.viewMode) {
              setViewMode(meta.viewMode);
            }

            if (meta && "sound" in meta) {
              setSelectedSound(meta.sound ?? null);
            }

            setEditingPhoto(false);
            setSendError("");
          }}
        />
      )}

      {/* GALLERY INPUT */}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        capture={undefined}
        className="hidden"
        onChange={handleFileSelected}
      />
    </div>
  );
}
