import React, { useCallback, useEffect, useRef, useState } from "react";
import "./CameraModal.css";

const DEFAULT_RECIPIENTS = [];

export default function CameraModal({
  isOpen = true,
  onClose,
  onCapture,
  chatId,
  recipients = DEFAULT_RECIPIENTS,
  streak = 0,
  // NEW: optional callbacks for Snapchat/Instagram-style quick actions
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
  const recordingStartedRef = useRef(false);
  const mountedRef = useRef(false);
  const flippingRef = useRef(false);

  const [facingMode, setFacingMode] = useState("environment");
  const [media, setMedia] = useState(null);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [activeTool, setActiveTool] = useState("");
  const [caption, setCaption] = useState("");
  const [timer, setTimer] = useState(0);
  const [music, setMusic] = useState("");
  const [showSendSheet, setShowSendSheet] = useState(false);
  const [selectedIds, setSelectedIds] = useState(
    chatId ? [String(chatId)] : []
  );
  const [sending, setSending] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  const [flash, setFlash] = useState(false);

  // -----------------------------------------------------------
  // STOP CAMERA — fully tears down the stream so a flip
  // does not leave a stale track that produces black bars.
  // -----------------------------------------------------------
  const stopCamera = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
    }
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
      videoRef.current.removeAttribute("src");
      try {
        videoRef.current.load();
      } catch {}
    }
  }, []);

  const stopRecording = useCallback(() => {
    holdRef.current = false;
    clearTimeout(holdTimerRef.current);

    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {}
    }
  }, []);

  // -----------------------------------------------------------
  // START CAMERA — requests a stream that matches the
  // viewport aspect ratio so we never letterbox.
  // -----------------------------------------------------------
  const startCamera = useCallback(async () => {
    try {
      setError("");
      stopCamera();

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access requires HTTPS or localhost.");
      }

      // Match the screen aspect ratio so the live preview fills
      // the viewport with object-fit: cover (no black bars).
      const vw = window.innerWidth || 360;
      const vh = window.innerHeight || 640;
      const isPortrait = vh >= vw;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: isPortrait ? vh : vw },
          height: { ideal: isPortrait ? vw : vh },
        },
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        video.muted = true;
        video.playsInline = true;
        try {
          await video.play();
        } catch {
          // Autoplay can throw on first user gesture — ignore,
          // the play button / shutter will resume it.
        }
      }
    } catch (err) {
      setError(
        err.name === "NotAllowedError"
          ? "Allow camera and microphone access to continue."
          : err.message || "Unable to access the camera or microphone."
      );
    }
  }, [facingMode, stopCamera]);

  // -----------------------------------------------------------
  // MOUNT / UNMOUNT
  // -----------------------------------------------------------
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimeout(holdTimerRef.current);

      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.ondataavailable = null;
        recorderRef.current.onstop = null;
        try {
          recorderRef.current.stop();
        } catch {}
      }

      stopCamera();
    };
  }, [stopCamera]);

  // -----------------------------------------------------------
  // (Re)start camera when opening or after discarding media.
  // The facingMode dep lets flips re-trigger this safely.
  // -----------------------------------------------------------
  useEffect(() => {
    if (isOpen && !media) {
      startCamera();
    } else if (!isOpen || media) {
      stopCamera();
    }

    return () => {
      // Only stop on actual unmount / close, NOT on every dep change.
      if (!isOpen || media) {
        stopCamera();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, media, facingMode]);

  useEffect(() => {
    if (!recording) return;
    const interval = setInterval(() => {
      setElapsed((value) => value + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [recording]);

  useEffect(() => {
    if (chatId != null) {
      setSelectedIds((current) =>
        current.includes(String(chatId))
          ? current
          : [String(chatId), ...current]
      );
    }
  }, [chatId]);

  // -----------------------------------------------------------
  // PHOTO CAPTURE
  // -----------------------------------------------------------
  function takePhoto() {
    const video = videoRef.current;
    if (!video?.videoWidth) {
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

    if (facingMode === "user") {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);

    setMedia({
      type: "photo",
      data: dataUrl,
      url: dataUrl,
    });

    setIsReplaying(false);
    stopCamera();
  }

  // -----------------------------------------------------------
  // VIDEO RECORDING
  // -----------------------------------------------------------
  function beginVideoRecording() {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") {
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
        if (event.data?.size) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "video/webm",
        });

        if (blob.size) {
          const url = URL.createObjectURL(blob);
          setMedia({
            type: "video",
            data: blob,
            url,
            mimeType: blob.type,
          });
          setIsReplaying(true);
        }

        setRecording(false);
        setElapsed(0);
        recordingRef.current = false;
        recordingStartedRef.current = false;
        stopCamera();
      };

      recorder.start();
      recordingRef.current = true;
      setRecording(true);
      setElapsed(0);
    } catch {
      setError("Could not start video recording.");
    }
  }

  // -----------------------------------------------------------
  // SHUTTER — tap = photo, hold = video
  // -----------------------------------------------------------
  function handleShutterDown(event) {
    event.preventDefault();
    if (media || sending || error) return;

    holdRef.current = true;
    recordingStartedRef.current = false;

    holdTimerRef.current = setTimeout(() => {
      if (holdRef.current) beginVideoRecording();
    }, 220);
  }

  function handleShutterUp(event) {
    event?.preventDefault();
    if (!holdRef.current && !recordingRef.current) return;

    holdRef.current = false;
    clearTimeout(holdTimerRef.current);

    if (recordingRef.current) {
      stopRecording();
    } else if (!recordingStartedRef.current) {
      takePhoto();
    }
  }

  // -----------------------------------------------------------
  // FLIP CAMERA — waits for the previous stream to fully stop
  // before requesting the new one. This prevents the black
  // bars / stacked preview artefact the user reported.
  // -----------------------------------------------------------
  async function flipCamera() {
    if (recording || media || flippingRef.current) return;

    flippingRef.current = true;

    // Fully release the current stream first.
    stopCamera();

    // Brief yield so the browser actually releases the device.
    await new Promise((r) => setTimeout(r, 120));

    setFacingMode((current) => (current === "user" ? "environment" : "user"));

    flippingRef.current = false;
  }

  function discardMedia() {
    if (media?.type === "video" && media.url) {
      URL.revokeObjectURL(media.url);
    }
    setMedia(null);
    setCaption("");
    setMusic("");
    setActiveTool("");
    setShowSendSheet(false);
    setError("");
    setIsReplaying(false);
  }

  // -----------------------------------------------------------
  // TAP TO SEND — Snapchat/Instagram style:
  // clicking a recipient immediately sends (no separate Send button).
  // -----------------------------------------------------------
  async function handleRecipientClick(person) {
    if (sending) return;

    const id = String(person.id);

    // Optimistic update so the row visually highlights while sending.
    setSelectedIds([id]);

    await sendMedia([id]);
  }

  async function sendMedia(ids = selectedIds) {
    if (!media || !onCapture || ids.length === 0) return;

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

      if (media.type === "video" && media.url) {
        URL.revokeObjectURL(media.url);
      }

      setMedia(null);
      setShowSendSheet(false);
      onClose?.();
    } catch {
      setError("Could not send your snap. Please try again.");
    } finally {
      setSending(false);
    }
  }

  // -----------------------------------------------------------
  // VIDEO REPLAY — simple "tap to replay" instead of native
  // controls + loop. Plays once, then shows the play overlay.
  // -----------------------------------------------------------
  function handleCapturedVideoEnded() {
    setIsReplaying(false);
  }

  function handleReplayClick() {
    const v = capturedVideoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => {});
    setIsReplaying(true);
  }

  if (!isOpen) return null;

  const recipientNames = recipients
    .filter((person) => selectedIds.includes(String(person.id)))
    .map((person) => person.name);

  return (
    <div className="camera-modal" role="dialog" aria-modal="true">
      {/* LIVE PREVIEW */}
      <video
        ref={videoRef}
        className={`camera-live ${facingMode === "user" ? "mirrored" : ""} ${
          media ? "camera-hidden" : ""
        }`}
        autoPlay
        muted
        playsInline
      />

      {/* CAPTURED MEDIA PREVIEW (tap to replay for video) */}
      {media && (
        media.type === "photo" ? (
          <img
            className="camera-captured"
            src={media.url}
            alt="Captured snap"
          />
        ) : (
          <div className="camera-captured-wrap" onClick={handleReplayClick}>
            <video
              ref={capturedVideoRef}
              className="camera-captured"
              src={media.url}
              autoPlay
              playsInline
              onEnded={handleCapturedVideoEnded}
              onClick={(e) => e.stopPropagation()}
            />
            {!isReplaying && (
              <button
                type="button"
                className="camera-replay-btn"
                aria-label="Replay"
                onClick={handleReplayClick}
              >
                <span className="camera-replay-icon">▶</span>
              </button>
            )}
          </div>
        )
      )}

      <div className="camera-shade" />

      {/* TOP BAR */}
      <header className="camera-topbar">
        <button
          type="button"
          className="camera-icon-button"
          onClick={() => {
            stopRecording();
            discardMedia();
            stopCamera();
            onClose?.();
          }}
          aria-label="Close camera"
        >
          ✕
        </button>

        <div className="camera-title">
          {streak > 0 ? `🔥 ${streak}` : "Camera"}
          {recording && <span className="recording-label">● {elapsed}s</span>}
        </div>

        <button
          type="button"
          className="camera-icon-button"
          onClick={flipCamera}
          disabled={!!media || recording}
          aria-label="Flip camera"
        >
          ↻
        </button>
      </header>

      {/* QUICK ACTIONS — Snapchat/Instagram style (top right rail) */}
      {!media && (
        <div className="camera-quick-actions">
          <button
            type="button"
            className="camera-quick-btn"
            onClick={() => setFlash((v) => !v)}
            aria-label="Toggle flash"
          >
            <span>{flash ? "⚡" : "⚡︎"}</span>
            <small>Flash</small>
          </button>

          <button
            type="button"
            className="camera-quick-btn"
            onClick={() => onOpenGif?.()}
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
            <span>◫</span>
            <small>Gallery</small>
          </button>
        </div>
      )}

      {/* CALL BUTTONS — Snapchat/Instagram style */}
      {!media && (onVoiceCall || onVideoCall) && (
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

      {error && (
        <div className="camera-error" role="alert">
          {error}
          <button type="button" onClick={() => setError("")}>
            ✕
          </button>
        </div>
      )}

      {media && (
        <div className="camera-edit-tools">
          <button
            type="button"
            onClick={() => setActiveTool(activeTool === "text" ? "" : "text")}
          >
            <span> T </span>Text
          </button>
          <button
            type="button"
            onClick={() => setActiveTool(activeTool === "music" ? "" : "music")}
          >
            <span>♫</span>Music
          </button>
          <button
            type="button"
            onClick={() => setActiveTool(activeTool === "timer" ? "" : "timer")}
          >
            <span>◷</span>Timer
          </button>
          <button
            type="button"
            onClick={() => setActiveTool(activeTool === "more" ? "" : "more")}
          >
            <span>⋯</span>More
          </button>
        </div>
      )}

      {media && caption && (
        <div className="camera-caption-preview">{caption}</div>
      )}

      {media && activeTool && (
        <div className="camera-tool-panel">
          <button
            type="button"
            className="camera-panel-close"
            onClick={() => setActiveTool("")}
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
                Select a track from your connected music library.
              </p>
              <select
                value={music}
                onChange={(event) => setMusic(event.target.value)}
              >
                <option value="">No music</option>
                <option value="track-1">Track 1 — connect music provider</option>
                <option value="track-2">Track 2 — connect music provider</option>
              </select>
            </>
          )}

          {activeTool === "timer" && (
            <>
              <h3>Photo timer</h3>
              <select
                value={timer}
                onChange={(event) => setTimer(Number(event.target.value))}
              >
                <option value={0}>No timer</option>
                <option value={3}>3 seconds</option>
                <option value={5}>5 seconds</option>
                <option value={10}>10 seconds</option>
              </select>
              <p className="camera-hint">
                The selected timer is included in the send metadata.
              </p>
            </>
          )}

          {activeTool === "more" && (
            <>
              <h3>More options</h3>
              <button
                type="button"
                className="camera-option"
                onClick={() => setCaption((value) => value + " ✨")}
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

      {/* BOTTOM CONTROLS — Snapchat/Instagram style */}
      {!media && (
        <div className="camera-bottom">
          <button
            type="button"
            className="camera-gallery-button"
            onClick={() => onOpenGallery?.()}
            aria-label="Open gallery"
          >
            ▧
            <small>Memories</small>
          </button>

          <button
            type="button"
            className={`camera-shutter ${recording ? "is-recording" : ""}`}
            onPointerDown={handleShutterDown}
            onPointerUp={handleShutterUp}
            onPointerLeave={() => {
              if (holdRef.current) handleShutterUp();
            }}
            onPointerCancel={() => {
              if (holdRef.current) handleShutterUp();
            }}
            aria-label="Tap to take a photo or hold to record video"
          >
            <span />
          </button>

          <button
            type="button"
            className="camera-flip-bottom"
            onClick={flipCamera}
            aria-label="Flip camera"
          >
            ↻
            <small>Flip</small>
          </button>

          <p className="camera-shutter-hint">Tap for photo · Hold for video</p>
        </div>
      )}

      {/* SEND BAR */}
      {media && (
        <div className="camera-sendbar">
          <button
            type="button"
            className="camera-retake"
            onClick={discardMedia}
          >
            Retake
          </button>

          <button
            type="button"
            className="camera-send-to"
            onClick={() => setShowSendSheet(true)}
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

      {/* SEND SHEET — tap a recipient to send instantly */}
      {showSendSheet && (
        <div className="camera-sheet-backdrop">
          <section className="camera-send-sheet">
            <div className="camera-sheet-handle" />

            <header>
              <button type="button" onClick={() => setShowSendSheet(false)}>
                Cancel
              </button>
              <h3>Send To</h3>
              <span />
            </header>

            <p className="camera-hint camera-tap-hint">
              Tap a friend to send instantly — Snapchat style.
            </p>

            {recipients.length === 0 ? (
              <p className="camera-hint">
                No recipient list was provided. Pass your users through the
                recipients prop to enable tap-to-send.
              </p>
            ) : (
              <div className="camera-recipient-list">
                {recipients.map((person) => {
                  const isSelected = selectedIds.includes(String(person.id));
                  return (
                    <button
                      type="button"
                      key={person.id}
                      className={`camera-recipient ${
                        isSelected ? "is-selected" : ""
                      } ${sending ? "is-disabled" : ""}`}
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
                        className={`camera-check ${isSelected ? "checked" : ""}`}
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
