import React, { useState, useEffect, useRef } from "react";
import AgoraRTC from "agora-rtc-sdk-ng"; // 1. Import Agora
import {
  Mic, MicOff, Video, VideoOff, PhoneOff, Phone, 
  User, MonitorSpeaker, Volume2, VolumeX
} from "lucide-react";

// --- CONFIGURATION ---
// REPLACE THIS WITH YOUR ACTUAL AGORA APP ID
const AGORA_APP_ID = "YOUR_AGORA_APP_ID"; 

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
        // A. Create Client
        client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
        clientRef.current = client;

        // B. Join Channel (Using null token for temporary dev testing, or fetch from server)
        // Note: In production, you need a Token and UID from your backend
        const uid = await client.join(AGORA_APP_ID, channelName, null, null);

        // C. Create Local Tracks (Mic & Camera)
        if (type === "video") {
          localTracks = await AgoraRTC.createMicrophoneAndCameraTracks();
        } else {
          localTracks = await AgoraRTC.createMicrophoneAudioTrack();
        }
        localTracksRef.current = localTracks;

        // D. Play Local Video (Self View)
        if (type === "video" && localVideoRef.current) {
          localTracks[1].play(localVideoRef.current);
        }

        // E. Publish Local Tracks
        await client.publish(localTracks);

        // F. Handle Remote User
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

    // Cleanup: Leave channel when modal closes
    return () => {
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
    
    // 2. Update Agora Track
    if (localTracksRef.current && localTracksRef.current[0]) {
        localTracksRef.current[0].setEnabled(newState);
    }
  };

  const toggleCamera = () => {
    const newState = !isCameraOff;
    setIsCameraOff(newState);

    // 2. Update Agora Track
    if (localTracksRef.current && localTracksRef.current[1]) {
        localTracksRef.current[1].setEnabled(newState);
    }
  };

  const toggleSpeaker = () => setIsSpeakerOn(!isSpeakerOn);

  return (
    <div className="fixed inset-0 z-[100] bg-[#0f0f0f] flex flex-col items-center justify-between p-6 animate-fade-in relative overflow-hidden">
      
      {/* Background Blur Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-gray-900/50 to-gray-950 pointer-events-none" />

      {/* --- HEADER --- */}
      <div className="relative z-10 w-full flex justify-between items-center p-4">
        <div className="flex flex-col">
          <span className="text-white text-2xl font-bold">{callingUser || "Unknown"}</span>
          <span className={`text-sm font-medium flex items-center gap-2 ${isConnected ? 'text-green-400' : 'text-gray-400'}`}>
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-yellow-400 animate-pulse'}`}></span>
            {connectionStatus}
          </span>
        </div>
        
        {/* Optional: Swap Camera Button (Placeholder for flip logic) */}
        {type === 'video' && (
          <button className="p-3 bg-gray-800/80 rounded-full text-white hover:bg-gray-700 backdrop-blur-sm transition">
            <MonitorSpeaker size={20} />
          </button>
        )}
      </div>

      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex-1 w-full flex flex-col items-center justify-center relative z-10">
        
        {type === 'video' ? (
          // VIDEO CALL UI
          <div className="relative w-full h-full max-w-4xl flex items-center justify-center">
            {/* Remote Stream */}
            <div className="w-full h-full bg-gray-800 rounded-3xl overflow-hidden relative border border-gray-700 shadow-2xl flex items-center justify-center">
              {!isConnected && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-20">
                  <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                  <p className="text-white font-medium">Connecting video feed...</p>
                </div>
              )}
              
              {/* REAL VIDEO ELEMENT */}
              <video 
                ref={remoteVideoRef} 
                className="w-full h-full object-cover" 
                autoPlay 
                playsInline 
              />
            </div>

            {/* Self View (Picture in Picture) */}
            <div className="absolute bottom-8 right-8 w-32 h-44 bg-gray-900 rounded-xl overflow-hidden border-2 border-gray-700 shadow-lg z-30">
               {isCameraOff ? (
                 <div className="w-full h-full flex items-center justify-center bg-gray-800">
                    <VideoOff className="text-gray-500" size={24} />
                 </div>
               ) : (
                 <div className="w-full h-full">
                    {/* REAL LOCAL VIDEO ELEMENT */}
                    <video 
                      ref={localVideoRef} 
                      className="w-full h-full object-cover" 
                      autoPlay 
                      playsInline 
                      muted 
                    />
                 </div>
               )}
            </div>
          </div>
        ) : (
          // AUDIO CALL UI
          <div className="flex flex-col items-center justify-center space-y-8 animate-fade-in-up">
            <div className="relative">
              {/* Pulse Effect */}
              <div className={`absolute inset-0 bg-blue-500/20 rounded-full blur-2xl ${isConnected ? 'animate-pulse' : ''}`}></div>
              
              <div className="w-40 h-40 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 border-4 border-gray-800 shadow-2xl overflow-hidden relative z-10 flex items-center justify-center">
                <img 
                  src={`https://ui-avatars.com/api/?name=${callingUser}&background=0D8ABC&color=fff&size=128`} 
                  alt="Caller" 
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-bold text-white">{callingUser}</h2>
              <p className="text-gray-400 text-lg">
                {isConnected ? "Connected" : connectionStatus}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* --- CONTROLS FOOTER --- */}
      <div className="relative z-10 w-full flex justify-center items-center gap-6 pb-8 pt-4 bg-gradient-to-t from-gray-950 via-gray-950 to-transparent">
        
        {/* Mute Toggle */}
        <button
          onClick={toggleMute}
          className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${isMuted ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-gray-800 text-white hover:bg-gray-700'}`}
        >
          {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
        </button>

        {/* End Call Button */}
        <button
          onClick={onClose}
          className="w-20 h-20 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700 transition-all duration-300 transform hover:scale-105 shadow-[0_0_20px_rgba(220,38,38,0.5)]"
        >
          <PhoneOff size={32} />
        </button>

        {/* Right Side Actions */}
        {type === 'audio' ? (
           // Speaker Toggle for Audio
           <button
            onClick={toggleSpeaker}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${!isSpeakerOn ? 'bg-gray-800 text-white hover:bg-gray-700' : 'bg-gray-800 text-white hover:bg-gray-700'}`}
          >
            {isSpeakerOn ? <Volume2 size={24} /> : <VolumeX size={24} />}
          </button>
        ) : (
          // Camera Toggle for Video
          <button
            onClick={toggleCamera}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${isCameraOff ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-gray-800 text-white hover:bg-gray-700'}`}
          >
            {isCameraOff ? <VideoOff size={24} /> : <Video size={24} />}
          </button>
        )}

      </div>
    </div>
  );
};

export default CallModal;
