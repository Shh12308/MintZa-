import React, { useState, useEffect, useRef } from "react";
import { getAgoraToken } from "../utils/agoraToken";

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

/* ---------------- Helper: Format Time ---------------- */
const formatTime = (sec) => {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
};

/* ---------------- Component: Main Stage Video ---------------- */
const MainStage = ({ user, isLocal }) => {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current && user?.videoTrack) {
      user.videoTrack.play(ref.current);
    }

    return () => {
      user?.videoTrack?.stop();
    };
  }, [user?.videoTrack]);

  if (!user) {
    return (
      <div className="w-full h-full bg-gray-900 flex items-center justify-center text-white/20">
        <Users size={48} />
        <p className="ml-2">Waiting for speaker...</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-gray-900">
      <div ref={ref} className="w-full h-full object-cover" />

      {(!user.videoTrack || user.hasVideoOff) && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-800 to-black">
          <div className="w-32 h-32 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-5xl text-white shadow-2xl border-4 border-white/10">
            {String(user.uid).slice(-2)}
          </div>
        </div>
      )}

      <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md text-white px-3 py-1 rounded-full text-sm flex items-center gap-2">
        {isLocal && (
          <span className="text-xs bg-blue-500 px-1 rounded">You</span>
        )}
        User {user.uid}
      </div>
    </div>
  );
};

