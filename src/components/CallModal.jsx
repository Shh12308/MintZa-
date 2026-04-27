import React, { useState, useEffect, useRef } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import {
  Mic, MicOff, Video, VideoOff, PhoneOff, Phone,
  User, MonitorSpeaker, Volume2, VolumeX, MessageCircle, RotateCw
} from "lucide-react";

// Import our new API utility
import { getAgoraToken } from "../utils/api"; 

const CallModal = ({ type, channelName, callingUser, onClose }) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [isConnected, setIsConnected] = useState(false);

  // --- AGORA REFS ---
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const clientRef = useRef(null);
  const localTracksRef = useRef(null);

  // --- 1. AGORA INITIALIZATION ---
  useEffect(() => {
    let client;
    let localTracks;

    const initCall = async () => {
      try {
        // 1. Generate a random UID for this user session
        const uid = Math.floor(Math.random() * 100000);

        // 2. Fetch Token and AppID from Backend
        const { token, appId } = await getAgoraToken(channelName, uid);

        // 3. Initialize Agora Client
        client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
        clientRef.current = client;

        // 4. Join Channel using Backend credentials
        await client.join(appId, channelName, token, uid);

        // 5. Create Tracks (Microphone/Camera)
        if (type === "video") {
          localTracks = await AgoraRTC.createMicrophoneAndCameraTracks();
        } else {
          localTracks = await AgoraRTC.createMicrophoneAudioTrack();
        }
        localTracksRef.current = localTracks;

        // 6. Play Local Video
        if (type === "video" && localTracks[1] && localVideoRef.current) {
          localTracks[1].play(localVideoRef.current);
        }

        // 7. Publish Tracks
        await client.publish(localTracks);

        // 8. Handle Remote Users
        client.on("user-published", async (user, mediaType) => {
          await client.subscribe(user, mediaType);
          if (mediaType === "video" && remoteVideoRef.current) {
            user.videoTrack.play(remoteVideoRef.current);
          }
          if (mediaType === "audio") {
            user.audioTrack.play();
          }
        });

        client.on("user-unpublished", (user) => {
           console.log("User left:", user);
        });

        setConnectionStatus("Connected");
        setIsConnected(true);

      } catch (error) {
        console.error("Agora Error:", error);
        setConnectionStatus("Failed");
      }
    };

    if (channelName) {
      initCall();
    }

    return () => {
      // Cleanup
      if (localTracks) {
        localTracks.forEach(track => track.close());
      }
      if (client) {
        client.leave();
      }
    };
  }, [channelName, type]);

  // --- HANDLERS ---
  const toggleMute = () => {
    const newState = !isMuted;
    setIsMuted(newState);
    // localTracks[0] is usually the Audio Track
    if (localTracksRef.current && localTracksRef.current[0]) {
        localTracksRef.current[0].setEnabled(!newState);
    }
  };

  const toggleCamera = () => {
    const newState = !isCameraOff;
    setIsCameraOff(newState);
    // localTracks[1] is usually the Video Track
    if (localTracksRef.current && localTracksRef.current[1]) {
        localTracksRef.current[1].setEnabled(!newState);
    }
  };

  const toggleSpeaker = () => setIsSpeakerOn(!isSpeakerOn);

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col relative overflow-hidden">
      
      {/* --- BACKGROUND LAYER --- */}
      {type === 'video' ? (
        <div className="absolute inset-0 bg-gray-900">
            {!isConnected && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/90 z-20">
                    <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
                </div>
            )}
            {/* Full Screen Remote Video */}
            <video 
              ref={remoteVideoRef} 
              className="w-full h-full object-cover" 
              autoPlay 
              playsInline 
            />
            {/* Gradient Overlay for readability */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60 pointer-events-none" />
        </div>
      ) : (
        // Audio Call Gradient Background
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-black">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-purple-600/20 rounded-full blur-[100px] animate-pulse" />
        </div>
      )}

      {/* --- HEADER (Floating Pill) --- */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-5 py-2.5 bg-white/10 backdrop-blur-md rounded-full border border-white/10 shadow-lg">
        <div className="relative">
          <img 
            src={`https://ui-avatars.com/api/?name=${callingUser}&background=random&color=fff&size=64`} 
            className="w-8 h-8 rounded-full border border-white/20"
            alt="Caller"
          />
          <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-black ${isConnected ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
        </div>
        <div className="flex flex-col">
            <span className="text-white text-sm font-semibold tracking-wide">{callingUser || "Unknown"}</span>
            <span className="text-white/70 text-xs font-medium">{connectionStatus}</span>
        </div>
      </div>

      {/* --- CENTER CONTENT (Audio Mode Only) --- */}
      {type === 'audio' && (
        <div className="flex-1 flex flex-col items-center justify-center z-10 px-6">
          <div className="relative w-48 h-48 mb-8">
            {/* Ripple Effect */}
            <div className={`absolute inset-0 bg-blue-500/30 rounded-full blur-2xl ${isConnected ? 'animate-ping' : 'hidden'}`}></div>
            
            <div className="relative w-full h-full rounded-full bg-gradient-to-b from-gray-700 to-gray-900 p-1 shadow-2xl">
                <img 
                    src={`https://ui-avatars.com/api/?name=${callingUser}&background=0D8ABC&color=fff&size=256`} 
                    alt="Caller" 
                    className="w-full h-full object-cover rounded-full border-4 border-black/50"
                />
            </div>
          </div>
        </div>
      )}

      {/* --- SELF VIEW (PIP - Video Only) --- */}
      {type === 'video' && (
        <div className="absolute top-20 right-4 z-30 group cursor-pointer">
            <div className="relative w-28 aspect-[3/4] bg-gray-800 rounded-2xl overflow-hidden shadow-2xl border border-white/10 transition-transform duration-300 group-hover:scale-105">
                {/* Drag Handle Visual */}
                <div className="absolute top-2 left-1/2 -translate-x-1/2 w-8 h-1 bg-white/20 rounded-full z-20" />
                
                {isCameraOff ? (
                    <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-500">
                        <VideoOff size={24} />
                    </div>
                ) : (
                    <video 
                        ref={localVideoRef} 
                        className="w-full h-full object-cover transform scale-x-[-1]" 
                        autoPlay 
                        playsInline 
                        muted 
                    />
                )}
            </div>
        </div>
      )}

      {/* --- BOTTOM CONTROLS (Floating Dock) --- */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-40 w-full max-w-md px-4">
        <div className="bg-white/10 backdrop-blur-xl border border-white/10 rounded-full p-2 shadow-2xl flex items-center justify-between gap-2">
            
            {/* 1. Left Side Actions (Mic / Message) */}
            <div className="flex items-center gap-2">
                <button
                    onClick={toggleMute}
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 ${isMuted ? 'bg-red-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
                >
                    {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
                </button>
                
                {/* Message Button (Visual only for aesthetics) */}
                <button className="w-12 h-12 rounded-full flex items-center justify-center bg-white/10 text-white hover:bg-white/20 transition-all duration-200 active:scale-90">
                    <MessageCircle size={20} />
                </button>
            </div>

            {/* 2. End Call (Prominent) */}
            <button
                onClick={onClose}
                className="w-16 h-16 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700 transition-all duration-200 shadow-[0_4px_15px_rgba(220,38,38,0.5)] active:scale-95 -mt-4 border-4 border-[#0f0f0f]"
            >
                <PhoneOff size={26} />
            </button>

            {/* 3. Right Side Actions (Video / Flip) */}
            <div className="flex items-center gap-2">
                {type === 'video' ? (
                    <>
                        <button
                            onClick={toggleCamera}
                            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 ${isCameraOff ? 'bg-red-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
                        >
                            {isCameraOff ? <VideoOff size={20} /> : <Video size={20} />}
                        </button>
                        <button className="w-12 h-12 rounded-full flex items-center justify-center bg-white/10 text-white hover:bg-white/20 transition-all duration-200 active:scale-90">
                            <RotateCw size={20} />
                        </button>
                    </>
                ) : (
                    <button
                        onClick={toggleSpeaker}
                        className="w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 bg-white/10 text-white hover:bg-white/20"
                    >
                        {isSpeakerOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
                    </button>
                )}
            </div>

        </div>
      </div>

    </div>
  );
};

export default CallModal;
