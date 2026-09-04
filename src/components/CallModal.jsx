import React, { useState, useEffect, useRef } from "react";
import { getAgoraToken } from "../utils/api";
import AgoraRTC from "agora-rtc-sdk-ng";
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
} from "lucide-react";
/* ---------------- Helper ---------------- */
const formatTime = (sec) => {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
};
/* ---------------- Main Stage ---------------- */
const MainStage = ({ user, isLocal = false }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || !user?.videoTrack) return;
    try {
      user.videoTrack.play(ref.current);
    } catch (err) {
      console.error("Failed to play remote video:", err);
    }
    return () => {
      try {
        user.videoTrack?.stop();
      } catch (err) {}
    };
  }, [user?.videoTrack]);
  if (!user) {
    return (
      <div className="w-full h-full bg-gray-900 flex items-center justify-center text-white/30">
        <Users size={48} />
        <p className="ml-2">Waiting for speaker...</p>
      </div>
    );
  }
  return (
    <div className="relative w-full h-full bg-gray-900">
      <div
        ref={ref}
        className="w-full h-full"
      />
      {(!user.videoTrack || user.hasVideoOff) && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-800 to-black">
          <div className="w-32 h-32 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-5xl text-white shadow-2xl border-4 border-white/10">
            {String(user.uid).slice(-2)}
          </div>
        </div>
      )}
      <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md text-white px-3 py-1 rounded-full text-sm">
        {isLocal && (
          <span className="text-xs bg-blue-500 px-1 rounded mr-2">
            You
          </span>
        )}
        User {user.uid}
      </div>
    </div>
  );
};
/* ---------------- Call Modal ---------------- */
const CallModal = ({
  type,
  channelName,
  callingUser,
  onClose,
  isGroup = false,
  initialToken = null,
}) => {
  const localUidRef = useRef(null);
  const clientRef = useRef(null);
  const localTracksRef = useRef({
    audio: null,
    video: null,
    screen: null,
  });
  const localVideoRef = useRef(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [connectionStatus, setConnectionStatus] =
    useState("Connecting...");
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [seconds, setSeconds] = useState(0);
  const [activeSpeakerUid, setActiveSpeakerUid] =
    useState(null);
  const [volumeLevels, setVolumeLevels] =
    useState({});
  const [reactions, setReactions] =
    useState([]);
  /* =====================================================
     TIMER
  ===================================================== */
  useEffect(() => {
    if (connectionStatus !== "Connected") return;
    const interval = setInterval(() => {
      setSeconds((value) => value + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [connectionStatus]);
  /* =====================================================
     INITIALIZE AGORA
  ===================================================== */
/* ---------------- Init Call ---------------- */
useEffect(() => {
  if (!channelName) {
    setConnectionStatus("No channel");
    return;
  }

  let mounted = true;
  let client = null;

  const initCall = async () => {
    try {
      setConnectionStatus("Connecting...");

      console.log("=================================");
      console.log("🎥 AGORA CALL INITIALIZING");
      console.log("Channel:", channelName);
      console.log("Type:", type);
      console.log("Group:", isGroup);
      console.log("=================================");

      let token;
      let appId;
      let uid;

      /* =================================================
         GET AGORA TOKEN FROM BACKEND
      ================================================= */

      if (initialToken) {
        console.log("Using initial Agora token");

        token = initialToken;
        appId = process.env.REACT_APP_AGORA_APP_ID;

        uid = localUidRef.current;

        if (!uid) {
          throw new Error(
            "initialToken was supplied but no local UID exists"
          );
        }
      } else {
        console.log(
          "📡 Calling backend for Agora token..."
        );

        const tokenData =
          await getAgoraToken(channelName);

        console.log(
          "✅ Backend returned Agora credentials:",
          {
            appId: tokenData.appId,
            uid: tokenData.uid,
            channelName: tokenData.channelName,
            expiresIn: tokenData.expiresIn,
            hasToken: !!tokenData.token,
          }
        );

        token = tokenData.token;
        appId = tokenData.appId;
        uid = tokenData.uid;
      }

      /* =================================================
         VALIDATE CREDENTIALS
      ================================================= */

      if (!uid) {
        throw new Error(
          "Agora UID missing"
        );
      }

      if (!appId) {
        throw new Error(
          "Agora App ID missing"
        );
      }

      if (!token) {
        throw new Error(
          "Agora token missing"
        );
      }

      localUidRef.current = uid;

      if (!mounted) return;

      /* =================================================
         CREATE AGORA CLIENT
      ================================================= */

      console.log(
        "🚀 Creating Agora client..."
      );

      client = AgoraRTC.createClient({
        mode: "rtc",
        codec: "vp8",
      });

      clientRef.current = client;

      /* =================================================
         VOLUME INDICATOR
      ================================================= */

      try {
        client.enableAudioVolumeIndicator();

        console.log(
          "✅ Volume indicator enabled"
        );
      } catch (err) {
        console.warn(
          "Volume indicator unavailable:",
          err
        );
      }

      /* =================================================
         REMOTE USER PUBLISHED
      ================================================= */

      client.on(
        "user-published",
        async (user, mediaType) => {
          if (!mounted) return;

          try {
            console.log(
              "📡 Remote user published:",
              user.uid,
              mediaType
            );

            await client.subscribe(
              user,
              mediaType
            );

            if (!mounted) return;

            setRemoteUsers((prev) => {
              const existing =
                prev.find(
                  (item) =>
                    item.uid ===
                    user.uid
                );

              if (existing) {
                return prev.map(
                  (item) =>
                    item.uid ===
                    user.uid
                      ? {
                          ...item,
                          ...user,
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
                user,
              ];
            });

            /* Remote audio */

            if (
              mediaType === "audio" &&
              user.audioTrack
            ) {
              try {
                user.audioTrack.play();

                console.log(
                  "🔊 Remote audio playing:",
                  user.uid
                );
              } catch (err) {
                console.error(
                  "Remote audio playback failed:",
                  err
                );
              }
            }

            /* Initial group speaker */

            if (
              mediaType === "video" &&
              isGroup
            ) {
              setActiveSpeakerUid(
                (current) =>
                  current ??
                  user.uid
              );
            }
          } catch (err) {
            console.error(
              "Failed to subscribe to remote user:",
              err
            );
          }
        }
      );

      /* =================================================
         REMOTE USER UNPUBLISHED
      ================================================= */

      client.on(
        "user-unpublished",
        (user, mediaType) => {
          if (!mounted) return;

          console.log(
            "📴 Remote user unpublished:",
            user.uid,
            mediaType
          );

          if (
            mediaType === "video"
          ) {
            setRemoteUsers(
              (prev) =>
                prev.map(
                  (item) =>
                    item.uid ===
                    user.uid
                      ? {
                          ...item,
                          hasVideoOff:
                            true,
                          videoTrack:
                            null,
                        }
                      : item
                )
            );
          }
        }
      );

      /* =================================================
         REMOTE USER LEFT
      ================================================= */

      client.on(
        "user-left",
        (user) => {
          if (!mounted) return;

          console.log(
            "👋 Remote user left:",
            user.uid
          );

          setRemoteUsers(
            (prev) =>
              prev.filter(
                (item) =>
                  item.uid !==
                  user.uid
              )
          );

          setVolumeLevels(
            (prev) => {
              const next = {
                ...prev,
              };

              delete next[
                user.uid
              ];

              return next;
            }
          );

          setActiveSpeakerUid(
            (current) =>
              current ===
              user.uid
                ? null
                : current
          );
        }
      );

      /* =================================================
         VOLUME INDICATOR EVENT
      ================================================= */

      client.on(
        "volume-indicator",
        (volumes) => {
          if (!mounted) return;

          const levels = {};

          let loudestUid = null;
          let maxVolume = 0;

          volumes.forEach(
            (volume) => {
              levels[
                volume.uid
              ] = volume.level;

              if (
                volume.level >
                  maxVolume &&
                volume.level > 5
              ) {
                maxVolume =
                  volume.level;

                loudestUid =
                  volume.uid;
              }
            }
          );

          setVolumeLevels(
            levels
          );

          if (
            loudestUid &&
            loudestUid !==
              localUidRef.current
          ) {
            setActiveSpeakerUid(
              loudestUid
            );
          }
        }
      );

      /* =================================================
         JOIN AGORA
      ================================================= */

      setConnectionStatus(
        "Joining call..."
      );

      console.log(
        "🚪 Joining Agora:",
        {
          appId,
          channelName,
          uid,
          hasToken: !!token,
        }
      );

      await client.join(
        appId,
        channelName,
        token,
        uid
      );

      if (!mounted) return;

      console.log(
        "✅ Agora joined successfully"
      );

      /* =================================================
         MICROPHONE
      ================================================= */

      setConnectionStatus(
        "Requesting microphone..."
      );

      console.log(
        "🎤 Requesting microphone permission..."
      );

      const audioTrack =
        await AgoraRTC.createMicrophoneAudioTrack();

      localTracksRef.current.audio =
        audioTrack;

      console.log(
        "✅ Microphone permission granted"
      );

      /* =================================================
         CAMERA
      ================================================= */

      let videoTrack = null;

      if (type === "video") {
        setConnectionStatus(
          "Requesting camera..."
        );

        console.log(
          "📷 Requesting camera permission..."
        );

        videoTrack =
          await AgoraRTC.createCameraVideoTrack();

        localTracksRef.current.video =
          videoTrack;

        console.log(
          "✅ Camera permission granted"
        );
      }

      /* =================================================
         PUBLISH LOCAL TRACKS
      ================================================= */

      const tracksToPublish = [
        audioTrack,
      ];

      if (videoTrack) {
        tracksToPublish.push(
          videoTrack
        );
      }

      console.log(
        "📡 Publishing local tracks..."
      );

      await client.publish(
        tracksToPublish
      );

      console.log(
        "✅ Local tracks published"
      );

      if (!mounted) return;

      /* =================================================
         PLAY LOCAL VIDEO
      ================================================= */

      if (
        videoTrack &&
        localVideoRef.current
      ) {
        videoTrack.play(
          localVideoRef.current
        );

        console.log(
          "▶️ Local video playing"
        );
      }

      setConnectionStatus(
        "Connected"
      );

      console.log(
        "🎉 AGORA CALL CONNECTED",
        {
          channelName,
          uid,
          type,
          isGroup,
        }
      );
    } catch (err) {
      console.error(
        "❌ AGORA CALL INITIALIZATION FAILED:",
        err
      );

      if (!mounted) return;

      setConnectionStatus(
        err?.message ||
          "Failed"
      );
    }
  };

  /* =================================================
     START CALL
  ================================================= */

  initCall();

  /* =================================================
     CLEANUP
  ================================================= */

  return () => {
    mounted = false;

    const cleanup = async () => {
      try {
        console.log(
          "🧹 Cleaning up Agora call..."
        );

        const tracks =
          localTracksRef.current;

        /* Screen */

        if (tracks.screen) {
          try {
            await clientRef.current?.unpublish(
              tracks.screen
            );
          } catch (e) {}

          tracks.screen.stop();
          tracks.screen.close();

          tracks.screen = null;
        }

        /* Camera */

        if (tracks.video) {
          tracks.video.stop();
          tracks.video.close();

          tracks.video = null;
        }

        /* Microphone */

        if (tracks.audio) {
          tracks.audio.stop();
          tracks.audio.close();

          tracks.audio = null;
        }

        /* Agora client */

        if (clientRef.current) {
          try {
            clientRef.current.removeAllListeners();
          } catch (e) {}

          try {
            await clientRef.current.leave();
          } catch (e) {
            console.warn(
              "Agora leave warning:",
              e
            );
          }

          clientRef.current = null;
        }

        console.log(
          "✅ Agora cleanup complete"
        );
      } catch (err) {
        console.error(
          "❌ Agora cleanup error:",
          err
        );
      }
    };

    cleanup();
  };
}, [
  channelName,
  type,
  isGroup,
  initialToken,
]);
        /* =================================================
           REQUEST MICROPHONE
        ================================================= */
        setConnectionStatus(
          "Requesting microphone..."
        );
        console.log(
          "Requesting microphone permission..."
        );
        let audioTrack;
        try {
          audioTrack =
            await AgoraRTC.createMicrophoneAudioTrack(
              {
                encoderConfig:
                  "music_standard",
              }
            );
          localTracksRef.current.audio =
            audioTrack;
          console.log(
            "Microphone permission granted"
          );
        } catch (err) {
          console.error(
            "MICROPHONE ERROR:",
            err
          );
          if (
            err?.name ===
            "NotAllowedError"
          ) {
            throw new Error(
              "Microphone permission was denied. Please allow microphone access in your browser settings."
            );
          }
          if (
            err?.name ===
            "NotFoundError"
          ) {
            throw new Error(
              "No microphone was found."
            );
          }
          if (
            err?.name ===
            "NotReadableError"
          ) {
            throw new Error(
              "Microphone is already being used by another application."
            );
          }
          throw err;
        }
        /* =================================================
           REQUEST CAMERA
        ================================================= */
        let videoTrack = null;
        if (type === "video") {
          setConnectionStatus(
            "Requesting camera..."
          );
          console.log(
            "Requesting camera permission..."
          );
          try {
            videoTrack =
              await AgoraRTC.createCameraVideoTrack(
                {
                  encoderConfig:
                    "720p_2",
                }
              );
            localTracksRef.current.video =
              videoTrack;
            console.log(
              "Camera permission granted"
            );
          } catch (err) {
            console.error(
              "CAMERA ERROR:",
              err
            );
            if (
              err?.name ===
              "NotAllowedError"
            ) {
              throw new Error(
                "Camera permission was denied. Please allow camera access in your browser settings."
              );
            }
            if (
              err?.name ===
              "NotFoundError"
            ) {
              throw new Error(
                "No camera was found."
              );
            }
            if (
              err?.name ===
              "NotReadableError"
            ) {
              throw new Error(
                "Camera is already being used by another application."
              );
            }
            throw err;
          }
        }
        /* =================================================
           PUBLISH
        ================================================= */
        const tracks = [
          audioTrack,
        ];
        if (videoTrack) {
          tracks.push(
            videoTrack
          );
        }
        setConnectionStatus(
          "Starting media..."
        );
        await client.publish(
          tracks
        );
        console.log(
          "Agora tracks published:",
          {
            audio: Boolean(
              audioTrack
            ),
            video: Boolean(
              videoTrack
            ),
          }
        );
        /* =================================================
           PLAY LOCAL VIDEO
        ================================================= */
        if (
          videoTrack &&
          localVideoRef.current
        ) {
          videoTrack.play(
            localVideoRef.current
          );
        }
        if (!mounted) return;
        setConnectionStatus(
          "Connected"
        );
        console.log(
          "Agora call connected successfully:",
          {
            channelName,
            uid,
            type,
            isGroup,
          }
        );
      } catch (err) {
        console.error(
          "Agora call initialization failed:",
          err
        );
        if (!mounted) return;
        setConnectionStatus(
          err?.message ||
            "Call failed"
        );
      }
    };
    initCall();
    /* =====================================================
       CLEANUP
    ===================================================== */
    return () => {
      mounted = false;
      const cleanup =
        async () => {
          try {
            const client =
              clientRef.current;
            if (client) {
              try {
                client.removeAllListeners();
              } catch (err) {}
              try {
                if (
                  localTracksRef
                    .current
                    .screen
                ) {
                  await client.unpublish(
                    localTracksRef
                      .current
                      .screen
                  );
                }
              } catch (err) {}
              try {
                if (
                  localTracksRef
                    .current
                    .video
                ) {
                  await client.unpublish(
                    localTracksRef
                      .current
                      .video
                  );
                }
              } catch (err) {}
              try {
                if (
                  localTracksRef
                    .current
                    .audio
                ) {
                  await client.unpublish(
                    localTracksRef
                      .current
                      .audio
                  );
                }
              } catch (err) {}
            }
            const tracks =
              localTracksRef.current;
            if (tracks.screen) {
              try {
                tracks.screen.stop();
                tracks.screen.close();
              } catch (err) {}
              tracks.screen =
                null;
            }
            if (tracks.video) {
              try {
                tracks.video.stop();
                tracks.video.close();
              } catch (err) {}
              tracks.video =
                null;
            }
            if (tracks.audio) {
              try {
                tracks.audio.stop();
                tracks.audio.close();
              } catch (err) {}
              tracks.audio =
                null;
            }
            if (client) {
              try {
                await client.leave();
              } catch (err) {
                console.warn(
                  "Agora leave warning:",
                  err
                );
              }
            }
            clientRef.current =
              null;
          } catch (err) {
            console.error(
              "Agora cleanup error:",
              err
            );
          }
        };
      cleanup();
    };
  }, [
    channelName,
    type,
    isGroup,
    initialToken,
  ]);
  /* =====================================================
     MUTE
  ===================================================== */
  const toggleMute =
    async () => {
      const track =
        localTracksRef
          .current.audio;
      if (!track) return;
      const next =
        !isMuted;
      try {
        await track.setEnabled(
          !next
        );
        setIsMuted(next);
      } catch (err) {
        console.error(
          "Microphone toggle failed:",
          err
        );
      }
    };
  /* =====================================================
     CAMERA
  ===================================================== */
  const toggleCamera =
    async () => {
      const track =
        localTracksRef
          .current.video;
      if (!track) return;
      const next =
        !isCameraOff;
      try {
        await track.setEnabled(
          !next
        );
        setIsCameraOff(
          next
        );
      } catch (err) {
        console.error(
          "Camera toggle failed:",
          err
        );
      }
    };
  /* =====================================================
     SCREEN SHARE
  ===================================================== */
  const toggleScreenShare =
    async () => {
      const client =
        clientRef.current;
      if (!client) return;
      if (isSharing) {
        try {
          const screenTrack =
            localTracksRef
              .current.screen;
          if (screenTrack) {
            try {
              await client.unpublish(
                screenTrack
              );
            } catch (err) {}
            screenTrack.stop();
            screenTrack.close();
            localTracksRef.current.screen =
              null;
          }
          if (
            localTracksRef
              .current
              .video &&
            !isCameraOff
          ) {
            await client.publish(
              localTracksRef
                .current.video
            );
            if (
              localVideoRef.current
            ) {
              localTracksRef
                .current
                .video.play(
                  localVideoRef.current
                );
            }
          }
          setIsSharing(
            false
          );
        } catch (err) {
          console.error(
            "Failed to stop screen sharing:",
            err
          );
          setIsSharing(
            false
          );
        }
        return;
      }
      try {
        const screenTrack =
          await AgoraRTC.createScreenVideoTrack();
        localTracksRef.current.screen =
          screenTrack;
        if (
          localTracksRef
            .current
            .video
        ) {
          try {
            await client.unpublish(
              localTracksRef
                .current.video
            );
          } catch (err) {}
        }
        await client.publish(
          screenTrack
        );
        if (
          localVideoRef.current
        ) {
          screenTrack.play(
            localVideoRef.current
          );
        }
        setIsSharing(
          true
        );
        screenTrack.on(
          "track-ended",
          async () => {
            try {
              if (
                clientRef.current &&
                localTracksRef
                  .current
                  .screen
              ) {
                try {
                  await clientRef.current.unpublish(
                    localTracksRef
                      .current
                      .screen
                  );
                } catch (err) {}
                localTracksRef
                  .current
                  .screen
                  .stop();
                localTracksRef
                  .current
                  .screen
                  .close();
                localTracksRef.current.screen =
                  null;
              }
              if (
                localTracksRef
                  .current
                  .video &&
                !isCameraOff &&
                clientRef.current
              ) {
                await clientRef.current.publish(
                  localTracksRef
                    .current
                    .video
                );
                if (
                  localVideoRef.current
                ) {
                  localTracksRef
                    .current
                    .video.play(
                      localVideoRef.current
                    );
                }
              }
              setIsSharing(
                false
              );
            } catch (err) {
              console.error(
                "Screen sharing cleanup failed:",
                err
              );
              setIsSharing(
                false
              );
            }
          }
        );
      } catch (err) {
        console.error(
          "Screen sharing failed:",
          err
        );
        setIsSharing(
          false
        );
      }
    };
  /* =====================================================
     REACTION
  ===================================================== */
  const addReaction =
    (emoji) => {
      const id =
        Date.now() +
        Math.random();
      setReactions(
        (prev) => [
          ...prev,
          {
            id,
            emoji,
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
    };
  /* =====================================================
     MAIN SPEAKER
  ===================================================== */
  let mainStageUser =
    null;
  let isLocalUserOnStage =
    false;
  if (isGroup) {
    const localVolume =
      volumeLevels[
        localUidRef.current
      ] || 0;
    if (
      localVolume > 10 &&
      !isMuted
    ) {
      isLocalUserOnStage =
        true;
    } else if (
      activeSpeakerUid
    ) {
      mainStageUser =
        remoteUsers.find(
          (user) =>
            user.uid ===
            activeSpeakerUid
        );
    }
    if (!mainStageUser) {
      mainStageUser =
        remoteUsers[0] ||
        null;
    }
  } else {
    mainStageUser =
      remoteUsers[0] ||
      null;
  }
  /* =====================================================
     UI
  ===================================================== */
  return (
    <div className="fixed inset-0 bg-black z-[50] flex flex-col overflow-hidden">
      <style>{`
        @keyframes floatUp {
          0% {
            transform: translate(-50%, 0) scale(0.5);
            opacity: 0;
          }
          20% {
            opacity: 1;
            transform: translate(-50%, -20px) scale(1.2);
          }
          100% {
            transform: translate(-50%, -200px) scale(1);
            opacity: 0;
          }
        }
        .animate-float-up {
          animation: floatUp 3s ease-out forwards;
        }
      `}</style>
      {/* HEADER */}
      <div className="absolute top-0 left-0 w-full p-4 z-20 bg-gradient-to-b from-black/70 to-transparent flex justify-between items-start pointer-events-none">
        <div>
          <h2 className="font-bold text-white text-lg flex items-center gap-2">
            {callingUser}
            {isGroup && (
              <span className="text-xs bg-red-600 px-2 py-0.5 rounded">
                LIVE
              </span>
            )}
          </h2>
          <p className="text-xs text-white/80">
            {connectionStatus ===
            "Connected"
              ? formatTime(
                  seconds
                )
              : connectionStatus}
            {isGroup &&
              ` • ${
                remoteUsers.length +
                1
              }`}
          </p>
        </div>
        <div className="flex gap-2 pointer-events-auto">
          <button className="p-2 bg-white/20 rounded-full text-white">
            <MessageCircle
              size={20}
            />
          </button>
          {isGroup && (
            <button className="p-2 bg-white/20 rounded-full text-white">
              <Users size={20} />
            </button>
          )}
        </div>
      </div>
      {/* MAIN */}
      <div className="flex-1 flex relative">
        <div className="flex-1 relative bg-gray-900">
          {isLocalUserOnStage ? (
            <div className="w-full h-full relative">
              <div
                ref={
                  localVideoRef
                }
                className="w-full h-full"
              />
              <div className="absolute bottom-4 left-4 bg-black/50 text-white px-2 py-1 rounded">
                You (Speaking)
              </div>
            </div>
          ) : (
            <MainStage
              user={
                mainStageUser
              }
            />
          )}
          {/* REACTIONS */}
          <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
            {reactions.map(
              (reaction) => (
                <div
                  key={
                    reaction.id
                  }
                  className="absolute bottom-24 left-1/2 text-6xl animate-float-up"
                >
                  {
                    reaction.emoji
                  }
                </div>
              )
            )}
          </div>
        </div>
        {/* GROUP SIDEBAR */}
        {isGroup && (
          <div className="hidden md:flex w-64 bg-black/40 backdrop-blur-xl border-l border-white/10 flex-col absolute right-0 top-0 bottom-20 z-10">
            <div className="p-4 border-b border-white/10">
              <h3 className="text-white font-semibold text-sm">
                Participants (
                {
                  remoteUsers.length +
                  1
                }
                )
              </h3>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              <div className="flex items-center gap-3 p-2 rounded-lg bg-white/10">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs">
                  You
                </div>
                <div className="text-white text-sm">
                  You
                </div>
              </div>
              {remoteUsers.map(
                (user) => (
                  <div
                    key={
                      user.uid
                    }
                    className={`flex items-center gap-3 p-2 rounded-lg ${
                      mainStageUser?.uid ===
                      user.uid
                        ? "bg-white/10"
                        : ""
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-white text-sm">
                      {String(
                        user.uid
                      ).slice(
                        -2
                      )}
                    </div>
                    <div className="text-white text-sm">
                      User{" "}
                      {
                        user.uid
                      }
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>
      {/* CONTROLS */}
      <div className="h-20 absolute bottom-0 w-full bg-gradient-to-t from-black via-black/80 to-transparent flex items-center justify-center gap-4 z-40">
        {/* MIC */}
        <button
          onClick={
            toggleMute
          }
          disabled={
            !localTracksRef
              .current
              .audio
          }
          className={`p-3 rounded-full ${
            isMuted
              ? "bg-red-500"
              : "bg-white/20"
          } text-white disabled:opacity-40`}
        >
          {isMuted ? (
            <MicOff size={20} />
          ) : (
            <Mic size={20} />
          )}
        </button>
        {/* CAMERA */}
        {type ===
          "video" && (
          <>
            <button
              onClick={
                toggleCamera
              }
              disabled={
                !localTracksRef
                  .current
                  .video
              }
              className={`p-3 rounded-full ${
                isCameraOff
                  ? "bg-red-500"
                  : "bg-white/20"
              } text-white disabled:opacity-40`}
            >
              {isCameraOff ? (
                <VideoOff
                  size={20}
                />
              ) : (
                <Video
                  size={20}
                />
              )}
            </button>
            {!isGroup && (
              <button
                onClick={
                  toggleScreenShare
                }
                disabled={
                  connectionStatus !==
                  "Connected"
                }
                className={`p-3 rounded-full ${
                  isSharing
                    ? "bg-blue-600"
                    : "bg-white/20"
                } text-white disabled:opacity-40`}
              >
                <MonitorUp
                  size={20}
                />
              </button>
            )}
          </>
        )}
        {/* HANG UP */}
        <button
          onClick={onClose}
          className="p-4 rounded-full bg-red-600 text-white hover:bg-red-700 shadow-lg"
        >
          <PhoneOff size={24} />
        </button>
        {/* REACTION */}
        <button
          onClick={() =>
            addReaction("❤️")
          }
          className="p-3 rounded-full bg-gradient-to-br from-pink-500 to-red-500 text-white shadow-lg"
        >
          <Heart
            size={20}
            fill="white"
          />
        </button>
      </div>
    </div>
  );
};
export default CallModal;
