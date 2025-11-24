// src/components/Composer.jsx
import React, { useState } from "react";
import GalleryPicker from "./GalleryPicker";
import PhotoEditor from "./PhotoEditor";
import VideoTrimmer from "./VideoTrimmer";
import UploadProgress from "./UploadProgress";
import VoiceRecorder from "./VoiceRecorder";
import GifPicker from "./GifPicker";
import { compressVideoFile } from "../utils/videoCompress";
import { uploadMedia, sendMessage } from "../utils/api";

export default function Composer({ chat }) {
  const [showPhotoEditor, setShowPhotoEditor] = useState(false);
  const [imageForEdit, setImageForEdit] = useState(null);
  const [showVideoTrimmer, setShowVideoTrimmer] = useState(false);
  const [videoForTrim, setVideoForTrim] = useState(null);
  const [progress, setProgress] = useState(null);
  const [showGifPicker, setShowGifPicker] = useState(false);

  const onPickFile = async (file) => {
    if (!file) return;
    if (file.type.startsWith("image/")) {
      // convert to data URL for editor
      const url = URL.createObjectURL(file);
      setImageForEdit({ src: url, file });
      setShowPhotoEditor(true);
    } else if (file.type.startsWith("video/")) {
      // open trimmer then upload
      setVideoForTrim(file);
      setShowVideoTrimmer(true);
    } else {
      // fallback - upload directly
      await uploadFileDirect(file);
    }
  };

  async function uploadFileDirect(file, metadata = {}) {
    setProgress({ progress: 0, status: "Uploading..." });
    // compress video if needed
    if (file.type.startsWith("video/")) {
      file = await compressVideoFile(file);
    }

    const fd = new FormData();
    fd.append("file", file);
    fd.append("chatId", chat.id);
    fd.append("type", chat.type || "dm");
    Object.keys(metadata).forEach(k => fd.append(k, metadata[k]));

    try {
      const res = await uploadMedia(fd, (pct) => setProgress({ progress: pct, status: "Uploading..." }));
      setProgress({ ...progress, status: "Finalizing..." });
      // Optionally notify chat about this upload
      await sendMessage({ to_user_id: chat.type === "dm" ? chat.id : undefined, group_id: chat.type === "group" ? chat.id : undefined, content: `[FILE] ${res.url || res.path || "uploaded"}` });
    } catch (err) {
      console.error(err);
      alert("Upload failed");
    } finally {
      setTimeout(() => setProgress(null), 1200);
    }
  }

  const onPhotoDone = async (blob) => {
    setShowPhotoEditor(false);
    // upload photo blob
    const file = new File([blob], `image-${Date.now()}.jpg`, { type: "image/jpeg" });
    await uploadFileDirect(file);
  };

  const onTrimDone = async ({ file, start, end }) => {
    setShowVideoTrimmer(false);
    // For now send to backend for trimming (send start/end as metadata)
    await uploadFileDirect(file, { trimStart: start, trimEnd: end });
  };

  const onVoiceComplete = async (blob) => {
    const file = new File([blob], `voice-${Date.now()}.webm`, { type: blob.type });
    await uploadFileDirect(file);
  };

  const onGifSelected = async (gif) => {
    setShowGifPicker(false);
    // send gif url as message
    await sendMessage({ to_user_id: chat.type === "dm" ? chat.id : undefined, group_id: chat.type === "group" ? chat.id : undefined, content: `[GIF] ${gif.media[0].tinygif.url || gif.url}` });
  };

  return (
    <div className="composer p-3 bg-gray-900 rounded-lg flex items-center gap-2">
      <GalleryPicker onPick={onPickFile} />
      <button onClick={() => setShowGifPicker(true)} className="px-3 py-2 bg-gray-800 rounded">GIF</button>
      <VoiceRecorder onRecordingComplete={onVoiceComplete} />
      <div className="flex-1"></div>

      {showPhotoEditor && imageForEdit && (
        <PhotoEditor src={imageForEdit.src} onDone={onPhotoDone} onCancel={() => setShowPhotoEditor(false)} />
      )}

      {showVideoTrimmer && videoForTrim && (
        <VideoTrimmer file={videoForTrim} onDone={onTrimDone} onCancel={() => setShowVideoTrimmer(false)} />
      )}

      {showGifPicker && <GifPicker onSelect={onGifSelected} onClose={() => setShowGifPicker(false)} />}

      {progress && <UploadProgress progress={progress.progress} status={progress.status} />}
    </div>
  );
}
