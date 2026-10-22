import React, { useEffect, useRef, useState } from "react";
import "./CameraModal.css";

export default function SnapModal({
  isOpen = true,
  onClose,
  onCapture,
  chatId,
  streak = 0,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [facingMode, setFacingMode] = useState("environment");
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || photo) return;

    let cancelled = false;

    async function startCamera() {
      try {
        setError("");

        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera access is not supported by this browser.");
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 1920 },
          },
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.name === "NotAllowedError"
              ? "Please allow camera access in your browser."
              : err.name === "NotFoundError"
                ? "No camera was found on this device."
                : "Unable to access the camera. Check your browser permissions."
          );
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [isOpen, facingMode, photo]);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  function capturePhoto() {
    const video = videoRef.current;

    if (!video || !video.videoWidth || !video.videoHeight) {
      setError("Camera is not ready yet. Please try again.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    if (!context) {
      setError("Unable to capture the photo. Please try again.");
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const capturedPhoto = canvas.toDataURL("image/jpeg", 0.92);

    setPhoto(capturedPhoto);
    stopCamera();
  }

  function retakePhoto() {
    setPhoto(null);
    setError("");
  }

  function closeCamera() {
    stopCamera();
    setPhoto(null);
    setError("");
    onClose?.();
  }

  async function usePhoto() {
    if (!photo || !onCapture) return;

    try {
      await onCapture(photo, { chatId });
    } catch (err) {
      setError("Unable to use this photo. Please try again.");
    }
  }

  if (!isOpen) return null;

  return (
    <div className="camera-modal">
      <header className="camera-header">
        <button
          type="button"
          onClick={closeCamera}
          aria-label="Close camera"
        >
          ✕
        </button>

        <span>Camera</span>

        <span className="camera-streak">
          {streak > 0 ? `🔥 ${streak}` : ""}
        </span>
      </header>

      <main className="camera-preview">
        {photo ? (
          <img src={photo} alt="Captured photo preview" />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={facingMode === "user" ? "mirrored" : ""}
          />
        )}

        {error && (
          <div className="camera-error" role="alert">
            <p>{error}</p>

            <button
              type="button"
              onClick={() => {
                setError("");
                setPhoto(null);
              }}
            >
              Try again
            </button>
          </div>
        )}
      </main>

      <footer className="camera-controls">
        {photo ? (
          <>
            <button type="button" onClick={retakePhoto}>
              Retake
            </button>

            <button
              type="button"
              onClick={usePhoto}
              disabled={!onCapture}
            >
              Use photo →
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                setFacingMode((mode) =>
                  mode === "user" ? "environment" : "user"
                );
              }}
              aria-label="Flip camera"
              disabled={!!error}
            >
              ↻
            </button>

            <button
              type="button"
              className="shutter"
              onClick={capturePhoto}
              disabled={!!error}
              aria-label="Take photo"
            />

            <span className="control-spacer" />
          </>
        )}
      </footer>
    </div>
  );
}
