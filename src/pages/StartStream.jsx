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

import {
  Mic,
  MicOff,
  Camera,
  CameraOff,
  Monitor,
  MonitorOff,
  Maximize,
  Minimize,
  Settings,
  X,
  Send,
  Gift,
  Users,
  Volume2,
  VolumeX,
  LogOut,
  AlertCircle,
  MessageCircle,
  Gamepad2,
  Music,
  Palette,
  GraduationCap,
  Heart,
  Share2,
  MoreVertical,
  Radio,
  Activity,
  Eye,
  Coins,
  Shield,
  Sparkles,
  Layout,
  Smartphone,
  Video,
  Zap,
  Copy,
  Check,
  ChevronDown,
  Pin,
  Ban,
  UserPlus,
  Smile,
  Crown,
  Star,
} from "lucide-react";

import "./StartStream.css";

const MAX_MESSAGE_LENGTH = 500;
const GIFT_ANIMATION_DURATION = 4000;

/* =========================================================
   STREAM TYPES
========================================================= */

const STREAM_TYPES = [
  {
    id: "camera",
    name: "Camera LIVE",
    icon: Camera,
    description: "TikTok style",
    orientation: "portrait",
  },
  {
    id: "gaming",
    name: "Gaming",
    icon: Gamepad2,
    description: "Twitch style",
    orientation: "landscape",
  },
  {
    id: "screen",
    name: "Screen Share",
    icon: Monitor,
    description: "Presentation",
    orientation: "landscape",
  },
  {
    id: "music",
    name: "Music",
    icon: Music,
    description: "Audio focus",
    orientation: "landscape",
  },
  {
    id: "art",
    name: "Art / Draw",
    icon: Palette,
    description: "Creative",
    orientation: "landscape",
  },
  {
    id: "education",
    name: "Education",
    icon: GraduationCap,
    description: "Teaching",
    orientation: "landscape",
  },
  {
    id: "talk",
    name: "Just Talking",
    icon: MessageCircle,
    description: "Podcast style",
    orientation: "landscape",
  },
];

const LAYOUTS = [
  { id: "fullscreen", name: "Fullscreen" },
  { id: "corner-cam", name: "Corner Cam" },
  { id: "side-cam", name: "Side Cam" },
];

const GIFTS = [
  {
    id: 1,
    name: "Rose",
    price: 10,
    icon: "🌹",
    sound: "/sounds/rose.mp3",
  },
  {
    id: 2,
    name: "Heart",
    price: 25,
    icon: "❤️",
    sound: "/sounds/heart.mp3",
  },
  {
    id: 3,
    name: "Star",
    price: 50,
    icon: "⭐",
    sound: "/sounds/star.mp3",
  },
  {
    id: 4,
    name: "Rocket",
    price: 100,
    icon: "🚀",
    sound: "/sounds/rocket.mp3",
  },
  {
    id: 5,
    name: "Diamond",
    price: 500,
    icon: "💎",
    sound: "/sounds/diamond.mp3",
  },
  {
    id: 6,
    name: "Universe",
    price: 1000,
    icon: "🪐",
    sound: "/sounds/universe.mp3",
  },
];

const CATEGORIES = [
  "gaming",
  "music",
  "art",
  "education",
  "entertainment",
  "sports",
  "tech",
  "general",
  "podcast",
  "irl",
];

const PRIVACY_OPTIONS = ["public", "private", "unlisted"];

const streamFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title must be 100 characters or less"),

  category: z.enum(CATEGORIES),

  tags: z.string().transform((v) =>
    v
      .split(",")
      .map((t) => t.trim())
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

/* =========================================================
   HELPERS
========================================================= */

const getErrorMessage = (error) => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string") return error;
  if (error?.reason) return error.reason;

  if (error?.error) {
    return typeof error.error === "string"
      ? error.error
      : JSON.stringify(error.error);
  }

  if (error?.message) return error.message;

  return "An unexpected error occurred";
};

/* =========================================================
   AGORA STUDIO
========================================================= */

