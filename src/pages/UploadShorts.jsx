import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import "./UploadShorts.css";

import { useLocation, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Camera,
  Check,
  ChevronLeft,
  Clapperboard,
  FlipHorizontal,
  Image as ImageIcon,
  Music,
  Pause,
  Play,
  Scissors,
  Settings2,
  UploadCloud,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";

import UploadProgress from "../components/UploadProgress";

const MAX_DURATION = 60;

const ffmpeg = new FFmpeg();

export default function UploadShorts() {
  const navigate = useNavigate();
  const location = useLocation();

  const incomingSound =
    location.state?.sound;

  const soundId =
    location.state?.soundId ||
    incomingSound?.id ||
    null;

  const soundName =
    location.state?.soundName ||
    incomingSound?.name ||
    null;

  const soundArtist =
    location.state?.soundArtist ||
    incomingSound?.artist ||
    null;

  const soundCover =
    location.state?.soundCover ||
    incomingSound?.cover ||
    null;

  const videoRef = useRef(null);
  const previewRef = useRef(null);
  const fileInputRef = useRef(null);
  const cameraStream = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const startTimeRef = useRef(0);
  const pausedTimeRef = useRef(0);
  const pauseStartedRef = useRef(0);
  const mountedRef = useRef(true);

  const [step, setStep] = useState("create");

  const [cameraFacing, setCameraFacing] =
    useState("user");

  const [cameraReady, setCameraReady] =
    useState(false);

  const [cameraError, setCameraError] =
    useState("");

  const [recording, setRecording] =
    useState(false);

  const [paused, setPaused] =
    useState(false);

  const [duration, setDuration] =
    useState(0);

  const [recordLimit, setRecordLimit] =
    useState(60);

  const [file, setFile] =
    useState(null);

  const [previewUrl, setPreviewUrl] =
    useState("");

  const [caption, setCaption] =
    useState("");

  const [trimStart, setTrimStart] =
    useState(0);

  const [trimEnd, setTrimEnd] =
    useState(60);

  const [videoDuration, setVideoDuration] =
    useState(0);

  const [coverTime, setCoverTime] =
    useState(0);

  const [coverFile, setCoverFile] =
    useState(null);

  const [visibility, setVisibility] =
    useState("public");

  const [allowComments, setAllowComments] =
    useState(true);

  const [allowSharing, setAllowSharing] =
    useState(true);

  const [originalVolume, setOriginalVolume] =
    useState(100);

  const [soundVolume, setSoundVolume] =
    useState(100);

  const [showSettings, setShowSettings] =
    useState(false);

  const [isPlaying, setIsPlaying] =
    useState(false);

  const [processing, setProcessing] =
    useState(false);

  const [ffmpegReady, setFfmpegReady] =
    useState(false);

  const [uploading, setUploading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [showSound, setShowSound] =
    useState(false);

  /* -------------------------------------------------- */
  /* CLEANUP                                            */
  /* -------------------------------------------------- */

  const stopCamera = useCallback(() => {
    cameraStream.current
      ?.getTracks()
      .forEach(track => track.stop());

    cameraStream.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraReady(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      stopCamera();

      clearInterval(timerRef.current);

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [stopCamera]);

  /* -------------------------------------------------- */
  /* CAMERA                                             */
  /* -------------------------------------------------- */

  const startCamera = useCallback(async () => {
    setCameraError("");
    setCameraReady(false);

    stopCamera();

    try {
      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode:
              cameraFacing === "user"
                ? "user"
                : "environment",
            width: { ideal: 1080 },
            height: { ideal: 1920 },
            frameRate: { ideal: 30 },
          },
          audio: true,
        });

      if (!mountedRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }

      cameraStream.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setCameraReady(true);

    } catch (err) {
      console.error(err);

      setCameraError(
        "Unable to access your camera. Check your browser permissions."
      );
    }
  }, [cameraFacing, stopCamera]);

  useEffect(() => {
    if (step === "create") {
      startCamera();
    } else {
      stopCamera();
    }
  }, [step, startCamera, stopCamera]);

  /* -------------------------------------------------- */
  /* RECORDING                                          */
  /* -------------------------------------------------- */

  const startRecording = () => {
    if (!cameraStream.current) return;

    if (!window.MediaRecorder) {
      setError("Recording is not supported by this browser.");
      return;
    }

    try {
      chunksRef.current = [];
      pausedTimeRef.current = 0;

      const types = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
        "video/mp4",
      ];

      const mimeType = types.find(type =>
        MediaRecorder.isTypeSupported(type)
      );

      const recorder = new MediaRecorder(
        cameraStream.current,
        mimeType ? { mimeType } : undefined
      );

      recorder.ondataavailable = event => {
        if (event.data?.size) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        setError("Recording failed.");
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "video/webm",
        });

        const extension =
          blob.type.includes("mp4") ? "mp4" : "webm";

        const recorded = new File(
          [blob],
          `mintza-short-${Date.now()}.${extension}`,
          { type: blob.type }
        );

        loadVideo(recorded);
      };

      recorderRef.current = recorder;

      startTimeRef.current = Date.now();

      setDuration(0);
      setRecording(true);
      setPaused(false);
      setError("");

      recorder.start(250);

      timerRef.current = setInterval(() => {
        const elapsed =
          (Date.now() - startTimeRef.current -
            pausedTimeRef.current) / 1000;

        const seconds = Math.floor(elapsed);

        setDuration(seconds);

        if (seconds >= recordLimit) {
          stopRecording();
        }
      }, 200);

    } catch (err) {
      console.error(err);
      setError("Could not start recording.");
    }
  };

  const pauseRecording = () => {
    if (recorderRef.current?.state !== "recording") return;

    recorderRef.current.pause();

    pauseStartedRef.current = Date.now();

    setPaused(true);
  };

  const resumeRecording = () => {
    if (recorderRef.current?.state !== "paused") return;

    pausedTimeRef.current +=
      Date.now() - pauseStartedRef.current;

    recorderRef.current.resume();

    setPaused(false);
  };

  const stopRecording = () => {
    clearInterval(timerRef.current);

    const recorder = recorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }

    setRecording(false);
    setPaused(false);
  };

  /* -------------------------------------------------- */
  /* VIDEO LOADING                                      */
  /* -------------------------------------------------- */

  const loadVideo = selectedFile => {
    if (!selectedFile?.type.startsWith("video/")) {
      setError("Please select a valid video.");
      return;
    }

    if (selectedFile.size > 500 * 1024 * 1024) {
      setError("Video must be smaller than 500 MB.");
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const url = URL.createObjectURL(selectedFile);

    setFile(selectedFile);
    setPreviewUrl(url);
    setCoverFile(null);
    setVideoDuration(0);
    setTrimStart(0);
    setTrimEnd(60);
    setCoverTime(0);
    setError("");
    setStep("edit");
  };

  const handleVideoMetadata = event => {
    const seconds = event.currentTarget.duration;

    if (!Number.isFinite(seconds)) return;

    setVideoDuration(seconds);
    setTrimEnd(Math.min(seconds, MAX_DURATION));
  };

  /* -------------------------------------------------- */
  /* FFMPEG INITIALIZATION                              */
  /* -------------------------------------------------- */

  const loadFFmpeg = async () => {
    if (ffmpeg.loaded) {
      setFfmpegReady(true);
      return;
    }

    try {
      const baseURL =
        "https://unpkg.com/@ffmpeg/core@0.12.10/dist/umd";

      await ffmpeg.load({
        coreURL: await toBlobURL(
          `${baseURL}/ffmpeg-core.js`,
          "text/javascript"
        ),
        wasmURL: await toBlobURL(
          `${baseURL}/ffmpeg-core.wasm`,
          "application/wasm"
        ),
      });

      setFfmpegReady(true);

    } catch (err) {
      console.error(err);
      setError("Unable to load the video editor.");
      throw err;
    }
  };

  /* -------------------------------------------------- */
  /* REAL VIDEO TRIMMING                                 */
  /* -------------------------------------------------- */

  const trimVideo = async () => {
    if (!file) return;

    const length = trimEnd - trimStart;

    if (length <= 0 || length > MAX_DURATION) {
      setError("Select a video section between 0 and 60 seconds.");
      return;
    }

    setProcessing(true);
    setError("");

    try {
      await loadFFmpeg();

      const extension =
        file.type.includes("mp4") ? "mp4" : "webm";

      const inputName = `input.${extension}`;
      const outputName = "mintza-output.mp4";

      await ffmpeg.writeFile(
        inputName,
        await fetchFile(file)
      );

      await ffmpeg.exec([
        "-ss", String(trimStart),
        "-i", inputName,
        "-t", String(length),
        "-map", "0:v:0",
        "-map", "0:a?",
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-crf", "23",
        "-c:a", "aac",
        "-movflags", "+faststart",
        "-y",
        outputName,
      ]);

      const output = await ffmpeg.readFile(outputName);

      const result = new File(
        [output],
        `mintza-short-${Date.now()}.mp4`,
        { type: "video/mp4" }
      );

      await ffmpeg.deleteFile(inputName);
      await ffmpeg.deleteFile(outputName);

      const newUrl = URL.createObjectURL(result);

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

      setFile(result);
      setPreviewUrl(newUrl);
      setVideoDuration(length);
      setTrimStart(0);
      setTrimEnd(length);
      setCoverTime(0);
      setCoverFile(null);
      setStep("cover");

    } catch (err) {
      console.error(err);
      setError("Video trimming failed. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  /* -------------------------------------------------- */
  /* COVER IMAGE                                        */
  /* -------------------------------------------------- */

  const captureCover = () => {
    const video = previewRef.current;

    if (!video) return;

    const canvas = document.createElement("canvas");

    canvas.width = 720;
    canvas.height = 1280;

    const ctx = canvas.getContext("2d");

    const videoRatio =
      video.videoWidth / video.videoHeight;

    const targetRatio = 720 / 1280;

    let width = video.videoWidth;
    let height = video.videoHeight;

    if (videoRatio > targetRatio) {
      width = height * targetRatio;
    } else {
      height = width / targetRatio;
    }

    ctx.drawImage(
      video,
      (video.videoWidth - width) / 2,
      (video.videoHeight - height) / 2,
      width,
      height,
      0,
      0,
      720,
      1280
    );

    canvas.toBlob(blob => {
      if (!blob) return;

      setCoverFile(
        new File(
          [blob],
          "mintza-cover.jpg",
          { type: "image/jpeg" }
        )
      );
    }, "image/jpeg", 0.9);
  };

  const selectCoverTime = value => {
    const next = Number(value);

    setCoverTime(next);

    if (previewRef.current) {
      previewRef.current.currentTime = next;
    }
  };

  /* -------------------------------------------------- */
  /* PREVIEW                                            */
  /* -------------------------------------------------- */

  const togglePlayback = async () => {
    const video = previewRef.current;

    if (!video) return;

    if (video.paused) {
      await video.play();
    } else {
      video.pause();
    }
  };

  /* -------------------------------------------------- */
  /* PUBLISH                                            */
  /* -------------------------------------------------- */

  const publish = () => {
    if (!file || !caption.trim()) {
      setError("Please add a caption before posting.");
      return;
    }

    setError("");
    setUploading(true);
  };

  const completeUpload = data => {
    setUploading(false);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    navigate(
      soundId ? `/sound/${soundId}` : "/"
    );
  };

  /* -------------------------------------------------- */
  /* HELPERS                                            */
  /* -------------------------------------------------- */

  const formatTime = value => {
    const seconds = Math.max(0, Math.floor(value || 0));

    return `${Math.floor(seconds / 60)}:${String(
      seconds % 60
    ).padStart(2, "0")}`;
  };

  const changeStep = next => {
    setError("");
    setStep(next);
  };

  /* -------------------------------------------------- */
  /* RENDER                                             */
  /* -------------------------------------------------- */

  return (
    <div className="mintza-creator">

      <header className="creator-header">
        <button onClick={() => {
          if (recording) stopRecording();
          navigate(-1);
        }}>
          <ArrowLeft />
        </button>

        <strong>
          {step === "create" ? "Create Short" :
           step === "edit" ? "Edit video" :
           step === "cover" ? "Choose cover" :
           "Publish Short"}
        </strong>

        {step !== "create" && (
          <button onClick={() => changeStep("create")}>
            <X />
          </button>
        )}
      </header>

      {step === "create" && (
        <main className="creator-camera">

          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={
              cameraFacing === "user" ? "mirror" : ""
            }
          />

          {!cameraReady && (
            <div className="camera-message">
              {cameraError || "Starting camera..."}
              {cameraError && (
                <button onClick={startCamera}>
                  Try again
                </button>
              )}
            </div>
          )}

          <div className="camera-top-controls">
            <div className="duration-options">
              {[15, 30, 60].map(seconds => (
                <button
                  key={seconds}
                  className={
                    recordLimit === seconds ? "active" : ""
                  }
                  disabled={recording}
                  onClick={() => setRecordLimit(seconds)}
                >
                  {seconds}s
                </button>
              ))}
            </div>

            <button
              onClick={() =>
                setShowSound(true)
              }
            >
              <Music size={18} />
              {soundName || "Add sound"}
            </button>
          </div>

          {recording && (
            <div className="recording-timer">
              <span />
              {formatTime(duration)} / {formatTime(recordLimit)}
              {paused ? " · PAUSED" : ""}
            </div>
          )}

          <div className="camera-tools">
            <button
              disabled={recording}
              onClick={() => setCameraFacing(
                current =>
                  current === "user" ? "environment" : "user"
              )}
            >
              <FlipHorizontal />
              Flip
            </button>

            <button
              disabled={recording}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageIcon />
              Upload
            </button>

            <input
              ref={fileInputRef}
              hidden
              type="file"
              accept="video/*"
              onChange={event => {
                const selected = event.target.files?.[0];
                if (selected) loadVideo(selected);
                event.target.value = "";
              }}
            />
          </div>

          <div className="camera-bottom">
            {!recording ? (
              <button
                className="record-circle"
                disabled={!cameraReady}
                onClick={startRecording}
              >
                <span />
              </button>
            ) : (
              <div className="record-controls">
                <button onClick={
                  paused ? resumeRecording : pauseRecording
                }>
                  {paused ? <Play /> : <Pause />}
                </button>

                <button
                  className="stop-record"
                  onClick={stopRecording}
                >
                  <span />
                </button>
              </div>
            )}
          </div>
        </main>
      )}

      {step === "edit" && file && (
        <main className="creator-editor">

          <div className="editor-preview">
            <video
              ref={previewRef}
              src={previewUrl}
              playsInline
              controls
              onLoadedMetadata={handleVideoMetadata}
            />
          </div>

          <div className="editor-section">
            <h3>
              <Scissors size={18} />
              Trim video
            </h3>

            <p>
              Select the section you want to publish.
              Maximum 60 seconds.
            </p>

            <div className="trim-times">
              <span>Start: {formatTime(trimStart)}</span>
              <span>End: {formatTime(trimEnd)}</span>
            </div>

            <label>Start</label>
            <input
              type="range"
              min="0"
              max={Math.max(0, videoDuration)}
              step="0.1"
              value={trimStart}
              onChange={event => {
                const next = Number(event.target.value);
                setTrimStart(Math.min(next, trimEnd - 0.1));
              }}
            />

            <label>End</label>
            <input
              type="range"
              min="0"
              max={videoDuration || 60}
              step="0.1"
              value={Math.min(trimEnd, videoDuration || 60)}
              onChange={event => {
                const next = Number(event.target.value);
                setTrimEnd(Math.max(next, trimStart + 0.1));
              }}
            />

            <p>
              Selected duration: {formatTime(trimEnd - trimStart)}
            </p>
          </div>

          <div className="editor-section">
            <h3>
              <Volume2 size={18} />
              Audio
            </h3>

            <label>Original video volume: {originalVolume}%</label>
            <input
              type="range"
              min="0"
              max="100"
              value={originalVolume}
              onChange={event =>
                setOriginalVolume(Number(event.target.value))
              }
            />

            <label>Music volume: {soundVolume}%</label>
            <input
              type="range"
              min="0"
              max="100"
              value={soundVolume}
              onChange={event =>
                setSoundVolume(Number(event.target.value))
              }
            />

            <div className="sound-info">
              <Music />
              <div>
                <strong>{soundName || "Original Sound"}</strong>
                <small>{soundArtist || "No music selected"}</small>
              </div>
            </div>
          </div>

          <button
            className="primary-button"
            disabled={processing}
            onClick={trimVideo}
          >
            {processing
              ? "Processing video..."
              : "Apply trim and continue"}
          </button>
        </main>
      )}

      {step === "cover" && file && (
        <main className="creator-cover">

          <div className="cover-preview">
            <video
              ref={previewRef}
              src={previewUrl}
              playsInline
              onLoadedMetadata={event => {
                setVideoDuration(event.currentTarget.duration);
                event.currentTarget.currentTime = coverTime;
              }}
            />

            {coverFile && (
              <img
                src={URL.createObjectURL(coverFile)}
                alt="Selected cover"
              />
            )}
          </div>

          <h3>Choose your cover</h3>

          <p>
            Select the frame viewers will see in the Shorts feed.
          </p>

          <input
            type="range"
            min="0"
            max={Math.max(0, videoDuration - 0.1)}
            step="0.1"
            value={coverTime}
            onChange={event => selectCoverTime(event.target.value)}
          />

          <span>{formatTime(coverTime)}</span>

          <button
            className="secondary-button"
            onClick={captureCover}
          >
            <ImageIcon size={18} />
            Use this frame as cover
          </button>

          <button
            className="primary-button"
            onClick={() => changeStep("publish")}
          >
            Continue
          </button>
        </main>
      )}

      {step === "publish" && file && (
        <main className="creator-publish">

          <div className="publish-video">
            <video
              src={previewUrl}
              controls
              playsInline
            />

            <button onClick={() => changeStep("cover")}>
              Change cover
            </button>
          </div>

          <label>Caption</label>

          <textarea
            value={caption}
            onChange={event =>
              setCaption(event.target.value.slice(0, 2200))
            }
            placeholder="Write a caption... Add #hashtags"
            maxLength={2200}
          />

          <div className="character-count">
            {caption.length}/2200
          </div>

          <div className="publish-section">
            <h3>Who can watch this video?</h3>

            {[
              ["public", "Everyone"],
              ["followers", "Followers"],
              ["private", "Only me"],
            ].map(([value, label]) => (
              <button
                key={value}
                className="visibility-option"
                onClick={() => setVisibility(value)}
              >
                <span>{label}</span>
                {visibility === value && <Check />}
              </button>
            ))}
          </div>

          <div className="publish-section">
            <h3>Allow interaction</h3>

            <label className="toggle-row">
              Allow comments
              <input
                type="checkbox"
                checked={allowComments}
                onChange={event =>
                  setAllowComments(event.target.checked)
                }
              />
            </label>

            <label className="toggle-row">
              Allow sharing
              <input
                type="checkbox"
                checked={allowSharing}
                onChange={event =>
                  setAllowSharing(event.target.checked)
                }
              />
            </label>
          </div>

          {error && <p className="creator-error">{error}</p>}

          <button
            className="primary-button"
            disabled={uploading || !caption.trim()}
            onClick={publish}
          >
            <UploadCloud size={19} />
            Post Short
          </button>
        </main>
      )}

      {showSound && (
        <div className="sound-modal">
          <div>
            <button onClick={() => setShowSound(false)}>
              <X />
            </button>

            <h3>Selected sound</h3>

            <p>{soundName || "Original Sound"}</p>
            <small>{soundArtist || "No sound attached"}</small>

            <button
              className="primary-button"
              onClick={() => setShowSound(false)}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {uploading && file && (
        <UploadProgress
          file={file}
          title={caption.trim()}
          soundId={soundId}
          soundName={soundName}
          soundArtist={soundArtist}
          onClose={() => setUploading(false)}
          onComplete={completeUpload}
        />
      )}

    </div>
  );
}
