import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import {
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  MessageSquare,
  Search,
  Pin,
  BellOff,
  ChevronLeft,
  Edit3,
  UserPlus,
  ArrowRight,
  Ban,
  Trash2,
  AlertTriangle,
  Lock, Loader2,
  Star,
  User,
  Check,
  CheckCheck,
  Archive,
  Flag,
  X,
  Home as HomeIcon,
  Grid3x3 as GridIcon,
  Camera,
} from "lucide-react";

import SnapModal from "../components/CameraModal";

import ChatModule from "../components/ChatModule";
import UserSearch from "../components/UserSearch";

import {
  getChats,
  sendSnapToChats,
  getChatRestrictions,
  getSuggestedUsers,
  markChatRead,
  updateChat,
  deleteChat as deleteChatApi,
  createDirectChat,
  blockUser as blockUserApi,
  reportUser as reportUserApi,
} from "../utils/api";

export default function Messages() {
  const navigate = useNavigate();
  const location = useLocation();

  const [chats, setChats] = useState([]);
  const [suggestedUsers, setSuggestedUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingSuggestions, setLoadingSuggestions] =
    useState(false);

  const [restrictions, setRestrictions] = useState({
    isBanned: false,
    suspendUntil: null,
    warningCount: 0,
  });

  const [view, setView] = useState("list");
  const [activeChat, setActiveChat] = useState(null);
const [snapChat, setSnapChat] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [timeLeftString, setTimeLeftString] = useState("");

  const [contextMenu, setContextMenu] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  const longPressTimer = useRef(null);
  const menuRef = useRef(null);

  // ==========================================================
  // NORMALISE CHAT
  // ==========================================================

  const normaliseChat = useCallback((chat) => {
    if (!chat) {
      return null;
    }

    const otherUser =
      chat.otherUser ||
      chat.other_user ||
      {};

    const otherUserId =
      chat.other_user_id ??
      chat.otherUserId ??
      otherUser.id ??
      null;

    const username =
      chat.other_username ??
      chat.otherUsername ??
      otherUser.username ??
      "";

    const profileUrl =
      chat.other_profile_url ??
      chat.otherProfileUrl ??
      otherUser.profile_url ??
      otherUser.profileUrl ??
      null;

    let lastMessage = null;

    if (chat.lastMessage) {
      if (
        typeof chat.lastMessage === "string"
      ) {
        lastMessage = {
          text: chat.lastMessage,
          timestamp:
            chat.last_message_at ??
            chat.lastMessageAt ??
            null,
        };
      } else {
        lastMessage = {
          id:
            chat.lastMessage.id ??
            null,

          text:
            chat.lastMessage.text ??
            chat.lastMessage.content ??
            "",

          timestamp:
            chat.lastMessage.timestamp ??
            chat.lastMessage.created_at ??
            chat.lastMessage.createdAt ??
            chat.lastMessageAt ??
            chat.last_message_at ??
            null,

          senderId:
            chat.lastMessage.senderId ??
            chat.lastMessage.sender_id ??
            chat.last_message_sender_id ??
            null,
        };
      }
    } else if (chat.last_message) {
      if (
        typeof chat.last_message === "string"
      ) {
        lastMessage = {
          text: chat.last_message,
          timestamp:
            chat.last_message_at ??
            chat.lastMessageAt ??
            null,
        };
      } else {
        lastMessage = {
          id:
            chat.last_message.id ??
            null,

          text:
            chat.last_message.text ??
            chat.last_message.content ??
            "",

          timestamp:
            chat.last_message.timestamp ??
            chat.last_message.created_at ??
            chat.last_message.createdAt ??
            chat.last_message_at ??
            chat.lastMessageAt ??
            null,

          senderId:
            chat.last_message.sender_id ??
            chat.last_message.senderId ??
            null,
        };
      }
    }

    const unread = Number(
      chat.unread ??
        chat.unread_count ??
        chat.unreadCount ??
        0
    );

    return {
      ...chat,

      id: chat.id,

      otherUserId,

      name:
        chat.name ||
        chat.other_display_name ||
        chat.otherDisplayName ||
        chat.other_name ||
        chat.otherName ||
        username ||
        "Unknown user",

      username,

      avatar: profileUrl,

      otherUser: {
        id: otherUserId,
        username,
        profile_url: profileUrl,
      },

      lastMessage,

      unread: unread > 0,

      unreadCount: unread,

      isRequest: Boolean(
        chat.isRequest ??
          chat.is_request ??
          false
      ),

streakCount: Number(
  chat.streakCount ??
    chat.streak_count ??
    chat.snapStreak ??
    chat.snap_streak ??
    0
),

      iFollow: Boolean(
        chat.iFollow ??
          chat.i_follow ??
          false
      ),

      followsMe: Boolean(
        chat.followsMe ??
          chat.follows_me ??
          false
      ),

      pinned: Boolean(
        chat.pinned ??
          chat.isPinned ??
          chat.is_pinned ??
          false
      ),

      muted: Boolean(
        chat.muted ??
          chat.isMuted ??
          chat.is_muted ??
          false
      ),

      archived: Boolean(
        chat.archived ??
          chat.isArchived ??
          chat.is_archived ??
          false
      ),

      favourite: Boolean(
        chat.favourite ??
          chat.is_favourite ??
          chat.isFavourite ??
          false
      ),

      accountUnavailable: Boolean(
        chat.accountUnavailable ??
          chat.account_unavailable ??
          false
      ),
    };
  }, []);

  // ==========================================================
  // RESTRICTIONS
  // ==========================================================

  const fetchRestrictions = useCallback(
    async () => {
      try {
        const data =
          await getChatRestrictions();

        setRestrictions({
          isBanned: Boolean(
            data?.isBanned ??
              data?.is_banned ??
              false
          ),

          suspendUntil:
            data?.suspendUntil ??
            data?.suspend_until ??
            null,

          warningCount: Number(
            data?.warningCount ??
              data?.warning_count ??
              0
          ),
        });
      } catch (error) {
        console.error(
          "Failed to load restrictions:",
          error
        );

        setRestrictions({
          isBanned: false,
          suspendUntil: null,
          warningCount: 0,
        });
      }
    },
    []
  );

  // ==========================================================
  // FETCH CHATS
  // ==========================================================

  const fetchChats = useCallback(
    async () => {
      try {
        const response =
          await getChats();

        console.log(
          "Messages: /api/chats response:",
          response
        );

        /*
         * Support all of these backend formats:
         *
         * []
         *
         * {
         *   chats: [],
         *   inbox: [],
         *   requests: []
         * }
         *
         * {
         *   data: {
         *     chats: []
         *   }
         * }
         */

        const data =
          response?.data ??
          response ??
          {};

        let rawChats = [];

        if (Array.isArray(data)) {
          rawChats = data;
        } else if (
          Array.isArray(data?.chats)
        ) {
          rawChats = data.chats;
        } else if (
          Array.isArray(data?.data?.chats)
        ) {
          rawChats =
            data.data.chats;
        } else {
          rawChats = [
            ...(Array.isArray(
              data?.inbox
            )
              ? data.inbox
              : []),

            ...(Array.isArray(
              data?.requests
            )
              ? data.requests
              : []),
          ];
        }

        const normalised =
          rawChats
            .filter(Boolean)
            .map(normaliseChat)
            .filter(
              (chat) =>
                chat &&
                chat.id !==
                  undefined &&
                chat.id !== null
            );

        console.log(
          "Messages: normalised chats:",
          normalised
        );

        setChats(normalised);

        /*
         * Keep the currently open chat
         * in sync with the newest data.
         */
        setActiveChat((current) => {
          if (!current) {
            return null;
          }

          const updated =
            normalised.find(
              (chat) =>
                String(chat.id) ===
                String(current.id)
            );

          return updated || current;
        });

        return normalised;
      } catch (error) {
        console.error(
          "Failed to load chats:",
          error
        );

        setChats([]);

        return [];
      }
    },
    [normaliseChat]
  );

  // ==========================================================
  // SUGGESTED USERS
  // ==========================================================

  const fetchSuggestedUsers =
    useCallback(async () => {
      try {
        setLoadingSuggestions(
          true
        );

        const response =
          await getSuggestedUsers();

        const data =
          response?.data ??
          response ??
          {};

        const users =
          Array.isArray(data)
            ? data
            : Array.isArray(
                data?.users
              )
            ? data.users
            : [];

        setSuggestedUsers(users);
      } catch (error) {
        /*
         * /api/users/suggested currently
         * returns 404 in your logs.
         *
         * That should NOT break Messages.
         */
        console.warn(
          "Suggested users unavailable:",
          error?.response?.status ||
            error?.status ||
            error?.message
        );

        setSuggestedUsers([]);
      } finally {
        setLoadingSuggestions(
          false
        );
      }
    }, []);

  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      if (!mounted) {
        return;
      }

      setLoading(true);

      await Promise.all([
        fetchRestrictions(),
        fetchChats(),
      ]);

      if (mounted) {
        setLoading(false);
      }
    };

    load();

    return () => {
      mounted = false;
    };
  }, [
    fetchRestrictions,
    fetchChats,
  ]);

  // ==========================================================
  // HANDLE REFRESH AFTER MESSAGE REQUEST
  // ==========================================================

  useEffect(() => {
    if (
      !location.state?.refreshChats
    ) {
      return;
    }

    const refresh = async () => {
      await fetchChats();

      /*
       * Remove the refresh flag so
       * navigating/re-rendering doesn't
       * repeatedly fetch.
       */
      navigate(location.pathname, {
        replace: true,
        state: {},
      });
    };

    refresh();
  }, [
    location.state?.refreshChats,
    location.pathname,
    navigate,
    fetchChats,
  ]);

  // ==========================================================
  // OPEN CHAT FROM NAVIGATION STATE
  // ==========================================================

  useEffect(() => {
    const chatToOpen =
      location.state?.openChat;

    if (!chatToOpen) {
      return;
    }

    const normalised =
      normaliseChat(chatToOpen);

    if (!normalised?.id) {
      console.warn(
        "Cannot open chat: invalid chat object",
        chatToOpen
      );

      navigate(location.pathname, {
        replace: true,
        state: {},
      });

      return;
    }

    setActiveChat(normalised);
    setView("list");

    /*
     * Clear navigation state after
     * consuming it.
     */
    navigate(location.pathname, {
      replace: true,
      state: {},
    });
  }, [
    location.state?.openChat,
    location.pathname,
    navigate,
    normaliseChat,
  ]);

  // ==========================================================
  // SUSPENSION TIMER
  // ==========================================================

  useEffect(() => {
    if (
      restrictions.isBanned ||
      !restrictions.suspendUntil
    ) {
      setTimeLeftString("");
      return;
    }

    let refreshTimer;

    const updateTime = () => {
      const diff =
        new Date(
          restrictions.suspendUntil
        ).getTime() -
        Date.now();

      if (diff <= 0) {
        setTimeLeftString(
          "Refreshing..."
        );

        refreshTimer =
          setTimeout(() => {
            window.location.reload();
          }, 2000);

        return;
      }

      const d = Math.floor(
        diff / 86400000
      );

      const h = Math.floor(
        (diff % 86400000) /
          3600000
      );

      const m = Math.floor(
        (diff % 3600000) /
          60000
      );

      const s = Math.floor(
        (diff % 60000) /
          1000
      );

      if (d > 0) {
        setTimeLeftString(
          `${d}d ${h}h ${m}m ${s}s`
        );
      } else {
        setTimeLeftString(
          `${h}h ${m}m ${s}s`
        );
      }
    };

    updateTime();

    const timer =
      setInterval(
        updateTime,
        1000
      );

    return () => {
      clearInterval(timer);

      if (refreshTimer) {
        clearTimeout(
          refreshTimer
        );
      }
    };
  }, [restrictions]);

  // ==========================================================
  // CONTEXT MENU OUTSIDE CLICK
  // ==========================================================

  const closeContextMenu =
    useCallback(() => {
      setContextMenu(null);
      setConfirmAction(null);
    }, []);

  useEffect(() => {
    const handleClick = (
      event
    ) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(
          event.target
        )
      ) {
        closeContextMenu();
      }
    };

    if (contextMenu) {
      document.addEventListener(
        "mousedown",
        handleClick
      );

      document.addEventListener(
        "touchstart",
        handleClick
      );
    }

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClick
      );

      document.removeEventListener(
        "touchstart",
        handleClick
      );
    };
  }, [
    contextMenu,
    closeContextMenu,
  ]);

  // ==========================================================
  // CHAT CLICK
  // ==========================================================

  const handleChatClick =
    async (chat) => {
      if (
        !chat ||
        chat.accountUnavailable
      ) {
        return;
      }

      const suspended =
        restrictions.suspendUntil &&
        new Date(
          restrictions.suspendUntil
        ) > new Date();

      if (
        restrictions.isBanned ||
        suspended
      ) {
        return;
      }

      setChats((previous) =>
        previous.map((item) =>
          item.id === chat.id
            ? {
                ...item,
                unread: false,
                unreadCount: 0,
              }
            : item
        )
      );

      setActiveChat(chat);

      try {
        await markChatRead(
          chat.id
        );
      } catch (error) {
        console.warn(
          "Could not update read state:",
          error?.status ||
            error?.message
        );
      }
    };

  // ==========================================================
  // LONG PRESS
  // ==========================================================

  const handleLongPressStart =
    (event, chat) => {
      if (
        !chat ||
        event.target.closest(
          "button"
        ) ||
        restrictions.suspendUntil ||
        restrictions.isBanned ||
        chat.accountUnavailable
      ) {
        return;
      }

      handleLongPressEnd();

      longPressTimer.current =
        setTimeout(() => {
          const point =
            event.touches
              ? event.touches[0]
              : event;

          setContextMenu({
            chat,
            x: point.clientX,
            y: point.clientY,
          });

          if (
            navigator.vibrate
          ) {
            navigator.vibrate(50);
          }
        }, 500);
    };

  const handleLongPressEnd =
    () => {
      if (
        longPressTimer.current
      ) {
        clearTimeout(
          longPressTimer.current
        );

        longPressTimer.current =
          null;
      }
    };

  // ==========================================================
  // SAVE CHAT SETTING
  // ==========================================================

  const saveChatSetting =
    async (
      chatId,
      setting,
      value
    ) => {
      try {
        await updateChat(
          chatId,
          {
            [setting]: value,
          }
        );

        return true;
      } catch (error) {
        console.error(
          `Failed to save chat ${setting}:`,
          error
        );

        return false;
      }
    };

  // ==========================================================
  // PIN
  // ==========================================================

  const togglePin = async (
    id
  ) => {
    const chat =
      chats.find(
        (item) =>
          String(item.id) ===
          String(id)
      );

    if (!chat) {
      return;
    }

    const newValue =
      !chat.pinned;

    if (newValue) {
      const pinnedCount =
        chats.filter(
          (item) =>
            item.pinned &&
            !item.archived
        ).length;

      if (pinnedCount >= 3) {
        alert(
          "You can only pin up to 3 chats."
        );

        return;
      }
    }

    setChats((previous) =>
      previous.map((item) =>
        String(item.id) ===
        String(id)
          ? {
              ...item,
              pinned: newValue,
            }
          : item
      )
    );

    const success =
      await saveChatSetting(
        id,
        "pinned",
        newValue
      );

    if (!success) {
      setChats((previous) =>
        previous.map(
          (item) =>
            String(item.id) ===
            String(id)
              ? {
                  ...item,
                  pinned:
                    !newValue,
                }
              : item
        )
      );
    }

    closeContextMenu();
  };

  // ==========================================================
  // MUTE
  // ==========================================================

  const toggleMute = async (
    id
  ) => {
    const chat =
      chats.find(
        (item) =>
          String(item.id) ===
          String(id)
      );

    if (!chat) {
      return;
    }

    const newValue =
      !chat.muted;

    setChats((previous) =>
      previous.map((item) =>
        String(item.id) ===
        String(id)
          ? {
              ...item,
              muted: newValue,
            }
          : item
      )
    );

    const success =
      await saveChatSetting(
        id,
        "muted",
        newValue
      );

    if (!success) {
      setChats((previous) =>
        previous.map(
          (item) =>
            String(item.id) ===
            String(id)
              ? {
                  ...item,
                  muted:
                    !newValue,
                }
              : item
        )
      );
    }

    closeContextMenu();
  };

  // ==========================================================
  // ARCHIVE
  // ==========================================================

  const toggleArchive =
    async (id) => {
      const chat =
        chats.find(
          (item) =>
            String(item.id) ===
            String(id)
        );

      if (!chat) {
        return;
      }

      const newValue =
        !chat.archived;

      setChats((previous) =>
        previous.map((item) =>
          String(item.id) ===
          String(id)
            ? {
                ...item,
                archived:
                  newValue,
              }
            : item
        )
      );

      const success =
        await saveChatSetting(
          id,
          "archived",
          newValue
        );

      if (!success) {
        setChats((previous) =>
          previous.map(
            (item) =>
              String(item.id) ===
              String(id)
                ? {
                    ...item,
                    archived:
                      !newValue,
                  }
                : item
          )
        );
      }

      closeContextMenu();
    };

  // ==========================================================
  // FAVOURITE
  // ==========================================================

  const toggleFavourite =
    async (id) => {
      const chat =
        chats.find(
          (item) =>
            String(item.id) ===
            String(id)
        );

      if (!chat) {
        return;
      }

      const newValue =
        !chat.favourite;

      setChats((previous) =>
        previous.map((item) =>
          String(item.id) ===
          String(id)
            ? {
                ...item,
                favourite:
                  newValue,
              }
            : item
        )
      );

      const success =
        await saveChatSetting(
          id,
          "favourite",
          newValue
        );

      if (!success) {
        setChats((previous) =>
          previous.map(
            (item) =>
              String(item.id) ===
              String(id)
                ? {
                    ...item,
                    favourite:
                      !newValue,
                  }
                : item
          )
        );
      }

      closeContextMenu();
    };

  // ==========================================================
  // MARK READ
  // ==========================================================

  const markAsRead = async (
    id
  ) => {
    setChats((previous) =>
      previous.map((item) =>
        String(item.id) ===
        String(id)
          ? {
              ...item,
              unread: false,
              unreadCount: 0,
            }
          : item
      )
    );

    try {
      await markChatRead(id);
    } catch (error) {
      console.warn(
        "Failed to mark chat as read:",
        error
      );
    }

    closeContextMenu();
  };

  // ==========================================================
  // MARK UNREAD
  // ==========================================================

  const markAsUnread = (
    id
  ) => {
    setChats((previous) =>
      previous.map((item) =>
        String(item.id) ===
        String(id)
          ? {
              ...item,
              unread: true,
              unreadCount:
                Number(
                  item.unreadCount
                ) || 1,
            }
          : item
      )
    );

    closeContextMenu();
  };

  // ==========================================================
  // SEND SNAP
  // ==========================================================

  const openSnap = (
    chat
  ) => {
    if (!chat?.id) {
      return;
    }

    setSnapChat(chat);
    closeContextMenu();
  };

  // ==========================================================
  // VIEW PROFILE
  // ==========================================================

  const viewProfile = (
    chat
  ) => {
    if (
      chat?.otherUserId
    ) {
      navigate(
        `/viewprofile/${chat.otherUserId}`
      );
    }

    closeContextMenu();
  };

  // ==========================================================
  // BLOCK
  // ==========================================================

  const blockUser = (
    chat
  ) => {
    setConfirmAction({
      type: "block",
      chat,

      title: "Block User",

      message:
        `Block ${chat.name}? They won't be able to message you or view your profile.`,

      confirmText: "Block",

      danger: true,
    });
  };

  // ==========================================================
  // REPORT
  // ==========================================================

  const reportUser = (
    chat
  ) => {
    setConfirmAction({
      type: "report",
      chat,

      title: "Report User",

      message:
        `Report ${chat.name} for violating community guidelines?`,

      confirmText: "Report",

      danger: true,
    });
  };

  // ==========================================================
  // DELETE
  // ==========================================================

  const deleteChat = (
    chat
  ) => {
    setConfirmAction({
      type: "delete",
      chat,

      title: "Delete Chat",

      message:
        "Are you sure you want to delete this conversation? This cannot be undone.",

      confirmText: "Delete",

      danger: true,
    });
  };

  // ==========================================================
  // EXECUTE CONFIRM ACTION
  // ==========================================================

  const executeConfirmAction =
    async () => {
      if (!confirmAction) {
        return;
      }

      const {
        type,
        chat,
      } = confirmAction;

      try {
        if (type === "block") {
          if (
            !chat?.otherUserId
          ) {
            throw new Error(
              "User ID is missing."
            );
          }

          await blockUserApi(
            chat.otherUserId
          );

          setChats(
            (previous) =>
              previous.filter(
                (item) =>
                  String(item.id) !==
                  String(chat.id)
              )
          );

          if (
            activeChat?.id ===
            chat.id
          ) {
            setActiveChat(null);
          }
        }

        if (type === "report") {
          if (
            !chat?.otherUserId
          ) {
            throw new Error(
              "User ID is missing."
            );
          }

          await reportUserApi(
            chat.otherUserId,
            "From chat menu"
          );

          alert(
            "Report submitted. We will review this user."
          );
        }

        if (type === "delete") {
          await deleteChatApi(
            chat.id
          );

          setChats(
            (previous) =>
              previous.filter(
                (item) =>
                  String(item.id) !==
                  String(chat.id)
              )
          );

          if (
            activeChat?.id ===
            chat.id
          ) {
            setActiveChat(null);
          }
        }
      } catch (error) {
        console.error(
          `Error during ${type}:`,
          error
        );

        alert(
          error?.response?.data?.error ||
            error?.response?.data?.message ||
            error?.message ||
            `Failed to ${type} user/chat.`
        );
      }

      closeContextMenu();
    };

  // ==========================================================
  // CREATE DIRECT CHAT
  // ==========================================================

  const openDirectChat =
    async (user) => {
      if (!user?.id) {
        return;
      }

      try {
        const response =
          await createDirectChat(
            user.id
          );

        const data =
          response?.data ??
          response ??
          {};

        const chat =
          normaliseChat({
            ...data,

            id:
              data?.id ??
              data?.chat?.id,

            type:
              data?.type ||
              "private",

            other_user_id:
              data?.other_user_id ??
              user.id,

            other_username:
              data?.other_username ??
              user.username,

            other_display_name:
              data?.other_display_name ??
              user.display_name ??
              user.name ??
              user.username,

            other_name:
              data?.other_name ??
              user.name,

            other_profile_url:
              data?.other_profile_url ??
              user.profile_url,

            name:
              data?.name ??
              user.display_name ??
              user.name ??
              user.username,

            avatar:
              data?.avatar ??
              user.profile_url,
          });

        if (!chat?.id) {
          throw new Error(
            "Backend did not return a chat ID."
          );
        }

        setChats(
          (previous) => {
            const exists =
              previous.some(
                (item) =>
                  String(item.id) ===
                  String(chat.id)
              );

            if (exists) {
              return previous.map(
                (item) =>
                  String(item.id) ===
                  String(chat.id)
                    ? {
                        ...item,
                        ...chat,
                      }
                    : item
              );
            }

            return [
              chat,
              ...previous,
            ];
          }
        );

        setActiveChat(chat);
        setView("list");
      } catch (error) {
        console.error(
          "Failed to create chat:",
          error
        );

        alert(
          error?.response?.data?.error ||
            error?.response?.data?.message ||
            error?.message ||
            "Failed to start conversation."
        );
      }
    };

  // ==========================================================
  // FILTERING
  // ==========================================================

  const filteredChats =
    chats.filter((chat) => {
      const query =
        searchQuery
          .trim()
          .toLowerCase();

      if (!query) {
        return true;
      }

      return (
        (chat.name || "")
          .toLowerCase()
          .includes(query) ||
        (chat.username || "")
          .toLowerCase()
          .includes(query)
      );
    });

  const pinnedChats =
    filteredChats.filter(
      (chat) =>
        chat.pinned &&
        !chat.archived
    );

  const otherChats =
    filteredChats.filter(
      (chat) =>
        !chat.pinned &&
        !chat.archived
    );

  const archivedChats =
    filteredChats.filter(
      (chat) =>
        chat.archived
    );

  const totalUnread =
    chats.reduce(
      (total, chat) => {
        if (
          chat.archived ||
          chat.accountUnavailable
        ) {
          return total;
        }

        return (
          total +
          (chat.unread
            ? Math.max(
                Number(
                  chat.unreadCount ||
                    1
                ),
                1
              )
            : 0)
        );
      },
      0
    );

  // ==========================================================
  // MENU POSITION
  // ==========================================================

  const getMenuPosition =
    () => {
      if (!contextMenu) {
        return {};
      }

      const menuWidth = 280;
      const menuHeight = 480;
      const padding = 12;

      let x =
        contextMenu.x;

      let y =
        contextMenu.y;

      if (
        x +
          menuWidth / 2 >
        window.innerWidth -
          padding
      ) {
        x =
          window.innerWidth -
          menuWidth / 2 -
          padding;
      }

      if (
        x -
          menuWidth / 2 <
        padding
      ) {
        x =
          menuWidth / 2 +
          padding;
      }

      if (
        y -
          menuHeight <
        padding
      ) {
        return {
          top: `${y + 8}px`,
          left: `${x}px`,
          transform:
            "translateX(-50%)",
        };
      }

      return {
        top: `${y}px`,
        left: `${x}px`,
        transform:
          "translate(-50%, -100%)",
      };
    };

  // ==========================================================
  // CHAT ITEM
  // ==========================================================

  const ChatItem = ({
    chat,
  }) => {
    const isUnavailable =
      chat.accountUnavailable;

    const avatar =
      chat.avatar ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(
        chat.name || "U"
      )}&background=1e1e1e&color=999`;

    const timestamp =
      chat.lastMessage
        ?.timestamp ||
      chat.lastMessageAt ||
      chat.last_message_at;

    return (
      <div
        onClick={() =>
          handleChatClick(chat)
        }
        onTouchStart={(e) =>
          handleLongPressStart(
            e,
            chat
          )
        }
        onTouchEnd={
          handleLongPressEnd
        }
        onTouchCancel={
          handleLongPressEnd
        }
        onMouseDown={(e) =>
          handleLongPressStart(
            e,
            chat
          )
        }
        onMouseUp={
          handleLongPressEnd
        }
        onMouseLeave={
          handleLongPressEnd
        }
        className={`
          flex items-center gap-3
          p-3 rounded-2xl
          transition-all duration-150
          cursor-pointer
          select-none
          ${
            isUnavailable
              ? "opacity-50 cursor-default hover:bg-transparent"
              : "hover:bg-white/5 active:scale-[0.98]"
          }
        `}
      >
        <div className="relative flex-shrink-0">
          {isUnavailable ? (
            <div className="w-14 h-14 rounded-full bg-[#1e1e1e] border border-white/5 flex items-center justify-center">
              <Lock
                size={20}
                className="text-gray-600"
              />
            </div>
          ) : (
            <>
              <img
                src={avatar}
                className="w-14 h-14 rounded-full object-cover bg-gray-800"
                alt=""
                onError={(e) => {
                  e.currentTarget.src =
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      chat.name ||
                        "U"
                    )}&background=1e1e1e&color=999`;
                }}
              />

              {chat.unread && (
                <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-blue-500 rounded-full border-2 border-[#09090b]" />
              )}

              {chat.favourite && (
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-500/20 rounded-full flex items-center justify-center border border-yellow-500/30">
                  <Star
                    size={10}
                    className="text-yellow-500 fill-yellow-500"
                  />
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex-1 min-w-0 py-0.5">
          <div className="flex justify-between items-baseline mb-0.5">
            <div className="flex items-center gap-2 min-w-0">
              {chat.favourite &&
                !isUnavailable && (
                  <Star
                    size={12}
                    className="text-yellow-500 fill-yellow-500 flex-shrink-0"
                  />
                )}

              <h3
                className={`
                  font-bold truncate text-base
                  ${
                    isUnavailable
                      ? "text-gray-600"
                      : "text-white"
                  }
                `}
              >
                {isUnavailable
                  ? "Account Not Found"
                  : chat.name ||
                    "Chat"}
              </h3>
            </div>

            <div className="flex items-center gap-1.5 ml-2 flex-shrink-0">
              {!isUnavailable &&
                chat.streakCount > 0 && (
                  <span
                    className="inline-flex flex-shrink-0 items-center gap-0.5 text-xs font-bold text-orange-400"
                    title={`${chat.streakCount} day Snap Streak`}
                  >
                    🔥 {chat.streakCount}
                  </span>
                )}

              {chat.muted &&
                !isUnavailable && (
                  <BellOff
                    size={12}
                    className="text-gray-600"
                  />
                )}

              <span className="text-xs text-gray-500 font-medium">
                {timestamp
                  ? new Date(
                      timestamp
                    ).toLocaleTimeString(
                      [],
                      {
                        hour: "2-digit",
                        minute:
                          "2-digit",
                      }
                    )
                  : ""}
              </span>
            </div>
          </div>

          <p
            className={`
              text-sm truncate
              ${
                isUnavailable
                  ? "text-gray-700"
                  : "text-gray-400"
              }
            `}
          >
            {isUnavailable ? (
              <span className="flex items-center gap-1.5">
                <Lock
                  size={12}
                />
                Account unavailable
              </span>
            ) : (
              chat.lastMessage
                ?.text ||
              "Start a conversation"
            )}
          </p>
        </div>

        {!isUnavailable &&
          chat.otherUserId && (
            <button
              onClick={(event) => {
                event.stopPropagation();
                openSnap(chat);
              }}
              aria-label="Send Snap"
              className="flex-shrink-0 w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 active:scale-95 flex items-center justify-center text-gray-300 hover:text-white transition-all"
            >
              <Camera
                size={18}
              />
            </button>
          )}

        {chat.unread &&
          !isUnavailable && (
            <div className="w-2.5 h-2.5 bg-blue-500 rounded-full flex-shrink-0" />
          )}
      </div>
    );
  };

  // ==========================================================
  // MENU ITEM
  // ==========================================================

  const MenuItem = ({
    icon: Icon,
    label,
    onClick,
    danger,
    active,
    activeColor,
    disabled,
    dividerAfter,
  }) => (
    <>
      <button
        onClick={onClick}
        disabled={disabled}
        className={`
          w-full flex items-center
          gap-3 px-4 py-3 text-sm
          transition-colors
          ${
            disabled
              ? "opacity-30 cursor-not-allowed text-gray-600"
              : danger
              ? "text-red-400 hover:bg-red-500/10"
              : active
              ? `hover:bg-white/5 ${
                  activeColor ||
                  "text-white"
                }`
              : "text-white hover:bg-white/5"
          }
        `}
      >
        <Icon
          size={18}
          className={`
            flex-shrink-0
            ${
              disabled
                ? "text-gray-600"
                : danger
                ? "text-red-400"
                : active
                ? activeColor ||
                  "text-blue-500"
                : "text-gray-400"
            }
          `}
          fill={
            active &&
            !disabled
              ? "currentColor"
              : "none"
          }
        />

        <span className="flex-1 text-left">
          {label}
        </span>

        {active &&
          !disabled && (
            <Check
              size={16}
              className="text-green-500"
            />
          )}
      </button>

      {dividerAfter && (
        <div className="h-px bg-white/10 my-1 mx-3" />
      )}
    </>
  );

  // ==========================================================
  // CONFIRM DIALOG
  // ==========================================================

  const ConfirmDialog =
    () => {
      if (!confirmAction) {
        return null;
      }

      return (
        <div
          className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              setConfirmAction(
                null
              );
            }
          }}
        >
          <div className="bg-[#1e1e1e] rounded-3xl w-full max-w-sm overflow-hidden border border-white/10 shadow-2xl animate-[slideUp_0.2s_ease-out]">
            <div className="p-6 text-center">
              <div
                className={`
                  w-14 h-14 rounded-full
                  mx-auto mb-4
                  flex items-center justify-center
                  ${
                    confirmAction.danger
                      ? "bg-red-500/10 border border-red-500/20"
                      : "bg-white/5 border border-white/10"
                  }
                `}
              >
                {confirmAction.type ===
                  "block" && (
                  <Ban
                    size={24}
                    className="text-red-500"
                  />
                )}

                {confirmAction.type ===
                  "report" && (
                  <AlertTriangle
                    size={24}
                    className="text-orange-500"
                  />
                )}

                {confirmAction.type ===
                  "delete" && (
                  <Trash2
                    size={24}
                    className="text-red-500"
                  />
                )}
              </div>

              <h3 className="text-lg font-bold text-white mb-2">
                {confirmAction.title}
              </h3>

              <p className="text-sm text-gray-400">
                {
                  confirmAction.message
                }
              </p>
            </div>

            <div className="border-t border-white/10 flex">
              <button
                onClick={() =>
                  setConfirmAction(
                    null
                  )
                }
                className="flex-1 py-4 text-sm font-semibold text-white hover:bg-white/5 transition-colors border-r border-white/10"
              >
                Cancel
              </button>

              <button
                onClick={
                  executeConfirmAction
                }
                className={`
                  flex-1 py-4
                  text-sm font-semibold
                  transition-colors
                  ${
                    confirmAction.danger
                      ? "text-red-500 hover:bg-red-500/10"
                      : "text-blue-500 hover:bg-blue-500/10"
                  }
                `}
              >
                {
                  confirmAction.confirmText
                }
              </button>
            </div>
          </div>
        </div>
      );
    };

  // ==========================================================
  // SUSPENDED
  // ==========================================================

  const isSuspended =
    Boolean(
      restrictions.suspendUntil &&
        new Date(
          restrictions.suspendUntil
        ) > new Date()
    );

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="relative h-[100dvh] w-full max-w-md mx-auto bg-[#09090b] text-white overflow-hidden flex flex-col font-sans">

      {/* ======================================================
          SUSPENSION OVERLAY
      ====================================================== */}

      {(restrictions.isBanned ||
        isSuspended) && (
        <div className="absolute inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center text-center p-6">
          <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-6 border border-red-500/20">
            {restrictions.isBanned ? (
              <Ban
                size={40}
                className="text-red-500"
              />
            ) : (
              <Lock
                size={40}
                className="text-orange-500"
              />
            )}
          </div>

          <h2 className="text-3xl font-bold mb-2">
            {restrictions.isBanned
              ? "Account Banned"
              : "Messaging Suspended"}
          </h2>

          <div className="max-w-xs text-gray-400 text-sm mb-8 space-y-2">
            {restrictions.isBanned ? (
              <p>
                Your account has been
                permanently banned
                due to repeated
                violations.
              </p>
            ) : (
              <div>
                <p>
                  You have violated
                  our community
                  guidelines.
                </p>

                <p className="text-gray-500 mt-2 text-xs">
                  Warning Level:{" "}
                  <span className="text-orange-400 font-bold">
                    {
                      restrictions.warningCount
                    }
                    /4
                  </span>
                </p>
              </div>
            )}
          </div>

          {!restrictions.isBanned && (
            <div className="bg-[#1e1e1e] border border-white/10 rounded-2xl p-6 w-full max-w-xs mb-8">
              <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">
                Time Remaining
              </div>

              <div className="text-4xl font-mono font-bold text-white tracking-tight tabular-nums">
                {
                  timeLeftString
                }
              </div>
            </div>
          )}

          <button
            onClick={() =>
              navigate("/")
            }
            className="px-6 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors"
          >
            Return to Home
          </button>
        </div>
      )}

      {/* ======================================================
          CHAT LIST
      ====================================================== */}

      {view === "list" &&
        !activeChat && (
          <>
            <div className="px-4 pt-12 pb-2 bg-[#09090b] z-10 sticky top-0 border-b border-white/5 flex-shrink-0">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl font-bold tracking-tight">
                    Chats
                  </h1>

                  {totalUnread >
                    0 && (
                    <span className="bg-blue-500 text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                      {totalUnread >
                      99
                        ? "99+"
                        : totalUnread}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => {
                    setView(
                      "create"
                    );

                    fetchSuggestedUsers();
                  }}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                  aria-label="New message"
                >
                  <Edit3
                    size={22}
                  />
                </button>
              </div>

              <div className="relative mb-4">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  size={18}
                />

                <input
                  type="text"
                  placeholder="Search"
                  className="w-full bg-[#1e1e1e] text-gray-200 pl-10 pr-10 py-2.5 rounded-xl border border-transparent focus:border-blue-500/50 focus:outline-none transition-colors placeholder-gray-600"
                  value={
                    searchQuery
                  }
                  onChange={(
                    event
                  ) =>
                    setSearchQuery(
                      event.target
                        .value
                    )
                  }
                />

                {searchQuery && (
                  <button
                    onClick={() =>
                      setSearchQuery(
                        ""
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                    aria-label="Clear search"
                  >
                    <X
                      size={16}
                    />
                  </button>
                )}
              </div>

              <button
                onClick={() =>
                  navigate(
                    "/messagerequest"
                  )
                }
                className="w-full flex items-center justify-between bg-[#1e1e1e] p-3 rounded-2xl mb-2 hover:bg-[#252525] transition-colors border border-white/5"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600/20 text-blue-500 flex items-center justify-center">
                    <UserPlus
                      size={20}
                    />
                  </div>

                  <span className="font-semibold text-left">
                    Requests
                  </span>
                </div>

                <ArrowRight
                  size={18}
                  className="text-gray-600"
                />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-2 custom-scroll">
              {loading ? (
                <div className="flex justify-center pt-20">
                  <Loader2
                    className="animate-spin text-gray-500"
                    size={32}
                  />
                </div>
              ) : (
                <>
                  {pinnedChats.length >
                    0 && (
                    <div className="mb-1">
                      <div className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                        <Pin
                          size={10}
                        />
                        Pinned Chats
                      </div>

                      {pinnedChats.map(
                        (chat) => (
                          <ChatItem
                            key={
                              chat.id
                            }
                            chat={
                              chat
                            }
                          />
                        )
                      )}
                    </div>
                  )}

                  <div>
                    {pinnedChats.length >
                      0 &&
                      otherChats.length >
                        0 && (
                        <div className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider">
                          Messages
                        </div>
                      )}

                    {otherChats.map(
                      (chat) => (
                        <ChatItem
                          key={
                            chat.id
                          }
                          chat={chat}
                        />
                      )
                    )}

                    {otherChats.length ===
                      0 &&
                      pinnedChats.length ===
                        0 &&
                      archivedChats.length ===
                        0 && (
                        <div className="text-center text-gray-500 mt-20 text-sm">
                          <MessageSquare
                            size={48}
                            className="mx-auto mb-4 opacity-20"
                          />

                          <p>
                            {searchQuery
                              ? "No chats found"
                              : "No messages yet"}
                          </p>
                        </div>
                      )}
                  </div>

                  {archivedChats.length >
                    0 && (
                    <div className="mt-4">
                      <button
                        onClick={() =>
                          setShowArchived(
                            (
                              value
                            ) =>
                              !value
                          )
                        }
                        className="w-full flex items-center gap-2 px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider hover:text-gray-400 transition-colors"
                      >
                        <Archive
                          size={12}
                        />

                        Archived Chats

                        <span className="bg-white/5 px-1.5 py-0.5 rounded-full text-[10px]">
                          {
                            archivedChats.length
                          }
                        </span>

                        <ChevronLeft
                          size={14}
                          className={`ml-auto transition-transform duration-200 ${
                            showArchived
                              ? "-rotate-90"
                              : "rotate-90"
                          }`}
                        />
                      </button>

                      {showArchived && (
                        <div className="animate-[fadeIn_0.15s_ease-out]">
                          {archivedChats.map(
                            (
                              chat
                            ) => (
                              <ChatItem
                                key={
                                  chat.id
                                }
                                chat={
                                  chat
                                }
                              />
                            )
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}

      {/* ======================================================
          CREATE CHAT
      ====================================================== */}

      {view === "create" && (
        <div className="flex-1 flex flex-col h-full bg-[#09090b]">
          <div className="px-4 pt-12 pb-4 border-b border-white/5 flex items-center gap-3 bg-[#09090b] flex-shrink-0">
            <button
              onClick={() =>
                setView("list")
              }
              className="p-1"
              aria-label="Back"
            >
              <ChevronLeft
                size={24}
              />
            </button>

            <h1 className="text-xl font-bold">
              New Message
            </h1>
          </div>

          <div className="p-4 flex-shrink-0">
            <UserSearch
              placeholder="Search for users to message..."
              onSelect={
                openDirectChat
              }
              showActions={false}
              autoFocus
            />
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
              Suggested
            </p>

            {loadingSuggestions ? (
              <div className="flex justify-center pt-10">
                <Loader2
                  size={26}
                  className="animate-spin text-gray-500"
                />
              </div>
            ) : suggestedUsers.length ===
              0 ? (
              <div className="text-center text-gray-600 text-sm pt-10">
                Search for someone to
                start a
                conversation.
              </div>
            ) : (
              <div className="space-y-1">
                {suggestedUsers.map(
                  (user) => (
                    <div
                      key={
                        user.id
                      }
                      className="flex items-center gap-3 p-3 rounded-2xl hover:bg-white/5 transition-colors cursor-pointer"
                      onClick={() =>
                        openDirectChat(
                          user
                        )
                      }
                    >
                      <img
                        src={
                          user.profile_url ||
                          user.profileUrl ||
                          `https://ui-avatars.com/api/?name=${encodeURIComponent(
                            user.username ||
                              user.name ||
                              "U"
                          )}&background=1e1e1e&color=999`
                        }
                        className="w-12 h-12 rounded-full object-cover bg-gray-800"
                        alt={
                          user.username ||
                          ""
                        }
                        onError={(
                          event
                        ) => {
                          event.currentTarget.src =
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(
                              user.username ||
                                user.name ||
                                "U"
                            )}&background=1e1e1e&color=999`;
                        }}
                      />

                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-white truncate">
                          {user.username ||
                            user.name ||
                            "User"}
                        </p>

                        <p className="text-xs text-gray-500 truncate">
                          {user.bio ||
                            "Start a conversation"}
                        </p>
                      </div>

                      <MessageSquare
                        size={20}
                        className="text-gray-500"
                      />
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================
          ACTIVE CHAT
      ====================================================== */}

      {activeChat && (
        <div className="absolute inset-0 z-40 bg-[#09090b]">
          <ChatModule
            chat={activeChat}
            chatId={
              activeChat.id
            }
            onBack={() => {
              setActiveChat(null);
              setView("list");

              /*
               * Refresh when returning from
               * the actual conversation.
               */
              fetchChats();
            }}
          />
        </div>
      )}

      {/* ======================================================
          CONTEXT MENU
      ====================================================== */}

      {contextMenu &&
        !confirmAction && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
              onClick={
                closeContextMenu
              }
            />

            <div
              ref={menuRef}
              className="fixed z-50 bg-[#1a1a1a] rounded-2xl shadow-2xl w-[280px] overflow-hidden border border-white/10"
              style={
                getMenuPosition()
              }
              onClick={(event) =>
                event.stopPropagation()
              }
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center gap-3">
                <img
                  src={
                    contextMenu.chat
                      .avatar ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      contextMenu
                        .chat.name ||
                        "U"
                    )}&background=1e1e1e&color=999&size=64`
                  }
                  className="w-10 h-10 rounded-full object-cover bg-gray-800"
                  alt=""
                />

                <div className="min-w-0">
                  <p className="font-bold text-sm text-white truncate">
                    {
                      contextMenu
                        .chat
                        .name
                    }
                  </p>

                  <p className="text-xs text-gray-500 truncate">
                    {contextMenu.chat.lastMessage
                      ?.text ||
                      "No messages"}
                  </p>
                </div>
              </div>

              <div className="py-1.5 max-h-[60vh] overflow-y-auto custom-scroll">
                <div className="px-4 pt-2 pb-1 text-[10px] font-bold text-gray-600 uppercase tracking-widest">
                  Organize
                </div>

                <MenuItem
                  icon={Pin}
                  label={
                    contextMenu.chat
                      .pinned
                      ? "Unpin Chat"
                      : "Pin Chat"
                  }
                  onClick={() =>
                    togglePin(
                      contextMenu
                        .chat.id
                    )
                  }
                  active={
                    contextMenu.chat
                      .pinned
                  }
                  activeColor="text-blue-500"
                />

                <MenuItem
                  icon={Star}
                  label={
                    contextMenu.chat
                      .favourite
                      ? "Unfavourite Chat"
                      : "Favourite Chat"
                  }
                  onClick={() =>
                    toggleFavourite(
                      contextMenu
                        .chat.id
                    )
                  }
                  active={
                    contextMenu.chat
                      .favourite
                  }
                  activeColor="text-yellow-500"
                />

                <MenuItem
                  icon={BellOff}
                  label={
                    contextMenu.chat
                      .muted
                      ? "Unmute Notifications"
                      : "Mute Notifications"
                  }
                  onClick={() =>
                    toggleMute(
                      contextMenu
                        .chat.id
                    )
                  }
                  active={
                    contextMenu.chat
                      .muted
                  }
                  activeColor="text-purple-500"
                />

                <MenuItem
                  icon={Archive}
                  label={
                    contextMenu.chat
                      .archived
                      ? "Unarchive Chat"
                      : "Archive Chat"
                  }
                  onClick={() =>
                    toggleArchive(
                      contextMenu
                        .chat.id
                    )
                  }
                  active={
                    contextMenu.chat
                      .archived
                  }
                  activeColor="text-orange-500"
                  dividerAfter
                />

                <div className="px-4 pt-2 pb-1 text-[10px] font-bold text-gray-600 uppercase tracking-widest">
                  Read Status
                </div>

                <MenuItem
                  icon={
                    contextMenu.chat
                      .unread
                      ? CheckCheck
                      : Check
                  }
                  label={
                    contextMenu.chat
                      .unread
                      ? "Mark as Read"
                      : "Mark as Unread"
                  }
                  onClick={() =>
                    contextMenu.chat
                      .unread
                      ? markAsRead(
                          contextMenu
                            .chat.id
                        )
                      : markAsUnread(
                          contextMenu
                            .chat.id
                        )
                  }
                  active={
                    contextMenu.chat
                      .unread
                  }
                  activeColor="text-green-500"
                  dividerAfter
                />

                <div className="px-4 pt-2 pb-1 text-[10px] font-bold text-gray-600 uppercase tracking-widest">
                  Actions
                </div>

                <MenuItem
                  icon={User}
                  label="View Profile"
                  onClick={() =>
                    viewProfile(
                      contextMenu.chat
                    )
                  }
                  disabled={
                    !contextMenu.chat
                      .otherUserId
                  }
                />

                <MenuItem
                  icon={Ban}
                  label="Block User"
                  onClick={() =>
                    blockUser(
                      contextMenu.chat
                    )
                  }
                  danger
                  disabled={
                    !contextMenu.chat
                      .otherUserId
                  }
                />

                <MenuItem
                  icon={Flag}
                  label="Report User"
                  onClick={() =>
                    reportUser(
                      contextMenu.chat
                    )
                  }
                  danger
                  disabled={
                    !contextMenu.chat
                      .otherUserId
                  }
                  dividerAfter
                />

                <MenuItem
                  icon={Trash2}
                  label="Delete Chat"
                  onClick={() =>
                    deleteChat(
                      contextMenu.chat
                    )
                  }
                  danger
                />
              </div>
            </div>
          </>
        )}

      {/* ======================================================
          CONFIRM
      ====================================================== */}

      <ConfirmDialog />

      {/* ======================================================
          BOTTOM NAV
      ====================================================== */}

      {!activeChat &&
        view === "list" && (
          <div className="flex-shrink-0 h-16 bg-[#09090b]/90 backdrop-blur-lg border-t border-white/5 flex justify-around items-center px-2 z-30">
            <NavButton
              icon={HomeIcon}
              label="Home"
              active={false}
              onClick={() =>
                navigate("/")
              }
            />

            <NavButton
              icon={Search}
              label="Search"
              active={false}
              onClick={() =>
                navigate(
                  "/explore"
                )
              }
            />

            <NavButton
              icon={MessageSquare}
              label="Chats"
              active
              onClick={() => {
                setView("list");
                setActiveChat(
                  null
                );
              }}
              badge={
                totalUnread ||
                null
              }
            />

            <NavButton
              icon={GridIcon}
              label="Reels"
              active={false}
              onClick={() =>
                navigate(
                  "/reels"
                )
              }
            />

            <div
              className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 border-2 border-[#09090b] -mt-6 cursor-pointer hover:scale-110 transition-transform"
              onClick={() =>
                navigate(
                  "/profile"
                )
              }
            />
          </div>
        )}

      {/* SNAP MODAL */}
      <SnapModal
        isOpen={Boolean(snapChat)}
        onClose={() => setSnapChat(null)}
        chatId={snapChat?.id ?? null}
        streak={snapChat?.streakCount ?? 0}
        onCapture={async (snap) => {
          if (!snapChat?.id) return;

          try {
            await sendSnapToChats(snap, [snapChat.id]);
            setSnapChat(null);
            await fetchChats();
          } catch (error) {
            console.error("Failed to send Snap:", error);
            alert(
              error?.response?.data?.message ||
                error?.message ||
                "Failed to send Snap. Please try again."
            );
          }
        }}
      />

      {/* ======================================================
          ANIMATIONS
      ====================================================== */}

      <style>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform:
              translateY(20px)
              scale(0.95);
          }

          to {
            opacity: 1;
            transform:
              translateY(0)
              scale(1);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform:
              translateY(-4px);
          }

          to {
            opacity: 1;
            transform:
              translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

// ============================================================
// NAV BUTTON
// ============================================================

const NavButton = ({
  icon: Icon,
  label,
  active,
  onClick,
  badge,
}) => (
  <button
    onClick={onClick}
    className={`
      relative flex flex-col
      items-center justify-center
      w-14 h-full gap-1
      transition-all duration-200
      ${
        active
          ? "text-white"
          : "text-gray-500 hover:text-gray-300"
      }
    `}
  >
    <div className="relative">
      <Icon
        size={24}
        strokeWidth={
          active ? 2.5 : 2
        }
      />

      {badge && (
        <span className="absolute -top-1.5 -right-2.5 bg-blue-500 text-white text-[9px] font-bold min-w-[16px] h-[16px] flex items-center justify-center rounded-full px-1">
          {badge > 9
            ? "9+"
            : badge}
        </span>
      )}
    </div>

    <span className="text-[10px] font-medium">
      {label}
    </span>
  </button>
);