const useAgoraStudio = () => {
  const clientRef = useRef(null);

  const tracksRef = useRef({
    cameraTrack: null,
    microphoneTrack: null,
    screenTrack: null,
    screenAudioTrack: null,
  });

  const [tracks, setTracks] = useState({
    cameraTrack: null,
    microphoneTrack: null,
    screenTrack: null,
    screenAudioTrack: null,
  });

  const [state, setState] = useState({
    joined: false,
    cameraEnabled: false,
    microphoneEnabled: false,
    screenSharing: false,
  });

  const [remoteUsers, setRemoteUsers] = useState([]);

  useEffect(() => {
    const client = AgoraRTC.createClient({
      mode: "rtc",
      codec: "vp8",
    });

    clientRef.current = client;

    const handlePublished = async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);

        setRemoteUsers((prev) => {
          const exists = prev.find((u) => u.uid === user.uid);

          return exists
            ? prev.map((u) => (u.uid === user.uid ? user : u))
            : [...prev, user];
        });
      } catch (err) {
        console.error("Subscribe error:", err);
      }
    };

    const handleUnpublished = (user) => {
      setRemoteUsers((prev) =>
        prev.filter((u) => u.uid !== user.uid)
      );
    };

    const handleLeft = (user) => {
      setRemoteUsers((prev) =>
        prev.filter((u) => u.uid !== user.uid)
      );
    };

    client.on("user-published", handlePublished);
    client.on("user-unpublished", handleUnpublished);
    client.on("user-left", handleLeft);

    return () => {
      client.off("user-published", handlePublished);
      client.off("user-unpublished", handleUnpublished);
      client.off("user-left", handleLeft);

      if (client.connectionState !== "DISCONNECTED") {
        client.leave().catch(() => {});
      }

      clientRef.current = null;
    };
  }, []);

  const joinChannel = useCallback(
    async (channel, token, appId, uid) => {
      const client = clientRef.current;

      if (!client || !channel || !appId) {
        throw new Error(
          "Invalid Agora parameters - check your Agora configuration."
        );
      }

      const safeChannel = String(channel).substring(0, 64);

      const numericUid =
        typeof uid === "number" ? uid : parseInt(uid) || 0;

      if (client.connectionState !== "DISCONNECTED") {
        await client.leave();
      }

      const joinPromise = client.join(
        appId,
        safeChannel,
        token || null,
        numericUid
      );

      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(
          () =>
            reject(
              new Error(
                "Connection timeout. Check your internet connection and Agora credentials."
              )
            ),
          15000
        );
      });

      try {
        await Promise.race([
          joinPromise,
          timeoutPromise,
        ]);

        setState((s) => ({
          ...s,
          joined: true,
        }));
      } catch (err) {
        throw new Error(
          `Agora join failed: ${err.message || "Unknown error"}`
        );
      }
    },
    []
  );

  const leaveChannel = useCallback(async () => {
    const client = clientRef.current;
    const tracks = tracksRef.current;

    try {
      if (tracks.cameraTrack) {
        tracks.cameraTrack.stop();
        tracks.cameraTrack.close();
      }

      if (tracks.microphoneTrack) {
        tracks.microphoneTrack.stop();
        tracks.microphoneTrack.close();
      }

      if (tracks.screenTrack) {
        tracks.screenTrack.stop();
        tracks.screenTrack.close();
      }

      if (tracks.screenAudioTrack) {
        tracks.screenAudioTrack.stop();
        tracks.screenAudioTrack.close();
      }
    } catch (err) {
      console.warn("Track cleanup:", err);
    }

    tracksRef.current = {
      cameraTrack: null,
      microphoneTrack: null,
      screenTrack: null,
      screenAudioTrack: null,
    };

    setTracks({
      cameraTrack: null,
      microphoneTrack: null,
      screenTrack: null,
      screenAudioTrack: null,
    });

    setState({
      joined: false,
      cameraEnabled: false,
      microphoneEnabled: false,
      screenSharing: false,
    });

    if (
      client &&
      client.connectionState !== "DISCONNECTED"
    ) {
      await client.leave();
    }

    setRemoteUsers([]);
  }, []);

  const startCamera = useCallback(async () => {
    const client = clientRef.current;

    if (!client) return;

    try {
      const [
        micTrack,
        camTrack,
      ] = await AgoraRTC.createMicrophoneAndCameraTracks(
        {},
        {
          encoderConfig: "720p_1",
        }
      );

      tracksRef.current = {
        ...tracksRef.current,
        cameraTrack: camTrack,
        microphoneTrack: micTrack,
      };

      setTracks((prev) => ({
        ...prev,
        cameraTrack: camTrack,
        microphoneTrack: micTrack,
      }));

      setState((s) => ({
        ...s,
        cameraEnabled: true,
        microphoneEnabled: true,
      }));

      await client.publish([
        micTrack,
        camTrack,
      ]);
    } catch (err) {
      throw new Error(
        `Camera access failed: ${
          err.message || "Permission denied"
        }`
      );
    }
  }, []);

  const stopCamera = useCallback(async () => {
    const client = clientRef.current;
    const tracks = tracksRef.current;

    try {
      if (tracks.cameraTrack && client) {
        await client.unpublish(
          tracks.cameraTrack
        );
      }

      tracks.cameraTrack?.stop();
      tracks.cameraTrack?.close();
    } catch (err) {
      console.warn("Stop camera:", err);
    }

    tracksRef.current = {
      ...tracksRef.current,
      cameraTrack: null,
    };

    setTracks((t) => ({
      ...t,
      cameraTrack: null,
    }));

    setState((s) => ({
      ...s,
      cameraEnabled: false,
    }));
  }, []);

  const startScreenShare = useCallback(
    async () => {
      const client = clientRef.current;

      if (!client) return;

      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error(
          "Screen sharing is not supported in this browser."
        );
      }

      let screenStream;

      try {
        screenStream =
          await navigator.mediaDevices.getDisplayMedia({
            video: {
              width: 1920,
              height: 1080,
              frameRate: 30,
            },
            audio: true,
          });
      } catch (err) {
        if (err.name === "NotAllowedError") {
          throw new Error(
            "Screen share permission was denied."
          );
        }

        throw new Error(
          `Screen share failed: ${err.message}`
        );
      }

      try {
        const screenTrack =
          AgoraRTC.createCustomVideoTrack({
            mediaStreamTrack:
              screenStream.getVideoTracks()[0],
          });

        let audioTrack = null;

        if (
          screenStream.getAudioTracks().length > 0
        ) {
          audioTrack =
            AgoraRTC.createCustomAudioTrack({
              mediaStreamTrack:
                screenStream.getAudioTracks()[0],
            });
        }

        tracksRef.current = {
          ...tracksRef.current,
          screenTrack,
          screenAudioTrack: audioTrack,
        };

        setTracks((t) => ({
          ...t,
          screenTrack,
          screenAudioTrack: audioTrack,
        }));

        setState((s) => ({
          ...s,
          screenSharing: true,
        }));

        const toPublish = [
          screenTrack,
        ];

        if (audioTrack) {
          toPublish.push(audioTrack);
        }

        await client.publish(toPublish);

        screenStream
          .getVideoTracks()[0]
          .addEventListener(
            "ended",
            () => {
              stopScreenShare();
            }
          );
      } catch (err) {
        screenStream
          .getTracks()
          .forEach((track) =>
            track.stop()
          );

        throw new Error(
          `Failed to publish screen share: ${err.message}`
        );
      }
    },
    []
  );

  const stopScreenShare = useCallback(async () => {
    const client = clientRef.current;
    const tracks = tracksRef.current;

    try {
      if (tracks.screenTrack && client) {
        await client.unpublish(
          tracks.screenTrack
        );
      }

      if (
        tracks.screenAudioTrack &&
        client
      ) {
        await client.unpublish(
          tracks.screenAudioTrack
        );
      }

      tracks.screenTrack?.stop();
      tracks.screenTrack?.close();

      tracks.screenAudioTrack?.stop();
      tracks.screenAudioTrack?.close();
    } catch (err) {
      console.warn("Stop screen:", err);
    }

    tracksRef.current = {
      ...tracksRef.current,
      screenTrack: null,
      screenAudioTrack: null,
    };

    setTracks((t) => ({
      ...t,
      screenTrack: null,
      screenAudioTrack: null,
    }));

    setState((s) => ({
      ...s,
      screenSharing: false,
    }));
  }, []);

  const toggleMicrophone = useCallback(() => {
    const track =
      tracksRef.current.microphoneTrack;

    if (!track) return;

    const enabled = !track.enabled;

    track.setEnabled(enabled);

    setState((s) => ({
      ...s,
      microphoneEnabled: enabled,
    }));

    return enabled;
  }, []);

  const toggleCamera = useCallback(() => {
    const track =
      tracksRef.current.cameraTrack;

    if (!track) return;

    const enabled = !track.enabled;

    track.setEnabled(enabled);

    setState((s) => ({
      ...s,
      cameraEnabled: enabled,
    }));

    return enabled;
  }, []);

  return {
    tracks,
    state,
    remoteUsers,
    joinChannel,
    leaveChannel,
    startCamera,
    stopCamera,
    startScreenShare,
    stopScreenShare,
    toggleMicrophone,
    toggleCamera,
  };
};

/* =========================================================
   STREAM DATA
========================================================= */

