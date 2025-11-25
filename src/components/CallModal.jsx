// src/components/CallModal.jsx
import React, { useEffect, useRef, useState } from "react";
import { useAgora } from "../hooks/useAgora";
import { useCall } from "../contexts/CallContext";

export default function CallModal({ onClose, type = "video", channelName, callingUser }) {
  const localVideoRef = useRef();
  const remoteVideoRef = useRef();
  const [status, setStatus] = useState("Connecting...");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(type === "video");
  const [frontCam, setFrontCam] = useState(true);
  const [muted, setMuted] = useState(false);
  const [remoteUserId, setRemoteUserId] = useState(null);

  const { joinChannel, createLocalTracks, publishLocalTracks, leaveChannel, localTrackRef, clientRef } = useAgora();
  const { endCall } = useCall();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        // 1) request token from backend
        const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/calls/token`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ channel: channelName })
        });
        const data = await res.json();
        if (!data.token) throw new Error("No token from server");

        setStatus("Joining...");
        // 2) join Agora channel
        const client = await joinChannel({ appId: data.appId, token: data.token, channel: data.channel, uid: data.uid });

        // subscribe to remote users
        client.on("user-published", async (user, mediaType) => {
          await client.subscribe(user, mediaType);
          if (mediaType === "video") {
            const remoteTrack = user.videoTrack;
            remoteTrack && remoteTrack.play(remoteVideoRef.current);
            setRemoteUserId(user.uid);
          }
          if (mediaType === "audio") {
            user.audioTrack?.play();
          }
        });

        client.on("user-unpublished", (user) => {
          // stop showing remote video
          setRemoteUserId(null);
        });

        // 3) create local tracks
        const tracks = await createLocalTracks({ enableVideo: type === "video" });
        if (tracks.videoTrack && localVideoRef.current) {
          tracks.videoTrack.play(localVideoRef.current);
        }

        // 4) publish
        await publishLocalTracks(client);
        setStatus("Live");
      } catch (err) {
        console.error("Call join error:", err);
        setStatus("Error");
      }
    })();

    return () => { if (mounted) mounted = false; };
  }, [channelName]);

  const toggleMic = async () => {
    const audio = localTrackRef.current.audioTrack;
    if (!audio) return;
    if (!muted) {
      audio.setEnabled(false);
      setMuted(true);
    } else {
      audio.setEnabled(true);
      setMuted(false);
    }
  };

  const toggleCam = async () => {
    const video = localTrackRef.current.videoTrack;
    if (!video) return;
    const newState = !camOn;
    video.setEnabled(newState);
    setCamOn(newState);
  };

  const switchCamera = async () => {
    // switch camera by re-creating local video track with cameraId option
    try {
      const newFront = !frontCam;
      setFrontCam(newFront);
      // stop and close old
      const oldVideo = localTrackRef.current.videoTrack;
      oldVideo?.stop();
      oldVideo?.close();
      // create new camera track
      const cameraId = null; // let browser pick, or call enumerateDevices to get specific cameraId
      const { audioTrack, videoTrack } = await createLocalTracks({ cameraId, enableVideo: true });
      videoTrack.play(localVideoRef.current);
      // publish new track
      const client = clientRef.current;
      if (client) {
        await client.publish(videoTrack);
      }
    } catch (err) {
      console.error("Switch camera error", err);
    }
  };

  const handleEndCall = async () => {
    try {
      await leaveChannel();
    } catch (err) {}
    setStatus("Ended");
    endCall();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 p-4">
      <div className="bg-gray-900 rounded-xl w-full max-w-4xl p-4 relative">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-semibold">{type === "video" ? "Video Call" : "Voice Call"}</div>
            <div className="text-sm text-gray-400">{status} {remoteUserId ? `• remote ${remoteUserId}` : ""}</div>
          </div>
          <button className="text-white bg-red-600 px-3 py-1 rounded" onClick={handleEndCall}>End</button>
        </div>

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="col-span-2">
            <div className="bg-black rounded-lg overflow-hidden h-96 relative">
              {/* remote video */}
              <div ref={remoteVideoRef} className="w-full h-full" />
              {/* big overlay when no remote */}
              {!remoteUserId && <div className="absolute inset-0 flex items-center justify-center text-gray-500">Waiting for other user...</div>}
            </div>
            {/* chat / stream info could go here */}
          </div>

          <div className="flex flex-col gap-3">
            <div className="bg-gray-800 p-3 rounded-lg">
              <div className="text-sm text-gray-300">You</div>
              <div className="mt-2 w-full h-40 bg-black rounded overflow-hidden">
                <div ref={localVideoRef} className="w-full h-full" />
                {!camOn && <div className="absolute inset-0 flex items-center justify-center text-gray-400">Cam Off</div>}
              </div>
            </div>

            <div className="bg-gray-800 p-3 rounded-lg flex flex-col gap-2">
              <button onClick={toggleMic} className={`p-2 rounded ${muted ? "bg-red-600" : "bg-gray-700"}`}>{muted ? "Unmute" : "Mute"}</button>
              {type === "video" && <button onClick={toggleCam} className={`p-2 rounded ${!camOn ? "bg-red-600" : "bg-gray-700"}`}>{camOn ? "Turn cam off" : "Turn cam on"}</button>}
              {type === "video" && <button onClick={switchCamera} className="p-2 rounded bg-gray-700">Switch Camera</button>}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
