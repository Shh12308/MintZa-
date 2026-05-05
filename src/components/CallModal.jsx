import React, { useState, useEffect, useRef } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import { callHandler } from "../services/callHandler";
import {
  Mic, MicOff, Video, VideoOff, PhoneOff,
  Volume2, VolumeX
} from "lucide-react";
import { getAgoraToken } from "../utils/api";   // FIXED: uses our new utility

const CallModal = ({ type, channelName, callingUser, onClose }) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [remoteUsers, setRemoteUsers] = useState([]);

  const clientRef = useRef(null);
  const localTracksRef = useRef([]);

  useEffect(() => {
    let client;

    const initCall = async () => {
      try {
        const uid = Math.floor(Math.random() * 100000);
        const { token, appId } = await getAgoraToken(channelName, uid);

        client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
        clientRef.current = client;

        client.on("connection-state-change", (curState) => {
          setConnectionStatus(curState === "CONNECTED" ? "Connected" : curState === "DISCONNECTED" ? "Reconnecting..." : "Connecting...");
        });

        client.on("user-published", async (user, mediaType) => {
          await client.subscribe(user, mediaType);
          setRemoteUsers(prev => prev.find(u => u.uid === user.uid) ? prev : [...prev, user]);
          if (mediaType === "audio") user.audioTrack?.play();
        });

        client.on("user-unpublished", (user) => setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid)));
        client.on("user-left", (user) => setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid)));

        await client.join(appId, channelName, token, uid);

        let tracks;
        if (type === "video") {
          tracks = await AgoraRTC.createMicrophoneAndCameraTracks();
        } else {
          tracks = [await AgoraRTC.createMicrophoneAudioTrack()];
        }

        localTracksRef.current = tracks;
        await client.publish(tracks);
        setConnectionStatus("Connected");
      } catch (err) {
        console.error("Agora Error:", err);
        setConnectionStatus("Failed: " + err.message);
      }
    };

    if (channelName) initCall();
    return () => {
      localTracksRef.current.forEach(track => track.close());
      clientRef.current?.leave();
    };
  }, [channelName, type]);

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    localTracksRef.current[0]?.setEnabled(!next);
  };

  const toggleCamera = () => {
    const next = !isCameraOff;
    setIsCameraOff(next);
    if (localTracksRef.current[1]) localTracksRef.current[1].setEnabled(!next);
  };

  return (
    <div className="fixed inset-0 bg-black flex flex-col z-[200]">
      <div className="text-white text-center p-4 font-medium">{callingUser} — {connectionStatus}</div>

      {type === "video" && (
        <div className="flex-1 grid grid-cols-2 gap-2 p-2">
          <div className="bg-gray-800 relative rounded-xl overflow-hidden"
            ref={el => { if (el && localTracksRef.current[1]) localTracksRef.current[1].play(el); }} />
          {remoteUsers.map(user => (
            <div key={user.uid} className="bg-gray-900 relative rounded-xl overflow-hidden"
              ref={el => { if (el && user.videoTrack) user.videoTrack.play(el); }} />
          ))}
        </div>
      )}

      {type === "audio" && (
        <div className="flex-1 flex items-center justify-center text-white">
          <div className="text-center">
            <div className="w-24 h-24 rounded-full bg-gray-800 mx-auto mb-4 flex items-center justify-center text-3xl">📞</div>
            <p className="text-lg font-bold">{callingUser}</p>
            <p className="text-sm text-white/50">{remoteUsers.length} participant(s)</p>
          </div>
        </div>
      )}

      <div className="flex justify-center gap-6 p-8">
        <button onClick={toggleMute} className={`p-4 rounded-full ${isMuted ? 'bg-red-500' : 'bg-white/10'} text-white transition`}>
          {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
        </button>
        {type === "video" && (
          <button onClick={toggleCamera} className={`p-4 rounded-full ${isCameraOff ? 'bg-red-500' : 'bg-white/10'} text-white transition`}>
            {isCameraOff ? <VideoOff size={24} /> : <Video size={24} />}
          </button>
        )}
        <button onClick={onClose} className="p-4 rounded-full bg-red-600 text-white transition hover:bg-red-700">
          <PhoneOff size={24} />
        </button>
      </div>
    </div>
  );
};

export default CallModal;