/* ---------------- Main Call Modal ---------------- */
const CallModal = ({
  type,
  channelName,
  callingUser,
  onClose,
  isGroup = false,
  initialToken,
}) => {
  // Local UID is kept in a ref so it stays consistent.
  const localUidRef = useRef(null);

  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [connectionStatus, setConnectionStatus] =
    useState("Connecting...");
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [seconds, setSeconds] = useState(0);

  const [activeSpeakerUid, setActiveSpeakerUid] = useState(null);
  const [volumeLevels, setVolumeLevels] = useState({});
  const [reactions, setReactions] = useState([]);

  const clientRef = useRef(null);

  const localTracksRef = useRef({
    audio: null,
    video: null,
    screen: null,
  });

  const localVideoRef = useRef(null);

  /* ---------------- Timer ---------------- */
  useEffect(() => {
    if (connectionStatus !== "Connected") return;

    const interval = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [connectionStatus]);

  /* ---------------- Init Call ---------------- */
  useEffect(() => {
    if (!channelName) return;

    let mounted = true;
    let client = null;

    const initCall = async () => {
      try {
        setConnectionStatus("Connecting...");

        // Generate a unique UID for this browser session.
        const uid = Math.floor(Math.random() * 100000);

        localUidRef.current = uid;

        let token;
        let appId;

        /* ---------------- Get Agora Token ---------------- */
        if (initialToken) {
          token = initialToken;
          appId = process.env.REACT_APP_AGORA_APP_ID;
        } else {
          const tokenData = await getAgoraToken(channelName, uid);

          token = tokenData.token;
          appId = tokenData.appId;
        }

        if (!mounted) return;

        if (!appId) {
          throw new Error("Agora App ID missing");
        }

        if (!token) {
          throw new Error("Agora token missing");
        }

        /* ---------------- Create Agora Client ---------------- */
        client = AgoraRTC.createClient({
          mode: "rtc",
          codec: "vp8",
        });

        clientRef.current = client;

        /* ---------------- Enable Volume Indicator ---------------- */
        client.enableAudioVolumeIndicator();

        /* ---------------- Remote User Published ---------------- */
        client.on("user-published", async (user, mediaType) => {
          if (!mounted) return;

          try {
            await client.subscribe(user, mediaType);

            if (!mounted) return;

            setRemoteUsers((prev) => {
              const existing = prev.find((u) => u.uid === user.uid);

              if (existing) {
                return prev.map((u) =>
                  u.uid === user.uid
                    ? {
                        ...u,
                        ...user,
                        hasVideoOff:
                          mediaType === "video"
                            ? false
                            : u.hasVideoOff,
                      }
                    : u
                );
              }

              return [...prev, user];
            });

            if (
              mediaType === "video" &&
              isGroup &&
              activeSpeakerUid === null
            ) {
              setActiveSpeakerUid(user.uid);
            }

            // Automatically play remote audio.
            if (mediaType === "audio" && user.audioTrack) {
              user.audioTrack.play();
            }
          } catch (err) {
            console.error(
              "Failed to subscribe to remote user:",
              err
            );
          }
        });

        /* ---------------- Remote User Unpublished ---------------- */
        client.on("user-unpublished", (user, mediaType) => {
          if (!mounted) return;

          if (mediaType === "video") {
            setRemoteUsers((prev) =>
              prev.map((u) =>
                u.uid === user.uid
                  ? {
                      ...u,
                      hasVideoOff: true,
                    }
                  : u
              )
            );
          }
        });

        /* ---------------- Remote User Left ---------------- */
        client.on("user-left", (user) => {
          if (!mounted) return;

          setRemoteUsers((prev) =>
            prev.filter((u) => u.uid !== user.uid)
          );

          setVolumeLevels((prev) => {
            const next = { ...prev };
            delete next[user.uid];
            return next;
          });

          setActiveSpeakerUid((current) =>
            current === user.uid ? null : current
          );
        });

        /* ---------------- Volume Indicator ---------------- */
        client.on("volume-indicator", (volumes) => {
          if (!mounted) return;

          const newLevels = {};
          let maxVol = 0;
          let loudestUid = null;

          volumes.forEach((v) => {
            newLevels[v.uid] = v.level;

            if (v.level > maxVol && v.level > 5) {
              maxVol = v.level;
              loudestUid = v.uid;
            }
          });

          setVolumeLevels(newLevels);

          if (
            loudestUid &&
            loudestUid !== localUidRef.current &&
            loudestUid !== activeSpeakerUid
          ) {
            setActiveSpeakerUid(loudestUid);
          }
        });

        /* ---------------- Join Channel ---------------- */
        await client.join(
          appId,
          channelName,
          token,
          uid
        );

        if (!mounted) return;

        /* ---------------- Create Microphone ---------------- */
        const audioTrack =
          await AgoraRTC.createMicrophoneAudioTrack();

        localTracksRef.current.audio = audioTrack;

        /* ---------------- Create Camera ---------------- */
        let videoTrack = null;

        if (type === "video") {
          videoTrack =
            await AgoraRTC.createCameraVideoTrack();

          localTracksRef.current.video = videoTrack;
        }

        /* ---------------- Publish Tracks ---------------- */
        const tracksToPublish = [audioTrack];

        if (videoTrack) {
          tracksToPublish.push(videoTrack);
        }

        await client.publish(tracksToPublish);

        if (!mounted) return;

        /* ---------------- Play Local Video ---------------- */
        if (videoTrack && localVideoRef.current) {
          videoTrack.play(localVideoRef.current);
        }

        setConnectionStatus("Connected");

        console.log(
          "Agora call connected:",
          {
            channelName,
            uid,
            type,
            isGroup,
          }
        );
      } catch (err) {
        console.error("Agora call initialization failed:", err);

        if (!mounted) return;

        setConnectionStatus("Failed");
      }
    };

    initCall();

    /* ---------------- Cleanup ---------------- */
    return () => {
      mounted = false;

      const cleanup = async () => {
        try {
          if (clientRef.current) {
            clientRef.current.removeAllListeners();
          }

          const tracks = localTracksRef.current;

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

          if (tracks.video) {
            tracks.video.stop();
            tracks.video.close();
            tracks.video = null;
          }

          if (tracks.audio) {
            tracks.audio.stop();
            tracks.audio.close();
            tracks.audio = null;
          }

          if (clientRef.current) {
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

  /* ---------------- Controls ---------------- */

  const toggleMute = async () => {
    const next = !isMuted;

    setIsMuted(next);

    try {
      await localTracksRef.current.audio?.setEnabled(
        !next
      );
    } catch (err) {
      console.error(
        "Failed to toggle microphone:",
        err
      );
    }
  };

  const toggleCamera = async () => {
    const next = !isCameraOff;

    setIsCameraOff(next);

    try {
      const track = localTracksRef.current.video;

      if (track) {
        await track.setEnabled(!next);
      }
    } catch (err) {
      console.error(
        "Failed to toggle camera:",
        err
      );
    }
  };

  /* ---------------- Screen Share ---------------- */
  const toggleScreenShare = async () => {
    const client = clientRef.current;

    if (!client) return;

    /* ---------- Stop Sharing ---------- */
    if (isSharing) {
      try {
        const screenTrack =
          localTracksRef.current.screen;

        if (screenTrack) {
          try {
            await client.unpublish(
              screenTrack
            );
          } catch (e) {}

          screenTrack.stop();
          screenTrack.close();

          localTracksRef.current.screen = null;
        }

        /* Restore camera */
        if (
          localTracksRef.current.video &&
          !isCameraOff
        ) {
          await client.publish(
            localTracksRef.current.video
          );

          if (localVideoRef.current) {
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

    /* ---------- Start Sharing ---------- */
    try {
      const screenTrack =
        await AgoraRTC.createScreenVideoTrack();

      localTracksRef.current.screen =
        screenTrack;

      /* Unpublish camera while sharing */
      if (localTracksRef.current.video) {
        try {
          await client.unpublish(
            localTracksRef.current.video
          );
        } catch (e) {}
      }

      await client.publish(screenTrack);

      if (localVideoRef.current) {
        screenTrack.play(
          localVideoRef.current
        );
      }

      setIsSharing(true);

      /* Browser user clicked "Stop sharing" */
      screenTrack.on(
        "track-ended",
        async () => {
          try {
            if (
              clientRef.current &&
              localTracksRef.current.screen
            ) {
              try {
                await clientRef.current.unpublish(
                  localTracksRef.current.screen
                );
              } catch (e) {}

              localTracksRef.current.screen.stop();
              localTracksRef.current.screen.close();

              localTracksRef.current.screen =
                null;
            }

            /* Restore camera */
            if (
              localTracksRef.current.video &&
              !isCameraOff &&
              clientRef.current
            ) {
              await clientRef.current.publish(
                localTracksRef.current.video
              );

              if (localVideoRef.current) {
                localTracksRef.current.video.play(
                  localVideoRef.current
                );
              }
            }

            setIsSharing(false);
          } catch (err) {
            console.error(
              "Screen sharing cleanup failed:",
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

  /* ---------------- Reactions ---------------- */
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
          (r) => r.id !== id
        )
      );
    }, 3000);
  };

  /* ---------------- Determine Main Speaker ---------------- */
  let mainStageUser = null;
  let isLocalUserOnStage = false;

  if (isGroup) {
    const localVolume =
      volumeLevels[localUidRef.current] || 0;

    if (
      localVolume > 10 &&
      !isMuted
    ) {
      isLocalUserOnStage = true;
    } else if (activeSpeakerUid) {
      mainStageUser =
        remoteUsers.find(
          (u) =>
            u.uid === activeSpeakerUid
        );
    }

    if (!mainStageUser) {
      if (remoteUsers.length > 0) {
        mainStageUser =
          remoteUsers[0];
      }
    }
  } else {
    mainStageUser =
      remoteUsers[0];
  }

  /* ---------------- UI ---------------- */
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

      {/* ---------------- Header ---------------- */}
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
            {connectionStatus === "Connected"
              ? formatTime(seconds)
              : connectionStatus}

            {isGroup &&
              ` • ${
                remoteUsers.length + 1
              }`}
          </p>
        </div>

        <div className="pointer-events-auto flex gap-2">

          <button
            className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition"
          >
            <MessageCircle size={20} />
          </button>

          {isGroup && (
            <button
              className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition"
            >
              <Users size={20} />
            </button>
          )}

        </div>
      </div>

      {/* ---------------- Main Content ---------------- */}
      <div className="flex-1 flex relative">

        {/* Main Stage */}
        <div className="flex-1 relative bg-gray-900">

          {isLocalUserOnStage ? (
            <div className="w-full h-full relative">

              <div
                ref={localVideoRef}
                className="w-full h-full object-cover transform -scale-x-100"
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

            {reactions.map((r) => (
              <div
                key={r.id}
                className="absolute bottom-24 left-1/2 transform -translate-x-1/2 text-6xl animate-float-up"
              >
                {r.emoji}
              </div>
            ))}

          </div>
        </div>

        {/* ---------------- Group Sidebar ---------------- */}
        {isGroup && (
          <div className="hidden md:flex w-64 bg-black/40 backdrop-blur-xl border-l border-white/10 flex-col absolute right-0 top-0 bottom-20 z-10">

            <div className="p-4 border-b border-white/10">
              <h3 className="text-white font-semibold text-sm">
                Participants (
                {remoteUsers.length + 1}
                )
              </h3>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">

              {/* Local user */}
              <div
                className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer ${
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

              {/* Remote users */}
              {remoteUsers.map((user) => (
                <div
                  key={user.uid}
                  className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer ${
                    mainStageUser?.uid ===
                    user.uid
                      ? "bg-white/10"
                      : "hover:bg-white/5"
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-white font-bold text-sm">
                    {String(user.uid).slice(-2)}
                  </div>

                  <div className="text-white text-sm">
                    User {user.uid}
                  </div>
                </div>
              ))}

            </div>
          </div>
        )}
      </div>

      {/* ---------------- Controls ---------------- */}
      <div className="h-20 absolute bottom-0 w-full bg-gradient-to-t from-black via-black/80 to-transparent flex items-center justify-center gap-4 z-40">

        {/* Microphone */}
        <button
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

        {/* Camera + Screen Share */}
        {type === "video" && (
          <>
            <button
              onClick={toggleCamera}
              className={`p-3 rounded-full ${
                isCameraOff
                  ? "bg-red-500"
                  : "bg-white/20"
              } text-white transition`}
            >
              {isCameraOff ? (
                <VideoOff size={20} />
              ) : (
                <Video size={20} />
              )}
            </button>

            {!isGroup && (
              <button
                onClick={toggleScreenShare}
                className={`p-3 rounded-full ${
                  isSharing
                    ? "bg-blue-600"
                    : "bg-white/20"
                } text-white transition`}
              >
                <MonitorUp size={20} />
              </button>
            )}
          </>
        )}

        {/* Hang Up */}
        <button
          onClick={onClose}
          className="p-4 rounded-full bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-600/30 transition transform scale-110"
        >
          <PhoneOff size={24} />
        </button>

        {/* Reaction */}
        <button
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
