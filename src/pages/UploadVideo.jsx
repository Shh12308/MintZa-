import React, { useState, useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Upload, ArrowLeft, Image as ImageIcon, Loader2, CheckCircle, AlertCircle,
  Database, HardDrive, Camera, ImagePlus, X, Crop,
  GripVertical, Film, AlertTriangle
} from "lucide-react";
import { BACKEND } from "../utils/api";
import { needsTranscode, transcodeToMp4 } from "../utils/transcode";

const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function formatSpeed(bytesPerSec) {
  if (!bytesPerSec || bytesPerSec === 0) return "—";
  return formatBytes(bytesPerSec) + "/s";
}

function formatDuration(secs) {
  if (!secs || !isFinite(secs)) return "0:00";
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function VideoUploadPage() {
  const navigate = useNavigate();

  // === REFS ===
  const fileInputRef = useRef(null);
  const thumbInputRef = useRef(null);
  const xhrRef = useRef(null);
  const speedSamplesRef = useRef([]);
  const frameVideoRef = useRef(null);
  const cropContainerRef = useRef(null);

  // === VIDEO STATES ===
  const [file, setFile] = useState(null);
  const [originalFile, setOriginalFile] = useState(null); // Track original for reference
  const [previewUrl, setPreviewUrl] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");
  const [category, setCategory] = useState("general");

  const [transcodeLoading, setTranscodeLoading] = useState(false);
  const [transcodeError, setTranscodeError] = useState(null);
  
  // === THUMBNAIL STATES ===
  const [thumbnailSource, setThumbnailSource] = useState(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState(null);
  const [captureMode, setCaptureMode] = useState(false);
  const [frameTime, setFrameTime] = useState(0);
  const [frameDuration, setFrameDuration] = useState(0);
  const [cropOffsetY, setCropOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartY, setDragStartY] = useState(0);
  const [dragStartOffset, setDragStartOffset] = useState(0);
  const [thumbImgDims, setThumbImgDims] = useState(null);

  // === UPLOAD STATES ===
  const [uploading, setUploading] = useState(false);
  const [uploadPhase, setUploadPhase] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [uploadedBytes, setUploadedBytes] = useState(0);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [transcodeLog, setTranscodeLog] = useState("");

  // === TRANSCODE STATES ===
  const [transcoding, setTranscoding] = useState(false);
  const [transcodeProgress, setTranscodeProgress] = useState(0);

  // === CLEANUP ===
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
    };
  }, []);

  // ==========================================
  // FILE HANDLING
  // ==========================================
  const handleFileSelect = (e) => {
    const f = e.target.files[0];
    if (f && f.type.startsWith("video/")) {
      if (f.size > 2 * 1024 * 1024 * 1024) {
        setError("Max file size is 2GB.");
        return;
      }
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(f);
      setOriginalFile(f); // Keep original for reference
      setPreviewUrl(URL.createObjectURL(f));
      setError(null);
      if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
      setThumbnailSource(null);
      setThumbnailPreviewUrl(null);
      setCaptureMode(false);
      setCropOffsetY(0);
      setThumbImgDims(null);
      if (!title) setTitle(f.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const removeFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
    setFile(null);
    setOriginalFile(null);
    setPreviewUrl(null);
    setThumbnailSource(null);
    setThumbnailPreviewUrl(null);
    setCaptureMode(false);
    setCropOffsetY(0);
    setThumbImgDims(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ==========================================
  // THUMBNAIL: FRAME CAPTURE
  // ==========================================
  const startFrameCapture = () => {
    setCaptureMode(true);
    setFrameTime(0);
  };

  const handleFrameLoaded = () => {
    const v = frameVideoRef.current;
    if (v) {
      setFrameDuration(v.duration);
      v.currentTime = 0;
    }
  };

  const handleFrameSeek = (e) => {
    const t = parseFloat(e.target.value);
    setFrameTime(t);
    if (frameVideoRef.current) {
      frameVideoRef.current.currentTime = t;
    }
  };

  const captureFrame = async () => {
    const video = frameVideoRef.current;
    if (!video) return;

    video.currentTime = frameTime;

    await new Promise((resolve) => {
      const onSeeked = () => {
        video.removeEventListener("seeked", onSeeked);
        resolve();
      };
      video.addEventListener("seeked", onSeeked);
      setTimeout(resolve, 200);
    });

    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
            setThumbnailPreviewUrl(URL.createObjectURL(blob));
            setThumbnailSource("frame");
            setCaptureMode(false);
            setCropOffsetY(0);
            setThumbImgDims(null);
          } else {
            setError("Failed to capture frame. Try again.");
          }
        },
        "image/jpeg",
        0.92
      );
    } catch (err) {
      setError("Could not capture frame: " + err.message);
    }
  };

  // ==========================================
  // THUMBNAIL: CUSTOM UPLOAD
  // ==========================================
  const handleThumbnailUpload = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Please select an image file (JPG, PNG, WebP).");
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setError("Thumbnail image must be under 10MB.");
      return;
    }
    if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
    setThumbnailPreviewUrl(URL.createObjectURL(f));
    setThumbnailSource("upload");
    setCaptureMode(false);
    setCropOffsetY(0);
    setThumbImgDims(null);
    setError(null);
    if (thumbInputRef.current) thumbInputRef.current.value = "";
  };

  const removeThumbnail = () => {
    if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl);
    setThumbnailSource(null);
    setThumbnailPreviewUrl(null);
    setCropOffsetY(0);
    setThumbImgDims(null);
  };

  // ==========================================
  // THUMBNAIL: CROP DRAG
  // ==========================================
  const clampOffset = useCallback(
    (offset) => {
      if (!thumbImgDims) return 0;
      const { displayHeight, containerHeight } = thumbImgDims;
      if (displayHeight <= containerHeight) {
        return (containerHeight - displayHeight) / 2;
      }
      return Math.min(0, Math.max(containerHeight - displayHeight, offset));
    },
    [thumbImgDims]
  );

  const handleThumbImageLoad = (e) => {
    const img = e.target;
    const container = cropContainerRef.current;
    if (!container) return;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    const displayScale = containerWidth / img.naturalWidth;
    const displayHeight = img.naturalHeight * displayScale;
    const dims = {
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      displayHeight,
      containerHeight,
    };
    setThumbImgDims(dims);
    setCropOffsetY(clampOffset((containerHeight - displayHeight) / 2));
  };

  const handleDragStart = (e) => {
    if (!thumbImgDims || thumbImgDims.displayHeight <= thumbImgDims.containerHeight) return;
    e.preventDefault();
    setIsDragging(true);
    setDragStartY(e.clientY ?? e.touches?.[0]?.clientY ?? 0);
    setDragStartOffset(cropOffsetY);
  };

  const handleDragMove = useCallback(
    (e) => {
      if (!isDragging) return;
      const clientY = e.clientY ?? e.touches?.[0]?.clientY;
      if (clientY === undefined) return;
      const delta = clientY - dragStartY;
      setCropOffsetY(clampOffset(dragStartOffset + delta));
    },
    [isDragging, dragStartY, dragStartOffset, clampOffset]
  );

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleDragMove);
      window.addEventListener("mouseup", handleDragEnd);
      window.addEventListener("touchmove", handleDragMove, { passive: false });
      window.addEventListener("touchend", handleDragEnd);
    }
    return () => {
      window.removeEventListener("mousemove", handleDragMove);
      window.removeEventListener("mouseup", handleDragEnd);
      window.removeEventListener("touchmove", handleDragMove);
      window.removeEventListener("touchend", handleDragEnd);
    };
  }, [isDragging, handleDragMove, handleDragEnd]);

  // ==========================================
  // THUMBNAIL: GENERATE CROPPED BLOB
  // ==========================================
  const getCroppedThumbnailBlob = async () => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      // FIX: Removed img.crossOrigin = "anonymous" because it taints the canvas when using local Blob URLs
      img.onload = () => {
        try {
          const OUTPUT_W = 1280;
          const OUTPUT_H = 720;
          const canvas = document.createElement("canvas");
          canvas.width = OUTPUT_W;
          canvas.height = OUTPUT_H;
          const ctx = canvas.getContext("2d");

          const nw = img.naturalWidth;
          const nh = img.naturalHeight;
          const displayScale = OUTPUT_W / nw;
          const srcDisplayH = nh * displayScale;

          if (srcDisplayH <= OUTPUT_H) {
            ctx.fillStyle = "#000";
            ctx.fillRect(0, 0, OUTPUT_W, OUTPUT_H);
            const drawY = (OUTPUT_H - srcDisplayH) / 2;
            ctx.drawImage(img, 0, 0, nw, nh, 0, drawY, OUTPUT_W, srcDisplayH);
          } else {
            const { displayHeight, containerHeight } = thumbImgDims || {};
            if (displayHeight && containerHeight) {
              const offsetRatio = -cropOffsetY / displayHeight;
              const srcY = Math.max(0, offsetRatio * nh);
              const srcH = (OUTPUT_H / srcDisplayH) * nh;
              ctx.drawImage(img, 0, srcY, nw, Math.min(srcH, nh - srcY), 0, 0, OUTPUT_W, OUTPUT_H);
            } else {
              const srcH = (OUTPUT_H / srcDisplayH) * nh;
              const srcY = (nh - srcH) / 2;
              ctx.drawImage(img, 0, srcY, nw, srcH, 0, 0, OUTPUT_W, OUTPUT_H);
            }
          }

          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob);
              else reject(new Error("Canvas toBlob failed"));
            },
            "image/jpeg",
            0.92
          );
        } catch (err) {
          reject(new Error("Failed to process thumbnail: " + err.message));
        }
      };
      img.onerror = () => reject(new Error("Failed to load image for cropping"));
      img.src = thumbnailPreviewUrl;
    });
  };

  // ==========================================
  // TAGS
  // ==========================================
  const addTag = (e) => {
    if (e.key === "Enter" && tagInput.trim() && tags.length < 15) {
      e.preventDefault();
      const newTag = tagInput.trim().toLowerCase();
      if (!tags.includes(newTag)) setTags([...tags, newTag]);
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // ==========================================
  // UPLOAD
  // ==========================================
  const handleCancelUpload = () => {
    if (xhrRef.current) {
      xhrRef.current.abort();
      xhrRef.current = null;
    }
    setUploading(false);
    setUploadPhase("");
    setUploadProgress(0);
    setUploadSpeed(0);
    setUploadedBytes(0);
  };

  const handleUpload = async () => {
    if (!file) return setError("Video file is required.");
    if (!title.trim()) return setError("Title is required.");

    setUploading(true);
    setError(null);
    setUploadProgress(0);
    setUploadSpeed(0);
    setUploadedBytes(0);
    setTranscodeLog("");
    speedSamplesRef.current = [];

    try {
      let fileToUpload = file;
      let finalFilename = file.name;

      // ── Phase 0: Transcode if needed (.mov, .avi, etc.) ──
      if (needsTranscode(file)) {
        setUploadPhase("transcode");
        setTranscodeProgress(0);
        setTranscodeLog("Loading video converter...");
        setTranscodeLoading(true);
        setTranscodeError(null);

        console.log(`[Upload] Starting transcode: ${file.name} (${formatBytes(file.size)})`);

        try {
          const transcodedFile = await transcodeToMp4(file, (ratio) => {
            const pct = Math.round(ratio * 100);
            setTranscodeProgress(pct);
            if (pct % 10 === 0) {
              setTranscodeLog(`Converting... ${pct}%`);
            }
          });

          console.log('[Upload] Transcode complete:', {
            original: { name: file.name, size: file.size },
            result: { name: transcodedFile.name, size: transcodedFile.size },
          });

          // ✅ Use the transcoded MP4 file
          fileToUpload = transcodedFile;
          finalFilename = transcodedFile.name;

          // Update preview
          if (previewUrl) URL.revokeObjectURL(previewUrl);
          const newPreviewUrl = URL.createObjectURL(transcodedFile);
          setPreviewUrl(newPreviewUrl);
          setFile(transcodedFile);
          setTranscodeLoading(false);

          setTranscodeLog(`Done! ${formatBytes(file.size)} → ${formatBytes(transcodedFile.size)}`);
          
          // Small delay to let UI update
          await new Promise(r => setTimeout(r, 500));
          
        } catch (transcodeErr) {
          console.error("[Upload] Transcode FAILED:", transcodeErr);
          setTranscodeError(transcodeErr.message);
          setTranscodeLog(`Failed: ${transcodeErr.message}`);
          setTranscodeLoading(false);

          throw new Error(
            `Failed to convert ${file.name.split('.').pop().toUpperCase()} to MP4. ` +
            `This format cannot be played in browsers. ` +
            `Please convert your video to MP4 using a free tool like HandBrake (handbrake.fr) and try again.\n\n` +
            `Technical details: ${transcodeErr.message}`
          );
        }
      }

      // ── Phase 1: Get presigned URL(s) ──
      setUploadPhase("presigned");

      console.log(`[Upload] Requesting presigned URL for: ${finalFilename}`);

      const { data: videoPresigned } = await axios.get(
        `${BACKEND}/api/uploadv`,
        {
          params: { 
            filename: finalFilename,  // ✅ Use the MP4 filename
            contentType: "video/mp4",    // ✅ Always use video/mp4 for the actual upload
            type: "video" 
          },
          headers: getAuthHeaders(),
        }
      );

      console.log(`[Upload] Presigned URL key: ${videoPresigned.key}`);
      console.log(`[Upload] Presigned fileUrl: ${videoPresigned.fileUrl}`);

      let thumbnailPresigned = null;
      let croppedThumbBlob = null;

      if (thumbnailSource && thumbnailPreviewUrl) {
        croppedThumbBlob = await getCroppedThumbnailBlob();

        const { data: thumbData } = await axios.get(
          `${BACKEND}/api/uploadv`,
          {
            params: {
              filename: "thumbnail.jpg",
              contentType: "image/jpeg",
              type: "thumbnail",
            },
            headers: getAuthHeaders(),
          }
        );
        thumbnailPresigned = thumbData;
      }

      // ── Phase 2: Upload video to S3 ──
      setUploadPhase("s3");

      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;

        xhr.upload.addEventListener("progress", (e) => {
          if (e.lengthComputable) {
            const pct = Math.round((e.loaded / e.total) * 100);
            setUploadProgress(pct);
            setUploadedBytes(e.loaded);

            const now = Date.now();
            speedSamplesRef.current.push({ bytes: e.loaded, time: now });
            if (speedSamplesRef.current.length > 6) speedSamplesRef.current.shift();
            if (speedSamplesRef.current.length >= 2) {
              const first = speedSamplesRef.current[0];
              const last = speedSamplesRef.current[speedSamplesRef.current.length - 1];
              const elapsed = (last.time - first.time) / 1000;
              if (elapsed > 0) {
                setUploadSpeed((last.bytes - first.bytes) / elapsed);
              }
            }
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            console.log(`[Upload] S3 upload successful: ${videoPresigned.fileUrl}`);
            resolve();
          } else {
            console.error("[Upload] S3 upload failed:", xhr.status, xhr.responseText);
            reject(new Error(`Upload failed (HTTP ${xhr.status}): ${xhr.responseText.substring(0, 200)}`));
          }
        });

        xhr.addEventListener("error", () => {
          reject(new Error(
            "Network error during upload. Check your S3 bucket CORS configuration."
          ));
        });

        xhr.addEventListener("abort", () => reject(new Error("Cancelled")));

        xhr.open("PUT", videoPresigned.uploadUrl);
        xhr.setRequestHeader("Content-Type", "video/mp4"); // ✅ Always MP4
        xhr.send(fileToUpload);
      });

      // ── Phase 3: Upload thumbnail to S3 (if set) ──
      if (thumbnailPresigned && croppedThumbBlob) {
        setUploadPhase("thumbnail");

        await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", thumbnailPresigned.uploadUrl);
          xhr.setRequestHeader("Content-Type", "image/jpeg");
          xhr.addEventListener("load", () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve();
            else reject(new Error(`Thumbnail upload failed (HTTP ${xhr.status})`));
          });
          xhr.addEventListener("error", () => reject(new Error("Thumbnail network error")));
          xhr.send(croppedThumbBlob);
        });
      }

      // ── Phase 4: Save to database ──
      setUploadPhase("saving");
      setUploadProgress(100);
      setUploadSpeed(0);

      const payload = {
        title: title.trim(),
        description: description.trim(),
        s3Key: videoPresigned.key,
        fileUrl: videoPresigned.fileUrl, // ✅ This should now be .mp4
        isShort: false,
        isPublic: true,
        ageRestriction: "none",
      };

      if (thumbnailPresigned) {
        payload.thumbnailUrl = thumbnailPresigned.fileUrl;
        payload.thumbnailKey = thumbnailPresigned.key;
        // FIX: Added snake_case mappings to match DB schema in backend
        payload.thumbnail_url = thumbnailPresigned.fileUrl;
        payload.thumbnail_s3_key = thumbnailPresigned.key;
        payload.thumbnail_key = thumbnailPresigned.key;
      }

      console.log("[Upload] Saving to database:", payload);

      await axios.post(`${BACKEND}/api/uploadv`, payload, {
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      });

      setSuccess(true);
    } catch (err) {
      console.error("[Upload] Error:", err.response || err);
      if (err.message === "Cancelled") {
        setError(null);
      } else {
        setError(err.response?.data?.error || err.message || "Upload failed.");
      }
      setUploading(false);
      setUploadPhase("");
    } finally {
      xhrRef.current = null;
      speedSamplesRef.current = [];
    }
  };

  // ==========================================
  // SUCCESS SCREEN
  // ==========================================
  if (success)
    return (
      <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col items-center justify-center p-6">
        <CheckCircle className="w-20 h-20 text-green-500 mb-6" />
        <h2 className="text-2xl font-bold mb-2">Video Uploaded!</h2>
        <p className="text-zinc-400 mb-8 text-center max-w-md">
          Your video has been uploaded to cloud storage and is now being processed.
          {thumbnailSource
            ? " Your custom thumbnail will appear once processing completes."
            : " A default thumbnail will be generated."}
        </p>
        <button
          onClick={() => navigate("/")}
          className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-full font-semibold transition-colors"
        >
          Go to Home Feed
        </button>
      </div>
    );

  // ==========================================
  // PHASE CONFIG
  // ==========================================
  const phaseConfig = {
    transcode: {
      label: "Converting to MP4...",
      sub: transcodeLog || `.${originalFile?.name?.split('.').pop()?.toUpperCase()} files are auto-converted for playback`,
      Icon: Film,
      progress: transcodeProgress,
    },
    presigned: {
      label: "Preparing upload...",
      sub: "Requesting secure upload URLs",
      Icon: Database,
      progress: null,
    },
    s3: {
      label: "Uploading video to cloud storage",
      sub: `${formatBytes(uploadedBytes)} / ${formatBytes(file?.size || 0)}  •  ${formatSpeed(uploadSpeed)}`,
      Icon: Upload,
      progress: uploadProgress,
    },
    thumbnail: {
      label: "Uploading thumbnail...",
      sub: "Sending your custom thumbnail",
      Icon: ImageIcon,
      progress: null,
    },
    saving: {
      label: "Finalizing...",
      sub: "Saving video details to server",
      Icon: HardDrive,
      progress: null,
    },
  };

  const currentPhase = phaseConfig[uploadPhase];
  const estimatedTimeRemaining =
    uploadPhase === "s3" && uploadSpeed > 0 && file
      ? Math.ceil((file.size - uploadedBytes) / uploadSpeed)
      : null;

  const canUpload = !uploading && file && title.trim();
  const fileNeedsTranscode = file ? needsTranscode(file) : false;

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      {/* Header */}
      <header className="sticky top-0 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/5 z-40 px-4 py-3 flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-lg font-bold">Upload Video</h1>
      </header>

      <div className="max-w-5xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* ========== LEFT COLUMN: PREVIEW + THUMBNAIL ========== */}
        <div className="space-y-4">
          {/* Video Preview */}
          <div className="aspect-video bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 flex items-center justify-center relative">
            {previewUrl && !captureMode ? (
              <>
                <video
                  src={previewUrl}
                  controls
                  className="w-full h-full object-contain"
                  playsInline
                />
                {!uploading && (
                  <button
                    onClick={removeFile}
                    className="absolute top-2 right-2 bg-black/70 hover:bg-red-600 text-white rounded-full w-7 h-7 flex items-center justify-center transition-colors z-10 text-sm"
                    title="Remove video"
                  >
                    <X size={16} />
                  </button>
                )}
              </>
            ) : captureMode ? (
              <div className="w-full h-full flex flex-col bg-black">
                <video
                  ref={frameVideoRef}
                  src={previewUrl}
                  className="flex-1 w-full object-contain"
                  onLoadedMetadata={handleFrameLoaded}
                  muted
                  playsInline
                  preload="auto"
                />
                <div className="px-3 py-2 bg-zinc-900 border-t border-zinc-800 space-y-1.5">
                  <input
                    type="range"
                    min={0}
                    max={frameDuration || 0}
                    step={0.1}
                    value={frameTime}
                    onChange={handleFrameSeek}
                    className="w-full h-1.5 appearance-none bg-zinc-700 rounded-full cursor-pointer accent-blue-500
                      [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5
                      [&::-webkit-slider-thumb]:bg-blue-500 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer
                      [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:bg-blue-500
                      [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>{formatDuration(frameTime)}</span>
                    <span>{formatDuration(frameDuration)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <label className="cursor-pointer flex flex-col items-center justify-center w-full h-full text-zinc-500 hover:text-zinc-300 transition-colors">
                <Upload className="w-12 h-12 mb-2" />
                <span className="text-sm">Select Video File</span>
                <span className="text-xs text-zinc-600 mt-1">
                  (MP4, WebM, MOV up to 2GB)
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            )}
          </div>

          {/* File info */}
          {file && (
            <div className="text-xs text-zinc-400 bg-zinc-900/50 rounded-lg border border-zinc-800 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="font-medium text-zinc-300 truncate pr-2">
                  {fileNeedsTranscode ? `${file.name} → ${file.name.replace(/\.\w+$/, '.mp4')}` : file.name}
                </p>
                {fileNeedsTranscode && (
                  <span className="shrink-0 text-[10px] font-medium text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Film className="w-3 h-3" />
                    Will convert
                  </span>
                )}
              </div>
              <p>
                {formatBytes(file.size)} • {file.type}
              </p>
              {fileNeedsTranscode && (
                <p className="text-amber-400/70 text-[11px] leading-relaxed">
                  .{originalFile?.name?.split('.').pop()} files don't play in browsers. 
                  Will be converted to MP4 before upload.
                </p>
              )}
            </div>
          )}

          {/* ===== THUMBNAIL SECTION ===== */}
          {file && !uploading && (
            <div className="bg-zinc-900/50 rounded-xl border border-zinc-800 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-zinc-400" />
                  Thumbnail
                </h3>
                {thumbnailSource && (
                  <span className="text-[10px] font-medium text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full">
                    Custom
                  </span>
                )}
              </div>

              {!thumbnailSource && !captureMode && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={startFrameCapture}
                      className="flex flex-col items-center gap-2 p-4 rounded-lg border border-zinc-700 hover:border-blue-500/50 hover:bg-zinc-800/50 transition-all group"
                      type="button"
                    >
                      <div className="w-10 h-10 rounded-full bg-zinc-800 group-hover:bg-blue-500/10 flex items-center justify-center transition-colors">
                        <Camera className="w-5 h-5 text-zinc-400 group-hover:text-blue-400 transition-colors" />
                      </div>
                      <span className="text-xs font-medium text-zinc-300">From Video</span>
                    </button>
                    <button
                      onClick={() => thumbInputRef.current?.click()}
                      className="flex flex-col items-center gap-2 p-4 rounded-lg border border-zinc-700 hover:border-blue-500/50 hover:bg-zinc-800/50 transition-all group"
                      type="button"
                    >
                      <div className="w-10 h-10 rounded-full bg-zinc-800 group-hover:bg-blue-500/10 flex items-center justify-center transition-colors">
                        <ImagePlus className="w-5 h-5 text-zinc-400 group-hover:text-blue-400 transition-colors" />
                      </div>
                      <span className="text-xs font-medium text-zinc-300">Upload Image</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-zinc-500 leading-relaxed">
                    Choose a frame from your video or upload a custom image.
                    Recommended: 1280×720 (16:9), JPG or PNG under 10MB.
                  </p>
                </div>
              )}

              {captureMode && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <Crop className="w-3.5 h-3.5" />
                    <span>Scrub to the frame you want, then capture it.</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCaptureMode(false)}
                      className="flex-1 py-2 text-sm rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition-colors"
                      type="button"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={captureFrame}
                      className="flex-1 py-2 text-sm rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors flex items-center justify-center gap-2"
                      type="button"
                    >
                      <Camera className="w-4 h-4" />
                      Capture Frame
                    </button>
                  </div>
                </div>
              )}

              {thumbnailSource && !captureMode && thumbnailPreviewUrl && (
                <div className="space-y-3">
                  <div
                    ref={cropContainerRef}
                    className="relative w-full rounded-lg overflow-hidden bg-black border border-zinc-700 select-none"
                    style={{ aspectRatio: "16/9" }}
                    onMouseDown={handleDragStart}
                    onTouchStart={handleDragStart}
                  >
                    <img
                      src={thumbnailPreviewUrl}
                      alt="Thumbnail preview"
                      className="w-full h-auto pointer-events-none"
                      style={{
                        transform: `translateY(${cropOffsetY}px)`,
                        transition: isDragging ? "none" : "transform 0.1s ease-out",
                      }}
                      onLoad={handleThumbImageLoad}
                      draggable={false}
                    />
                    {thumbImgDims && thumbImgDims.displayHeight > thumbImgDims.containerHeight && (
                      <div className="absolute inset-x-0 top-0 bottom-0 flex items-center justify-center pointer-events-none">
                        <div
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-opacity ${
                            isDragging ? "opacity-0" : "opacity-70"
                          }`}
                          style={{ background: "rgba(0,0,0,0.6)" }}
                        >
                          <GripVertical className="w-3 h-3" />
                          Drag to reposition
                        </div>
                      </div>
                    )}
                    <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-medium bg-black/60 text-zinc-300">
                      16:9
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={removeThumbnail}
                      className="flex-1 py-2 text-xs rounded-lg border border-zinc-700 text-zinc-400 hover:text-red-400 hover:border-red-400/30 transition-colors"
                      type="button"
                    >
                      Remove
                    </button>
                    <button
                      onClick={() => {
                        removeThumbnail();
                        setTimeout(() => startFrameCapture(), 50);
                      }}
                      className="flex-1 py-2 text-xs rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition-colors"
                      type="button"
                    >
                      Change Frame
                    </button>
                    <button
                      onClick={() => {
                        removeThumbnail();
                        setTimeout(() => thumbInputRef.current?.click(), 50);
                      }}
                      className="flex-1 py-2 text-xs rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition-colors"
                      type="button"
                    >
                      Upload New
                    </button>
                  </div>
                </div>
              )}

              <input
                ref={thumbInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleThumbnailUpload}
                className="hidden"
                disabled={uploading}
              />
            </div>
          )}

          <div className="text-xs text-zinc-500 p-3 bg-zinc-900/50 rounded-lg border border-zinc-800 flex gap-2">
            <ImageIcon className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {thumbnailSource
                ? "Your custom thumbnail will be used."
                : "If no thumbnail is set, one will be generated automatically."}
            </span>
          </div>
        </div>

        {/* ========== RIGHT COLUMN: FORM ========== */}
        <div className="space-y-5">
          {uploading && currentPhase && (
            <div className="bg-zinc-900 border border-blue-500/30 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-3">
                <currentPhase.Icon className={`w-5 h-5 ${uploadPhase === 'transcode' ? 'text-amber-400' : 'text-blue-400'} animate-pulse`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">{currentPhase.label}</p>
                  <p className="text-xs text-zinc-500 truncate">{currentPhase.sub}</p>
                </div>
              </div>

              {currentPhase.progress !== null ? (
                <>
                  <div className="w-full bg-zinc-800 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ease-out ${uploadPhase === 'transcode' ? 'bg-amber-500' : 'bg-blue-500'}`}
                      style={{ width: `${currentPhase.progress}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>{currentPhase.progress}%</span>
                    {uploadPhase === 'transcode' && (
                      <span className="flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Don't close this tab
                      </span>
                    )}
                    {estimatedTimeRemaining !== null && estimatedTimeRemaining > 0 && (
                      <span>~{estimatedTimeRemaining}s remaining</span>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Please wait...</span>
                </div>
              )}

              {uploadPhase === "s3" && (
                <button
                  onClick={handleCancelUpload}
                  className="text-xs text-zinc-500 hover:text-red-400 transition-colors mt-1"
                  type="button"
                >
                  Cancel upload
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="bg-red-900/30 border border-red-800 text-red-400 text-sm p-3 rounded-lg flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="whitespace-pre-wrap break-words">{error}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">
              Title <span className="text-red-400">*</span>
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 100))}
              placeholder="Add a title that describes your video"
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 transition-colors"
              maxLength={100}
              disabled={uploading}
            />
            <p className="text-xs text-zinc-600 text-right mt-1">
              {title.length}/100
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 5000))}
              placeholder="Tell viewers about your video"
              rows={5}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 resize-none transition-colors"
              maxLength={5000}
              disabled={uploading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 appearance-none transition-colors"
              disabled={uploading}
            >
              {[
                "general",
                "gaming",
                "music",
                "education",
                "sports",
                "entertainment",
              ].map((c) => (
                <option key={c} value={c} className="bg-zinc-900">
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">
              Tags
            </label>
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={addTag}
              placeholder="Press Enter to add a tag"
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 transition-colors"
              disabled={uploading || tags.length >= 15}
            />
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="bg-zinc-800 text-zinc-300 px-2.5 py-1 rounded-md text-xs flex items-center gap-1.5"
                  >
                    #{t}
                    <button
                      onClick={() => removeTag(t)}
                      disabled={uploading}
                      className="text-zinc-500 hover:text-red-400 transition-colors disabled:opacity-30"
                      type="button"
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            )}
            <p className="text-xs text-zinc-600 mt-1">{tags.length}/15 tags</p>
          </div>

          {thumbnailSource && !uploading && (
            <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-3 flex items-center gap-3">
              <div className="w-16 h-9 rounded overflow-hidden bg-zinc-800 shrink-0">
                <img
                  src={thumbnailPreviewUrl}
                  alt="Thumb"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-blue-300">Custom thumbnail selected</p>
                <p className="text-[11px] text-zinc-500">Will be uploaded with your video</p>
              </div>
              <button
                onClick={removeThumbnail}
                className="text-zinc-500 hover:text-red-400 transition-colors"
                type="button"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={!canUpload}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-800 disabled:text-zinc-600 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors"
            type="button"
          >
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Upload className="w-5 h-5" />
            )}
            {uploading
              ? uploadPhase === "transcode"
                ? `Converting... ${transcodeProgress}%`
                : uploadPhase === "s3"
                  ? `Uploading... ${uploadProgress}%`
                  : "Processing..."
              : fileNeedsTranscode
                ? "Convert & Upload"
                : "Upload Video"}
          </button>

          <p className="text-xs text-zinc-600 text-center">
            By uploading, you agree to our Terms of Service and Community
            Guidelines.
          </p>
        </div>
      </div>
    </div>
  );
}
