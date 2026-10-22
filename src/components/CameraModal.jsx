
import React, { useEffect, useRef, useState } from "react";
import "./CameraModal.css";

export default function CameraModal({ onClose, onCapture }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [facingMode, setFacingMode] = useState("environment");
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      try {
        setError("");

        // Release the previous camera before switching.
        streamRef.current?.getTracks().forEach(track => track.stop());
        streamRef.current = null;

        const stream =
          await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              facingMode: { ideal: facingMode },
              width: { ideal: 1280 },
              height: { ideal: 1920 },
            },
          });

        if (cancelled) {
          stream.getTracks().forEach(track => track.stop());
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
              : "Unable to access the camera on this device."
          );
        }
      }
    }

    if (!photo) startCamera();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    };
  }, [facingMode, photo]);

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    canvas.getContext("2d").drawImage(
      video, 0, 0, canvas.width, canvas.height
    );

    setPhoto(canvas.toDataURL("image/jpeg", 0.92));

    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
  }

  function closeCamera() {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    onClose();
  }

  return (
    <div className="camera-modal">
      <header className="camera-header">
        <button onClick={closeCamera} aria-label="Close camera">
          ✕
        </button>
        <span>Camera</span>
        <span />
      </header>

      <main className="camera-preview">
        {photo ? (
          <img src={photo} alt="Captured photo" />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={facingMode === "user" ? "mirrored" : ""}
          />
        )}

        {error && <p className="camera-error">{error}</p>}
      </main>

      <footer className="camera-controls">
        {photo ? (
          <>
            <button onClick={() => setPhoto(null)}>
              Retake
            </button>
            <button onClick={() => onCapture(photo)}>
              Use photo →
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => {
                setFacingMode(mode =>
                  mode === "user" ? "environment" : "user"
                );
              }}
              aria-label="Flip camera"
            >
              ↻
            </button>

            <button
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
