import React, { useEffect, useRef, useState } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import { getAgoraToken } from "../utils/api";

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

/* =========================================================
   HELPERS
========================================================= */

const formatTime = (sec) => {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
};

/* =========================================================
   MAIN STAGE
========================================================= */

const MainStage = ({ user, isLocal = false }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    if (!videoRef.current || !user?.videoTrack) {
      return;
    }

    try {
      user.videoTrack.play(videoRef.current);
    } catch (err) {
      console.error("Failed to play video:", err);
    }

    return () => {
      try {
        user.videoTrack?.stop();
      } catch (err) {
        console.warn("Video stop warning:", err);
      }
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
        ref={videoRef}
        className="w-full h-full"
      />

      {(!user.videoTrack || user.hasVideoOff) && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-800 to-black">
          <div className="w-32 h-32 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-5xl text-white shadow-2xl border-4 border-white/10">
            {String(user.uid).slice(-2)}
          </div>
        </div>
      )}

      <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md text-white px-3 py-1 rounded-full text-sm flex items-center gap-2">
        {isLocal && (
          <span className="text-xs bg-blue-500 px-1 rounded">
            You
          </span>
        )}

        User {user.uid}
      </div>
    </div>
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

  const [reactions, setReactions] = useState([]);

  /* =========================================================
     TIMER
  ========================================================= */

  useEffect(() => {
    if (connectionStatus !== "Connected") {
      return;
    }

    const interval = setInterval(() => {
      setSeconds((value) => value + 1);
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [connectionStatus]);

  /* =========================================================
     AGORA INITIALIZATION
  ========================================================= */

  useEffect(() => {
    if (!channelName) {
      console.warn("Agora: no channelName supplied");
      setConnectionStatus("No channel");
      return;
    }

    let mounted = true;

    const initCall = async () => {
      let client = null;

      try {
        setConnectionStatus("Connecting...");

        console.log("=================================");
        console.log("🎥 AGORA CALL INITIALIZING");
        console.log("Channel:", channelName);
        console.log("Type:", type);
        console.log("Group:", isGroup);
        console.log("Has initial token:", !!initialToken);
        console.log("=================================");

        /* =====================================================
           GET TOKEN FROM BACKEND
        ===================================================== */

        let token = null;
        let appId = null;
        let uid = null;

        if (initialToken) {
          console.log(
            "🔐 Using initial Agora token"
          );

          token = initialToken;

          appId =
            process.env.REACT_APP_AGORA_APP_ID;

          uid = localUidRef.current;

          if (!uid) {
            throw new Error(
              "initialToken was supplied but no UID exists"
            );
          }
        } else {
          console.log(
            "📡 ABOUT TO CALL BACKEND:"
          );

          console.log(
            "POST:",
            "https://quick-production-b60d.up.railway.app/api/agora/token"
          );

          console.log(
            "Channel:",
            channelName
          );

          /* THIS IS THE BACKEND REQUEST */
          const tokenData =
            await getAgoraToken(channelName);

          console.log(
            "✅ BACKEND REQUEST FINISHED"
          );

          console.log(
            "Backend response:",
            tokenData
          );

          token = tokenData.token;
          appId = tokenData.appId;
          uid = tokenData.uid;
        }

        /* =====================================================
           VALIDATE CREDENTIALS
        ===================================================== */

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

        console.log(
          "Agora credentials ready:",
          {
            appId,
            uid,
            channelName,
            hasToken: !!token,
          }
        );

        if (!mounted) {
          return;
        }

        /* =====================================================
           CREATE AGORA CLIENT
        ===================================================== */

        console.log(
          "🚀 Creating Agora client..."
        );

        client =
          AgoraRTC.createClient({
            mode: "rtc",
            codec: "vp8",
          });

        clientRef.current = client;

        /* =====================================================
           VOLUME INDICATOR
        ===================================================== */

        try {
          await client.enableAudioVolumeIndicator();

          console.log(
            "✅ Audio volume indicator enabled"
          );
        } catch (err) {
          console.warn(
            "Volume indicator unavailable:",
            err
          );
        }

        /* =====================================================
           REMOTE USER PUBLISHED
        ===================================================== */

        client.on(
          "user-published",
          async (user, mediaType) => {
            if (!mounted) {
              return;
            }

            try {
              console.log(
                "📥 Remote user published:",
                {
                  uid: user.uid,
                  mediaType,
                }
              );

              await client.subscribe(
                user,
                mediaType
              );

              if (!mounted) {
                return;
              }

              setRemoteUsers((prev) => {
                const existing =
                  prev.find(
                    (item) =>
                      item.uid === user.uid
                  );

                if (existing) {
                  return prev.map(
                    (item) =>
                      item.uid === user.uid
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
                    current ?? user.uid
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

        /* =====================================================
           REMOTE USER UNPUBLISHED
        ===================================================== */

        client.on(
          "user-unpublished",
          (user, mediaType) => {
            if (!mounted) {
              return;
            }

            console.log(
              "📴 Remote user unpublished:",
              {
                uid: user.uid,
                mediaType,
              }
            );

            if (mediaType === "video") {
              setRemoteUsers((prev) =>
                prev.map((item) =>
                  item.uid === user.uid
                    ? {
                        ...item,
                        hasVideoOff: true,
                        videoTrack: null,
                      }
                    : item
                )
              );
            }
          }
        );

        /* =====================================================
           REMOTE USER LEFT
        ===================================================== */

        client.on(
          "user-left",
          (user) => {
            if (!mounted) {
              return;
            }

            console.log(
              "👋 Remote user left:",
              user.uid
            );

            setRemoteUsers((prev) =>
              prev.filter(
                (item) =>
                  item.uid !== user.uid
              )
            );

            setVolumeLevels((prev) => {
              const next = {
                ...prev,
              };

              delete next[user.uid];

              return next;
            });

            setActiveSpeakerUid(
              (current) =>
                current === user.uid
                  ? null
                  : current
            );
          }
        );

        /* =====================================================
           VOLUME INDICATOR
        ===================================================== */

        client.on(
          "volume-indicator",
          (volumes) => {
            if (!mounted) {
              return;
            }

            const levels = {};

            let loudestUid = null;
            let maxVolume = 0;

            volumes.forEach((volume) => {
              levels[volume.uid] =
                volume.level;

              if (
                volume.level > maxVolume &&
                volume.level > 5
              ) {
                maxVolume =
                  volume.level;

                loudestUid =
                  volume.uid;
              }
            });

            setVolumeLevels(levels);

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

        /* =====================================================
           JOIN AGORA
        ===================================================== */

        setConnectionStatus(
          "Joining call..."
        );

        console.log(
          "🚪 Joining Agora channel..."
        );

        console.log({
          appId,
          channelName,
          uid,
          hasToken: !!token,
        });

        await client.join(
          appId,
          channelName,
          token,
          uid
        );

        console.log(
          "✅ Agora joined successfully"
        );

        if (!mounted) {
          return;
        }

        /* =====================================================
           MICROPHONE
        ===================================================== */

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

        /* =====================================================
           CAMERA
        ===================================================== */

        let videoTrack = null;

        if (type === "video") {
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

        /* =====================================================
           PUBLISH
        ===================================================== */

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

        if (!mounted) {
          return;
        }

        /* =====================================================
           LOCAL VIDEO
        ===================================================== */

        if (
          videoTrack &&
          localVideoRef.current
        ) {
          try {
            videoTrack.play(
              localVideoRef.current
            );
          } catch (err) {
            console.error(
              "Local video playback failed:",
              err
            );
          }
        }

        setConnectionStatus(
          "Connected"
        );

        console.log(
          "================================="
        );

        console.log(
          "🎉 AGORA CALL CONNECTED"
        );

        console.log({
          channelName,
          uid,
          type,
          isGroup,
        });

        console.log(
          "================================="
        );
      } catch (err) {
        console.error(
          "================================="
        );

        console.error(
          "❌ AGORA CALL INITIALIZATION FAILED"
        );

        console.error(
          err
        );

        console.error(
          "================================="
        );

        if (!mounted) {
          return;
        }

        setConnectionStatus(
          err?.message ||
            "Failed"
        );
      }
    };

    /* IMPORTANT:
       initCall() is actually executed here.
    */

    console.log(
      "🔥 CallModal useEffect executing"
    );

    initCall();

    /* =========================================================
       CLEANUP
    ========================================================= */

    return () => {
      mounted = false;

      const cleanup = async () => {
        console.log(
          "🧹 Cleaning up Agora call..."
        );

        try {
          const client =
            clientRef.current;

          const tracks =
            localTracksRef.current;

          /* Remove listeners */

          if (client) {
            client.removeAllListeners();
          }

          /* Screen */

          if (tracks.screen) {
            try {
              if (client) {
                await client.unpublish(
                  tracks.screen
                );
              }
            } catch (err) {
              console.warn(
                "Screen unpublish warning:",
                err
              );
            }

            try {
              tracks.screen.stop();
              tracks.screen.close();
            } catch (err) {}

            tracks.screen = null;
          }

          /* Camera */

          if (tracks.video) {
            try {
              tracks.video.stop();
              tracks.video.close();
            } catch (err) {}

            tracks.video = null;
          }

          /* Microphone */

          if (tracks.audio) {
            try {
              tracks.audio.stop();
              tracks.audio.close();
            } catch (err) {}

            tracks.audio = null;
          }

          /* Leave channel */

          if (client) {
            try {
              await client.leave();

              console.log(
                "✅ Left Agora channel"
              );
            } catch (err) {
              console.warn(
                "Agora leave warning:",
                err
              );
            }
          }

          clientRef.current = null;

          console.log(
            "🧹 Agora cleanup complete"
          );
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

  /* =========================================================
     MICROPHONE
  ========================================================= */

  const toggleMute = async () => {
    const next = !isMuted;

    try {
      await localTracksRef.current.audio?.setEnabled(
        !next
      );

      setIsMuted(next);
    } catch (err) {
      console.error(
        "Failed to toggle microphone:",
        err
      );
    }
  };

  /* =========================================================
     CAMERA
  ========================================================= */

  const toggleCamera = async () => {
    const next = !isCameraOff;

    try {
      const track =
        localTracksRef.current.video;

      if (!track) {
        console.warn(
          "No camera track exists"
        );

        return;
      }

      await track.setEnabled(
        !next
      );

      setIsCameraOff(next);
    } catch (err) {
      console.error(
        "Failed to toggle camera:",
        err
      );
    }
  };

  /* =========================================================
     SCREEN SHARE
  ========================================================= */

  const toggleScreenShare = async () => {
    const client =
      clientRef.current;

    if (!client) {
      return;
    }

    /* STOP */

    if (isSharing) {
      try {
        const screenTrack =
          localTracksRef.current.screen;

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

        /* Restore camera */

        if (
          localTracksRef.current.video &&
          !isCameraOff
        ) {
          await client.publish(
            localTracksRef.current.video
          );

          if (
            localVideoRef.current
          ) {
            localTracksRef.current.video.play(
              localVideoRef.current
            );
          }
        }

        setIsSharing(false);
      } catch (err) {
        console.error(
          "Failed to stop screen sharing:",
          err
        );
      }

      return;
    }

    /* START */

    try {
      console.log(
        "🖥️ Requesting screen share..."
      );

      const screenTrack =
        await AgoraRTC.createScreenVideoTrack();

      localTracksRef.current.screen =
        screenTrack;

      /* Unpublish camera */

      if (
        localTracksRef.current.video
      ) {
        try {
          await client.unpublish(
            localTracksRef.current.video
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

      setIsSharing(true);

      screenTrack.on(
        "track-ended",
        async () => {
          try {
            const currentClient =
              clientRef.current;

            const currentScreen =
              localTracksRef.current.screen;

            if (
              currentClient &&
              currentScreen
            ) {
              try {
                await currentClient.unpublish(
                  currentScreen
                );
              } catch (err) {}

              currentScreen.stop();
              currentScreen.close();

              localTracksRef.current.screen =
                null;
            }

            if (
              localTracksRef.current.video &&
              !isCameraOff &&
              currentClient
            ) {
              await currentClient.publish(
                localTracksRef.current.video
              );
            }

            setIsSharing(false);
          } catch (err) {
            console.error(
              "Screen share cleanup failed:",
              err
            );

            setIsSharing(false);
          }
        }
      );
    } catch (err) {
      console.error(
        "Screen share failed:",
        err
      );

      setIsSharing(false);
    }
  };

  /* =========================================================
     REACTIONS
  ========================================================= */

  const addReaction = (emoji) => {
    const id =
      Date.now() +
      Math.random();

    setReactions((prev) => [
      ...prev,
      {
        id,
        emoji,
      },
    ]);

    setTimeout(() => {
      setReactions((prev) =>
        prev.filter(
          (item) =>
            item.id !== id
        )
      );
    }, 3000);
  };

  /* =========================================================
     MAIN SPEAKER
  ========================================================= */

  let mainStageUser = null;
  let isLocalUserOnStage = false;

  if (isGroup) {
    const localVolume =
      volumeLevels[
        localUidRef.current
      ] || 0;

    if (
      localVolume > 10 &&
      !isMuted
    ) {
      isLocalUserOnStage = true;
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

  /* =========================================================
     UI
  ========================================================= */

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

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="absolute top-0 left-0 w-full p-4 z-20 bg-gradient-to-b from-black/70 to-transparent flex justify-between items-start pointer-events-none">

        <div className="pointer-events-auto">
          <h2 className="font-bold text-white text-lg drop-shadow-md flex items-center gap-2">
            {callingUser}

            {isGroup && (
              <span className="text-xs bg-red-600 px-2 py-0.5 rounded text-white">
                LIVE
              </span>
            )}
          </h2>

          <p className="text-xs text-white/80 drop-shadow-md">
            {connectionStatus ===
            "Connected"
              ? formatTime(seconds)
              : connectionStatus}

            {isGroup &&
              ` • ${
                remoteUsers.length +
                1
              }`}
          </p>
        </div>

        <div className="pointer-events-auto flex gap-2">

          <button
            type="button"
            className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition"
          >
            <MessageCircle
              size={20}
            />
          </button>

          {isGroup && (
            <button
              type="button"
              className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition"
            >
              <Users size={20} />
            </button>
          )}
        </div>
      </div>

      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}

      <div className="flex-1 flex relative">

        {/* Main stage */}

        <div className="flex-1 relative bg-gray-900">

          {isLocalUserOnStage ? (
            <div className="w-full h-full relative">

              <div
                ref={localVideoRef}
                className="w-full h-full transform -scale-x-100"
              />

              <div className="absolute bottom-4 left-4 bg-black/50 text-white px-2 py-1 rounded text-sm">
                You (Speaking)
              </div>

            </div>
          ) : (
            <MainStage
              user={mainStageUser}
            />
          )}

          {/* Reactions */}

          <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">

            {reactions.map(
              (reaction) => (
                <div
                  key={reaction.id}
                  className="absolute bottom-24 left-1/2 transform -translate-x-1/2 text-6xl animate-float-up"
                >
                  {reaction.emoji}
                </div>
              )
            )}
          </div>
        </div>

        {/* =================================================
            GROUP SIDEBAR
        ================================================= */}

        {isGroup && (
          <div className="hidden md:flex w-64 bg-black/40 backdrop-blur-xl border-l border-white/10 flex-col absolute right-0 top-0 bottom-20 z-10">

            <div className="p-4 border-b border-white/10">
              <h3 className="text-white font-semibold text-sm">
                Participants (
                {remoteUsers.length +
                  1}
                )
              </h3>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">

              {/* Local */}

              <div
                className={`flex items-center gap-3 p-2 rounded-lg ${
                  isLocalUserOnStage
                    ? "bg-white/10"
                    : "hover:bg-white/5"
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                  You
                </div>

                <div className="text-white text-sm">
                  You
                </div>
              </div>

              {/* Remote */}

              {remoteUsers.map(
                (user) => (
                  <div
                    key={user.uid}
                    className={`flex items-center gap-3 p-2 rounded-lg ${
                      mainStageUser?.uid ===
                      user.uid
                        ? "bg-white/10"
                        : "hover:bg-white/5"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-white font-bold text-sm">
                      {String(
                        user.uid
                      ).slice(-2)}
                    </div>

                    <div className="text-white text-sm">
                      User{" "}
                      {user.uid}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </div>

      {/* =====================================================
          CONTROLS
      ===================================================== */}

      <div className="h-20 absolute bottom-0 w-full bg-gradient-to-t from-black via-black/80 to-transparent flex items-center justify-center gap-4 z-40">

        {/* Microphone */}

        <button
          type="button"
          onClick={toggleMute}
          className={`p-3 rounded-full ${
            isMuted
              ? "bg-red-500"
              : "bg-white/20"
          } text-white transition`}
        >
          {isMuted ? (
            <MicOff size={20} />
          ) : (
            <Mic size={20} />
          )}
        </button>

        {/* Camera */}

        {type === "video" && (
          <>
            <button
              type="button"
              onClick={
                toggleCamera
              }
              className={`p-3 rounded-full ${
                isCameraOff
                  ? "bg-red-500"
                  : "bg-white/20"
              } text-white transition`}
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

            {/* Screen share */}

            {!isGroup && (
              <button
                type="button"
                onClick={
                  toggleScreenShare
                }
                className={`p-3 rounded-full ${
                  isSharing
                    ? "bg-blue-600"
                    : "bg-white/20"
                } text-white transition`}
              >
                <MonitorUp
                  size={20}
                />
              </button>
            )}
          </>
        )}

        {/* Hang up */}

        <button
          type="button"
          onClick={onClose}
          className="p-4 rounded-full bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-600/30 transition transform scale-110"
        >
          <PhoneOff
            size={24}
          />
        </button>

        {/* Reaction */}

        <button
          type="button"
          onClick={() =>
            addReaction("❤️")
          }
          className="p-3 rounded-full bg-gradient-to-br from-pink-500 to-red-500 text-white shadow-lg shadow-pink-500/40 hover:scale-110 transition"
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