const useStreamData = (streamId) => {
  const [data, setData] = useState({
    viewers: 0,
    messages: [],
    topGifters: [],
    recentDonations: [],
    joinRequests: [],
    chatMode: null,
    chatError: null,
    giftsFlying: [],
  });

  const chatErrorTimeoutRef =
    useRef(null);

  const giftTimeoutsRef =
    useRef({});

  useEffect(() => {
    if (!streamId) {
      setData({
        viewers: 0,
        messages: [],
        topGifters: [],
        recentDonations: [],
        joinRequests: [],
        chatMode: null,
        chatError: null,
        giftsFlying: [],
      });

      return undefined;
    }

    const handleViewerCount = (count) => {
      setData((d) => ({
        ...d,
        viewers: Number(count) || 0,
      }));
    };

    const handleChatMessage = (msg) => {
      setData((d) => ({
        ...d,
        messages: [
          ...d.messages.slice(-99),
          msg,
        ],
      }));
    };

    const handleTopGifters = (g) => {
      setData((d) => ({
        ...d,
        topGifters: Array.isArray(g)
          ? g
          : [],
      }));
    };

    const handleRecentDonations = (donations) => {
      setData((d) => ({
        ...d,
        recentDonations:
          Array.isArray(donations)
            ? donations
            : [],
      }));
    };

    const handleJoinRequest = (request) => {
      setData((d) => {
        if (
          request?.userId &&
          d.joinRequests.some(
            (j) =>
              j.userId ===
              request.userId
          )
        ) {
          return d;
        }

        return {
          ...d,
          joinRequests: [
            ...d.joinRequests,
            request,
          ],
        };
      });
    };

    const handleChatModeUpdated = (
      mode
    ) => {
      setData((d) => ({
        ...d,
        chatMode: mode,
      }));
    };

    const handleChatError = (error) => {
      setData((d) => ({
        ...d,
        chatError: error.message,
      }));

      if (
        chatErrorTimeoutRef.current
      ) {
        clearTimeout(
          chatErrorTimeoutRef.current
        );
      }

      chatErrorTimeoutRef.current =
        setTimeout(() => {
          setData((d) => ({
            ...d,
            chatError: null,
          }));
        }, 3000);
    };

    const handleSuperChat = (msg) => {
      setData((d) => ({
        ...d,
        messages: [
          ...d.messages.slice(-99),
          {
            ...msg,
            type: "super_chat",
            text: msg.message,
          },
        ],
      }));
    };

    const handleGiftSent = (msg) => {
      const gift = GIFTS.find(
        (g) =>
          g.id === msg.gift?.id
      );

      if (!gift) return;

      new Audio(gift.sound)
        .play()
        .catch(() => {});

      const id = `${Date.now()}-${Math.random()}`;

      setData((d) => ({
        ...d,

        giftsFlying: [
          ...d.giftsFlying,
          {
            ...gift,
            id,
            left:
              Math.random() * 80 +
              10,
          },
        ],

        messages: [
          ...d.messages.slice(-99),
          {
            id: `gift-${msg.timestamp}`,
            userId: msg.userId,
            username:
              msg.username,
            type: "gift",
            gift: msg.gift,
            amount: msg.amount,
            text: `sent ${
              msg.gift?.icon ||
              "🎁"
            }`,
            timestamp:
              msg.timestamp,
          },
        ],
      }));

      giftTimeoutsRef.current[id] =
        setTimeout(() => {
          setData((d) => ({
            ...d,
            giftsFlying:
              d.giftsFlying.filter(
                (g) =>
                  g.id !== id
              ),
          }));

          delete giftTimeoutsRef.current[
            id
          ];
        }, GIFT_ANIMATION_DURATION);
    };

    const handleRaidReceived = (
      raid
    ) => {
      setData((d) => ({
        ...d,
        messages: [
          ...d.messages.slice(-99),
          {
            id: `raid-${Date.now()}`,
            username:
              raid.raiderUsername,
            type: "raid",
            text: `raided with ${raid.viewerCount} viewers!`,
            timestamp: Date.now(),
          },
        ],
      }));
    };

    socket.on(
      "viewer-count",
      handleViewerCount
    );

    socket.on(
      "chat-message",
      handleChatMessage
    );

    socket.on(
      "top-gifters",
      handleTopGifters
    );

    socket.on(
      "recent-donations",
      handleRecentDonations
    );

    socket.on(
      "join-request",
      handleJoinRequest
    );

    socket.on(
      "chat-mode-updated",
      handleChatModeUpdated
    );

    socket.on(
      "chat-error",
      handleChatError
    );

    socket.on(
      "super-chat",
      handleSuperChat
    );

    socket.on(
      "gift-sent",
      handleGiftSent
    );

    socket.on(
      "raid-received",
      handleRaidReceived
    );

    return () => {
      socket.off(
        "viewer-count",
        handleViewerCount
      );

      socket.off(
        "chat-message",
        handleChatMessage
      );

      socket.off(
        "top-gifters",
        handleTopGifters
      );

      socket.off(
        "recent-donations",
        handleRecentDonations
      );

      socket.off(
        "join-request",
        handleJoinRequest
      );

      socket.off(
        "chat-mode-updated",
        handleChatModeUpdated
      );

      socket.off(
        "chat-error",
        handleChatError
      );

      socket.off(
        "super-chat",
        handleSuperChat
      );

      socket.off(
        "gift-sent",
        handleGiftSent
      );

      socket.off(
        "raid-received",
        handleRaidReceived
      );

      if (
        chatErrorTimeoutRef.current
      ) {
        clearTimeout(
          chatErrorTimeoutRef.current
        );
      }

      Object.values(
        giftTimeoutsRef.current
      ).forEach(clearTimeout);

      giftTimeoutsRef.current = {};
    };
  }, [streamId]);

  const clearJoinRequests =
    useCallback(() => {
      setData((d) => ({
        ...d,
        joinRequests: [],
      }));
    }, []);

  const setJoinRequests =
    useCallback((fn) => {
      setData((d) => ({
        ...d,
        joinRequests:
          fn(d.joinRequests),
      }));
    }, []);

  return {
    ...data,
    clearJoinRequests,
    setJoinRequests,
  };
};

/* =========================================================
   STREAM TYPE SELECTOR
========================================================= */

