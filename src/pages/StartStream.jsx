// src/pages/StreamerLive.tsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { createClient, AgoraVideoPlayer } from "agora-rtc-react";
import AgoraRTC, { IAgoraRTCRemoteUser, ICameraVideoTrack, IMicrophoneAudioTrack } from "agora-rtc-sdk-ng";
import { socket } from "../utils/socket";
import { z } from "zod";

// Types
interface StreamData {
  stream_id: string;
  title: string;
  category: string;
  tags: string[];
  privacy: string;
  thumbnail?: string;
  delay: number;
  autoRecord: boolean;
  created_at: string;
}

interface Message {
  id: string;
  user: string;
  text: string;
  timestamp: number;
  userId: string;
}

interface Gift {
  id: string;
  name: string;
  price: number;
  type: string;
  sound: string;
  from: string;
  timestamp: number;
}

interface JoinRequest {
  userId: string;
  username: string;
  avatar?: string;
  timestamp: number;
}

interface TopGifter {
  username: string;
  amount: number;
  avatar?: string;
}

interface RecentDonation {
  username: string;
  amount: number;
  message?: string;
  timestamp: number;
}

interface UserData {
  user: {
    id: string;
    username: string;
    dob: string;
    email: string;
    avatar?: string;
  };
}

// Validation schemas
const streamFormSchema = z.object({
  title: z.string().min(3).max(100),
  category: z.enum(["gaming", "music", "art", "education", "entertainment", "sports", "tech", "general"]),
  tags: z.string().transform(val => val.split(",").map(tag => tag.trim()).filter(tag => tag.length > 0)),
  privacy: z.enum(["public", "private", "unlisted"]),
  delay: z.number().min(0).max(300),
  autoRecord: z.boolean(),
  thumbnail: z.instanceof(File).optional(),
  agreed: z.boolean().refine(val => val === true, "You must agree to the terms")
});

// Constants
const API_BASE = import.meta.env.VITE_BACKEND_URL;
const MAX_MESSAGE_LENGTH = 500;
const GIFT_ANIMATION_DURATION = 4000;
const DEBOUNCE_DELAY = 300;

// Custom hooks
const useStreamData = (streamId: string | null) => {
  const [viewers, setViewers] = useState(0);
  const [messages, setMessages] = useState<Message[]>([]);
  const [topGifters, setTopGifters] = useState<TopGifter[]>([]);
  const [recentDonations, setRecentDonations] = useState<RecentDonation[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);

  useEffect(() => {
    if (!streamId) return;

    const handleViewerCount = (count: number) => setViewers(count);
    const handleChatMessage = (msg: Message) => setMessages(prev => [...prev.slice(-99), msg]);
    const handleTopGifters = (gifters: TopGifter[]) => setTopGifters(gifters);
    const handleRecentDonations = (donations: RecentDonation[]) => setRecentDonations(donations);
    const handleJoinRequest = (req: JoinRequest) => setJoinRequests(prev => [...prev, req]);

    socket.on("viewer-count", handleViewerCount);
    socket.on("chat-message", handleChatMessage);
    socket.on("top-gifters", handleTopGifters);
    socket.on("recent-donations", handleRecentDonations);
    socket.on("join-request", handleJoinRequest);

    return () => {
      socket.off("viewer-count", handleViewerCount);
      socket.off("chat-message", handleChatMessage);
      socket.off("top-gifters", handleTopGifters);
      socket.off("recent-donations", handleRecentDonations);
      socket.off("join-request", handleJoinRequest);
    };
  }, [streamId]);

  return {
    viewers,
    messages,
    topGifters,
    recentDonations,
    joinRequests,
    clearJoinRequests: useCallback(() => setJoinRequests([]), [])
  };
};

