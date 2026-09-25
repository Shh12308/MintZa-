import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useNavigate,
  useParams,
  Link,
} from "react-router-dom";

import {
  Coins,
  Gift,
  X,
  Send,
  Scissors,
  Users,
  Radio,
  Mic,
  MicOff,
  Video,
  VideoOff,
} from "lucide-react";

import AgoraRTC from "agora-rtc-sdk-ng";

import { BACKEND } from "../utils/api";
import { socket } from "../utils/socket";

import HypeTrain from "../components/HypeTrain";
import ClipCreator from "../components/ClipCreator";

import {
  ViewerChannelPoints,
  StreamerRewardsPanel,
} from "../components/ChannelPoints";

import {
  SuperChatButton,
  SuperChatMessage,
} from "../components/SuperChat";

import GiftAnimation from "../components/GiftAnimation";

/*
|--------------------------------------------------------------------------
| GIFTS
|--------------------------------------------------------------------------
*/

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
|--------------------------------------------------------------------------
| AUTH HELPERS
|--------------------------------------------------------------------------
*/

const getToken = () =>
  localStorage.getItem("mintza_token");

/*
|--------------------------------------------------------------------------
| PUBLIC USER UUID
|--------------------------------------------------------------------------
|
| Your Neon users table uses:
|
| id         -> internal numeric database ID
| public_id  -> long UUID exposed to clients
|
| We normalize public_id to uuid so the rest of this
| component can consistently use currentUser.uuid.
|--------------------------------------------------------------------------
*/

const getUserUuid = (user) =>
  user?.uuid ??
  user?.public_id ??
  user?.publicId ??
  null;

const getAuthHeaders = (token) => ({
  "Content-Type": "application/json",
  ...(token
    ? {
        Authorization: `Bearer ${token}`,
      }
    : {}),
});

/*
|--------------------------------------------------------------------------
| CURRENT USER
|--------------------------------------------------------------------------
*/

const getCurrentUser = async (token) => {
  if (!token) return null;

  try {
    const response = await fetch(
      `${BACKEND}/api/users/me`,
      {
        method: "GET",
        headers: getAuthHeaders(token),
      }
    );

    if (!response.ok) {
      console.error(
        "Failed to fetch current user:",
        response.status
      );

      return null;
    }

    const data = await response.json();

    const user =
      data?.user ??
      data;

    /*
     * Support all possible backend names:
     *
     * uuid
     * public_id
     * publicId
     */
    const uuid =
      getUserUuid(user);

    if (!uuid) {
      console.error(
        "Authenticated user has no public UUID:",
        data
      );

      return null;
    }

    /*
     * Normalize the public UUID to user.uuid.
     *
     * This means the rest of the component can
     * safely use currentUser.uuid.
     */
    return {
      ...user,
      uuid,
    };
  } catch (error) {
    console.error(
      "Current user request failed:",
      error
    );

    return null;
  }
};

/*
|--------------------------------------------------------------------------
| AGORA TOKEN
|--------------------------------------------------------------------------
|
| IMPORTANT:
|
| The backend identifies the Mintza user from the JWT.
|
| The frontend does NOT generate an Agora UID.
|
| Expected backend response:
|
| {
|   token: "...",
|   appId: "...",
|   uid: 123456
| }
|
|--------------------------------------------------------------------------
*/

const getAgoraToken = async (
  channelName,
  token
) => {
  if (!channelName || !token) {
    return null;
  }

  try {
    const response = await fetch(
      `${BACKEND}/api/agora/token`,
      {
        method: "POST",
        headers: getAuthHeaders(token),
        body: JSON.stringify({
          channelName,
        }),
      }
    );

    if (!response.ok) {
      console.error(
        "Agora token request failed:",
        response.status
      );

      return null;
    }

    const data = await response.json();

    if (
      !data?.token ||
      !data?.appId ||
      data?.uid === undefined ||
      data?.uid === null
    ) {
      console.error(
        "Invalid Agora token response:",
        data
      );

      return null;
    }

    return data;
  } catch (error) {
    console.error(
      "Agora token error:",
      error
    );

    return null;
  }
};

/*
|--------------------------------------------------------------------------
| WATCH STREAM
|--------------------------------------------------------------------------
*/

