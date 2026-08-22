import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import { socket } from "../utils/socket";
import { z } from "zod";
import { AgoraVideoPlayer } from "agora-rtc-react";
import { BACKEND } from "../utils/api";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const MAX_MESSAGE_LENGTH = 500;
const GIFT_ANIMATION_DURATION = 4000;
const DEBOUNCE_DELAY = 300;

const CATEGORIES = [
  "gaming",
  "music",
  "art",
  "education",
  "entertainment",
  "sports",
  "tech",
  "general",
];

const PRIVACY_OPTIONS = ["public", "private", "unlisted"];

// -----------------------------------------------------------------------------
// Validation
// -----------------------------------------------------------------------------

const streamFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title must be 100 characters or less"),

  category: z.enum(CATEGORIES),

  tags: z.string().transform((value) =>
    value
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean)
  ),

  privacy: z.enum(PRIVACY_OPTIONS),

  delay: z.coerce.number().min(0).max(300),

  autoRecord: z.boolean(),

  thumbnailFile: z.instanceof(File).nullable().optional(),

  agreed: z.literal(true, {
    errorMap: () => ({
      message: "You must agree to the terms",
    }),
  }),
});

// -----------------------------------------------------------------------------
// Gifts
// -----------------------------------------------------------------------------

const gifts = [
  {
    name: "Rose",
    price: 10,
    type: "rose",
    sound: "/sounds/rose.mp3",
    icon: "🌹",
  },
  {
    name: "Rocket",
    price: 50,
    type: "rocket",
    sound: "/sounds/rocket.mp3",
    icon: "🚀",
  },
  {
    name: "Diamond",
    price: 100,
    type: "diamond",
    sound: "/sounds/diamond.mp3",
    icon: "💎",
  },
  {
    name: "Heart",
    price: 25,
    type: "heart",
    sound: "/sounds/heart.mp3",
    icon: "❤️",
  },
  {
    name: "Star",
    price: 75,
    type: "star",
    sound: "/sounds/star.mp3",
    icon: "⭐",
  },
];

// -----------------------------------------------------------------------------
// Stream data hook
// -----------------------------------------------------------------------------

const useStreamData = (streamId) => {
  const [viewers, setViewers] = useState(0);
  const [messages, setMessages] = useState([]);
  const [topGifters, setTopGifters] = useState([]);
  const [recentDonations, setRecentDonations] = useState([]);
  const [joinRequests, setJoinRequests] = useState([]);
  const [chatMode, setChatMode] = useState(null);
  const [chatError, setChatError] = useState(null);

  useEffect(() => {
    if (!streamId) {
      setViewers(0);
      setMessages([]);
      setTopGifters([]);
      setRecentDonations([]);
      setJoinRequests([]);
      setChatMode(null);
      setChatError(null);
      return undefined;
    }

    const handleViewerCount = (count) => {
      setViewers(Number(count) || 0);
    };

    const handleChatMessage = (message) => {
      setMessages((previous) => [...previous.slice(-99), message]);
    };

    const handleTopGifters = (gifters) => {
      setTopGifters(Array.isArray(gifters) ? gifters : []);
    };

    const handleRecentDonations = (donations) => {
      setRecentDonations(
        Array.isArray(donations) ? donations : []
      );
    };

    const handleJoinRequest = (request) => {
      setJoinRequests((previous) => {
        if (
          request?.userId &&
          previous.some((item) => item.userId === request.userId)
        ) {
          return previous;
        }
        return [...previous, request];
      });
    };

    const handleChatModeUpdated = (mode) => {
      setChatMode(mode);
    };

    const handleChatError = (err) => {
      setChatError(err.message);
      setTimeout(() => setChatError(null), 3000);
    };

    const handleSuperChat = (superChatMsg) => {
      setMessages((previous) => [
        ...previous.slice(-99),
        {
          ...superChatMsg,
          type: "super_chat",
          text: superChatMsg.message,
          username: superChatMsg.username,
          avatar: superChatMsg.avatar,
          userId: superChatMsg.userId,
          timestamp: superChatMsg.timestamp,
        },
      ]);
    };

    const handleGiftSent = (giftMsg) => {
      setMessages((previous) => [
        ...previous.slice(-99),
        {
          id: `gift-${giftMsg.timestamp}-${giftMsg.userId}`,
          userId: giftMsg.userId,
          username: giftMsg.username,
          type: "gift",
          gift: giftMsg.gift,
          amount: giftMsg.amount,
          text: `sent ${giftMsg.gift?.icon || "🎁"} ${giftMsg.gift?.name || "a gift"}`,
          timestamp: giftMsg.timestamp,
        },
      ]);
    };

    const handleMessageDeleted = (data) => {
      setMessages((previous) =>
        previous.filter((msg) => msg.id !== data.messageId)
      );
    };

    const handleUserTimedOut = (data) => {
      setMessages((previous) =>
        previous.filter((msg) => msg.userId !== data.userId)
      );
    };

    const handleUserBanned = (data) => {
      setMessages((previous) =>
        previous.filter((msg) => msg.userId !== data.userId)
      );
    };

    const handlePollStarted = (poll) => {
      // Could store active polls in state if needed
      console.log("Poll started:", poll);
    };

    const handlePollUpdated = (data) => {
      console.log("Poll updated:", data);
    };

    const handlePollEnded = (data) => {
      console.log("Poll ended:", data);
    };

    const handleRaidReceived = (raidData) => {
      setMessages((previous) => [
        ...previous.slice(-99),
        {
          id: `raid-${raidData.fromStreamId}-${Date.now()}`,
          userId: raidData.raiderId,
          username: raidData.raiderUsername,
          type: "raid",
          text: ` raided with ${raidData.viewerCount} viewers!`,
          timestamp: Date.now(),
        },
      ]);
    };

    socket.on("viewer-count", handleViewerCount);
    socket.on("chat-message", handleChatMessage);
    socket.on("top-gifters", handleTopGifters);
    socket.on("recent-donations", handleRecentDonations);
    socket.on("join-request", handleJoinRequest);
    socket.on("chat-mode-updated", handleChatModeUpdated);
    socket.on("chat-error", handleChatError);
    socket.on("super-chat", handleSuperChat);
    socket.on("gift-sent", handleGiftSent);
    socket.on("message-deleted", handleMessageDeleted);
    socket.on("user-timed-out", handleUserTimedOut);
    socket.on("user-banned", handleUserBanned);
    socket.on("poll-started", handlePollStarted);
    socket.on("poll-updated", handlePollUpdated);
    socket.on("poll-ended", handlePollEnded);
    socket.on("raid-received", handleRaidReceived);

    return () => {
      socket.off("viewer-count", handleViewerCount);
      socket.off("chat-message", handleChatMessage);
      socket.off("top-gifters", handleTopGifters);
      socket.off("recent-donations", handleRecentDonations);
      socket.off("join-request", handleJoinRequest);
      socket.off("chat-mode-updated", handleChatModeUpdated);
      socket.off("chat-error", handleChatError);
      socket.off("super-chat", handleSuperChat);
      socket.off("gift-sent", handleGiftSent);
      socket.off("message-deleted", handleMessageDeleted);
      socket.off("user-timed-out", handleUserTimedOut);
      socket.off("user-banned", handleUserBanned);
      socket.off("poll-started", handlePollStarted);
      socket.off("poll-updated", handlePollUpdated);
      socket.off("poll-ended", handlePollEnded);
      socket.off("raid-received", handleRaidReceived);
    };
  }, [streamId]);

  const clearJoinRequests = useCallback(() => {
    setJoinRequests([]);
  }, []);

  return {
    viewers,
    messages,
    topGifters,
    recentDonations,
    joinRequests,
    setJoinRequests,
    clearJoinRequests,
    chatMode,
    chatError,
  };
};

