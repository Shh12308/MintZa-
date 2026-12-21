import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronLeft,
  Image as ImageIcon,
  Music2,
  Play,
  Plus,
  RotateCcw,
  Upload,
  Video,
  X,
} from "lucide-react";
import UploadProgress from "../components/UploadProgress";
import "./UploadShorts.css";

export default function UploadShorts({
  onClose,
  onUploaded,
  soundId = null,
  soundName = "",
  soundArtist = "",
}) {
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);

  const [stage, setStage] = useState("create");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [caption, setCaption] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [allowComments, setAllowComments] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }

    const url = URL.createObjectURL(file);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const selectVideo = (selectedFile) => {
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("video/")) {
      alert("Please select a video file.");
      return;
    }

    setFile(selectedFile);
    setStage("edit");
  };

  const resetCreator = () => {
    setFile(null);
    setCaption("");
    setStage("create");
  };

  const startUpload = () => {
    if (!file || uploading) return;
    setUploading(true);
    setStage("upload");
  };

  const finishUpload = () => {
    setUploading(false);
    onUploaded?.();
    onClose?.();
  };

  if (stage === "upload") {
    return (
      <div className="mintza-upload">
        <div className="mintza-upload-progress">
          <UploadProgress
            file={file}
            title={caption.trim()}
            soundId={soundId}
            soundName={soundName}
            soundArtist={soundArtist}
            onClose={() => {
              setUploading(false);
              setStage("post");
            }}
            onComplete={finishUpload}
          />
        </div>
      </div>
    );
  }

  return (
    <main className="mintza-upload">
      <input
        ref={galleryRef}
        type="file"
        accept="video/*"
        hidden
        onChange={(e) => selectVideo(e.target.files?.[0])}
      />

      <input
        ref={cameraRef}
        type="file"
        accept="video/*"
        capture="environment"
        hidden
        onChange={(e) => selectVideo(e.target.files?.[0])}
      />

      <header className="mintza-upload-header">
        <button
          className="mintza-icon-button"
          onClick={() => {
            if (stage === "post") setStage("edit");
            else if (stage === "edit") resetCreator();
            else onClose?.();
          }}
          aria-label="Go back"
        >
          <ChevronLeft />
        </button>

        <span className="mintza-upload-heading">
          {stage === "create" ? "Create" : stage === "edit" ? "Preview" : "New post"}
        </span>

        <button
          className="mintza-icon-button"
          onClick={onClose}
          aria-label="Close creator"
        >
          <X />
        </button>
      </header>

      {stage === "create" && (
        <section className="mintza-create-screen">
          <div className="mintza-create-intro">
            <div className="mintza-logo-mark">m.</div>
            <h1>Create something.</h1>
            <p>Capture a moment or choose a video from your phone.</p>
          </div>

          <div className="mintza-create-actions">
            <button
              className="mintza-create-card mintza-camera-card"
              onClick={() => cameraRef.current?.click()}
            >
              <span className="mintza-action-icon">
                <Camera size={28} />
              </span>
              <span className="mintza-action-title">Record video</span>
              <span className="mintza-action-description">
                Open your camera
              </span>
              <span className="mintza-card-arrow">
                <ArrowRight size={19} />
              </span>
            </button>

            <button
              className="mintza-create-card mintza-gallery-card"
              onClick={() => galleryRef.current?.click()}
            >
              <span className="mintza-action-icon">
                <ImageIcon size={28} />
              </span>
              <span className="mintza-action-title">Upload video</span>
              <span className="mintza-action-description">
                Choose from your gallery
              </span>
              <span className="mintza-card-arrow">
                <ArrowRight size={19} />
              </span>
            </button>
          </div>

          <p className="mintza-create-footnote">
            Share your moments with the Mintza community.
          </p>
        </section>
      )}

      {stage === "edit" && (
        <section className="mintza-edit-screen">
          <div className="mintza-video-stage">
            {preview && (
              <video
                className="mintza-video-preview"
                src={preview}
                controls
                playsInline
                preload="metadata"
              />
            )}

            <button
              className="mintza-change-video"
              onClick={() => galleryRef.current?.click()}
            >
              <RotateCcw size={15} />
              Change video
            </button>
          </div>

          <div className="mintza-edit-bottom">
            <div className="mintza-selected-file">
              <Video size={17} />
              <span>{file?.name}</span>
            </div>

            <button
              className="mintza-primary-button"
              onClick={() => setStage("post")}
            >
              Next <ArrowRight size={18} />
            </button>
          </div>
        </section>
      )}

      {stage === "post" && (
        <section className="mintza-post-screen">
          <div className="mintza-post-layout">
            <div className="mintza-post-preview">
              <video
                src={preview}
                playsInline
                muted
                loop
                autoPlay
              />
              <span className="mintza-preview-label">Video preview</span>
            </div>

            <div className="mintza-post-form">
              <label className="mintza-field-label" htmlFor="mintza-caption">
                Caption
              </label>

              <textarea
                id="mintza-caption"
                className="mintza-caption-input"
                placeholder="Write a caption... Add hashtags to help people find your video."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={2200}
              />

              <div className="mintza-character-count">
                {caption.length}/2200
              </div>

              {soundName && (
                <div className="mintza-sound-info">
                  <Music2 size={17} />
                  <div>
                    <strong>{soundName}</strong>
                    <span>{soundArtist}</span>
                  </div>
                </div>
              )}

              <div className="mintza-post-divider" />

              <label className="mintza-field-label">Who can watch?</label>
              <select
                className="mintza-select"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
              >
                <option value="public">Everyone</option>
                <option value="followers">Followers</option>
                <option value="private">Only me</option>
              </select>

              <label className="mintza-toggle-row">
                <span>
                  <strong>Allow comments</strong>
                  <small>Let people comment on your video</small>
                </span>
                <input
                  type="checkbox"
                  checked={allowComments}
                  onChange={(e) => setAllowComments(e.target.checked)}
                />
              </label>

              <button
                className="mintza-primary-button mintza-post-button"
                onClick={startUpload}
                disabled={!file || uploading}
              >
                <Upload size={18} />
                Post video
              </button>

              <p className="mintza-post-note">
                Your video will be uploaded to Mintza.
              </p>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
