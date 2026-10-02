import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";

import AgoraRTC from "agora-rtc-sdk-ng";

import {
  getAgoraToken,
  BACKEND,
} from "../utils/api";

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
  Volume2,
  UserPlus,
  Maximize,
  Minimize,
  Send,
  Smile,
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

  const text = String(value);

  if (text.length <= 2) {
    return text.toUpperCase();
  }

  return text
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const getAuthHeaders = () => {
  const token =
    localStorage.getItem("token") ||
    localStorage.getItem("mintza_token");

  return token
    ? {
        Authorization: `Bearer ${token}`,
      }
    : {};
};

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
    sm: "w-9 h-9 text-xs",
    md: "w-12 h-12 text-sm",
    lg: "w-20 h-20 text-2xl",
    xl: "w-28 h-28 text-4xl",
  };

  return (
    <div
      className={`
        ${sizes[size] || sizes.md}
        rounded-full
        overflow-hidden
        flex
        items-center
        justify-center
        shrink-0
        bg-gradient-to-br
        from-indigo-500
        via-purple-500
        to-pink-500
        text-white
        font-bold
        border-2
        ${
          speaking
            ? "border-green-400 shadow-lg shadow-green-400/40"
            : "border-white/10"
        }
      `}
    >
      {avatar ? (
        <img
          src={avatar}
          alt={name || "User"}
          className="w-full h-full object-cover"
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
  compact = false,
}) => {
  const videoRef = useRef(null);

  useEffect(() => {
    const track = user?.videoTrack;
    const element = videoRef.current;

    if (!track || !element) {
      return;
    }

    let cancelled = false;

    const play = async () => {
      if (cancelled) return;

      try {
        track.play(element);
      } catch (err) {
        console.error(
          "Remote video play error:",
          err
        );
      }
    };

    play();

    return () => {
      cancelled = true;

      try {
        if (element) {
          element.innerHTML = "";
        }
      } catch {}
    };
  }, [user?.videoTrack]);

  const hasVideo =
    !!user?.videoTrack &&
    !user?.hasVideoOff;

  return (
    <div
      className={`
        relative
        overflow-hidden
        bg-neutral-900
        ${
          compact
            ? "rounded-2xl"
            : "w-full h-full"
        }
        ${
          active
            ? "ring-2 ring-green-400"
            : ""
        }
      `}
    >
      {hasVideo ? (
        <div
          ref={videoRef}
          className="absolute inset-0 w-full h-full"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-neutral-800 to-black">
          <Avatar
            name={`User ${user?.uid}`}
            size={compact ? "md" : "xl"}
            speaking={active}
          />
        </div>
      )}

      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
        <div className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-xl text-white text-xs font-medium truncate">
          User {user?.uid}
        </div>

        {active && (
          <div className="w-2.5 h-2.5 rounded-full bg-green-400 shadow-lg shadow-green-400/50" />
        )}
      </div>
    </div>
  );
};

/* =========================================================
   MAIN STAGE
========================================================= */

const MainStage = ({
  user,
  isLocal = false,
  localVideoRef,
  cameraOff,
  name,
}) => {
  if (isLocal) {
    return (
      <div className="relative w-full h-full bg-neutral-950 overflow-hidden">
        {!cameraOff ? (
          <div
            ref={localVideoRef}
            className="absolute inset-0 w-full h-full"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-neutral-900 to-black">
            <Avatar
              name={name || "You"}
              size="xl"
            />
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />

        <div className="absolute bottom-5 left-5 flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-xl text-white text-sm font-medium">
            You
          </div>

          {cameraOff && (
            <div className="px-3 py-1.5 rounded-full bg-red-500/80 text-white text-xs">
              Camera off
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-neutral-950 via-neutral-900 to-black flex flex-col items-center justify-center text-white">
        <Avatar
          name={name || "Waiting"}
          size="xl"
        />

        <p className="mt-5 text-lg font-semibold">
          Waiting for someone to join
        </p>

        <p className="mt-1 text-sm text-white/40">
          Your call will appear here
        </p>
      </div>
    );
  }

  return (
    <RemoteVideo
      user={user}
      active
    />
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
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        relative
        w-24
        h-32
        sm:w-28
        sm:h-36
        shrink-0
        rounded-2xl
        overflow-hidden
        bg-neutral-900
        transition
        ${
          active
            ? "ring-2 ring-green-400 scale-[1.02]"
            : "ring-1 ring-white/10"
        }
      `}
    >
      {user?.videoTrack &&
      !user?.hasVideoOff ? (
        <RemoteVideo
          user={user}
          active={active}
          compact
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Avatar
            name={`User ${user?.uid}`}
            size="md"
            speaking={active}
          />
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
        <div className="text-white text-[11px] font-medium truncate">
          User {user?.uid}
        </div>
      </div>

      {active && (
        <div className="absolute top-2 right-2 w-2.5 h-2.5 bg-green-400 rounded-full shadow-lg shadow-green-400/60" />
      )}
    </button>
  );
};

/* =========================================================
   CALL MODAL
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
  const localUidRef = useRef(null);
  const clientRef = useRef(null);

  const localTracksRef = useRef({
    audio: null,
    video: null,
    screen: null,
  });

  const localVideoRef = useRef(null);

  const creatingVideoRef = useRef(false);
  const creatingScreenRef = useRef(false);

  const mountedRef = useRef(false);
  const closingRef = useRef(false);

  /* =======================================================
     STATE
  ======================================================= */

  const [isMuted, setIsMuted] =
    useState(false);

  const [isCameraOff, setIsCameraOff] =
    useState(type !== "video");

  const [isSharing, setIsSharing] =
    useState(false);

  const [connectionStatus, setConnectionStatus] =
    useState("Connecting...");

  const [remoteUsers, setRemoteUsers] =
    useState([]);

  const [seconds, setSeconds] =
    useState(0);

  const [activeSpeakerUid, setActiveSpeakerUid] =
    useState(null);

  const [reactions, setReactions] =
    useState([]);

  const [showParticipants, setShowParticipants] =
    useState(false);

  const [showChat, setShowChat] =
    useState(false);

  const [showMore, setShowMore] =
    useState(false);

  const [isFullscreen, setIsFullscreen] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [messageStatus, setMessageStatus] =
    useState("");

  /* =========================================================
     LOCAL VIDEO PLAY
  ========================================================= */

  const playLocalVideo =
    useCallback(() => {
      const track =
        localTracksRef.current.video;

      const element =
        localVideoRef.current;

      if (!track || !element) {
        return;
      }

      try {
        element.innerHTML = "";
        track.play(element);
      } catch (err) {
        console.warn(
          "Local video playback warning:",
          err
        );
      }
    }, []);

  /* =========================================================
     MOUNTED FLAG
  ========================================================= */

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  /* =========================================================
     TIMER
  ========================================================= */

  useEffect(() => {
    if (
      connectionStatus !==
      "Connected"
    ) {
      return;
    }

    const interval =
      setInterval(() => {
        setSeconds(
          (value) => value + 1
        );
      }, 1000);

    return () =>
      clearInterval(interval);
  }, [connectionStatus]);

  /* =========================================================
     FULLSCREEN
  ========================================================= */

  const toggleFullscreen =
    useCallback(async () => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
          setIsFullscreen(true);
        } else {
          await document.exitFullscreen();
          setIsFullscreen(false);
        }
      } catch (err) {
        console.warn(
          "Fullscreen unavailable:",
          err
        );
      }
    }, []);

  useEffect(() => {
    const handler = () => {
      setIsFullscreen(
        !!document.fullscreenElement
      );
    };

    document.addEventListener(
      "fullscreenchange",
      handler
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handler
      );
    };
  }, []);

  /* =========================================================
     REMOVE REMOTE USER
  ========================================================= */

  const removeRemoteUser =
    useCallback((uid) => {
      setRemoteUsers(
        (prev) =>
          prev.filter(
            (user) =>
              user.uid !== uid
          )
      );
    }, []);

  /* =========================================================
     UPDATE REMOTE USER
  ========================================================= */

  const updateRemoteUser =
    useCallback((uid, patch) => {
      setRemoteUsers((prev) =>
        prev.map((user) =>
          user.uid === uid
            ? {
                ...user,
                ...patch,
              }
            : user
        )
      );
    }, []);

  /* =========================================================
     CREATE + PUBLISH CAMERA
  ========================================================= */

  const createAndPublishCamera =
    useCallback(async () => {
      const client =
        clientRef.current;

      if (!client) {
        throw new Error(
          "Agora client is not ready"
        );
      }

      if (
        client.connectionState !==
        "CONNECTED"
      ) {
        throw new Error(
          "Agora is not connected yet"
        );
      }

      /*
       * Reuse existing track.
       */
      if (
        localTracksRef.current.video
      ) {
        const track =
          localTracksRef.current.video;

        await track.setEnabled(true);

        /*
         * Make sure the track is published.
         */
        const published =
          client.localTracks?.some(
            (item) =>
              item === track
          );

        if (!published) {
          try {
            await client.publish(
              track
            );
          } catch (err) {
            /*
             * It may already be published.
             */
            if (
              !String(
                err?.message || err
              )
                .toLowerCase()
                .includes(
                  "already"
                )
            ) {
              throw err;
            }
          }
        }

        if (mountedRef.current) {
          setIsCameraOff(false);

          requestAnimationFrame(() => {
            playLocalVideo();
          });
        }

        return track;
      }

      if (creatingVideoRef.current) {
        return null;
      }

      creatingVideoRef.current = true;

      try {
        /*
         * IMPORTANT:
         *
         * This is the ONLY place where the camera
         * track is initially created.
         */
        const videoTrack =
          await AgoraRTC.createCameraVideoTrack(
            {
              encoderConfig: "720p_1",
            }
          );

        localTracksRef.current.video =
          videoTrack;

        /*
         * Publish only after successfully
         * creating the camera track.
         */
        await client.publish(
          videoTrack
        );

        if (mountedRef.current) {
          setIsCameraOff(false);

          requestAnimationFrame(() => {
            playLocalVideo();
          });
        }

        return videoTrack;
      } catch (err) {
        console.error(
          "Camera creation/publish failed:",
          err
        );

        try {
          localTracksRef.current.video?.stop();
          localTracksRef.current.video?.close();
        } catch {}

        localTracksRef.current.video =
          null;

        throw err;
      } finally {
        creatingVideoRef.current =
          false;
      }
    }, [playLocalVideo]);

  /* =========================================================
     MUTE
  ========================================================= */

  const toggleMute =
    useCallback(async () => {
      const track =
        localTracksRef.current.audio;

      if (!track) {
        return;
      }

      try {
        const nextMuted =
          !isMuted;

        await track.setEnabled(
          !nextMuted
        );

        if (mountedRef.current) {
          setIsMuted(
            nextMuted
          );
        }
      } catch (err) {
        console.error(
          "Mute toggle failed:",
          err
        );
      }
    }, [isMuted]);

  /* =========================================================
     CAMERA
  ========================================================= */

  const toggleCamera =
    useCallback(async () => {
      const client =
        clientRef.current;

      if (!client) {
        return;
      }

      try {
        /*
         * CAMERA ON -> OFF
         */
        if (!isCameraOff) {
          const track =
            localTracksRef.current.video;

          if (!track) {
            setIsCameraOff(true);
            return;
          }

          await track.setEnabled(
            false
          );

          setIsCameraOff(true);

          return;
        }

        /*
         * CAMERA OFF -> ON
         */
        const existingTrack =
          localTracksRef.current.video;

        if (existingTrack) {
          await existingTrack.setEnabled(
            true
          );

          /*
           * If screen sharing is active,
           * don't publish camera over screen.
           */
          if (!isSharing) {
            const alreadyPublished =
              client.localTracks?.some(
                (item) =>
                  item ===
                  existingTrack
              );

            if (!alreadyPublished) {
              await client.publish(
                existingTrack
              );
            }

            setIsCameraOff(false);

            requestAnimationFrame(() => {
              playLocalVideo();
            });
          }

          return;
        }

        /*
         * No track exists.
         *
         * This triggers the browser's camera
         * permission prompt.
         */
        await createAndPublishCamera();
      } catch (err) {
        console.error(
          "Camera toggle failed:",
          err
        );

        setIsCameraOff(true);

        let status =
          "Camera unavailable";

        const errorText =
          String(
            err?.message || err
          ).toLowerCase();

        if (
          errorText.includes(
            "permission"
          ) ||
          errorText.includes(
            "notallowed"
          ) ||
          errorText.includes(
            "denied"
          )
        ) {
          status =
            "Camera permission denied";
        }

        if (
          errorText.includes(
            "notfound"
          ) ||
          errorText.includes(
            "device"
          )
        ) {
          status =
            "No camera found";
        }

        if (
          errorText.includes(
            "notreadable"
          ) ||
          errorText.includes(
            "in use"
          )
        ) {
          status =
            "Camera is already in use";
        }

        setConnectionStatus(
          status
        );

        setTimeout(() => {
          if (mountedRef.current) {
            setConnectionStatus(
              "Connected"
            );
          }
        }, 2500);
      }
    }, [
      isCameraOff,
      isSharing,
      createAndPublishCamera,
      playLocalVideo,
    ]);

  /* =========================================================
     SCREEN SHARE
  ========================================================= */

  const stopScreenShare =
    useCallback(async () => {
      const client =
        clientRef.current;

      const screenTrack =
        localTracksRef.current.screen;

      if (
        !client ||
        !screenTrack
      ) {
        setIsSharing(false);
        return;
      }

      try {
        await client.unpublish(
          screenTrack
        );
      } catch {}

      try {
        screenTrack.stop();
        screenTrack.close();
      } catch {}

      localTracksRef.current.screen =
        null;

      /*
       * Restore camera if it was enabled.
       */
      if (
        localTracksRef.current.video &&
        !isCameraOff
      ) {
        try {
          await client.publish(
            localTracksRef.current.video
          );

          requestAnimationFrame(() => {
            playLocalVideo();
          });
        } catch (err) {
          console.warn(
            "Camera restore failed:",
            err
          );
        }
      }

      setIsSharing(false);
    }, [
      isCameraOff,
      playLocalVideo,
    ]);

  const toggleScreenShare =
    useCallback(async () => {
      if (isSharing) {
        await stopScreenShare();
        return;
      }

      const client =
        clientRef.current;

      if (!client) {
        return;
      }

      if (
        client.connectionState !==
        "CONNECTED"
      ) {
        return;
      }

      if (
        creatingScreenRef.current
      ) {
        return;
      }

      creatingScreenRef.current =
        true;

      try {
        const screenTrack =
          await AgoraRTC.createScreenVideoTrack(
            {
              encoderConfig:
                "1080p_1",
            }
          );

        localTracksRef.current.screen =
          screenTrack;

        /*
         * Camera and screen share both use
         * the video publication.
         *
         * Remove camera first.
         */
        if (
          localTracksRef.current.video
        ) {
          try {
            await client.unpublish(
              localTracksRef.current.video
            );
          } catch {}
        }

        await client.publish(
          screenTrack
        );

        if (
          localVideoRef.current
        ) {
          try {
            localVideoRef.current.innerHTML =
              "";

            screenTrack.play(
              localVideoRef.current
            );
          } catch {}
        }

        setIsSharing(true);

        screenTrack.on(
          "track-ended",
          () => {
            if (mountedRef.current) {
              stopScreenShare();
            }
          }
        );
      } catch (err) {
        console.error(
          "Screen share failed:",
          err
        );

        localTracksRef.current.screen =
          null;

        setIsSharing(false);
      } finally {
        creatingScreenRef.current =
          false;
      }
    }, [
      isSharing,
      stopScreenShare,
    ]);

  /* =========================================================
     REACTIONS
  ========================================================= */

  const addReaction =
    useCallback((emoji) => {
      const id =
        Date.now() +
        Math.random();

      setReactions(
        (prev) => [
          ...prev,
          {
            id,
            emoji,
            left:
              30 +
              Math.random() *
                40,
          },
        ]
      );

      setTimeout(() => {
        setReactions(
          (prev) =>
            prev.filter(
              (item) =>
                item.id !== id
            )
        );
      }, 3000);
    }, []);

  /* =========================================================
     CHAT
  ========================================================= */

  const sendMessage =
    useCallback(async () => {
      const text =
        message.trim();

      if (!text) {
        return;
      }

      if (!channelName) {
        setMessageStatus(
          "Chat unavailable"
        );

        return;
      }

      setMessageStatus(
        "Sending..."
      );

      try {
        const token =
          localStorage.getItem(
            "token"
          ) ||
          localStorage.getItem(
            "mintza_token"
          );

        if (!token) {
          throw new Error(
            "You are not logged in"
          );
        }

        const response =
          await fetch(
            `${BACKEND}/api/chats/${encodeURIComponent(
              channelName
            )}/messages`,
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json",

                Authorization:
                  `Bearer ${token}`,
              },

              body: JSON.stringify({
                content: text,
                type: "text",
              }),
            }
          );

        const raw =
          await response.text();

        let data = {};

        try {
          data = raw
            ? JSON.parse(raw)
            : {};
        } catch {
          data = {
            message: raw,
          };
        }

        if (!response.ok) {
          throw new Error(
            data?.error ||
              data?.message ||
              `Message failed (${response.status})`
          );
        }

        setMessage("");

        setMessageStatus(
          "Sent"
        );

        setTimeout(() => {
          if (mountedRef.current) {
            setMessageStatus(
              ""
            );
          }
        }, 1500);
      } catch (err) {
        console.error(
          "Call chat message failed:",
          err
        );

        setMessageStatus(
          err?.message ||
            "Message failed"
        );

        setTimeout(() => {
          if (mountedRef.current) {
            setMessageStatus(
              ""
            );
          }
        }, 3000);
      }
    }, [
      message,
      channelName,
    ]);

  /* =========================================================
     AGORA INITIALIZATION
     
     THIS IS THE IMPORTANT PART.
     
     The original component did not contain the full
     client creation/join lifecycle.
  ========================================================= */

  useEffect(() => {
    let cancelled = false;

    const startAgora = async () => {
      try {
        if (!channelName) {
          throw new Error(
            "Missing Agora channel name"
          );
        }

        setConnectionStatus(
          "Connecting..."
        );

        /*
         * Get Agora token.
         *
         * Supports either:
         *
         * {
         *   token,
         *   uid,
         *   appId
         * }
         *
         * or:
         *
         * {
         *   data: {
         *     token,
         *     uid,
         *     appId
         *   }
         * }
         */
        let token =
          initialToken;

        let uid =
          initialUid;

        let appId =
          import.meta.env
            ?.VITE_AGORA_APP_ID;

        if (
          !token ||
          !uid ||
          !appId
        ) {
          const result =
            await getAgoraToken(
              channelName
            );

          const data =
            result?.data ||
            result;

          token =
            token ||
            data?.token;

          uid =
            uid ??
            data?.uid;

          appId =
            appId ||
            data?.appId ||
            data?.app_id;
        }

        /*
         * If your backend returns a different
         * Agora field name, this is the place
         * to map it.
         */
        if (!appId) {
          throw new Error(
            "Agora App ID is missing. Set VITE_AGORA_APP_ID or return appId from getAgoraToken()."
          );
        }

        if (!token) {
          throw new Error(
            "Agora token is missing"
          );
        }

        if (
          uid === undefined ||
          uid === null
        ) {
          throw new Error(
            "Agora UID is missing"
          );
        }

        if (cancelled) {
          return;
        }

        /*
         * Create client ONCE.
         */
        const client =
          AgoraRTC.createClient({
            mode: "rtc",
            codec: "vp8",
          });

        clientRef.current =
          client;

        localUidRef.current =
          uid;

        /* =====================================================
           REMOTE USER EVENTS
        ===================================================== */

        client.on(
          "user-published",
          async (
            user,
            mediaType
          ) => {
            try {
              await client.subscribe(
                user,
                mediaType
              );

              if (mediaType === "audio") {
                try {
                  user.audioTrack?.play();
                } catch (err) {
                  console.warn(
                    "Remote audio play warning:",
                    err
                  );
                }
              }

              if (
                mediaType === "video"
              ) {
                updateRemoteUser(
                  user.uid,
                  {
                    videoTrack:
                      user.videoTrack,
                    hasVideoOff:
                      false,
                  }
                );
              }

              setRemoteUsers(
                (prev) => {
                  const exists =
                    prev.some(
                      (item) =>
                        item.uid ===
                        user.uid
                    );

                  if (exists) {
                    return prev.map(
                      (item) =>
                        item.uid ===
                        user.uid
                          ? {
                              ...item,
                              ...user,
                              videoTrack:
                                user.videoTrack ||
                                item.videoTrack,
                              audioTrack:
                                user.audioTrack ||
                                item.audioTrack,
                              hasVideoOff:
                                mediaType ===
                                "video"
                                  ? false
                                  : item.hasVideoOff,
                            }
                          : item
                    );
                  }

                  return [
                    ...prev,
                    {
                      ...user,
                      videoTrack:
                        mediaType ===
                        "video"
                          ? user.videoTrack
                          : null,
                      audioTrack:
                        mediaType ===
                        "audio"
                          ? user.audioTrack
                          : null,
                      hasVideoOff:
                        mediaType !==
                        "video",
                    },
                  ];
                }
              );
            } catch (err) {
              console.error(
                "Remote subscribe failed:",
                err
              );
            }
          }
        );

        client.on(
          "user-unpublished",
          (
            user,
            mediaType
          ) => {
            if (
              mediaType ===
              "video"
            ) {
              updateRemoteUser(
                user.uid,
                {
                  videoTrack:
                    null,
                  hasVideoOff:
                    true,
                }
              );
            }

            if (
              mediaType ===
              "audio"
            ) {
              updateRemoteUser(
                user.uid,
                {
                  audioTrack:
                    null,
                  hasAudioOff:
                    true,
                }
              );
            }
          }
        );

        client.on(
          "user-left",
          (user) => {
            removeRemoteUser(
              user.uid
            );

            if (
              activeSpeakerUid ===
              user.uid
            ) {
              setActiveSpeakerUid(
                null
              );
            }
          }
        );

        client.on(
          "user-joined",
          (user) => {
            setRemoteUsers(
              (prev) => {
                if (
                  prev.some(
                    (item) =>
                      item.uid ===
                      user.uid
                  )
                ) {
                  return prev;
                }

                return [
                  ...prev,
                  {
                    ...user,
                    videoTrack:
                      null,
                    audioTrack:
                      null,
                    hasVideoOff:
                      true,
                  },
                ];
              }
            );
          }
        );

        /*
         * Active speaker.
         */
        client.enableAudioVolumeIndicator();

        client.on(
          "volume-indicator",
          (volumes) => {
            if (
              !volumes ||
              !volumes.length
            ) {
              return;
            }

            let loudest =
              volumes[0];

            for (
              const volume of volumes
            ) {
              if (
                volume.level >
                loudest.level
              ) {
                loudest =
                  volume;
              }
            }

            if (
              loudest &&
              loudest.level > 5
            ) {
              setActiveSpeakerUid(
                loudest.uid
              );
            }
          }
        );

        client.on(
          "connection-state-change",
          (curState) => {
            if (
              cancelled ||
              !mountedRef.current
            ) {
              return;
            }

            if (
              curState ===
              "CONNECTED"
            ) {
              setConnectionStatus(
                "Connected"
              );
            } else if (
              curState ===
              "CONNECTING"
            ) {
              setConnectionStatus(
                "Connecting..."
              );
            } else if (
              curState ===
              "RECONNECTING"
            ) {
              setConnectionStatus(
                "Reconnecting..."
              );
            } else if (
              curState ===
              "DISCONNECTED"
            ) {
              setConnectionStatus(
                "Disconnected"
              );
            }
          }
        );

        /*
         * JOIN CHANNEL.
         */
        await client.join(
          appId,
          channelName,
          token,
          uid
        );

        if (
          cancelled ||
          !mountedRef.current
        ) {
          return;
        }

        /*
         * Microphone is created immediately.
         *
         * Camera is NOT automatically created for
         * voice calls.
         *
         * For video calls, create camera immediately.
         */
        try {
          const audioTrack =
            await AgoraRTC.createMicrophoneAudioTrack();

          if (
            cancelled ||
            !mountedRef.current
          ) {
            audioTrack.stop();
            audioTrack.close();
            return;
          }

          localTracksRef.current.audio =
            audioTrack;

          await client.publish(
            audioTrack
          );
        } catch (audioError) {
          console.error(
            "Microphone initialization failed:",
            audioError
          );
        }

        /*
         * VIDEO CALL:
         *
         * Automatically turn camera on.
         *
         * VOICE CALL:
         *
         * Camera remains off until the user
         * presses the camera button.
         */
        if (
          type === "video"
        ) {
          try {
            await createAndPublishCamera();
          } catch (cameraError) {
            console.error(
              "Initial camera failed:",
              cameraError
            );

            if (
              mountedRef.current
            ) {
              setIsCameraOff(
                true
              );
            }
          }
        } else {
          setIsCameraOff(true);
        }

        if (
          mountedRef.current
        ) {
          setConnectionStatus(
            "Connected"
          );
        }
      } catch (err) {
        if (cancelled) {
          return;
        }

        console.error(
          "Agora initialization failed:",
          err
        );

        setConnectionStatus(
          err?.message ||
            "Connection failed"
        );
      }
    };

    startAgora();

    return () => {
      cancelled = true;
    };
  }, [
    channelName,
    initialToken,
    initialUid,
    type,
    createAndPublishCamera,
    updateRemoteUser,
    removeRemoteUser,
  ]);

  /* =========================================================
     CLEANUP
     
     Leave Agora properly when modal closes/unmounts.
  ========================================================= */

  const cleanupAgora =
    useCallback(async () => {
      if (closingRef.current) {
        return;
      }

      closingRef.current = true;

      const client =
        clientRef.current;

      /*
       * Stop/close local tracks.
       */
      const tracks =
        localTracksRef.current;

      for (
        const key of [
          "audio",
          "video",
          "screen",
        ]
      ) {
        const track =
          tracks[key];

        if (!track) {
          continue;
        }

        try {
          if (
            client
              ?.localTracks
              ?.includes(track)
          ) {
            await client.unpublish(
              track
            );
          }
        } catch {}

        try {
          track.stop();
        } catch {}

        try {
          track.close();
        } catch {}

        tracks[key] =
          null;
      }

      /*
       * Leave channel.
       */
      if (client) {
        try {
          client.removeAllListeners();
        } catch {}

        try {
          await client.leave();
        } catch {}
      }

      clientRef.current =
        null;

      localUidRef.current =
        null;
    }, []);

  /* =========================================================
     END CALL
  ========================================================= */

  const handleClose =
    useCallback(async () => {
      await cleanupAgora();

      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {}
      }

      onClose?.();
    }, [
      cleanupAgora,
      onClose,
    ]);

  /*
   * Cleanup if component is destroyed without
   * handleClose being called.
   */
  useEffect(() => {
    return () => {
      cleanupAgora();
    };
  }, [cleanupAgora]);

  /* =========================================================
     ACTIVE REMOTE USER
  ========================================================= */

  const activeRemoteUser =
    useMemo(() => {
      if (
        !activeSpeakerUid
      ) {
        return null;
      }

      return remoteUsers.find(
        (user) =>
          user.uid ===
          activeSpeakerUid
      );
    }, [
      remoteUsers,
      activeSpeakerUid,
    ]);

  const participantCount =
    remoteUsers.length + 1;

  const displayRemoteUser =
    activeRemoteUser ||
    remoteUsers[0] ||
    null;

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div className="fixed inset-0 z-[9999] bg-black text-white overflow-hidden">
      <style>{`
        @keyframes mintzaReaction {
          0% {
            opacity: 0;
            transform: translateY(20px) scale(.5);
          }

          15% {
            opacity: 1;
            transform: translateY(0) scale(1.15);
          }

          100% {
            opacity: 0;
            transform: translateY(-260px) scale(1);
          }
        }

        .mintza-reaction {
          animation:
            mintzaReaction
            3s
            cubic-bezier(.2,.8,.2,1)
            forwards;
        }

        @keyframes mintzaPulse {
          0%,100% {
            opacity: .45;
            transform: scale(.95);
          }

          50% {
            opacity: 1;
            transform: scale(1);
          }
        }

        .mintza-speaking {
          animation:
            mintzaPulse
            1.5s
            infinite;
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }

        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {/* =====================================================
          VIDEO AREA
      ===================================================== */}

      <div className="absolute inset-0">
        {isGroup &&
        remoteUsers.length > 1 ? (
          <div className="w-full h-full bg-neutral-950 grid grid-cols-2 gap-1 p-1">
            {remoteUsers.map(
              (user) => (
                <RemoteVideo
                  key={user.uid}
                  user={user}
                  active={
                    activeSpeakerUid ===
                    user.uid
                  }
                />
              )
            )}

            <div className="relative overflow-hidden bg-neutral-900">
              {!isCameraOff &&
              localTracksRef.current
                .video ? (
                <div
                  ref={
                    localVideoRef
                  }
                  className="absolute inset-0 w-full h-full"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Avatar
                    name="You"
                    size="lg"
                  />
                </div>
              )}

              <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-black/60 text-xs">
                You
              </div>
            </div>
          </div>
        ) : (
          <MainStage
            user={
              displayRemoteUser
            }
            isLocal={
              !remoteUsers.length
            }
            localVideoRef={
              localVideoRef
            }
            cameraOff={
              isCameraOff
            }
            name={
              callingUser
            }
          />
        )}
      </div>

      {/* =====================================================
          TOP GRADIENT
      ===================================================== */}

      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/80 via-black/30 to-transparent pointer-events-none" />

      {/* =====================================================
          HEADER
      ===================================================== */}

      <header className="absolute top-0 left-0 right-0 z-50 p-4 sm:p-5 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Avatar
            name={callingUser}
            size="sm"
          />

          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-sm sm:text-base">
                {callingUser ||
                  "MintZa Call"}
              </h2>

              {isGroup && (
                <span className="px-2 py-0.5 rounded-full bg-red-500 text-[10px] font-bold">
                  LIVE
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-0.5 text-xs text-white/60">
              <span
                className={`
                  w-2 h-2 rounded-full
                  ${
                    connectionStatus ===
                    "Connected"
                      ? "bg-green-400"
                      : "bg-yellow-400"
                  }
                `}
              />

              <span>
                {connectionStatus ===
                "Connected"
                  ? formatTime(
                      seconds
                    )
                  : connectionStatus}
              </span>

              {isGroup && (
                <>
                  <span>
                    •
                  </span>

                  <Users
                    size={12}
                  />

                  <span>
                    {
                      participantCount
                    }
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setShowChat(
                (v) => !v
              )
            }
            className={`
              w-10
              h-10
              rounded-full
              flex
              items-center
              justify-center
              backdrop-blur-xl
              border
              border-white/10
              transition
              ${
                showChat
                  ? "bg-white text-black"
                  : "bg-black/40 text-white"
              }
            `}
            title="Open chat"
          >
            <MessageCircle
              size={19}
            />
          </button>

          {isGroup && (
            <button
              type="button"
              onClick={() =>
                setShowParticipants(
                  (v) => !v
                )
              }
              className={`
                w-10
                h-10
                rounded-full
                flex
                items-center
                justify-center
                backdrop-blur-xl
                border
                border-white/10
                ${
                  showParticipants
                    ? "bg-white text-black"
                    : "bg-black/40 text-white"
                }
              `}
              title="Participants"
            >
              <Users
                size={19}
              />
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setShowMore(
                (v) => !v
              )
            }
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-xl border border-white/10 flex items-center justify-center"
          >
            <MoreHorizontal
              size={20}
            />
          </button>
        </div>
      </header>

      {/* =====================================================
          MORE MENU
      ===================================================== */}

      {showMore && (
        <div className="absolute right-4 top-20 z-[100] w-52 rounded-2xl bg-neutral-900/95 backdrop-blur-2xl border border-white/10 shadow-2xl overflow-hidden">
          <button
            type="button"
            onClick={
              toggleFullscreen
            }
            className="w-full px-4 py-3 flex items-center gap-3 text-sm hover:bg-white/10"
          >
            {isFullscreen ? (
              <Minimize
                size={18}
              />
            ) : (
              <Maximize
                size={18}
              />
            )}

            {isFullscreen
              ? "Exit fullscreen"
              : "Fullscreen"}
          </button>

          <button
            type="button"
            className="w-full px-4 py-3 flex items-center gap-3 text-sm hover:bg-white/10"
          >
            <UserPlus
              size={18}
            />

            Invite people
          </button>

          <button
            type="button"
            className="w-full px-4 py-3 flex items-center gap-3 text-sm hover:bg-white/10"
          >
            <Volume2
              size={18}
            />

            Speaker
          </button>
        </div>
      )}

      {/* =====================================================
          GROUP PARTICIPANTS
      ===================================================== */}

      {isGroup &&
        showParticipants && (
          <div className="absolute top-20 left-0 right-0 z-40 px-4">
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {remoteUsers.map(
                (user) => (
                  <ParticipantTile
                    key={
                      user.uid
                    }
                    user={user}
                    active={
                      activeSpeakerUid ===
                      user.uid
                    }
                    onClick={() =>
                      setActiveSpeakerUid(
                        user.uid
                      )
                    }
                  />
                )
              )}

              <div className="w-24 h-32 sm:w-28 sm:h-36 shrink-0 rounded-2xl bg-black/50 border border-white/10 flex flex-col items-center justify-center gap-2">
                <Avatar
                  name="You"
                  size="md"
                />

                <span className="text-[11px]">
                  You
                </span>
              </div>
            </div>
          </div>
        )}

      {/* =====================================================
          REACTIONS
      ===================================================== */}

      <div className="absolute inset-0 pointer-events-none z-[80] overflow-hidden">
        {reactions.map(
          (reaction) => (
            <div
              key={
                reaction.id
              }
              className="mintza-reaction absolute bottom-32 text-5xl sm:text-6xl"
              style={{
                left: `${reaction.left}%`,
              }}
            >
              {
                reaction.emoji
              }
            </div>
          )
        )}
      </div>

      {/* =====================================================
          CHAT PANEL
      ===================================================== */}

      {showChat && (
        <div className="absolute right-0 top-0 bottom-0 z-[90] w-full sm:w-80 bg-black/85 backdrop-blur-2xl border-l border-white/10 flex flex-col">
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <div>
              <h3 className="font-semibold">
                Chat
              </h3>

              <p className="text-xs text-white/40">
                Messages go to your normal chat
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setShowChat(
                  false
                )
              }
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
            >
              <X
                size={18}
              />
            </button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <MessageCircle
              size={42}
              className="text-white/20 mb-4"
            />

            <p className="text-sm font-medium text-white/70">
              Chat with{" "}
              {callingUser ||
                "the other person"}
            </p>

            <p className="text-xs text-white/40 mt-2">
              Messages sent here appear in your normal MintZa chat.
            </p>
          </div>

          <div className="p-3 border-t border-white/10">
            {messageStatus && (
              <div className="text-center text-[11px] text-white/40 mb-2">
                {messageStatus}
              </div>
            )}

            <div className="flex items-center gap-2 bg-white/10 rounded-full px-3 py-2">
              <input
                value={message}
                onChange={(e) =>
                  setMessage(
                    e.target.value
                  )
                }
                onKeyDown={(e) => {
                  if (
                    e.key ===
                    "Enter"
                  ) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Message..."
                className="flex-1 min-w-0 bg-transparent outline-none text-sm text-white placeholder:text-white/30"
              />

              <button
                type="button"
                onClick={() =>
                  addReaction(
                    "❤️"
                  )
                }
                className="text-white/60 hover:text-white"
                title="React"
              >
                <Smile
                  size={19}
                />
              </button>

              <button
                type="button"
                onClick={
                  sendMessage
                }
                disabled={
                  !message.trim()
                }
                className="w-8 h-8 shrink-0 rounded-full bg-white text-black flex items-center justify-center disabled:opacity-30"
                title="Send"
              >
                <Send
                  size={15}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================
          BOTTOM GRADIENT
      ===================================================== */}

      <div className="absolute bottom-0 left-0 right-0 h-52 bg-gradient-to-t from-black via-black/60 to-transparent pointer-events-none z-20" />

      {/* =====================================================
          CONTROLS
      ===================================================== */}

      <div className="absolute bottom-0 left-0 right-0 z-50 pb-5 sm:pb-7 px-4">
        <div className="max-w-2xl mx-auto">

          {/* REACTIONS */}

          <div className="flex justify-center gap-2 mb-4">
            {[
              "❤️",
              "😂",
              "🔥",
              "👏",
              "😍",
            ].map(
              (emoji) => (
                <button
                  key={
                    emoji
                  }
                  type="button"
                  onClick={() =>
                    addReaction(
                      emoji
                    )
                  }
                  className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-xl border border-white/10 flex items-center justify-center text-xl hover:scale-110 transition active:scale-95"
                >
                  {
                    emoji
                  }
                </button>
              )
            )}
          </div>

          {/* MAIN CONTROLS */}

          <div className="flex items-center justify-center gap-3 sm:gap-4">

            {/* MUTE */}

            <button
              type="button"
              onClick={
                toggleMute
              }
              className={`
                w-12
                h-12
                sm:w-14
                sm:h-14
                rounded-full
                flex
                items-center
                justify-center
                transition
                border
                ${
                  isMuted
                    ? "bg-white text-black border-white"
                    : "bg-white/15 text-white border-white/10 backdrop-blur-xl"
                }
              `}
              title={
                isMuted
                  ? "Unmute"
                  : "Mute"
              }
            >
              {isMuted ? (
                <MicOff
                  size={21}
                />
              ) : (
                <Mic
                  size={21}
                />
              )}
            </button>

            {/* CAMERA */}

            <button
              type="button"
              onClick={
                toggleCamera
              }
              disabled={
                connectionStatus !==
                "Connected"
              }
              className={`
                w-12
                h-12
                sm:w-14
                sm:h-14
                rounded-full
                flex
                items-center
                justify-center
                transition
                border
                disabled:opacity-40
                ${
                  isCameraOff
                    ? "bg-white text-black border-white"
                    : "bg-white/15 text-white border-white/10 backdrop-blur-xl"
                }
              `}
              title={
                isCameraOff
                  ? "Turn camera on"
                  : "Turn camera off"
              }
            >
              {isCameraOff ? (
                <VideoOff
                  size={21}
                />
              ) : (
                <Video
                  size={21}
                />
              )}
            </button>

            {/* SCREEN SHARE */}

            <button
              type="button"
              onClick={
                toggleScreenShare
              }
              disabled={
                connectionStatus !==
                "Connected"
              }
              className={`
                hidden sm:flex
                w-12
                h-12
                sm:w-14
                sm:h-14
                rounded-full
                items-center
                justify-center
                transition
                border
                disabled:opacity-40
                ${
                  isSharing
                    ? "bg-blue-500 border-blue-400"
                    : "bg-white/15 border-white/10 backdrop-blur-xl"
                }
              `}
              title={
                isSharing
                  ? "Stop sharing"
                  : "Share screen"
              }
            >
              <MonitorUp
                size={21}
              />
            </button>

            {/* END CALL */}

            <button
              type="button"
              onClick={
                handleClose
              }
              className="
                w-16
                h-14
                sm:w-20
                sm:h-16
                rounded-full
                bg-red-500
                hover:bg-red-600
                active:scale-95
                flex
                items-center
                justify-center
                shadow-xl
                shadow-red-500/30
                transition
              "
              title="End call"
            >
              <PhoneOff
                size={24}
              />
            </button>

            {/* REACTION */}

            <button
              type="button"
              onClick={() =>
                addReaction(
                  "❤️"
                )
              }
              className="
                w-12
                h-12
                sm:w-14
                sm:h-14
                rounded-full
                bg-gradient-to-br
                from-pink-500
                to-red-500
                flex
                items-center
                justify-center
                shadow-lg
                shadow-pink-500/30
                transition
                hover:scale-105
                active:scale-95
              "
              title="Send reaction"
            >
              <Heart
                size={22}
                fill="white"
              />
            </button>
          </div>

          {/* STATUS */}

          <div className="text-center mt-3">
            <span className="text-[11px] text-white/40">
              {connectionStatus ===
              "Connected"
                ? isSharing
                  ? "You are sharing your screen"
                  : isCameraOff
                  ? isMuted
                    ? "Microphone muted"
                    : "Connected securely"
                  : isMuted
                  ? "Camera on • Microphone muted"
                  : "Camera on • Connected securely"
                : connectionStatus}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CallModal;