// -----------------------------------------------------------------------------
// Agora hook
// -----------------------------------------------------------------------------

const useAgoraClient = () => {
  const clientRef = useRef(null);
  const localTracksRef = useRef({
    videoTrack: null,
    audioTrack: null,
  });

  const [localTracks, setLocalTracks] = useState({
    videoTrack: null,
    audioTrack: null,
  });

  const [joined, setJoined] = useState(false);
  const [remoteUsers, setRemoteUsers] = useState([]);

  useEffect(() => {
    const client = AgoraRTC.createClient({
      mode: "rtc",
      codec: "vp8",
    });

    clientRef.current = client;

    const handleUserPublished = async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);

        setRemoteUsers((previous) => {
          const existing = previous.find(
            (item) => item.uid === user.uid
          );

          if (existing) {
            return previous.map((item) =>
              item.uid === user.uid ? user : item
            );
          }

          return [...previous, user];
        });
      } catch (error) {
        console.error(
          "Failed to subscribe to remote Agora user:",
          error
        );
      }
    };

    const handleUserUnpublished = (user) => {
      setRemoteUsers((previous) =>
        previous.filter((item) => item.uid !== user.uid)
      );
    };

    const handleUserLeft = (user) => {
      setRemoteUsers((previous) =>
        previous.filter((item) => item.uid !== user.uid)
      );
    };

    client.on("user-published", handleUserPublished);
    client.on("user-unpublished", handleUserUnpublished);
    client.on("user-left", handleUserLeft);

    return () => {
      client.off("user-published", handleUserPublished);
      client.off("user-unpublished", handleUserUnpublished);
      client.off("user-left", handleUserLeft);

      if (client.connectionState !== "DISCONNECTED") {
        client.leave().catch((error) => {
          console.error("Failed to clean up Agora client:", error);
        });
      }

      clientRef.current = null;
    };
  }, []);

  const joinChannel = useCallback(
    async (channel, token, appId, uid) => {
      const client = clientRef.current;

      if (!client) {
        throw new Error("Agora client is not initialized");
      }

      if (!channel || !appId) {
        throw new Error("Invalid Agora channel or App ID");
      }

      try {
        if (client.connectionState !== "DISCONNECTED") {
          await client.leave();
        }

        const previousTracks = localTracksRef.current;

        previousTracks.videoTrack?.close();
        previousTracks.audioTrack?.close();

        localTracksRef.current = {
          videoTrack: null,
          audioTrack: null,
        };

        setLocalTracks({
          videoTrack: null,
          audioTrack: null,
        });

        await client.join(appId, channel, token || null, uid ?? null);

        const [audioTrack, videoTrack] =
          await AgoraRTC.createMicrophoneAndCameraTracks(
            {},
            {
              encoderConfig: "720p_1",
            }
          );

        localTracksRef.current = {
          audioTrack,
          videoTrack,
        };

        setLocalTracks({
          audioTrack,
          videoTrack,
        });

        await client.publish([audioTrack, videoTrack]);

        setJoined(true);
      } catch (error) {
        console.error("Failed to join Agora channel:", error);

        localTracksRef.current.videoTrack?.close();
        localTracksRef.current.audioTrack?.close();

        localTracksRef.current = {
          videoTrack: null,
          audioTrack: null,
        };

        setLocalTracks({
          videoTrack: null,
          audioTrack: null,
        });

        setJoined(false);

        try {
          if (client.connectionState !== "DISCONNECTED") {
            await client.leave();
          }
        } catch (leaveError) {
          console.error(
            "Failed to leave Agora channel after join failure:",
            leaveError
          );
        }

        throw error;
      }
    },
    []
  );

  const leaveChannel = useCallback(async () => {
    const client = clientRef.current;

    try {
      const tracks = localTracksRef.current;

      if (tracks.videoTrack) {
        try {
          await tracks.videoTrack.stop();
        } catch (error) {
          console.warn("Failed to stop video track:", error);
        }
        tracks.videoTrack.close();
      }

      if (tracks.audioTrack) {
        try {
          await tracks.audioTrack.stop();
        } catch (error) {
          console.warn("Failed to stop audio track:", error);
        }
        tracks.audioTrack.close();
      }

      localTracksRef.current = {
        videoTrack: null,
        audioTrack: null,
      };

      setLocalTracks({
        videoTrack: null,
        audioTrack: null,
      });

      if (client && client.connectionState !== "DISCONNECTED") {
        await client.leave();
      }

      setJoined(false);
      setRemoteUsers([]);
    } catch (error) {
      console.error("Failed to leave Agora channel:", error);

      setJoined(false);
      setRemoteUsers([]);
    }
  }, []);

  const toggleMicrophone = useCallback(() => {
    const track = localTracksRef.current.audioTrack;

    if (!track) return false;

    const enabled = track.enabled;
    track.setEnabled(!enabled);

    // Update state to trigger re-render
    setLocalTracks((prev) => ({
      ...prev,
      audioTrack: localTracksRef.current.audioTrack,
    }));

    return !enabled;
  }, []);

  const toggleCamera = useCallback(() => {
    const track = localTracksRef.current.videoTrack;

    if (!track) return false;

    const enabled = track.enabled;
    track.setEnabled(!enabled);

    setLocalTracks((prev) => ({
      ...prev,
      videoTrack: localTracksRef.current.videoTrack,
    }));

    return !enabled;
  }, []);

  return {
    client: clientRef.current,
    localTracks,
    joined,
    remoteUsers,
    joinChannel,
    leaveChannel,
    toggleMicrophone,
    toggleCamera,
  };
};

