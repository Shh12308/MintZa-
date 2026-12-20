
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PhotoEditor from "./PhotoEditor.jsx";
import { BACKEND } from "../utils/api";

const MAX_VIDEO_SECONDS = 60;
const MAX_MEDIA_BYTES = 100 * 1024 * 1024;
const HOLD_DELAY_MS = 200;

async function readResponse(response) {
  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    throw new Error(
      data?.error || data?.message || `Request failed (${response.status})`
    );
  }

  return data;
}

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
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const recordingStartedAtRef = useRef(0);
  const previewUrlRef = useRef("");
  const captureHoldTimerRef = useRef(null);
  const captureTriggeredRef = useRef(false);
  const capturePointerRef = useRef(null);
  const cancelledRecordingRef = useRef(false);
  const mountedRef = useRef(false);
  const cameraRequestRef = useRef(0);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [facingMode, setFacingMode] = useState("user");
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [maxZoom, setMaxZoom] = useState(1);
  const [mediaFile, setMediaFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [editingPhoto, setEditingPhoto] = useState(false);
  const [snapTimer, setSnapTimer] = useState(5);
  const [viewMode, setViewMode] = useState("once");
  const [selectedSound, setSelectedSound] = useState(null);
  const [isVideo, setIsVideo] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [isHoldingCapture, setIsHoldingCapture] = useState(false);

  // Recipient selection
  const [sendStep, setSendStep] = useState("camera");
  const [recipientTab, setRecipientTab] = useState("conversations");
  const [recipientSearch, setRecipientSearch] = useState("");
  const [recipientLoading, setRecipientLoading] = useState(false);
  const [recipientError, setRecipientError] = useState("");
  const [currentUserId, setCurrentUserId] = useState(null);
  const [conversationRecipients, setConversationRecipients] = useState([]);
  const [followerRecipients, setFollowerRecipients] = useState([]);
  const [followingRecipients, setFollowingRecipients] = useState([]);
  const [selectedRecipients, setSelectedRecipients] = useState([]);
  const [deliveryResults, setDeliveryResults] = useState([]);
  const [sentRecipientKeys, setSentRecipientKeys] = useState([]);

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
  }, []);

  const setFilePreview = useCallback((file) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setMediaFile(file);
    setPreviewUrl(url);
  }, []);

  const stopRecordingTimer = useCallback(() => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }, []);

  const clearCaptureHold = useCallback(() => {
    if (captureHoldTimerRef.current) {
      clearTimeout(captureHoldTimerRef.current);
      captureHoldTimerRef.current = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    cameraRequestRef.current += 1;
    stopRecordingTimer();
    const stream = streamRef.current;
    streamRef.current = null;
    stream?.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {}
    });
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
    setFlashEnabled(false);
    setRecording(false);
    setRecordingSeconds(0);
  }, [stopRecordingTimer]);

  const getSupportedVideoMimeType = useCallback(() => {
    if (typeof MediaRecorder === "undefined") return "";
    const types = [
      "video/mp4;codecs=h264,aac",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    for (const type of types) {
      try {
        if (MediaRecorder.isTypeSupported(type)) return type;
      } catch {}
    }
    return "";
  }, []);

  const startCamera = useCallback(async () => {
    if (!isOpen || mediaFile) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access requires a supported browser and HTTPS.");
      return;
    }

    const requestId = ++cameraRequestRef.current;
    setCameraError("");
    setCameraReady(false);

    const oldStream = streamRef.current;
    streamRef.current = null;
    oldStream?.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {}
    });

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30, max: 60 },
        },
      });

      if (
        requestId !== cameraRequestRef.current ||
        !mountedRef.current ||
        !isOpen
      ) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];

      try {
        const caps = track?.getCapabilities?.();
        if (caps?.zoom) {
          setZoom(caps.zoom.min ?? 1);
          setMaxZoom(Math.min(caps.zoom.max ?? 1, 5));
        } else {
          setZoom(1);
          setMaxZoom(1);
        }
      } catch {
        setZoom(1);
        setMaxZoom(1);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        videoRef.current.playsInline = true;
        try {
          await videoRef.current.play();
        } catch {}
      }

      if (requestId === cameraRequestRef.current) setCameraReady(true);
    } catch (error) {
      if (requestId !== cameraRequestRef.current) return;
      console.error("Snap camera error:", error);

      const messages = {
        NotAllowedError:
          "Camera permission was denied. Allow camera access in your browser settings.",
        NotFoundError: "No camera was found on this device.",
        NotReadableError: "The camera is already being used by another app.",
        OverconstrainedError:
          "The requested camera settings are not available.",
        SecurityError: "Camera access requires a secure HTTPS connection.",
      };

      setCameraError(messages[error?.name] || "Unable to access the camera.");
      setCameraReady(false);
    }
  }, [isOpen, mediaFile, facingMode]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    if (!mediaFile && sendStep === "camera") startCamera();
    else stopCamera();

    return () => stopCamera();
  }, [isOpen, facingMode, mediaFile, sendStep, startCamera, stopCamera]);

  const applyZoom = useCallback(
    async (value) => {
      const track = streamRef.current?.getVideoTracks?.()[0];
      if (!track) return;

      const nextZoom = Math.max(1, Math.min(maxZoom || 1, value));

      try {
        await track.applyConstraints({ advanced: [{ zoom: nextZoom }] });
        setZoom(nextZoom);
      } catch {
        setCameraError("Zoom is not supported by this camera.");
      }
    },
    [maxZoom]
  );

  const toggleFlash = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track) return;

    try {
      const caps = track.getCapabilities?.();
      if (!caps?.torch) {
        setCameraError("Flash is not supported by this camera.");
        return;
      }

      const next = !flashEnabled;
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setFlashEnabled(next);
      setCameraError("");
    } catch {
      setCameraError("Could not change the flash setting.");
    }
  };

  const switchCamera = () => {
    if (recording || sending) return;
    setFlashEnabled(false);
    setZoom(1);
    setFacingMode((current) =>
      current === "user" ? "environment" : "user"
    );
  };

  const takePhoto = useCallback(() => {
    if (
      !cameraReady ||
      !videoRef.current ||
      !canvasRef.current ||
      recording ||
      mediaFile
    ) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const width = video.videoWidth;
    const height = video.videoHeight;

    if (!width || !height) {
      setCameraError("Camera is not ready yet.");
      return;
    }

    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;

    context.save();
    if (facingMode === "user") {
      context.translate(width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0, width, height);
    context.restore();

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError("Could not capture the photo.");
          return;
        }

        const file = new File([blob], `snap-${Date.now()}.jpg`, {
          type: "image/jpeg",
          lastModified: Date.now(),
        });

        stopCamera();
        setFilePreview(file);
        setIsVideo(false);
        setSendError("");
        setCameraError("");
      },
      "image/jpeg",
      0.96
    );
  }, [
    cameraReady,
    recording,
    mediaFile,
    facingMode,
    stopCamera,
    setFilePreview,
  ]);

  const startRecording = useCallback(() => {
    if (!streamRef.current || recording || !cameraReady || mediaFile) return;

    if (typeof MediaRecorder === "undefined") {
      setCameraError("Video recording is not supported on this device.");
      return;
    }

    const mimeType = getSupportedVideoMimeType();
    let recorder;

    try {
      recorder = mimeType
        ? new MediaRecorder(streamRef.current, {
            mimeType,
            videoBitsPerSecond: 5000000,
          })
        : new MediaRecorder(streamRef.current);
    } catch (error) {
      console.error("MediaRecorder creation failed:", error);
      setCameraError("Video recording is not supported on this device.");
      return;
    }

    cancelledRecordingRef.current = false;
    recordedChunksRef.current = [];

    recorder.ondataavailable = (event) => {
      if (event.data?.size > 0) recordedChunksRef.current.push(event.data);
    };

    recorder.onerror = (event) => {
      console.error("Snap recording error:", event);
      stopRecordingTimer();
      mediaRecorderRef.current = null;
      setRecording(false);
      setIsHoldingCapture(false);
      setCameraError("Something went wrong while recording.");
    };

    recorder.onstop = () => {
      stopRecordingTimer();
      const cancelled = cancelledRecordingRef.current;
      const chunks = recordedChunksRef.current;
      recordedChunksRef.current = [];

      if (mediaRecorderRef.current === recorder) {
        mediaRecorderRef.current = null;
      }

      setRecording(false);
      setRecordingSeconds(0);
      setIsHoldingCapture(false);

      if (cancelled || !chunks.length) return;

      const actualMime =
        recorder.mimeType ||
        chunks.find((chunk) => chunk.type)?.type ||
        "video/webm";

      const extension = actualMime.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunks, { type: actualMime });

      if (!blob.size) {
        setCameraError("The recording was empty. Please try again.");
        return;
      }

      if (blob.size > MAX_MEDIA_BYTES) {
        setCameraError(
          "This video exceeds the 100 MB upload limit. Please record a shorter clip."
        );
        return;
      }

      const file = new File([blob], `snap-${Date.now()}.${extension}`, {
        type: actualMime,
        lastModified: Date.now(),
      });

      setFilePreview(file);
      setIsVideo(true);
      setSendError("");
    };

    try {
      recorder.start(250);
    } catch (error) {
      console.error("Failed to start recording:", error);
      setCameraError("Unable to start video recording.");
      return;
    }

    mediaRecorderRef.current = recorder;
    recordingStartedAtRef.current = Date.now();
    setRecording(true);
    setRecordingSeconds(0);
    setCameraError("");

    recordingTimerRef.current = setInterval(() => {
      const elapsed = Math.floor(
        (Date.now() - recordingStartedAtRef.current) / 1000
      );
      setRecordingSeconds(elapsed);

      if (elapsed >= MAX_VIDEO_SECONDS && recorder.state === "recording") {
        recorder.stop();
      }
    }, 250);
  }, [
    cameraReady,
    recording,
    mediaFile,
    getSupportedVideoMimeType,
    stopRecordingTimer,
    setFilePreview,
  ]);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    stopRecordingTimer();

    try {
      if (recorder.state === "recording") recorder.stop();
    } catch (error) {
      console.warn("Could not stop recording:", error);
    }
  }, [stopRecordingTimer]);

  const handleCapturePointerDown = (event) => {
    if (!cameraReady || mediaFile || sending || recording) return;

    event.preventDefault();
    capturePointerRef.current = event.pointerId;
    captureTriggeredRef.current = false;

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}

    setIsHoldingCapture(true);

    captureHoldTimerRef.current = setTimeout(() => {
      captureHoldTimerRef.current = null;
      captureTriggeredRef.current = true;
      startRecording();
    }, HOLD_DELAY_MS);
  };

  const handleCapturePointerUp = (event) => {
    event.preventDefault();

    if (
      capturePointerRef.current !== null &&
      event.pointerId !== capturePointerRef.current
    ) {
      return;
    }

    clearCaptureHold();
    capturePointerRef.current = null;
    setIsHoldingCapture(false);

    if (captureTriggeredRef.current) {
      captureTriggeredRef.current = false;
      stopRecording();
    } else if (cameraReady && !mediaFile && !sending) {
      takePhoto();
    }
  };

  const handleCapturePointerCancel = () => {
    clearCaptureHold();
    capturePointerRef.current = null;
    setIsHoldingCapture(false);

    if (captureTriggeredRef.current) {
      captureTriggeredRef.current = false;
      stopRecording();
    }
  };

  const handleFileSelected = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      setSendError("Please select an image or video.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_MEDIA_BYTES) {
      setSendError("Please choose a file smaller than 100 MB.");
      event.target.value = "";
      return;
    }

    cancelledRecordingRef.current = true;
    stopCamera();
    clearCaptureHold();
    revokePreview();
    setFilePreview(file);
    setIsVideo(file.type.startsWith("video/"));
    setSendError("");
    setCameraError("");
    setEditingPhoto(false);
    event.target.value = "";
  };

  const resetSnap = useCallback(() => {
    clearCaptureHold();
    captureTriggeredRef.current = false;
    capturePointerRef.current = null;
    cancelledRecordingRef.current = true;

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {}
    }

    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];
    stopCamera();
    revokePreview();

    setMediaFile(null);
    setPreviewUrl("");
    setIsVideo(false);
    setSending(false);
    setSendError("");
    setCameraError("");
    setRecordingSeconds(0);
    setFlashEnabled(false);
    setZoom(1);
    setEditingPhoto(false);
    setSendStep("camera");
    setSelectedRecipients([]);
    setDeliveryResults([]);
    setSentRecipientKeys([]);
    setRecipientSearch("");
  }, [clearCaptureHold, stopCamera, revokePreview]);

  const handleClose = useCallback(() => {
    clearCaptureHold();
    captureTriggeredRef.current = false;
    capturePointerRef.current = null;
    cancelledRecordingRef.current = true;

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {}
    }

    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];
    stopCamera();
    revokePreview();

    setMediaFile(null);
    setPreviewUrl("");
    setSendError("");
    setCameraError("");
    setIsVideo(false);
    setEditingPhoto(false);
    setSnapTimer(5);
    setViewMode("once");
    setSelectedSound(null);
    setIsHoldingCapture(false);
    setSendStep("camera");
    setSelectedRecipients([]);
    setDeliveryResults([]);
    setSentRecipientKeys([]);
    setRecipientSearch("");
    setRecipientError("");
    onClose?.();
  }, [clearCaptureHold, stopCamera, revokePreview, onClose]);

  // Load conversations and social lists when the recipient screen opens.
  useEffect(() => {
    if (!isOpen || sendStep !== "recipients") return;

    let cancelled = false;

    const loadRecipients = async () => {
      const token = localStorage.getItem("mintza_token");

      if (!token) {
        setRecipientError("Please log in again to choose recipients.");
        return;
      }

      setRecipientLoading(true);
      setRecipientError("");

      const headers = { Authorization: `Bearer ${token}` };

      try {
        const meResponse = await fetch(`${BACKEND}/api/auth/me`, { headers });
        const meData = await readResponse(meResponse);
        const me = meData.user;

        if (!me?.id) throw new Error("Could not identify your account.");

        if (cancelled) return;
        setCurrentUserId(Number(me.id));

        const [chatsResult, followersResult, followingResult] =
          await Promise.allSettled([
            fetch(`${BACKEND}/api/chats`, { headers }).then(readResponse),
            fetch(
              `${BACKEND}/api/users/${me.id}/followers?limit=50&offset=0`,
              { headers }
            ).then(readResponse),
            fetch(
              `${BACKEND}/api/users/${me.id}/following?limit=50&offset=0`,
              { headers }
            ).then(readResponse),
          ]);

        if (cancelled) return;

        const chatsData =
          chatsResult.status === "fulfilled" ? chatsResult.value : {};

        const chats = [
          ...(Array.isArray(chatsData.inbox) ? chatsData.inbox : []),
          ...(Array.isArray(chatsData.requests) ? chatsData.requests : []),
        ];

        const chatMap = new Map();

        chats.forEach((chat) => {
          if (!chat?.id || !chat?.other_user_id) return;

          const userId = Number(chat.other_user_id);
          if (!userId || userId === Number(me.id)) return;

          const existing = chatMap.get(userId);

          chatMap.set(userId, {
            id: userId,
            username: chat.other_username || "User",
            displayName:
              chat.other_display_name ||
              chat.other_name ||
              chat.other_username ||
              "User",
            profile_url: chat.other_profile_url || "",
            is_verified: Boolean(chat.other_is_verified),
            chatId: existing?.chatId || chat.id,
          });
        });

        const conversationList = Array.from(chatMap.values());

        if (chatId) {
          const currentChat = chats.find(
            (chat) => String(chat.id) === String(chatId)
          );

          const currentName =
            currentChat?.other_display_name ||
            currentChat?.other_name ||
            currentChat?.other_username ||
            "Current conversation";

          const currentUser = currentChat?.other_user_id
            ? Number(currentChat.other_user_id)
            : null;

          conversationList.unshift({
            id: currentUser,
            username: currentChat?.other_username || "",
            displayName: currentName,
            profile_url: currentChat?.other_profile_url || "",
            is_verified: Boolean(currentChat?.other_is_verified),
            chatId,
            isCurrentChat: true,
          });
        }

        const followers =
          followersResult.status === "fulfilled"
            ? followersResult.value.followers || []
            : [];

        const following =
          followingResult.status === "fulfilled"
            ? followingResult.value.following || []
            : [];

        const normalizeUser = (user) => ({
          id: Number(user.id),
          username: user.username || "User",
          displayName: user.display_name || user.username || "User",
          profile_url: user.profile_url || "",
          is_verified: Boolean(user.is_verified),
        });

        setConversationRecipients(conversationList);
        setFollowerRecipients(
          followers
            .map(normalizeUser)
            .filter((user) => user.id && user.id !== Number(me.id))
        );
        setFollowingRecipients(
          following
            .map(normalizeUser)
            .filter((user) => user.id && user.id !== Number(me.id))
        );

        // Keep the current conversation selected automatically.
        setSelectedRecipients((previous) => {
          if (previous.length) return previous;
          return chatId
            ? [
                {
                  key: `chat:${chatId}`,
                  kind: "current",
                  chatId,
                  userId: currentUser,
                  username: currentName,
                  displayName: currentName,
                  profile_url: currentChat?.other_profile_url || "",
                },
              ]
            : [];
        });
      } catch (error) {
        console.error("Could not load Snap recipients:", error);
        if (!cancelled) {
          setRecipientError(
            error?.message || "Could not load your recipients."
          );
        }
      } finally {
        if (!cancelled) setRecipientLoading(false);
      }
    };

    loadRecipients();

    return () => {
      cancelled = true;
    };
  }, [isOpen, sendStep, chatId]);

  const existingChatByUser = useMemo(() => {
    const map = new Map();

    conversationRecipients.forEach((recipient) => {
      if (recipient.id && recipient.chatId) {
        map.set(Number(recipient.id), recipient.chatId);
      }
    });

    return map;
  }, [conversationRecipients]);

  const activeRecipientList = useMemo(() => {
    if (recipientTab === "followers") return followerRecipients;
    if (recipientTab === "following") return followingRecipients;
    return conversationRecipients;
  }, [
    recipientTab,
    followerRecipients,
    followingRecipients,
    conversationRecipients,
  ]);

  const filteredRecipients = useMemo(() => {
    const query = recipientSearch.trim().toLowerCase();
    if (!query) return activeRecipientList;

    return activeRecipientList.filter((recipient) => {
      return (
        recipient.username?.toLowerCase().includes(query) ||
        recipient.displayName?.toLowerCase().includes(query)
      );
    });
  }, [activeRecipientList, recipientSearch]);

  const toggleRecipient = (recipient) => {
    const isCurrent = Boolean(recipient.isCurrentChat);
    const key = isCurrent
      ? `chat:${recipient.chatId}`
      : `user:${recipient.id}`;

    setSelectedRecipients((previous) => {
      const exists = previous.some((item) => item.key === key);

      if (exists) {
        // The current conversation can be deselected too.
        return previous.filter((item) => item.key !== key);
      }

      return [
        ...previous,
        {
          key,
          kind: isCurrent ? "current" : "user",
          userId: recipient.id,
          chatId: recipient.chatId || existingChatByUser.get(Number(recipient.id)),
          username: recipient.username,
          displayName: recipient.displayName || recipient.username,
          profile_url: recipient.profile_url || "",
        },
      ];
    });

    setSendError("");
  };

  const isRecipientSelected = (recipient) => {
    const key = recipient.isCurrentChat
      ? `chat:${recipient.chatId}`
      : `user:${recipient.id}`;

    return selectedRecipients.some((item) => item.key === key);
  };

  const uploadSnapToChat = async (targetChatId, token) => {
    const formData = new FormData();
    formData.append("media", mediaFile, mediaFile.name);
    formData.append("chatId", String(targetChatId));
    formData.append("type", isVideo ? "video" : "image");
    formData.append(
      "timer",
      snapTimer == null ? "0" : String(snapTimer)
    );
    formData.append("viewMode", viewMode);

    if (selectedSound) {
      formData.append("soundId", selectedSound.id);
      formData.append("soundName", selectedSound.name);
      formData.append("soundArtist", selectedSound.artist);
    }

    const response = await fetch(
      `${BACKEND}/api/chats/${encodeURIComponent(targetChatId)}/snaps`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      }
    );

    return readResponse(response);
  };

  const sendSnap = async () => {
    if (sending) return;

    if (!mediaFile) {
      setSendError("Take a photo or video first.");
      return;
    }

    if (mediaFile.size > MAX_MEDIA_BYTES) {
      setSendError("This file exceeds the 100 MB upload limit.");
      return;
    }

    if (!selectedRecipients.length) {
      setSendError("Choose at least one person or conversation.");
      return;
    }

    const token = localStorage.getItem("mintza_token");

    if (!token) {
      setSendError("You are not logged in. Please log in again.");
      return;
    }

    if (!currentUserId && selectedRecipients.some((r) => r.kind === "user")) {
      setSendError("Your account could not be identified. Reload recipients.");
      return;
    }

    setSending(true);
    setSendError("");

    const results = [...deliveryResults];
    const alreadySent = new Set(sentRecipientKeys);
    const newlySentKeys = [...sentRecipientKeys];

    try {
      for (const recipient of selectedRecipients) {
        if (alreadySent.has(recipient.key)) continue;

        try {
          let targetChatId = recipient.chatId;

          // The current chat uses its original chat ID.
          // Other users use an existing DM or a newly created direct chat.
          if (!targetChatId && recipient.userId) {
            const response = await fetch(
              `${BACKEND}/api/chats/find-or-create`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  participantIds: [
                    Number(currentUserId),
                    Number(recipient.userId),
                  ],
                  type: "private",
                }),
              }
            );

            const chatData = await readResponse(response);
            targetChatId = chatData?.chat?.id;
          }

          if (!targetChatId) {
            throw new Error("Could not find or create this conversation.");
          }

          const data = await uploadSnapToChat(targetChatId, token);

          results.push({
            key: recipient.key,
            name: recipient.displayName || recipient.username || "Recipient",
            success: true,
            data,
          });

          newlySentKeys.push(recipient.key);
          alreadySent.add(recipient.key);
          setSentRecipientKeys([...newlySentKeys]);
          setDeliveryResults([...results]);
        } catch (error) {
          results.push({
            key: recipient.key,
            name: recipient.displayName || recipient.username || "Recipient",
            success: false,
            error: error?.message || "Failed to send.",
          });

          setDeliveryResults([...results]);
        }
      }

      const failed = results.filter((result) => !result.success);
      const successful = results.filter((result) => result.success);

      onSent?.({
        results,
        sent: successful.length,
        failed: failed.length,
      });

      if (failed.length === 0) {
        handleClose();
      } else {
        setSendError(
          `${successful.length} sent successfully. ${failed.length} failed. You can retry the failed sends.`
        );
      }
    } catch (error) {
      console.error("Failed to send Snap:", error);
      setSendError(error?.message || "Failed to send Snap.");
    } finally {
      setSending(false);
    }
  };

  useEffect(
    () => () => {
      clearCaptureHold();
      stopCamera();
      revokePreview();
      cancelledRecordingRef.current = true;

      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {}
      }

      mediaRecorderRef.current = null;
      recordedChunksRef.current = [];
    },
    [clearCaptureHold, stopCamera, revokePreview]
  );

  if (!isOpen) return null;

  const formattedSeconds = String(recordingSeconds).padStart(2, "0");
  const pendingCount = selectedRecipients.filter(
    (recipient) => !sentRecipientKeys.includes(recipient.key)
  ).length;

  const retryFailed = () => {
    setDeliveryResults((previous) =>
      previous.filter((result) => result.success)
    );
    setSendError("");
    sendSnap();
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-[#05080b] text-white overflow-hidden select-none"
      style={{ touchAction: "none" }}
    >
      {/* CAMERA AND PREVIEW */}
      <div className="absolute inset-0 bg-[#05080b]">
        {previewUrl ? (
          isVideo ? (
            <video
              src={previewUrl}
              className="w-full h-full object-contain"
              autoPlay
              muted
              loop
              playsInline
              controls
            />
          ) : (
            <img
              src={previewUrl}
              alt="Snap preview"
              className="w-full h-full object-contain"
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
                facingMode === "user" ? "scale-x-[-1]" : ""
              }`}
            />
            <canvas ref={canvasRef} className="hidden" />
          </>
        )}

        <div className="absolute inset-x-0 top-0 h-48 pointer-events-none bg-gradient-to-b from-black/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-72 pointer-events-none bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      </div>

      {/* TOP BAR */}
      <div
        className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4"
        style={{
          paddingTop: "calc(env(safe-area-inset-top) + 14px)",
        }}
      >
        <button
          type="button"
          onClick={handleClose}
          disabled={sending}
          className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-xl border border-white/15 flex items-center justify-center text-3xl font-light active:scale-90 transition-transform hover:bg-black/65 disabled:opacity-50"
          aria-label="Close"
        >
          ×
        </button>

        {streak > 0 && (
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#101b1b]/85 backdrop-blur-xl border border-orange-300/25 shadow-lg shadow-black/20">
            <span className="text-lg">🔥</span>
            <span className="font-bold text-sm">{streak}</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          {!previewUrl && sendStep === "camera" && (
            <>
              <button
                type="button"
                onClick={toggleFlash}
                className={`w-11 h-11 rounded-full backdrop-blur-xl border border-white/10 flex items-center justify-center text-lg ${
                  flashEnabled
                    ? "bg-white text-black"
                    : "bg-black/35 text-white"
                }`}
                aria-label="Toggle flash"
              >
                ⚡
              </button>

              <button
                type="button"
                onClick={switchCamera}
                disabled={recording || sending}
                className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-xl border border-white/10 flex items-center justify-center text-xl disabled:opacity-30"
                aria-label="Switch camera"
              >
                ↻
              </button>
            </>
          )}

          {previewUrl && !isVideo && !editingPhoto && sendStep === "camera" && (
            <button
              type="button"
              onClick={() => setEditingPhoto(true)}
              className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-xl border border-white/15 flex items-center justify-center text-lg"
              aria-label="Edit photo"
            >
              ✎
            </button>
          )}
        </div>
      </div>

      {/* RECORDING INDICATOR */}
      {recording && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2 rounded-full bg-black/55 backdrop-blur-xl border border-white/10">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
          <span className="font-semibold text-sm tabular-nums">
            0:{formattedSeconds}
          </span>
          <span className="text-xs text-white/60">
            / {MAX_VIDEO_SECONDS}s
          </span>
        </div>
      )}

      {cameraError && !previewUrl && sendStep === "camera" && (
        <div className="absolute left-5 right-5 top-28 z-30">
          <div className="rounded-2xl bg-black/70 backdrop-blur-xl border border-red-400/30 p-4 text-sm text-red-200">
            {cameraError}
          </div>
        </div>
      )}

      {!previewUrl && !cameraReady && !cameraError && sendStep === "camera" && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="rounded-full bg-black/50 px-4 py-2 text-sm text-white/80">
            Starting camera…
          </div>
        </div>
      )}

      {!previewUrl &&
        cameraReady &&
        maxZoom > 1 &&
        sendStep === "camera" && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-48 z-30">
            <div className="flex items-center gap-1 rounded-full bg-black/45 backdrop-blur-xl border border-white/10 p-1">
              {[1, 2, 3].map((level) =>
                level > maxZoom ? null : (
                  <button
                    key={level}
                    type="button"
                    onClick={() => applyZoom(Math.min(level, maxZoom))}
                    className={`min-w-9 h-9 px-2 rounded-full text-xs font-bold ${
                      Math.abs(zoom - level) < 0.15
                        ? "bg-white text-black"
                        : "text-white"
                    }`}
                  >
                    {level}×
                  </button>
                )
              )}
            </div>
          </div>
        )}

      {/* CAMERA CAPTURE CONTROLS */}
      {!previewUrl && sendStep === "camera" && (
        <div
          className="absolute bottom-0 left-0 right-0 z-30"
          style={{
            paddingBottom: "calc(env(safe-area-inset-bottom) + 18px)",
          }}
        >
          <div className="absolute left-5 bottom-5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-12 h-12 rounded-full bg-black/50 backdrop-blur-xl border border-white/15 flex items-center justify-center"
              aria-label="Open gallery"
            >
              <span className="text-xl">🖼️</span>
            </button>
          </div>

          <div className="flex flex-col items-center">
            <button
              type="button"
              disabled={!cameraReady || sending}
              onPointerDown={handleCapturePointerDown}
              onPointerUp={handleCapturePointerUp}
              onPointerCancel={handleCapturePointerCancel}
              onLostPointerCapture={handleCapturePointerCancel}
              onContextMenu={(event) => event.preventDefault()}
              className={`relative w-[82px] h-[82px] rounded-full border-[5px] border-white/95 flex items-center justify-center transition-transform disabled:opacity-40 ${
                recording ? "scale-105" : "active:scale-95"
              }`}
              style={{
                touchAction: "none",
                WebkitTouchCallout: "none",
              }}
              aria-label="Tap to take photo, hold to record video"
            >
              <div
                className={`rounded-full transition-all duration-150 ${
                  recording
                    ? "w-8 h-8 rounded-xl bg-red-500"
                    : "w-[68px] h-[68px] bg-white"
                }`}
              />

              {recording && (
                <svg
                  className="absolute inset-[-5px] w-[92px] h-[92px] -rotate-90 pointer-events-none"
                  viewBox="0 0 100 100"
                  aria-hidden="true"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="46"
                    fill="none"
                    stroke="white"
                    strokeWidth="4"
                    strokeDasharray="289"
                    strokeDashoffset={
                      289 - (recordingSeconds / MAX_VIDEO_SECONDS) * 289
                    }
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </button>

            <div className="mt-3 text-[11px] font-semibold tracking-wide text-white/75">
              Tap photo · Hold video
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW ACTIONS */}
      {previewUrl && sendStep === "camera" && (
        <div
          className="absolute bottom-0 left-0 right-0 z-30 px-4"
          style={{
            paddingBottom: "calc(env(safe-area-inset-bottom) + 18px)",
          }}
        >
          <div className="mb-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => !isVideo && setEditingPhoto(true)}
              disabled={isVideo}
              className={`flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-xs font-bold ${
                isVideo ? "opacity-60" : ""
              }`}
            >
              <span>⏱</span>
              <span>{snapTimer == null ? "∞" : `${snapTimer}s`}</span>
            </button>

            <button
              type="button"
              onClick={() => !isVideo && setEditingPhoto(true)}
              disabled={isVideo}
              className={`flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-xs font-bold ${
                isVideo ? "opacity-60" : ""
              }`}
            >
              <span>
                {viewMode === "once"
                  ? "1️⃣"
                  : viewMode === "replay"
                    ? "🔁"
                    : "♾️"}
              </span>
              <span className="capitalize">{viewMode}</span>
            </button>

            {selectedSound && (
              <span className="rounded-full border border-[#00D6A0]/30 bg-[#00D6A0]/10 px-3 py-1.5 text-xs">
                🎵 {selectedSound.name}
              </span>
            )}
          </div>

          <div className="mb-3 text-center text-xs text-white/65">
            {isVideo
              ? "Video Snap"
              : "Tap ✎ to add text directly to your Snap"}
          </div>

          {sendError && (
            <div className="mb-3 rounded-2xl bg-red-500/15 border border-red-500/20 px-4 py-3 text-sm text-red-200">
              {sendError}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetSnap}
              disabled={sending}
              className="shrink-0 rounded-2xl bg-white/10 border border-white/15 text-white px-5 py-4 font-bold text-sm disabled:opacity-50"
            >
              Retake
            </button>

            <button
              type="button"
              onClick={() => {
                setSendError("");
                setSendStep("recipients");
              }}
              disabled={sending}
              className="flex-1 rounded-2xl bg-[#00D6A0] text-[#04110e] py-4 font-extrabold text-base shadow-xl disabled:opacity-50"
            >
              Choose recipients →
            </button>
          </div>
        </div>
      )}

      {/* RECIPIENT PICKER */}
      {previewUrl && sendStep === "recipients" && (
        <div
          className="absolute inset-0 z-40 flex flex-col bg-[#080d12]/95 backdrop-blur-2xl"
          style={{
            paddingTop: "calc(env(safe-area-inset-top) + 12px)",
            paddingBottom: "env(safe-area-inset-bottom)",
          }}
        >
          <div className="flex items-center justify-between px-5 pb-4">
            <button
              type="button"
              onClick={() => {
                setSendStep("camera");
                setSendError("");
              }}
              disabled={sending}
              className="w-10 h-10 rounded-full bg-white/10 border border-white/10 text-xl"
              aria-label="Back to preview"
            >
              ‹
            </button>

            <div className="text-center">
              <div className="font-extrabold text-lg">Send your Snap</div>
              <div className="text-xs text-white/50">
                Choose who gets to see it
              </div>
            </div>

            <div className="w-10 h-10" />
          </div>

          <div className="mx-4 mb-4 rounded-2xl border border-white/10 bg-white/[0.06] p-3 flex items-center gap-3">
            {isVideo ? (
              <video
                src={previewUrl}
                className="w-14 h-16 rounded-xl object-cover bg-black"
                muted
                playsInline
              />
            ) : (
              <img
                src={previewUrl}
                alt="Snap thumbnail"
                className="w-14 h-16 rounded-xl object-cover bg-black"
              />
            )}

            <div className="min-w-0 flex-1">
              <div className="font-bold text-sm">
                {isVideo ? "Video Snap" : "Photo Snap"}
              </div>
              <div className="text-xs text-white/50 mt-1">
                {snapTimer == null ? "No timer" : `Disappears after ${snapTimer}s`}
                {" · "}
                {viewMode}
              </div>
              <div className="text-xs text-[#00D6A0] mt-1">
                {selectedRecipients.length} selected
              </div>
            </div>
          </div>

          <div className="px-4">
            <div className="flex gap-2 p-1 rounded-2xl bg-white/[0.06] border border-white/10">
              {[
                ["conversations", "Chats"],
                ["followers", "Followers"],
                ["following", "Following"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setRecipientTab(value);
                    setRecipientSearch("");
                  }}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition ${
                    recipientTab === value
                      ? "bg-[#00D6A0] text-[#04110e]"
                      : "text-white/65"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-3 relative">
              <input
                value={recipientSearch}
                onChange={(event) => setRecipientSearch(event.target.value)}
                placeholder="Search people..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 pl-10 text-sm text-white placeholder:text-white/35 outline-none focus:border-[#00D6A0]/50"
              />
              <span className="absolute left-3.5 top-3 text-white/40">
                ⌕
              </span>
            </div>
          </div>

          {recipientError && (
            <div className="mx-4 mt-3 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">
              {recipientError}
            </div>
          )}

          {recipientLoading ? (
            <div className="flex-1 flex items-center justify-center text-sm text-white/50">
              Loading people…
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto px-4 py-3">
              {filteredRecipients.length === 0 ? (
                <div className="py-12 text-center text-sm text-white/45">
                  {recipientTab === "conversations"
                    ? "No conversations found."
                    : "No people found."}
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredRecipients.map((recipient) => {
                    const selected = isRecipientSelected(recipient);
                    const key = recipient.isCurrentChat
                      ? `current-${recipient.chatId}`
                      : `${recipientTab}-${recipient.id}`;

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleRecipient(recipient)}
                        className={`w-full flex items-center gap-3 rounded-2xl px-3 py-3 text-left transition ${
                          selected
                            ? "bg-[#00D6A0]/10 border border-[#00D6A0]/35"
                            : "border border-transparent hover:bg-white/[0.05]"
                        }`}
                      >
                        <div className="relative shrink-0">
                          {recipient.profile_url ? (
                            <img
                              src={recipient.profile_url}
                              alt=""
                              className="w-11 h-11 rounded-full object-cover bg-white/10"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#00D6A0] to-[#167d73] flex items-center justify-center text-black font-extrabold">
                              {(recipient.displayName ||
                                recipient.username ||
                                "U")[0].toUpperCase()}
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-sm truncate">
                              {recipient.displayName ||
                                recipient.username ||
                                "User"}
                            </span>
                            {recipient.is_verified && (
                              <span className="text-[#00D6A0] text-xs">
                                ✓
                              </span>
                            )}
                          </div>
                          {recipient.username && (
                            <div className="text-xs text-white/45 truncate">
                              @{recipient.username}
                            </div>
                          )}
                          {recipient.isCurrentChat && (
                            <div className="text-[10px] text-[#00D6A0] mt-0.5">
                              Current conversation
                            </div>
                          )}
                        </div>

                        <div
                          className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs font-bold ${
                            selected
                              ? "bg-[#00D6A0] border-[#00D6A0] text-[#04110e]"
                              : "border-white/30 text-transparent"
                          }`}
                        >
                          ✓
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {deliveryResults.length > 0 && (
            <div className="mx-4 mb-3 rounded-xl border border-white/10 bg-white/[0.05] p-3">
              <div className="text-xs font-bold mb-2">
                Delivery status
              </div>
              <div className="space-y-1.5 max-h-24 overflow-y-auto">
                {deliveryResults.map((result, index) => (
                  <div
                    key={`${result.key}-${index}`}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate text-white/75">
                      {result.name}
                    </span>
                    <span
                      className={
                        result.success ? "text-[#00D6A0]" : "text-red-300"
                      }
                    >
                      {result.success ? "Sent ✓" : "Failed"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sendError && (
            <div className="mx-4 mb-3 rounded-xl border border-red-400/20 bg-red-500/10 p-3 text-xs text-red-200">
              {sendError}
            </div>
          )}

          <div className="px-4 pt-2 pb-3 border-t border-white/10">
            <button
              type="button"
              onClick={sendSnap}
              disabled={
                sending ||
                recipientLoading ||
                pendingCount === 0 ||
                selectedRecipients.length === 0
              }
              className="w-full rounded-2xl bg-[#00D6A0] py-4 text-[#04110e] font-extrabold text-base shadow-lg shadow-[#00D6A0]/10 disabled:opacity-40"
            >
              {sending
                ? "Sending Snap…"
                : pendingCount === 0 && selectedRecipients.length > 0
                  ? "All selected Snaps sent ✓"
                  : `Send to ${pendingCount} ${
                      pendingCount === 1 ? "person" : "people"
                    }`}
            </button>

            {sentRecipientKeys.length > 0 &&
              deliveryResults.some((result) => !result.success) && (
                <button
                  type="button"
                  onClick={retryFailed}
                  disabled={sending}
                  className="w-full mt-2 rounded-xl border border-white/15 bg-white/5 py-3 text-sm font-bold disabled:opacity-40"
                >
                  Retry failed sends
                </button>
              )}
          </div>
        </div>
      )}

      {/* PHOTO EDITOR */}
      {editingPhoto && previewUrl && !isVideo && (
        <PhotoEditor
          src={previewUrl}
          initialTimer={snapTimer}
          initialViewMode={viewMode}
          initialSound={selectedSound}
          onCancel={() => setEditingPhoto(false)}
          onDone={(blob, meta) => {
            if (!blob) return;

            const editedFile = new File(
              [blob],
              `mintza-snap-${Date.now()}.jpg`,
              {
                type: "image/jpeg",
                lastModified: Date.now(),
              }
            );

            if (editedFile.size > MAX_MEDIA_BYTES) {
              setSendError("Edited image exceeds the 100 MB limit.");
              return;
            }

            setFilePreview(editedFile);

            if (meta?.timer !== undefined) setSnapTimer(meta.timer);
            if (meta?.viewMode) setViewMode(meta.viewMode);
            if (meta && "sound" in meta) {
              setSelectedSound(meta.sound ?? null);
            }

            setEditingPhoto(false);
            setSendError("");
          }}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        capture={undefined}
        className="hidden"
        onChange={handleFileSelected}
      />
    </div>
  );
}
