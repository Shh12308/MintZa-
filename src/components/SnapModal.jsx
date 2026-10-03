import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

const BACKEND =
  "https://quick-production-b60d.up.railway.app";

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

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [facingMode, setFacingMode] = useState("user");

  const [mediaFile, setMediaFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [caption, setCaption] = useState("");

  const [isVideo, setIsVideo] = useState(false);
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] =
    useState(null);

  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  // --------------------------------------------------
  // STOP CAMERA
  // --------------------------------------------------

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current
        .getTracks()
        .forEach((track) => track.stop());

      streamRef.current = null;
    }

    setCameraReady(false);
  }, []);

  // --------------------------------------------------
  // START CAMERA
  // --------------------------------------------------

  const startCamera = useCallback(async () => {
    if (!isOpen) {
      return;
    }

    setCameraError("");

    try {
      stopCamera();

      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode,
          },
          audio: true,
        });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;

        await videoRef.current.play().catch(() => {});
      }

      setCameraReady(true);
    } catch (error) {
      console.error(
        "Failed to start Snap camera:",
        error
      );

      setCameraError(
        "Camera access was denied or is unavailable."
      );

      setCameraReady(false);
    }
  }, [isOpen, facingMode, stopCamera]);

  // --------------------------------------------------
  // OPEN / CLOSE CAMERA
  // --------------------------------------------------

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

  // --------------------------------------------------
  // CLEAN PREVIEW URL
  // --------------------------------------------------

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // --------------------------------------------------
  // RESET
  // --------------------------------------------------

  const resetSnap = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setMediaFile(null);
    setPreviewUrl("");
    setCaption("");
    setIsVideo(false);
    setRecording(false);
    setMediaRecorder(null);
    setSendError("");
  };

  // --------------------------------------------------
  // CLOSE
  // --------------------------------------------------

  const handleClose = () => {
    if (recording && mediaRecorder) {
      try {
        mediaRecorder.stop();
      } catch {}
    }

    stopCamera();
    resetSnap();
    onClose?.();
  };

  // --------------------------------------------------
  // SWITCH CAMERA
  // --------------------------------------------------

  const switchCamera = async () => {
    if (recording) {
      return;
    }

    setFacingMode((current) =>
      current === "user"
        ? "environment"
        : "user"
    );
  };

  // --------------------------------------------------
  // TAKE PHOTO
  // --------------------------------------------------

  const takePhoto = () => {
    if (
      !videoRef.current ||
      !canvasRef.current ||
      !cameraReady
    ) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    const width = video.videoWidth;
    const height = video.videoHeight;

    if (!width || !height) {
      return;
    }

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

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

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return;
        }

        const file = new File(
          [blob],
          `snap-${Date.now()}.jpg`,
          {
            type: "image/jpeg",
          }
        );

        const url = URL.createObjectURL(file);

        stopCamera();

        setMediaFile(file);
        setPreviewUrl(url);
        setIsVideo(false);
      },
      "image/jpeg",
      0.92
    );
  };

  // --------------------------------------------------
  // START VIDEO RECORDING
  // --------------------------------------------------

  const startRecording = () => {
    if (
      !streamRef.current ||
      recording
    ) {
      return;
    }

    const stream = streamRef.current;

    let recorder;

    try {
      recorder = new MediaRecorder(stream, {
        mimeType: "video/webm",
      });
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch (error) {
        console.error(
          "MediaRecorder unavailable:",
          error
        );

        setCameraError(
          "Video recording is not supported on this device."
        );

        return;
      }
    }

    const chunks = [];

    recorder.ondataavailable = (event) => {
      if (event.data?.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, {
        type:
          recorder.mimeType ||
          "video/webm",
      });

      const file = new File(
        [blob],
        `snap-${Date.now()}.webm`,
        {
          type:
            recorder.mimeType ||
            "video/webm",
        }
      );

      const url = URL.createObjectURL(file);

      stopCamera();

      setMediaFile(file);
      setPreviewUrl(url);
      setIsVideo(true);
      setRecording(false);
      setMediaRecorder(null);
    };

    recorder.onerror = (event) => {
      console.error(
        "Snap recording error:",
        event
      );

      setRecording(false);
      setMediaRecorder(null);

      setCameraError(
        "Unable to record video."
      );
    };

    recorder.start();

    setMediaRecorder(recorder);
    setRecording(true);

    // Snapchat-style short recording limit.
    setTimeout(() => {
      if (recorder.state === "recording") {
        recorder.stop();
      }
    }, 10000);
  };

  // --------------------------------------------------
  // STOP VIDEO RECORDING
  // --------------------------------------------------

  const stopRecording = () => {
    if (
      mediaRecorder &&
      mediaRecorder.state === "recording"
    ) {
      mediaRecorder.stop();
    }
  };

  // --------------------------------------------------
  // FILE PICKER
  // --------------------------------------------------

  const handleFileSelected = (
    event
  ) => {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    if (
      !file.type.startsWith("image/") &&
      !file.type.startsWith("video/")
    ) {
      setSendError(
        "Please select an image or video."
      );

      return;
    }

    stopCamera();

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const url =
      URL.createObjectURL(file);

    setMediaFile(file);
    setPreviewUrl(url);
    setIsVideo(
      file.type.startsWith("video/")
    );
    setSendError("");

    event.target.value = "";
  };

  // --------------------------------------------------
  // SEND SNAP
  // --------------------------------------------------

  const sendSnap = async () => {
    if (!chatId) {
      setSendError(
        "Chat ID is missing."
      );

      return;
    }

    if (!mediaFile) {
      setSendError(
        "Take a photo, record a video, or select media first."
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

      const formData = new FormData();

      formData.append(
        "media",
        mediaFile
      );

      formData.append(
        "chatId",
        String(chatId)
      );

      formData.append(
        "type",
        isVideo ? "video" : "image"
      );

      if (caption.trim()) {
        formData.append(
          "caption",
          caption.trim()
        );
      }

      const response = await fetch(
        `${BACKEND}/api/chats/${chatId}/snaps`,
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

  // --------------------------------------------------
  // DON'T RENDER
  // --------------------------------------------------

  if (!isOpen) {
    return null;
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="fixed inset-0 z-[9999] bg-black text-white">
      {/* CAMERA / PREVIEW */}
      <div className="absolute inset-0">
        {previewUrl ? (
          isVideo ? (
            <video
              src={previewUrl}
              className="w-full h-full object-cover"
              controls
              autoPlay
              loop
              playsInline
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

        {/* DARK GRADIENT */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/60 via-transparent to-black/70" />
      </div>

      {/* TOP BAR */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+18px)]">
        <button
          type="button"
          onClick={handleClose}
          className="w-11 h-11 rounded-full bg-black/40 backdrop-blur flex items-center justify-center text-2xl"
          aria-label="Close"
        >
          ×
        </button>

        {streak > 0 && (
          <div className="px-4 py-2 rounded-full bg-black/50 backdrop-blur text-sm font-bold">
            🔥 {streak}
          </div>
        )}

        {!previewUrl ? (
          <button
            type="button"
            onClick={switchCamera}
            disabled={recording}
            className="w-11 h-11 rounded-full bg-black/40 backdrop-blur flex items-center justify-center text-xl disabled:opacity-40"
            aria-label="Switch camera"
          >
            🔄
          </button>
        ) : (
          <button
            type="button"
            onClick={resetSnap}
            className="px-4 py-2 rounded-full bg-black/50 backdrop-blur text-sm font-semibold"
          >
            Retake
          </button>
        )}
      </div>

      {/* CAMERA ERROR */}
      {cameraError && !previewUrl && (
        <div className="absolute left-5 right-5 top-28 z-20 rounded-2xl bg-red-500/20 border border-red-400/30 p-4 text-sm text-red-200">
          {cameraError}
        </div>
      )}

      {/* PREVIEW CONTROLS */}
      {previewUrl ? (
        <div className="absolute bottom-0 left-0 right-0 z-20 p-5 pb-[calc(env(safe-area-inset-bottom)+20px)]">
          {/* CAPTION */}
          <div className="mb-4">
            <input
              type="text"
              value={caption}
              onChange={(event) =>
                setCaption(
                  event.target.value
                )
              }
              maxLength={200}
              placeholder="Add a caption..."
              className="w-full rounded-2xl bg-black/60 backdrop-blur border border-white/10 px-4 py-3 text-white placeholder-gray-400 outline-none focus:border-white/30"
            />
          </div>

          {sendError && (
            <div className="mb-3 rounded-xl bg-red-500/20 border border-red-500/20 px-4 py-3 text-sm text-red-300">
              {sendError}
            </div>
          )}

          <button
            type="button"
            onClick={sendSnap}
            disabled={sending}
            className="w-full rounded-2xl bg-white text-black py-4 font-bold text-base disabled:opacity-50"
          >
            {sending
              ? "Sending..."
              : "Send Snap ➤"}
          </button>
        </div>
      ) : (
        /* CAMERA CONTROLS */
        <div className="absolute bottom-0 left-0 right-0 z-20 pb-[calc(env(safe-area-inset-bottom)+24px)]">
          <div className="flex items-center justify-center gap-8">
            {/* GALLERY */}
            <button
              type="button"
              onClick={() =>
                fileInputRef.current?.click()
              }
              className="w-12 h-12 rounded-full bg-black/50 backdrop-blur flex items-center justify-center text-xl"
              aria-label="Choose from gallery"
            >
              🖼️
            </button>

            {/* CAMERA / RECORD */}
            <button
              type="button"
              onClick={
                recording
                  ? stopRecording
                  : takePhoto
              }
              disabled={!cameraReady}
              className={`w-20 h-20 rounded-full border-4 border-white flex items-center justify-center ${
                recording
                  ? "bg-red-500"
                  : "bg-white/20"
              } disabled:opacity-40`}
              aria-label={
                recording
                  ? "Stop recording"
                  : "Take photo"
              }
            >
              {recording ? (
                <div className="w-7 h-7 rounded-md bg-white" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-white" />
              )}
            </button>

            {/* VIDEO */}
            <button
              type="button"
              onClick={
                recording
                  ? stopRecording
                  : startRecording
              }
              disabled={!cameraReady}
              className="w-12 h-12 rounded-full bg-black/50 backdrop-blur flex items-center justify-center text-xl disabled:opacity-40"
              aria-label={
                recording
                  ? "Stop recording"
                  : "Record video"
              }
            >
              {recording ? "⏹️" : "🎥"}
            </button>
          </div>

          <div className="text-center mt-4 text-xs text-white/60">
            Tap the large button for a photo
            {" • "}
            Use 🎥 for a video
          </div>
        </div>
      )}

      {/* HIDDEN FILE INPUT */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        capture="environment"
        className="hidden"
        onChange={handleFileSelected}
      />
    </div>
  );
}
