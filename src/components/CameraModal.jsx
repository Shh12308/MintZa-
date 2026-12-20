
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import "./CameraModal.css";
import GifPicker from "./GifPicker.jsx";

const DEFAULT_RECIPIENTS = [];
const MAX_RECORDING_SECONDS = 60;
const HOLD_DELAY = 220;

const LENSES = [
  { id: "normal", name: "Normal", filter: "none" },
  { id: "warm", name: "Warm", filter: "sepia(0.2) saturate(1.25)" },
  { id: "cool", name: "Cool", filter: "saturate(0.8) hue-rotate(12deg)" },
  { id: "mono", name: "B&W", filter: "grayscale(1)" },
  { id: "vivid", name: "Vivid", filter: "saturate(1.65) contrast(1.08)" },
  { id: "dream", name: "Dream", filter: "brightness(1.08) saturate(1.2)" },
];

export default function CameraModal({
  isOpen = true,
  onClose,
  onCapture,
  chatId,
  recipients = DEFAULT_RECIPIENTS,
  streak = 0,
  onOpenGallery,
  onOpenGif,
  onVoiceCall,
  onVideoCall,
}) {
  const videoRef = useRef(null);
  const capturedVideoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const holdRef = useRef(false);
  const recordingRef = useRef(false);
  const holdTimerRef = useRef(null);
  const mountedRef = useRef(false);
  const flippingRef = useRef(false);
  const cameraRequestRef = useRef(0);
  const recordingStartRef = useRef(0);
  const recordingStartedRef = useRef(false);
  const mediaUrlRef = useRef(null);
  const torchEnabledRef = useRef(false);

  const [facingMode, setFacingMode] = useState("environment");
  const [media, setMedia] = useState(null);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [recordingProgress, setRecordingProgress] = useState(0);
  const [activeTool, setActiveTool] = useState("");
  const [caption, setCaption] = useState("");
  const [timer, setTimer] = useState(0);
  const [music, setMusic] = useState("");
  const [showSendSheet, setShowSendSheet] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [selectedIds, setSelectedIds] = useState(
    chatId != null ? [String(chatId)] : []
  );
  const [sending, setSending] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  const [activeLens, setActiveLens] = useState("normal");
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [countdown, setCountdown] = useState(null);

  const selectedFilter =
    LENSES.find((lens) => lens.id === activeLens)?.filter ?? "none";

  const releaseMediaUrl = useCallback(() => {
    if (mediaUrlRef.current) {
      URL.revokeObjectURL(mediaUrlRef.current);
      mediaUrlRef.current = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    cameraRequestRef.current += 1;

    const stream = streamRef.current;

    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Track may already be stopped.
        }
      });
    }

    streamRef.current = null;
    torchEnabledRef.current = false;
    setTorchEnabled(false);
    setTorchSupported(false);

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopRecording = useCallback(() => {
    holdRef.current = false;
    clearTimeout(holdTimerRef.current);

    const recorder = recorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        // Recorder may have stopped already.
      }
    }
  }, []);

  const startCamera = useCallback(async () => {
    const currentRequest = ++cameraRequestRef.current;

    try {
      setError("");

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access requires HTTPS or localhost.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      });

      if (
        !mountedRef.current ||
        !isOpen ||
        media ||
        currentRequest !== cameraRequestRef.current
      ) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      const track = stream.getVideoTracks()[0];
      const capabilities = track?.getCapabilities?.();

      setTorchSupported(Boolean(capabilities?.torch));

      const video = videoRef.current;

      if (video) {
        video.srcObject = stream;
        video.muted = true;
        video.playsInline = true;

        try {
          await video.play();
        } catch {
          // Browser may require another user interaction.
        }
      }
    } catch (err) {
      if (currentRequest !== cameraRequestRef.current) return;

      setError(
        err.name === "NotAllowedError"
          ? "Allow camera and microphone access to continue."
          : err.name === "NotFoundError"
            ? "No compatible camera was found."
            : err.message || "Unable to access the camera or microphone."
      );
    }
  }, [facingMode, isOpen, media]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      cameraRequestRef.current += 1;
      clearTimeout(holdTimerRef.current);

      const recorder = recorderRef.current;

      if (recorder && recorder.state !== "inactive") {
        recorder.ondataavailable = null;
        recorder.onstop = null;

        try {
          recorder.stop();
        } catch {
          // Already stopped.
        }
      }

      stopCamera();
      releaseMediaUrl();
    };
  }, [stopCamera, releaseMediaUrl]);

  useEffect(() => {
    if (!isOpen || media || showGifPicker) {
      stopCamera();
      return undefined;
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [isOpen, media, showGifPicker, facingMode, startCamera, stopCamera]);

  useEffect(() => {
    if (chatId == null) return;

    setSelectedIds((current) =>
      current.includes(String(chatId))
        ? current
        : [String(chatId), ...current]
    );
  }, [chatId]);

  useEffect(() => {
    if (!recording) return undefined;

    const interval = setInterval(() => {
      const seconds = Math.floor(
        (Date.now() - recordingStartRef.current) / 1000
      );

      setElapsed(seconds);
      setRecordingProgress(
        Math.min(100, (seconds / MAX_RECORDING_SECONDS) * 100)
      );

      if (seconds >= MAX_RECORDING_SECONDS) {
        stopRecording();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [recording, stopRecording]);

  function capturePhotoNow() {
    const video = videoRef.current;

    if (!video?.videoWidth || !video.videoHeight) {
      setError("Wait for the camera preview to load.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    if (!context) {
      setError("Could not capture this photo.");
      return;
    }

    context.save();

    if (facingMode === "user") {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }

    context.filter = selectedFilter;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    context.restore();

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);

    releaseMediaUrl();

    setMedia({
      type: "photo",
      data: dataUrl,
      url: dataUrl,
      mimeType: "image/jpeg",
    });

    setIsReplaying(false);
    setActiveTool("");
    setRecordingProgress(0);
    stopCamera();
  }

  function takePhoto() {
    if (timer > 0) {
      setCountdown(timer);
      return;
    }

    capturePhotoNow();
  }

  useEffect(() => {
    if (countdown == null) return undefined;

    if (countdown <= 0) {
      setCountdown(null);
      capturePhotoNow();
      return undefined;
    }

    const timeout = setTimeout(() => {
      setCountdown((value) =>
        value == null ? null : value - 1
      );
    }, 1000);

    return () => clearTimeout(timeout);
  }, [countdown]);

  function beginVideoRecording() {
    const stream = streamRef.current;

    if (
      !stream ||
      !stream.getVideoTracks().some(
        (track) => track.readyState === "live"
      ) ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Video recording is not supported on this device.");
      return;
    }

    try {
      const mimeType = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/mp4",
      ].find((type) => MediaRecorder.isTypeSupported(type));

      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined
      );

      chunksRef.current = [];
      recorderRef.current = recorder;
      recordingStartedRef.current = true;

      recorder.ondataavailable = (event) => {
        if (event.data?.size) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "video/webm",
        });

        if (blob.size && mountedRef.current) {
          releaseMediaUrl();

          const url = URL.createObjectURL(blob);
          mediaUrlRef.current = url;

          setMedia({
            type: "video",
            data: blob,
            url,
            mimeType: blob.type,
          });

          setIsReplaying(true);
          setActiveTool("");
        }

        setRecording(false);
        setElapsed(0);
        setRecordingProgress(0);
        recordingRef.current = false;
        recordingStartedRef.current = false;

        stopCamera();
      };

      recorder.start(250);

      recordingStartRef.current = Date.now();
      recordingRef.current = true;
      setRecording(true);
      setElapsed(0);
      setRecordingProgress(0);
    } catch {
      setError("Could not start video recording.");
    }
  }

  function handleShutterDown(event) {
    event.preventDefault();

    if (media || sending || error || countdown != null) return;

    holdRef.current = true;
    recordingStartedRef.current = false;

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture may not be supported.
    }

    holdTimerRef.current = setTimeout(() => {
      if (holdRef.current) {
        beginVideoRecording();
      }
    }, HOLD_DELAY);
  }

  function handleShutterUp(event) {
    event?.preventDefault?.();

    if (!holdRef.current && !recordingRef.current) return;

    const wasRecording = recordingRef.current;

    holdRef.current = false;
    clearTimeout(holdTimerRef.current);

    if (wasRecording) {
      stopRecording();
    } else if (!recordingStartedRef.current) {
      takePhoto();
    }
  }

  function flipCamera() {
    if (recordingRef.current || media || flippingRef.current) return;

    flippingRef.current = true;

    setFacingMode((current) =>
      current === "user" ? "environment" : "user"
    );

    setTimeout(() => {
      flippingRef.current = false;
    }, 350);
  }

  async function toggleTorch() {
    const track = streamRef.current
      ?.getVideoTracks()
      .find((item) => item.readyState === "live");

    if (!track) {
      setError("The camera is not ready.");
      return;
    }

    const capabilities = track.getCapabilities?.();

    if (!capabilities?.torch) {
      setError("Flash is not supported by this camera.");
      setTorchSupported(false);
      return;
    }

    try {
      const next = !torchEnabledRef.current;

      await track.applyConstraints({
        advanced: [{ torch: next }],
      });

      torchEnabledRef.current = next;
      setTorchEnabled(next);
      setTorchSupported(true);
      setError("");
    } catch {
      setError("Could not change the camera flash.");
    }
  }

  function openGifPicker() {
    if (onOpenGif) {
      onOpenGif();
      return;
    }

    setError("");
    setShowGifPicker(true);
  }

  function handleGifSelect(gif) {
    const url =
      gif?.images?.original?.url ||
      gif?.images?.original?.webp ||
      gif?.images?.fixed_width?.url ||
      gif?.images?.fixed_width?.webp ||
      gif?.images?.fixed_height?.url ||
      gif?.images?.fixed_height?.webp;

    if (!url) {
      setError("Unable to load this GIF. Please choose another one.");
      return;
    }

    releaseMediaUrl();

    setMedia({
      type: "gif",
      data: url,
      url,
      mimeType: "image/gif",
    });

    setShowGifPicker(false);
    setActiveTool("");
    setIsReplaying(false);
    setError("");
  }

  function discardMedia() {
    releaseMediaUrl();

    setMedia(null);
    setCaption("");
    setMusic("");
    setActiveTool("");
    setShowSendSheet(false);
    setError("");
    setIsReplaying(false);
    setCountdown(null);
    setRecordingProgress(0);
  }

  function closeCamera() {
    stopRecording();
    holdRef.current = false;
    clearTimeout(holdTimerRef.current);

    setShowGifPicker(false);
    discardMedia();
    stopCamera();
    onClose?.();
  }

  async function handleRecipientClick(person) {
    if (sending) return;

    const id = String(person.id);

    setSelectedIds([id]);
    await sendMedia([id]);
  }

  async function sendMedia(ids = selectedIds) {
    if (!media || !onCapture || !ids.length || sending) return;

    setSending(true);
    setError("");

    try {
      await onCapture(media.data, {
        type: media.type,
        mimeType: media.mimeType || "image/jpeg",
        chatId,
        recipientIds: ids,
        caption,
        music,
        timer,
      });

      releaseMediaUrl();
      setMedia(null);
      setShowSendSheet(false);
      onClose?.();
    } catch {
      setError("Could not send your snap. Please try again.");
    } finally {
      setSending(false);
    }
  }

  function handleReplayClick() {
    const video = capturedVideoRef.current;
    if (!video) return;

    video.currentTime = 0;

    video.play()
      .then(() => setIsReplaying(true))
      .catch(() => setIsReplaying(false));
  }

  function handleCapturedVideoEnded() {
    setIsReplaying(false);
  }

  if (!isOpen) return null;

  const recipientNames = recipients
    .filter((person) =>
      selectedIds.includes(String(person.id))
    )
    .map((person) => person.name);

  return (
    <div
      className="camera-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Camera"
    >
      {/* Live camera */}
      <video
        ref={videoRef}
        className={`camera-live ${
          facingMode === "user" ? "mirrored" : ""
        } ${media || showGifPicker ? "camera-hidden" : ""}`}
        autoPlay
        muted
        playsInline
      />

      {/* Captured photo or GIF */}
      {media && (media.type === "photo" || media.type === "gif") && (
        <img
          className="camera-captured"
          src={media.url}
          alt={media.type === "gif" ? "Selected GIF" : "Captured snap"}
        />
      )}

      {/* Captured video */}
      {media?.type === "video" && (
        <div
          className="camera-captured-wrap"
          onClick={handleReplayClick}
        >
          <video
            ref={capturedVideoRef}
            className="camera-captured"
            src={media.url}
            style={{ filter: selectedFilter }}
            autoPlay
            playsInline
            onEnded={handleCapturedVideoEnded}
            onClick={(event) => event.stopPropagation()}
          />

          {!isReplaying && (
            <button
              type="button"
              className="camera-replay-btn"
              aria-label="Replay video"
              onClick={handleReplayClick}
            >
              ▶
            </button>
          )}
        </div>
      )}

      <div className="camera-shade" />

      {/* Header */}
      <header className="camera-topbar">
        <button
          type="button"
          className="camera-icon-button"
          onClick={closeCamera}
          aria-label="Close camera"
        >
          ✕
        </button>

        <div className="camera-title">
          {streak > 0 ? `🔥 ${streak}` : "Camera"}

          {recording && (
            <span className="recording-label">
              <span className="recording-dot" />
              {elapsed}s
            </span>
          )}
        </div>

        <button
          type="button"
          className="camera-icon-button"
          onClick={flipCamera}
          disabled={!!media || recording || countdown != null}
          aria-label="Flip camera"
        >
          ↻
        </button>
      </header>

      {/* Quick actions */}
      {!media && !showGifPicker && (
        <div className="camera-quick-actions">
          <button
            type="button"
            className={`camera-quick-btn ${
              torchEnabled ? "is-active" : ""
            }`}
            onClick={toggleTorch}
            aria-label="Toggle camera torch"
            title={
              torchSupported
                ? "Toggle flash"
                : "Flash support depends on your camera"
            }
          >
            <span>{torchEnabled ? "⚡" : "ϟ"}</span>
            <small>Flash</small>
          </button>

          <button
            type="button"
            className="camera-quick-btn"
            onClick={openGifPicker}
            aria-label="Search GIFs"
          >
            <span>GIF</span>
            <small>GIF</small>
          </button>

          <button
            type="button"
            className="camera-quick-btn"
            onClick={() => onOpenGallery?.()}
            aria-label="Open gallery"
          >
            <span>▧</span>
            <small>Gallery</small>
          </button>
        </div>
      )}

      {/* Calls */}
      {!media && !showGifPicker && (onVoiceCall || onVideoCall) && (
        <div className="camera-call-rail">
          {onVoiceCall && (
            <button
              type="button"
              className="camera-call-btn"
              onClick={onVoiceCall}
              aria-label="Voice call"
            >
              📞
            </button>
          )}

          {onVideoCall && (
            <button
              type="button"
              className="camera-call-btn"
              onClick={onVideoCall}
              aria-label="Video call"
            >
              🎥
            </button>
          )}
        </div>
      )}

      {/* Errors */}
      {error && (
        <div className="camera-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* Countdown */}
      {countdown != null && (
        <div
          className="camera-countdown"
          aria-live="assertive"
          aria-label={`${countdown} seconds remaining`}
        >
          {countdown === 0 ? "📸" : countdown}
        </div>
      )}

      {/* Lens carousel */}
      {!media && !showGifPicker && (
        <div
          className="camera-lens-carousel"
          aria-label="Camera filters"
        >
          {LENSES.map((lens) => (
            <button
              type="button"
              key={lens.id}
              className={`camera-lens ${
                activeLens === lens.id ? "is-active" : ""
              }`}
              onClick={() => setActiveLens(lens.id)}
              aria-pressed={activeLens === lens.id}
              aria-label={`${lens.name} filter`}
            >
              <span
                className="camera-lens-preview"
                style={{ filter: lens.filter }}
              >
                {lens.id === "normal" ? "◉" : "✦"}
              </span>
              <small>{lens.name}</small>
            </button>
          ))}
        </div>
      )}

      {/* Editing tools */}
      {media && (
        <div className="camera-edit-tools">
          <button
            type="button"
            onClick={() =>
              setActiveTool(activeTool === "text" ? "" : "text")
            }
          >
            <span>T</span> Text
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveTool(activeTool === "music" ? "" : "music")
            }
          >
            <span>♫</span> Music
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveTool(activeTool === "timer" ? "" : "timer")
            }
          >
            <span>◷</span> Timer
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveTool(activeTool === "more" ? "" : "more")
            }
          >
            <span>⋯</span> More
          </button>
        </div>
      )}

      {media && caption && (
        <div className="camera-caption-preview">
          {caption}
        </div>
      )}

      {/* Editing panels */}
      {media && activeTool && (
        <div className="camera-tool-panel">
          <button
            type="button"
            className="camera-panel-close"
            onClick={() => setActiveTool("")}
            aria-label="Close editing tools"
          >
            ✕
          </button>

          {activeTool === "text" && (
            <>
              <h3>Add text</h3>
              <input
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                placeholder="Type something..."
                maxLength={150}
              />
            </>
          )}

          {activeTool === "music" && (
            <>
              <h3>Choose music</h3>
              <p className="camera-hint">
                Connect a music provider to add licensed tracks.
              </p>
              <select
                value={music}
                onChange={(event) => setMusic(event.target.value)}
              >
                <option value="">No music</option>
              </select>
            </>
          )}

          {activeTool === "timer" && (
            <>
              <h3>Photo timer</h3>
              <select
                value={timer}
                onChange={(event) =>
                  setTimer(Number(event.target.value))
                }
              >
                <option value={0}>No timer</option>
                <option value={3}>3 seconds</option>
                <option value={5}>5 seconds</option>
                <option value={10}>10 seconds</option>
              </select>
              <p className="camera-hint">
                The timer starts when you tap the shutter.
              </p>
            </>
          )}

          {activeTool === "more" && (
            <>
              <h3>More options</h3>
              <button
                type="button"
                className="camera-option"
                onClick={() =>
                  setCaption((value) => `${value} ✨`.trim())
                }
              >
                Add sparkle to caption
              </button>
              <button
                type="button"
                className="camera-option"
                onClick={() => setActiveTool("text")}
              >
                Edit text
              </button>
            </>
          )}
        </div>
      )}

      {/* Capture controls */}
      {!media && !showGifPicker && (
        <div className="camera-bottom">
          <button
            type="button"
            className="camera-gallery-button"
            onClick={() => onOpenGallery?.()}
            aria-label="Open Memories"
          >
            ▧
            <small>Memories</small>
          </button>

          <button
            type="button"
            className={`camera-shutter ${
              recording ? "is-recording" : ""
            }`}
            onPointerDown={handleShutterDown}
            onPointerUp={handleShutterUp}
            onPointerLeave={() => {
              if (holdRef.current) handleShutterUp();
            }}
            onPointerCancel={() => {
              if (holdRef.current) handleShutterUp();
            }}
            onLostPointerCapture={() => {
              if (holdRef.current) handleShutterUp();
            }}
            aria-label="Tap to take a photo or hold to record video"
            disabled={sending || countdown != null}
          >
            <svg
              className="camera-shutter-ring"
              viewBox="0 0 100 100"
              aria-hidden="true"
            >
              <circle
                className="camera-shutter-track"
                cx="50"
                cy="50"
                r="45"
              />
              <circle
                className="camera-shutter-progress"
                cx="50"
                cy="50"
                r="45"
                pathLength="100"
                style={{
                  "--progress": `${recordingProgress}%`,
                }}
              />
            </svg>

            <span className="camera-shutter-core" />
          </button>

          <button
            type="button"
            className="camera-flip-bottom"
            onClick={flipCamera}
            aria-label="Flip camera"
            disabled={recording}
          >
            ↻
            <small>Flip</small>
          </button>

          <p className="camera-shutter-hint">
            {recording
              ? "Release to stop"
              : "Tap for photo · Hold for video"}
          </p>
        </div>
      )}

      {/* Send bar */}
      {media && (
        <div className="camera-sendbar">
          <button
            type="button"
            className="camera-retake"
            onClick={discardMedia}
            disabled={sending}
          >
            Retake
          </button>

          <button
            type="button"
            className="camera-send-to"
            onClick={() => setShowSendSheet(true)}
            disabled={sending}
          >
            <span>
              {recipientNames.length
                ? recipientNames.join(", ")
                : "Send to..."}
            </span>
            <strong>Send to →</strong>
          </button>
        </div>
      )}

      {/* GIF picker */}
      {showGifPicker && (
        <GifPicker
          onClose={() => setShowGifPicker(false)}
          onSelect={handleGifSelect}
        />
      )}

      {/* Recipient sheet */}
      {showSendSheet && (
        <div
          className="camera-sheet-backdrop"
          onClick={() => {
            if (!sending) setShowSendSheet(false);
          }}
        >
          <section
            className="camera-send-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Send to friends"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="camera-sheet-handle" />

            <header>
              <button
                type="button"
                onClick={() => setShowSendSheet(false)}
                disabled={sending}
              >
                Cancel
              </button>
              <h3>Send To</h3>
              <span />
            </header>

            <p className="camera-hint camera-tap-hint">
              Tap a friend to send your snap.
            </p>

            {recipients.length === 0 ? (
              <p className="camera-hint">
                No recipients provided. Pass your users through the
                recipients prop to enable sending.
              </p>
            ) : (
              <div className="camera-recipient-list">
                {recipients.map((person) => {
                  const isSelected = selectedIds.includes(
                    String(person.id)
                  );

                  return (
                    <button
                      type="button"
                      key={person.id}
                      className={`camera-recipient ${
                        isSelected ? "is-selected" : ""
                      }`}
                      disabled={sending}
                      onClick={() => handleRecipientClick(person)}
                    >
                      <span className="camera-avatar">
                        {person.avatar ? (
                          <img src={person.avatar} alt="" />
                        ) : (
                          person.name?.charAt(0)?.toUpperCase() || "?"
                        )}
                      </span>

                      <span className="camera-recipient-name">
                        {person.name}
                      </span>

                      <span
                        className={`camera-check ${
                          isSelected ? "checked" : ""
                        }`}
                      >
                        {isSelected ? (sending ? "…" : "✓") : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
