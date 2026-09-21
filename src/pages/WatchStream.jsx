import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import AgoraRTC from "agora-rtc-sdk-ng";
import {
  Gift,
  Coins,
  X,
  Send,
  Heart,
  Sparkles,
  MoreHorizontal,
  MessageCircle,
  ShieldCheck,
  Wind,
  Smile,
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

  const [isLive, setIsLive] = useState(false);
  const [streamEnded, setStreamEnded] = useState(false);
  const [agoraError, setAgoraError] = useState(null);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [streamData, setStreamData] = useState(null);

  const [balance, setBalance] = useState(0);
  const [isGiftMenuOpen, setIsGiftMenuOpen] = useState(false);
  const [viewers, setViewers] = useState(0);

  const [showWellness, setShowWellness] = useState(false);
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);

  const token = localStorage.getItem("mintza_token");

  /*
   * ---------------------------------------------------------
   * FETCH STREAM
   * ---------------------------------------------------------
   */

  useEffect(() => {
    const fetchStream = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/livestreams/${id}`);

        if (res.ok) {
          const data = await res.json();

          setStreamData(data.stream);
          setIsLive(Boolean(data.stream?.is_live));
        }
      } catch (err) {
        console.error("Stream load error:", err);
      }
    };

    fetchStream();
  }, [id]);

  /*
   * ---------------------------------------------------------
   * FETCH WALLET
   * ---------------------------------------------------------
   */

  useEffect(() => {
    if (!token) return;

    const fetchBalance = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/wallet/balance`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const data = await res.json();
          setBalance(data.balance ?? 0);
        }
      } catch (err) {
        console.error("Balance fetch error:", err);
      }
    };

    fetchBalance();
  }, [token]);

  /*
   * ---------------------------------------------------------
   * SOCKET EVENTS
   * ---------------------------------------------------------
   */

  useSocketEvent("viewer-count", ({ count }) => {
    setViewers(count);
  });

  useSocketEvent("chat-message", (msg) => {
    setMessages((prev) => [...prev.slice(-49), msg]);
  });

  useSocketEvent("gift-received", (data) => {
    const gift = GIFTS_DATA.find((g) => g.id === data.giftId);

    if (!gift) return;

    playGiftSound(gift.sound);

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

  const playGiftSound = (soundPath) => {
    try {
      const audio = new Audio(soundPath);
      audio.volume = 0.6;
      audio.play().catch(() => {});
    } catch {
      // Ignore audio errors.
    }
  };

  /*
   * ---------------------------------------------------------
   * AGORA
   * ---------------------------------------------------------
   */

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
        try {
          track.close();
        } catch {}
      }

      tracksRef.current = [];

      client.leave().catch(() => {});
    };
  }, [isLive, id, isHost]);

  /*
   * ---------------------------------------------------------
   * CHAT
   * ---------------------------------------------------------
   */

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

  /*
   * ---------------------------------------------------------
   * GIFTS
   * ---------------------------------------------------------
   */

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
  };

  /*
   * ---------------------------------------------------------
   * LIKE
   * ---------------------------------------------------------
   */

  const handleLike = () => {
    setLiked(true);
    setLikes((prev) => prev + 1);

    window.setTimeout(() => {
      setLiked(false);
    }, 900);
  };

  /*
   * ---------------------------------------------------------
   * END STREAM
   * ---------------------------------------------------------
   */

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
      console.error("Failed to end stream on backend:", err);
    }

    navigate("/");
  };

  /*
   * ---------------------------------------------------------
   * LOADING
   * ---------------------------------------------------------
   */

  if (!streamData) {
    return (
      <div className="min-h-screen bg-[#08080c] flex items-center justify-center text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 rounded-full border-2 border-white/10 border-t-cyan-400 animate-spin" />
          <p className="text-sm text-white/50">
            Getting everything ready...
          </p>
        </div>
      </div>
    );
  }

  /*
   * ---------------------------------------------------------
   * PAGE
   * ---------------------------------------------------------
   */

  return (
    <div className="min-h-screen bg-[#08080c] text-white overflow-hidden">
      {/* Background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-[-250px] h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-cyan-400/[0.06] blur-[120px]" />

        <div className="absolute right-[-200px] bottom-[-200px] h-[500px] w-[500px] rounded-full bg-purple-500/[0.05] blur-[120px]" />
      </div>

      <div className="relative z-10 min-h-screen lg:flex">
        {/* =================================================
            VIDEO
        ================================================= */}

        <main className="relative flex min-h-[72vh] flex-1 flex-col bg-black lg:min-h-screen">
          {/* Video */}
          <div className="absolute inset-0">
            {isLive ? (
              <div
                ref={videoRef}
                className="h-full w-full"
              />
            ) : (
              <video
                src={streamData.video_url}
                controls
                className="h-full w-full object-contain bg-black"
              />
            )}

            {/* Video gradient */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80" />
          </div>

          {/* =================================================
              TOP CREATOR BAR
          ================================================= */}

          <div className="absolute left-0 right-0 top-0 z-20 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              {/* Creator */}
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 text-lg font-black shadow-lg">
                  {(streamData.creator_name ||
                    "S")[0].toUpperCase()}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-bold">
                      {streamData.creator_name || "Streamer"}
                    </p>

                    <ShieldCheck
                      size={14}
                      className="shrink-0 text-cyan-300"
                    />
                  </div>

                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-white/60">
                    <span>
                      {viewers || 0} watching
                    </span>

                    {isLive && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1 text-red-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse" />
                          LIVE
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {!isHost && (
                  <button
                    type="button"
                    className="ml-1 rounded-full bg-white px-4 py-2 text-xs font-bold text-black transition hover:scale-105"
                  >
                    Follow
                  </button>
                )}
              </div>

              {/* Right controls */}
              <div className="flex items-center gap-2">
                <div className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-3 py-2 backdrop-blur-md sm:flex">
                  <Coins
                    size={14}
                    className="text-yellow-300"
                  />

                  <span className="text-xs font-bold text-yellow-200">
                    {balance}
                  </span>
                </div>

                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/30 backdrop-blur-md transition hover:bg-white/10"
                >
                  <MoreHorizontal size={19} />
                </button>
              </div>
            </div>
          </div>

          {/* =================================================
              LIVE BADGE
          ================================================= */}

          {isLive && !streamEnded && (
            <div className="absolute left-4 top-24 z-20">
              <div className="flex items-center gap-2 rounded-full border border-red-300/20 bg-red-500/15 px-3 py-1.5 text-[11px] font-bold backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse" />
                LIVE
              </div>
            </div>
          )}

          {/* =================================================
              WELLNESS PROMPT
          ================================================= */}

          {!isHost && isLive && (
            <button
              type="button"
              onClick={() => setShowWellness(true)}
              className="absolute bottom-24 left-4 z-20 flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-2 text-xs text-white/80 backdrop-blur-xl transition hover:bg-black/60 sm:bottom-6"
            >
              <Wind
                size={14}
                className="text-cyan-300"
              />

              <span>Need a little reset?</span>
            </button>
          )}

          {/* =================================================
              RIGHT SOCIAL ACTIONS
          ================================================= */}

          {!isHost && (
            <div className="absolute bottom-24 right-4 z-20 flex flex-col items-center gap-4 sm:bottom-8">
              <button
                type="button"
                onClick={handleLike}
                className="group flex flex-col items-center gap-1"
              >
                <div
                  className={`
                    flex h-12 w-12 items-center justify-center
                    rounded-full border border-white/10
                    bg-black/30 backdrop-blur-xl
                    transition
                    ${
                      liked
                        ? "scale-110 bg-pink-500/20"
                        : "group-hover:bg-white/10"
                    }
                  `}
                >
                  <Heart
                    size={23}
                    fill={liked ? "currentColor" : "none"}
                    className={
                      liked
                        ? "text-pink-400"
                        : "text-white"
                    }
                  />
                </div>

                <span className="text-[10px] font-semibold text-white/70">
                  {likes}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("stream-chat")
                    ?.focus()
                }
                className="flex flex-col items-center gap-1"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-black/30 backdrop-blur-xl">
                  <MessageCircle size={22} />
                </div>

                <span className="text-[10px] font-semibold text-white/70">
                  Chat
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsGiftMenuOpen(true)}
                className="flex flex-col items-center gap-1"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-purple-500 shadow-lg">
                  <Gift size={21} />
                </div>

                <span className="text-[10px] font-semibold text-white/70">
                  Gift
                </span>
              </button>
            </div>
          )}

          {/* =================================================
              HOST END BUTTON
          ================================================= */}

          {isHost && isLive && (
            <button
              type="button"
              onClick={handleEndStream}
              className="absolute bottom-5 right-5 z-30 rounded-full bg-red-500 px-5 py-3 text-sm font-bold shadow-xl transition hover:bg-red-600"
            >
              End live
            </button>
          )}

          {/* =================================================
              STREAM ENDED
          ================================================= */}

          {streamEnded && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/85 px-6 text-center backdrop-blur-sm">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-white/10">
                <Sparkles size={27} />
              </div>

              <h2 className="text-2xl font-bold">
                This live has ended
              </h2>

              <p className="mt-2 max-w-sm text-sm text-white/50">
                Thanks for hanging out. There are more
                things waiting for you.
              </p>

              <button
                type="button"
                onClick={() => navigate("/")}
                className="mt-6 rounded-full bg-white px-6 py-3 text-sm font-bold text-black"
              >
                Browse more
              </button>
            </div>
          )}

          {/* =================================================
              AGORA ERROR
          ================================================= */}

          {agoraError && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/85 px-6 text-center backdrop-blur-sm">
              <h2 className="text-xl font-bold">
                Something went wrong
              </h2>

              <p className="mt-2 max-w-sm text-sm text-white/50">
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
        </main>

        {/* ===================================================
            CHAT PANEL
        =================================================== */}

        <aside
          id="stream-chat"
          className="
            relative
            flex
            h-[430px]
            w-full
            flex-col
            border-t border-white/[0.07]
            bg-[#0d0d13]
            lg:h-screen
            lg:w-[380px]
            lg:border-l
            lg:border-t-0
          "
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div>
              <p className="text-sm font-bold">
                Live chat
              </p>

              <p className="mt-0.5 text-[11px] text-white/40">
                Be kind. Have fun.
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
              <Sparkles
                size={12}
                className="text-cyan-300"
              />

              <span className="text-[10px] font-semibold text-white/60">
                good vibes
              </span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.04]">
                  <MessageCircle
                    size={22}
                    className="text-white/30"
                  />
                </div>

                <p className="text-sm font-semibold text-white/70">
                  You're early 👋
                </p>

                <p className="mt-1 max-w-[220px] text-xs leading-5 text-white/35">
                  Say hi and start the conversation.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={
                      msg.isSystem
                        ? "rounded-xl bg-pink-400/[0.06] px-3 py-2 text-center text-xs text-pink-300"
                        : "rounded-2xl bg-white/[0.035] px-3 py-2.5"
                    }
                  >
                    {!msg.isSystem && (
                      <div className="mb-1 flex items-center gap-2">
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 text-[8px] font-bold">
                          {(msg.user || "U")[0].toUpperCase()}
                        </div>

                        <span className="text-[11px] font-bold text-cyan-300">
                          {msg.user === "You"
                            ? "You"
                            : msg.user}
                        </span>
                      </div>
                    )}

                    <p className="break-words text-sm leading-5 text-white/80">
                      {msg.text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Composer */}
          {!isHost && (
            <div className="border-t border-white/[0.07] bg-[#0d0d13] p-3">
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5">
                <button
                  type="button"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white/40 transition hover:bg-white/10 hover:text-white"
                >
                  <Smile size={18} />
                </button>

                <input
                  id="stream-chat"
                  value={input}
                  onChange={(e) =>
                    setInput(e.target.value)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      sendMessage();
                    }
                  }}
                  placeholder="Say something..."
                  className="min-w-0 flex-1 bg-transparent px-1 text-sm text-white outline-none placeholder:text-white/30"
                />

                <button
                  type="button"
                  onClick={sendMessage}
                  disabled={!input.trim()}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-black transition disabled:opacity-30"
                >
                  <Send size={16} />
                </button>
              </div>

              <div className="mt-2 flex items-center justify-between px-1">
                <button
                  type="button"
                  onClick={() =>
                    setIsGiftMenuOpen(true)
                  }
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-pink-300 transition hover:text-pink-200"
                >
                  <Gift size={13} />
                  Send a gift
                </button>

                <span className="text-[10px] text-white/25">
                  {balance} coins
                </span>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* =====================================================
          WELLNESS MODAL
      ===================================================== */}

      {showWellness && (
        <WellnessPrompt
          onClose={() => setShowWellness(false)}
        />
      )}

      {/* =====================================================
          GIFT MODAL
      ===================================================== */}

      {isGiftMenuOpen && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-5">
          <div className="w-full max-w-lg rounded-t-[28px] border border-white/10 bg-[#111118] p-5 shadow-2xl sm:rounded-[28px]">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-pink-500 to-purple-500">
                    <Gift size={17} />
                  </div>

                  <h3 className="text-lg font-bold">
                    Send some love
                  </h3>
                </div>

                <p className="mt-1 pl-11 text-xs text-white/40">
                  Your balance: {balance} coins
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setIsGiftMenuOpen(false)
                }
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.05] text-white/50 transition hover:bg-white/10 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {GIFTS_DATA.map((gift) => {
                const canAfford =
                  balance >= gift.price;

                return (
                  <button
                    key={gift.id}
                    type="button"
                    onClick={() =>
                      handleSendGift(gift)
                    }
                    disabled={!canAfford}
                    className={`
                      group flex min-h-[115px] flex-col items-center justify-center rounded-2xl border p-3 transition
                      ${
                        canAfford
                          ? "border-white/10 bg-white/[0.035] hover:-translate-y-1 hover:border-pink-400/30 hover:bg-pink-400/[0.06]"
                          : "cursor-not-allowed border-white/[0.04] bg-white/[0.015] opacity-35"
                      }
                    `}
                  >
                    <span className="text-3xl transition group-hover:scale-110">
                      {gift.icon}
                    </span>

                    <span className="mt-2 text-xs font-bold">
                      {gift.name}
                    </span>

                    <span className="mt-1 flex items-center gap-1 text-[10px] text-yellow-300">
                      <Coins size={10} />
                      {gift.price}
                    </span>
                  </button>
                );
              })}
            </div>

            {balance < 10 && (
              <div className="mt-5 rounded-2xl border border-yellow-300/10 bg-yellow-300/[0.04] p-3 text-center text-xs text-white/50">
                You're running low on coins.{" "}
                <Link
                  to="/shop"
                  className="font-bold text-pink-300 hover:text-pink-200"
                >
                  Get more
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/*
|--------------------------------------------------------------------------
| WELLNESS PROMPT
|--------------------------------------------------------------------------
*/

function WellnessPrompt({ onClose }) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-5 backdrop-blur-md">
      <div className="relative w-full max-w-md overflow-hidden rounded-[30px] border border-white/10 bg-[#111118] p-7 text-center shadow-2xl">
        {/* Decorative glow */}
        <div className="pointer-events-none absolute left-1/2 top-[-100px] h-64 w-64 -translate-x-1/2 rounded-full bg-cyan-400/10 blur-[80px]" />

        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/40 transition hover:bg-white/10 hover:text-white"
        >
          <X size={17} />
        </button>

        <div className="relative">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400/20 to-purple-400/20 text-cyan-300">
            <Wind size={28} />
          </div>

          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-cyan-300/10 bg-cyan-300/[0.05] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
            <Sparkles size={12} />
            Quick reset
          </div>

          <h2 className="text-2xl font-bold">
            Take a tiny breather?
          </h2>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-white/45">
            You've been scrolling for a while.
            Nothing dramatic — just a little reminder
            to look away from the screen and breathe.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2">
            <WellnessTip
              emoji="💧"
              title="Water"
              text="Have a sip"
            />

            <WellnessTip
              emoji="👀"
              title="Eyes"
              text="Look away"
            />

            <WellnessTip
              emoji="🌬️"
              title="Breathe"
              text="Slow down"
            />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-6 w-full rounded-2xl bg-white px-5 py-3.5 text-sm font-bold text-black transition hover:bg-white/90"
          >
            I'm good 💙
          </button>

          <p className="mt-3 text-[10px] text-white/25">
            You can always come back when you're ready.
          </p>
        </div>
      </div>
    </div>
  );
}

function WellnessTip({ emoji, title, text }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3">
      <div className="text-xl">{emoji}</div>

      <p className="mt-2 text-[11px] font-bold">
        {title}
      </p>

      <p className="mt-1 text-[9px] text-white/30">
        {text}
      </p>
    </div>
  );
}

export default WatchStream;
