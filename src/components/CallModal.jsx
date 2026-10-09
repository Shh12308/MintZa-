import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";

import AgoraRTC from "agora-rtc-sdk-ng";
import { getAgoraToken, BACKEND } from "../utils/api";

import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  MonitorUp,
  MessageCircle,
  Heart,
  Users,
  X,
  MoreHorizontal,
  UserPlus,
  Maximize,
  Minimize,
  Send,
  Smile,
  SwitchCamera,
} from "lucide-react";

/* =========================================================
   HELPERS
========================================================= */

const formatTime = (sec) => {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
};

const getInitials = (value) => {
  if (!value) return "?";

  return String(value)
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const getErrorMessage = (err) =>
  String(err?.message || err || "Something went wrong");

const isPermissionError = (err) =>
  /permission|notallowed|denied/i.test(getErrorMessage(err));

/* =========================================================
   AVATAR
========================================================= */

const Avatar = ({
  name,
  avatar,
  size = "md",
  speaking = false,
}) => {
  const sizes = {
    sm: "h-9 w-9 text-xs",
    md: "h-12 w-12 text-sm",
    lg: "h-20 w-20 text-2xl",
    xl: "h-28 w-28 text-4xl",
  };

  return (
    <div
      className={`
        ${sizes[size] || sizes.md}
        flex shrink-0 items-center justify-center
        overflow-hidden rounded-full
        border-2 font-bold text-white
        bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500
        ${
          speaking
            ? "border-green-400 shadow-lg shadow-green-400/30"
            : "border-white/15"
        }
      `}
    >
      {avatar ? (
        <img
          src={avatar}
          alt={name || "User"}
          className="h-full w-full object-cover"
        />
      ) : (
        getInitials(name)
      )}
    </div>
  );
};

/* =========================================================
   REMOTE VIDEO
========================================================= */

const RemoteVideo = ({
  user,
  active = false,
  name,
}) => {
  const videoRef = useRef(null);

  useEffect(() => {
    const track = user?.videoTrack;
    const element = videoRef.current;

    if (!track || !element || user?.hasVideoOff) {
      return;
    }

    try {
      track.play(element);
    } catch (err) {
      console.warn("Remote video playback failed:", err);
    }

    return () => {
      try {
        track.stop();
      } catch {}

      if (element) {
        element.innerHTML = "";
      }
    };
  }, [user?.videoTrack, user?.hasVideoOff]);

  const displayName = name || `User ${user?.uid ?? ""}`;

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#101016]">
      {user?.videoTrack && !user?.hasVideoOff ? (
        <div
          ref={videoRef}
          className="absolute inset-0 h-full w-full [&_video]:h-full [&_video]:w-full [&_video]:object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-gradient-to-br from-[#211b32] via-[#111119] to-black">
          <div className={active ? "mintza-speaking rounded-full" : ""}>
            <Avatar name={displayName} size="xl" speaking={active} />
          </div>

          <div className="text-center">
            <p className="text-lg font-semibold text-white">
              {displayName}
            </p>
            <p className="mt-1 text-sm text-white/45">
              {user ? "Camera is off" : "Waiting for someone to join"}
            </p>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/75 to-transparent" />

      <div className="absolute bottom-6 left-5 flex items-center gap-2">
        <span className="max-w-48 truncate rounded-full border border-white/10 bg-black/40 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-xl">
          {displayName}
        </span>

        {active && (
          <span className="h-2.5 w-2.5 rounded-full bg-green-400 shadow-lg shadow-green-400/50" />
        )}
      </div>
    </div>
  );
};

/* =========================================================
   PARTICIPANT TILE
========================================================= */

const ParticipantTile = ({
  user,
  active,
  onClick,
}) => {
  const videoRef = useRef(null);

  useEffect(() => {
    const track = user?.videoTrack;
    const element = videoRef.current;

    if (!track || !element || user?.hasVideoOff) {
      return;
    }

    try {
      track.play(element);
    } catch (err) {
      console.warn("Participant video playback failed:", err);
    }

    return () => {
      if (element) element.innerHTML = "";
    };
  }, [user?.videoTrack, user?.hasVideoOff]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        relative h-32 w-24 shrink-0 overflow-hidden rounded-2xl
        bg-[#17171d] transition sm:h-36 sm:w-28
        ${
          active
            ? "ring-2 ring-green-400"
            : "border border-white/10"
        }
      `}
    >
      {user?.videoTrack && !user?.hasVideoOff ? (
        <div
          ref={videoRef}
          className="absolute inset-0 [&_video]:h-full [&_video]:w-full [&_video]:object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Avatar name={`User ${user?.uid}`} size="md" speaking={active} />
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/90 to-transparent px-2 pb-2 pt-6 text-left text-[11px] text-white">
        User {user?.uid}
      </div>
    </button>
  );
};

/* =========================================================
   MAIN CALL MODAL
========================================================= */

const CallModal = ({
  type,
  channelName,
  callingUser,
  onClose,
  isGroup = false,
  initialToken,
  initialUid,
}) => {
  const clientRef = useRef(null);
  const callContainerRef = useRef(null);
  const localVideoRef = useRef(null);
  const mountedRef = useRef(false);
  const closingRef = useRef(false);
  const activeSpeakerRef = useRef(null);
  const cameraWasEnabledRef = useRef(type === "video");
  const initPromiseRef = useRef(null);

  const localTracksRef = useRef({
    audio: null,
    video: null,
    screen: null,
  });

  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(type !== "video");
  const [isSharing, setIsSharing] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [seconds, setSeconds] = useState(0);
  const [activeSpeakerUid, setActiveSpeakerUid] = useState(null);
  const [reactions, setReactions] = useState([]);
  const [showParticipants, setShowParticipants] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [message, setMessage] = useState("");
  const [messageStatus, setMessageStatus] = useState("");
  const [messages, setMessages] = useState([]);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const remoteUsersRef = useRef([]);

  useEffect(() => {
    remoteUsersRef.current = remoteUsers;
  }, [remoteUsers]);

  useEffect(() => {
    activeSpeakerRef.current = activeSpeakerUid;
  }, [activeSpeakerUid]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  /* =======================================================
     TIMER
  ======================================================= */

  useEffect(() => {
    if (connectionStatus !== "Connected") return;

    const interval = setInterval(() => {
      setSeconds((value) => value + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [connectionStatus]);

  /* =======================================================
     FULLSCREEN
  ======================================================= */

  const toggleFullscreen = useCallback(async () => {
    const container = callContainerRef.current;
    if (!container) return;

    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.warn("Fullscreen unavailable:", err);
    }
  }, []);

  useEffect(() => {
    const handler = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handler);

    return () => {
      document.removeEventListener("fullscreenchange", handler);
    };
  }, []);

  /* =======================================================
     REMOTE USER STATE
  ======================================================= */

  const upsertRemoteUser = useCallback((user, patch = {}) => {
    setRemoteUsers((prev) => {
      const existing = prev.find((item) => item.uid === user.uid);

      if (existing) {
        return prev.map((item) =>
          item.uid === user.uid
            ? { ...item, ...user, ...patch }
            : item
        );
      }

      return [
        ...prev,
        {
          ...user,
          videoTrack: null,
          audioTrack: null,
          hasVideoOff: true,
          hasAudioOff: false,
          ...patch,
        },
      ];
    });
  }, []);

  const removeRemoteUser = useCallback((uid) => {
    setRemoteUsers((prev) => prev.filter((user) => user.uid !== uid));

    if (activeSpeakerRef.current === uid) {
      setActiveSpeakerUid(null);
    }
  }, []);

  const updateRemoteUser = useCallback((uid, patch) => {
    setRemoteUsers((prev) =>
      prev.map((user) =>
        user.uid === uid ? { ...user, ...patch } : user
      )
    );
  }, []);

  /* =======================================================
     LOCAL VIDEO
  ======================================================= */

  const playLocalVideo = useCallback(() => {
    const track = localTracksRef.current.video;
    const element = localVideoRef.current;

    if (!track || !element || isCameraOff || isSharing) return;

    try {
      element.innerHTML = "";
      track.play(element);
    } catch (err) {
      console.warn("Local video playback warning:", err);
    }
  }, [isCameraOff, isSharing]);

  /* =======================================================
     CREATE CAMERA
  ======================================================= */

  const createAndPublishCamera = useCallback(async () => {
    const client = clientRef.current;

    if (!client || client.connectionState !== "CONNECTED") {
      throw new Error("Call is not connected yet");
    }

    if (localTracksRef.current.screen) {
      throw new Error("Stop screen sharing before enabling the camera");
    }

    if (localTracksRef.current.video) {
      const existingTrack = localTracksRef.current.video;
      await existingTrack.setEnabled(true);

      const published = client.localTracks?.includes(existingTrack);

      if (!published) {
        await client.publish(existingTrack);
      }

      if (mountedRef.current) {
        setIsCameraOff(false);
        cameraWasEnabledRef.current = true;
      }

      requestAnimationFrame(() => {
        try {
          const element = localVideoRef.current;
          if (element) existingTrack.play(element);
        } catch {}
      });

      return existingTrack;
    }

    let track;

    try {
      track = await AgoraRTC.createCameraVideoTrack({
        encoderConfig: "720p_1",
      });

      if (!mountedRef.current || closingRef.current) {
        track.close();
        return null;
      }

      localTracksRef.current.video = track;
      await client.publish(track);

      setIsCameraOff(false);
      cameraWasEnabledRef.current = true;

      requestAnimationFrame(() => {
        try {
          if (localVideoRef.current) track.play(localVideoRef.current);
        } catch {}
      });

      return track;
    } catch (err) {
      if (track) {
        try {
          track.stop();
          track.close();
        } catch {}
      }

      if (localTracksRef.current.video === track) {
        localTracksRef.current.video = null;
      }

      throw err;
    }
  }, []);

  /* =======================================================
     MICROPHONE
  ======================================================= */

  const toggleMute = useCallback(async () => {
    const track = localTracksRef.current.audio;
    if (!track) return;

    const nextMuted = !isMuted;

    try {
      await track.setEnabled(!nextMuted);
      if (mountedRef.current) setIsMuted(nextMuted);
    } catch (err) {
      console.error("Microphone toggle failed:", err);
    }
  }, [isMuted]);

  /* =======================================================
     CAMERA
  ======================================================= */

  const toggleCamera = useCallback(async () => {
    const client = clientRef.current;

    if (!client || client.connectionState !== "CONNECTED") return;

    try {
      if (isSharing) {
        setErrorMessage("Stop screen sharing before turning on your camera");
        return;
      }

      if (!isCameraOff) {
        const track = localTracksRef.current.video;

        if (track) {
          await track.setEnabled(false);
        }

        cameraWasEnabledRef.current = false;
        setIsCameraOff(true);
        return;
      }

      await createAndPublishCamera();
      setErrorMessage("");
    } catch (err) {
      console.error("Camera toggle failed:", err);

      setIsCameraOff(true);

      setErrorMessage(
        isPermissionError(err)
          ? "Please allow camera access in your browser"
          : getErrorMessage(err)
      );

      setTimeout(() => {
        if (mountedRef.current) setErrorMessage("");
      }, 3500);
    }
  }, [isCameraOff, isSharing, createAndPublishCamera]);

  /* =======================================================
     SCREEN SHARE
  ======================================================= */

  const stopScreenShare = useCallback(async () => {
    const client = clientRef.current;
    const screenTrack = localTracksRef.current.screen;

    if (!screenTrack) {
      setIsSharing(false);
      return;
    }

    localTracksRef.current.screen = null;

    try {
      if (client?.localTracks?.includes(screenTrack)) {
        await client.unpublish(screenTrack);
      }
    } catch {}

    try {
      screenTrack.stop();
      screenTrack.close();
    } catch {}

    setIsSharing(false);

    if (
      cameraWasEnabledRef.current &&
      localTracksRef.current.video &&
      client?.connectionState === "CONNECTED"
    ) {
      try {
        const cameraTrack = localTracksRef.current.video;
        await cameraTrack.setEnabled(true);

        if (!client.localTracks?.includes(cameraTrack)) {
          await client.publish(cameraTrack);
        }

        setIsCameraOff(false);

        requestAnimationFrame(() => {
          try {
            if (localVideoRef.current) {
              cameraTrack.play(localVideoRef.current);
            }
          } catch {}
        });
      } catch (err) {
        console.warn("Camera restore failed:", err);
        setIsCameraOff(true);
      }
    } else {
      setIsCameraOff(!cameraWasEnabledRef.current);
    }
  }, []);

  const toggleScreenShare = useCallback(async () => {
    if (isSharing) {
      await stopScreenShare();
      return;
    }

    const client = clientRef.current;

    if (!client || client.connectionState !== "CONNECTED") return;

    try {
      cameraWasEnabledRef.current = !isCameraOff;

      const result = await AgoraRTC.createScreenVideoTrack(
        { encoderConfig: "1080p_1" },
        "disable"
      );

      const screenTrack = Array.isArray(result) ? result[0] : result;

      if (!screenTrack) {
        throw new Error("Unable to create screen share track");
      }

      localTracksRef.current.screen = screenTrack;

      const cameraTrack = localTracksRef.current.video;

      if (cameraTrack && client.localTracks?.includes(cameraTrack)) {
        await client.unpublish(cameraTrack);
      }

      await client.publish(screenTrack);

      setIsSharing(true);

      if (localVideoRef.current) {
        try {
          localVideoRef.current.innerHTML = "";
          screenTrack.play(localVideoRef.current);
        } catch {}
      }

      screenTrack.on("track-ended", () => {
        if (mountedRef.current) stopScreenShare();
      });
    } catch (err) {
      console.error("Screen sharing failed:", err);

      setErrorMessage(
        isPermissionError(err)
          ? "Please allow screen sharing in your browser"
          : getErrorMessage(err)
      );

      setTimeout(() => {
        if (mountedRef.current) setErrorMessage("");
      }, 3500);

      await stopScreenShare();
    }
  }, [isSharing, isCameraOff, stopScreenShare]);

  /* =======================================================
     REACTIONS
  ======================================================= */

  const addReaction = useCallback((emoji) => {
    const id = `${Date.now()}-${Math.random()}`;

    setReactions((prev) => [
      ...prev,
      {
        id,
        emoji,
        left: 20 + Math.random() * 60,
      },
    ]);

    setTimeout(() => {
      if (mountedRef.current) {
        setReactions((prev) => prev.filter((item) => item.id !== id));
      }
    }, 2800);
  }, []);

  /* =======================================================
     CHAT MESSAGE SENDING
     channelName must be the MintZa chat ID for this endpoint.
  ======================================================= */

  const sendMessage = useCallback(async () => {
    const content = message.trim();

    if (!content || !channelName) return;

    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("mintza_token");

    if (!token) {
      setMessageStatus("Please log in to send messages");
      return;
    }

    setMessageStatus("Sending...");

    try {
      const response = await fetch(
        `${BACKEND}/api/chats/${encodeURIComponent(channelName)}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            content,
            type: "text",
          }),
        }
      );

      const raw = await response.text();

      let data = {};

      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        data = { message: raw };
      }

      if (!response.ok) {
        throw new Error(
          data?.error ||
          data?.message ||
          `Message failed (${response.status})`
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: data?.message?._id || `${Date.now()}`,
          content,
          createdAt: new Date().toISOString(),
          local: true,
        },
      ]);

      setMessage("");
      setMessageStatus("Sent");

      setTimeout(() => {
        if (mountedRef.current) setMessageStatus("");
      }, 1200);
    } catch (err) {
      console.error("Call chat message failed:", err);
      setMessageStatus(getErrorMessage(err));
    }
  }, [message, channelName]);

  /* =======================================================
     CLEANUP
  ======================================================= */

  const cleanupAgora = useCallback(async () => {
    if (closingRef.current) return;

    closingRef.current = true;

    const client = clientRef.current;
    const tracks = localTracksRef.current;

    for (const key of ["audio", "video", "screen"]) {
      const track = tracks[key];

      if (!track) continue;

      try {
        if (client?.localTracks?.includes(track)) {
          await client.unpublish(track);
        }
      } catch {}

      try {
        track.stop();
      } catch {}

      try {
        track.close();
      } catch {}

      tracks[key] = null;
    }

    if (client) {
      try {
        client.removeAllListeners();
      } catch {}

      try {
        await client.leave();
      } catch {}
    }

    clientRef.current = null;
  }, []);

  const handleClose = useCallback(async () => {
    await cleanupAgora();

    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {}
    }

    onClose?.();
  }, [cleanupAgora, onClose]);

  /* =======================================================
     AGORA INITIALIZATION
  ======================================================= */

  useEffect(() => {
    let cancelled = false;
    let client = null;

    const startAgora = async () => {
      try {
        if (!channelName) {
          throw new Error("Missing Agora channel name");
        }

        setConnectionStatus("Connecting...");
        setErrorMessage("");

        let token = initialToken;
        let uid = initialUid;
        let appId = import.meta.env?.VITE_AGORA_APP_ID;

        if (!token || uid == null || !appId) {
          const result = await getAgoraToken(channelName);
          const data = result?.data || result;

          token = token || data?.token;
          uid = uid ?? data?.uid;
          appId = appId || data?.appId || data?.app_id;
        }

        if (cancelled) return;

        if (!appId) {
          throw new Error("Agora App ID is missing");
        }

        if (!token) {
          throw new Error("Agora token is missing");
        }

        if (uid == null) {
          throw new Error("Agora UID is missing");
        }

        client = AgoraRTC.createClient({
          mode: "rtc",
          codec: "vp8",
        });

        clientRef.current = client;

        client.on("user-joined", (user) => {
          if (cancelled) return;
          upsertRemoteUser(user);
        });

        client.on("user-published", async (user, mediaType) => {
          try {
            await client.subscribe(user, mediaType);

            if (cancelled) return;

            if (mediaType === "audio") {
              try {
                user.audioTrack?.play();
              } catch (err) {
                console.warn("Remote audio playback:", err);
              }

              upsertRemoteUser(user, {
                audioTrack: user.audioTrack,
                hasAudioOff: false,
              });
            }

            if (mediaType === "video") {
              upsertRemoteUser(user, {
                videoTrack: user.videoTrack,
                hasVideoOff: false,
              });
            }
          } catch (err) {
            console.error("Remote subscribe failed:", err);
          }
        });

        client.on("user-unpublished", (user, mediaType) => {
          if (mediaType === "video") {
            updateRemoteUser(user.uid, {
              videoTrack: null,
              hasVideoOff: true,
            });
          }

          if (mediaType === "audio") {
            updateRemoteUser(user.uid, {
              audioTrack: null,
              hasAudioOff: true,
            });
          }
        });

        client.on("user-left", (user) => {
          removeRemoteUser(user.uid);
        });

        client.on("connection-state-change", (currentState) => {
          if (cancelled || !mountedRef.current) return;

          const labels = {
            CONNECTED: "Connected",
            CONNECTING: "Connecting...",
            RECONNECTING: "Reconnecting...",
            DISCONNECTED: "Disconnected",
          };

          setConnectionStatus(labels[currentState] || currentState);
        });

        client.on("volume-indicator", (volumes) => {
          if (!volumes?.length) return;

          let loudest = null;

          for (const volume of volumes) {
            if (!loudest || volume.level > loudest.level) {
              loudest = volume;
            }
          }

          if (loudest && loudest.level > 5) {
            setActiveSpeakerUid(loudest.uid);
          }
        });

        client.enableAudioVolumeIndicator();

        await client.join(appId, channelName, token, uid);

        if (cancelled) {
          await client.leave();
          return;
        }

        try {
          const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();

          if (cancelled) {
            audioTrack.close();
            await client.leave();
            return;
          }

          localTracksRef.current.audio = audioTrack;
          await client.publish(audioTrack);
        } catch (err) {
          console.error("Microphone initialization failed:", err);
          setErrorMessage(
            isPermissionError(err)
              ? "Microphone permission denied"
              : "Microphone unavailable"
          );
        }

        if (type === "video") {
          try {
            await createAndPublishCamera();
          } catch (err) {
            console.error("Initial camera failed:", err);
            setIsCameraOff(true);
            setErrorMessage(
              isPermissionError(err)
                ? "Allow camera access to start video"
                : "Camera unavailable"
            );
          }
        } else {
          setIsCameraOff(true);
        }

        if (!cancelled && mountedRef.current) {
          setConnectionStatus("Connected");
        }
      } catch (err) {
        console.error("Agora initialization failed:", err);

        if (!cancelled && mountedRef.current) {
          setConnectionStatus("Connection failed");
          setErrorMessage(getErrorMessage(err));
        }

        if (client) {
          try {
            await client.leave();
          } catch {}
        }
      }
    };

    startAgora();

    return () => {
      cancelled = true;

      /*
       * Best-effort leave for initialization cancellation.
       * The main cleanup also runs when the modal unmounts.
       */
      if (client && clientRef.current !== client) {
        client.leave().catch(() => {});
      }
    };
  }, [
    channelName,
    initialToken,
    initialUid,
    type,
    createAndPublishCamera,
    upsertRemoteUser,
    updateRemoteUser,
    removeRemoteUser,
  ]);

  useEffect(() => {
    return () => {
      cleanupAgora();
    };
  }, [cleanupAgora]);

  /* =======================================================
     DISPLAY DATA
  ======================================================= */

  const activeRemoteUser = useMemo(() => {
    if (activeSpeakerUid == null) return null;

    return remoteUsers.find(
      (user) => user.uid === activeSpeakerUid
    ) || null;
  }, [remoteUsers, activeSpeakerUid]);

  const displayRemoteUser =
    activeRemoteUser || remoteUsers[0] || null;

  const participantCount = remoteUsers.length + 1;

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div
      ref={callContainerRef}
      className="fixed inset-0 z-[9999] overflow-hidden bg-[#08080c] text-white"
    >
      <style>{`
        @keyframes mintzaReaction {
          0% { opacity: 0; transform: translateY(20px) scale(.6); }
          15% { opacity: 1; transform: translateY(0) scale(1.1); }
          100% { opacity: 0; transform: translateY(-260px) scale(1); }
        }

        .mintza-reaction {
          animation: mintzaReaction 2.8s cubic-bezier(.2,.8,.2,1) forwards;
        }

        @keyframes mintzaPulse {
          0%, 100% { transform: scale(.96); }
          50% { transform: scale(1.03); }
        }

        .mintza-speaking {
          animation: mintzaPulse 1.4s ease-in-out infinite;
        }

        .mintza-scrollbar::-webkit-scrollbar { display: none; }
        .mintza-scrollbar { scrollbar-width: none; }

        .mintza-glass {
          background: rgba(15, 15, 22, .52);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
        }

        @media (max-height: 600px) {
          .mintza-reactions-row { display: none; }
        }
      `}</style>

      {/* =====================================================
          MAIN VIDEO
      ===================================================== */}

      <div className="absolute inset-0">
        {displayRemoteUser ? (
          <RemoteVideo
            user={displayRemoteUser}
            active={Boolean(activeRemoteUser)}
            name={callingUser}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#241b37] via-[#111119] to-black">
            <div className="mb-6">
              <Avatar name={callingUser || "MintZa"} size="xl" />
            </div>

            <h2 className="text-xl font-semibold">
              {callingUser || "MintZa call"}
            </h2>

            <p className="mt-2 text-sm text-white/50">
              {connectionStatus === "Connected"
                ? "Waiting for them to join..."
                : connectionStatus}
            </p>

            <div className="mt-5 flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-pink-400" />
              <span className="text-xs text-white/50">
                MintZa Connect
              </span>
            </div>
          </div>
        )}
      </div>

      {/* =====================================================
          FLOATING SELF VIEW
      ===================================================== */}

      <div className="
        absolute right-4 top-24 z-30
        h-36 w-28 overflow-hidden rounded-[22px]
        border border-white/20 bg-[#191920]
        shadow-2xl shadow-black/50
        sm:right-7 sm:top-24 sm:h-52 sm:w-36
      ">
        {!isCameraOff && !isSharing && localTracksRef.current.video ? (
          <div
            ref={localVideoRef}
            className="absolute inset-0 h-full w-full [&_video]:h-full [&_video]:w-full [&_video]:object-cover"
          />
        ) : isSharing ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-blue-950 to-black">
            <MonitorUp size={25} />
            <span className="px-2 text-center text-xs">Sharing screen</span>
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#292238] to-[#09090d]">
            <Avatar name="You" size="lg" />
            <span className="text-xs text-white/70">Camera off</span>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 pt-7">
          <span className="text-xs font-medium">You</span>
        </div>

        {isSharing && (
          <div className="absolute left-2 top-2 rounded-full bg-blue-500 px-2 py-1 text-[10px] font-semibold">
            Sharing
          </div>
        )}
      </div>

      {/* =====================================================
          TOP GRADIENT
      ===================================================== */}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-44 bg-gradient-to-b from-black/75 via-black/25 to-transparent" />

      {/* =====================================================
          HEADER
      ===================================================== */}

      <header className="absolute left-0 right-0 top-0 z-40 flex items-start justify-between gap-3 p-4 sm:p-6">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={callingUser} size="sm" />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="max-w-44 truncate text-sm font-semibold sm:text-base">
                {callingUser || "MintZa Call"}
              </h2>

              {isGroup && (
                <span className="rounded-full bg-pink-500 px-2 py-0.5 text-[10px] font-bold">
                  GROUP
                </span>
              )}
            </div>

            <div className="mt-1 flex items-center gap-2 text-xs text-white/65">
              <span
                className={`h-2 w-2 rounded-full ${
                  connectionStatus === "Connected"
                    ? "bg-green-400"
                    : connectionStatus === "Reconnecting..."
                    ? "bg-yellow-400"
                    : "bg-pink-400"
                }`}
              />

              <span>
                {connectionStatus === "Connected"
                  ? formatTime(seconds)
                  : connectionStatus}
              </span>

              {isGroup && (
                <>
                  <span>·</span>
                  <Users size={13} />
                  <span>{participantCount}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setShowChat((v) => !v)}
            aria-label="Toggle chat"
            className={`flex h-10 w-10 items-center justify-center rounded-full border border-white/10 backdrop-blur-xl transition ${
              showChat
                ? "bg-white text-black"
                : "bg-black/35 text-white hover:bg-white/15"
            }`}
          >
            <MessageCircle size={19} />
          </button>

          {isGroup && (
            <button
              type="button"
              onClick={() => setShowParticipants((v) => !v)}
              aria-label="Toggle participants"
              className={`flex h-10 w-10 items-center justify-center rounded-full border border-white/10 backdrop-blur-xl transition ${
                showParticipants
                  ? "bg-white text-black"
                  : "bg-black/35 text-white hover:bg-white/15"
              }`}
            >
              <Users size={19} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            aria-label="More call options"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/35 text-white backdrop-blur-xl transition hover:bg-white/15"
          >
            <MoreHorizontal size={20} />
          </button>
        </div>
      </header>

      {/* =====================================================
          MORE MENU
      ===================================================== */}

      {showMore && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 z-40 cursor-default"
            onClick={() => setShowMore(false)}
          />

          <div className="mintza-glass absolute right-4 top-20 z-50 w-56 overflow-hidden rounded-2xl border border-white/10 shadow-2xl sm:right-6">
            <button
              type="button"
              onClick={() => {
                toggleFullscreen();
                setShowMore(false);
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-white/10"
            >
              {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
              {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowParticipants(true);
                setShowMore(false);
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-white/10"
            >
              <UserPlus size={18} />
              {isGroup ? "View participants" : "Call details"}
            </button>

            <button
              type="button"
              onClick={() => {
                const tracks = localTracksRef.current;
                const audioTrack = tracks.audio;

                if (audioTrack) {
                  try {
                    audioTrack.setEnabled(speakerEnabled);
                  } catch {}
                }

                setSpeakerEnabled((v) => !v);
                setShowMore(false);
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-white/10"
            >
              <Smile size={18} />
              Audio controls
            </button>

            <button
              type="button"
              onClick={() => {
                toggleScreenShare();
                setShowMore(false);
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-white/10 sm:hidden"
            >
              <MonitorUp size={18} />
              {isSharing ? "Stop sharing" : "Share screen"}
            </button>
          </div>
        </>
      )}

      {/* =====================================================
          PARTICIPANT STRIP
      ===================================================== */}

      {isGroup && showParticipants && (
        <div className="absolute left-0 right-0 top-20 z-40 px-4 sm:px-6">
          <div className="mintza-scrollbar flex gap-2 overflow-x-auto pb-2">
            {remoteUsers.map((user) => (
              <ParticipantTile
                key={user.uid}
                user={user}
                active={activeSpeakerUid === user.uid}
                onClick={() => setActiveSpeakerUid(user.uid)}
              />
            ))}
          </div>
        </div>
      )}

      {/* =====================================================
          REACTIONS
      ===================================================== */}

      <div className="pointer-events-none absolute inset-0 z-[60] overflow-hidden">
        {reactions.map((reaction) => (
          <div
            key={reaction.id}
            className="mintza-reaction absolute bottom-32 text-5xl sm:text-6xl"
            style={{ left: `${reaction.left}%` }}
          >
            {reaction.emoji}
          </div>
        ))}
      </div>

      {/* =====================================================
          IN-CALL CHAT PANEL
      ===================================================== */}

      {showChat && (
        <div className="
          absolute inset-x-0 bottom-0 top-0 z-[80]
          flex flex-col border-l border-white/10
          bg-[#101016]/95 backdrop-blur-2xl
          sm:left-auto sm:w-[360px]
        ">
          <div className="flex items-center justify-between border-b border-white/10 p-4">
            <div>
              <h3 className="font-semibold">Call chat</h3>
              <p className="mt-1 text-xs text-white/45">
                Messages sent to MintZa chat
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowChat(false)}
              aria-label="Close chat"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mintza-scrollbar flex flex-1 flex-col gap-3 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/5">
                  <MessageCircle size={28} className="text-white/35" />
                </div>

                <p className="text-sm font-medium text-white/75">
                  Keep chatting while you call
                </p>

                <p className="mt-2 max-w-56 text-xs leading-5 text-white/40">
                  Send a message or share a reaction without leaving your call.
                </p>
              </div>
            ) : (
              messages.map((item) => (
                <div
                  key={item.id}
                  className="max-w-[90%] self-end rounded-2xl rounded-br-md bg-violet-600 px-3 py-2.5 text-sm text-white"
                >
                  <p className="break-words">{item.content}</p>
                  <p className="mt-1 text-right text-[10px] text-white/60">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-white/10 p-3">
            {messageStatus && (
              <p className="mb-2 text-center text-xs text-white/55">
                {messageStatus}
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2"
            >
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Message..."
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/35"
              />

              <button
                type="button"
                onClick={() => addReaction("❤️")}
                aria-label="Send a heart reaction"
                className="text-white/65 transition hover:text-pink-400"
              >
                <Smile size={19} />
              </button>

              <button
                type="submit"
                disabled={!message.trim()}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500 text-white transition hover:bg-violet-400 disabled:opacity-30"
              >
                <Send size={15} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================
          BOTTOM OVERLAY
      ===================================================== */}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-64 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

      {/* =====================================================
          BOTTOM CONTROLS
      ===================================================== */}

      <div className="absolute bottom-0 left-0 right-0 z-50 px-3 pb-[max(20px,env(safe-area-inset-bottom))] sm:px-6 sm:pb-7">
        <div className="mx-auto max-w-xl">
          {/* QUICK REACTIONS */}

          <div className="mintza-reactions-row mb-4 flex justify-center gap-2">
            {["❤️", "😂", "🔥", "👏", "😍"].map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => addReaction(emoji)}
                aria-label={`React ${emoji}`}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/40 text-xl backdrop-blur-xl transition hover:scale-110 hover:bg-white/15 active:scale-95"
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* CONTROL BAR */}

          <div className="mx-auto flex w-fit max-w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-[#17171d]/75 px-3 py-3 shadow-2xl shadow-black/30 backdrop-blur-2xl sm:gap-4 sm:px-5">
            <button
              type="button"
              onClick={toggleMute}
              disabled={connectionStatus !== "Connected"}
              aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition active:scale-90 disabled:opacity-40 sm:h-14 sm:w-14 ${
                isMuted
                  ? "bg-white text-black"
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              {isMuted ? <MicOff size={21} /> : <Mic size={21} />}
            </button>

            <button
              type="button"
              onClick={toggleCamera}
              disabled={connectionStatus !== "Connected"}
              aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition active:scale-90 disabled:opacity-40 sm:h-14 sm:w-14 ${
                isCameraOff
                  ? "bg-white text-black"
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              {isCameraOff ? <VideoOff size={21} /> : <Video size={21} />}
            </button>

            <button
              type="button"
              onClick={toggleScreenShare}
              disabled={connectionStatus !== "Connected"}
              aria-label={isSharing ? "Stop screen sharing" : "Share screen"}
              className={`hidden h-12 w-12 shrink-0 items-center justify-center rounded-full transition active:scale-90 disabled:opacity-40 sm:flex sm:h-14 sm:w-14 ${
                isSharing
                  ? "bg-blue-500 text-white"
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <MonitorUp size={21} />
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="End call"
              className="flex h-14 w-[66px] shrink-0 items-center justify-center rounded-full bg-[#ff3b50] text-white shadow-lg shadow-red-500/25 transition hover:bg-[#ed293e] active:scale-90 sm:h-16 sm:w-[76px]"
            >
              <PhoneOff size={24} />
            </button>

            <button
              type="button"
              onClick={() => addReaction("❤️")}
              aria-label="Send heart reaction"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-lg shadow-pink-500/20 transition hover:scale-105 active:scale-90 sm:h-14 sm:w-14"
            >
              <Heart size={21} fill="currentColor" />
            </button>
          </div>

          {/* STATUS */}

          <div className="mt-3 min-h-5 text-center">
            <p className="text-[11px] text-white/60">
              {errorMessage ||
                (connectionStatus !== "Connected"
                  ? connectionStatus
                  : isSharing
                  ? "You're sharing your screen"
                  : isMuted && isCameraOff
                  ? "Microphone muted · Camera off"
                  : isMuted
                  ? "Microphone muted"
                  : isCameraOff
                  ? "Connected securely · Camera off"
                  : "Connected securely")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CallModal;