const useAgoraClient = () => {
  const [client] = useState(() => createClient({ mode: "rtc", codec: "vp8" }));
  const [localTracks, setLocalTracks] = useState<{
    videoTrack: ICameraVideoTrack | null;
    audioTrack: IMicrophoneAudioTrack | null;
  }>({ videoTrack: null, audioTrack: null });
  const [joined, setJoined] = useState(false);
  const [remoteUsers, setRemoteUsers] = useState<IAgoraRTCRemoteUser[]>([]);

  const joinChannel = useCallback(async (channel: string, token: string, appId: string, uid: number) => {
    try {
      await client.join(appId, channel, token, uid);
      
      const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      const videoTrack = await AgoraRTC.createCameraVideoTrack();
      
      setLocalTracks({ audioTrack, videoTrack });
      await client.publish([audioTrack, videoTrack]);
      setJoined(true);

      client.on("user-published", async (user, mediaType) => {
        await client.subscribe(user, mediaType);
        setRemoteUsers(prev => [...prev, user]);
      });

      client.on("user-unpublished", (user) => {
        setRemoteUsers(prev => prev.filter(u => u.uid !== user.uid));
      });
    } catch (error) {
      console.error("Failed to join Agora channel:", error);
      throw error;
    }
  }, [client]);

  const leaveChannel = useCallback(async () => {
    try {
      if (localTracks.videoTrack) localTracks.videoTrack.close();
      if (localTracks.audioTrack) localTracks.audioTrack.close();
      await client.leave();
      setJoined(false);
      setLocalTracks({ videoTrack: null, audioTrack: null });
      setRemoteUsers([]);
    } catch (error) {
      console.error("Failed to leave Agora channel:", error);
    }
  }, [client, localTracks]);

  return {
    client,
    localTracks,
    joined,
    remoteUsers,
    joinChannel,
    leaveChannel
  };
};

const useDebounce = <T,>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

const gifts = [
  { name: "Rose", price: 10, type: "rose", sound: "/sounds/rose.mp3", icon: "🌹" },
  { name: "Rocket", price: 50, type: "rocket", sound: "/sounds/rocket.mp3", icon: "🚀" },
  { name: "Diamond", price: 100, type: "diamond", sound: "/sounds/diamond.mp3", icon: "💎" },
  { name: "Heart", price: 25, type: "heart", sound: "/sounds/heart.mp3", icon: "❤️" },
  { name: "Star", price: 75, type: "star", sound: "/sounds/star.mp3", icon: "⭐" }
];

