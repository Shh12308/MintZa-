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
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const holdRef = useRef(false);
  const recordingRef = useRef(false);
  const holdTimerRef = useRef(null);
  const recordingStartedRef = useRef(false);
  const mountedRef = useRef(false);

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

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopRecording = useCallback(() => {
    holdRef.current = false;
    clearTimeout(holdTimerRef.current);

    if (
      recorderRef.current &&
      recorderRef.current.state !== "inactive"
    ) {
      recorderRef.current.stop();
    }
  }, []);

  const startCamera = useCallback(async () => {
    try {
      setError("");
      stopCamera();

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access requires HTTPS or localhost.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1080 },
          height: { ideal: 1920 },
        },
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err) {
      setError(
        err.name === "NotAllowedError"
          ? "Allow camera and microphone access to continue."
          : err.message ||
            "Unable to access the camera or microphone."
      );
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      clearTimeout(holdTimerRef.current);

      if (
        recorderRef.current &&
        recorderRef.current.state !== "inactive"
      ) {
        recorderRef.current.ondataavailable = null;
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      }

      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    if (isOpen && !media) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => stopCamera();
  }, [isOpen, media, startCamera, stopCamera]);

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

    // Mirror front-camera photos to match the preview.
    if (facingMode === "user") {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    setMedia({
      type: "photo",
      data: canvas.toDataURL("image/jpeg", 0.92),
      url: canvas.toDataURL("image/jpeg", 0.92),
    });

    stopCamera();
  }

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

  function handleShutterDown(event) {
    event.preventDefault();

    if (media || sending || error) return;

    holdRef.current = true;
    recordingStartedRef.current = false;

    // A short hold starts video; a tap captures a photo.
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

  function flipCamera() {
    if (recording) return;

    setFacingMode((current) =>
      current === "user" ? "environment" : "user"
    );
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
  }

  function toggleRecipient(id) {
    const key = String(id);

    setSelectedIds((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key]
    );
  }

  async function sendMedia() {
    if (!media || !onCapture || selectedIds.length === 0) return;

    setSending(true);
    setError("");

    try {
      await onCapture(media.data, {
        type: media.type,
        mimeType: media.mimeType || "image/jpeg",
        chatId,
        recipientIds: selectedIds,
        caption,
        music,
        timer,
      });

      if (media.type === "video" && media.url) {
        URL.revokeObjectURL(media.url);
      }

      setMedia(null);
      onClose?.();
    } catch {
      setError("Could not send your snap. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (!isOpen) return null;

  const recipientNames = recipients
    .filter((person) => selectedIds.includes(String(person.id)))
    .map((person) => person.name);

  return (
    <div className="camera-modal" role="dialog" aria-modal="true">
      <video
        ref={videoRef}
        className={`camera-live ${
          facingMode === "user" ? "mirrored" : ""
        } ${media ? "camera-hidden" : ""}`}
        autoPlay
        muted
        playsInline
      />

      {media && (
        media.type === "photo" ? (
          <img
            className="camera-captured"
            src={media.url}
            alt="Captured snap"
          />
        ) : (
          <video
            className="camera-captured"
            src={media.url}
            controls
            autoPlay
            loop
            playsInline
          />
        )
      )}

      <div className="camera-shade" />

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
          {recording && (
            <span className="recording-label">
              ● {elapsed}s
            </span>
          )}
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
            onClick={() =>
              setActiveTool(activeTool === "text" ? "" : "text")
            }
          >
            <span> T </span>Text
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveTool(activeTool === "music" ? "" : "music")
            }
          >
            <span>♫</span>Music
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveTool(activeTool === "timer" ? "" : "timer")
            }
          >
            <span>◷</span>Timer
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveTool(activeTool === "more" ? "" : "more")
            }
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

      {!media && (
        <div className="camera-bottom">
          <button
            type="button"
            className="camera-gallery-button"
            onClick={() => setError("Gallery upload can be added here.")}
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

          <p className="camera-shutter-hint">
            Tap for photo · Hold for video
          </p>
        </div>
      )}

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

      {showSendSheet && (
        <div className="camera-sheet-backdrop">
          <section className="camera-send-sheet">
            <div className="camera-sheet-handle" />

            <header>
              <button
                type="button"
                onClick={() => setShowSendSheet(false)}
              >
                Cancel
              </button>
              <h3>Send To</h3>
              <span />
            </header>

            {recipients.length === 0 ? (
              <p className="camera-hint">
                No recipient list was provided. Pass your users through
                the recipients prop to enable multi-select.
              </p>
            ) : (
              <div className="camera-recipient-list">
                {recipients.map((person) => {
                  const checked = selectedIds.includes(
                    String(person.id)
                  );

                  return (
                    <button
                      type="button"
                      key={person.id}
                      className="camera-recipient"
                      onClick={() => toggleRecipient(person.id)}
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
                          checked ? "checked" : ""
                        }`}
                      >
                        {checked ? "✓" : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              className="camera-send-confirm"
              disabled={!selectedIds.length || sending}
              onClick={sendMedia}
            >
              {sending
                ? "Sending..."
                : `Send Snap${selectedIds.length ? ` (${selectedIds.length})` : ""}`}
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