const StreamTypeSelector = ({
  selectedType,
  onSelect,
}) => {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {STREAM_TYPES.map((type) => {
        const Icon = type.icon;

        const selected =
          selectedType === type.id;

        return (
          <button
            key={type.id}
            type="button"
            onClick={() =>
              onSelect(type.id)
            }
            className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 ${
              selected
                ? "border-violet-500 bg-violet-500/10 shadow-xl shadow-violet-500/10"
                : "border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]"
            }`}
          >
            {selected && (
              <div className="absolute inset-0 bg-gradient-to-br from-violet-500/10 via-transparent to-pink-500/10" />
            )}

            <div className="relative">
              <div
                className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-all ${
                  selected
                    ? "bg-gradient-to-br from-violet-500 to-pink-500 text-white shadow-lg shadow-violet-500/20"
                    : "bg-white/10 text-gray-400 group-hover:bg-white/15 group-hover:text-white"
                }`}
              >
                <Icon className="h-6 w-6" />
              </div>

              <p
                className={`text-sm font-semibold ${
                  selected
                    ? "text-white"
                    : "text-gray-200"
                }`}
              >
                {type.name}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                {type.description}
              </p>

              {selected && (
                <div className="absolute right-0 top-0 flex h-6 w-6 items-center justify-center rounded-full bg-violet-500 text-xs font-bold">
                  ✓
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};

/* =========================================================
   SETUP SCREEN
========================================================= */

const SetupScreen = ({
  formData,
  formErrors,
  streamError,
  streamType,
  setStreamType,
  handleInputChange,
  startStream,
  isSubmitting,
}) => {
  return (
    <div className="min-h-screen bg-[#08080b] text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-[-10%] top-[-10%] h-[500px] w-[500px] rounded-full bg-violet-600/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] h-[500px] w-[500px] rounded-full bg-pink-600/10 blur-[120px]" />
      </div>

      <header className="relative border-b border-white/10 bg-black/30 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 shadow-lg">
                <Radio className="h-5 w-5" />
              </div>

              <h1 className="text-xl font-bold">
                Creator Studio
              </h1>
            </div>

            <p className="mt-1 text-xs text-gray-500">
              Go live. Build your community.
            </p>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-400 sm:flex">
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            Studio Ready
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-5 py-8">
        {streamError && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-200">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

            <div className="flex-1">
              <p className="font-semibold">
                Unable to start stream
              </p>

              <p className="mt-1 text-sm text-red-300/80">
                {streamError}
              </p>
            </div>
          </div>
        )}

        <div className="mb-8">
          <p className="mb-2 text-sm font-medium text-violet-400">
            CREATE YOUR LIVE
          </p>

          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">
            What are you going live with?
          </h2>

          <p className="mt-2 max-w-xl text-gray-500">
            Choose your live format and customize
            your stream before you go on air.
          </p>
        </div>

        <section className="mb-8">
          <StreamTypeSelector
            selectedType={streamType}
            onSelect={setStreamType}
          />
        </section>

        <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] shadow-2xl backdrop-blur-xl">
          <div className="border-b border-white/10 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <Video className="h-5 w-5 text-violet-400" />
              </div>

              <div>
                <h3 className="font-semibold">
                  Stream Details
                </h3>

                <p className="text-xs text-gray-500">
                  Tell viewers what they are about to watch.
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              startStream();
            }}
            className="space-y-6 p-6"
          >
            <div>
              <label
                htmlFor="title"
                className="mb-2 block text-sm font-medium text-gray-300"
              >
                Stream title
              </label>

              <input
                id="title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                maxLength={100}
                placeholder="What are you doing today?"
                className={`w-full rounded-2xl border bg-black/30 px-4 py-3.5 text-white outline-none transition focus:ring-2 focus:ring-violet-500/50 ${
                  formErrors.title
                    ? "border-red-500"
                    : "border-white/10 focus:border-violet-500/50"
                }`}
              />

              <div className="mt-1 flex justify-between">
                {formErrors.title ? (
                  <p className="text-xs text-red-400">
                    {formErrors.title}
                  </p>
                ) : (
                  <span />
                )}

                <span className="text-xs text-gray-600">
                  {formData.title.length}/100
                </span>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Category
                </label>

                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3.5 text-white outline-none focus:border-violet-500/50"
                >
                  {CATEGORIES.map((category) => (
                    <option
                      key={category}
                      value={category}
                      className="bg-gray-900"
                    >
                      {category
                        .charAt(0)
                        .toUpperCase() +
                        category.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Privacy
                </label>

                <select
                  name="privacy"
                  value={formData.privacy}
                  onChange={handleInputChange}
                  className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3.5 text-white outline-none focus:border-violet-500/50"
                >
                  {PRIVACY_OPTIONS.map(
                    (option) => (
                      <option
                        key={option}
                        value={option}
                        className="bg-gray-900"
                      >
                        {option
                          .charAt(0)
                          .toUpperCase() +
                          option.slice(1)}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Tags
              </label>

              <input
                name="tags"
                value={formData.tags}
                onChange={handleInputChange}
                placeholder="gaming, chill, community..."
                className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3.5 text-white outline-none focus:border-violet-500/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Thumbnail
              </label>

              <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-white/10 bg-black/20 p-5 transition hover:border-violet-500/40 hover:bg-white/[0.03]">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
                  <Video className="h-5 w-5 text-gray-400" />
                </div>

                <div>
                  <p className="text-sm font-medium">
                    Upload a thumbnail
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    JPG, PNG or WebP
                  </p>
                </div>

                <input
                  type="file"
                  name="thumbnailFile"
                  onChange={handleInputChange}
                  accept="image/*"
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-300">
                  Stream delay
                </label>

                <div className="relative">
                  <input
                    type="number"
                    name="delay"
                    min="0"
                    max="300"
                    value={formData.delay}
                    onChange={handleInputChange}
                    className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3.5 pr-20 text-white outline-none focus:border-violet-500/50"
                  />

                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                    seconds
                  </span>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-white/10 bg-black/20 p-4">
                <input
                  type="checkbox"
                  name="autoRecord"
                  checked={formData.autoRecord}
                  onChange={handleInputChange}
                  className="h-5 w-5 accent-violet-500"
                />

                <div>
                  <p className="text-sm font-medium">
                    Auto-record stream
                  </p>

                  <p className="text-xs text-gray-500">
                    Save your live automatically.
                  </p>
                </div>
              </label>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <input
                type="checkbox"
                name="agreed"
                checked={formData.agreed}
                onChange={handleInputChange}
                className="mt-0.5 h-4 w-4 accent-violet-500"
              />

              <span className="text-sm text-gray-400">
                I agree to the Terms of Service and
                Community Guidelines.
              </span>
            </label>

            {formErrors.agreed && (
              <p className="-mt-4 text-xs text-red-400">
                {formErrors.agreed}
              </p>
            )}

            <button
              type="submit"
              disabled={
                isSubmitting ||
                !formData.agreed
              }
              className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 py-4 font-bold shadow-xl shadow-violet-600/20 transition hover:scale-[1.01] hover:shadow-violet-600/30 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {isSubmitting ? (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Starting your LIVE...
                  </>
                ) : (
                  <>
                    <Zap className="h-5 w-5" />
                    Go LIVE
                  </>
                )}
              </span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};

/* =========================================================
   MAIN
========================================================= */

export default function StartStream() {
  const token = useMemo(
    () =>
      localStorage.getItem(
        "mintza_token"
      ),
    []
  );

  const [formData, setFormData] =
    useState({
      title: "",
      category: "general",
      tags: "",
      privacy: "public",
      delay: 0,
      autoRecord: true,
      thumbnailFile: null,
      agreed: false,
    });

  const [formErrors, setFormErrors] =
    useState({});

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [stream, setStream] =
    useState(null);

  const [streamError, setStreamError] =
    useState(null);

  const [streamType, setStreamType] =
    useState("camera");

  const [layout, setLayout] =
    useState("fullscreen");

  const [showSettings, setShowSettings] =
    useState(false);

  const [showGiftPanel, setShowGiftPanel] =
    useState(false);

  const [
    showJoinRequests,
    setShowJoinRequests,
  ] = useState(false);

  const [
    showMobileChat,
    setShowMobileChat,
  ] = useState(false);

  const [
    showControls,
    setShowControls,
  ] = useState(true);

  const [
    isFullscreen,
    setIsFullscreen,
  ] = useState(false);

  const [chat, setChat] =
    useState("");

  const [volume, setVolume] =
    useState(100);

  const [isMuted, setIsMuted] =
    useState(false);

  const [balance, setBalance] =
    useState(0);

  const [reaction, setReaction] =
    useState(null);

  const [
    copiedStreamLink,
    setCopiedStreamLink,
  ] = useState(false);

  const videoContainerRef =
    useRef(null);

  const chatContainerRef =
    useRef(null);

  const controlsTimeoutRef =
    useRef(null);

  const studio =
    useAgoraStudio();

  const streamData =
    useStreamData(
      stream?.stream_id || null
    );

  /* =====================================================
     BALANCE
  ===================================================== */

  useEffect(() => {
    if (!token) return;

    const fetchBalance = async () => {
      try {
        const response = await fetch(
          `${BACKEND}/api/wallet/balance`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.ok) {
          const data =
            await response.json();

          setBalance(
            data.balance || 0
          );
        }
      } catch (error) {
        console.error(
          "Balance fetch error:",
          error
        );
      }
    };

    fetchBalance();
  }, [token, stream]);

  /* =====================================================
     CHAT SCROLL
  ===================================================== */

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [streamData.messages]);

  /* =====================================================
     CLEANUP
  ===================================================== */

  useEffect(() => {
    return () => {
      studio
        .leaveChannel()
        .catch(() => {});
    };
  }, []);

  useEffect(() => {
    const handler = () =>
      setIsFullscreen(
        Boolean(
          document.fullscreenElement
        )
      );

    document.addEventListener(
      "fullscreenchange",
      handler
    );

    return () =>
      document.removeEventListener(
        "fullscreenchange",
        handler
      );
  }, []);

  /* =====================================================
     AUTO HIDE CONTROLS
  ===================================================== */

  const revealControls =
    useCallback(() => {
      setShowControls(true);

      if (controlsTimeoutRef.current) {
        clearTimeout(
          controlsTimeoutRef.current
        );
      }

      controlsTimeoutRef.current =
        setTimeout(() => {
          setShowControls(false);
        }, 5000);
    }, []);

  useEffect(() => {
    if (!stream) return;

    revealControls();

    return () => {
      if (
        controlsTimeoutRef.current
      ) {
        clearTimeout(
          controlsTimeoutRef.current
        );
      }
    };
  }, [stream, revealControls]);

  /* =====================================================
     FORM
  ===================================================== */

  const handleInputChange =
    useCallback(
      (e) => {
        const {
          name,
          value,
          type,
        } = e.target;

        const nextValue =
          type === "checkbox"
            ? e.target.checked
            : type === "file"
            ? e.target.files?.[0] ||
              null
            : type === "number"
            ? Number(value)
            : value;

        setFormData((prev) => ({
          ...prev,
          [name]: nextValue,
        }));

        if (formErrors[name]) {
          setFormErrors((prev) => ({
            ...prev,
            [name]: "",
          }));
        }
      },
      [formErrors]
    );

  const validateForm =
    useCallback(() => {
      const result =
        streamFormSchema.safeParse(
          formData
        );

      if (result.success) {
        setFormErrors({});
        return true;
      }

      const errors = {};

      result.error.issues.forEach(
        (issue) => {
          const field =
            issue.path[0];

          if (field) {
            errors[field] =
              issue.message;
          }
        }
      );

      setFormErrors(errors);

      return false;
    }, [formData]);

  /* =====================================================
     CLEANUP STALE STREAMS
  ===================================================== */

  const cleanupStaleStreams =
    useCallback(async () => {
      try {
        const response =
          await fetch(
            `${BACKEND}/api/livestreams/cleanup`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

        if (response.ok) {
          const data =
            await response.json();

          if (data.cleaned) {
            await new Promise(
              (resolve) =>
                setTimeout(
                  resolve,
                  500
                )
            );
          }

          return true;
        }

        return false;
      } catch (error) {
        console.warn(
          "Cleanup failed:",
          error
        );

        return false;
      }
    }, [token]);

  /* =====================================================
     START STREAM
  ===================================================== */

  const startStream =
    useCallback(async () => {
      if (!token) {
        setStreamError(
          "Please sign in to go live."
        );

        return;
      }

      if (!validateForm()) {
        return;
      }

      setIsSubmitting(true);
      setStreamError(null);

      let newStreamData = null;

      try {
        await cleanupStaleStreams();

        let thumbnail = "";

        if (
          formData.thumbnailFile
        ) {
          const uploadForm =
            new FormData();

          uploadForm.append(
            "file",
            formData.thumbnailFile
          );

          const uploadResponse =
            await fetch(
              `${BACKEND}/api/upload/thumbnail`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${token}`,
                },
                body: uploadForm,
              }
            );

          if (!uploadResponse.ok) {
            throw new Error(
              "Failed to upload thumbnail."
            );
          }

          const uploadData =
            await uploadResponse.json();

          thumbnail =
            uploadData.url || "";
        }

        const streamResponse =
          await fetch(
            `${BACKEND}/api/livestreams/create`,
            {
              method: "POST",
              headers: {
                "Content-Type":
                  "application/json",
                Authorization: `Bearer ${token}`,
              },

              body: JSON.stringify({
                title:
                  formData.title.trim(),

                category:
                  formData.category,

                tags: formData.tags
                  .split(",")
                  .map((t) =>
                    t.trim()
                  )
                  .filter(Boolean),

                privacy:
                  formData.privacy,

                delay: Number(
                  formData.delay
                ),

                autoRecord:
                  formData.autoRecord,

                thumbnail,

                streamType,

                sources: {
                  camera: [
                    "camera",
                    "talk",
                    "art",
                  ].includes(
                    streamType
                  ),

                  microphone: true,

                  screen: [
                    "gaming",
                    "screen",
                    "education",
                  ].includes(
                    streamType
                  ),
                },

                layout,
              }),
            }
          );

        if (!streamResponse.ok) {
          let message =
            "Failed to create stream.";

          try {
            const errorData =
              await streamResponse.json();

            message =
              errorData.message ||
              errorData.error ||
              message;
          } catch {}

          throw new Error(message);
        }

        newStreamData =
          await streamResponse.json();

        if (
          !newStreamData?.stream_id
        ) {
          throw new Error(
            "The server did not return a stream ID."
          );
        }

        setStream(
          newStreamData
        );

        const tokenResponse =
          await fetch(
            `${BACKEND}/api/agora/token`,
            {
              method: "POST",
              headers: {
                "Content-Type":
                  "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                channelName:
                  String(
                    newStreamData.stream_id
                  ),
              }),
            }
          );

        if (!tokenResponse.ok) {
          throw new Error(
            "Failed to get Agora token."
          );
        }

        const agoraData =
          await tokenResponse.json();

        const {
          appId,
          token: agoraToken,
          uid,
        } = agoraData;

        if (!appId) {
          throw new Error(
            "Agora App ID was not returned by the server."
          );
        }

        await studio.joinChannel(
          String(
            newStreamData.stream_id
          ).substring(0, 64),
          agoraToken,
          appId,
          uid
        );

        if (
          [
            "camera",
            "talk",
            "art",
            "music",
          ].includes(streamType)
        ) {
          await studio.startCamera();
        } else if (
          [
            "gaming",
            "screen",
            "education",
          ].includes(streamType)
        ) {
          await studio.startScreenShare();
        }

        socket.emit(
          "join-stream",
          newStreamData.stream_id
        );

        socket.emit(
          "get-top-gifters",
          {
            streamId:
              newStreamData.stream_id,
          }
        );

        socket.emit(
          "get-recent-donations",
          {
            streamId:
              newStreamData.stream_id,
          }
        );

        socket.emit(
          "stream-started",
          newStreamData
        );
      } catch (error) {
        console.error(
          "Failed to start stream:",
          error
        );

        await studio
          .leaveChannel()
          .catch(() => {});

        if (
          newStreamData?.stream_id
        ) {
          try {
            await fetch(
              `${BACKEND}/api/livestreams/end/${newStreamData.stream_id}`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            );
          } catch {}
        }

        setStream(null);

        setStreamError(
          getErrorMessage(error)
        );
      } finally {
        setIsSubmitting(false);
      }
    }, [
      token,
      formData,
      validateForm,
      cleanupStaleStreams,
      streamType,
      layout,
      studio,
    ]);

  /* =====================================================
     END STREAM
  ===================================================== */

  const endStream =
    useCallback(async () => {
      const streamId =
        stream?.stream_id;

      try {
        if (
          streamId &&
          token
        ) {
          await fetch(
            `${BACKEND}/api/livestreams/end/${streamId}`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
        }
      } catch (error) {
        console.error(
          "Failed to end stream:",
          error
        );
      } finally {
        await studio.leaveChannel();

        if (streamId) {
          socket.emit(
            "leave-stream",
            streamId
          );

          socket.emit(
            "stream-ended",
            {
              streamId,
            }
          );
        }

        setStream(null);
        streamData.clearJoinRequests();
        setStreamError(null);
        setShowGiftPanel(false);
        setShowJoinRequests(false);
      }
    }, [
      stream,
      token,
      studio,
      streamData,
    ]);

  /* =====================================================
     CHAT
  ===================================================== */

  const sendMessage =
    useCallback(() => {
      const message =
        chat.trim();

      if (!message || !stream) {
        return;
      }

      if (
        message.length >
        MAX_MESSAGE_LENGTH
      ) {
        setFormErrors((prev) => ({
          ...prev,
          chat: `Message must be less than ${MAX_MESSAGE_LENGTH} characters`,
        }));

        return;
      }

      socket.emit(
        "stream-chat-message",
        {
          streamId:
            stream.stream_id,
          text: message,
        }
      );

      setChat("");

      setFormErrors((prev) => ({
        ...prev,
        chat: "",
      }));
    }, [chat, stream]);

  /* =====================================================
     GIFTS
  ===================================================== */

  const sendGift =
    useCallback(
      (gift) => {
        if (!stream) return;

        socket.emit(
          "send-gift",
          {
            streamId:
              stream.stream_id,
            giftId: gift.id,
            amount: gift.price,
          }
        );

        setShowGiftPanel(false);
      },
      [stream]
    );

  /* =====================================================
     REACTIONS
  ===================================================== */

  const sendReaction =
    useCallback((emoji) => {
      setReaction(emoji);

      setTimeout(() => {
        setReaction(null);
      }, 1200);
    }, []);

  /* =====================================================
     FULLSCREEN
  ===================================================== */

  const toggleFullscreen =
    useCallback(async () => {
      const element =
        videoContainerRef.current;

      if (!element) return;

      try {
        if (
          !document.fullscreenElement
        ) {
          await element.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch (error) {
        console.error(
          "Fullscreen error:",
          error
        );
      }
    }, []);

  /* =====================================================
     SHARE
  ===================================================== */

  const shareStream =
    useCallback(async () => {
      const url =
        window.location.href;

      try {
        if (
          navigator.share
        ) {
          await navigator.share({
            title:
              stream?.title ||
              "Live stream",
            url,
          });

          return;
        }

        await navigator.clipboard.writeText(
          url
        );

        setCopiedStreamLink(true);

        setTimeout(() => {
          setCopiedStreamLink(false);
        }, 2000);
      } catch {}
    }, [stream]);

  /* =====================================================
     JOIN REQUESTS
  ===================================================== */

  const acceptJoin =
    useCallback(
      (request) => {
        if (
          !stream ||
          !request?.userId
        ) {
          return;
        }

        socket.emit(
          "accept-join",
          {
            streamId:
              stream.stream_id,
            userId:
              request.userId,
          }
        );

        streamData.setJoinRequests(
          (prev) =>
            prev.filter(
              (item) =>
                item.userId !==
                request.userId
            )
        );
      },
      [stream, streamData]
    );

  const rejectJoin =
    useCallback(
      (request) => {
        if (
          !stream ||
          !request?.userId
        ) {
          return;
        }

        socket.emit(
          "reject-join",
          {
            streamId:
              stream.stream_id,
            userId:
              request.userId,
          }
        );

        streamData.setJoinRequests(
          (prev) =>
            prev.filter(
              (item) =>
                item.userId !==
                request.userId
            )
        );
      },
      [stream, streamData]
    );

  /* =====================================================
     CHAT MODE
  ===================================================== */

  const updateChatMode =
    useCallback(
      (mode) => {
        if (!stream) return;

        socket.emit(
          "update-chat-mode",
          {
            streamId:
              stream.stream_id,
            mode,
          }
        );
      },
      [stream]
    );

  /* =====================================================
     DERIVED DATA
  ===================================================== */

  const sortedMessages =
    useMemo(
      () =>
        [
          ...streamData.messages,
        ].sort(
          (a, b) =>
            Number(
              a.timestamp || 0
            ) -
            Number(
              b.timestamp || 0
            )
        ),
      [streamData.messages]
    );

  const totalEarnings =
    useMemo(
      () =>
        streamData.recentDonations.reduce(
          (sum, donation) =>
            sum +
            Number(
              donation.amount || 0
            ),
          0
        ),
      [streamData.recentDonations]
    );

  const isPortrait =
    STREAM_TYPES.find(
      (type) =>
        type.id === streamType
    )?.orientation ===
    "portrait";

  /* =====================================================
     NOT LOGGED IN
  ===================================================== */

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08080b] px-4 text-white">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center backdrop-blur-xl">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10">
            <Camera className="h-8 w-8 text-violet-400" />
          </div>

          <h1 className="text-2xl font-bold">
            Sign in to go live
          </h1>

          <p className="mt-3 text-sm text-gray-500">
            You need to be authenticated before
            starting a livestream.
          </p>
        </div>
      </div>
    );
  }

  /* =====================================================
     SETUP
  ===================================================== */

  if (!stream) {
    return (
      <SetupScreen
        formData={formData}
        formErrors={formErrors}
        streamError={streamError}
        streamType={streamType}
        setStreamType={setStreamType}
        handleInputChange={
          handleInputChange
        }
        startStream={startStream}
        isSubmitting={isSubmitting}
      />
    );
  }

  /* =====================================================
     LIVE STUDIO
  ===================================================== */

  const isScreenPrimary =
    studio.state.screenSharing;

  return (
    <div
      className={`live-studio-shell ${
        isPortrait
          ? "live-studio-portrait"
          : ""
      }`}
      onMouseMove={revealControls}
      onTouchStart={revealControls}
    >
      {/* =================================================
          TOP BAR
      ================================================= */}

      <header
        className={`live-topbar ${
          showControls
            ? "live-topbar-visible"
            : "live-topbar-hidden"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="live-brand">
            <Radio className="h-4 w-4" />
          </div>

          <div className="min-w-0">
            <h1 className="max-w-[260px] truncate text-sm font-bold text-white">
              {stream.title}
            </h1>

            <div className="mt-1 flex items-center gap-2 text-[11px] text-gray-500">
              <span>
                {stream.category}
              </span>

              <span>•</span>

              <span className="flex items-center gap-1">
                <Activity className="h-3 w-3 text-emerald-400" />
                Excellent connection
              </span>
            </div>
          </div>

          <div className="live-pill">
            <span className="live-dot" />
            LIVE
          </div>

          <div className="viewer-pill">
            <Eye className="h-3.5 w-3.5" />

            {streamData.viewers.toLocaleString()}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {streamData.joinRequests.length >
            0 && (
            <button
              type="button"
              onClick={() =>
                setShowJoinRequests(
                  true
                )
              }
              className="relative rounded-xl bg-yellow-500/10 px-3 py-2 text-xs font-semibold text-yellow-300 transition hover:bg-yellow-500/20"
            >
              <Users className="mr-1 inline h-4 w-4" />

              {streamData.joinRequests.length}
            </button>
          )}

          <button
            type="button"
            onClick={shareStream}
            className="hidden rounded-xl border border-white/10 bg-white/5 p-2.5 text-gray-300 transition hover:bg-white/10 hover:text-white sm:block"
            title="Share"
          >
            {copiedStreamLink ? (
              <Check className="h-4 w-4 text-emerald-400" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            {isFullscreen ? (
              <Minimize className="h-4 w-4" />
            ) : (
              <Maximize className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setShowSettings(true)
            }
            className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={endStream}
            className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-500"
          >
            End LIVE
          </button>
        </div>
      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="live-main">
        {/* =================================================
            VIDEO
        ================================================= */}

        <section
          className={`live-video-column ${
            isPortrait
              ? "live-video-column-portrait"
              : ""
          }`}
        >
          <div
            ref={videoContainerRef}
            className={`live-video-stage ${
              isPortrait
                ? "live-video-stage-portrait"
                : ""
            }`}
            onClick={revealControls}
          >
            {/* VIDEO */}

            {isScreenPrimary ? (
              studio.tracks.screenTrack ? (
                <AgoraVideoPlayer
                  videoTrack={
                    studio.tracks.screenTrack
                  }
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="live-empty-video">
                  <Monitor className="mb-3 h-12 w-12 text-violet-400" />

                  <p>
                    Starting screen share...
                  </p>
                </div>
              )
            ) : studio.tracks
                .cameraTrack ? (
              <AgoraVideoPlayer
                videoTrack={
                  studio.tracks.cameraTrack
                }
                className={`h-full w-full ${
                  isPortrait
                    ? "object-cover"
                    : "object-cover"
                }`}
              />
            ) : (
              <div className="live-empty-video">
                <div className="mb-4 h-12 w-12 animate-spin rounded-full border-2 border-white/10 border-t-violet-500" />

                <p>
                  Connecting camera...
                </p>
              </div>
            )}

            {/* GRADIENT */}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/70" />

            {/* TOP LIVE INFO */}

            <div className="absolute left-4 top-4 flex items-center gap-2">
              <div className="live-pill live-pill-large">
                <span className="live-dot" />
                LIVE
              </div>

              <div className="viewer-pill viewer-pill-large">
                <Eye className="h-3.5 w-3.5" />

                {streamData.viewers.toLocaleString()}
              </div>
            </div>

            {/* STREAM HEALTH */}

            <div className="absolute right-4 top-4 hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-black/40 px-3 py-1.5 text-[11px] text-emerald-300 backdrop-blur-xl sm:flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />

              Excellent
            </div>

            {/* CHAT MODE */}

            {streamData.chatMode?.mode &&
              streamData.chatMode.mode !==
                "normal" && (
                <div className="absolute left-4 top-16 rounded-full border border-yellow-400/20 bg-black/50 px-3 py-1.5 text-xs text-yellow-300 backdrop-blur-xl">
                  {streamData.chatMode.mode ===
                    "slow" &&
                    `⏱ Slow Mode ${
                      streamData.chatMode
                        .interval || ""
                    }s`}

                  {streamData.chatMode.mode ===
                    "followers_only" &&
                    "🔒 Followers Only"}

                  {streamData.chatMode.mode ===
                    "subscribers_only" &&
                    "⭐ Subscribers Only"}

                  {streamData.chatMode.mode ===
                    "emote_only" &&
                    "😊 Emote Only"}
                </div>
              )}

            {/* CAMERA PIP */}

            {isScreenPrimary &&
              studio.tracks
                .cameraTrack && (
                <div
                  className={`live-camera-pip ${
                    layout ===
                    "side-cam"
                      ? "live-camera-pip-side"
                      : ""
                  }`}
                >
                  <AgoraVideoPlayer
                    videoTrack={
                      studio.tracks
                        .cameraTrack
                    }
                    className="h-full w-full object-cover"
                  />

                  <div className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2 py-1 text-[9px] font-semibold">
                    YOU
                  </div>
                </div>
              )}

            {/* REMOTE USERS */}

            {studio.remoteUsers
              .length > 0 && (
              <div className="absolute right-4 top-16 flex flex-col gap-2">
                {studio.remoteUsers.map(
                  (user) => (
                    <div
                      key={user.uid}
                      className="relative h-20 w-28 overflow-hidden rounded-xl border border-violet-400/40 bg-black shadow-xl"
                    >
                      {user.videoTrack ? (
                        <AgoraVideoPlayer
                          videoTrack={
                            user.videoTrack
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-gray-500">
                          Guest
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            )}

            {/* FLOATING GIFTS */}

            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {streamData.giftsFlying.map(
                (gift) => (
                  <div
                    key={gift.id}
                    className="live-gift-flying"
                    style={{
                      left: `${gift.left}%`,
                    }}
                  >
                    <div className="text-5xl drop-shadow-2xl">
                      {gift.icon}
                    </div>

                    <div className="mt-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold backdrop-blur">
                      {gift.name}
                    </div>
                  </div>
                )
              )}
            </div>

            {/* REACTION */}

            {reaction && (
              <div className="pointer-events-none absolute bottom-32 right-8 text-6xl animate-[reactionPop_1.2s_ease-out_forwards]">
                {reaction}
              </div>
            )}

            {/* BOTTOM OVERLAY */}

            <div
              className={`live-video-controls ${
                showControls
                  ? "live-video-controls-visible"
                  : "live-video-controls-hidden"
              }`}
            >
              {/* HOST */}

              <div className="mb-4 flex items-end justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 text-sm font-black">
                    YOU
                  </div>

                  <div>
                    <p className="text-sm font-bold text-white">
                      Live now
                    </p>

                    <p className="text-xs text-gray-300">
                      {stream.title}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={shareStream}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white backdrop-blur-xl transition hover:bg-white/10"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              </div>

              {/* CONTROLS */}

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/50 p-2 backdrop-blur-2xl">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={
                      studio.toggleMicrophone
                    }
                    className={`live-control-button ${
                      studio.state
                        .microphoneEnabled
                        ? "live-control-green"
                        : "live-control-red"
                    }`}
                    title="Microphone"
                  >
                    {studio.state
                      .microphoneEnabled ? (
                      <Mic className="h-4 w-4" />
                    ) : (
                      <MicOff className="h-4 w-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (
                        studio.state
                          .cameraEnabled
                      ) {
                        studio.stopCamera();
                      } else {
                        studio
                          .startCamera()
                          .catch(
                            (err) =>
                              setStreamError(
                                err.message
                              )
                          );
                      }
                    }}
                    className={`live-control-button ${
                      studio.state
                        .cameraEnabled
                        ? "live-control-green"
                        : "live-control-dark"
                    }`}
                    title="Camera"
                  >
                    {studio.state
                      .cameraEnabled ? (
                      <Camera className="h-4 w-4" />
                    ) : (
                      <CameraOff className="h-4 w-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (
                        studio.state
                          .screenSharing
                      ) {
                        studio.stopScreenShare();
                      } else {
                        studio
                          .startScreenShare()
                          .catch(
                            (err) =>
                              setStreamError(
                                err.message
                              )
                          );
                      }
                    }}
                    className={`live-control-button ${
                      studio.state
                        .screenSharing
                        ? "live-control-green"
                        : "live-control-dark"
                    }`}
                    title="Screen share"
                  >
                    {studio.state
                      .screenSharing ? (
                      <MonitorOff className="h-4 w-4" />
                    ) : (
                      <Monitor className="h-4 w-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setIsMuted(
                        (prev) =>
                          !prev
                      )
                    }
                    className="live-control-button live-control-dark"
                  >
                    {isMuted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {isScreenPrimary && (
                  <div className="hidden items-center gap-1 rounded-xl bg-white/5 p-1 md:flex">
                    {LAYOUTS.map(
                      (item) => (
                        <button
                          key={
                            item.id
                          }
                          type="button"
                          onClick={() =>
                            setLayout(
                              item.id
                            )
                          }
                          className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold transition ${
                            layout ===
                            item.id
                              ? "bg-violet-500 text-white"
                              : "text-gray-400 hover:text-white"
                          }`}
                        >
                          {item.name}
                        </button>
                      )
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setShowMobileChat(
                      true
                    )
                  }
                  className="flex h-10 items-center gap-2 rounded-xl bg-violet-600 px-3 text-xs font-bold transition hover:bg-violet-500 lg:hidden"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat
                </button>
              </div>
            </div>
          </div>

          {/* DESKTOP CREATOR STATS */}

          <div className="hidden grid-cols-4 gap-2 border-t border-white/5 bg-[#0d0d11] p-3 lg:grid">
            <div className="creator-stat">
              <Eye className="h-4 w-4 text-violet-400" />

              <div>
                <span className="creator-stat-label">
                  Viewers
                </span>

                <strong>
                  {streamData.viewers.toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="creator-stat">
              <Coins className="h-4 w-4 text-yellow-400" />

              <div>
                <span className="creator-stat-label">
                  Earnings
                </span>

                <strong>
                  {totalEarnings}
                </strong>
              </div>
            </div>

            <div className="creator-stat">
              <Heart className="h-4 w-4 text-pink-400" />

              <div>
                <span className="creator-stat-label">
                  Engagement
                </span>

                <strong>
                  {streamData.messages.length}
                </strong>
              </div>
            </div>

            <div className="creator-stat">
              <Activity className="h-4 w-4 text-emerald-400" />

              <div>
                <span className="creator-stat-label">
                  Health
                </span>

                <strong className="text-emerald-400">
                  Excellent
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================
            CHAT
        ================================================= */}

        <aside
          className={`live-chat-panel ${
            showMobileChat
              ? "live-chat-mobile-open"
              : ""
          }`}
        >
          <div className="live-chat-header">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10">
                <MessageCircle className="h-4 w-4 text-violet-400" />
              </div>

              <div>
                <p className="text-sm font-bold">
                  Live Chat
                </p>

                <p className="text-[10px] text-gray-500">
                  {streamData.messages.length} messages
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <select
                value={
                  streamData
                    .chatMode
                    ?.mode ||
                  "normal"
                }
                onChange={(e) =>
                  updateChatMode(
                    e.target.value
                  )
                }
                className="max-w-[110px] rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[10px] text-gray-300 outline-none"
              >
                <option
                  value="normal"
                  className="bg-gray-900"
                >
                  Normal
                </option>

                <option
                  value="slow"
                  className="bg-gray-900"
                >
                  Slow Mode
                </option>

                <option
                  value="followers_only"
                  className="bg-gray-900"
                >
                  Followers
                </option>

                <option
                  value="subscribers_only"
                  className="bg-gray-900"
                >
                  Subscribers
                </option>

                <option
                  value="emote_only"
                  className="bg-gray-900"
                >
                  Emotes
                </option>
              </select>

              <button
                type="button"
                onClick={() =>
                  setShowMobileChat(
                    false
                  )
                }
                className="rounded-lg p-2 text-gray-500 hover:text-white lg:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {streamData.chatError && (
            <div className="border-b border-red-500/10 bg-red-500/10 px-4 py-2 text-xs text-red-300">
              {streamData.chatError}
            </div>
          )}

          <div
            ref={chatContainerRef}
            className="live-chat-messages"
          >
            {sortedMessages.length ===
              0 && (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/5">
                  <MessageCircle className="h-5 w-5 text-gray-600" />
                </div>

                <p className="text-sm text-gray-500">
                  Your chat is ready.
                </p>

                <p className="mt-1 text-xs text-gray-700">
                  Messages from viewers will
                  appear here.
                </p>
              </div>
            )}

            {sortedMessages.map(
              (message, index) => (
                <div
                  key={
                    message.id ||
                    `${message.timestamp}-${index}`
                  }
                  className={`group chat-message ${
                    message.type ===
                    "super_chat"
                      ? "chat-message-super"
                      : ""
                  } ${
                    message.type ===
                    "gift"
                      ? "chat-message-gift"
                      : ""
                  } ${
                    message.type ===
                    "raid"
                      ? "chat-message-raid"
                      : ""
                  }`}
                >
                  {message.type ===
                    "gift" && (
                    <div className="mb-1 flex items-center gap-2 text-xs">
                      <span className="text-2xl">
                        {
                          message.gift
                            ?.icon
                        }
                      </span>

                      <span className="font-bold text-purple-300">
                        {message.username ||
                          "Viewer"}{" "}
                        sent a gift
                      </span>
                    </div>
                  )}

                  {message.type ===
                    "raid" && (
                    <div className="mb-1 flex items-center justify-center gap-2 text-xs font-bold text-red-300">
                      <Crown className="h-4 w-4" />

                      {message.username}{" "}
                      {message.text}
                    </div>
                  )}

                  <div>
                    <span className="mr-1.5 text-xs font-bold text-violet-400">
                      {message.username ||
                        "Anonymous"}
                    </span>

                    {message.type ===
                      "super_chat" && (
                      <span className="mr-1.5 rounded-full bg-yellow-500/10 px-2 py-0.5 text-[10px] font-bold text-yellow-300">
                        $
                        {message.amount ||
                          0}
                      </span>
                    )}

                    <span className="text-xs leading-relaxed text-gray-300">
                      {message.text}
                    </span>
                  </div>
                </div>
              )
            )}
          </div>

          {/* CHAT INPUT */}

          <div className="border-t border-white/10 bg-[#0c0c10] p-3">
            {formErrors.chat && (
              <p className="mb-2 text-[10px] text-red-400">
                {formErrors.chat}
              </p>
            )}

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-1">
              <div className="flex items-center">
                <button
                  type="button"
                  className="rounded-xl p-2 text-gray-500 hover:text-white"
                  onClick={() =>
                    sendReaction("❤️")
                  }
                >
                  <Smile className="h-4 w-4" />
                </button>

                <input
                  type="text"
                  value={chat}
                  onChange={(e) =>
                    setChat(
                      e.target.value
                    )
                  }
                  onKeyDown={(e) => {
                    if (
                      e.key ===
                      "Enter"
                    ) {
                      sendMessage();
                    }
                  }}
                  maxLength={
                    MAX_MESSAGE_LENGTH
                  }
                  placeholder="Send a message..."
                  className="min-w-0 flex-1 bg-transparent px-2 py-2 text-xs text-white outline-none placeholder:text-gray-600"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowGiftPanel(
                      (prev) => !prev
                    )
                  }
                  className="rounded-xl p-2 text-purple-400 transition hover:bg-purple-500/10 hover:text-purple-300"
                >
                  <Gift className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={sendMessage}
                  className="rounded-xl bg-violet-600 p-2 text-white transition hover:bg-violet-500"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* REACTIONS */}

            <div className="mt-2 flex items-center gap-1">
              {[
                "❤️",
                "🔥",
                "😂",
                "👏",
                "😍",
                "🚀",
              ].map(
                (emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() =>
                      sendReaction(
                        emoji
                      )
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-white/5 text-sm transition hover:-translate-y-0.5 hover:bg-white/10"
                  >
                    {emoji}
                  </button>
                )
              )}
            </div>
          </div>

          {/* GIFT PANEL */}

          {showGiftPanel && (
            <div className="border-t border-white/10 bg-[#0d0d11] p-3">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold">
                    Send a Gift
                  </p>

                  <p className="text-[10px] text-gray-500">
                    Balance:{" "}
                    {balance} coins
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setShowGiftPanel(
                      false
                    )
                  }
                  className="rounded-lg p-1.5 text-gray-500 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {GIFTS.map(
                  (gift) => {
                    const disabled =
                      balance <
                      gift.price;

                    return (
                      <button
                        key={
                          gift.id
                        }
                        type="button"
                        disabled={
                          disabled
                        }
                        onClick={() =>
                          sendGift(
                            gift
                          )
                        }
                        className="group rounded-xl border border-white/10 bg-white/[0.02] p-2 transition hover:-translate-y-1 hover:border-purple-500/30 hover:bg-purple-500/5 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <div className="text-2xl transition-transform group-hover:scale-125">
                          {
                            gift.icon
                          }
                        </div>

                        <p className="mt-1 text-[9px] text-gray-400">
                          {
                            gift.name
                          }
                        </p>

                        <p className="text-[10px] font-bold text-yellow-400">
                          {
                            gift.price
                          }
                        </p>
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* =================================================
          JOIN REQUESTS
      ================================================= */}

      {showJoinRequests &&
        streamData.joinRequests
          .length > 0 && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
            <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#101014] shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 p-5">
                <div>
                  <h3 className="font-bold">
                    Guest Requests
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    Invite viewers onto your live.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setShowJoinRequests(
                      false
                    )
                  }
                  className="rounded-xl p-2 text-gray-500 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-2 p-4">
                {streamData.joinRequests.map(
                  (request) => (
                    <div
                      key={
                        request.userId
                      }
                      className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/[0.03] p-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            request.avatar ||
                            `https://api.dicebear.com/7.x/avataaars/svg?seed=${request.username}`
                          }
                          alt=""
                          className="h-10 w-10 rounded-full bg-white/5"
                        />

                        <div>
                          <p className="text-sm font-semibold">
                            {
                              request.username
                            }
                          </p>

                          <p className="text-[10px] text-gray-500">
                            Wants to join
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            acceptJoin(
                              request
                            )
                          }
                          className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold hover:bg-emerald-500"
                        >
                          Accept
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            rejectJoin(
                              request
                            )
                          }
                          className="rounded-xl bg-white/5 px-3 py-2 text-xs font-bold text-gray-400 hover:bg-red-500/10 hover:text-red-400"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        )}

      {/* =================================================
          SETTINGS
      ================================================= */}

      {showSettings && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-[#101014] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <div>
                <h3 className="font-bold">
                  Creator Dashboard
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  Monitor your live performance.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setShowSettings(
                    false
                  )
                }
                className="rounded-xl p-2 text-gray-500 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <Eye className="mb-2 h-4 w-4 text-violet-400" />

                <p className="text-[10px] text-gray-500">
                  Viewers
                </p>

                <p className="mt-1 text-lg font-bold">
                  {streamData.viewers}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <Coins className="mb-2 h-4 w-4 text-yellow-400" />

                <p className="text-[10px] text-gray-500">
                  Earnings
                </p>

                <p className="mt-1 text-lg font-bold">
                  {totalEarnings}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <MessageCircle className="mb-2 h-4 w-4 text-blue-400" />

                <p className="text-[10px] text-gray-500">
                  Messages
                </p>

                <p className="mt-1 text-lg font-bold">
                  {streamData.messages.length}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <Activity className="mb-2 h-4 w-4 text-emerald-400" />

                <p className="text-[10px] text-gray-500">
                  Health
                </p>

                <p className="mt-1 text-lg font-bold text-emerald-400">
                  Good
                </p>
              </div>
            </div>

            <div className="border-t border-white/10 p-5">
              <div className="mb-3 flex items-center gap-2">
                <Crown className="h-4 w-4 text-yellow-400" />

                <h4 className="text-sm font-bold">
                  Top Gifters
                </h4>
              </div>

              {streamData.topGifters
                .length === 0 ? (
                <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-5 text-center text-xs text-gray-600">
                  No gifts yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {streamData.topGifters
                    .slice(0, 5)
                    .map(
                      (
                        gifter,
                        index
                      ) => (
                        <div
                          key={
                            gifter.userId ||
                            index
                          }
                          className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2"
                        >
                          <span className="text-xs text-gray-300">
                            <span className="mr-2 text-gray-600">
                              #
                              {index +
                                1}
                            </span>

                            {
                              gifter.username
                            }
                          </span>

                          <span className="text-xs font-bold text-yellow-400">
                            {gifter.total ||
                              0}{" "}
                            coins
                          </span>
                        </div>
                      )
                    )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
