import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import AgoraRTC from "agora-rtc-sdk-ng";
import {
  Heart,
  MessageCircle,
  Gift,
  Coins,
  X,
  Send,
  Share2,
  Sparkles,
  Wind,
  Droplets,
  Moon,
  Smile,
  MoreHorizontal,
  ChevronDown,
} from "lucide-react";

import { BACKEND } from "../utils/api";
import { useSocketEvent } from "../hooks/useSocket";

const GIFTS_DATA = [
  {
    id: 1,
    name: "Rose",
    price: 10,
    icon: "🌹",
    sound: "/sounds/rose.mp3",
  },
  {
    id: 2,
    name: "Heart",
    price: 25,
    icon: "❤️",
    sound: "/sounds/heart.mp3",
  },
  {
    id: 3,
    name: "Rocket",
    price: 50,
    icon: "🚀",
    sound: "/sounds/rocket.mp3",
  },
  {
    id: 4,
    name: "Diamond",
    price: 100,
    icon: "💎",
    sound: "/sounds/diamond.mp3",
  },
  {
    id: 5,
    name: "Universe",
    price: 500,
    icon: "🪐",
    sound: "/sounds/universe.mp3",
  },
];

const WELLNESS_PROMPTS = [
  {
    icon: Wind,
    title: "Breathe",
    text: "Take one slow breath",
  },
  {
    icon: Droplets,
    title: "Hydrate",
    text: "Have a little sip",
  },
  {
    icon: Moon,
    title: "Rest",
    text: "You don't have to rush",
  },
  {
    icon: Smile,
    title: "Check in",
    text: "How are you feeling?",
  },
];

