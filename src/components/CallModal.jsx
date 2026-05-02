import React, { useState, useEffect, useRef } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import {
  Mic, MicOff, Video, VideoOff, PhoneOff,
  Volume2, VolumeX
} from "lucide-react";
import { getAgoraToken } from "../utils/api";

const CallModal = ({ type, channelName, callingUser, onClose }) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [isConnected, setIsConnected] = useState(false);

  const [remoteUsers, setRemoteUsers] = useState([]);

  const clientRef = useRef(null);
  const localTracksRef = useRef([]);

  // --- INIT ---
  useEffect(() => {
    let client;

    const initCall = async () => {
      try {
        const uid = Math.floor(Math.random() * 100000);

        const { token, appId } = await getAgoraToken(channelName, uid);
        console.log("Agora creds:", { token, appId });

        client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
        clientRef.current = client;

        // 🔁 CONNECTION EVENTS
        client.on("connection-state-change", (curState, prevState) => {
          console.log("Connection:", prevState, "→", curState);

          if (curState === "CONNECTED") {
            setConnectionStatus("Connected");
            setIsConnected(true);
          }

          if (curState === "DISCONNECTED") {
            setConnectionStatus("Reconnecting...");
            setIsConnected(false);
          }
        });

        // 👥 USER JOIN
        client.on("user-published", async (user, mediaType) => {
          await client.subscribe(user, mediaType);

          setRemoteUsers(prev => {
            const exists = prev.find(u => u.uid === user.uid);
            if (exists) return prev;
            return [...prev, user];
          });

          if (mediaType === "audio") {
            user.audioTrack?.play();
          }
        });

        // 👋 USER LEAVE
        client.on("user-unpublished", (user) => {
          setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid));
        });

        client.on("user-left", (user) => {
          setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid));
        });

        await client.join(appId, channelName, token, uid);

        // 🎤 TRACKS (SAFE ARRAY)
        let tracks = [];

        if (type === "video") {
          tracks = await AgoraRTC.createMicrophoneAndCameraTracks();
        } else {
          const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
          tracks = [audioTrack];
        }

        localTracksRef.current = tracks;

        await client.publish(tracks);

        setConnectionStatus("Connected");
        setIsConnected(true);

      } catch (err) {
        console.error("Agora Error:", err);
        setConnectionStatus("Failed");
      }
    };

    if (channelName) initCall();

    return () => {
      localTracksRef.current.forEach(track => track.close());
      clientRef.current?.leave();
    };
  }, [channelName, type]);

  // --- CONTROLS ---
  const toggleMute = () => {
    const newState = !isMuted;
    setIsMuted(newState);
    localTracksRef.current[0]?.setEnabled(!newState);
  };

  const toggleCamera = () => {
    const newState = !isCameraOff;
    setIsCameraOff(newState);
    localTracksRef.current[1]?.setEnabled(!newState);
  };

  const toggleSpeaker = () => setIsSpeakerOn(!isSpeakerOn);

  // --- RENDER ---
  return (
    <div className="fixed inset-0 bg-black flex flex-col">

      {/* STATUS */}
      <div className="text-white text-center p-2">
        {callingUser} — {connectionStatus}
      </div>

      {/* VIDEO GRID */}
      {type === "video" && (
        <div className="flex-1 grid grid-cols-2 gap-2 p-2">

          {/* LOCAL */}
          <div className="bg-gray-800 relative">
            <div
              ref={el => {
                if (el && localTracksRef.current[1]) {
                  localTracksRef.current[1].play(el);
                }
              }}
              className="w-full h-full"
            />
          </div>

          {/* REMOTES */}
          {remoteUsers.map(user => (
            <div key={user.uid} className="bg-gray-900">
              <div
                ref={el => {
                  if (el && user.videoTrack) {
                    user.videoTrack.play(el);
                  }
                }}
                className="w-full h-full"
              />
            </div>
          ))}
        </div>
      )}

      {/* AUDIO MODE */}
      {type === "audio" && (
        <div className="flex-1 flex items-center justify-center text-white">
          Audio Call ({remoteUsers.length} users)
        </div>
      )}

      {/* CONTROLS */}
      <div className="flex justify-center gap-4 p-4">

        <button onClick={toggleMute}>
          {isMuted ? <MicOff /> : <Mic />}
        </button>

        {type === "video" && (
          <button onClick={toggleCamera}>
            {isCameraOff ? <VideoOff /> : <Video />}
          </button>
        )}

        <button onClick={toggleSpeaker}>
          {isSpeakerOn ? <Volume2 /> : <VolumeX />}
        </button>

        <button onClick={onClose} className="text-red-500">
          <PhoneOff />
        </button>
      </div>

    </div>
  );
};

export default CallModal;
