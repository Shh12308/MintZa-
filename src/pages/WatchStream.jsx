import React, { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import AgoraRTC from "agora-rtc-sdk-ng";
import { Gift, Coins, X, Send } from "lucide-react";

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

/*
 * ============================================================
 * API HELPERS
 * ============================================================
 */

const getAuthHeaders = (token) => ({
  "Content-Type": "application/json",
  ...(token
    ? {
        Authorization: `Bearer ${token}`,
      }
    : {}),
});

/*
 * Get the currently authenticated Mintza user.
 *
 * IMPORTANT:
 * user.uuid is the canonical Mintza identity.
 *
 * We do NOT generate a UUID in the browser and we do NOT
 * allow the client to choose which account it represents.
 */
const getCurrentUser = async (token) => {
  if (!token) return null;

  try {
    const res = await fetch(`${BACKEND}/api/users/me`, {
      method: "GET",
      headers: getAuthHeaders(token),
    });

    if (!res.ok) {
      console.error(
        "Failed to fetch current user:",
        res.status,
        res.statusText
      );
      return null;
    }

    const data = await res.json();

    /*
     * Supports either:
     *
     * { user: {...} }
     *
     * or:
     *
     * {...}
     */
    const user = data?.user ?? data;

    if (!user?.uuid) {
      console.error(
        "Current user response does not contain user.uuid:",
        data
      );
      return null;
    }

    return user;
  } catch (error) {
    console.error("Current user fetch error:", error);
    return null;
  }
};

/*
 * Agora token.
 *
 * The backend should determine the authenticated user from
 * the Authorization JWT.
 *
 * The frontend sends the channel name only.
 *
 * Backend should return something like:
 *
 * {
 *   token: "...",
 *   appId: "...",
 *   uid: 9
 * }
 *
 * uid is Agora's numeric UID.
 *
 * user.uuid remains Mintza's canonical identity.
 */
const getAgoraToken = async (channelName, token) => {
  if (!channelName || !token) return null;

  try {
    const res = await fetch(`${BACKEND}/api/agora/token`, {
      method: "POST",
      headers: getAuthHeaders(token),
      body: JSON.stringify({
        channelName,
      }),
    });

    if (!res.ok) {
      console.error(
        "Agora token request failed:",
        res.status,
        res.statusText
      );
      return null;
    }

    const data = await res.json();

    if (!data?.token || !data?.appId) {
      console.error("Invalid Agora token response:", data);
      return null;
    }

    return data;
  } catch (error) {
    console.error("Agora token error:", error);
    return null;
  }
};

/*
 * ============================================================
 * COMPONENT
 * ============================================================
 */

const WatchStream = ({ role = "audience" }) => {
  const isHost = role === "host";

  const { id: streamId } = useParams();
  const navigate = useNavigate();

  const videoRef = useRef(null);
  const tracksRef = useRef([]);
  const agoraClientRef = useRef(null);

  /*
   * Keep the latest authenticated user available to callbacks.
   */
  const userRef = useRef(null);

  /*
   * Prevent duplicate gift/chat actions while a request/socket
   * operation is being processed.
   */
  const sendingGiftRef = useRef(false);

  const [currentUser, setCurrentUser] = useState(null);

  const [isLive, setIsLive] = useState(false);
  const [streamEnded, setStreamEnded] = useState(false);

  const [agoraError, setAgoraError] = useState(null);
  const [agoraConnected, setAgoraConnected] = useState(false);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  const [streamData, setStreamData] = useState(null);

  const [balance, setBalance] = useState(0);
  const [isGiftMenuOpen, setIsGiftMenuOpen] = useState(false);
  const [viewers, setViewers] = useState(0);

  const token = localStorage.getItem("mintza_token");

  /*
   * ==========================================================
   * CURRENT USER
   * ==========================================================
   *
   * user.uuid is the canonical Mintza identity.
   */
  useEffect(() => {
    let cancelled = false;

    const loadUser = async () => {
      if (!token) {
        setCurrentUser(null);
        userRef.current = null;
        return;
      }

      const user = await getCurrentUser(token);

      if (cancelled) return;

      if (!user) {
        console.error("Unable to identify logged-in Mintza user.");
        setCurrentUser(null);
        userRef.current = null;
        return;
      }

      if (!user.uuid) {
        console.error("Authenticated user has no UUID.");
        setCurrentUser(null);
        userRef.current = null;
        return;
      }

      userRef.current = user;
      setCurrentUser(user);
    };

    loadUser();

    return () => {
      cancelled = true;
    };
  }, [token]);

  /*
   * ==========================================================
   * FETCH STREAM
   * ==========================================================
   */

  useEffect(() => {
    let cancelled = false;

    const fetchStream = async () => {
      if (!streamId) return;

      try {
        const res = await fetch(
          `${BACKEND}/api/livestreams/${streamId}`
        );

        if (!res.ok) {
          console.error(
            "Stream request failed:",
            res.status,
            res.statusText
          );
          return;
        }

        const data = await res.json();

        if (cancelled) return;

        const stream = data?.stream ?? data;

        setStreamData(stream);
        setIsLive(Boolean(stream?.is_live));

        /*
         * Optional consistency check.
         *
         * The backend should ideally return creator_uuid.
         *
         * We do NOT use this to authenticate the user.
         * Authentication still comes from the JWT.
         */
        if (stream?.creator_uuid) {
          console.debug(
            "Stream creator UUID:",
            stream.creator_uuid
          );
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Stream load error:", error);
        }
      }
    };

    fetchStream();

    return () => {
      cancelled = true;
    };
  }, [streamId]);

  /*
   * ==========================================================
   * WALLET
   * ==========================================================
   */

  const fetchBalance = useCallback(async () => {
    if (!token) {
      setBalance(0);
      return;
    }

    try {
      const res = await fetch(`${BACKEND}/api/wallet/balance`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        console.error(
          "Wallet request failed:",
          res.status,
          res.statusText
        );
        return;
      }

      const data = await res.json();

      setBalance(Number(data?.balance ?? 0));
    } catch (error) {
      console.error("Balance fetch error:", error);
    }
  }, [token]);

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  /*
   * ==========================================================
   * SOCKET EVENTS
   * ==========================================================
   *
   * The server should associate the socket with the authenticated
   * user UUID from the JWT/session.
   *
   * We don't trust a userUuid coming from an incoming message.
   */

  useSocketEvent("viewer-count", (data) => {
    /*
     * Some socket implementations send:
     *
     * { streamId, count }
     *
     * Others may send just:
     *
     * { count }
     */
    if (
      data?.streamId &&
      String(data.streamId) !== String(streamId)
    ) {
      return;
    }

    setViewers(Number(data?.count ?? 0));
  });

  useSocketEvent("chat-message", (msg) => {
    /*
     * Ignore messages belonging to another stream if the backend
     * sends streamId.
     */
    if (
      msg?.streamId &&
      String(msg.streamId) !== String(streamId)
    ) {
      return;
    }

    const normalizedMessage = {
      ...msg,

      /*
       * Preserve the server's UUID if supplied.
       */
      userUuid:
        msg?.userUuid ??
        msg?.user_uuid ??
        msg?.user?.uuid ??
        null,

      id: msg?.id ?? `${Date.now()}-${Math.random()}`,
    };

    setMessages((prev) => [
      ...prev.slice(-49),
      normalizedMessage,
    ]);
  });

  useSocketEvent("gift-received", (data) => {
    /*
     * Ignore gifts from another stream.
     */
    if (
      data?.streamId &&
      String(data.streamId) !== String(streamId)
    ) {
      return;
    }

    const gift = GIFTS_DATA.find(
      (item) => Number(item.id) === Number(data?.giftId)
    );

    if (!gift) return;

    playGiftSound(gift.sound);

    const senderName =
      data?.username ??
      data?.user?.username ??
      "Someone";

    const senderUuid =
      data?.userUuid ??
      data?.user_uuid ??
      data?.user?.uuid ??
      null;

    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-gift`,
        text: `${senderName} sent a ${gift.name}!`,
        user: "System",
        userUuid: senderUuid,
        isSystem: true,
      },
    ]);
  });

  /*
   * ==========================================================
   * GIFT SOUND
   * ==========================================================
   */

  const playGiftSound = (soundPath) => {
    if (!soundPath) return;

    try {
      const audio = new Audio(soundPath);

      audio.play().catch(() => {
        /*
         * Browser may block autoplay.
         * That's okay.
         */
      });
    } catch {
      // Ignore audio errors.
    }
  };

  /*
   * ==========================================================
   * AGORA
   * ==========================================================
   *
   * IMPORTANT:
   *
   * Mintza identity:
   *
   *     currentUser.uuid
   *
   * Agora identity:
   *
   *     tokenData.uid
   *
   * The backend is responsible for mapping the authenticated
   * Mintza UUID -> stable Agora numeric UID.
   */

  useEffect(() => {
    if (!isLive) return;
    if (!streamId) return;
    if (!currentUser?.uuid) return;
    if (!token) return;

    let disposed = false;

    const client = AgoraRTC.createClient({
      mode: "rtc",
      codec: "vp8",
    });

    agoraClientRef.current = client;

    const handleUserPublished = async (
      user,
      mediaType
    ) => {
      try {
        await client.subscribe(user, mediaType);

        if (disposed) return;

        if (mediaType === "video") {
          if (user.videoTrack && videoRef.current) {
            user.videoTrack.play(videoRef.current);
          }
        }

        if (mediaType === "audio") {
          if (user.audioTrack) {
            user.audioTrack.play();
          }
        }
      } catch (error) {
        if (error?.code !== "OPERATION_ABORTED") {
          console.error(
            "Agora subscribe failed:",
            error
          );
        }
      }
    };

    const handleUserLeft = (user) => {
      console.debug(
        "Agora user left:",
        user?.uid
      );

      if (!isHost) {
        /*
         * For a single-host stream, this generally means the
         * broadcaster left.
         */
        setStreamEnded(true);
        setIsLive(false);
      }
    };

    const handleConnectionStateChange = (
      curState,
      prevState,
      reason
    ) => {
      console.debug(
        "Agora connection:",
        prevState,
        "->",
        curState,
        reason
      );

      if (curState === "CONNECTED") {
        setAgoraConnected(true);
        setAgoraError(null);
      }

      if (
        curState === "RECONNECTING" ||
        curState === "DISCONNECTED"
      ) {
        setAgoraConnected(false);
      }

      if (curState === "FAILED") {
        setAgoraConnected(false);
        setAgoraError(
          "The live connection was interrupted. Please try again."
        );
      }
    };

    client.on(
      "user-published",
      handleUserPublished
    );

    client.on(
      "user-left",
      handleUserLeft
    );

    client.on(
      "connection-state-change",
      handleConnectionStateChange
    );

    const initAgora = async () => {
      try {
        setAgoraError(null);

        /*
         * Request the Agora token using the logged-in JWT.
         *
         * Backend MUST derive the Mintza UUID from the JWT.
         */
        const tokenData = await getAgoraToken(
          streamId,
          token
        );

        if (!tokenData?.token || !tokenData?.appId) {
          throw new Error(
            "Failed to get valid Agora credentials."
          );
        }

        /*
         * Agora UID must come from the backend.
         *
         * This is deliberately NOT currentUser.uuid.
         */
        const agoraUid =
          tokenData.uid ??
          tokenData.userId ??
          null;

        if (
          agoraUid === null ||
          agoraUid === undefined
        ) {
          throw new Error(
            "Backend did not return an Agora UID."
          );
        }

        if (disposed) return;

        console.debug("Mintza user UUID:", currentUser.uuid);
        console.debug("Agora UID:", agoraUid);
        console.debug("Agora channel:", streamId);

        /*
         * Join using:
         *
         * channel = streamId
         * token = backend-generated token
         * uid = backend-generated numeric UID
         */
        await client.join(
          tokenData.appId,
          String(streamId),
          tokenData.token,
          agoraUid
        );

        if (disposed) {
          try {
            await client.leave();
          } catch {
            // Ignore cleanup errors.
          }

          return;
        }

        setAgoraConnected(true);

        /*
         * HOST
         * ----
         * Host publishes camera/microphone.
         */
        if (isHost) {
          const [mic, cam] =
            await AgoraRTC.createMicrophoneAndCameraTracks();

          if (disposed) {
            mic.close();
            cam.close();

            try {
              await client.leave();
            } catch {
              // Ignore cleanup errors.
            }

            return;
          }

          tracksRef.current = [mic, cam];

          await client.publish([
            mic,
            cam,
          ]);

          if (videoRef.current) {
            cam.play(videoRef.current);
          }
        }
      } catch (error) {
        if (
          disposed ||
          error?.code === "OPERATION_ABORTED"
        ) {
          return;
        }

        console.error(
          "Agora connection error:",
          error
        );

        setAgoraConnected(false);

        /*
         * WS_ABORT / WebSocket errors are generally connection
         * problems rather than user identity problems.
         */
        if (
          error?.code === "WS_ABORT" ||
          error?.message?.includes("WebSocket")
        ) {
          setAgoraError(
            "The live connection was interrupted. Agora is trying to reconnect."
          );
        } else {
          setAgoraError(
            "Could not connect to the stream. Please try again."
          );
        }
      }
    };

    initAgora();

    return () => {
      disposed = true;

      setAgoraConnected(false);

      client.off(
        "user-published",
        handleUserPublished
      );

      client.off(
        "user-left",
        handleUserLeft
      );

      client.off(
        "connection-state-change",
        handleConnectionStateChange
      );

      for (const track of tracksRef.current) {
        try {
          track.stop();
        } catch {
          // Ignore.
        }

        try {
          track.close();
        } catch {
          // Ignore.
        }
      }

      tracksRef.current = [];

      client.leave().catch(() => {});

      if (agoraClientRef.current === client) {
        agoraClientRef.current = null;
      }
    };
  }, [
    isLive,
    streamId,
    currentUser?.uuid,
    token,
    isHost,
  ]);

  /*
   * ==========================================================
   * SEND CHAT
   * ==========================================================
   */

  const sendMessage = () => {
    const text = input.trim();

    if (!text) return;

    if (!token) {
      alert("Please log in to chat.");
      return;
    }

    if (!currentUser?.uuid) {
      alert(
        "Your account could not be identified. Please refresh."
      );
      return;
    }

    const socket = window.socket;

    if (!socket) {
      alert(
        "Connection error. Please refresh the page."
      );
      return;
    }

    /*
     * IMPORTANT:
     *
     * userUuid is included for routing/debugging, but the
     * backend should ALWAYS verify the UUID against the
     * authenticated JWT/socket session.
     */
    socket.emit("stream-chat-message", {
      streamId: String(streamId),

      /*
       * Canonical Mintza identity.
       */
      userUuid: currentUser.uuid,

      text,

      /*
       * Keep token only if your existing socket server
       * specifically expects it.
       *
       * Prefer authenticating the socket once rather than
       * sending JWTs with every message.
       */
      token,
    });

    setInput("");
  };

  /*
   * ==========================================================
   * SEND GIFT
   * ==========================================================
   */

  const handleSendGift = (gift) => {
    if (!gift) return;

    if (!token) {
      alert("Please log in to send gifts.");
      return;
    }

    if (!currentUser?.uuid) {
      alert(
        "Your account could not be identified. Please refresh."
      );
      return;
    }

    if (balance < gift.price) {
      return;
    }

    if (sendingGiftRef.current) {
      return;
    }

    const socket = window.socket;

    if (!socket) {
      alert(
        "Connection error. Please refresh the page."
      );
      return;
    }

    sendingGiftRef.current = true;

    /*
     * Optimistically close the menu.
     */
    setIsGiftMenuOpen(false);

    /*
     * The backend should derive the sender UUID from the
     * authenticated socket/JWT.
     */
    socket.emit(
      "send-gift",
      {
        streamId: String(streamId),

        /*
         * Canonical Mintza user identity.
         */
        userUuid: currentUser.uuid,

        giftId: gift.id,
        amount: gift.price,

        token,
      },
      (response) => {
        sendingGiftRef.current = false;

        /*
         * If your socket server supports acknowledgements,
         * this gives us a proper success/failure path.
         */
        if (response?.success === false) {
          console.error(
            "Gift failed:",
            response
          );

          /*
           * Refresh balance because the server may have
           * rejected the transaction.
           */
          fetchBalance();

          alert(
            response?.message ??
              "Unable to send gift."
          );

          return;
        }

        /*
         * If the backend confirms the transaction, refresh the
         * authoritative wallet balance.
         */
        fetchBalance();
      }
    );

    /*
     * Fallback for socket servers that don't implement
     * acknowledgements.
     *
     * We do NOT permanently trust the optimistic balance.
     * The wallet endpoint remains authoritative.
     */
    setBalance((prev) =>
      Math.max(0, prev - gift.price)
    );

    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-local-gift`,
        text: `You sent a ${gift.name}!`,
        user: "You",
        userUuid: currentUser.uuid,
        isSystem: true,
      },
    ]);

    /*
     * Reset the lock if the socket server doesn't provide
     * acknowledgements.
     */
    window.setTimeout(() => {
      sendingGiftRef.current = false;
    }, 1500);
  };

  /*
   * ==========================================================
   * END STREAM
   * ==========================================================
   */

  const handleEndStream = async () => {
    if (!isHost) return;

    if (!token) {
      navigate("/");
      return;
    }

    try {
      await fetch(
        `${BACKEND}/api/livestreams/end/${streamId}`,
        {
          method: "POST",
          headers: getAuthHeaders(token),

          /*
           * No user UUID is supplied here.
           *
           * Backend should identify the host from the JWT.
           */
        }
      );
    } catch (error) {
      console.error(
        "Failed to end stream on backend:",
        error
      );
    }

    navigate("/");
  };

  /*
   * ==========================================================
   * CLOSE GIFT MENU
   * ==========================================================
   */

  const closeGiftMenu = () => {
    setIsGiftMenuOpen(false);
  };

  /*
   * ==========================================================
   * LOADING / AUTH
   * ==========================================================
   */

  if (!token) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="text-center">
          <h1 className="text-xl font-bold">
            Please log in
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            You need an account to watch this stream.
          </p>

          <button
            type="button"
            onClick={() => navigate("/login")}
            className="mt-5 rounded-lg bg-pink-600 px-5 py-3 font-semibold hover:bg-pink-700"
          >
            Log in
          </button>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-gray-400">
          Connecting your account...
        </div>
      </div>
    );
  }

  if (!streamData) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-gray-400">
          Loading stream...
        </div>
      </div>
    );
  }

  /*
   * ==========================================================
   * RENDER
   * ==========================================================
   */

  return (
    <div className="watch-container bg-black min-h-screen text-white flex flex-col lg:flex-row">
      {/* ======================================================
          VIDEO
      ====================================================== */}

      <div className="video-section flex-1 relative min-h-[70vh] lg:min-h-screen bg-gray-900">
        {isLive ? (
          <div
            ref={videoRef}
            className="video-player live-player absolute inset-0 w-full h-full"
          />
        ) : (
          <video
            src={streamData.video_url}
            controls
            playsInline
            className="video-player absolute inset-0 w-full h-full object-contain"
          />
        )}

        {/* ====================================================
            LIVE INDICATOR
        ==================================================== */}

        {isLive && !streamEnded && (
          <div className="absolute top-4 left-4 bg-red-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2 z-10 shadow-lg">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />

            {isHost
              ? "YOU ARE LIVE"
              : "LIVE"}

            <span className="opacity-80">
              •
            </span>

            {viewers} Viewers
          </div>
        )}

        {/* ====================================================
            CONNECTION STATUS
        ==================================================== */}

        {isLive &&
          !streamEnded &&
          !agoraConnected &&
          !agoraError && (
            <div className="absolute top-4 right-4 z-10 rounded-full bg-black/70 px-3 py-1 text-xs text-yellow-300 backdrop-blur">
              Connecting...
            </div>
          )}

        {/* ====================================================
            HOST END BUTTON
        ==================================================== */}

        {isHost && isLive && (
          <button
            type="button"
            onClick={handleEndStream}
            className="absolute bottom-4 right-4 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg font-bold z-10 shadow-lg"
          >
            End Stream
          </button>
        )}

        {/* ====================================================
            STREAM ENDED
        ==================================================== */}

        {streamEnded && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4 z-20">
            <p className="text-lg font-bold">
              This stream has ended.
            </p>

            <button
              type="button"
              onClick={() => navigate("/")}
              className="bg-pink-600 hover:bg-pink-700 px-4 py-2 rounded-lg"
            >
              Browse more streams
            </button>
          </div>
        )}

        {/* ====================================================
            AGORA ERROR
        ==================================================== */}

        {agoraError && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4 z-20 p-6 text-center">
            <p className="text-lg">
              {agoraError}
            </p>

            <button
              type="button"
              onClick={() =>
                window.location.reload()
              }
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* ======================================================
          SIDEBAR
      ====================================================== */}

      <div className="sidebar w-full lg:w-96 bg-gray-900 border-l border-gray-800 flex flex-col h-[500px] lg:h-screen">
        {/* Header */}

        <div className="p-4 border-b border-gray-800 flex justify-between items-center gap-3">
          <div className="min-w-0">
            <h2 className="font-bold truncate">
              {streamData.title}
            </h2>

            <p className="text-xs text-gray-400 truncate">
              by{" "}
              {streamData.creator_name ||
                streamData.creator?.username ||
                "Streamer"}
            </p>
          </div>

          <div className="flex items-center gap-1 bg-gray-800 px-2 py-1 rounded-full border border-gray-700 shrink-0">
            <Coins className="w-3 h-3 text-yellow-400" />

            <span className="text-xs font-bold text-yellow-400">
              {balance}
            </span>
          </div>
        </div>

        {/* ====================================================
            ACCOUNT DEBUG / IDENTITY
        ==================================================== */}

        {import.meta.env?.DEV && (
          <div className="px-4 py-2 border-b border-gray-800 bg-black/20">
            <p className="text-[10px] uppercase tracking-wider text-gray-600">
              Logged in as
            </p>

            <p className="mt-0.5 text-[10px] text-gray-500 truncate">
              {currentUser.username ||
                currentUser.display_name ||
                "User"}
            </p>

            <p className="text-[9px] text-gray-700 truncate">
              UUID: {currentUser.uuid}
            </p>
          </div>
        )}

        {/* ====================================================
            CHAT
        ==================================================== */}

        <div className="chat-messages flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 && (
            <div className="text-center text-xs text-gray-600 py-8">
              No messages yet.
              <br />
              Start the conversation.
            </div>
          )}

          {messages.map((msg) => {
            const messageUuid =
              msg?.userUuid ??
              msg?.user_uuid ??
              null;

            const isCurrentUser =
              messageUuid &&
              currentUser?.uuid &&
              messageUuid === currentUser.uuid;

            return (
              <div
                key={msg.id}
                className={`text-sm break-words ${
                  msg.isSystem
                    ? "text-pink-400 italic text-center my-2"
                    : "text-white"
                }`}
              >
                {!msg.isSystem && (
                  <span
                    className={`font-bold mr-2 ${
                      isCurrentUser
                        ? "text-pink-400"
                        : "text-blue-400"
                    }`}
                  >
                    {isCurrentUser
                      ? "You"
                      : msg.user ||
                        msg.username ||
                        "User"}
                    :
                  </span>
                )}

                {msg.text}
              </div>
            );
          })}
        </div>

        {/* ====================================================
            CHAT INPUT
        ==================================================== */}

        {!isHost && (
          <div className="p-4 bg-gray-800 border-t border-gray-700">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(event) =>
                  setInput(event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Say something..."
                maxLength={500}
                className="flex-1 min-w-0 bg-gray-900 rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-blue-500 border border-gray-700"
              />

              <button
                type="button"
                onClick={sendMessage}
                disabled={!input.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed p-2 rounded-lg"
                aria-label="Send message"
              >
                <Send size={18} />
              </button>

              <button
                type="button"
                onClick={() =>
                  setIsGiftMenuOpen(true)
                }
                className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 p-2 rounded-lg"
                aria-label="Send gift"
              >
                <Gift size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ======================================================
          GIFT MODAL
      ====================================================== */}

      {isGiftMenuOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center">
          <div className="bg-gray-900 w-full sm:w-[500px] rounded-t-2xl sm:rounded-2xl p-6 border border-gray-700 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Coins className="text-yellow-400" />

                Send Gift
              </h3>

              <button
                type="button"
                onClick={closeGiftMenu}
                className="text-gray-400 hover:text-white"
                aria-label="Close gift menu"
              >
                <X />
              </button>
            </div>

            <div className="mb-4 flex items-center justify-between rounded-xl bg-gray-800 px-4 py-3">
              <span className="text-sm text-gray-400">
                Your balance
              </span>

              <span className="flex items-center gap-1 font-bold text-yellow-400">
                <Coins className="w-4 h-4" />
                {balance}
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-[50vh] overflow-y-auto">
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
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                      canAfford
                        ? "bg-gray-800 border-gray-700 hover:bg-gray-700 hover:border-pink-500 active:scale-95"
                        : "bg-gray-900 border-gray-800 opacity-50 cursor-not-allowed"
                    }`}
                  >
                    <span className="text-3xl mb-2">
                      {gift.icon}
                    </span>

                    <span className="text-xs font-bold text-white">
                      {gift.name}
                    </span>

                    <span className="text-[10px] text-yellow-400 font-mono mt-1">
                      {gift.price}
                    </span>
                  </button>
                );
              })}
            </div>

            {balance < 10 && (
              <div className="mt-4 text-center text-sm text-gray-400">
                Not enough coins?{" "}
                <Link
                  to="/shop"
                  onClick={closeGiftMenu}
                  className="text-pink-500 hover:underline"
                >
                  Buy more
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WatchStream;
