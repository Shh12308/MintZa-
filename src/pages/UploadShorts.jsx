import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useLocation, useNavigate } from "react-router-dom";
import UploadProgress from "../components/UploadProgress";

import {
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  FlipHorizontal,
  Image as ImageIcon,
  Mic,
  MicOff,
  Music,
  Pause,
  Play,
  RotateCcw,
  UploadCloud,
  Video,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

const API_BASE =
  process.env.REACT_APP_API_URL ||
  "https://quick-production-b60d.up.railway.app";

const MAX_DURATION = 60;

export default function UploadShorts() {
  const navigate = useNavigate();
  const location = useLocation();

  /*
   * SoundPage sends:
   *
   * navigate("/record", {
   *   state: {
   *     soundId: sound.id,
   *     soundName: sound.name,
   *     soundArtist: sound.artist,
   *     soundCover: sound.cover,
   *   }
   * })
   *
   * We support all of those values.
   */
  const incomingSound = location.state?.sound;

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

  const hasSound = Boolean(soundId || soundName);

  /* ------------------------------------------------------------------ */
  /* Refs                                                               */
  /* ------------------------------------------------------------------ */

  const videoRef = useRef(null);
  const previewVideoRef = useRef(null);

  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);

  const fileInputRef = useRef(null);

  const timerRef = useRef(null);
  const recordingStartRef = useRef(0);

  const isMountedRef = useRef(true);

  /* ------------------------------------------------------------------ */
  /* State                                                              */
  /* ------------------------------------------------------------------ */

  const [mode, setMode] = useState("camera");
  // camera | upload | preview

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [duration, setDuration] = useState(0);

  const [recordedFile, setRecordedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [title, setTitle] = useState("");

  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraFacing, setCameraFacing] =
    useState("user");

  const [showSoundPanel, setShowSoundPanel] =
    useState(false);

  const [showProgress, setShowProgress] =
    useState(false);

  const [error, setError] = useState("");

  const [isPreviewPlaying, setIsPreviewPlaying] =
    useState(false);

  /* ------------------------------------------------------------------ */
  /* Cleanup                                                            */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;

      stopCamera();

      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, []);

  /* ------------------------------------------------------------------ */
  /* Camera                                                             */
  /* ------------------------------------------------------------------ */

  const startCamera = useCallback(
    async (facing = cameraFacing) => {
      setCameraError("");
      setCameraReady(false);

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            "Camera access is not supported in this browser."
          );
        }

        stopCamera();

        const stream =
          await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode:
                facing === "user"
                  ? "user"
                  : {
                      exact: "environment",
                    },
              width: {
                ideal: 1080,
              },
              height: {
                ideal: 1920,
              },
              frameRate: {
                ideal: 30,
                max: 30,
              },
            },
            audio: true,
          });

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.muted = true;
          await videoRef.current.play().catch(() => {});
        }

        if (isMountedRef.current) {
          setCameraReady(true);
        }
      } catch (err) {
        console.error(
          "Camera error:",
          err
        );

        if (isMountedRef.current) {
          setCameraReady(false);

          if (
            err?.name ===
            "NotAllowedError"
          ) {
            setCameraError(
              "Camera or microphone permission was denied. Please allow access in your browser settings."
            );
          } else if (
            err?.name ===
            "NotFoundError"
          ) {
            setCameraError(
              "No camera or microphone was found."
            );
          } else {
            setCameraError(
              "Unable to start the camera. Please check your browser permissions."
            );
          }
        }
      }
    },
    [cameraFacing]
  );

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current
        .getTracks()
        .forEach((track) => track.stop());

      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraReady(false);
  }, []);

  useEffect(() => {
    if (mode === "camera") {
      startCamera(cameraFacing);
    }
  }, [mode, cameraFacing]);

  /* ------------------------------------------------------------------ */
  /* Microphone                                                         */
  /* ------------------------------------------------------------------ */

  const toggleMic = () => {
    const next = !micEnabled;

    setMicEnabled(next);

    if (streamRef.current) {
      const tracks =
        streamRef.current.getAudioTracks();

      tracks.forEach((track) => {
        track.enabled = next;
      });
    }
  };

  /* ------------------------------------------------------------------ */
  /* Flip camera                                                        */
  /* ------------------------------------------------------------------ */

  const flipCamera = () => {
    if (isRecording) return;

    setCameraFacing((current) =>
      current === "user"
        ? "environment"
        : "user"
    );
  };

  /* ------------------------------------------------------------------ */
  /* Recorder                                                           */
  /* ------------------------------------------------------------------ */

  const getSupportedMimeType = () => {
    const types = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
      "video/mp4",
    ];

    for (const type of types) {
      if (
        window.MediaRecorder &&
        MediaRecorder.isTypeSupported(type)
      ) {
        return type;
      }
    }

    return "";
  };

  const startRecording = () => {
    setError("");

    if (!streamRef.current) {
      setError(
        "Camera is not ready yet."
      );
      return;
    }

    if (!window.MediaRecorder) {
      setError(
        "Video recording is not supported by this browser."
      );
      return;
    }

    try {
      recordedChunksRef.current = [];

      const mimeType =
        getSupportedMimeType();

      const recorder = mimeType
        ? new MediaRecorder(
            streamRef.current,
            {
              mimeType,
            }
          )
        : new MediaRecorder(
            streamRef.current
          );

      recorder.ondataavailable = (event) => {
        if (
          event.data &&
          event.data.size > 0
        ) {
          recordedChunksRef.current.push(
            event.data
          );
        }
      };

      recorder.onerror = (event) => {
        console.error(
          "MediaRecorder error:",
          event
        );

        setError(
          "Something went wrong while recording."
        );
      };

      recorder.onstop = () => {
        finishRecording(
          recorder.mimeType ||
            mimeType ||
            "video/webm"
        );
      };

      mediaRecorderRef.current = recorder;

      recordingStartRef.current =
        Date.now();

      setDuration(0);
      setIsRecording(true);
      setIsPaused(false);

      recorder.start(250);

      timerRef.current =
        setInterval(() => {
          if (!recordingStartRef.current)
            return;

          const seconds = Math.floor(
            (Date.now() -
              recordingStartRef.current) /
              1000
          );

          setDuration(seconds);

          if (
            seconds >= MAX_DURATION
          ) {
            stopRecording();
          }
        }, 250);
    } catch (err) {
      console.error(
        "Unable to start recording:",
        err
      );

      setError(
        "Unable to start recording."
      );
    }
  };

  const pauseRecording = () => {
    const recorder =
      mediaRecorderRef.current;

    if (
      !recorder ||
      recorder.state !== "recording"
    ) {
      return;
    }

    try {
      recorder.pause();
      setIsPaused(true);

      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const resumeRecording = () => {
    const recorder =
      mediaRecorderRef.current;

    if (
      !recorder ||
      recorder.state !== "paused"
    ) {
      return;
    }

    try {
      recorder.resume();
      setIsPaused(false);

      const currentDuration =
        duration;

      recordingStartRef.current =
        Date.now() -
        currentDuration * 1000;

      timerRef.current =
        setInterval(() => {
          const seconds = Math.floor(
            (Date.now() -
              recordingStartRef.current) /
              1000
          );

          setDuration(seconds);

          if (
            seconds >= MAX_DURATION
          ) {
            stopRecording();
          }
        }, 250);
    } catch (err) {
      console.error(err);
    }
  };

  const stopRecording = () => {
    const recorder =
      mediaRecorderRef.current;

    if (!recorder) return;

    if (
      recorder.state !== "inactive"
    ) {
      try {
        recorder.stop();
      } catch (err) {
        console.error(err);
      }
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setIsRecording(false);
    setIsPaused(false);
  };

  const finishRecording = (
    mimeType
  ) => {
    const chunks =
      recordedChunksRef.current;

    if (!chunks.length) {
      setError(
        "No video was recorded."
      );
      return;
    }

    const extension =
      mimeType.includes("mp4")
        ? "mp4"
        : "webm";

    const blob = new Blob(chunks, {
      type: mimeType,
    });

    const file = new File(
      [blob],
      `mintza-short-${Date.now()}.${extension}`,
      {
        type: mimeType,
      }
    );

    createPreview(file);
  };

  /* ------------------------------------------------------------------ */
  /* File upload                                                        */
  /* ------------------------------------------------------------------ */

  const handleFileChange = (
    event
  ) => {
    const selectedFile =
      event.target.files?.[0];

    if (!selectedFile) return;

    validateAndSetFile(
      selectedFile
    );
  };

  const validateAndSetFile = (
    selectedFile
  ) => {
    setError("");

    if (
      !selectedFile.type ||
      !selectedFile.type.startsWith(
        "video/"
      )
    ) {
      setError(
        "Please select a valid video file."
      );

      if (fileInputRef.current) {
        fileInputRef.current.value =
          "";
      }

      return;
    }

    setRecordedFile(
      selectedFile
    );

    createPreview(selectedFile);
  };

  const createPreview = (
    file
  ) => {
    if (previewUrl) {
      URL.revokeObjectURL(
        previewUrl
      );
    }

    const url =
      URL.createObjectURL(file);

    setRecordedFile(file);
    setPreviewUrl(url);
    setMode("preview");

    stopCamera();
  };

  /* ------------------------------------------------------------------ */
  /* Reset recording                                                    */
  /* ------------------------------------------------------------------ */

  const resetRecording = () => {
    if (mediaRecorderRef.current) {
      try {
        if (
          mediaRecorderRef.current
            .state !== "inactive"
        ) {
          mediaRecorderRef.current.stop();
        }
      } catch {}
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    recordedChunksRef.current = [];

    if (previewUrl) {
      URL.revokeObjectURL(
        previewUrl
      );
    }

    setPreviewUrl("");
    setRecordedFile(null);
    setDuration(0);
    setIsRecording(false);
    setIsPaused(false);
    setError("");
    setMode("camera");

    if (fileInputRef.current) {
      fileInputRef.current.value =
        "";
    }
  };

  /* ------------------------------------------------------------------ */
  /* Preview                                                            */
  /* ------------------------------------------------------------------ */

  const togglePreview = async () => {
    const video =
      previewVideoRef.current;

    if (!video) return;

    try {
      if (video.paused) {
        await video.play();
        setIsPreviewPlaying(true);
      } else {
        video.pause();
        setIsPreviewPlaying(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  /* ------------------------------------------------------------------ */
  /* Post                                                               */
  /* ------------------------------------------------------------------ */

  const handlePost = () => {
    setError("");

    if (!recordedFile) {
      setError(
        "Please record or select a video first."
      );
      return;
    }

    if (!title.trim()) {
      setError(
        "Please enter a title."
      );
      return;
    }

    console.log(
      "================================="
    );

    console.log(
      "Starting Mintza short upload"
    );

    console.log(
      "Upload URL:",
      `${API_BASE}/api/uploads`
    );

    console.log(
      "File:",
      recordedFile
    );

    console.log(
      "File size:",
      recordedFile.size
    );

    console.log(
      "Title:",
      title.trim()
    );

    console.log(
      "Sound ID:",
      soundId
    );

    console.log(
      "Sound name:",
      soundName
    );

    console.log(
      "Sound artist:",
      soundArtist
    );

    console.log(
      "Auth token exists:",
      !!localStorage.getItem(
        "mintza_token"
      )
    );

    console.log(
      "================================="
    );

    setShowProgress(true);
  };

  const handleComplete = (
    data
  ) => {
    console.log(
      "Mintza upload completed:",
      data
    );

    setShowProgress(false);

    if (previewUrl) {
      URL.revokeObjectURL(
        previewUrl
      );
    }

    setPreviewUrl("");
    setRecordedFile(null);
    setTitle("");
    setDuration(0);

    if (fileInputRef.current) {
      fileInputRef.current.value =
        "";
    }

    /*
     * Return to the sound page after
     * successful upload if we came from
     * a sound.
     */
    if (soundId) {
      navigate(
        `/sound/${soundId}`
      );
    }
  };

  const handleCloseProgress = () => {
    setShowProgress(false);
  };

  /* ------------------------------------------------------------------ */
  /* Formatting                                                         */
  /* ------------------------------------------------------------------ */

  const formatTime = (seconds) => {
    const mins = Math.floor(
      seconds / 60
    );

    const secs = Math.floor(
      seconds % 60
    );

    return `${mins}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  /* ------------------------------------------------------------------ */
  /* Render                                                             */
  /* ------------------------------------------------------------------ */

  return (
    <div className="mintza-record-page">
      <style>{RECORD_STYLES}</style>

      {/* -------------------------------------------------------------- */}
      {/* TOP BAR                                                        */}
      {/* -------------------------------------------------------------- */}

      <div className="record-topbar">
        <button
          className="record-icon-btn"
          onClick={() => {
            if (isRecording) {
              stopRecording();
            }

            navigate(-1);
          }}
        >
          <ArrowLeft size={21} />
        </button>

        <div className="record-top-title">
          <span>
            {mode === "camera"
              ? "Create Short"
              : mode === "preview"
              ? "Preview"
              : "Upload Video"}
          </span>
        </div>

        {mode === "preview" ? (
          <button
            className="record-next-btn"
            onClick={handlePost}
            disabled={
              !recordedFile ||
              !title.trim() ||
              showProgress
            }
          >
            Next
          </button>
        ) : (
          <div className="record-top-spacer" />
        )}
      </div>

      {/* -------------------------------------------------------------- */}
      {/* CAMERA MODE                                                    */}
      {/* -------------------------------------------------------------- */}

      {mode === "camera" && (
        <div className="record-camera-screen">
          <video
            ref={videoRef}
            className={`record-camera-video ${
              cameraFacing === "user"
                ? "mirror"
                : ""
            }`}
            autoPlay
            playsInline
            muted
          />

          {/* Camera loading */}
          {!cameraReady &&
            !cameraError && (
              <div className="record-camera-message">
                <div className="record-loading-ring" />
                <p>
                  Starting camera...
                </p>
              </div>
            )}

          {/* Camera error */}
          {cameraError && (
            <div className="record-camera-message">
              <Camera
                size={42}
              />

              <p>{cameraError}</p>

              <button
                className="record-retry-btn"
                onClick={() =>
                  startCamera(
                    cameraFacing
                  )
                }
              >
                Try Again
              </button>
            </div>
          )}

          {/* Dark gradients */}
          <div className="record-top-gradient" />
          <div className="record-bottom-gradient" />

          {/* ---------------------------------------------------------- */}
          {/* Sound                                                       */}
          {/* ---------------------------------------------------------- */}

          {hasSound ? (
            <button
              className="record-sound-pill"
              onClick={() =>
                setShowSoundPanel(
                  true
                )
              }
            >
              {soundCover ? (
                <img
                  src={soundCover}
                  alt=""
                />
              ) : (
                <Music size={15} />
              )}

              <span>
                {soundName ||
                  "Original Sound"}
              </span>

              <ChevronDown
                size={14}
              />
            </button>
          ) : (
            <button
              className="record-sound-pill"
              onClick={() =>
                setShowSoundPanel(
                  true
                )
              }
            >
              <Music size={15} />

              <span>
                Add sound
              </span>

              <ChevronDown
                size={14}
              />
            </button>
          )}

          {/* ---------------------------------------------------------- */}
          {/* Recording timer                                             */}
          {/* ---------------------------------------------------------- */}

          {isRecording && (
            <div className="recording-indicator">
              <span className="recording-dot" />

              <span>
                {formatTime(
                  duration
                )}
              </span>

              {isPaused && (
                <span className="paused-text">
                  PAUSED
                </span>
              )}
            </div>
          )}

          {/* ---------------------------------------------------------- */}
          {/* Camera controls                                             */}
          {/* ---------------------------------------------------------- */}

          <div className="record-side-controls">
            <button
              className="record-side-btn"
              onClick={toggleMic}
              disabled={
                isRecording
              }
            >
              <div className="record-side-circle">
                {micEnabled ? (
                  <Mic size={21} />
                ) : (
                  <MicOff
                    size={21}
                  />
                )}
              </div>

              <span>
                {micEnabled
                  ? "Mic"
                  : "Muted"}
              </span>
            </button>

            <button
              className="record-side-btn"
              onClick={flipCamera}
              disabled={
                isRecording
              }
            >
              <div className="record-side-circle">
                <FlipHorizontal
                  size={21}
                />
              </div>

              <span>
                Flip
              </span>
            </button>

            <button
              className="record-side-btn"
              onClick={() =>
                fileInputRef.current?.click()
              }
              disabled={
                isRecording
              }
            >
              <div className="record-side-circle">
                <ImageIcon
                  size={21}
                />
              </div>

              <span>
                Upload
              </span>
            </button>
          </div>

          {/* Hidden upload input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={
              handleFileChange
            }
            hidden
          />

          {/* ---------------------------------------------------------- */}
          {/* Bottom controls                                             */}
          {/* ---------------------------------------------------------- */}

          <div className="record-bottom-controls">
            <div className="record-bottom-spacer" />

            {!isRecording ? (
              <button
                className="record-button"
                onClick={
                  startRecording
                }
                disabled={
                  !cameraReady
                }
                aria-label="Start recording"
              >
                <span />
              </button>
            ) : (
              <div className="record-active-controls">
                <button
                  className="record-pause-btn"
                  onClick={
                    isPaused
                      ? resumeRecording
                      : pauseRecording
                  }
                >
                  {isPaused ? (
                    <Play
                      size={22}
                      fill="currentColor"
                    />
                  ) : (
                    <Pause
                      size={22}
                      fill="currentColor"
                    />
                  )}
                </button>

                <button
                  className="record-stop-btn"
                  onClick={
                    stopRecording
                  }
                >
                  <span />
                </button>

                <button
                  className="record-cancel-recording"
                  onClick={
                    resetRecording
                  }
                >
                  <RotateCcw
                    size={19}
                  />
                </button>
              </div>
            )}

            <button
              className="record-bottom-option"
              onClick={() =>
                fileInputRef.current?.click()
              }
              disabled={
                isRecording
              }
            >
              <ImageIcon size={25} />

              <span>
                Upload
              </span>
            </button>
          </div>

          {/* ---------------------------------------------------------- */}
          {/* Error                                                       */}
          {/* ---------------------------------------------------------- */}

          {error && (
            <div className="record-error">
              {error}
            </div>
          )}
        </div>
      )}

      {/* -------------------------------------------------------------- */}
      {/* PREVIEW MODE                                                   */}
      {/* -------------------------------------------------------------- */}

      {mode === "preview" &&
        recordedFile && (
          <div className="record-preview-screen">
            <div className="record-preview-video-wrap">
              <video
                ref={
                  previewVideoRef
                }
                src={previewUrl}
                className="record-preview-video"
                playsInline
                loop
                onPlay={() =>
                  setIsPreviewPlaying(
                    true
                  )
                }
                onPause={() =>
                  setIsPreviewPlaying(
                    false
                  )
                }
                onClick={
                  togglePreview
                }
              />

              <div className="preview-gradient" />

              <button
                className="preview-play-button"
                onClick={
                  togglePreview
                }
              >
                {isPreviewPlaying ? (
                  <Pause
                    size={25}
                    fill="#fff"
                  />
                ) : (
                  <Play
                    size={27}
                    fill="#fff"
                    style={{
                      marginLeft: 3,
                    }}
                  />
                )}
              </button>

              <div className="preview-sound-overlay">
                <Music size={15} />

                <span>
                  {soundName ||
                    "Original Sound"}
                </span>
              </div>

              <button
                className="preview-reset"
                onClick={
                  resetRecording
                }
              >
                <RotateCcw
                  size={17}
                />

                Retake
              </button>
            </div>

            <div className="record-details">
              <div className="record-detail-header">
                <div>
                  <h2>
                    Almost there
                  </h2>

                  <p>
                    Add a title before
                    posting your Short.
                  </p>
                </div>

                <div className="record-duration">
                  <Video
                    size={15}
                  />

                  {formatTime(
                    duration
                  )}
                </div>
              </div>

              <label className="record-title-label">
                Title
              </label>

              <textarea
                value={title}
                onChange={(event) =>
                  setTitle(
                    event.target.value
                  )
                }
                placeholder="What's this Short about?"
                maxLength={150}
                rows={3}
                className="record-title-input"
                autoFocus
              />

              <div className="record-title-count">
                {title.length}/150
              </div>

              {/* Sound attached */}
              {hasSound && (
                <div className="attached-sound">
                  {soundCover ? (
                    <img
                      src={soundCover}
                      alt=""
                    />
                  ) : (
                    <div className="attached-sound-icon">
                      <Music
                        size={17}
                      />
                    </div>
                  )}

                  <div>
                    <p>
                      {soundName}
                    </p>

                    <span>
                      {soundArtist ||
                        "Original Sound"}
                    </span>
                  </div>

                  <Check
                    size={18}
                    className="attached-check"
                  />
                </div>
              )}

              {error && (
                <div className="record-form-error">
                  {error}
                </div>
              )}

              <button
                className="publish-button"
                onClick={
                  handlePost
                }
                disabled={
                  !recordedFile ||
                  !title.trim() ||
                  showProgress
                }
              >
                <UploadCloud
                  size={19}
                />

                {showProgress
                  ? "Uploading..."
                  : "Post Short"}
              </button>
            </div>
          </div>
        )}

      {/* -------------------------------------------------------------- */}
      {/* SOUND PANEL                                                    */}
      {/* -------------------------------------------------------------- */}

      {showSoundPanel && (
        <div
          className="sound-panel-backdrop"
          onClick={() =>
            setShowSoundPanel(
              false
            )
          }
        >
          <div
            className="sound-panel"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="sound-panel-handle" />

            <div className="sound-panel-header">
              <div>
                <h3>
                  Sound
                </h3>

                <p>
                  Choose a sound for
                  your Short
                </p>
              </div>

              <button
                className="sound-close"
                onClick={() =>
                  setShowSoundPanel(
                    false
                  )
                }
              >
                <X size={19} />
              </button>
            </div>

            {hasSound ? (
              <div className="current-sound-card">
                {soundCover ? (
                  <img
                    src={soundCover}
                    alt=""
                  />
                ) : (
                  <div className="current-sound-icon">
                    <Music />
                  </div>
                )}

                <div>
                  <p>
                    {soundName}
                  </p>

                  <span>
                    {soundArtist ||
                      "Original Sound"}
                  </span>
                </div>

                <Check
                  size={20}
                  className="sound-selected"
                />
              </div>
            ) : (
              <div className="no-sound-card">
                <Music size={24} />

                <div>
                  <p>
                    No sound selected
                  </p>

                  <span>
                    You can select a
                    sound from the
                    sounds page before
                    recording.
                  </span>
                </div>
              </div>
            )}

            <button
              className="sound-panel-done"
              onClick={() =>
                setShowSoundPanel(
                  false
                )
              }
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------- */}
      {/* UPLOAD PROGRESS                                                */}
      {/* -------------------------------------------------------------- */}

      {showProgress &&
        recordedFile && (
          <UploadProgress
            file={recordedFile}
            title={title.trim()}
            soundId={soundId}
            soundName={soundName}
            soundArtist={soundArtist}
            onClose={
              handleCloseProgress
            }
            onComplete={
              handleComplete
            }
          />
        )}
    </div>
  );
}

/* ==================================================================== */
/* STYLES                                                               */
/* ==================================================================== */

const RECORD_STYLES = `
  * {
    box-sizing: border-box;
  }

  @keyframes recordSpin {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes recordPulse {
    0%, 100% {
      transform: scale(1);
      opacity: 1;
    }

    50% {
      transform: scale(.88);
      opacity: .75;
    }
  }

  @keyframes recordDot {
    0%, 100% {
      opacity: 1;
    }

    50% {
      opacity: .35;
    }
  }

  @keyframes soundPanelIn {
    from {
      opacity: 0;
      transform: translateY(30px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .mintza-record-page {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000;
    color: #fff;
    font-family: inherit;
  }

  /* ================================================================ */
  /* TOP BAR                                                          */
  /* ================================================================ */

  .record-topbar {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 30;

    height: 62px;

    display: flex;
    align-items: center;
    justify-content: space-between;

    padding: 8px 14px;

    background: linear-gradient(
      to bottom,
      rgba(0,0,0,.55),
      transparent
    );
  }

  .record-icon-btn {
    width: 40px;
    height: 40px;

    border: 0;
    border-radius: 50%;

    display: flex;
    align-items: center;
    justify-content: center;

    color: #fff;
    background: rgba(0,0,0,.35);

    cursor: pointer;
    backdrop-filter: blur(12px);
  }

  .record-icon-btn:active {
    transform: scale(.9);
  }

  .record-top-title {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);

    font-size: 15px;
    font-weight: 700;

    white-space: nowrap;
  }

  .record-top-spacer {
    width: 40px;
  }

  .record-next-btn {
    border: 0;
    border-radius: 9px;

    padding: 8px 15px;

    color: #fff;
    background: var(--accent-color, #ff2d55);

    font-size: 13px;
    font-weight: 700;

    cursor: pointer;
  }

  .record-next-btn:disabled {
    opacity: .45;
    cursor: not-allowed;
  }

  /* ================================================================ */
  /* CAMERA                                                           */
  /* ================================================================ */

  .record-camera-screen {
    position: absolute;
    inset: 0;

    overflow: hidden;

    background: #050505;
  }

  .record-camera-video {
    position: absolute;
    inset: 0;

    width: 100%;
    height: 100%;

    object-fit: cover;

    background: #000;
  }

  .record-camera-video.mirror {
    transform: scaleX(-1);
  }

  .record-top-gradient {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;

    height: 170px;

    pointer-events: none;

    background: linear-gradient(
      to bottom,
      rgba(0,0,0,.7),
      transparent
    );
  }

  .record-bottom-gradient {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;

    height: 280px;

    pointer-events: none;

    background: linear-gradient(
      to top,
      rgba(0,0,0,.85),
      transparent
    );
  }

  .record-camera-message {
    position: absolute;
    z-index: 10;

    left: 50%;
    top: 50%;

    transform: translate(-50%, -50%);

    width: min(330px, calc(100% - 40px));

    padding: 26px;

    border-radius: 20px;

    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;

    text-align: center;

    background: rgba(0,0,0,.65);
    backdrop-filter: blur(18px);

    color: #fff;
  }

  .record-camera-message p {
    margin: 0;

    color: rgba(255,255,255,.7);

    font-size: 13px;
    line-height: 1.5;
  }

  .record-loading-ring {
    width: 34px;
    height: 34px;

    border-radius: 50%;

    border: 3px solid rgba(255,255,255,.2);
    border-top-color: #fff;

    animation: recordSpin .8s linear infinite;
  }

  .record-retry-btn {
    border: 0;
    border-radius: 10px;

    padding: 10px 18px;

    background: var(--accent-color, #ff2d55);
    color: #fff;

    font-weight: 700;
    cursor: pointer;
  }

  /* ================================================================ */
  /* SOUND                                                            */
  /* ================================================================ */

  .record-sound-pill {
    position: absolute;

    top: 74px;
    left: 50%;

    transform: translateX(-50%);

    z-index: 15;

    max-width: calc(100% - 100px);

    display: flex;
    align-items: center;
    gap: 8px;

    padding: 7px 12px 7px 7px;

    border: 1px solid rgba(255,255,255,.14);
    border-radius: 999px;

    color: #fff;
    background: rgba(0,0,0,.48);

    backdrop-filter: blur(16px);

    cursor: pointer;
  }

  .record-sound-pill img {
    width: 26px;
    height: 26px;

    border-radius: 50%;

    object-fit: cover;
  }

  .record-sound-pill span {
    max-width: 190px;

    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    font-size: 12px;
    font-weight: 700;
  }

  /* ================================================================ */
  /* RECORDING INDICATOR                                              */
  /* ================================================================ */

  .recording-indicator {
    position: absolute;

    top: 74px;
    right: 16px;

    z-index: 15;

    display: flex;
    align-items: center;
    gap: 7px;

    padding: 7px 10px;

    border-radius: 10px;

    background: rgba(0,0,0,.55);
    backdrop-filter: blur(12px);

    font-size: 12px;
    font-weight: 700;
  }

  .recording-dot {
    width: 8px;
    height: 8px;

    border-radius: 50%;

    background: #ff2d55;

    animation: recordDot 1s infinite;
  }

  .paused-text {
    color: #ffd166;
    font-size: 9px;
  }

  /* ================================================================ */
  /* SIDE CONTROLS                                                    */
  /* ================================================================ */

  .record-side-controls {
    position: absolute;

    z-index: 20;

    right: 14px;
    bottom: 150px;

    display: flex;
    flex-direction: column;
    gap: 18px;

    align-items: center;
  }

  .record-side-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;

    border: 0;
    background: transparent;

    color: #fff;

    cursor: pointer;
  }

  .record-side-btn:disabled {
    opacity: .35;
    cursor: not-allowed;
  }

  .record-side-circle {
    width: 42px;
    height: 42px;

    border-radius: 50%;

    display: flex;
    align-items: center;
    justify-content: center;

    background: rgba(0,0,0,.48);
    backdrop-filter: blur(12px);

    border: 1px solid rgba(255,255,255,.1);
  }

  .record-side-btn span {
    font-size: 10px;
    font-weight: 600;
  }

  /* ================================================================ */
  /* BOTTOM CONTROLS                                                  */
  /* ================================================================ */

  .record-bottom-controls {
    position: absolute;

    z-index: 25;

    left: 0;
    right: 0;
    bottom: 25px;

    display: flex;
    align-items: center;
    justify-content: center;

    padding: 0 24px;
  }

  .record-bottom-spacer {
    position: absolute;
    left: 24px;
    width: 70px;
  }

  .record-bottom-option {
    position: absolute;
    right: 24px;

    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;

    border: 0;
    background: transparent;

    color: #fff;

    cursor: pointer;
  }

  .record-bottom-option span {
    font-size: 10px;
  }

  .record-bottom-option:disabled {
    opacity: .35;
  }

  .record-button {
    width: 76px;
    height: 76px;

    border-radius: 50%;

    display: flex;
    align-items: center;
    justify-content: center;

    border: 5px solid #fff;

    background: transparent;

    cursor: pointer;

    box-shadow:
      0 0 0 5px rgba(255,255,255,.12);
  }

  .record-button span {
    width: 58px;
    height: 58px;

    border-radius: 50%;

    background: #ff2d55;

    transition: transform .15s;
  }

  .record-button:hover span {
    transform: scale(.92);
  }

  .record-button:active span {
    transform: scale(.82);
  }

  .record-button:disabled {
    opacity: .4;
    cursor: not-allowed;
  }

  .record-active-controls {
    display: flex;
    align-items: center;
    gap: 18px;
  }

  .record-pause-btn,
  .record-cancel-recording {
    width: 46px;
    height: 46px;

    border-radius: 50%;

    border: 1px solid rgba(255,255,255,.2);

    display: flex;
    align-items: center;
    justify-content: center;

    background: rgba(0,0,0,.55);
    color: #fff;

    cursor: pointer;
  }

  .record-stop-btn {
    width: 76px;
    height: 76px;

    border-radius: 50%;

    border: 5px solid #fff;

    display: flex;
    align-items: center;
    justify-content: center;

    background: transparent;

    cursor: pointer;
  }

  .record-stop-btn span {
    width: 38px;
    height: 38px;

    border-radius: 9px;

    background: #ff2d55;
  }

  .record-error {
    position: absolute;

    z-index: 40;

    left: 50%;
    bottom: 115px;

    transform: translateX(-50%);

    width: min(90%, 430px);

    padding: 11px 14px;

    border-radius: 10px;

    text-align: center;

    background: rgba(150,0,20,.8);
    border: 1px solid rgba(255,100,120,.3);

    color: #fff;

    font-size: 12px;
  }

  /* ================================================================ */
  /* PREVIEW                                                          */
  /* ================================================================ */

  .record-preview-screen {
    position: absolute;
    inset: 0;

    overflow-y: auto;

    background: #090909;

    padding-top: 62px;
  }

  .record-preview-video-wrap {
    position: relative;

    width: min(100%, 520px);

    height: min(68vh, 760px);

    margin: 0 auto;

    background: #000;

    overflow: hidden;
  }

  .record-preview-video {
    width: 100%;
    height: 100%;

    object-fit: contain;

    background: #000;

    display: block;
  }

  .preview-gradient {
    position: absolute;

    left: 0;
    right: 0;
    bottom: 0;

    height: 180px;

    pointer-events: none;

    background: linear-gradient(
      to top,
      rgba(0,0,0,.75),
      transparent
    );
  }

  .preview-play-button {
    position: absolute;

    left: 50%;
    top: 50%;

    transform: translate(-50%, -50%);

    width: 62px;
    height: 62px;

    border: 0;
    border-radius: 50%;

    display: flex;
    align-items: center;
    justify-content: center;

    color: #fff;
    background: rgba(0,0,0,.5);

    backdrop-filter: blur(10px);

    cursor: pointer;
  }

  .preview-sound-overlay {
    position: absolute;

    left: 16px;
    bottom: 18px;

    display: flex;
    align-items: center;
    gap: 7px;

    color: #fff;

    font-size: 12px;
    font-weight: 600;
  }

  .preview-reset {
    position: absolute;

    right: 14px;
    bottom: 14px;

    display: flex;
    align-items: center;
    gap: 6px;

    padding: 8px 12px;

    border: 1px solid rgba(255,255,255,.18);
    border-radius: 10px;

    background: rgba(0,0,0,.55);
    color: #fff;

    cursor: pointer;

    font-size: 12px;
    font-weight: 600;
  }

  /* ================================================================ */
  /* DETAILS                                                          */
  /* ================================================================ */

  .record-details {
    position: relative;

    width: min(100%, 520px);

    margin: 0 auto;

    padding: 22px 18px 40px;
  }

  .record-detail-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;

    gap: 20px;

    margin-bottom: 20px;
  }

  .record-detail-header h2 {
    margin: 0 0 5px;

    color: #fff;

    font-size: 20px;
    font-weight: 800;
  }

  .record-detail-header p {
    margin: 0;

    color: #777;

    font-size: 12px;
  }

  .record-duration {
    display: flex;
    align-items: center;
    gap: 5px;

    padding: 7px 9px;

    border-radius: 8px;

    background: rgba(255,255,255,.06);

    color: #aaa;

    font-size: 11px;
    font-weight: 600;
  }

  .record-title-label {
    display: block;

    margin-bottom: 7px;

    color: #aaa;

    font-size: 12px;
    font-weight: 600;
  }

  .record-title-input {
    width: 100%;

    resize: vertical;

    min-height: 90px;

    padding: 13px 14px;

    border: 1px solid rgba(255,255,255,.1);
    border-radius: 13px;

    outline: none;

    background: rgba(255,255,255,.04);

    color: #fff;

    font-family: inherit;
    font-size: 14px;

    transition:
      border .2s,
      background .2s;
  }

  .record-title-input::placeholder {
    color: #555;
  }

  .record-title-input:focus {
    border-color: #ff2d55;
    background: rgba(255,255,255,.06);
  }

  .record-title-count {
    text-align: right;

    margin-top: 5px;

    color: #555;

    font-size: 10px;
  }

  /* ================================================================ */
  /* ATTACHED SOUND                                                   */
  /* ================================================================ */

  .attached-sound {
    display: flex;
    align-items: center;
    gap: 11px;

    margin-top: 15px;

    padding: 10px;

    border-radius: 13px;

    background: rgba(255,255,255,.04);
    border: 1px solid rgba(255,255,255,.08);
  }

  .attached-sound img,
  .attached-sound-icon {
    width: 42px;
    height: 42px;

    border-radius: 8px;

    object-fit: cover;
  }

  .attached-sound-icon {
    display: flex;
    align-items: center;
    justify-content: center;

    background: #222;
    color: #aaa;
  }

  .attached-sound > div:not(.attached-sound-icon) {
    flex: 1;
    min-width: 0;
  }

  .attached-sound p {
    margin: 0 0 2px;

    color: #fff;

    font-size: 12px;
    font-weight: 700;

    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .attached-sound span {
    color: #777;
    font-size: 11px;
  }

  .attached-check {
    color: #35d07f;
  }

  .record-form-error {
    margin-top: 12px;

    padding: 10px 12px;

    border-radius: 9px;

    background: rgba(255,45,85,.1);
    border: 1px solid rgba(255,45,85,.2);

    color: #ff6f8d;

    font-size: 12px;
  }

  .publish-button {
    width: 100%;

    margin-top: 18px;

    padding: 14px;

    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;

    border: 0;
    border-radius: 13px;

    background: linear-gradient(
      135deg,
      #ff2d55,
      #ff6435
    );

    color: #fff;

    font-size: 14px;
    font-weight: 800;

    cursor: pointer;

    box-shadow:
      0 7px 25px rgba(255,45,85,.25);
  }

  .publish-button:disabled {
    opacity: .4;
    cursor: not-allowed;
    box-shadow: none;
  }

  /* ================================================================ */
  /* SOUND PANEL                                                       */
  /* ================================================================ */

  .sound-panel-backdrop {
    position: fixed;
    inset: 0;

    z-index: 100;

    display: flex;
    align-items: flex-end;

    background: rgba(0,0,0,.6);

    backdrop-filter: blur(6px);
  }

  .sound-panel {
    width: 100%;

    max-height: 75vh;

    overflow-y: auto;

    padding: 10px 18px 30px;

    border-radius: 24px 24px 0 0;

    background: #171717;

    animation: soundPanelIn .25s ease;
  }

  .sound-panel-handle {
    width: 40px;
    height: 4px;

    margin: 2px auto 18px;

    border-radius: 999px;

    background: #444;
  }

  .sound-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;

    margin-bottom: 18px;
  }

  .sound-panel-header h3 {
    margin: 0 0 3px;

    color: #fff;

    font-size: 18px;
    font-weight: 800;
  }

  .sound-panel-header p {
    margin: 0;

    color: #777;

    font-size: 11px;
  }

  .sound-close {
    width: 36px;
    height: 36px;

    border: 0;
    border-radius: 50%;

    display: flex;
    align-items: center;
    justify-content: center;

    background: #252525;
    color: #fff;

    cursor: pointer;
  }

  .current-sound-card {
    display: flex;
    align-items: center;
    gap: 12px;

    padding: 12px;

    border-radius: 14px;

    background: rgba(255,45,85,.08);
    border: 1px solid rgba(255,45,85,.2);
  }

  .current-sound-card img,
  .current-sound-icon {
    width: 48px;
    height: 48px;

    border-radius: 10px;

    object-fit: cover;
  }

  .current-sound-icon {
    display: flex;
    align-items: center;
    justify-content: center;

    background: #282828;
    color: #aaa;
  }

  .current-sound-card > div:not(.current-sound-icon) {
    flex: 1;
  }

  .current-sound-card p {
    margin: 0 0 3px;

    color: #fff;

    font-size: 13px;
    font-weight: 700;
  }

  .current-sound-card span {
    color: #777;
    font-size: 11px;
  }

  .sound-selected {
    color: #35d07f;
  }

  .no-sound-card {
    display: flex;
    align-items: center;
    gap: 12px;

    padding: 16px;

    border-radius: 14px;

    background: #202020;

    color: #777;
  }

  .no-sound-card p {
    margin: 0 0 3px;

    color: #fff;

    font-size: 13px;
    font-weight: 700;
  }

  .no-sound-card span {
    color: #666;

    font-size: 11px;
    line-height: 1.4;
  }

  .sound-panel-done {
    width: 100%;

    margin-top: 18px;

    padding: 13px;

    border: 0;
    border-radius: 12px;

    background: #ff2d55;

    color: #fff;

    font-size: 13px;
    font-weight: 800;

    cursor: pointer;
  }

  /* ================================================================ */
  /* MOBILE                                                           */
  /* ================================================================ */

  @media (max-width: 600px) {
    .record-camera-video {
      object-fit: cover;
    }

    .record-side-controls {
      bottom: 145px;
    }

    .record-preview-video-wrap {
      height: 65vh;
    }
  }

  @media (min-width: 700px) {
    .record-preview-screen {
      display: flex;
      align-items: flex-start;
      justify-content: center;

      gap: 30px;

      padding: 90px 30px 40px;
    }

    .record-preview-video-wrap {
      margin: 0;
      width: 390px;
      height: 690px;

      border-radius: 18px;
    }

    .record-details {
      margin: 0;

      width: 400px;

      padding-top: 40px;
    }
  }
`;
