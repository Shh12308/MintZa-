import React, { useState, useEffect, useRef } from "react";
import { getAgoraToken, agoraClient } from "../utils/agoraToken";

import AgoraRTC from "agora-rtc-sdk-ng";
import {
  Mic, MicOff, Video, VideoOff, PhoneOff,
  ArrowSwitch, MonitorUp, MessageCircle, Heart,
  Speaker, Volume2, Users, Download, Smartphone
} from "lucide-react";

/* ---------------- Hook: Detect Native App Environment ---------------- */
const useIsNativeApp = () => {
  const [isNative, setIsNative] = useState(false);

  useEffect(() => {
    const checkNative = () => {
      // 1. React Native Detection (Common standard)
      if (window.ReactNativeWebView) return true;

      // 2. iOS WKWebView / Android WebView Detection
      const ua = navigator.userAgent;
      
      if (ua.includes("MyNativeApp/1.0")) return true; 

      if (window.webkit?.messageHandlers?.NativeBridge) return true;

      return false;
    };

    setIsNative(checkNative());
  }, []);

  return isNative;
};

/* ---------------- Helper: Format Time ---------------- */
const formatTime = (sec) => {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
};

/* ---------------- Component: Download App Upsell ---------------- */
const DownloadAppView = ({ channelName, callingUser, isGroup, onClose }) => {
  const handleDeepLink = () => {
    const deepLink = `myapp://call?channel=${channelName}&user=${callingUser}&group=${isGroup}`;
    window.location.href = deepLink;
    
    setTimeout(() => {
      // Fallback to app store if deep link fails
      // window.location.href = "https://apps.apple.com/..." 
    }, 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/95 z-[60] flex items-center justify-center p-6 text-center">
      <div className="bg-gray-900 border border-gray-800 rounded-3xl p-8 max-w-sm w-full shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-32 h-32 bg-blue-500/20 blur-3xl rounded-full" />

        <div className="relative z-10">
          <div className="w-20 h-20 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-lg shadow-blue-500/20">
            {isGroup ? <Users size={32} className="text-white" /> : <Smartphone size={32} className="text-white" />}
          </div>
          
          <h2 className="text-2xl font-bold text-white mb-2">Switch to App</h2>
          <p className="text-gray-400 mb-8 text-sm leading-relaxed">
            Video calls are only available on our native app. Join the call with better quality and features.
          </p>
          
          <button 
            onClick={handleDeepLink}
            className="w-full bg-white text-black font-bold py-4 rounded-xl hover:bg-gray-200 transition transform active:scale-95 flex items-center justify-center gap-2 mb-3"
          >
            <Download size={20} />
            Open in App
          </button>
          
          <button 
            onClick={onClose}
            className="w-full text-gray-500 text-sm font-medium py-3 hover:text-white transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Component: Main Stage Video ---------------- */
const MainStage = ({ user, isLocal }) => {
  const ref = useRef();

  useEffect(() => {
    if (ref.current && user?.videoTrack) {
      user.videoTrack.play(ref.current);
    }
    return () => {
      user.videoTrack?.stop();
    };
  }, [user?.videoTrack]);

  if (!user) return (
    <div className="w-full h-full bg-gray-900 flex items-center justify-center text-white/20">
      <Users size={48} />
      <p className="ml-2">Waiting for speaker...</p>
    </div>
  );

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
        {isLocal && <span className="text-xs bg-blue-500 px-1 rounded">You</span>}
        User {user.uid}
      </div>
    </div>
  );
};

/* ---------------- Main Call Modal ---------------- */
const CallModal = ({ type, channelName, callingUser, onClose, isGroup = false, initialToken}) => {
  const isNative = useIsNativeApp();

  // ✅ ALL HOOKS MUST BE DECLARED BEFORE ANY CONDITIONAL RETURNS
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [seconds, setSeconds] = useState(0);

  const [activeSpeakerUid, setActiveSpeakerUid] = useState(null);
  const [volumeLevels, setVolumeLevels] = useState({});

  const [cameraDevices, setCameraDevices] = useState([]);
  const [currentCameraId, setCurrentCameraId] = useState("");
  const [reactions, setReactions] = useState([]);

  const clientRef = useRef(null);
  const localTracksRef = useRef({ audio: null, video: null, screen: null });
  const localVideoRef = useRef();

  /* ---------------- Timer ---------------- */
  useEffect(() => {
    const interval = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  /* ---------------- Logic: Active Speaker Detection ---------------- */
  useEffect(() => {
    const interval = setInterval(() => {
      let maxVol = 0;
      let loudestUid = null;
      Object.entries(volumeLevels).forEach(([uid, level]) => {
        if (level > maxVol && level > 5) {
          maxVol = level;
          loudestUid = parseInt(uid);
        }
      });
      if (loudestUid && loudestUid !== activeSpeakerUid) {
        setActiveSpeakerUid(loudestUid);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [volumeLevels, activeSpeakerUid]);

  /* ---------------- Init Call ---------------- */
  useEffect(() => {
    // Guard clause: Do not initialize Agora if not in native app environment
    if (!isNative) return;
    
    if (!channelName) return;

    let client;
    let mounted = true;

    const initCall = async () => {
      try {
        const uid = Math.floor(Math.random() * 100000);
        let token;
        let appId;

        if (initialToken) {
          token = initialToken;
          appId = process.env.REACT_APP_AGORA_APP_ID;
        } else {
          const tokenData = await getAgoraToken(channelName, uid);
          token = tokenData.token;
          appId = tokenData.appId;
        }

        if (!mounted) return; 

        if (!appId) throw new Error("Agora App ID missing");

        client = AgoraRTC.createClient({
          mode: "rtc",
          codec: "vp8",
        });

        clientRef.current = client;

        // --- ADDED: Enable Volume Indicator ---
        client.enableAudioVolumeIndicator();

        // --- ADDED: Handle Remote Users ---
        client.on("user-published", async (user, mediaType) => {
          if (!mounted) return;
          await client.subscribe(user, mediaType);
          
          setRemoteUsers((prev) => {
            // Check if user already exists to avoid duplicates
            if (prev.find((u) => u.uid === user.uid)) return prev;
            return [...prev, user];
          });

          if (mediaType === "video" && isGroup && activeSpeakerUid === null) {
            // If this is the first user, set them as active speaker initially
            setActiveSpeakerUid(user.uid);
          }
        });

        client.on("user-unpublished", (user, mediaType) => {
          if (!mounted) return;
          setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid));
        });

        // --- ADDED: Handle Volume Indicators ---
        client.on("volume-indicator", (volumes) => {
          if (!mounted) return;
          const newLevels = {};
          volumes.forEach((volume) => {
            newLevels[volume.uid] = volume.level;
          });
          setVolumeLevels(newLevels);
        });

        // Join Channel
        await client.join(appId, channelName, token, uid);

        // Create Local Tracks
        const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
        localTracksRef.current.audio = audioTrack;

        let videoTrack = null;

        if (type === "video") {
          videoTrack = await AgoraRTC.createCameraVideoTrack();
          localTracksRef.current.video = videoTrack;
        }

        await client.publish([audioTrack, videoTrack].filter(Boolean));

        if (videoTrack && localVideoRef.current) {
          videoTrack.play(localVideoRef.current);
        }

        setConnectionStatus("Connected");
      } catch (err) {
        console.error(err);
        setConnectionStatus("Failed");
      }
    };

    initCall();

    return () => {
      mounted = false;
      // Stop and close tracks
      Object.values(localTracksRef.current).forEach((track) => {
        track?.stop();
        track?.close();
      });
      // Leave channel
      clientRef.current?.leave();
    };
  }, [channelName, type, isGroup, initialToken, isNative]);
  
  // ✅ AFTER ALL HOOKS, you can conditionally render
  if (!isNative) {
    return (
      <DownloadAppView
        channelName={channelName}
        callingUser={callingUser}
        isGroup={isGroup}
        onClose={onClose}
      />
    );
  }

  /* ---------------- Controls ---------------- */
  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    localTracksRef.current.audio?.setEnabled(!next);
  };

  const toggleCamera = () => {
    const next = !isCameraOff;
    setIsCameraOff(next);
    const track = localTracksRef.current.video;
    if (track) track.setEnabled(!next);
  };
  
  const toggleScreenShare = async () => {
    if (isSharing) {
      if (localTracksRef.current.screen) {
        localTracksRef.current.screen.close();
        await clientRef.current.unpublish(localTracksRef.current.screen);
        localTracksRef.current.screen = null;
      }
      if (localTracksRef.current.video && !isCameraOff) {
         await clientRef.current.publish(localTracksRef.current.video);
         if (localVideoRef.current) localTracksRef.current.video.play(localVideoRef.current);
      }
      setIsSharing(false);
    } else {
      try {
        const screenTrack = await AgoraRTC.createScreenVideoTrack();
        localTracksRef.current.screen = screenTrack;
        if (localTracksRef.current.video) await clientRef.current.unpublish(localTracksRef.current.video);
        await clientRef.current.publish(screenTrack);
        screenTrack.play(localVideoRef.current);
        screenTrack.on("track-ended", () => toggleScreenShare());
        setIsSharing(true);
      } catch (err) { console.error("Screen share failed", err); }
    }
  };

  const addReaction = (emoji) => {
    const id = Date.now();
    setReactions((prev) => [...prev, { id, emoji }]);
  };

  /* ---------------- UI Rendering ---------------- */
  let mainStageUser = null;
  let isLocalUserOnStage = false;

  if (isGroup) {
    // In Agora, the local user's volume in the volume-indicator event 
    // is usually represented by their assigned numeric UID.
    // We might need to fetch the local uid if we stored it, or approximate detection.
    // For now, let's assume if we are speaking loudly, we take stage.
    // A more robust way is to map the local UID to the volume check.
    
    // Simplified logic for demo:
    const localUid = clientRef.current?.uid; // Get actual local UID from client
    const localVolume = volumeLevels[localUid] || 0;

    if (localVolume > 10 && !isMuted) {
      isLocalUserOnStage = true;
    } else if (activeSpeakerUid) {
      mainStageUser = remoteUsers.find(u => u.uid === activeSpeakerUid);
    } else {
      if (remoteUsers.length > 0) mainStageUser = remoteUsers[0];
    }
  } else {
    mainStageUser = remoteUsers[0];
  }

  return (
    <div className="fixed inset-0 bg-black z-[50] flex flex-col overflow-hidden">
      
      <style>{`
        @keyframes floatUp {
          0% { transform: translate(-50%, 0) scale(0.5); opacity: 0; }
          20% { opacity: 1; transform: translate(-50%, -20px) scale(1.2); }
          100% { transform: translate(-50%, -200px) scale(1); opacity: 0; }
        }
      `}</style>

      {/* --- Header --- */}
      <div className="absolute top-0 left-0 w-full p-4 z-20 bg-gradient-to-b from-black/70 to-transparent flex justify-between items-start pointer-events-none">
        <div className="pointer-events-auto">
          <h2 className="font-bold text-white text-lg drop-shadow-md flex items-center gap-2">
            {callingUser}
            {isGroup && <span className="text-xs bg-red-600 px-2 py-0.5 rounded text-white">LIVE</span>}
          </h2>
          <p className="text-xs text-white/80 drop-shadow-md">
            {connectionStatus === "Connected" ? formatTime(seconds) : connectionStatus} 
            {isGroup && ` • ${remoteUsers.length + 1}`} {/* +1 for local user */}
          </p>
        </div>
        
        <div className="pointer-events-auto flex gap-2">
            <button className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition">
                <MessageCircle size={20} />
            </button>
            {isGroup && (
                <button className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition">
                    <Users size={20} />
                </button>
            )}
        </div>
      </div>

      {/* --- Main Content Area --- */}
      <div className="flex-1 flex relative">
        
        {/* 1. The Main Stage */}
        <div className="flex-1 relative bg-gray-900">
            {isLocalUserOnStage ? (
                 <div className="w-full h-full relative">
                    <div ref={localVideoRef} className="w-full h-full object-cover transform -scale-x-100" />
                    <div className="absolute bottom-4 left-4 bg-black/50 text-white px-2 py-1 rounded text-sm">You (Speaking)</div>
                 </div>
            ) : (
                <MainStage user={mainStageUser} />
            )}

            {/* Reactions Overlay */}
            <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
                {reactions.map((r) => (
                <div key={r.id} className="absolute bottom-24 left-1/2 transform -translate-x-1/2 text-6xl animate-float-up">
                    {r.emoji}
                </div>
                ))}
            </div>
        </div>

        {/* 2. Sidebar (Group Only) */}
        {isGroup && (
            <div className="hidden md:flex w-64 bg-black/40 backdrop-blur-xl border-l border-white/10 flex-col absolute right-0 top-0 bottom-20 z-10">
                <div className="p-4 border-b border-white/10">
                    <h3 className="text-white font-semibold text-sm">Participants ({remoteUsers.length + 1})</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    {/* Local User in Sidebar */}
                    <div className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer ${isLocalUserOnStage ? 'bg-white/10' : 'hover:bg-white/5'}`}>
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">You</div>
                        <div className="text-white text-sm">You</div>
                    </div>
                    {/* Remote Users in Sidebar */}
                    {remoteUsers.map((user) => (
                        <div key={user.uid} className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer ${mainStageUser?.uid === user.uid ? 'bg-white/10' : 'hover:bg-white/5'}`}>
                            <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-white font-bold text-sm">{String(user.uid).slice(-2)}</div>
                            <div className="text-white text-sm">User {user.uid}</div>
                        </div>
                    ))}
                </div>
            </div>
        )}
      </div>

      {/* --- Controls Bar --- */}
      <div className="h-20 absolute bottom-0 w-full bg-gradient-to-t from-black via-black/80 to-transparent flex items-center justify-center gap-4 z-40">
        <button onClick={toggleMute} className={`p-3 rounded-full ${isMuted ? "bg-red-500" : "bg-white/20"} text-white transition`}>
            {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
        </button>

        {type === "video" && (
            <>
                <button onClick={toggleCamera} className={`p-3 rounded-full ${isCameraOff ? "bg-red-500" : "bg-white/20"} text-white transition`}>
                    {isCameraOff ? <VideoOff size={20} /> : <Video size={20} />}
                </button>
                {!isGroup && <button onClick={toggleScreenShare} className={`p-3 rounded-full ${isSharing ? "bg-blue-600" : "bg-white/20"} text-white transition`}><MonitorUp size={20} /></button>}
            </>
        )}

        <button onClick={onClose} className="p-4 rounded-full bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-600/30 transition transform scale-110">
            <PhoneOff size={24} />
        </button>

        <button onClick={() => addReaction("❤️")} className="p-3 rounded-full bg-gradient-to-br from-pink-500 to-red-500 text-white shadow-lg shadow-pink-500/40 hover:scale-110 transition">
            <Heart size={20} fill="white" />
        </button>
      </div>
    </div>
  );
};

export default CallModal;