// -----------------------------------------------------------------------------
// Debounce hook
// -----------------------------------------------------------------------------

const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
};

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

export default function StreamerLive() {
  // ---------------------------------------------------------------------------
  // Authentication
  // ---------------------------------------------------------------------------

  const token = useMemo(
    () => localStorage.getItem("mintza_token"),
    []
  );

  // ---------------------------------------------------------------------------
  // Form state
  // ---------------------------------------------------------------------------

  const [formData, setFormData] = useState({
    title: "",
    category: "general",
    tags: "",
    privacy: "public",
    delay: 0,
    autoRecord: true,
    thumbnailFile: null,
    agreed: false,
  });

  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ---------------------------------------------------------------------------
  // Stream state
  // ---------------------------------------------------------------------------

  const [stream, setStream] = useState(null);
  const [streamError, setStreamError] = useState(null);

  // ---------------------------------------------------------------------------
  // Live data
  // ---------------------------------------------------------------------------

  const [chat, setChat] = useState("");
  const [giftsFlying, setGiftsFlying] = useState([]);

  // ---------------------------------------------------------------------------
  // UI state
  // ---------------------------------------------------------------------------

  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [showGiftPanel, setShowGiftPanel] = useState(false);
  const [showJoinRequests, setShowJoinRequests] = useState(false);
  const [showRemoteUsers, setShowRemoteUsers] = useState(false);

  // ---------------------------------------------------------------------------
  // Refs
  // ---------------------------------------------------------------------------

  const videoContainerRef = useRef(null);
  const chatContainerRef = useRef(null);
  const chatInputRef = useRef(null);

  // ---------------------------------------------------------------------------
  // Hooks
  // ---------------------------------------------------------------------------

  const {
    viewers,
    messages,
    topGifters,
    recentDonations,
    joinRequests,
    setJoinRequests,
    clearJoinRequests,
    chatMode,
    chatError,
  } = useStreamData(stream?.stream_id || null);

  const {
    localTracks,
    joined,
    remoteUsers,
    joinChannel,
    leaveChannel,
    toggleMicrophone,
    toggleCamera,
  } = useAgoraClient();

  const debouncedChat = useDebounce(chat, DEBOUNCE_DELAY);

  useEffect(() => {
    void debouncedChat;
  }, [debouncedChat]);

  // ---------------------------------------------------------------------------
  // Auto-scroll chat
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // ---------------------------------------------------------------------------
  // Cleanup stream when component unmounts
  // ---------------------------------------------------------------------------

  useEffect(() => {
    return () => {
      leaveChannel().catch((error) => {
        console.error(
          "Failed to clean up stream on unmount:",
          error
        );
      });
    };
  }, [leaveChannel]);

  // ---------------------------------------------------------------------------
  // Form handlers
  // ---------------------------------------------------------------------------

  const handleInputChange = useCallback(
    (event) => {
      const { name, value, type } = event.target;

      const nextValue =
        type === "checkbox"
          ? event.target.checked
          : type === "file"
          ? event.target.files?.[0] || null
          : type === "number"
          ? Number(value)
          : value;

      setFormData((previous) => ({
        ...previous,
        [name]: nextValue,
      }));

      if (formErrors[name]) {
        setFormErrors((previous) => ({
          ...previous,
          [name]: "",
        }));
      }
    },
    [formErrors]
  );

  const validateForm = useCallback(() => {
    const result = streamFormSchema.safeParse(formData);

    if (result.success) {
      setFormErrors({});
      return true;
    }

    const errors = {};

    result.error.issues.forEach((issue) => {
      const field = issue.path[0];

      if (field) {
        errors[field] = issue.message;
      }
    });

    setFormErrors(errors);
    return false;
  }, [formData]);

  // ---------------------------------------------------------------------------
  // Start stream
  // ---------------------------------------------------------------------------

  const startStream = useCallback(async () => {
    if (!token) {
      setStreamError("You must be logged in to start a stream.");
      return;
    }

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setStreamError(null);

    try {
      // Upload thumbnail
      let thumbnail = "";

      if (formData.thumbnailFile) {
        const uploadFormData = new FormData();
        uploadFormData.append("file", formData.thumbnailFile);

        const uploadResponse = await fetch(
          `${BACKEND}/api/upload/thumbnail`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: uploadFormData,
          }
        );

        if (!uploadResponse.ok) {
          const errorText = await uploadResponse.text();
          throw new Error(errorText || "Failed to upload thumbnail");
        }

        const uploadData = await uploadResponse.json();
        thumbnail = uploadData.url || "";
      }

      // Create stream
      const streamResponse = await fetch(
        `${BACKEND}/api/livestreams/create`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: formData.title.trim(),
            category: formData.category,
            tags: formData.tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean),
            privacy: formData.privacy,
            delay: Number(formData.delay),
            autoRecord: formData.autoRecord,
            thumbnail,
          }),
        }
      );

      if (!streamResponse.ok) {
        let message = "Failed to create stream";

        try {
          const errorData = await streamResponse.json();
          message = errorData.message || errorData.error || message;
        } catch {
          // Ignore JSON parsing errors.
        }

        throw new Error(message);
      }

      const streamData = await streamResponse.json();

      if (!streamData?.stream_id) {
        throw new Error(
          "The server did not return a stream ID."
        );
      }

      setStream(streamData);

      // Get Agora token
      const tokenResponse = await fetch(
        `${BACKEND}/api/agora/token`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            channelName: streamData.stream_id,
          }),
        }
      );

      if (!tokenResponse.ok) {
        let message = "Failed to get Agora token";

        try {
          const errorData = await tokenResponse.json();
          message = errorData.message || errorData.error || message;
        } catch {
          // Ignore JSON parsing errors.
        }

        throw new Error(message);
      }

      const agoraData = await tokenResponse.json();
      const { appId, token: agoraToken, uid } = agoraData;

      if (!appId) {
        throw new Error(
          "Agora App ID was not returned by the server."
        );
      }

      // Join Agora and publish camera/microphone
      await joinChannel(streamData.stream_id, agoraToken, appId, uid);

      // Notify socket server
      socket.emit("join-stream", streamData.stream_id);

      // Request initial data
      socket.emit("get-top-gifters", { streamId: streamData.stream_id });
      socket.emit("get-recent-donations", { streamId: streamData.stream_id });
    } catch (error) {
      console.error("Failed to start stream:", error);

      setStream(null);

      setStreamError(
        error instanceof Error
          ? error.message
          : "Failed to start stream"
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, token, validateForm, joinChannel]);

  // ---------------------------------------------------------------------------
  // End stream
  // ---------------------------------------------------------------------------

  const endStream = useCallback(async () => {
    const streamId = stream?.stream_id;

    try {
      if (streamId && token) {
        const response = await fetch(
          `${BACKEND}/api/livestreams/end/${streamId}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          console.warn(
            "Backend failed to end stream:",
            response.status
          );
        }
      }
    } catch (error) {
      console.error(
        "Failed to end stream on backend:",
        error
      );
    } finally {
      await leaveChannel();

      if (streamId) {
        socket.emit("leave-stream", streamId);
      }

      setStream(null);
      clearJoinRequests();
      setStreamError(null);
      setShowGiftPanel(false);
      setShowJoinRequests(false);
      setShowRemoteUsers(false);
    }
  }, [stream, token, leaveChannel, clearJoinRequests]);

  // ---------------------------------------------------------------------------
  // Chat
  // ---------------------------------------------------------------------------

  const sendMessage = useCallback(() => {
    const message = chat.trim();

    if (!message || !stream) {
      return;
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      setFormErrors((previous) => ({
        ...previous,
        chat: `Message must be less than ${MAX_MESSAGE_LENGTH} characters`,
      }));
      return;
    }

    // ✅ FIXED: Use "stream-chat-message" to match backend
    socket.emit("stream-chat-message", {
      streamId: stream.stream_id,
      text: message,
    });

    setChat("");

    setFormErrors((previous) => ({
      ...previous,
      chat: "",
    }));
  }, [chat, stream]);

  const handleChatKeyDown = useCallback(
    (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
      }
    },
    [sendMessage]
  );

  // ---------------------------------------------------------------------------
  // Gifts
  // ---------------------------------------------------------------------------

  const animateGift = useCallback(
    (gift) => {
      const id = `${Date.now()}-${Math.random()}`;

      const audio = new Audio(gift.sound);
      audio.volume = volume / 100;

      audio.play().catch(() => {
        // Browser may block autoplay until user interaction.
      });

      setGiftsFlying((previous) => [
        ...previous,
        {
          ...gift,
          id,
          left: Math.random() * 80 + 10,
        },
      ]);

      window.setTimeout(() => {
        setGiftsFlying((previous) =>
          previous.filter((item) => item.id !== id)
        );
      }, GIFT_ANIMATION_DURATION);
    },
    [volume]
  );

  const sendGift = useCallback(
    (gift) => {
      if (!stream) return;

      // Animate locally
      animateGift(gift);

      // Send to backend
      socket.emit("send-gift", {
        streamId: stream.stream_id,
        giftId: gifts.findIndex((g) => g.type === gift.type) + 1,
        amount: gift.price,
      });

      setShowGiftPanel(false);
    },
    [stream, animateGift]
  );

  // ---------------------------------------------------------------------------
  // Join requests
  // ---------------------------------------------------------------------------

  const acceptJoin = useCallback(
    (request) => {
      if (!stream || !request?.userId) {
        return;
      }

      socket.emit("accept-join", {
        streamId: stream.stream_id,
        userId: request.userId,
      });

      setJoinRequests((previous) =>
        previous.filter((item) => item.userId !== request.userId)
      );
    },
    [stream, setJoinRequests]
  );

  const rejectJoin = useCallback(
    (request) => {
      if (!stream || !request?.userId) {
        return;
      }

      socket.emit("reject-join", {
        streamId: stream.stream_id,
        userId: request.userId,
      });

      setJoinRequests((previous) =>
        previous.filter((item) => item.userId !== request.userId)
      );
    },
    [stream, setJoinRequests]
  );

  // ---------------------------------------------------------------------------
  // Chat mode controls (Streamer only)
  // ---------------------------------------------------------------------------

  const updateChatMode = useCallback(
    (mode, extra = {}) => {
      if (!stream) return;

      socket.emit("update-chat-mode", {
        streamId: stream.stream_id,
        mode,
        ...extra,
      });
    },
    [stream]
  );

  // ---------------------------------------------------------------------------
  // Fullscreen
  // ---------------------------------------------------------------------------

  const toggleFullscreen = useCallback(async () => {
    const element = videoContainerRef.current;

    if (!element) {
      return;
    }

    try {
      if (!document.fullscreenElement) {
        await element.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Memoized values
  // ---------------------------------------------------------------------------

  const sortedMessages = useMemo(
    () =>
      [...messages].sort(
        (a, b) =>
          Number(a.timestamp || 0) - Number(b.timestamp || 0)
      ),
    [messages]
  );

  const totalEarnings = useMemo(
    () =>
      recentDonations.reduce(
        (sum, donation) =>
          sum + Number(donation.amount || 0),
        0
      ),
    [recentDonations]
  );

  // ---------------------------------------------------------------------------
  // Not authenticated
  // ---------------------------------------------------------------------------

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black px-4 text-white">
        <div className="w-full max-w-md rounded-xl bg-gray-900 p-8 text-center">
          <h1 className="mb-3 text-2xl font-bold">
            Sign in to go live
          </h1>

          <p className="text-gray-400">
            You need to be authenticated before starting a
            livestream.
          </p>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="min-h-screen bg-black text-white">
      {/* ------------------------------------------------------------------ */}
      {/* Header                                                             */}
      {/* ------------------------------------------------------------------ */}

      <header className="border-b border-gray-800 bg-gray-900 p-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <h1 className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-2xl font-bold text-transparent">
            {stream?.title || "Go Live"}
          </h1>

          {stream && (
            <div className="flex items-center gap-3">
              {/* Join Requests Badge */}
              {joinRequests.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setShowJoinRequests((prev) => !prev)
                  }
                  className="relative rounded-lg bg-yellow-600 px-3 py-2 text-sm font-medium transition-colors hover:bg-yellow-700"
                >
                  👥 Join Requests
                  <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold">
                    {joinRequests.length}
                  </span>
                </button>
              )}

              <span className="flex items-center gap-2">
                <span className="h-3 w-3 animate-pulse rounded-full bg-red-500" />
                {viewers.toLocaleString()} viewers
              </span>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="rounded-lg p-2 transition-colors hover:bg-gray-800"
                aria-label="Toggle fullscreen"
              >
                {isFullscreen ? (
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25"
                    />
                  </svg>
                ) : (
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
                    />
                  </svg>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  setShowSettings((previous) => !previous)
                }
                className="rounded-lg p-2 transition-colors hover:bg-gray-800"
                aria-label="Settings"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 001.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426.756-2.924.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 001.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </button>

              <button
                type="button"
                onClick={endStream}
                className="rounded-lg bg-red-600 px-4 py-2 font-medium transition-colors hover:bg-red-700"
              >
                End Stream
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ------------------------------------------------------------------ */}
      {/* Main                                                               */}
      {/* ------------------------------------------------------------------ */}

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 p-4 lg:grid-cols-3">
        {!stream ? (
          /* ================================================================ */
          /* Stream setup                                                     */
          /* ================================================================ */

          <div className="lg:col-span-3">
            <div className="mx-auto max-w-2xl rounded-xl bg-gray-900 p-6">
              <h2 className="mb-2 text-3xl font-bold">
                Start Your Stream
              </h2>

              <p className="mb-6 text-sm text-gray-400">
                All authenticated users can go live. Choose
                your settings and start streaming.
              </p>

              {streamError && (
                <div className="mb-4 rounded-lg border border-red-500 bg-red-900/50 p-4 text-red-200">
                  {streamError}
                </div>
              )}

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  startStream();
                }}
                className="space-y-4"
              >
                {/* Title */}
                <div>
                  <label
                    htmlFor="title"
                    className="mb-2 block text-sm font-medium"
                  >
                    Stream Title *
                  </label>

                  <input
                    type="text"
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    className={`w-full rounded-lg border p-3 bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      formErrors.title
                        ? "border-red-500"
                        : "border-gray-700"
                    }`}
                    placeholder="Enter an engaging title..."
                    maxLength={100}
                    required
                  />

                  {formErrors.title && (
                    <p className="mt-1 text-sm text-red-400">
                      {formErrors.title}
                    </p>
                  )}
                </div>

                {/* Category + Privacy */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="category"
                      className="mb-2 block text-sm font-medium"
                    >
                      Category
                    </label>

                    <select
                      id="category"
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat.charAt(0).toUpperCase() + cat.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="privacy"
                      className="mb-2 block text-sm font-medium"
                    >
                      Privacy
                    </label>

                    <select
                      id="privacy"
                      name="privacy"
                      value={formData.privacy}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {PRIVACY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt.charAt(0).toUpperCase() + opt.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Tags */}
                <div>
                  <label
                    htmlFor="tags"
                    className="mb-2 block text-sm font-medium"
                  >
                    Tags
                  </label>

                  <input
                    type="text"
                    id="tags"
                    name="tags"
                    value={formData.tags}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="gaming, music, live..."
                  />
                </div>

                {/* Thumbnail */}
                <div>
                  <label
                    htmlFor="thumbnail"
                    className="mb-2 block text-sm font-medium"
                  >
                    Thumbnail
                  </label>

                  <input
                    type="file"
                    id="thumbnail"
                    name="thumbnailFile"
                    onChange={handleInputChange}
                    accept="image/*"
                    className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3 file:mr-4 file:rounded-full file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-blue-700"
                  />
                </div>

                {/* Delay + Auto record */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="delay"
                      className="mb-2 block text-sm font-medium"
                    >
                      Stream Delay (seconds)
                    </label>

                    <input
                      type="number"
                      id="delay"
                      name="delay"
                      value={formData.delay}
                      onChange={handleInputChange}
                      min="0"
                      max="300"
                      className="w-full rounded-lg border border-gray-700 bg-gray-800 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />

                    {formErrors.delay && (
                      <p className="mt-1 text-sm text-red-400">
                        {formErrors.delay}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="autoRecord"
                      name="autoRecord"
                      checked={formData.autoRecord}
                      onChange={handleInputChange}
                      className="h-4 w-4 rounded border-gray-600 bg-gray-800 text-blue-600 focus:ring-blue-500"
                    />

                    <label
                      htmlFor="autoRecord"
                      className="ml-2 text-sm font-medium"
                    >
                      Auto-record stream
                    </label>
                  </div>
                </div>

                {/* Terms */}
                <div className="flex items-start">
                  <input
                    type="checkbox"
                    id="agreed"
                    name="agreed"
                    checked={formData.agreed}
                    onChange={handleInputChange}
                    className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-800 text-blue-600 focus:ring-blue-500"
                    required
                  />

                  <label
                    htmlFor="agreed"
                    className="ml-2 text-sm"
                  >
                    I agree to the{" "}
                    <a
                      href="#"
                      className="text-blue-400 hover:underline"
                    >
                      Terms of Service
                    </a>{" "}
                    and{" "}
                    <a
                      href="#"
                      className="text-blue-400 hover:underline"
                    >
                      Community Guidelines
                    </a>
                  </label>
                </div>

                {formErrors.agreed && (
                  <p className="text-sm text-red-400">
                    {formErrors.agreed}
                  </p>
                )}

                {/* Go Live */}
                <button
                  type="submit"
                  disabled={isSubmitting || !formData.agreed}
                  className="w-full rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 py-3 font-bold text-white transition-all hover:from-blue-700 hover:to-purple-700 disabled:cursor-not-allowed disabled:from-gray-600 disabled:to-gray-700"
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center">
                      <svg
                        className="-ml-1 mr-3 h-5 w-5 animate-spin text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>

                      Starting Stream...
                    </span>
                  ) : (
                    "Go Live"
                  )}
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* ================================================================ */
          /* Live stream                                                      */
          /* ================================================================ */

          <>
            {/* Video */}
            <div className="space-y-4 lg:col-span-2">
              <div
                ref={videoContainerRef}
                className="relative overflow-hidden rounded-xl bg-gray-900"
              >
                {joined && localTracks.videoTrack ? (
                  <AgoraVideoPlayer
                    videoTrack={localTracks.videoTrack}
                    className="aspect-video w-full"
                  />
                ) : (
                  <div className="flex aspect-video w-full items-center justify-center">
                    <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-blue-500" />
                  </div>
                )}

                {/* Live indicator */}
                <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-red-600/90 px-3 py-1">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                  <span className="text-sm font-medium">LIVE</span>
                  <span className="text-sm">
                    {viewers.toLocaleString()}
                  </span>
                </div>

                {/* Chat mode indicator */}
                {chatMode?.mode && chatMode.mode !== "normal" && (
                  <div className="absolute left-4 top-14 rounded-full bg-yellow-600/90 px-3 py-1 text-xs font-medium">
                    {chatMode.mode === "slow" && `⏱️ Slow Mode (${chatMode.interval}s)`}
                    {chatMode.mode === "followers_only" && "🔒 Followers Only"}
                    {chatMode.mode === "subscribers_only" && "⭐ Subscribers Only"}
                    {chatMode.mode === "emote_only" && "😊 Emote Only"}
                  </div>
                )}

                {/* Volume */}
                <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-lg bg-black/50 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => setIsMuted((prev) => !prev)}
                    className="text-white transition-colors hover:text-gray-300"
                    aria-label={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted ? "🔇" : "🔊"}
                  </button>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={isMuted ? 0 : volume}
                    onChange={(event) => {
                      const nextVolume = Number(event.target.value);
                      setVolume(nextVolume);
                      setIsMuted(nextVolume === 0);
                    }}
                    className="h-1 w-20 cursor-pointer appearance-none rounded-lg bg-gray-600"
                  />

                  <span className="text-sm">
                    {isMuted ? 0 : volume}%
                  </span>
                </div>

                {/* Mic + Camera Controls */}
                <div className="absolute bottom-4 right-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMicrophone}
                    className={`rounded-lg p-2 transition-colors ${
                      localTracks.audioTrack?.enabled
                        ? "bg-green-600/80 hover:bg-green-600"
                        : "bg-red-600/80 hover:bg-red-600"
                    }`}
                    aria-label={
                      localTracks.audioTrack?.enabled
                        ? "Mute microphone"
                        : "Unmute microphone"
                    }
                  >
                    {localTracks.audioTrack?.enabled ? (
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                      </svg>
                    ) : (
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                      </svg>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleCamera}
                    className={`rounded-lg p-2 transition-colors ${
                      localTracks.videoTrack?.enabled
                        ? "bg-blue-600/80 hover:bg-blue-600"
                        : "bg-red-600/80 hover:bg-red-600"
                    }`}
                    aria-label={
                      localTracks.videoTrack?.enabled
                        ? "Turn off camera"
                        : "Turn on camera"
                    }
                  >
                    {localTracks.videoTrack?.enabled ? (
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    ) : (
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                      </svg>
                    )}
                  </button>

                  {remoteUsers.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setShowRemoteUsers((prev) => !prev)
                      }
                      className="rounded-lg bg-purple-600/80 p-2 transition-colors hover:bg-purple-600"
                      aria-label="View guests"
                    >
                      <span className="text-sm font-medium">
                        {remoteUsers.length}
                      </span>
                    </button>
                  )}
                </div>

                {/* Remote participants overlay */}
                {showRemoteUsers && remoteUsers.length > 0 && (
                  <div className="absolute bottom-16 right-4 flex gap-2">
                    {remoteUsers.map((user) => (
                      <div
                        key={user.uid}
                        className="h-24 w-32 overflow-hidden rounded-lg border-2 border-purple-500 bg-black"
                      >
                        <AgoraVideoPlayer
                          videoTrack={user.videoTrack}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Flying gifts */}
                {giftsFlying.map((gift) => (
                  <div
                    key={gift.id}
                    className="pointer-events-none absolute"
                    style={{
                      bottom: "20%",
                      left: `${gift.left}%`,
                      animation: `float ${GIFT_ANIMATION_DURATION}ms ease-out forwards`,
                    }}
                  >
                    <span className="text-4xl">{gift.icon}</span>
                  </div>
                ))}
              </div>

              {/* Stream info */}
              <div className="rounded-xl bg-gray-900 p-4">
                <h3 className="mb-2 text-xl font-bold">
                  {stream.title}
                </h3>

                <div className="flex items-center gap-4 text-sm text-gray-400">
                  <span>{stream.category}</span>
                  <span>•</span>
                  <span>{stream.privacy}</span>
                  {stream.created_at && (
                    <>
                      <span>•</span>
                      <span>
                        {new Date(
                          stream.created_at
                        ).toLocaleDateString()}
                      </span>
                    </>
                  )}
                </div>

                {Array.isArray(stream.tags) &&
                  stream.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {stream.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-gray-800 px-2 py-1 text-xs"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
              </div>

              {/* Join Requests Panel */}
              {showJoinRequests && joinRequests.length > 0 && (
                <div className="rounded-xl bg-gray-900 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-bold">Join Requests</h3>
                    <button
                      type="button"
                      onClick={() => setShowJoinRequests(false)}
                      className="text-gray-400 hover:text-white"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-2">
                    {joinRequests.map((request) => (
                      <div
                        key={request.userId}
                        className="flex items-center justify-between rounded-lg bg-gray-800 p-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 overflow-hidden rounded-full bg-gray-700">
                            {request.profileUrl ? (
                              <img
                                src={request.profileUrl}
                                alt={request.username}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-sm font-bold">
                                {request.username?.[0]?.toUpperCase() || "?"}
                              </div>
                            )}
                          </div>
                          <span className="font-medium">
                            {request.username || "Unknown User"}
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => acceptJoin(request)}
                            className="rounded-lg bg-green-600 px-3 py-1 text-sm font-medium transition-colors hover:bg-green-700"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => rejectJoin(request)}
                            className="rounded-lg bg-red-600 px-3 py-1 text-sm font-medium transition-colors hover:bg-red-700"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Chat */}
              <div className="overflow-hidden rounded-xl bg-gray-900">
                <div className="border-b border-gray-800 p-4">
                  <h3 className="flex items-center gap-2 font-bold">
                    <span>💬</span>
                    Live Chat
                  </h3>
                </div>

                <div
                  ref={chatContainerRef}
                  className="h-64 space-y-2 overflow-y-auto p-4"
                >
                  {sortedMessages.length === 0 ? (
                    <p className="text-center text-gray-500">
                      No messages yet. Be the first!
                    </p>
                  ) : (
                    sortedMessages.map((message, index) => (
                      <div
                        key={
                          message.id ||
                          `${message.timestamp}-${index}`
                        }
                        className={`flex items-start gap-2 ${
                          message.type === "super_chat"
                            ? "rounded-lg bg-gradient-to-r from-yellow-900/30 to-orange-900/30 p-2"
                            : message.type === "gift"
                            ? "rounded-lg bg-purple-900/30 p-2"
                            : message.type === "raid"
                            ? "rounded-lg bg-blue-900/30 p-2 text-blue-300"
                            : ""
                        }`}
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-700">
                          {message.avatar ? (
                            <img
                              src={message.avatar}
                              alt={message.username}
                              className="h-full w-full rounded-full object-cover"
                            />
                          ) : (
                            <span className="text-xs font-bold">
                              {message.username?.[0]?.toUpperCase() || "?"}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-semibold ${
                                message.role === "admin" ||
                                message.role === "moderator"
                                  ? "text-red-400"
                                  : message.type === "super_chat"
                                  ? "text-yellow-400"
                                  : "text-blue-400"
                              }`}
                            >
                              {message.username || "Unknown"}
                            </span>

                            {message.role === "admin" && (
                              <span className="rounded bg-red-600 px-1 text-[10px]">
                                ADMIN
                              </span>
                            )}

                            {message.role === "moderator" && (
                              <span className="rounded bg-green-600 px-1 text-[10px]">
                                MOD
                              </span>
                            )}

                            {message.type === "super_chat" && (
                              <span className="rounded-full bg-yellow-600 px-2 text-[10px] font-bold">
                                ${message.amount}
                              </span>
                            )}

                            {message.type === "gift" && (
                              <span className="rounded-full bg-purple-600 px-2 text-[10px] font-bold">
                                {message.gift?.icon} ${message.amount}
                              </span>
                            )}
                          </div>

                          <p className="break-words text-sm text-gray-300">
                            {message.text}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Chat error */}
                {chatError && (
                  <div className="border-t border-red-800 bg-red-900/30 px-4 py-2 text-sm text-red-300">
                    {chatError}
                  </div>
                )}

                {/* Chat input */}
                <div className="border-t border-gray-800 p-3">
                  <div className="flex gap-2">
                    <input
                      ref={chatInputRef}
                      type="text"
                      value={chat}
                      onChange={(e) => setChat(e.target.value)}
                      onKeyDown={handleChatKeyDown}
                      placeholder={
                        chatMode?.mode === "emote_only"
                          ? "Emotes only..."
                          : chatMode?.mode === "slow"
                          ? `Slow mode (${chatMode.interval}s)...`
                          : chatMode?.mode === "followers_only"
                          ? "Followers only..."
                          : chatMode?.mode === "subscribers_only"
                          ? "Subscribers only..."
                          : "Send a message..."
                      }
                      maxLength={MAX_MESSAGE_LENGTH}
                      className="flex-1 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowGiftPanel((prev) => !prev)
                      }
                      className="rounded-lg bg-purple-600 px-3 py-2 text-sm transition-colors hover:bg-purple-700"
                      title="Send gift"
                    >
                      🎁
                    </button>

                    <button
                      type="button"
                      onClick={sendMessage}
                      disabled={!chat.trim()}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium transition-colors hover:bg-blue-700 disabled:opacity-50"
                    >
                      Send
                    </button>
                  </div>

                  {formErrors.chat && (
                    <p className="mt-1 text-xs text-red-400">
                      {formErrors.chat}
                    </p>
                  )}
                </div>
              </div>

              {/* Gift Panel */}
              {showGiftPanel && (
                <div className="rounded-xl bg-gray-900 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-bold">Send Gift</h3>
                    <button
                      type="button"
                      onClick={() => setShowGiftPanel(false)}
                      className="text-gray-400 hover:text-white"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {gifts.map((gift) => (
                      <button
                        key={gift.type}
                        type="button"
                        onClick={() => sendGift(gift)}
                        className="flex flex-col items-center gap-1 rounded-lg bg-gray-800 p-3 transition-colors hover:bg-gray-700"
                      >
                        <span className="text-2xl">{gift.icon}</span>
                        <span className="text-xs">{gift.name}</span>
                        <span className="text-xs text-yellow-400">
                          {gift.price} coins
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Top Gifters */}
              {topGifters.length > 0 && (
                <div className="rounded-xl bg-gray-900 p-4">
                  <h3 className="mb-3 flex items-center gap-2 font-bold">
                    <span>🏆</span>
                    Top Gifters
                  </h3>

                  <div className="space-y-2">
                    {topGifters.map((gifter, index) => (
                      <div
                        key={gifter.username || index}
                        className="flex items-center gap-3"
                      >
                        <span className="w-6 text-center text-sm">
                          {index === 0
                            ? "🥇"
                            : index === 1
                            ? "🥈"
                            : index === 2
                            ? "🥉"
                            : `#${index + 1}`}
                        </span>

                        <div className="h-8 w-8 overflow-hidden rounded-full bg-gray-700">
                          {gifter.profile_url ? (
                            <img
                              src={gifter.profile_url}
                              alt={gifter.username}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs font-bold">
                              {gifter.username?.[0]?.toUpperCase() || "?"}
                            </div>
                          )}
                        </div>

                        <span className="flex-1 text-sm">
                          {gifter.username}
                        </span>

                        <span className="text-sm text-yellow-400">
                          ${Number(gifter.total_gifted || gifter.total || 0).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Donations */}
              {recentDonations.length > 0 && (
                <div className="rounded-xl bg-gray-900 p-4">
                  <h3 className="mb-3 flex items-center gap-2 font-bold">
                    <span>💎</span>
                    Recent Donations
                  </h3>

                  <div className="space-y-2">
                    {recentDonations.map((donation, index) => (
                      <div
                        key={donation.id || index}
                        className="rounded-lg bg-gray-800 p-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">
                            {donation.username}
                          </span>
                          <span className="text-sm font-bold text-yellow-400">
                            ${Number(donation.amount || 0).toLocaleString()}
                          </span>
                        </div>

                        {donation.message && (
                          <p className="mt-1 text-xs text-gray-400">
                            {donation.message}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  {totalEarnings > 0 && (
                    <div className="mt-3 border-t border-gray-700 pt-3 text-center">
                      <span className="text-sm text-gray-400">
                        Total:{" "}
                      </span>
                      <span className="text-lg font-bold text-green-400">
                        ${totalEarnings.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Chat Mode Controls (Streamer) */}
              <div className="rounded-xl bg-gray-900 p-4">
                <h3 className="mb-3 flex items-center gap-2 font-bold">
                  <span>⚙️</span>
                  Chat Controls
                </h3>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateChatMode("normal")}
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      !chatMode?.mode || chatMode.mode === "normal"
                        ? "bg-blue-600"
                        : "bg-gray-800 hover:bg-gray-700"
                    }`}
                  >
                    Normal
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateChatMode("slow", { interval: 10 })
                    }
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      chatMode?.mode === "slow"
                        ? "bg-blue-600"
                        : "bg-gray-800 hover:bg-gray-700"
                    }`}
                  >
                    ⏱️ Slow
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateChatMode("followers_only", { minDays: 0 })
                    }
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      chatMode?.mode === "followers_only"
                        ? "bg-blue-600"
                        : "bg-gray-800 hover:bg-gray-700"
                    }`}
                  >
                    🔒 Followers
                  </button>

                  <button
                    type="button"
                    onClick={() => updateChatMode("subscribers_only")}
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      chatMode?.mode === "subscribers_only"
                        ? "bg-blue-600"
                        : "bg-gray-800 hover:bg-gray-700"
                    }`}
                  >
                    ⭐ Subs Only
                  </button>

                  <button
                    type="button"
                    onClick={() => updateChatMode("emote_only")}
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      chatMode?.mode === "emote_only"
                        ? "bg-blue-600"
                        : "bg-gray-800 hover:bg-gray-700"
                    }`}
                  >
                    😊 Emote Only
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* ------------------------------------------------------------------ */}
      {/* Settings Modal                                                     */}
      {/* ------------------------------------------------------------------ */}

      {showSettings && stream && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl bg-gray-900 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">Stream Settings</h2>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="rounded-lg bg-gray-800 p-4">
                <h3 className="mb-2 text-sm font-medium text-gray-400">
                  Stream ID
                </h3>
                <p className="font-mono text-sm break-all">
                  {stream.stream_id}
                </p>
              </div>

              <div className="rounded-lg bg-gray-800 p-4">
                <h3 className="mb-2 text-sm font-medium text-gray-400">
                  Stream Key
                </h3>
                <p className="font-mono text-sm break-all">
                  {stream.stream_key || "N/A"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-gray-800 p-4">
                  <h3 className="mb-1 text-sm font-medium text-gray-400">
                    Viewers
                  </h3>
                  <p className="text-2xl font-bold">
                    {viewers.toLocaleString()}
                  </p>
                </div>

                <div className="rounded-lg bg-gray-800 p-4">
                  <h3 className="mb-1 text-sm font-medium text-gray-400">
                    Earnings
                  </h3>
                  <p className="text-2xl font-bold text-green-400">
                    ${totalEarnings.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-gray-800 p-4">
                <h3 className="mb-2 text-sm font-medium text-gray-400">
                  Remote Guests
                </h3>
                <p className="text-sm">
                  {remoteUsers.length} guest
                  {remoteUsers.length === 1 ? "" : "s"} connected
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowSettings(false);
                  endStream();
                }}
                className="w-full rounded-lg bg-red-600 py-3 font-medium transition-colors hover:bg-red-700"
              >
                End Stream
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Float Animation Keyframes (injected once)                          */}
      {/* ------------------------------------------------------------------ */}

      <style>{`
        @keyframes float {
          0% {
            transform: translateY(0) scale(0.5);
            opacity: 1;
          }
          50% {
            transform: translateY(-100px) scale(1.2);
            opacity: 0.8;
          }
          100% {
            transform: translateY(-200px) scale(0.3);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