export default function StreamerLive() {
  // Form state
  const [formData, setFormData] = useState({
    title: "",
    category: "general" as const,
    tags: "",
    privacy: "public" as const,
    delay: 0,
    autoRecord: true,
    thumbnailFile: null as File | null,
    agreed: false
  });
  
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Stream state
  const [stream, setStream] = useState<StreamData | null>(null);
  const [isMinor, setIsMinor] = useState<boolean | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);
  
  // Live data
  const [chat, setChat] = useState("");
  const [balance, setBalance] = useState(0);
  const [giftsFlying, setGiftsFlying] = useState<Gift[]>([]);
  
  // UI state
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  
  // Refs
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const token = localStorage.getItem("token");

  // Custom hooks
  const {
    viewers,
    messages,
    topGifters,
    recentDonations,
    joinRequests,
    clearJoinRequests
  } = useStreamData(stream?.stream_id || null);

  const {
    client,
    localTracks,
    joined,
    remoteUsers,
    joinChannel,
    leaveChannel
  } = useAgoraClient();

  const debouncedChat = useDebounce(chat, DEBOUNCE_DELAY);

  // Effects
  useEffect(() => {
    const checkAge = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (!response.ok) throw new Error("Failed to fetch user data");
        
        const data: UserData = await response.json();
        const dob = new Date(data.user.dob);
        const age = new Date().getFullYear() - dob.getFullYear();
        setIsMinor(age < 18);
      } catch (error) {
        console.error("Age check failed:", error);
        setStreamError("Failed to verify age");
        setIsMinor(false);
      }
    };

    checkAge();
  }, [token]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Form handlers
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : 
               type === "file" ? (e.target as HTMLInputElement).files?.[0] || null : 
               value
    }));
    
    // Clear error for this field
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: "" }));
    }
  }, [formErrors]);

  const validateForm = useCallback(() => {
    try {
      streamFormSchema.parse(formData);
      setFormErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach(err => {
          errors[err.path[0]] = err.message;
        });
        setFormErrors(errors);
      }
      return false;
    }
  }, [formData]);

  // Stream handlers
  const startStream = useCallback(async () => {
    if (!validateForm()) return;
    if (isMinor) {
      setStreamError("You must be 18 or older to stream");
      return;
    }

    setIsSubmitting(true);
    setStreamError(null);

    try {
      // Upload thumbnail if provided
      let thumbnail = "";
      if (formData.thumbnailFile) {
        const uploadFormData = new FormData();
        uploadFormData.append("file", formData.thumbnailFile);
        
        const uploadResponse = await fetch(`${API_BASE}/api/upload/thumbnail`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: uploadFormData
        });
        
        if (!uploadResponse.ok) throw new Error("Failed to upload thumbnail");
        
        const uploadData = await uploadResponse.json();
        thumbnail = uploadData.url;
      }

      // Create stream
      const streamResponse = await fetch(`${API_BASE}/api/livestreams/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: formData.title,
          category: formData.category,
          tags: formData.tags.split(",").map(tag => tag.trim()),
          privacy: formData.privacy,
          delay: formData.delay,
          autoRecord: formData.autoRecord,
          thumbnail
        })
      });

      if (!streamResponse.ok) throw new Error("Failed to create stream");
      
      const streamData: StreamData = await streamResponse.json();
      setStream(streamData);
      
      // Get Agora token and join
      const tokenResponse = await fetch(`${API_BASE}/api/agora/token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ channelName: streamData.stream_id })
      });

      if (!tokenResponse.ok) throw new Error("Failed to get Agora token");
      
      const { appId, token: agoraToken, uid } = await tokenResponse.json();
      await joinChannel(streamData.stream_id, agoraToken, appId, uid);
      
      socket.emit("join-stream", streamData.stream_id);
      
    } catch (error) {
      console.error("Failed to start stream:", error);
      setStreamError(error instanceof Error ? error.message : "Failed to start stream");
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, isMinor, token, validateForm, joinChannel]);

  const endStream = useCallback(async () => {
    try {
      if (stream?.stream_id) {
        await fetch(`${API_BASE}/api/livestreams/end/${stream.stream_id}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      
      await leaveChannel();
      socket.emit("leave-stream", stream?.stream_id);
      setStream(null);
      clearJoinRequests();
    } catch (error) {
      console.error("Failed to end stream:", error);
    }
  }, [stream, token, leaveChannel, clearJoinRequests]);

  // Chat handlers
  const sendMessage = useCallback(() => {
    if (!chat.trim() || !stream) return;
    if (chat.length > MAX_MESSAGE_LENGTH) {
      setFormErrors(prev => ({ ...prev, chat: `Message must be less than ${MAX_MESSAGE_LENGTH} characters` }));
      return;
    }

    socket.emit("chat-message", {
      streamId: stream.stream_id,
      text: chat.trim()
    });
    setChat("");
  }, [chat, stream]);

  // Gift handlers
  const animateGift = useCallback((gift: Gift) => {
    const id = `${Date.now()}-${Math.random()}`;
    const audio = new Audio(gift.sound);
    audio.volume = volume / 100;
    audio.play().catch(console.error);
    
    setGiftsFlying(prev => [...prev, { ...gift, id }]);
    
    setTimeout(() => {
      setGiftsFlying(prev => prev.filter(g => g.id !== id));
    }, GIFT_ANIMATION_DURATION);
  }, [volume]);

  // Join request handlers
  const acceptJoin = useCallback((req: JoinRequest) => {
    if (!stream) return;
    
    socket.emit("accept-join", {
      streamId: stream.stream_id,
      userId: req.userId
    });
    
    setJoinRequests(prev => prev.filter(r => r.userId !== req.userId));
  }, [stream]);

  const rejectJoin = useCallback((req: JoinRequest) => {
    if (!stream) return;
    
    socket.emit("reject-join", {
      streamId: stream.stream_id,
      userId: req.userId
    });
    
    setJoinRequests(prev => prev.filter(r => r.userId !== req.userId));
  }, [stream]);

  // Fullscreen handler
  const toggleFullscreen = useCallback(() => {
    if (!videoContainerRef.current) return;
    
    if (!isFullscreen) {
      videoContainerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, [isFullscreen]);

  // Memoized values
  const sortedMessages = useMemo(() => 
    messages.sort((a, b) => a.timestamp - b.timestamp),
    [messages]
  );

  const totalEarnings = useMemo(() => 
    recentDonations.reduce((sum, d) => sum + d.amount, 0),
    [recentDonations]
  );

  // Loading state
  if (isMinor === null) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-black text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            {stream ? stream.title : "Go Live"}
          </h1>
          <div className="flex items-center gap-4">
            {stream && (
              <>
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
                  {viewers.toLocaleString()} viewers
                </span>
                <button
                  onClick={toggleFullscreen}
                  className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                  aria-label="Toggle fullscreen"
                >
                  {isFullscreen ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                    </svg>
                  )}
                </button>
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                  aria-label="Settings"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </button>
                <button
                  onClick={endStream}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg font-medium transition-colors"
                >
                  End Stream
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {!stream ? (
          /* Stream Setup Form */
          <div className="lg:col-span-3">
            <div className="bg-gray-900 rounded-xl p-6 max-w-2xl mx-auto">
              <h2 className="text-3xl font-bold mb-6">Start Your Stream</h2>
              
              {streamError && (
                <div className="mb-4 p-4 bg-red-900/50 border border-red-500 rounded-lg text-red-200">
                  {streamError}
                </div>
              )}

              {isMinor && (
                <div className="mb-4 p-4 bg-yellow-900/50 border border-yellow-500 rounded-lg text-yellow-200">
                  You must be 18 or older to start streaming.
                </div>
              )}

              <form onSubmit={(e) => { e.preventDefault(); startStream(); }} className="space-y-4">
                <div>
                  <label htmlFor="title" className="block text-sm font-medium mb-2">
                    Stream Title *
                  </label>
                  <input
                    type="text"
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    className={`w-full p-3 bg-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none ${
                      formErrors.title ? "border-red-500" : "border-gray-700"
                    }`}
                    placeholder="Enter an engaging title..."
                    maxLength={100}
                    required
                  />
                  {formErrors.title && (
                    <p className="mt-1 text-sm text-red-400">{formErrors.title}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="category" className="block text-sm font-medium mb-2">
                      Category
                    </label>
                    <select
                      id="category"
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className="w-full p-3 bg-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none border border-gray-700"
                    >
                      <option value="gaming">Gaming</option>
                      <option value="music">Music</option>
                      <option value="art">Art</option>
                      <option value="education">Education</option>
                      <option value="entertainment">Entertainment</option>
                      <option value="sports">Sports</option>
                      <option value="tech">Tech</option>
                      <option value="general">General</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="privacy" className="block text-sm font-medium mb-2">
                      Privacy
                    </label>
                    <select
                      id="privacy"
                      name="privacy"
                      value={formData.privacy}
                      onChange={handleInputChange}
                      className="w-full p-3 bg-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none border border-gray-700"
                    >
                      <option value="public">Public</option>
                      <option value="private">Private</option>
                      <option value="unlisted">Unlisted</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="tags" className="block text-sm font-medium mb-2">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    id="tags"
                    name="tags"
                    value={formData.tags}
                    onChange={handleInputChange}
                    className="w-full p-3 bg-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none border border-gray-700"
                    placeholder="gaming, music, live..."
                  />
                </div>

                <div>
                  <label htmlFor="thumbnail" className="block text-sm font-medium mb-2">
                    Thumbnail
                  </label>
                  <input
                    type="file"
                    id="thumbnail"
                    name="thumbnail"
                    onChange={handleInputChange}
                    accept="image/*"
                    className="w-full p-3 bg-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none border border-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="delay" className="block text-sm font-medium mb-2">
                      Stream Delay (seconds)
                    </label>
                    <input
                      type="number"
                      id="delay"
                      name="delay"
                      value={formData.delay}
                      onChange={handleInputChange}
                      min="0"
                      max="300"
                      className="w-full p-3 bg-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none border border-gray-700"
                    />
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="autoRecord"
                      name="autoRecord"
                      checked={formData.autoRecord}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 bg-gray-800 border-gray-600 rounded focus:ring-blue-500"
                    />
                    <label htmlFor="autoRecord" className="ml-2 text-sm font-medium">
                      Auto-record stream
                    </label>
                  </div>
                </div>

                <div className="flex items-start">
                  <input
                    type="checkbox"
                    id="agreed"
                    name="agreed"
                    checked={formData.agreed}
                    onChange={handleInputChange}
                    className="w-4 h-4 mt-1 text-blue-600 bg-gray-800 border-gray-600 rounded focus:ring-blue-500"
                    required
                  />
                  <label htmlFor="agreed" className="ml-2 text-sm">
                    I agree to the <a href="#" className="text-blue-400 hover:underline">Terms of Service</a> and <a href="#" className="text-blue-400 hover:underline">Community Guidelines</a>
                  </label>
                </div>

                {formErrors.agreed && (
                  <p className="text-sm text-red-400">{formErrors.agreed}</p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || !formData.agreed || isMinor}
                  className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-600 disabled:to-gray-700 rounded-lg font-bold text-white transition-all transform hover:scale-[1.02] disabled:scale-100 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Starting Stream...
                    </span>
                  ) : (
                    "Go Live"
                  )}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <>
            {/* Video Section */}
            <div className="lg:col-span-2 space-y-4">
              <div ref={videoContainerRef} className="relative bg-gray-900 rounded-xl overflow-hidden">
                {joined && localTracks.videoTrack ? (
                  <AgoraVideoPlayer 
                    videoTrack={localTracks.videoTrack} 
                    className="w-full aspect-video"
                  />
                ) : (
                  <div className="w-full aspect-video flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                  </div>
                )}
                
                {/* Live indicator */}
                <div className="absolute top-4 left-4 flex items-center gap-2 bg-red-600/90 px-3 py-1 rounded-full">
                  <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                  <span className="text-sm font-medium">LIVE</span>
                  <span className="text-sm">{viewers.toLocaleString()}</span>
                </div>

                {/* Volume control */}
                <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-black/50 px-3 py-2 rounded-lg">
                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className="text-white hover:text-gray-300 transition-colors"
                    aria-label={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                      </svg>
                    )}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      const newVolume = parseInt(e.target.value);
                      setVolume(newVolume);
                      setIsMuted(newVolume === 0);
                    }}
                    className="w-20 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-sm text-white">{isMuted ? 0 : volume}%</span>
                </div>

                {/* Flying gifts */}
                {giftsFlying.map(gift => (
                  <div
                    key={gift.id}
                    className="absolute animate-bounce"
                    style={{
                      bottom: '20%',
                      left: `${Math.random() * 80 + 10}%`,
                      animation: `float ${GIFT_ANIMATION_DURATION}ms ease-out forwards`
                    }}
                  >
                    <span className="text-4xl">{gifts.find(g => g.type === gift.type)?.icon}</span>
                  </div>
                ))}
              </div>

              {/* Stream Info */}
              <div className="bg-gray-900 rounded-xl p-4">
                <h3 className="text-xl font-bold mb-2">{stream.title}</h3>
                <div className="flex items-center gap-4 text-sm text-gray-400">
                  <span>{stream.category}</span>
                  <span>•</span>
                  <span>{stream.privacy}</span>
                  <span>•</span>
                  <span>{new Date(stream.created_at).toLocaleDateString()}</span>
                </div>
                {stream.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {stream.tags.map(tag => (
                      <span key={tag} className="px-2 py-1 bg-gray-800 rounded-full text-xs">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Chat */}
              <div className="bg-gray-900 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-gray-800">
                  <h3 className="font-bold flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    Live Chat
                  </h3>
                </div>
                
                <div 
                  ref={chatContainerRef}
                  className="h-64 overflow-y-auto p-4 space-y-2"
                >
                  {sortedMessages.length === 0 ? (
                    <p className="text-gray-500 text-center">No messages yet. Be the first!</p>
                  ) : (
                    sortedMessages.map(msg => (
                      <div key={msg.id} className="flex items-start gap-2">
                        <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center">
                          <span className="text-xs font-bold">
                            {msg.user.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{msg.user}</span>
                            <span className="text-xs text-gray-500">
                              {new Date(msg.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-300">{msg.text}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-4 border-t border-gray-800">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={chat}
                      onChange={(e) => setChat(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                      placeholder="Type a message..."
                      maxLength={MAX_MESSAGE_LENGTH}
                      className="flex-1 p-2 bg-gray-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                    <button
                      onClick={sendMessage}
                      disabled={!chat.trim()}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 rounded-lg font-medium transition-colors"
                    >
                      Send
                    </button>
                  </div>
                  {formErrors.chat && (
                    <p className="mt-1 text-xs text-red-400">{formErrors.chat}</p>
                  )}
                </div>
              </div>

              {/* Join Requests */}
              {joinRequests.length > 0 && (
                <div className="bg-gray-900 rounded-xl p-4">
                  <h3 className="font-bold mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    Join Requests ({joinRequests.length})
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {joinRequests.map(req => (
                      <div key={req.userId} className="flex items-center justify-between p-2 bg-gray-800 rounded-lg">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 bg-gray-700 rounded-full flex items-center justify-center">
                            <span className="text-xs">
                              {req.username.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="text-sm">{req.username}</span>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => acceptJoin(req)}
                            className="px-2 py-1 bg-green-600 hover:bg-green-700 rounded text-xs transition-colors"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => rejectJoin(req)}
                            className="px-2 py-1 bg-red-600 hover:bg-red-700 rounded text-xs transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-900 rounded-xl p-4">
                  <h3 className="font-bold mb-2 text-sm">Top Gifters</h3>
                  {topGifters.length === 0 ? (
                    <p className="text-xs text-gray-500">No gifts yet</p>
                  ) : (
                    <div className="space-y-1">
                      {topGifters.slice(0, 3).map((g, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <span className="text-xs truncate">{g.username}</span>
                          <span className="text-xs font-bold">${g.amount}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-gray-900 rounded-xl p-4">
                  <h3 className="font-bold mb-2 text-sm">Recent Donations</h3>
                  {recentDonations.length === 0 ? (
                    <p className="text-xs text-gray-500">No donations yet</p>
                  ) : (
                    <div className="space-y-1">
                      {recentDonations.slice(0, 3).map((d, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <span className="text-xs truncate">{d.username}</span>
                          <span className="text-xs font-bold">${d.amount}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Total Earnings */}
              <div className="bg-gradient-to-r from-purple-900/50 to-blue-900/50 rounded-xl p-4 border border-purple-500/30">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total Earnings</span>
                  <span className="text-xl font-bold">${totalEarnings.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Stream Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Stream Quality</label>
                <select className="w-full p-2 bg-gray-800 rounded-lg">
                  <option>1080p 60fps</option>
                  <option>720p 60fps</option>
                  <option>720p 30fps</option>
                  <option>480p 30fps</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Audio Bitrate</label>
                <select className="w-full p-2 bg-gray-800 rounded-lg">
                  <option>128 kbps</option>
                  <option>96 kbps</option>
                  <option>64 kbps</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Save VOD</span>
                <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-blue-600">
                  <span className="inline-block h-4 w-4 transform rounded-full bg-white transition translate-x-6"></span>
                </button>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setShowSettings(false)}
                className="flex-1 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowSettings(false)}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes float {
          0% {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
          100% {
            transform: translateY(-100px) scale(1.5);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
