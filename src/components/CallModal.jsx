import React, { useEffect, useRef, useState, useCallback } from "react";
import { useAgora } from "../hooks/useAgora";
import { useCall } from "../contexts/CallContext";
import { useCallOverlay } from "../contexts/CallOverlayContext";
import { Capacitor } from '@capacitor/core';
// Import your custom services
import { callHandler } from "../services/callHandler"; 
import { pushHandler } from "../services/pushHandler";
import { FiMic, FiMicOff, FiVideo, FiVideoOff, FiPhone, FiMonitor, FiMessageSquare, FiMaximize, FiMinimize, FiSettings, FiShare2, FiCamera, FiVolume2, FiVolumeX } from "react-icons/fi";
import { MdFlipCameraIos } from "react-icons/md";
import { BiHappy } from "react-icons/bi";
import { MdScreenShare } from "react-icons/md";

export default function CallModal({ onClose, type = "video", channelName, callingUser }) {
  const localVideoRef = useRef();
  const remoteVideoRef = useRef();
  const screenShareRef = useRef();
  const wakeLockRef = useRef(null);
  
  const [status, setStatus] = useState("Connecting...");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(type === "video");
  const [frontCam, setFrontCam] = useState(true);
  const [muted, setMuted] = useState(false);
  const [remoteUserId, setRemoteUserId] = useState(null);
  const [callDuration, setCallDuration] = useState(0);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isPipMode, setIsPipMode] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [networkQuality, setNetworkQuality] = useState({ uplink: 0, downlink: 0 });
  const [showReactions, setShowReactions] = useState(false);
  const [remoteVolume, setRemoteVolume] = useState(50);
  const [isRecording, setIsRecording] = useState(false);
  const [availableCameras, setAvailableCameras] = useState([]);
  const [selectedCamera, setSelectedCamera] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [videoQuality, setVideoQuality] = useState("720p");
  const [stats, setStats] = useState({ bitrate: 0, packetsLost: 0, rtt: 0 });
  const [isMinimized, setIsMinimized] = useState(false);
  const [pipPosition, setPipPosition] = useState({ x: 20, y: 20 });
  
  const pipRef = useRef(null);
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  
  const { joinChannel, createLocalTracks, publishLocalTracks, leaveChannel, localTrackRef, clientRef } = useAgora();
  const { endCall } = useCall();
  const { moveCall } = useCallOverlay();

  // --- 1. Wake Lock Management (Critical for PWA/Capacitor Wake Up) ---
  useEffect(() => {
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          // Release any existing lock first
          if (wakeLockRef.current) {
            await wakeLockRef.current.release();
          }
          // Request new lock
          wakeLockRef.current = await navigator.wakeLock.request('screen');
          console.log('Wake Lock is active');
        }
      } catch (err) {
        console.error(`Wake Lock error: ${err.name}, ${err.message}`);
      }
    };

    const releaseWakeLock = async () => {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
        console.log('Wake Lock released');
      }
    };

    // Enable lock if call is live
    if (status === "Live") {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }

    // Handle visibility change (App waking up from background)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && status === "Live") {
        console.log('App visible, re-requesting Wake Lock');
        requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releaseWakeLock();
    };
  }, [status]);

  // --- 2. Service Integration (CallHandler & PushHandler) ---
  useEffect(() => {
    let isMounted = true;
    let pushListener = null;

    const initServices = async () => {
      try {
        // A. Initialize Push Handler for Incoming Calls
        if (pushHandler && typeof pushHandler.addListener === 'function') {
          pushListener = await pushHandler.addListener('incomingCall', (data) => {
            console.log('Push Notification received for channel:', data.channelName);
            
            // If the incoming call matches this modal's channel, wake up the UI
            if (data.channelName === channelName && isMounted) {
              setIsMinimized(false); // Maximize modal
              setStatus("Incoming Call");
              
              // If using Capacitor local notifications to wake screen, ensure focus
              if (Capacitor.isNativePlatform()) {
                 // Optional: Logic to bring app to foreground if supported by OS
              }
            }
          });
        }

        // B. Initialize Call Handler to manage Active Call State
        if (callHandler && typeof callHandler.initialize === 'function') {
          await callHandler.initialize({
            channelName,
            uid: localTrackRef.current?.uid, // Pass current user ID if available
            callbacks: {
              onWakeUp: () => {
                // Triggered by the service if a call event occurs while app is backgrounded
                console.log('CallHandler: Wake Up trigger received');
                if(isMounted) setIsMinimized(false);
              },
              onRemoteEndCall: () => {
                // Triggered if the remote user hangs up via the service
                console.log('CallHandler: Remote user ended call');
                if(isMounted) handleEndCall();
              }
            }
          });
        }

      } catch (error) {
        console.error("Error connecting to services:", error);
      }
    };

    initServices();

    return () => {
      isMounted = false;
      // Cleanup Push Listener
      if (pushListener && pushListener.remove) {
        pushListener.remove();
      }
      // Cleanup Call Handler
      if (callHandler && callHandler.destroy) {
        callHandler.destroy();
      }
    };
  }, [channelName]); // Re-run if channel changes

  // --- End Integration ---

  // Format call duration
  const formatDuration = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
  };

  // Handle PiP dragging
  const handleMouseDown = (e) => {
    if (!isPipMode) return;
    isDragging.current = true;
    dragStart.current = {
      x: e.clientX - pipPosition.x,
      y: e.clientY - pipPosition.y
    };
  };

  const handleMouseMove = useCallback((e) => {
    if (!isDragging.current || !isPipMode) return;
    setPipPosition({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y
    });
  }, [isPipMode, pipPosition]);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
    moveCall(pipPosition);
  }, [pipPosition, moveCall]);

  useEffect(() => {
    if (isPipMode) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isPipMode, handleMouseMove, handleMouseUp]);

  const getAvailableCameras = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter(device => device.kind === 'videoinput');
      setAvailableCameras(cameras);
      if (cameras.length > 0 && !selectedCamera) {
        setSelectedCamera(cameras[0].deviceId);
      }
    } catch (error) {
      console.error("Error enumerating cameras:", error);
    }
  };

  useEffect(() => {
    let interval;
    if (status === "Live") {
      interval = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [status]);

  useEffect(() => {
    let interval;
    if (status === "Live") {
      interval = setInterval(() => {
        setNetworkQuality({
          uplink: Math.floor(Math.random() * 5) + 1,
          downlink: Math.floor(Math.random() * 5) + 1
        });
        setStats({
          bitrate: Math.floor(Math.random() * 2000) + 500,
          packetsLost: Math.floor(Math.random() * 3),
          rtt: Math.floor(Math.random() * 100) + 10
        });
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [status]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await getAvailableCameras();
        
        const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/calls/token`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ channel: channelName })
        });
        const data = await res.json();
        if (!data.token) throw new Error("No token from server");

        setStatus("Joining...");
        const client = await joinChannel({ appId: data.appId, token: data.token, channel: data.channel, uid: data.uid });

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
          setRemoteUserId(null);
        });

        const tracks = await createLocalTracks({ 
          enableVideo: type === "video",
          cameraId: selectedCamera || undefined
        });
        if (tracks.videoTrack && localVideoRef.current) {
          tracks.videoTrack.play(localVideoRef.current);
        }

        await publishLocalTracks(client);
        setStatus("Live");
      } catch (err) {
        console.error("Call join error:", err);
        setStatus("Error");
      }
    })();

    return () => { if (mounted) mounted = false; };
  }, [channelName, selectedCamera]);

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
    try {
      const newFront = !frontCam;
      setFrontCam(newFront);
      
      if (availableCameras.length === 0) {
        await getAvailableCameras();
      }
      
      const currentIndex = availableCameras.findIndex(cam => cam.deviceId === selectedCamera);
      const nextIndex = (currentIndex + 1) % availableCameras.length;
      const nextCamera = availableCameras[nextIndex].deviceId;
      
      setSelectedCamera(nextCamera);
      
      const oldVideo = localTrackRef.current.videoTrack;
      oldVideo?.stop();
      oldVideo?.close();
      
      const { audioTrack, videoTrack } = await createLocalTracks({ 
        cameraId: nextCamera,
        enableVideo: true 
      });
      
      videoTrack.play(localVideoRef.current);
      
      const client = clientRef.current;
      if (client) {
        await client.publish(videoTrack);
      }
    } catch (err) {
      console.error("Switch camera error", err);
    }
  };

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        const screenTrack = await createLocalTracks({ 
          enableVideo: true, 
          screen: true 
        });
        
        if (screenTrack.videoTrack && screenShareRef.current) {
          screenTrack.videoTrack.play(screenShareRef.current);
          setIsScreenSharing(true);
          
          const client = clientRef.current;
          if (client) {
            await client.publish(screenTrack.videoTrack);
          }
        }
      } else {
        setIsScreenSharing(false);
      }
    } catch (err) {
      console.error("Screen share error", err);
    }
  };

  const toggleRecording = async () => {
    try {
      if (!isRecording) {
        setIsRecording(true);
      } else {
        setIsRecording(false);
      }
    } catch (err) {
      console.error("Recording error", err);
    }
  };

  const sendMessage = () => {
    if (!messageInput.trim()) return;
    
    const newMessage = {
      id: Date.now(),
      text: messageInput,
      sender: "me",
      timestamp: new Date()
    };
    
    setChatMessages(prev => [...prev, newMessage]);
    setMessageInput("");
  };

  const sendReaction = (emoji) => {
    setShowReactions(false);
  };

  const handleEndCall = async () => {
    try {
      await leaveChannel();
    } catch (err) {}
    setStatus("Ended");
    endCall();
    onClose();
  };

  const togglePipMode = () => {
    setIsPipMode(!isPipMode);
    setIsMinimized(!isMinimized);
  };

  const changeVideoQuality = (quality) => {
    setVideoQuality(quality);
  };

  if (isMinimized) {
    return (
      <div 
        ref={pipRef}
        className="fixed z-50 bg-gray-900 rounded-lg shadow-xl overflow-hidden"
        style={{ 
          width: '300px', 
          height: '200px',
          left: `${pipPosition.x}px`,
          top: `${pipPosition.y}px`,
          cursor: isDragging.current ? 'grabbing' : 'grab'
        }}
        onMouseDown={handleMouseDown}
      >
        <div className="relative h-full">
          <div ref={remoteVideoRef} className="w-full h-full" />
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-2">
            <div className="flex justify-between items-center">
              <div className="text-white text-sm">{callingUser}</div>
              <div className="flex gap-1">
                <button 
                  onClick={toggleMic} 
                  className="p-1 rounded-full bg-black bg-opacity-50 text-white"
                >
                  {muted ? <FiMicOff size={16} /> : <FiMic size={16} />}
                </button>
                <button 
                  onClick={togglePipMode}
                  className="p-1 rounded-full bg-black bg-opacity-50 text-white"
                >
                  <FiMaximize size={16} />
                </button>
                <button 
                  onClick={handleEndCall}
                  className="p-1 rounded-full bg-red-600 text-white"
                >
                  <FiPhone size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 p-4">
      <div className="bg-gray-900 rounded-xl w-full max-w-6xl p-4 relative">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-semibold text-white">{type === "video" ? "Video Call" : "Voice Call"}</div>
            <div className="text-sm text-gray-400">
              {status} {remoteUserId ? `• ${callingUser}` : ""} • {formatDuration(callDuration)}
            </div>
            <div className="flex items-center mt-1">
              <div className="text-xs text-gray-400 mr-2">Network:</div>
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <div 
                    key={i} 
                    className={`w-1.5 h-3 rounded-sm mr-0.5 ${
                      i < networkQuality.uplink 
                        ? i < 2 ? 'bg-red-500' : i < 4 ? 'bg-yellow-500' : 'bg-green-500'
                        : 'bg-gray-700'
                    }`}
                  />
                ))}
              </div>
              {isRecording && (
                <div className="ml-3 flex items-center text-red-500">
                  <div className="w-2 h-2 bg-red-500 rounded-full mr-1 animate-pulse"></div>
                  <span className="text-xs">REC</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={togglePipMode}
              className="text-white bg-gray-700 p-2 rounded-full"
              title="Picture in Picture"
            >
              <FiMinimize />
            </button>
            <button 
              onClick={() => setShowSettings(!showSettings)}
              className="text-white bg-gray-700 p-2 rounded-full"
              title="Settings"
            >
              <FiSettings />
            </button>
            <button className="text-white bg-red-600 px-3 py-1 rounded-full flex items-center gap-1" onClick={handleEndCall}>
              <FiPhone /> End
            </button>
          </div>
        </div>

        {showSettings && (
          <div className="mt-4 p-3 bg-gray-800 rounded-lg">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-gray-300 mb-2">Video Quality</div>
                <select 
                  value={videoQuality} 
                  onChange={(e) => changeVideoQuality(e.target.value)}
                  className="w-full bg-gray-700 text-white p-2 rounded"
                >
                  <option value="1080p">1080p</option>
                  <option value="720p">720p</option>
                  <option value="480p">480p</option>
                  <option value="360p">360p</option>
                </select>
              </div>
              <div>
                <div className="text-sm text-gray-300 mb-2">Camera</div>
                <select 
                  value={selectedCamera} 
                  onChange={(e) => setSelectedCamera(e.target.value)}
                  className="w-full bg-gray-700 text-white p-2 rounded"
                >
                  {availableCameras.map(camera => (
                    <option key={camera.deviceId} value={camera.deviceId}>
                      {camera.label || `Camera ${availableCameras.indexOf(camera) + 1}`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="text-sm text-gray-300 mb-2">Remote Volume</div>
                <div className="flex items-center">
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={remoteVolume}
                    onChange={(e) => setRemoteVolume(e.target.value)}
                    className="flex-1 mr-2"
                  />
                  <span className="text-white text-sm w-10">{remoteVolume}%</span>
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-300 mb-2">Stats</div>
                <div className="text-xs text-gray-400">
                  Bitrate: {stats.bitrate} kbps | 
                  Lost: {stats.packetsLost}% | 
                  RTT: {stats.rtt}ms
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className={`col-span-${showChat ? "2" : "3"}`}>
            <div className="bg-black rounded-lg overflow-hidden h-96 lg:h-[500px] relative">
              <div ref={remoteVideoRef} className="w-full h-full" />
              {isScreenSharing && (
                <div ref={screenShareRef} className="absolute inset-0 w-full h-full" />
              )}
              {!remoteUserId && (
                <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                  Waiting for {callingUser} to join...
                </div>
              )}
              <div className="absolute top-3 right-3 bg-black bg-opacity-50 rounded p-1">
                <div className="flex items-center text-white text-xs">
                  <FiVolume2 className="mr-1" />
                  <span>{remoteVolume}%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="bg-gray-800 p-3 rounded-lg">
              <div className="text-sm text-gray-300">You</div>
              <div className="mt-2 w-full h-40 bg-black rounded overflow-hidden relative">
                <div ref={localVideoRef} className="w-full h-full" />
                {!camOn && (
                  <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                    <FiVideoOff size={24} />
                  </div>
                )}
              </div>
            </div>

            <div className="bg-gray-800 p-3 rounded-lg flex flex-col gap-2">
              <button 
                onClick={toggleMic} 
                className={`p-2 rounded flex items-center justify-center gap-2 ${
                  muted ? "bg-red-600" : "bg-gray-700"
                } text-white`}
              >
                {muted ? <FiMicOff /> : <FiMic />}
                {muted ? "Unmute" : "Mute"}
              </button>
              
              {type === "video" && (
                <button 
                  onClick={toggleCam} 
                  className={`p-2 rounded flex items-center justify-center gap-2 ${
                    !camOn ? "bg-red-600" : "bg-gray-700"
                  } text-white`}
                >
                  {camOn ? <FiVideo /> : <FiVideoOff />}
                  {camOn ? "Camera Off" : "Camera On"}
                </button>
              )}
              
              {type === "video" && (
                <button 
                  onClick={switchCamera} 
                  className="p-2 rounded bg-gray-700 text-white flex items-center justify-center gap-2"
                >
                  <MdFlipCameraIos />
                  Switch Camera
                </button>
              )}
              
              <button 
                onClick={toggleScreenShare}
                className={`p-2 rounded flex items-center justify-center gap-2 ${
                  isScreenSharing ? "bg-blue-600" : "bg-gray-700"
                } text-white`}
              >
                <MdScreenShare />
                {isScreenSharing ? "Stop Sharing" : "Share Screen"}
              </button>
              
              <button 
                onClick={toggleRecording}
                className={`p-2 rounded flex items-center justify-center gap-2 ${
                  isRecording ? "bg-red-600" : "bg-gray-700"
                } text-white`}
              >
                {isRecording ? <FiVolumeX /> : <FiVolume2 />}
                {isRecording ? "Stop Recording" : "Start Recording"}
              </button>
              
              <div className="flex gap-2">
                <button 
                  onClick={() => setShowChat(!showChat)}
                  className={`p-2 rounded flex-1 flex items-center justify-center gap-2 ${
                    showChat ? "bg-blue-600" : "bg-gray-700"
                  } text-white`}
                >
                  <FiMessageSquare />
                  {showChat ? "Hide Chat" : "Show Chat"}
                </button>
                
                <button 
                  onClick={() => setShowReactions(!showReactions)}
                  className="p-2 rounded bg-gray-700 text-white flex items-center justify-center"
                >
                  <BiHappy />
                </button>
              </div>
            </div>
          </div>

          {showChat && (
            <div className="bg-gray-800 p-3 rounded-lg flex flex-col h-[500px]">
              <div className="text-sm text-gray-300 mb-2">Chat</div>
              <div className="flex-1 overflow-y-auto mb-3 space-y-2">
                {chatMessages.length === 0 ? (
                  <div className="text-gray-500 text-sm">No messages yet</div>
                ) : (
                  chatMessages.map(msg => (
                    <div 
                      key={msg.id} 
                      className={`p-2 rounded ${
                        msg.sender === "me" ? "bg-blue-900 ml-auto" : "bg-gray-700"
                      } max-w-[80%]`}
                    >
                      <div className="text-white text-sm">{msg.text}</div>
                      <div className="text-gray-400 text-xs mt-1">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 bg-gray-700 text-white p-2 rounded"
                />
                <button 
                  onClick={sendMessage}
                  className="bg-blue-600 text-white p-2 rounded"
                >
                  Send
                </button>
              </div>
            </div>
          )}
        </div>

        {showReactions && (
          <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 bg-gray-800 rounded-lg p-2 flex gap-2">
            {["👍", "👎", "❤️", "😂", "😮", "😢", "👏"].map(emoji => (
              <button 
                key={emoji}
                onClick={() => sendReaction(emoji)}
                className="text-2xl hover:bg-gray-700 p-1 rounded"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
