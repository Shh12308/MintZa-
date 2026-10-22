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

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");

  const [facingMode, setFacingMode] = useState("user");

  const [flashEnabled, setFlashEnabled] =
    useState(false);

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

  const [recording, setRecording] =
    useState(false);

  const [recordingSeconds, setRecordingSeconds] =
    useState(0);

  const [sending, setSending] =
    useState(false);

  const [sendError, setSendError] =
    useState("");

  const [isHoldingCapture, setIsHoldingCapture] =
    useState(false);

  // ============================================================
  // CLEAN PREVIEW URL
  // ============================================================

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(
        previewUrlRef.current
      );

      previewUrlRef.current = "";
    }
  }, []);

  // ============================================================
  // STOP RECORDING TIMER
  // ============================================================

  const stopRecordingTimer = useCallback(() => {
    if (recordingTimerRef.current) {
      clearInterval(
        recordingTimerRef.current
      );

      recordingTimerRef.current = null;
    }
  }, []);

  // ============================================================
  // STOP CAMERA
  // ============================================================

  const stopCamera = useCallback(() => {
    stopRecordingTimer();

    if (mediaRecorderRef.current) {
      const recorder =
        mediaRecorderRef.current;

      try {
        if (
          recorder.state === "recording"
        ) {
          recorder.stop();
        }
      } catch {}

      mediaRecorderRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current
        .getTracks()
        .forEach((track) => {
          try {
            track.stop();
          } catch {}
        });

      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraReady(false);
    setRecording(false);
    setIsHoldingCapture(false);
    setRecordingSeconds(0);
  }, [stopRecordingTimer]);

  // ============================================================
  // GET BEST VIDEO MIME TYPE
  // ============================================================

  const getSupportedVideoMimeType =
    useCallback(() => {
      if (
        typeof MediaRecorder ===
        "undefined"
      ) {
        return "";
      }

      const types = [
        // iOS Safari / modern Safari
        "video/mp4;codecs=h264,aac",
        "video/mp4",

        // Chromium / Android
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ];

      for (const type of types) {
        try {
          if (
            MediaRecorder.isTypeSupported(
              type
            )
          ) {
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
    if (!isOpen || mediaFile) {
      return;
    }

    if (
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraError(
        "Camera access is not supported by this browser."
      );

      return;
    }

    setCameraError("");
    setCameraReady(false);

    try {
      stopCamera();

      const constraints = {
        audio: false,

        video: {
          facingMode: {
            ideal: facingMode,
          },

          width: {
            ideal: 2160,
            min: 720,
          },

          height: {
            ideal: 3840,
            min: 1280,
          },

          frameRate: {
            ideal: 30,
            max: 60,
          },
        },
      };

      const stream =
        await navigator.mediaDevices.getUserMedia(
          constraints
        );

      streamRef.current = stream;

      const track =
        stream.getVideoTracks()[0];

      // --------------------------------------------------
      // CAMERA CAPABILITIES
      // --------------------------------------------------

      if (track) {
        try {
          const capabilities =
            track.getCapabilities?.();

          if (
            capabilities?.zoom
          ) {
            const minimum =
              capabilities.zoom.min ??
              1;

            const maximum =
              capabilities.zoom.max ??
              1;

            setZoom(minimum);
            setMaxZoom(
              Math.min(maximum, 5)
            );
          } else {
            setZoom(1);
            setMaxZoom(1);
          }
        } catch {
          setZoom(1);
          setMaxZoom(1);
        }
      }

      // --------------------------------------------------
      // ATTACH VIDEO
      // --------------------------------------------------

      if (videoRef.current) {
        videoRef.current.srcObject =
          stream;

        videoRef.current.muted = true;
        videoRef.current.playsInline = true;

        try {
          await videoRef.current.play();
        } catch {}
      }

      setCameraReady(true);
    } catch (error) {
      console.error(
        "Snap camera error:",
        error
      );

      let message =
        "Unable to access the camera.";

      if (
        error?.name ===
        "NotAllowedError"
      ) {
        message =
          "Camera permission was denied. Allow camera access in your browser settings.";
      } else if (
        error?.name ===
        "NotFoundError"
      ) {
        message =
          "No camera was found on this device.";
      } else if (
        error?.name ===
        "NotReadableError"
      ) {
        message =
          "The camera is already being used by another app.";
      } else if (
        error?.name ===
        "OverconstrainedError"
      ) {
        message =
          "The requested camera settings are not available.";
      }

      setCameraError(message);
      setCameraReady(false);
    }
  }, [
    isOpen,
    mediaFile,
    facingMode,
    stopCamera,
  ]);

  // ============================================================
  // OPEN CAMERA
  // ============================================================

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    if (!mediaFile) {
      startCamera();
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
  // APPLY ZOOM
  // ============================================================

  const applyZoom = useCallback(
    async (value) => {
      const track =
        streamRef.current?.getVideoTracks?.()[0];

      if (!track) {
        return;
      }

      const nextZoom = Math.max(
        1,
        Math.min(
          maxZoom || 1,
          value
        )
      );

      try {
        await track.applyConstraints({
          advanced: [
            {
              zoom: nextZoom,
            },
          ],
        });

        setZoom(nextZoom);
      } catch {
        setZoom(nextZoom);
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

    if (!track) {
      return;
    }

    const capabilities =
      track.getCapabilities?.();

    if (!capabilities?.torch) {
      setCameraError(
        "Flash is not supported by this camera."
      );

      setTimeout(() => {
        setCameraError("");
      }, 2500);

      return;
    }

    const next =
      !flashEnabled;

    try {
      await track.applyConstraints({
        advanced: [
          {
            torch: next,
          },
        ],
      });

      setFlashEnabled(next);
    } catch (error) {
      console.error(
        "Flash error:",
        error
      );
    }
  };

  // ============================================================
  // SWITCH CAMERA
  // ============================================================

  const switchCamera = async () => {
    if (recording) {
      return;
    }

    setFlashEnabled(false);
    setZoom(1);

    setFacingMode(
      (current) =>
        current === "user"
          ? "environment"
          : "user"
    );
  };

  // ============================================================
  // TAKE HIGH QUALITY PHOTO
  // ============================================================

  const takePhoto = useCallback(() => {
    if (
      !cameraReady ||
      !videoRef.current ||
      !canvasRef.current ||
      recording
    ) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    const width =
      video.videoWidth;

    const height =
      video.videoHeight;

    if (!width || !height) {
      setCameraError(
        "Camera is not ready yet."
      );

      return;
    }

    canvas.width = width;
    canvas.height = height;

    const context =
      canvas.getContext("2d", {
        alpha: false,
      });

    if (!context) {
      return;
    }

    context.save();

    /*
     * Mirror only the front camera.
     */
    if (facingMode === "user") {
      context.translate(width, 0);
      context.scale(-1, 1);
    }

    context.drawImage(
      video,
      0,
      0,
      width,
      height
    );

    context.restore();

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError(
            "Could not capture the photo."
          );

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

        revokePreview();

        const url =
          URL.createObjectURL(file);

        previewUrlRef.current = url;

        stopCamera();

        setMediaFile(file);
        setPreviewUrl(url);
        setIsVideo(false);
        setSendError("");
      },
      "image/jpeg",
      0.96
    );
  }, [
    cameraReady,
    recording,
    facingMode,
    revokePreview,
    stopCamera,
  ]);

  // ============================================================
  // START VIDEO RECORDING
  // ============================================================

  const startRecording = useCallback(() => {
    if (
      !streamRef.current ||
      recording ||
      !cameraReady
    ) {
      return;
    }

    if (
      typeof MediaRecorder ===
      "undefined"
    ) {
      setCameraError(
        "Video recording is not supported on this device."
      );

      return;
    }

    const mimeType =
      getSupportedVideoMimeType();

    let recorder;

    try {
      recorder = mimeType
        ? new MediaRecorder(
            streamRef.current,
            {
              mimeType,
              videoBitsPerSecond:
                8_000_000,
            }
          )
        : new MediaRecorder(
            streamRef.current
          );
    } catch (error) {
      console.error(
        "MediaRecorder creation failed:",
        error
      );

      setCameraError(
        "Video recording is not supported on this device."
      );

      return;
    }

    recordedChunksRef.current = [];

    recorder.ondataavailable = (
      event
    ) => {
      if (
        event.data &&
        event.data.size > 0
      ) {
        recordedChunksRef.current.push(
          event.data
        );
      }
    };

    recorder.onerror = (event) => {
      console.error(
        "Snap recording error:",
        event
      );

      stopRecordingTimer();

      mediaRecorderRef.current = null;
      setRecording(false);
      setIsHoldingCapture(false);

      setCameraError(
        "Something went wrong while recording."
      );
    };

    recorder.onstop = () => {
      stopRecordingTimer();

      const chunks =
        recordedChunksRef.current;

      if (!chunks.length) {
        mediaRecorderRef.current =
          null;

        setRecording(false);
        setIsHoldingCapture(false);

        return;
      }

      const finalMimeType =
        recorder.mimeType ||
        mimeType ||
        "video/mp4";

      const blob = new Blob(
        chunks,
        {
          type: finalMimeType,
        }
      );

      const extension =
        finalMimeType.includes(
          "mp4"
        )
          ? "mp4"
          : "webm";

      const file = new File(
        [blob],
        `snap-${Date.now()}.${extension}`,
        {
          type: finalMimeType,
          lastModified: Date.now(),
        }
      );

      revokePreview();

      const url =
        URL.createObjectURL(file);

      previewUrlRef.current = url;

      setMediaFile(file);
      setPreviewUrl(url);
      setIsVideo(true);

      setRecording(false);
      setIsHoldingCapture(false);
      setRecordingSeconds(0);

      mediaRecorderRef.current =
        null;

      stopCamera();
    };

    try {
      recorder.start(250);
    } catch (error) {
      console.error(
        "Failed to start recording:",
        error
      );

      setCameraError(
        "Unable to start video recording."
      );

      return;
    }

    mediaRecorderRef.current =
      recorder;

    recordingStartedAtRef.current =
      Date.now();

    setRecording(true);
    setIsHoldingCapture(true);
    setRecordingSeconds(0);

    recordingTimerRef.current =
      setInterval(() => {
        const elapsed =
          Math.floor(
            (Date.now() -
              recordingStartedAtRef.current) /
              1000
          );

        setRecordingSeconds(
          elapsed
        );

        if (
          elapsed >=
          MAX_VIDEO_SECONDS
        ) {
          try {
            if (
              recorder.state ===
              "recording"
            ) {
              recorder.stop();
            }
          } catch {}
        }
      }, 250);
  }, [
    cameraReady,
    recording,
    getSupportedVideoMimeType,
    stopRecordingTimer,
    revokePreview,
    stopCamera,
  ]);

  // ============================================================
  // STOP RECORDING
  // ============================================================

  const stopRecording =
    useCallback(() => {
      const recorder =
        mediaRecorderRef.current;

      if (!recorder) {
        return;
      }

      try {
        if (
          recorder.state ===
          "recording"
        ) {
          recorder.stop();
        }
      } catch {}

      stopRecordingTimer();
    }, [stopRecordingTimer]);

  // ============================================================
  // HOLD TO RECORD
  // ============================================================

  const handleCapturePointerDown =
    (event) => {
      event.preventDefault();

      if (
        !cameraReady ||
        mediaFile ||
        sending
      ) {
        return;
      }

      setIsHoldingCapture(true);

      startRecording();
    };

  const handleCapturePointerUp =
    (event) => {
      event.preventDefault();

      if (recording) {
        stopRecording();
      }
    };

  // ============================================================
  // GALLERY
  // ============================================================

  const handleFileSelected = (
    event
  ) => {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    if (
      !file.type.startsWith(
        "image/"
      ) &&
      !file.type.startsWith(
        "video/"
      )
    ) {
      setSendError(
        "Please select an image or video."
      );

      event.target.value = "";
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setSendError(
        "That file is too large. Please choose a smaller photo or video."
      );

      event.target.value = "";
      return;
    }

    stopCamera();
    revokePreview();

    const url =
      URL.createObjectURL(file);

    previewUrlRef.current = url;

    setMediaFile(file);
    setPreviewUrl(url);

    setIsVideo(
      file.type.startsWith(
        "video/"
      )
    );

    setCaption("");
    setSendError("");

    event.target.value = "";
  };

  // ============================================================
  // RESET SNAP
  // ============================================================

  const resetSnap = async () => {
    stopCamera();
    revokePreview();

    setMediaFile(null);
    setPreviewUrl("");

    setCaption("");
    setIsVideo(false);

    setSending(false);
    setSendError("");

    setRecording(false);
    setRecordingSeconds(0);

    setFlashEnabled(false);
    setZoom(1);

    /*
     * Give React one tick before restarting
     * the camera.
     */
    setTimeout(() => {
      if (isOpen) {
        startCamera();
      }
    }, 50);
  };

  // ============================================================
  // CLOSE
  // ============================================================

  const handleClose = () => {
    stopRecording();
    stopCamera();
    revokePreview();

    setMediaFile(null);
    setPreviewUrl("");
    setCaption("");
    setSendError("");
    setIsVideo(false);

    setSnapTimer(5);
    setViewMode("once");
    setSelectedSound(null);
    setEditingPhoto(false);

    onClose?.();
  };

  // ============================================================
  // SEND SNAP
  // ============================================================

  const sendSnap = async () => {
    if (!chatId) {
      setSendError(
        "Chat ID is missing."
      );

      return;
    }

    if (!mediaFile) {
      setSendError(
        "Take a photo or video first."
      );

      return;
    }

    const token =
      localStorage.getItem(
        "mintza_token"
      );

    if (!token) {
      setSendError(
        "You are not logged in. Please log in again."
      );

      return;
    }

    try {
      setSending(true);
      setSendError("");

      const formData =
        new FormData();

      formData.append(
        "media",
        mediaFile,
        mediaFile.name
      );

      formData.append(
        "chatId",
        String(chatId)
      );

      formData.append(
        "type",
        isVideo
          ? "video"
          : "image"
      );

      if (caption.trim()) {
        formData.append(
          "caption",
          caption.trim()
        );
      }

      formData.append(
        "timer",
        snapTimer == null
          ? "0"
          : String(snapTimer)
      );

      formData.append(
        "viewMode",
        viewMode
      );

      if (selectedSound) {
        formData.append(
          "soundId",
          selectedSound.id
        );

        formData.append(
          "soundName",
          selectedSound.name
        );

        formData.append(
          "soundArtist",
          selectedSound.artist
        );
      }

      const response =
        await fetch(
          `${BACKEND}/api/chats/${encodeURIComponent(
            chatId
          )}/snaps`,
          {
            method: "POST",

            headers: {
              Authorization: `Bearer ${token}`,
            },

            body: formData,
          }
        );

      const text =
        await response.text();

      let data = {};

      try {
        data = text
          ? JSON.parse(text)
          : {};
      } catch {
        data = {
          message: text,
        };
      }

      if (!response.ok) {
        throw new Error(
          data?.error ||
            data?.message ||
            `Failed to send Snap (${response.status})`
        );
      }

      console.log(
        "✅ Snap sent:",
        data
      );

      onSent?.(data);

      handleClose();
    } catch (error) {
      console.error(
        "❌ Failed to send Snap:",
        error
      );

      setSendError(
        error?.message ||
          "Failed to send Snap."
      );
    } finally {
      setSending(false);
    }
  };

  // ============================================================
  // CLEANUP ON UNMOUNT
  // ============================================================

  useEffect(() => {
    return () => {
      stopCamera();
      revokePreview();
    };
  }, [
    stopCamera,
    revokePreview,
  ]);

  // ============================================================
  // DON'T RENDER
  // ============================================================

  if (!isOpen) {
    return null;
  }

  // ============================================================
  // FORMAT TIMER
  // ============================================================

  const formattedSeconds =
    String(recordingSeconds).padStart(
      2,
      "0"
    );

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div
      className="fixed inset-0 z-[9999] bg-[#05080b] text-white overflow-hidden select-none"
      style={{
        touchAction: "none",
      }}
    >
      {/* =====================================================
          CAMERA / PREVIEW
      ====================================================== */}

      <div className="absolute inset-0 bg-[#05080b]">
        {previewUrl ? (
          isVideo ? (
            <video
              src={previewUrl}
              className="w-full h-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              controls={false}
            />
          ) : (
            <img
              src={previewUrl}
              alt="Snap preview"
              className="w-full h-full object-cover"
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
                facingMode === "user"
                  ? "scale-x-[-1]"
                  : ""
              }`}
            />

            <canvas
              ref={canvasRef}
              className="hidden"
            />
          </>
        )}

        {/* TOP GRADIENT */}
        <div className="absolute inset-x-0 top-0 h-48 pointer-events-none bg-gradient-to-b from-black/70 to-transparent" />

        {/* BOTTOM GRADIENT */}
        <div className="absolute inset-x-0 bottom-0 h-72 pointer-events-none bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      </div>

      {/* =====================================================
          TOP CONTROLS
      ====================================================== */}

      <div
        className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4"
        style={{
          paddingTop:
            "calc(env(safe-area-inset-top) + 14px)",
        }}
      >
        {/* CLOSE */}

        <button
          type="button"
          onClick={handleClose}
          className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-xl border border-white/15 flex items-center justify-center text-3xl font-light active:scale-90 transition-transform hover:bg-black/65"
          aria-label="Close"
        >
          ×
        </button>

        {/* STREAK */}

        {streak > 0 && (
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#101b1b]/85 backdrop-blur-xl border border-orange-300/25 shadow-lg shadow-black/20">
            <span className="text-lg">
              🔥
            </span>

            <span className="font-bold text-sm">
              {streak}
            </span>
          </div>
        )}

        {/* RIGHT CONTROLS */}

        <div className="flex items-center gap-2">
          {!previewUrl && (
            <>
              {/* FLASH */}

              <button
                type="button"
                onClick={toggleFlash}
                className={`w-11 h-11 rounded-full backdrop-blur-xl border border-white/10 flex items-center justify-center text-lg active:scale-90 transition-all ${
                  flashEnabled
                    ? "bg-white text-black"
                    : "bg-black/35 text-white"
                }`}
                aria-label="Toggle flash"
              >
                ⚡
              </button>

              {/* SWITCH CAMERA */}

              <button
                type="button"
                onClick={
                  switchCamera
                }
                disabled={recording}
                className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-xl border border-white/10 flex items-center justify-center text-xl disabled:opacity-30 active:scale-90 transition-transform"
                aria-label="Switch camera"
              >
                ↻
              </button>
            </>
          )}

          {/* EDIT (preview mode, photos only) */}

          {previewUrl &&
            !isVideo &&
            !editingPhoto && (
              <button
                type="button"
                onClick={() => {
                  setEditingPhoto(
                    true
                  );
                  setSendError("");
                }}
                className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-xl border border-white/15 flex items-center justify-center text-lg active:scale-90 transition-transform hover:bg-black/65"
                aria-label="Edit photo"
              >
                ✎
              </button>
            )}
        </div>
      </div>

      {/* =====================================================
          RECORDING INDICATOR
      ====================================================== */}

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

      {/* =====================================================
          CAMERA ERROR
      ====================================================== */}

      {cameraError &&
        !previewUrl && (
          <div className="absolute left-5 right-5 top-28 z-30">
            <div className="rounded-2xl bg-black/70 backdrop-blur-xl border border-red-400/30 p-4 text-sm text-red-200">
              {cameraError}
            </div>
          </div>
        )}

      {/* =====================================================
          ZOOM
      ====================================================== */}

      {!previewUrl &&
        cameraReady &&
        maxZoom > 1 && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-48 z-30">
            <div className="flex items-center gap-1 rounded-full bg-black/45 backdrop-blur-xl border border-white/10 p-1">
              {[1, 2, 3].map(
                (level) => {
                  if (
                    level >
                    maxZoom
                  ) {
                    return null;
                  }

                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() =>
                        applyZoom(
                          Math.min(
                            level,
                            maxZoom
                          )
                        )
                      }
                      className={`min-w-9 h-9 px-2 rounded-full text-xs font-bold transition-all ${
                        Math.abs(
                          zoom -
                            level
                        ) <
                        0.15
                          ? "bg-white text-black"
                          : "text-white"
                      }`}
                    >
                      {level}×
                    </button>
                  );
                }
              )}
            </div>
          </div>
        )}

      {/* =====================================================
          PREVIEW UI
      ====================================================== */}

      {previewUrl ? (
        <div
          className="absolute bottom-0 left-0 right-0 z-30 px-4"
          style={{
            paddingBottom:
              "calc(env(safe-area-inset-bottom) + 18px)",
          }}
        >
          {/* SNAP SETTINGS BADGES */}

          <div className="mb-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!isVideo) {
                  setEditingPhoto(true);
                  setSendError("");
                }
              }}
              disabled={isVideo}
              className={`flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-xs font-bold backdrop-blur-xl transition ${
                isVideo ? "opacity-60" : "hover:bg-black/65 active:scale-95"
              }`}
              aria-label="Edit snap settings"
            >
              <span>⏱</span>
              <span>{snapTimer == null ? "∞" : `${snapTimer}s`}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isVideo) {
                  setEditingPhoto(true);
                  setSendError("");
                }
              }}
              disabled={isVideo}
              className={`flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-xs font-bold backdrop-blur-xl transition ${
                isVideo ? "opacity-60" : "hover:bg-black/65 active:scale-95"
              }`}
              aria-label="Edit view mode"
            >
              <span>{viewMode === "once" ? "1️⃣" : viewMode === "replay" ? "🔁" : "♾️"}</span>
              <span className="capitalize">{viewMode}</span>
            </button>

            {selectedSound && (
              <button
                type="button"
                onClick={() => {
                  if (!isVideo) {
                    setEditingPhoto(true);
                    setSendError("");
                  }
                }}
                disabled={isVideo}
                className={`flex items-center gap-1.5 rounded-full border border-[#00D6A0]/30 bg-[#00D6A0]/10 px-3 py-1.5 text-xs font-bold backdrop-blur-xl transition ${
                  isVideo ? "opacity-60" : "hover:bg-[#00D6A0]/20 active:scale-95"
                }`}
                aria-label="Edit sound"
              >
                <span>🎵</span>
                <span className="max-w-[100px] truncate">{selectedSound.name}</span>
              </button>
            )}

            {!isVideo && (
              <span className="ml-auto text-[10px] text-white/40">Tap to edit</span>
            )}
          </div>

          {/* CAPTION */}

          <div className="mb-3">
            <input
              type="text"
              value={caption}
              onChange={(event) =>
                setCaption(
                  event.target.value
                )
              }
              maxLength={200}
              placeholder="Add a caption…"
              aria-label="Snap caption"
              className="w-full rounded-2xl bg-black/55 backdrop-blur-xl border border-white/15 px-4 py-3.5 text-white placeholder-white/55 outline-none focus:border-[#00D6A0] focus:ring-2 focus:ring-[#00D6A0]/20"
            />
            <div className="mt-1.5 flex justify-end px-1 text-[11px] text-white/55">
              {caption.length}/200
            </div>
          </div>

          <div className="mb-3 flex items-center gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2 text-xs text-white/70">
            <span aria-hidden="true">🔒</span>
            <span>Send privately to this chat. Viewing and expiry rules depend on MintZa chat settings.</span>
          </div>

          {/* ERROR */}

          {sendError && (
            <div className="mb-3 rounded-2xl bg-red-500/15 backdrop-blur-xl border border-red-500/20 px-4 py-3 text-sm text-red-200">
              {sendError}
            </div>
          )}

          {/* RETAKE + SEND */}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetSnap}
              disabled={sending}
              className="shrink-0 rounded-2xl bg-white/10 border border-white/15 text-white px-5 py-4 font-bold text-sm active:scale-[0.98] transition-transform disabled:opacity-50 hover:bg-white/15"
            >
              Retake
            </button>

            <button
              type="button"
              onClick={sendSnap}
              disabled={sending}
              className="flex-1 rounded-2xl bg-[#00D6A0] text-[#04110e] py-4 font-extrabold text-base shadow-xl shadow-emerald-950/30 active:scale-[0.98] transition-transform disabled:opacity-50 hover:bg-[#20e6b4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              {sending
                ? "Sending…"
                : `Send${snapTimer == null ? "" : ` · ${snapTimer}s`}${streak > 0 ? " 🔥" : ""}`}
            </button>
          </div>
        </div>
      ) : (
        /* ===================================================
           CAMERA CONTROLS
        ==================================================== */

        <div
          className="absolute bottom-0 left-0 right-0 z-30"
          style={{
            paddingBottom:
              "calc(env(safe-area-inset-bottom) + 18px)",
          }}
        >
          {/* GALLERY */}

          <div className="absolute left-5 bottom-5">
            <button
              type="button"
              onClick={() =>
                fileInputRef.current?.click()
              }
              className="w-12 h-12 rounded-full bg-black/50 backdrop-blur-xl border border-white/15 flex items-center justify-center overflow-hidden active:scale-90 transition-transform hover:border-[#00D6A0]/60"
              aria-label="Open gallery"
            >
              <span className="text-xl">
                🖼️
              </span>
            </button>
          </div>

          {/* MAIN CAMERA BUTTON */}

          <div className="flex flex-col items-center">
            <button
              type="button"
              disabled={
                !cameraReady ||
                sending
              }
              onPointerDown={
                handleCapturePointerDown
              }
              onPointerUp={
                handleCapturePointerUp
              }
              onPointerCancel={
                handleCapturePointerUp
              }
              onPointerLeave={(event) => {
                /*
                 * Don't stop merely because
                 * the finger moves slightly.
                 */
                if (
                  event.buttons === 0 &&
                  recording
                ) {
                  stopRecording();
                }
              }}
              className={`relative w-[82px] h-[82px] rounded-full border-[5px] border-white/95 flex items-center justify-center transition-transform disabled:opacity-40 ${
                recording
                  ? "scale-105"
                  : "active:scale-95"
              }`}
              style={{
                WebkitTouchCallout:
                  "none",
              }}
              aria-label="Hold to record or tap for photo"
            >
              <div
                className={`rounded-full transition-all duration-150 ${
                  recording
                    ? "w-8 h-8 rounded-xl bg-red-500"
                    : isHoldingCapture
                    ? "w-14 h-14 bg-white"
                    : "w-[68px] h-[68px] bg-white"
                }`}
              />

              {recording && (
                <svg
                  className="absolute inset-[-5px] w-[92px] h-[92px] -rotate-90"
                  viewBox="0 0 100 100"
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
                      (recordingSeconds /
                        MAX_VIDEO_SECONDS) *
                        289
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
              { type: "image/jpeg", lastModified: Date.now() }
            );
            revokePreview();
            const nextUrl = URL.createObjectURL(editedFile);
            previewUrlRef.current = nextUrl;
            setMediaFile(editedFile);
            setPreviewUrl(nextUrl);
            if (meta?.timer !== undefined) setSnapTimer(meta.timer);
            if (meta?.viewMode) setViewMode(meta.viewMode);
            setSelectedSound(meta?.sound ?? null);
            setEditingPhoto(false);
            setSendError("");
          }}
        />
      )}

      {/* =====================================================
          HIDDEN FILE INPUT
      ====================================================== */}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={
          handleFileSelected
        }
      />
    </div>
  );
}