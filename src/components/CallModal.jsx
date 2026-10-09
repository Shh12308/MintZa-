import React, { useEffect, useRef, useState, useCallback } from "react";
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
  MoreHorizontal,
  UserPlus,
  Maximize,
  Minimize,
} from "lucide-react";

import { getAgoraToken } from "../utils/api";

const REACTIONS = ["❤️", "😂", "🔥", "👏", "😍", "👍"];

export default function CallModal({
  type,
  channelName,
  callingUser,
  onClose,
  onBackToChat,
  isGroup = false,
  initialToken,
  initialUid,
}) {
  const [client] = useState(() =>
    AgoraRTC.createClient({
      mode: "rtc",
      codec: "vp8",
    })
  );

  const [joined, setJoined] = useState(false);
  const [micEnabled, setMicEnabled] = useState(true);
  const [cameraEnabled, setCameraEnabled] = useState(type === "video");
  const [screenSharing, setScreenSharing] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [activeSpeaker, setActiveSpeaker] = useState(null);
  const [showReactions, setShowReactions] = useState(false);
  const [floatingReaction, setFloatingReaction] = useState(null);
  const [error, setError] = useState("");

  const containerRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRefs = useRef({});
  const localAudioTrackRef = useRef(null);
  const localVideoTrackRef = useRef(null);
  const screenTrackRef = useRef(null);
  const cameraWasEnabledRef = useRef(false);
  const mountedRef = useRef(false);
  const joiningRef = useRef(false);

  const isVideoCall = type === "video";

  const displayName =
    callingUser?.name ||
    callingUser?.username ||
    callingUser?.displayName ||
    "Contact";

  const remoteUid = remoteUsers.length > 0 ? remoteUsers[0].uid : null;

  const getUid = useCallback(() => {
    if (initialUid !== undefined && initialUid !== null) {
      return initialUid;
    }

    return null;
  }, [initialUid]);

  const joinCall = useCallback(async () => {
    if (joiningRef.current || joined) return;

    joiningRef.current = true;
    setError("");

    try {
      let token = initialToken || null;
      let uid = getUid();

      if (!token) {
        const tokenData = await getAgoraToken(channelName, type);

        token =
          tokenData?.token ||
          tokenData?.rtcToken ||
          tokenData?.data?.token;

        if (uid === null) {
          uid =
            tokenData?.uid ??
            tokenData?.data?.uid ??
            null;
        }
      }

      if (!token) {
        throw new Error("Could not obtain a call token.");
      }

      await client.join(
        import.meta.env.VITE_AGORA_APP_ID,
        channelName,
        token,
        uid
      );

      if (!mountedRef.current) {
        await client.leave().catch(() => {});
        return;
      }

      const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      localAudioTrackRef.current = audioTrack;

      const tracksToPublish = [audioTrack];

      if (isVideoCall && cameraEnabled) {
        const videoTrack = await AgoraRTC.createCameraVideoTrack();
        localVideoTrackRef.current = videoTrack;
        tracksToPublish.push(videoTrack);
      }

      await client.publish(tracksToPublish);

      if (!mountedRef.current) return;

      setJoined(true);
      setMicEnabled(true);
      setCameraEnabled(Boolean(localVideoTrackRef.current));
    } catch (err) {
      console.error("Unable to join call:", err);

      if (mountedRef.current) {
        setError(
          err?.message || "Unable to join the call. Please try again."
        );
      }
    } finally {
      joiningRef.current = false;
    }
  }, [
    client,
    channelName,
    type,
    initialToken,
    getUid,
    isVideoCall,
    cameraEnabled,
    joined,
  ]);

  const playRemoteVideo = useCallback((user) => {
    if (!user?.videoTrack) return;

    const element = remoteVideoRefs.current[user.uid];

    if (element) {
      user.videoTrack.play(element);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const handleUserPublished = async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);

        if (!mountedRef.current) return;

        setRemoteUsers((previous) => {
          const exists = previous.some((item) => item.uid === user.uid);

          if (exists) {
            return previous.map((item) =>
              item.uid === user.uid ? user : item
            );
          }

          return [...previous, user];
        });

        setActiveSpeaker(user.uid);

        if (mediaType === "video") {
          requestAnimationFrame(() => playRemoteVideo(user));
        }
      } catch (err) {
        console.error("Could not subscribe to remote user:", err);
      }
    };

    const handleUserUnpublished = (user, mediaType) => {
      if (mediaType === "video") {
        user.videoTrack?.stop();
      }

      setRemoteUsers((previous) =>
        previous.map((item) =>
          item.uid === user.uid ? user : item
        )
      );
    };

    const handleUserLeft = (user) => {
      user.videoTrack?.stop();
      user.audioTrack?.stop();

      setRemoteUsers((previous) =>
        previous.filter((item) => item.uid !== user.uid)
      );

      setActiveSpeaker((previous) =>
        previous === user.uid ? null : previous
      );
    };

    client.on("user-published", handleUserPublished);
    client.on("user-unpublished", handleUserUnpublished);
    client.on("user-left", handleUserLeft);

    joinCall();

    return () => {
      mountedRef.current = false;

      client.off("user-published", handleUserPublished);
      client.off("user-unpublished", handleUserUnpublished);
      client.off("user-left", handleUserLeft);

      const cleanup = async () => {
        try {
          if (screenTrackRef.current) {
            screenTrackRef.current.stop();
            screenTrackRef.current.close();
            screenTrackRef.current = null;
          }

          if (localAudioTrackRef.current) {
            localAudioTrackRef.current.stop();
            localAudioTrackRef.current.close();
            localAudioTrackRef.current = null;
          }

          if (localVideoTrackRef.current) {
            localVideoTrackRef.current.stop();
            localVideoTrackRef.current.close();
            localVideoTrackRef.current = null;
          }

          client.remoteUsers.forEach((user) => {
            user.audioTrack?.stop();
            user.videoTrack?.stop();
          });

          if (client.connectionState !== "DISCONNECTED") {
            await client.leave();
          }
        } catch (err) {
          console.error("Call cleanup error:", err);
        }
      };

      cleanup();
    };
  }, [client, joinCall, playRemoteVideo]);

  useEffect(() => {
    const element = localVideoRef.current;
    const track = localVideoTrackRef.current;

    if (element && track && !screenSharing) {
      track.play(element);
    }
  }, [cameraEnabled, joined, screenSharing]);

  useEffect(() => {
    remoteUsers.forEach((user) => {
      if (user.videoTrack) {
        requestAnimationFrame(() => playRemoteVideo(user));
      }
    });
  }, [remoteUsers, playRemoteVideo]);

  const toggleMic = useCallback(async () => {
    const track = localAudioTrackRef.current;
    if (!track) return;

    try {
      const nextEnabled = !micEnabled;
      await track.setEnabled(nextEnabled);
      setMicEnabled(nextEnabled);
    } catch (err) {
      console.error("Could not toggle microphone:", err);
    }
  }, [micEnabled]);

  const toggleCamera = useCallback(async () => {
    if (!isVideoCall || !joined || screenSharing) return;

    try {
      if (localVideoTrackRef.current) {
        const track = localVideoTrackRef.current;

        if (cameraEnabled) {
          await track.setEnabled(false);
          track.stop();
          track.close();
          localVideoTrackRef.current = null;
          setCameraEnabled(false);
        } else {
          const newTrack = await AgoraRTC.createCameraVideoTrack();

          localVideoTrackRef.current = newTrack;
          await client.publish(newTrack);
          setCameraEnabled(true);

          requestAnimationFrame(() => {
            if (localVideoRef.current) {
              newTrack.play(localVideoRef.current);
            }
          });
        }
      } else {
        const newTrack = await AgoraRTC.createCameraVideoTrack();

        localVideoTrackRef.current = newTrack;
        await client.publish(newTrack);
        setCameraEnabled(true);

        requestAnimationFrame(() => {
          if (localVideoRef.current) {
            newTrack.play(localVideoRef.current);
          }
        });
      }
    } catch (err) {
      console.error("Could not toggle camera:", err);
      setError("Unable to change camera settings.");
    }
  }, [cameraEnabled, client, isVideoCall, joined, screenSharing]);

  const toggleScreenShare = useCallback(async () => {
    if (!joined) return;

    try {
      if (screenSharing) {
        const screenTrack = screenTrackRef.current;

        if (screenTrack) {
          await client.unpublish(screenTrack).catch(() => {});
          screenTrack.stop();
          screenTrack.close();
          screenTrackRef.current = null;
        }

        if (cameraWasEnabledRef.current && !localVideoTrackRef.current) {
          const cameraTrack = await AgoraRTC.createCameraVideoTrack();

          localVideoTrackRef.current = cameraTrack;
          await client.publish(cameraTrack);
          setCameraEnabled(true);
        }

        setScreenSharing(false);
      } else {
        cameraWasEnabledRef.current = cameraEnabled;

        const screenResult = await AgoraRTC.createScreenVideoTrack(
          { encoderConfig: "1080p_1" },
          "auto"
        );

        const screenTrack = Array.isArray(screenResult)
          ? screenResult[0]
          : screenResult;

        screenTrackRef.current = screenTrack;

        if (localVideoTrackRef.current) {
          await client.unpublish(localVideoTrackRef.current).catch(() => {});
          localVideoTrackRef.current.stop();
          localVideoTrackRef.current.close();
          localVideoTrackRef.current = null;
        }

        await client.publish(screenTrack);
        setScreenSharing(true);

        screenTrack.on("track-ended", () => {
          toggleScreenShare();
        });
      }
    } catch (err) {
      console.error("Could not share screen:", err);
      setError("Screen sharing could not be started.");
      setScreenSharing(false);
    }
  }, [cameraEnabled, client, joined, screenSharing]);

  const leaveCall = useCallback(async () => {
    try {
      if (screenTrackRef.current) {
        screenTrackRef.current.stop();
        screenTrackRef.current.close();
        screenTrackRef.current = null;
      }

      if (localAudioTrackRef.current) {
        localAudioTrackRef.current.stop();
        localAudioTrackRef.current.close();
        localAudioTrackRef.current = null;
      }

      if (localVideoTrackRef.current) {
        localVideoTrackRef.current.stop();
        localVideoTrackRef.current.close();
        localVideoTrackRef.current = null;
      }

      if (client.connectionState !== "DISCONNECTED") {
        await client.leave();
      }
    } catch (err) {
      console.error("Error leaving call:", err);
    } finally {
      setJoined(false);
      onClose?.();
    }
  }, [client, onClose]);

  const returnToChat = useCallback(() => {
    if (onBackToChat) {
      onBackToChat();
      return;
    }

    // Fallback: close the call if chat navigation was not provided.
    onClose?.();
  }, [onBackToChat, onClose]);

  const sendReaction = useCallback((reaction) => {
    setFloatingReaction(reaction);
    setShowReactions(false);

    window.setTimeout(() => {
      setFloatingReaction(null);
    }, 1800);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen?.();
        setFullscreen(true);
      } else {
        await document.exitFullscreen?.();
        setFullscreen(false);
      }
    } catch (err) {
      console.error("Fullscreen unavailable:", err);
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[9999] flex flex-col overflow-hidden bg-[#101114] text-white"
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />

      <header className="relative z-20 flex items-center justify-between gap-3 px-4 py-4 sm:px-7">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-lg font-semibold ring-1 ring-white/10">
            {displayName.slice(0, 1).toUpperCase()}
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold">
              {isGroup ? "Group call" : displayName}
            </h2>
            <p className="text-xs text-white/65">
              {error
                ? "Connection issue"
                : joined
                  ? `${remoteUsers.length + 1} participant${remoteUsers.length ? "s" : ""}`
                  : "Connecting…"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {screenSharing && (
            <span className="rounded-full bg-green-500/20 px-3 py-1.5 text-xs font-medium text-green-200">
              Sharing screen
            </span>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-full bg-white/10 p-2.5 transition hover:bg-white/20"
            aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          >
            {fullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
          </button>

          <button
            type="button"
            onClick={returnToChat}
            className="rounded-full bg-white/10 p-2.5 transition hover:bg-white/20"
            aria-label="Return to chat"
            title="Return to chat"
          >
            <MessageCircle size={19} />
          </button>
        </div>
      </header>

      {error && (
        <div className="relative z-20 mx-4 rounded-xl border border-red-300/20 bg-red-500/15 px-4 py-3 text-sm text-red-100 sm:mx-7">
          {error}
        </div>
      )}

      <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center p-3 sm:p-6">
        {remoteUsers.length > 0 ? (
          <div
            className={`grid h-full w-full gap-3 ${
              remoteUsers.length > 1
                ? "grid-cols-1 sm:grid-cols-2"
                : "grid-cols-1"
            }`}
          >
            {remoteUsers.map((user) => (
              <div
                key={String(user.uid)}
                className="relative min-h-0 overflow-hidden rounded-[28px] bg-[#22252c] ring-1 ring-white/10"
              >
                <div
                  ref={(element) => {
                    remoteVideoRefs.current[user.uid] = element;

                    if (element && user.videoTrack) {
                      user.videoTrack.play(element);
                    }
                  }}
                  className="absolute inset-0"
                />

                {!user.hasVideo && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-white/10 text-4xl font-semibold ring-1 ring-white/10">
                      {displayName.slice(0, 1).toUpperCase()}
                    </div>
                    <p className="text-sm text-white/75">
                      {displayName}
                    </p>
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5">
                  <span className="rounded-full bg-black/30 px-3 py-1.5 text-sm backdrop-blur-md">
                    {user.uid === activeSpeaker ? "Speaking · " : ""}
                    {user.uid}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-5 text-center">
            <div className="relative flex h-36 w-36 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/40 to-blue-500/30 text-5xl font-semibold ring-1 ring-white/15 sm:h-44 sm:w-44">
              {displayName.slice(0, 1).toUpperCase()}
              <span
                className={`absolute inset-0 rounded-full ring-2 ${
                  joined ? "animate-pulse ring-green-300/50" : "ring-white/10"
                }`}
              />
            </div>

            <div>
              <h1 className="text-2xl font-semibold">{displayName}</h1>
              <p className="mt-2 text-sm text-white/60">
                {joined ? "Waiting for them to join…" : "Connecting your call…"}
              </p>
            </div>
          </div>
        )}

        {isVideoCall && (
          <div className="absolute bottom-5 right-4 z-20 h-36 w-28 overflow-hidden rounded-2xl bg-[#292c33] shadow-2xl ring-1 ring-white/20 sm:bottom-7 sm:right-7 sm:h-48 sm:w-36">
            {cameraEnabled && !screenSharing ? (
              <div
                ref={localVideoRef}
                className="h-full w-full"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-white/65">
                {screenSharing ? (
                  <MonitorUp size={26} />
                ) : (
                  <VideoOff size={26} />
                )}
                <span className="text-xs">
                  {screenSharing ? "Sharing screen" : "Camera off"}
                </span>
              </div>
            )}

            <span className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2 py-1 text-[10px] backdrop-blur">
              You
            </span>
          </div>
        )}

        {floatingReaction && (
          <div className="pointer-events-none absolute left-1/2 top-1/3 z-30 -translate-x-1/2 animate-bounce text-6xl">
            {floatingReaction}
          </div>
        )}
      </main>

      {showReactions && (
        <div className="relative z-30 mx-auto mb-3 flex items-center gap-2 rounded-full border border-white/10 bg-[#292b32]/95 p-2 shadow-xl backdrop-blur-xl">
          {REACTIONS.map((reaction) => (
            <button
              key={reaction}
              type="button"
              onClick={() => sendReaction(reaction)}
              className="rounded-full p-2 text-2xl transition hover:scale-125 hover:bg-white/10"
              aria-label={`Send ${reaction} reaction`}
            >
              {reaction}
            </button>
          ))}
        </div>
      )}

      <footer className="relative z-20 px-4 pb-7 pt-3 sm:px-7 sm:pb-9">
        <div className="mx-auto flex max-w-xl items-center justify-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={toggleMic}
            disabled={!joined}
            className={`flex h-14 w-14 items-center justify-center rounded-full transition disabled:opacity-40 ${
              micEnabled
                ? "bg-white/15 hover:bg-white/25"
                : "bg-white text-black hover:bg-white/85"
            }`}
            aria-label={micEnabled ? "Mute microphone" : "Unmute microphone"}
            title={micEnabled ? "Mute microphone" : "Unmute microphone"}
          >
            {micEnabled ? <Mic size={23} /> : <MicOff size={23} />}
          </button>

          {isVideoCall && (
            <button
              type="button"
              onClick={toggleCamera}
              disabled={!joined || screenSharing}
              className={`flex h-14 w-14 items-center justify-center rounded-full transition disabled:opacity-40 ${
                cameraEnabled
                  ? "bg-white/15 hover:bg-white/25"
                  : "bg-white text-black hover:bg-white/85"
              }`}
              aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
              title={cameraEnabled ? "Turn camera off" : "Turn camera on"}
            >
              {cameraEnabled ? <Video size={23} /> : <VideoOff size={23} />}
            </button>
          )}

          {isVideoCall && (
            <button
              type="button"
              onClick={toggleScreenShare}
              disabled={!joined}
              className={`flex h-14 w-14 items-center justify-center rounded-full transition disabled:opacity-40 ${
                screenSharing
                  ? "bg-blue-500 hover:bg-blue-400"
                  : "bg-white/15 hover:bg-white/25"
              }`}
              aria-label={screenSharing ? "Stop screen sharing" : "Share screen"}
              title={screenSharing ? "Stop screen sharing" : "Share screen"}
            >
              <MonitorUp size={22} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowReactions((previous) => !previous)}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
            aria-label="Reactions"
            title="Reactions"
          >
            <Heart size={23} />
          </button>

          <button
            type="button"
            onClick={returnToChat}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
            aria-label="Return to chat"
            title="Return to chat"
          >
            <MessageCircle size={23} />
          </button>

          <button
            type="button"
            onClick={leaveCall}
            className="flex h-14 w-16 items-center justify-center rounded-full bg-red-500 transition hover:bg-red-400 sm:w-20"
            aria-label="End call"
            title="End call"
          >
            <PhoneOff size={24} />
          </button>
        </div>

        <p className="mt-4 text-center text-xs text-white/45">
          {joined ? "Call connected" : "Connecting securely…"}
        </p>
      </footer>
    </div>
  );
}