export default function WatchStream({
  role = "audience",
}) {
  const { id: streamId } = useParams();
  const navigate = useNavigate();

  const isHost =
    role === "host";

  /*
  |--------------------------------------------------------------------------
  | AUTH
  |--------------------------------------------------------------------------
  */

  const token =
    getToken();

  const userRef =
    useRef(null);

  const [
    currentUser,
    setCurrentUser,
  ] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | STREAM
  |--------------------------------------------------------------------------
  */

  const [
    streamData,
    setStreamData,
  ] = useState(null);

  const [
    isLive,
    setIsLive,
  ] = useState(false);

  const [
    streamEnded,
    setStreamEnded,
  ] = useState(false);

  /*
  |--------------------------------------------------------------------------
  | AGORA
  |--------------------------------------------------------------------------
  */

  const agoraClientRef =
    useRef(null);

  const localTracksRef =
    useRef([]);

  const videoRef =
    useRef(null);

  const [
    agoraConnected,
    setAgoraConnected,
  ] = useState(false);

  const [
    agoraError,
    setAgoraError,
  ] = useState(null);

  const [
    micEnabled,
    setMicEnabled,
  ] = useState(true);

  const [
    cameraEnabled,
    setCameraEnabled,
  ] = useState(true);

  /*
  |--------------------------------------------------------------------------
  | CHAT
  |--------------------------------------------------------------------------
  */

  const [
    messages,
    setMessages,
  ] = useState([]);

  const [
    input,
    setInput,
  ] = useState("");

  /*
  |--------------------------------------------------------------------------
  | VIEWERS
  |--------------------------------------------------------------------------
  */

  const [
    viewers,
    setViewers,
  ] = useState(0);

  /*
  |--------------------------------------------------------------------------
  | WALLET
  |--------------------------------------------------------------------------
  */

  const [
    balance,
    setBalance,
  ] = useState(0);

  /*
  |--------------------------------------------------------------------------
  | GIFTS
  |--------------------------------------------------------------------------
  */

  const [
    isGiftMenuOpen,
    setIsGiftMenuOpen,
  ] = useState(false);

  const [
    giftsFlying,
    setGiftsFlying,
  ] = useState([]);

  const sendingGiftRef =
    useRef(false);

  /*
  |--------------------------------------------------------------------------
  | CLIP
  |--------------------------------------------------------------------------
  */

  const [
    showClipCreator,
    setShowClipCreator,
  ] = useState(false);

  /*
  |--------------------------------------------------------------------------
  | LOAD USER
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let cancelled = false;

    const loadUser =
      async () => {
        if (!token) {
          setCurrentUser(null);
          userRef.current = null;
          return;
        }

        const user =
          await getCurrentUser(token);

        if (cancelled) return;

        if (!user?.uuid) {
          setCurrentUser(null);
          userRef.current = null;

          return;
        }

        userRef.current =
          user;

        setCurrentUser(
          user
        );
      };

    loadUser();

    return () => {
      cancelled = true;
    };
  }, [token]);

  /*
  |--------------------------------------------------------------------------
  | LOAD STREAM
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let cancelled = false;

    const loadStream =
      async () => {
        if (!streamId) return;

        try {
          const response =
            await fetch(
              `${BACKEND}/api/livestreams/${streamId}`
            );

          if (!response.ok) {
            console.error(
              "Failed to load stream:",
              response.status
            );

            return;
          }

          const data =
            await response.json();

          if (cancelled) return;

          const stream =
            data?.stream ??
            data;

          setStreamData(
            stream
          );

          setIsLive(
            Boolean(
              stream?.is_live
            )
          );
        } catch (error) {
          if (!cancelled) {
            console.error(
              "Stream request failed:",
              error
            );
          }
        }
      };

    loadStream();

    return () => {
      cancelled = true;
    };
  }, [streamId]);

  /*
  |--------------------------------------------------------------------------
  | WALLET BALANCE
  |--------------------------------------------------------------------------
  */

  const fetchBalance =
    useCallback(
      async () => {
        if (!token) {
          setBalance(0);
          return;
        }

        try {
          const response =
            await fetch(
              `${BACKEND}/api/wallet/balance`,
              {
                headers: {
                  Authorization:
                    `Bearer ${token}`,
                },
              }
            );

          if (!response.ok) {
            console.error(
              "Wallet request failed:",
              response.status
            );

            return;
          }

          const data =
            await response.json();

          setBalance(
            Number(
              data?.balance ??
                0
            )
          );
        } catch (error) {
          console.error(
            "Balance request failed:",
            error
          );
        }
      },
      [token]
    );

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  /*
  |--------------------------------------------------------------------------
  | SOCKET: VIEWER COUNT
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (
      !socket ||
      !streamId
    ) {
      return;
    }

    const handleViewerCount =
      (data) => {
        if (
          data?.streamId &&
          String(
            data.streamId
          ) !==
            String(streamId)
        ) {
          return;
        }

        setViewers(
          Number(
            data?.count ??
              0
          )
        );
      };

    socket.on(
      "viewer-count",
      handleViewerCount
    );

    return () => {
      socket.off(
        "viewer-count",
        handleViewerCount
      );
    };
  }, [streamId]);

  /*
  |--------------------------------------------------------------------------
  | SOCKET: CHAT
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (
      !socket ||
      !streamId
    ) {
      return;
    }

    const handleChatMessage =
      (msg) => {
        if (
          msg?.streamId &&
          String(
            msg.streamId
          ) !==
            String(streamId)
        ) {
          return;
        }

        const normalized = {
          ...msg,

          id:
            msg?.id ??
            `${Date.now()}-${Math.random()}`,

          userUuid:
            msg?.userUuid ??
            msg?.user_uuid ??
            msg?.user?.uuid ??
            msg?.user?.public_id ??
            null,
        };

        setMessages(
          (previous) => [
            ...previous.slice(
              -99
            ),
            normalized,
          ]
        );
      };

    socket.on(
      "chat-message",
      handleChatMessage
    );

    return () => {
      socket.off(
        "chat-message",
        handleChatMessage
      );
    };
  }, [streamId]);

  /*
  |--------------------------------------------------------------------------
  | SOCKET: GIFTS
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (
      !socket ||
      !streamId
    ) {
      return;
    }

    const handleGift =
      (data) => {
        if (
          data?.streamId &&
          String(
            data.streamId
          ) !==
            String(streamId)
        ) {
          return;
        }

        const gift =
          GIFTS_DATA.find(
            (item) =>
              Number(
                item.id
              ) ===
              Number(
                data?.giftId
              )
          );

        if (!gift) return;

        playGiftSound(
          gift.sound
        );

        const sender =
          data?.username ??
          data?.user?.username ??
          "Someone";

        const giftAnimation = {
          id:
            `${Date.now()}-${Math.random()}`,

          ...gift,

          sender,

          startX:
            Math.random() *
              70 +
            15,

          duration:
            3000 +
            Math.random() *
              2000,
        };

        setGiftsFlying(
          (previous) => [
            ...previous,
            giftAnimation,
          ]
        );

        window.setTimeout(
          () => {
            setGiftsFlying(
              (previous) =>
                previous.filter(
                  (item) =>
                    item.id !==
                    giftAnimation.id
                )
            );
          },
          giftAnimation.duration
        );

        setMessages(
          (previous) => [
            ...previous,
            {
              id:
                `${Date.now()}-gift`,

              text:
                `${sender} sent a ${gift.name}!`,

              user:
                "System",

              userUuid:
                data?.userUuid ??
                data?.user_uuid ??
                data?.user?.uuid ??
                data?.user?.public_id ??
                null,

              isSystem:
                true,
            },
          ]
        );
      };

    socket.on(
      "gift-received",
      handleGift
    );

    return () => {
      socket.off(
        "gift-received",
        handleGift
      );
    };
  }, [streamId]);

  /*
  |--------------------------------------------------------------------------
  | SOCKET: SUPER CHAT
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (
      !socket ||
      !streamId
    ) {
      return;
    }

    const handleSuperChat =
      (data) => {
        if (
          data?.streamId &&
          String(
            data.streamId
          ) !==
            String(streamId)
        ) {
          return;
        }

        setMessages(
          (previous) => [
            ...previous,
            {
              ...data,

              type:
                "super-chat",

              id:
                data?.id ??
                `${Date.now()}-super-chat`,
            },
          ]
        );
      };

    socket.on(
      "super-chat",
      handleSuperChat
    );

    return () => {
      socket.off(
        "super-chat",
        handleSuperChat
      );
    };
  }, [streamId]);

  /*
  |--------------------------------------------------------------------------
  | GIFT SOUND
  |--------------------------------------------------------------------------
  */

  const playGiftSound =
    (soundPath) => {
      if (!soundPath)
        return;

      try {
        const audio =
          new Audio(
            soundPath
          );

        audio.volume =
          0.7;

        audio
          .play()
          .catch(
            () => {}
          );
      } catch {
        // Ignore browser audio errors.
      }
    };

  /*
  |--------------------------------------------------------------------------
  | AGORA
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!isLive) return;
    if (!streamId) return;
    if (!currentUser?.uuid)
      return;
    if (!token) return;

    let disposed =
      false;

    const client =
      AgoraRTC.createClient({
        mode: "rtc",
        codec: "vp8",
      });

    agoraClientRef.current =
      client;

    /*
    |--------------------------------------------------------------------------
    | Remote user published
    |--------------------------------------------------------------------------
    */

    const handleUserPublished =
      async (
        user,
        mediaType
      ) => {
        try {
          await client.subscribe(
            user,
            mediaType
          );

          if (disposed) {
            return;
          }

          if (
            mediaType ===
            "video"
          ) {
            if (
              user.videoTrack &&
              videoRef.current
            ) {
              user.videoTrack.play(
                videoRef.current
              );
            }
          }

          if (
            mediaType ===
            "audio"
          ) {
            if (
              user.audioTrack
            ) {
              user.audioTrack.play();
            }
          }
        } catch (error) {
          if (
            error?.code !==
            "OPERATION_ABORTED"
          ) {
            console.error(
              "Agora subscribe failed:",
              error
            );
          }
        }
      };

    /*
    |--------------------------------------------------------------------------
    | Remote user unpublished
    |--------------------------------------------------------------------------
    */

    const handleUserUnpublished =
      (
        user,
        mediaType
      ) => {
        console.debug(
          "Agora user unpublished:",
          user?.uid,
          mediaType
        );
      };

    /*
    |--------------------------------------------------------------------------
    | Remote user left
    |--------------------------------------------------------------------------
    */

    const handleUserLeft =
      (user) => {
        console.debug(
          "Agora user left:",
          user?.uid
        );

        if (!isHost) {
          setStreamEnded(
            true
          );

          setIsLive(false);
        }
      };

    /*
    |--------------------------------------------------------------------------
    | Connection state
    |--------------------------------------------------------------------------
    */

    const handleConnectionStateChange =
      (
        currentState,
        previousState,
        reason
      ) => {
        console.debug(
          "Agora:",
          previousState,
          "->",
          currentState,
          reason
        );

        if (
          currentState ===
          "CONNECTED"
        ) {
          setAgoraConnected(
            true
          );

          setAgoraError(
            null
          );
        }

        if (
          currentState ===
            "RECONNECTING" ||
          currentState ===
            "DISCONNECTED"
        ) {
          setAgoraConnected(
            false
          );
        }

        if (
          currentState ===
          "FAILED"
        ) {
          setAgoraConnected(
            false
          );

          setAgoraError(
            "The live connection failed. Please try again."
          );
        }
      };

    client.on(
      "user-published",
      handleUserPublished
    );

    client.on(
      "user-unpublished",
      handleUserUnpublished
    );

    client.on(
      "user-left",
      handleUserLeft
    );

    client.on(
      "connection-state-change",
      handleConnectionStateChange
    );

    /*
    |--------------------------------------------------------------------------
    | Initialize
    |--------------------------------------------------------------------------
    */

    const initAgora =
      async () => {
        try {
          setAgoraError(
            null
          );

          const tokenData =
            await getAgoraToken(
              streamId,
              token
            );

          if (
            !tokenData?.token ||
            !tokenData?.appId
          ) {
            throw new Error(
              "Invalid Agora credentials."
            );
          }

          const agoraUid =
            tokenData.uid;

          if (
            agoraUid ===
              undefined ||
            agoraUid ===
              null
          ) {
            throw new Error(
              "Backend did not return an Agora UID."
            );
          }

          if (disposed)
            return;

          console.debug(
            "Mintza UUID:",
            currentUser.uuid
          );

          console.debug(
            "Agora UID:",
            agoraUid
          );

          console.debug(
            "Agora channel:",
            streamId
          );

          await client.join(
            tokenData.appId,
            String(streamId),
            tokenData.token,
            agoraUid
          );

          if (disposed) {
            try {
              await client.leave();
            } catch {}

            return;
          }

          setAgoraConnected(
            true
          );

          /*
          |--------------------------------------------------------------------------
          | HOST
          |--------------------------------------------------------------------------
          */

          if (isHost) {
            const [
              microphoneTrack,
              cameraTrack,
            ] =
              await AgoraRTC.createMicrophoneAndCameraTracks();

            if (disposed) {
              microphoneTrack.close();
              cameraTrack.close();

              try {
                await client.leave();
              } catch {}

              return;
            }

            localTracksRef.current =
              [
                microphoneTrack,
                cameraTrack,
              ];

            await client.publish(
              [
                microphoneTrack,
                cameraTrack,
              ]
            );

            if (
              videoRef.current
            ) {
              cameraTrack.play(
                videoRef.current
              );
            }

            setMicEnabled(
              true
            );

            setCameraEnabled(
              true
            );
          }
        } catch (error) {
          if (
            disposed ||
            error?.code ===
              "OPERATION_ABORTED"
          ) {
            return;
          }

          console.error(
            "Agora connection error:",
            error
          );

          setAgoraConnected(
            false
          );

          if (
            error?.code ===
              "WS_ABORT" ||
            error?.message?.includes(
              "WebSocket"
            )
          ) {
            setAgoraError(
              "The live connection was interrupted. Please try again."
            );
          } else {
            setAgoraError(
              "Could not connect to the livestream."
            );
          }
        }
      };

    initAgora();

    /*
    |--------------------------------------------------------------------------
    | Cleanup
    |--------------------------------------------------------------------------
    */

    return () => {
      disposed = true;

      setAgoraConnected(
        false
      );

      client.off(
        "user-published",
        handleUserPublished
      );

      client.off(
        "user-unpublished",
        handleUserUnpublished
      );

      client.off(
        "user-left",
        handleUserLeft
      );

      client.off(
        "connection-state-change",
        handleConnectionStateChange
      );

      for (
        const track of
          localTracksRef.current
      ) {
        try {
          track.stop();
        } catch {}

        try {
          track.close();
        } catch {}
      }

      localTracksRef.current =
        [];

      client
        .leave()
        .catch(
          () => {}
        );

      if (
        agoraClientRef.current ===
        client
      ) {
        agoraClientRef.current =
          null;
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
  |--------------------------------------------------------------------------
  | TOGGLE MICROPHONE
  |--------------------------------------------------------------------------
  */

  const toggleMicrophone =
    useCallback(
      async () => {
        const track =
          localTracksRef.current.find(
            (item) =>
              item.trackMediaType ===
              "audio"
          );

        if (!track)
          return;

        const next =
          !micEnabled;

        await track.setEnabled(
          next
        );

        setMicEnabled(
          next
        );
      },
      [micEnabled]
    );

  /*
  |--------------------------------------------------------------------------
  | TOGGLE CAMERA
  |--------------------------------------------------------------------------
  */

  const toggleCamera =
    useCallback(
      async () => {
        const track =
          localTracksRef.current.find(
            (item) =>
              item.trackMediaType ===
              "video"
          );

        if (!track)
          return;

        const next =
          !cameraEnabled;

        await track.setEnabled(
          next
        );

        setCameraEnabled(
          next
        );
      },
      [cameraEnabled]
    );

  /*
  |--------------------------------------------------------------------------
  | SEND CHAT
  |--------------------------------------------------------------------------
  */

  const sendMessage =
    useCallback(
      () => {
        const text =
          input.trim();

        if (!text)
          return;

        if (!token) {
          alert(
            "Please log in to chat."
          );

          return;
        }

        if (
          !currentUser?.uuid
        ) {
          alert(
            "Your account could not be identified."
          );

          return;
        }

        if (!socket) {
          alert(
            "Connection error. Please refresh."
          );

          return;
        }

        socket.emit(
          "stream-chat-message",
          {
            streamId:
              String(
                streamId
              ),

            text,

            /*
             * Compatibility only.
             *
             * The server should NEVER trust
             * this value. It should derive the
             * authenticated user from the JWT.
             */
            userUuid:
              currentUser.uuid,
          }
        );

        setInput("");
      },
      [
        input,
        token,
        currentUser?.uuid,
        streamId,
      ]
    );

  /*
  |--------------------------------------------------------------------------
  | SEND GIFT
  |--------------------------------------------------------------------------
  */

  const handleSendGift =
    useCallback(
      (
        gift
      ) => {
        if (!gift)
          return;

        if (!token) {
          alert(
            "Please log in to send gifts."
          );

          return;
        }

        if (
          !currentUser?.uuid
        ) {
          alert(
            "Your account could not be identified."
          );

          return;
        }

        if (
          balance <
          gift.price
        ) {
          alert(
            "Not enough coins."
          );

          return;
        }

        if (
          sendingGiftRef.current
        ) {
          return;
        }

        if (!socket) {
          alert(
            "Connection error. Please refresh."
          );

          return;
        }

        sendingGiftRef.current =
          true;

        setIsGiftMenuOpen(
          false
        );

        socket.emit(
          "send-gift",
          {
            streamId:
              String(
                streamId
              ),

            giftId:
              gift.id,

            amount:
              gift.price,

            userUuid:
              currentUser.uuid,
          },
          (response) => {
            sendingGiftRef.current =
              false;

            if (
              response?.success ===
              false
            ) {
              fetchBalance();

              alert(
                response?.message ??
                  "Unable to send gift."
              );

              return;
            }

            fetchBalance();
          }
        );

        setBalance(
          (previous) =>
            Math.max(
              0,
              previous -
                gift.price
            )
        );

        setMessages(
          (previous) => [
            ...previous,
            {
              id:
                `${Date.now()}-local-gift`,

              text:
                `You sent a ${gift.name}!`,

              user:
                "You",

              userUuid:
                currentUser.uuid,

              isSystem:
                true,
            },
          ]
        );

        window.setTimeout(
          () => {
            sendingGiftRef.current =
              false;
          },
          1500
        );
      },
      [
        token,
        currentUser?.uuid,
        balance,
        streamId,
        fetchBalance,
      ]
    );

  /*
  |--------------------------------------------------------------------------
  | SUPER CHAT
  |--------------------------------------------------------------------------
  */

  const handleSuperChat =
    useCallback(
      (superChat) => {
        if (!socket)
          return;

        if (!token) {
          alert(
            "Please log in first."
          );

          return;
        }

        socket.emit(
          "send-super-chat",
          {
            streamId:
              String(
                streamId
              ),

            amount:
              Number(
                superChat.amount
              ),

            message:
              superChat.message,
          },
          (response) => {
            if (
              response?.success ===
              false
            ) {
              alert(
                response?.message ??
                  "Unable to send Super Chat."
              );
            }
          }
        );
      },
      [streamId, token]
    );

  /*
  |--------------------------------------------------------------------------
  | END STREAM
  |--------------------------------------------------------------------------
  */

  const handleEndStream =
    useCallback(
      async () => {
        if (!isHost)
          return;

        if (!token) {
          navigate("/");
          return;
        }

        try {
          await fetch(
            `${BACKEND}/api/livestreams/end/${streamId}`,
            {
              method: "POST",

              headers:
                getAuthHeaders(
                  token
                ),
            }
          );
        } catch (error) {
          console.error(
            "End stream error:",
            error
          );
        }

        setIsLive(false);
        setStreamEnded(
          true
        );

        navigate("/");
      },
      [
        isHost,
        token,
        streamId,
        navigate,
      ]
    );

  /*
  |--------------------------------------------------------------------------
  | NOT LOGGED IN
  |--------------------------------------------------------------------------
  */

  if (!token) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="text-center">

          <h1 className="text-xl font-bold">
            Please log in
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            You need an account to watch
            this stream.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate(
                "/login"
              )
            }
            className="mt-5 rounded-lg bg-pink-600 px-5 py-3 font-semibold hover:bg-pink-700"
          >
            Log in
          </button>

        </div>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | LOADING USER
  |--------------------------------------------------------------------------
  */

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">

        <div className="text-gray-400">
          Connecting your account...
        </div>

      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | LOADING STREAM
  |--------------------------------------------------------------------------
  */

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
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */

  return (
    <div className="min-h-screen bg-black text-white flex flex-col lg:flex-row overflow-hidden">

      {/* ==================================================================
          VIDEO AREA
      ================================================================== */}

      <main className="relative flex-1 min-h-[65vh] lg:min-h-screen bg-gray-950">

        <div
          ref={videoRef}
          className="absolute inset-0 w-full h-full"
        />

        {isLive &&
          !streamEnded && (
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2">

              <div className="flex items-center gap-2 bg-red-600 px-3 py-1.5 rounded-full text-xs font-bold shadow-lg">

                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />

                {isHost
                  ? "YOU ARE LIVE"
                  : "LIVE"}

              </div>

              <div className="flex items-center gap-1 bg-black/70 backdrop-blur px-3 py-1.5 rounded-full text-xs">

                <Users className="w-3 h-3" />

                {viewers}

              </div>

            </div>
          )}

        {isLive &&
          !agoraConnected &&
          !agoraError &&
          !streamEnded && (
            <div className="absolute top-4 right-4 z-20 bg-black/70 backdrop-blur px-3 py-2 rounded-full text-xs text-yellow-300">
              Connecting...
            </div>
          )}

        {agoraError && (
          <div className="absolute inset-0 z-40 bg-black/80 flex items-center justify-center p-6">

            <div className="text-center max-w-md">

              <Radio className="w-10 h-10 mx-auto text-red-400 mb-4" />

              <p className="text-lg font-semibold">
                {agoraError}
              </p>

              <button
                type="button"
                onClick={() =>
                  window.location.reload()
                }
                className="mt-5 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700"
              >
                Retry
              </button>

            </div>

          </div>
        )}

        {streamEnded && (
          <div className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center">

            <div className="text-center">

              <h2 className="text-2xl font-bold">
                This stream has ended
              </h2>

              <button
                type="button"
                onClick={() =>
                  navigate("/")
                }
                className="mt-5 px-5 py-2 bg-pink-600 rounded-lg"
              >
                Browse streams
              </button>

            </div>

          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black via-black/70 to-transparent p-5 pt-20">

          <h1 className="text-xl md:text-2xl font-bold">
            {streamData.title}
          </h1>

          <p className="text-sm text-gray-300 mt-1">
            {streamData.creator_name ??
              streamData.creator?.username ??
              "Streamer"}
          </p>

        </div>

        {isHost &&
          isLive && (
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">

              <button
                type="button"
                onClick={
                  toggleMicrophone
                }
                className={`p-3 rounded-full ${
                  micEnabled
                    ? "bg-gray-800"
                    : "bg-red-600"
                }`}
                title={
                  micEnabled
                    ? "Mute microphone"
                    : "Enable microphone"
                }
              >
                {micEnabled ? (
                  <Mic />
                ) : (
                  <MicOff />
                )}
              </button>

              <button
                type="button"
                onClick={
                  toggleCamera
                }
                className={`p-3 rounded-full ${
                  cameraEnabled
                    ? "bg-gray-800"
                    : "bg-red-600"
                }`}
                title={
                  cameraEnabled
                    ? "Turn camera off"
                    : "Turn camera on"
                }
              >
                {cameraEnabled ? (
                  <Video />
                ) : (
                  <VideoOff />
                )}
              </button>

              <button
                type="button"
                onClick={
                  handleEndStream
                }
                className="px-5 py-3 rounded-full bg-red-600 hover:bg-red-700 font-bold"
              >
                End Stream
              </button>

            </div>
          )}

        {!isHost && (
          <div className="absolute bottom-5 left-5 z-30 flex gap-2">

            <button
              type="button"
              onClick={() =>
                setShowClipCreator(
                  true
                )
              }
              className="flex items-center gap-2 bg-gray-900/90 hover:bg-gray-800 px-4 py-2 rounded-lg text-sm"
            >
              <Scissors className="w-4 h-4" />
              Clip
            </button>

          </div>
        )}

        <div className="absolute inset-0 pointer-events-none z-50">

          {giftsFlying.map(
            (gift) => (
              <GiftAnimation
                key={
                  gift.id
                }
                gift={gift}
                onFinish={() => {
                  setGiftsFlying(
                    (previous) =>
                      previous.filter(
                        (item) =>
                          item.id !==
                          gift.id
                      )
                  );
                }}
              />
            )
          )}

        </div>

        <HypeTrain
          streamId={
            streamId
          }
          socket={socket}
        />

        {showClipCreator && (
          <ClipCreator
            videoRef={
              videoRef
            }
            streamId={
              streamId
            }
            streamerId={
              streamData.creator_uuid ??
              streamData.creator?.uuid ??
              streamData.creator_public_id ??
              streamData.creator?.public_id
            }
            onClose={() =>
              setShowClipCreator(
                false
              )
            }
            onClipCreated={(
              clip
            ) => {
              console.log(
                "Clip created:",
                clip
              );

              setShowClipCreator(
                false
              );
            }}
          />
        )}

      </main>

      {/* ==================================================================
          SIDEBAR
      ================================================================== */}

      <aside className="w-full lg:w-[400px] bg-gray-900 border-l border-gray-800 flex flex-col lg:h-screen">

        <header className="p-4 border-b border-gray-800">

          <div className="flex items-center justify-between gap-3">

            <div className="min-w-0">

              <h2 className="font-bold truncate">
                {streamData.title}
              </h2>

              <p className="text-xs text-gray-400 truncate">
                by{" "}
                {streamData.creator_name ??
                  streamData.creator?.username ??
                  "Streamer"}
              </p>

            </div>

            <div className="flex items-center gap-1 bg-gray-800 px-3 py-1.5 rounded-full shrink-0">

              <Coins className="w-4 h-4 text-yellow-400" />

              <span className="font-bold text-yellow-400">
                {balance.toLocaleString()}
              </span>

            </div>

          </div>

        </header>

        {!isHost && (
          <div className="p-3 border-b border-gray-800 flex flex-wrap items-center gap-2">

            <ViewerChannelPoints
              streamId={
                streamId
              }
              socket={
                socket
              }
              userId={
                currentUser.uuid
              }
            />

            <SuperChatButton
              streamId={
                streamId
              }
              onSuperChat={
                handleSuperChat
              }
            />

          </div>
        )}

        <section className="flex-1 min-h-[350px] overflow-y-auto p-4">

          {messages.length ===
            0 && (
            <div className="text-center text-gray-600 text-sm py-10">

              No messages yet.
              <br />
              Start the conversation.

            </div>
          )}

          {messages.map(
            (message) => {

              if (
                message.type ===
                "super-chat"
              ) {
                return (
                  <SuperChatMessage
                    key={
                      message.id
                    }
                    superChat={
                      message
                    }
                  />
                );
              }

              const messageUuid =
                message?.userUuid ??
                message?.user_uuid ??
                message?.user?.uuid ??
                message?.user?.public_id ??
                null;

              const isCurrentUser =
                Boolean(
                  messageUuid &&
                    currentUser?.uuid &&
                    String(
                      messageUuid
                    ) ===
                      String(
                        currentUser.uuid
                      )
                );

              if (
                message.isSystem
              ) {
                return (
                  <div
                    key={
                      message.id
                    }
                    className="text-center text-pink-400 italic text-sm my-3"
                  >
                    {message.text}
                  </div>
                );
              }

              return (
                <div
                  key={
                    message.id
                  }
                  className="mb-3 text-sm break-words"
                >

                  <span
                    className={`font-bold mr-2 ${
                      isCurrentUser
                        ? "text-pink-400"
                        : "text-blue-400"
                    }`}
                  >
                    {isCurrentUser
                      ? "You"
                      : message.user ??
                        message.username ??
                        "User"}
                    :
                  </span>

                  <span className="text-gray-200">
                    {message.text}
                  </span>

                </div>
              );
            }
          )}

        </section>

        {!isHost && (
          <div className="p-3 border-t border-gray-800 bg-gray-900">

            <div className="flex gap-2">

              <input
                value={
                  input
                }
                onChange={(
                  event
                ) =>
                  setInput(
                    event.target.value
                  )
                }
                onKeyDown={(
                  event
                ) => {
                  if (
                    event.key ===
                    "Enter"
                  ) {
                    event.preventDefault();

                    sendMessage();
                  }
                }}
                placeholder="Say something..."
                maxLength={
                  500
                }
                className="flex-1 min-w-0 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-blue-500"
              />

              <button
                type="button"
                onClick={
                  sendMessage
                }
                disabled={
                  !input.trim()
                }
                className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40"
              >
                <Send className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setIsGiftMenuOpen(
                    true
                  )
                }
                className="p-2 rounded-lg bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
              >
                <Gift className="w-5 h-5" />
              </button>

            </div>

          </div>
        )}

        {isHost && (
          <StreamerRewardsPanel
            streamId={
              streamId
            }
            socket={
              socket
            }
          />
        )}

      </aside>

      {/* ==================================================================
          GIFT MODAL
      ================================================================== */}

      {isGiftMenuOpen && (
        <div className="fixed inset-0 z-[100] bg-black/80 flex items-end sm:items-center justify-center">

          <div className="bg-gray-900 w-full sm:w-[500px] sm:rounded-2xl rounded-t-2xl border border-gray-700 shadow-2xl p-6">

            <div className="flex items-center justify-between mb-5">

              <h3 className="text-xl font-bold flex items-center gap-2">
                <Gift className="text-pink-400" />
                Send Gift
              </h3>

              <button
                type="button"
                onClick={() =>
                  setIsGiftMenuOpen(
                    false
                  )
                }
                className="text-gray-400 hover:text-white"
              >
                <X />
              </button>

            </div>

            <div className="flex items-center justify-between bg-gray-800 rounded-xl p-4 mb-5">

              <span className="text-sm text-gray-400">
                Your balance
              </span>

              <span className="flex items-center gap-1 font-bold text-yellow-400">

                <Coins className="w-4 h-4" />

                {balance.toLocaleString()}

              </span>

            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">

              {GIFTS_DATA.map(
                (gift) => {

                  const canAfford =
                    balance >=
                    gift.price;

                  return (
                    <button
                      key={
                        gift.id
                      }
                      type="button"
                      disabled={
                        !canAfford ||
                        sendingGiftRef.current
                      }
                      onClick={() =>
                        handleSendGift(
                          gift
                        )
                      }
                      className={`p-3 rounded-xl border flex flex-col items-center transition-all ${
                        canAfford
                          ? "bg-gray-800 border-gray-700 hover:border-pink-500 hover:bg-gray-700 active:scale-95"
                          : "bg-gray-900 border-gray-800 opacity-40 cursor-not-allowed"
                      }`}
                    >

                      <span className="text-3xl">
                        {gift.icon}
                      </span>

                      <span className="text-xs font-bold mt-2">
                        {gift.name}
                      </span>

                      <span className="text-xs text-yellow-400 mt-1">
                        {gift.price}
                      </span>

                    </button>
                  );
                }
              )}

            </div>

            {balance <
              10 && (
              <div className="mt-5 text-center text-sm text-gray-400">

                Not enough coins?{" "}

                <Link
                  to="/shop"
                  onClick={() =>
                    setIsGiftMenuOpen(
                      false
                    )
                  }
                  className="text-pink-400 hover:underline"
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
}
