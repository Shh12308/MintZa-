
import React, { useCallback, useEffect, useRef, useState } from "react";
import "./SnapModal.scss";

export interface SnapRecipient {
  id: string;
  name: string;
}

interface SnapModalProps {
  open: boolean;
  onClose: () => void;
  chats: SnapRecipient[];
  apiBaseUrl: string;
  token: string;
  currentChatId?: string;
  onSent?: () => void;
}

type CaptureMode = "photo" | "video";

const SnapModal: React.FC<SnapModalProps> = ({
  open,
  onClose,
  chats,
  apiBaseUrl,
  token,
  currentChatId,
  onSent,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [facingMode, setFacingMode] = useState<"user" | "environment">(
    "user"
  );
  const [mode, setMode] = useState<CaptureMode>("photo");
  const [media, setMedia] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [selectedChats, setSelectedChats] = useState<string[]>([]);
  const [recording, setRecording] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [duration, setDuration] = useState(5);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const resetCapture = useCallback(() => {
    setMedia(null);
    setMediaUrl("");
    setCaption("");
    setError("");
    setCameraError("");
    setRecording(false);
  }, []);

  // Start the camera when the modal is open and no media is being previewed.
  useEffect(() => {
    if (!open || mediaUrl) return;

    let cancelled = false;
    let activeStream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        setCameraError("");

        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            "Camera access is unavailable. Use HTTPS or localhost."
          );
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode,
            width: { ideal: 1280 },
            height: { ideal: 1920 },
          },
          audio: mode === "video",
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        activeStream = stream;
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? err.message
              : "Unable to access the camera."
          );
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      activeStream?.getTracks().forEach((track) => track.stop());

      if (streamRef.current === activeStream) {
        streamRef.current = null;
      }

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [open, facingMode, mode, mediaUrl]);

  // Revoke preview URLs when they are replaced or the modal closes.
  useEffect(() => {
    return () => {
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    };
  }, [mediaUrl]);

  useEffect(() => {
    if (!open) {
      resetCapture();
      setSelectedChats([]);
      stopCamera();
    }
  }, [open, resetCapture, stopCamera]);

  const capturePhoto = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || !video.videoWidth) {
      setError("The camera is not ready yet.");
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    if (!context) {
      setError("Unable to capture this photo.");
      return;
    }

    // Save the photo in the same orientation as the camera preview.
    if (facingMode === "user") {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Unable to create the photo.");
          return;
        }

        const file = new File([blob], `snap-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });

        setMedia(file);
        setMediaUrl(URL.createObjectURL(file));
        setError("");
      },
      "image/jpeg",
      0.92
    );
  };

  const startRecording = () => {
    const stream = streamRef.current;

    if (!stream) {
      setError("The camera is not ready yet.");
      return;
    }

    if (typeof MediaRecorder === "undefined") {
      setError("Video recording is not supported in this browser.");
      return;
    }

    try {
      const mimeType = [
        "video/webm;codecs=vp8,opus",
        "video/webm",
        "video/mp4",
      ].find((type) => MediaRecorder.isTypeSupported(type));

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        setRecording(false);
        setError("Something went wrong while recording.");
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "video/webm",
        });

        if (blob.size === 0) {
          setError("No video was recorded. Please try again.");
          setRecording(false);
          return;
        }

        const extension = blob.type.includes("mp4") ? "mp4" : "webm";
        const file = new File([blob], `snap-${Date.now()}.${extension}`, {
          type: blob.type,
        });

        setMedia(file);
        setMediaUrl(URL.createObjectURL(file));
        setRecording(false);
        setError("");
      };

      recorder.start(250);
      setRecording(true);
      setError("");
    } catch {
      setError("Unable to start video recording.");
    }
  };

  const stopRecording = () => {
    const recorder = recorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  };

  const retake = () => {
    if (recording) stopRecording();
    resetCapture();
  };

  const toggleChat = (chatId: string) => {
    setSelectedChats((previous) =>
      previous.includes(chatId)
        ? previous.filter((id) => id !== chatId)
        : [...previous, chatId]
    );
  };

  const sendSnaps = async () => {
    if (!media) {
      setError("Capture a photo or video first.");
      return;
    }

    const recipientIds = currentChatId
      ? [currentChatId]
      : selectedChats;

    if (recipientIds.length === 0) {
      setError("Choose at least one chat to send your Snap to.");
      return;
    }

    if (!token) {
      setError("You need to sign in before sending Snaps.");
      return;
    }

    setSending(true);
    setError("");

    try {
      // Send to each selected conversation using the existing snaps endpoint.
      for (const chatId of recipientIds) {
        const formData = new FormData();
        formData.append("media", media);
        formData.append("caption", caption.trim());
        formData.append("type", "snap");
        formData.append("duration", String(duration));

        const response = await fetch(
          `${apiBaseUrl.replace(/\/$/, "")}/api/chats/${encodeURIComponent(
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

        if (!response.ok) {
          const details = await response.text();
          throw new Error(
            details || `Failed to send Snap to chat ${chatId}.`
          );
        }
      }

      onSent?.();
      resetCapture();
      setSelectedChats([]);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send your Snap. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  const closeModal = () => {
    if (recording) stopRecording();
    stopCamera();
    onClose();
  };

  if (!open) return null;

  return (
    <div className="snap-modal-backdrop" onClick={closeModal}>
      <section
        className="snap-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Create a Snap"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="snap-modal__header">
          <button
            type="button"
            className="snap-icon-button"
            onClick={closeModal}
            aria-label="Close camera"
          >
            ✕
          </button>

          <span className="snap-modal__title">Create a Snap</span>

          {!mediaUrl && (
            <button
              type="button"
              className="snap-icon-button"
              onClick={() =>
                setFacingMode((previous) =>
                  previous === "user" ? "environment" : "user"
                )
              }
              aria-label="Switch camera"
              disabled={recording}
            >
              ↻
            </button>
          )}

          {mediaUrl && <span className="snap-modal__header-spacer" />}
        </header>

        <div className="snap-modal__preview">
          {mediaUrl && media ? (
            media.type.startsWith("video/") ? (
              <video
                className="snap-modal__media"
                src={mediaUrl}
                controls
                playsInline
                autoPlay
                loop
              />
            ) : (
              <img
                className="snap-modal__media"
                src={mediaUrl}
                alt="Snap preview"
              />
            )
          ) : (
            <>
              <video
                ref={videoRef}
                className={`snap-modal__camera ${
                  facingMode === "user" ? "snap-modal__camera--mirror" : ""
                }`}
                autoPlay
                muted
                playsInline
              />

              {cameraError && (
                <div className="snap-modal__camera-error">
                  <p>{cameraError}</p>
                  <p>Allow camera access in your browser settings and try again.</p>
                </div>
              )}

              {recording && (
                <div className="snap-modal__recording">
                  <span /> Recording
                </div>
              )}
            </>
          )}

          <canvas ref={canvasRef} className="snap-modal__hidden-canvas" />
        </div>

        <div className="snap-modal__controls">
          {!mediaUrl ? (
            <>
              <div className="snap-modal__mode">
                <button
                  type="button"
                  className={mode === "photo" ? "is-active" : ""}
                  onClick={() => setMode("photo")}
                  disabled={recording}
                >
                  Photo
                </button>
                <button
                  type="button"
                  className={mode === "video" ? "is-active" : ""}
                  onClick={() => setMode("video")}
                  disabled={recording}
                >
                  Video
                </button>
              </div>

              {mode === "photo" ? (
                <button
                  type="button"
                  className="snap-shutter"
                  onClick={() => void capturePhoto()}
                  aria-label="Take photo"
                  disabled={!!cameraError}
                >
                  <span />
                </button>
              ) : (
                <button
                  type="button"
                  className={`snap-shutter ${
                    recording ? "snap-shutter--recording" : ""
                  }`}
                  onClick={recording ? stopRecording : startRecording}
                  aria-label={recording ? "Stop recording" : "Start recording"}
                  disabled={!!cameraError}
                >
                  <span />
                </button>
              )}

              <p className="snap-modal__hint">
                {mode === "photo"
                  ? "Tap to take a photo"
                  : recording
                    ? "Tap to finish recording"
                    : "Tap to start recording"}
              </p>
            </>
          ) : (
            <>
              <label className="snap-modal__caption-label">
                Caption
                <input
                  value={caption}
                  onChange={(event) => setCaption(event.target.value)}
                  placeholder="Add a caption..."
                  maxLength={500}
                />
              </label>

              {!currentChatId && (
                <div className="snap-modal__recipients">
                  <h3>Send to</h3>

                  {chats.length === 0 ? (
                    <p className="snap-modal__hint">
                      No conversations available.
                    </p>
                  ) : (
                    chats.map((chat) => (
                      <label
                        className="snap-recipient"
                        key={chat.id}
                      >
                        <input
                          type="checkbox"
                          checked={selectedChats.includes(chat.id)}
                          onChange={() => toggleChat(chat.id)}
                        />
                        <span>{chat.name}</span>
                      </label>
                    ))
                  )}
                </div>
              )}

              <label className="snap-modal__duration">
                Snap duration
                <select
                  value={duration}
                  onChange={(event) => setDuration(Number(event.target.value))}
                >
                  <option value={3}>3 seconds</option>
                  <option value={5}>5 seconds</option>
                  <option value={10}>10 seconds</option>
                </select>
              </label>

              <div className="snap-modal__actions">
                <button
                  type="button"
                  className="snap-button snap-button--secondary"
                  onClick={retake}
                  disabled={sending}
                >
                  Retake
                </button>

                <button
                  type="button"
                  className="snap-button snap-button--primary"
                  onClick={() => void sendSnaps()}
                  disabled={sending}
                >
                  {sending ? "Sending..." : "Send Snap"}
                </button>
              </div>
            </>
          )}

          {error && (
            <p className="snap-modal__error" role="alert">
              {error}
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

export default SnapModal;