const getAgoraToken = async (channelName) => {
  try {
    const token = localStorage.getItem("mintza_token");

    if (!token) return null;

    const res = await fetch(`${BACKEND}/api/agora/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ channelName }),
    });

    if (!res.ok) return null;

    return await res.json();
  } catch {
    return null;
  }
};

const WatchStream = ({ role = "audience" }) => {
  const isHost = role === "host";

  const { id } = useParams();
  const navigate = useNavigate();

  const videoRef = useRef(null);
  const tracksRef = useRef([]);
  const messagesEndRef = useRef(null);

  const [isLive, setIsLive] = useState(false);
  const [streamEnded, setStreamEnded] = useState(false);
  const [agoraError, setAgoraError] = useState(null);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  const [streamData, setStreamData] = useState(null);

  const [balance, setBalance] = useState(0);
  const [viewers, setViewers] = useState(0);

  const [isGiftMenuOpen, setIsGiftMenuOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isWellnessOpen, setIsWellnessOpen] = useState(false);

  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(0);

  const [floatingHearts, setFloatingHearts] = useState([]);
  const [giftAnimation, setGiftAnimation] = useState(null);

  const token = localStorage.getItem("mintza_token");

  /* ============================================================
     FETCH STREAM
  ============================================================ */

  useEffect(() => {
    const fetchStream = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/livestreams/${id}`);

        if (!res.ok) return;

        const data = await res.json();

        setStreamData(data.stream);
        setIsLive(Boolean(data.stream?.is_live));
        setLikes(data.stream?.likes_count || 0);
      } catch (err) {
        console.error("Stream load error:", err);
      }
    };

    fetchStream();
  }, [id]);

  /* ============================================================
     FETCH BALANCE
  ============================================================ */

  useEffect(() => {
    const fetchBalance = async () => {
      if (!token) return;

      try {
        const res = await fetch(`${BACKEND}/api/wallet/balance`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) return;

        const data = await res.json();

        setBalance(data.balance ?? 0);
      } catch (err) {
        console.error("Balance fetch error:", err);
      }
    };

    fetchBalance();
  }, [token]);

  /* ============================================================
     SOCKET EVENTS
  ============================================================ */

  useSocketEvent("viewer-count", ({ count }) => {
    setViewers(count);
  });

  useSocketEvent("chat-message", (msg) => {
    setMessages((prev) => [...prev.slice(-49), msg]);

    setIsChatOpen(true);
  });

  useSocketEvent("gift-received", (data) => {
    const gift = GIFTS_DATA.find((g) => g.id === data.giftId);

    if (!gift) return;

    playGiftSound(gift.sound);

    setGiftAnimation({
      id: Date.now(),
      username: data.username,
      gift,
    });

    setTimeout(() => {
      setGiftAnimation(null);
    }, 3000);

    setMessages((prev) => [
      ...prev.slice(-49),
      {
        id: Date.now(),
        text: `${data.username} sent a ${gift.name}!`,
        user: "System",
        isSystem: true,
      },
    ]);
  });

  /* ============================================================
     AUDIO
  ============================================================ */

  const playGiftSound = (soundPath) => {
    const audio = new Audio(soundPath);

    audio.volume = 0.6;

    audio.play().catch(() => {});
  };

  /* ============================================================
     AGORA
  ============================================================ */

  useEffect(() => {
    if (!isLive || !id) return;

    let disposed = false;

    const client = AgoraRTC.createClient({
      mode: "rtc",
      codec: "vp8",
    });

    client.on("user-published", async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);

        if (disposed) return;

        if (mediaType === "video") {
          user.videoTrack?.play(videoRef.current);
        }

        if (mediaType === "audio" && user.audioTrack) {
          user.audioTrack.play();
        }
      } catch (e) {
        if (e?.code !== "OPERATION_ABORTED") {
          console.error("Subscribe failed:", e);
        }
      }
    });

    client.on("user-left", () => {
      if (!isHost) {
        setStreamEnded(true);
      }
    });

    const initAgora = async () => {
      try {
        const tokenData = await getAgoraToken(id);

        if (!tokenData?.token || !tokenData?.appId) {
          throw new Error("Failed to get valid Agora credentials");
        }

        if (disposed) return;

        await client.join(
          tokenData.appId,
          id,
          tokenData.token,
          tokenData.uid ?? null
        );

        if (disposed) {
          try {
            await client.leave();
          } catch {}

          return;
        }

        if (isHost) {
          const [mic, cam] =
            await AgoraRTC.createMicrophoneAndCameraTracks();

          tracksRef.current = [mic, cam];

          await client.publish([mic, cam]);

          cam.play(videoRef.current);
        }
      } catch (err) {
        if (disposed || err?.code === "OPERATION_ABORTED") return;

        console.error("Agora error:", err);

        setAgoraError(
          "Could not connect to the stream. Please try again."
        );
      }
    };

    initAgora();

    return () => {
      disposed = true;

      for (const track of tracksRef.current) {
        track.close();
      }

      tracksRef.current = [];

      client.leave().catch(() => {});
    };
  }, [isLive, id, isHost]);

  /* ============================================================
     CHAT
  ============================================================ */

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const sendMessage = () => {
    const text = input.trim();

    if (!text) return;

    const socket = window.socket;

    if (socket) {
      socket.emit("stream-chat-message", {
        streamId: id,
        text,
        token,
      });
    }

    setInput("");
  };

  /* ============================================================
     LIKE
  ============================================================ */

  const handleLike = () => {
    setLiked((prev) => !prev);

    setLikes((prev) => (liked ? Math.max(0, prev - 1) : prev + 1));

    const heartId = Date.now();

    setFloatingHearts((prev) => [
      ...prev,
      {
        id: heartId,
        left: 50 + Math.random() * 20 - 10,
      },
    ]);

    setTimeout(() => {
      setFloatingHearts((prev) =>
        prev.filter((heart) => heart.id !== heartId)
      );
    }, 1800);
  };

  /* ============================================================
     GIFT
  ============================================================ */

  const handleSendGift = (gift) => {
    if (balance < gift.price) return;

    const socket = window.socket;

    if (!socket) {
      alert("Connection error. Please refresh the page.");
      return;
    }

    socket.emit("send-gift", {
      streamId: id,
      giftId: gift.id,
      amount: gift.price,
    });

    setBalance((prev) => prev - gift.price);

    setMessages((prev) => [
      ...prev.slice(-49),
      {
        id: Date.now(),
        text: `You sent a ${gift.name}!`,
        user: "You",
        isSystem: true,
      },
    ]);

    setIsGiftMenuOpen(false);

    setGiftAnimation({
      id: Date.now(),
      username: "You",
      gift,
    });

    setTimeout(() => {
      setGiftAnimation(null);
    }, 3000);
  };

  /* ============================================================
     END STREAM
  ============================================================ */

  const handleEndStream = async () => {
    try {
      await fetch(`${BACKEND}/api/livestreams/end/${id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
    } catch (err) {
      console.error("Failed to end stream:", err);
    }

    navigate("/");
  };

  /* ============================================================
     WELLNESS PROMPT
  ============================================================ */

  const showWellnessPrompt = (prompt) => {
    setMessages((prev) => [
      ...prev.slice(-49),
      {
        id: Date.now(),
        text: `${prompt.title}: ${prompt.text}`,
        user: "Wellness",
        isSystem: true,
      },
    ]);

    setIsWellnessOpen(false);
    setIsChatOpen(true);
  };

  /* ============================================================
     LOADING
  ============================================================ */

  if (!streamData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08080d] text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-cyan-300" />

          <p className="text-sm text-white/50">
            Loading your space...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050509] text-white">
      {/* ======================================================
          BACKGROUND
      ======================================================= */}

      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute left-1/2 top-[-15%] h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-cyan-400/[0.08] blur-[120px]" />

        <div className="absolute bottom-[-10%] left-[-10%] h-[400px] w-[400px] rounded-full bg-purple-500/[0.08] blur-[120px]" />

        <div className="absolute right-[-10%] top-[30%] h-[300px] w-[300px] rounded-full bg-pink-500/[0.06] blur-[100px]" />
      </div>

      {/* ======================================================
          MAIN MOBILE-FIRST VIEW
      ======================================================= */}

      <div className="relative z-10 flex min-h-screen items-center justify-center">
        <div className="relative h-[100dvh] w-full overflow-hidden bg-black sm:max-w-[500px] sm:rounded-[28px] sm:border sm:border-white/10 sm:shadow-2xl lg:max-w-[520px]">

          {/* ==================================================
              VIDEO
          =================================================== */}

          <div className="absolute inset-0 bg-[#101016]">
            {isLive ? (
              <div
                ref={videoRef}
                className="absolute inset-0 h-full w-full [&>video]:h-full [&>video]:w-full [&>video]:object-cover"
              />
            ) : (
              <video
                src={streamData.video_url}
                controls
                playsInline
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}

            {/* Video darkening */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/85" />

            <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-black/50 to-transparent" />
          </div>

          {/* ==================================================
              TOP BAR
          =================================================== */}

          <div className="absolute left-0 right-0 top-0 z-20 p-4">
            <div className="flex items-center justify-between">

              {/* Creator */}
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-gradient-to-br from-cyan-300 via-blue-400 to-purple-500 text-sm font-black shadow-lg">
                  {(streamData.creator_name || "S")
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="max-w-[150px] truncate text-sm font-bold">
                      {streamData.creator_name || "Creator"}
                    </p>

                    {isLive && (
                      <span className="rounded-full bg-red-500 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">
                        LIVE
                      </span>
                    )}
                  </div>

                  <p className="truncate text-[11px] text-white/60">
                    {viewers || 0} people hanging out
                  </p>
                </div>
              </div>

              {/* Coins + close */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-3 py-2 backdrop-blur-xl">
                  <Coins className="h-3.5 w-3.5 text-yellow-300" />

                  <span className="text-xs font-bold text-yellow-200">
                    {balance}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white/80 backdrop-blur-xl transition hover:bg-white/10"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Wellness label */}
            <div className="mt-4 flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-full border border-cyan-200/10 bg-cyan-300/10 px-3 py-1.5 backdrop-blur-xl">
                <Sparkles className="h-3.5 w-3.5 text-cyan-200" />

                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-100">
                  Your little reset
                </span>
              </div>
            </div>
          </div>

          {/* ==================================================
              FLOATING GIFT
          =================================================== */}

          {giftAnimation && (
            <div className="pointer-events-none absolute inset-x-0 top-[32%] z-30 flex justify-center">
              <div className="animate-[giftPop_.8s_ease-out] text-center">
                <div className="text-7xl drop-shadow-2xl">
                  {giftAnimation.gift.icon}
                </div>

                <div className="mt-2 rounded-full bg-black/50 px-4 py-2 text-xs font-bold backdrop-blur-xl">
                  {giftAnimation.username} sent a{" "}
                  {giftAnimation.gift.name}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================
              FLOATING HEARTS
          =================================================== */}

          {floatingHearts.map((heart) => (
            <div
              key={heart.id}
              className="pointer-events-none absolute bottom-36 z-30 text-pink-400 animate-[floatHeart_1.8s_ease-out_forwards]"
              style={{
                left: `${heart.left}%`,
              }}
            >
              <Heart
                size={34}
                fill="currentColor"
                className="drop-shadow-lg"
              />
            </div>
          ))}

          {/* ==================================================
              WELLNESS POPUP
          =================================================== */}

          {isWellnessOpen && (
            <div className="absolute bottom-28 left-4 right-4 z-40 rounded-3xl border border-white/10 bg-[#111119]/95 p-4 shadow-2xl backdrop-blur-2xl animate-[fadeUp_.25s_ease-out]">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">
                    Tiny wellness check
                  </p>

                  <p className="mt-1 text-[11px] text-white/40">
                    Pick something that feels good right now.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsWellnessOpen(false)}
                  className="text-white/40 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {WELLNESS_PROMPTS.map((prompt) => {
                  const Icon = prompt.icon;

                  return (
                    <button
                      key={prompt.title}
                      type="button"
                      onClick={() => showWellnessPrompt(prompt)}
                      className="rounded-2xl border border-white/10 bg-white/[0.045] p-3 text-left transition hover:bg-white/[0.08] active:scale-[0.98]"
                    >
                      <Icon
                        size={19}
                        className="mb-2 text-cyan-300"
                      />

                      <p className="text-xs font-bold">
                        {prompt.title}
                      </p>

                      <p className="mt-1 text-[10px] text-white/40">
                        {prompt.text}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================================================
              CHAT PANEL
          =================================================== */}

          {isChatOpen && (
            <div className="absolute bottom-[116px] left-3 right-3 z-30 max-h-[42vh] overflow-hidden rounded-3xl border border-white/10 bg-black/45 backdrop-blur-xl animate-[fadeUp_.25s_ease-out]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div className="flex items-center gap-2">
                  <MessageCircle size={16} />

                  <span className="text-xs font-bold">
                    Live chat
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsChatOpen(false)}
                  className="text-white/40 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="max-h-[32vh] overflow-y-auto p-4">
                {messages.length === 0 ? (
                  <div className="py-6 text-center">
                    <MessageCircle className="mx-auto mb-2 text-white/20" />

                    <p className="text-xs text-white/40">
                      Be the first to say something nice.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={
                          msg.isSystem
                            ? "text-center text-xs text-cyan-200"
                            : "text-xs"
                        }
                      >
                        {!msg.isSystem && (
                          <span className="mr-1.5 font-bold text-cyan-300">
                            {msg.user === "You"
                              ? "You"
                              : msg.user}
                            :
                          </span>
                        )}

                        <span className="text-white/80">
                          {msg.text}
                        </span>
                      </div>
                    ))}

                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================================================
              BOTTOM CONTENT
          =================================================== */}

          <div className="absolute bottom-0 left-0 right-0 z-20">

            {/* Stream information */}
            <div className="px-4 pb-3">
              <div className="max-w-[75%]">
                <h1 className="text-lg font-black leading-tight drop-shadow-lg">
                  {streamData.title}
                </h1>

                <p className="mt-1 text-xs leading-5 text-white/65">
                  Come hang out, breathe, and take a little
                  moment for yourself ✨
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[9px] font-semibold text-white/70 backdrop-blur-md">
                    #wellness
                  </span>

                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[9px] font-semibold text-white/70 backdrop-blur-md">
                    #goodvibes
                  </span>

                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-[9px] font-semibold text-white/70 backdrop-blur-md">
                    #selfcare
                  </span>
                </div>
              </div>
            </div>

            {/* Action bar */}
            <div className="border-t border-white/10 bg-black/25 px-3 py-3 backdrop-blur-xl">
              <div className="flex items-center gap-2">

                {/* Comment */}
                {!isHost && (
                  <button
                    type="button"
                    onClick={() => setIsChatOpen((prev) => !prev)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-4 py-3 text-left transition hover:bg-white/10"
                  >
                    <MessageCircle
                      size={17}
                      className="shrink-0 text-white/60"
                    />

                    <span className="truncate text-xs text-white/40">
                      Say something nice...
                    </span>
                  </button>
                )}

                {/* Like */}
                {!isHost && (
                  <button
                    type="button"
                    onClick={handleLike}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition active:scale-90 ${
                      liked
                        ? "border-pink-400/30 bg-pink-400/15 text-pink-400"
                        : "border-white/10 bg-white/[0.07] text-white"
                    }`}
                    aria-label="Like"
                  >
                    <Heart
                      size={19}
                      fill={liked ? "currentColor" : "none"}
                    />
                  </button>
                )}

                {/* Wellness */}
                {!isHost && (
                  <button
                    type="button"
                    onClick={() =>
                      setIsWellnessOpen((prev) => !prev)
                    }
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-cyan-300/20 bg-cyan-300/10 text-cyan-200 transition active:scale-90"
                    aria-label="Wellness"
                  >
                    <Sparkles size={18} />
                  </button>
                )}

                {/* Gift */}
                {!isHost && (
                  <button
                    type="button"
                    onClick={() => setIsGiftMenuOpen(true)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-purple-500 text-white shadow-lg transition active:scale-90"
                    aria-label="Send gift"
                  >
                    <Gift size={18} />
                  </button>
                )}

                {/* Host controls */}
                {isHost && isLive && (
                  <button
                    type="button"
                    onClick={handleEndStream}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full bg-red-500 px-5 py-3 text-xs font-black uppercase tracking-wider transition hover:bg-red-600"
                  >
                    End stream
                  </button>
                )}

                <button
                  type="button"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.07] text-white/70"
                  aria-label="More"
                >
                  <MoreHorizontal size={18} />
                </button>
              </div>

              {/* Like count */}
              {!isHost && (
                <div className="mt-2 flex items-center justify-end gap-1 pr-1">
                  <Heart
                    size={10}
                    fill="currentColor"
                    className="text-pink-400"
                  />

                  <span className="text-[10px] text-white/40">
                    {likes} likes
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* ==================================================
              STREAM ENDED
          =================================================== */}

          {streamEnded && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 px-8 text-center backdrop-blur-md">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-white/10">
                <Moon size={28} className="text-cyan-200" />
              </div>

              <h2 className="text-2xl font-black">
                That was a nice little moment.
              </h2>

              <p className="mt-3 max-w-xs text-sm leading-6 text-white/50">
                This live has ended. You can find another
                space to hang out whenever you're ready.
              </p>

              <button
                type="button"
                onClick={() => navigate("/")}
                className="mt-7 rounded-full bg-white px-6 py-3 text-sm font-bold text-black transition hover:bg-white/90"
              >
                Find another live
              </button>
            </div>
          )}

          {/* ==================================================
              AGORA ERROR
          =================================================== */}

          {agoraError && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 px-8 text-center backdrop-blur-md">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-red-400/10 text-red-300">
                <X size={25} />
              </div>

              <p className="text-sm font-bold">
                Something went wrong
              </p>

              <p className="mt-2 text-xs leading-5 text-white/40">
                {agoraError}
              </p>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-6 rounded-full bg-white px-6 py-3 text-sm font-bold text-black"
              >
                Try again
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================
          GIFT SHEET
      ======================================================= */}

      {isGiftMenuOpen && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-[520px] rounded-t-[32px] border border-white/10 bg-[#101018] p-5 shadow-2xl sm:rounded-[32px]">

            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-black">
                  <Gift className="text-pink-400" size={20} />
                  Send a little love
                </h3>

                <p className="mt-1 text-[11px] text-white/40">
                  Your balance:{" "}
                  <span className="font-bold text-yellow-300">
                    {balance} coins
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsGiftMenuOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 text-white/50 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {GIFTS_DATA.map((gift) => {
                const affordable = balance >= gift.price;

                return (
                  <button
                    key={gift.id}
                    type="button"
                    onClick={() => handleSendGift(gift)}
                    disabled={!affordable}
                    className={`group rounded-2xl border p-4 transition active:scale-95 ${
                      affordable
                        ? "border-white/10 bg-white/[0.045] hover:border-pink-400/30 hover:bg-pink-400/[0.08]"
                        : "cursor-not-allowed border-white/5 bg-white/[0.02] opacity-35"
                    }`}
                  >
                    <div className="text-3xl transition-transform group-hover:scale-110">
                      {gift.icon}
                    </div>

                    <p className="mt-2 text-[11px] font-bold">
                      {gift.name}
                    </p>

                    <div className="mt-1 flex items-center justify-center gap-1">
                      <Coins
                        size={10}
                        className="text-yellow-300"
                      />

                      <span className="text-[10px] font-bold text-yellow-300">
                        {gift.price}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {balance < 10 && (
              <div className="mt-5 rounded-2xl border border-yellow-300/10 bg-yellow-300/[0.04] p-4 text-center">
                <p className="text-xs text-white/50">
                  Running low on coins?
                </p>

                <Link
                  to="/shop"
                  onClick={() => setIsGiftMenuOpen(false)}
                  className="mt-1 inline-block text-xs font-bold text-yellow-300"
                >
                  Get more coins →
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================
          DESKTOP SIDE HINT
      ======================================================= */}

      <div className="pointer-events-none fixed bottom-5 left-5 hidden text-xs text-white/20 lg:block">
        <div className="flex items-center gap-2">
          <ChevronDown size={13} />
          Swipe-friendly wellness lives
        </div>
      </div>

      {/* ======================================================
          ANIMATIONS
      ======================================================= */}

      <style>{`
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes giftPop {
          0% {
            opacity: 0;
            transform: scale(.5) translateY(20px);
          }

          40% {
            opacity: 1;
            transform: scale(1.15) translateY(0);
          }

          70% {
            transform: scale(1);
          }

          100% {
            opacity: 0;
            transform: scale(.95) translateY(-20px);
          }
        }

        @keyframes floatHeart {
          0% {
            opacity: 0;
            transform: translateY(0) scale(.5);
          }

          15% {
            opacity: 1;
            transform: translateY(-10px) scale(1);
          }

          100% {
            opacity: 0;
            transform: translateY(-220px) scale(1.15);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default WatchStream;
