import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BACKEND } from "../utils/api";

import {
  MessageSquare,
  Search,
  Pin,
  BellOff,
  ChevronLeft,
  Edit3,
  UserPlus,
  Grid3x3,
  AlertTriangle,
  Lock,
  Loader2,
  Star,
  User,
  Check,
  CheckCheck,
  Archive,
  Flag,
  Ban,
  Trash2,
  ArrowRight,
  X
} from 'lucide-react';

import ChatModule from '../components/ChatModule';

export default function Messages() {
  const navigate = useNavigate();

  // ============================================================
  // STATE
  // ============================================================

  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);

  const [restrictions, setRestrictions] = useState({
    isBanned: false,
    suspendUntil: null,
    warningCount: 0
  });

  const [view, setView] = useState('list');
  const [activeChat, setActiveChat] = useState(null);

  // Search
  const [searchQuery, setSearchQuery] = useState('');
  const [userResults, setUserResults] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);

  const [timeLeftString, setTimeLeftString] = useState('');

  // Context menu
  const [contextMenu, setContextMenu] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const [showArchived, setShowArchived] = useState(false);

  const longPressTimer = useRef(null);
  const menuRef = useRef(null);

  // ============================================================
  // AUTH
  // ============================================================

  const getAuthHeaders = () => {
    const token = localStorage.getItem('mintza_token');

    return token
      ? {
          Authorization: `Bearer ${token}`
        }
      : {};
  };

  // ============================================================
  // FETCH RESTRICTIONS + CHATS
  // ============================================================

  useEffect(() => {
    let mounted = true;

    const fetchData = async () => {
      try {
        if (mounted) {
          setLoading(true);
        }

        // ------------------------------------------------------
        // Restrictions
        // ------------------------------------------------------

        try {
          const resRestrictions = await axios.get(
            `${BACKEND}/api/me/restrictions`,
            {
              headers: getAuthHeaders()
            }
          );

          if (mounted) {
            const data = resRestrictions.data || {};

            setRestrictions({
              isBanned: data.isBanned || false,
              suspendUntil: data.suspendUntil || null,
              warningCount: data.warningCount || 0
            });
          }
        } catch (error) {
          // This endpoint currently returns 404 in your backend.
          // We don't allow that to break the Messages page.
          console.error(
            'Restrictions request failed:',
            error.response?.status,
            error.response?.data,
            error.config?.url
          );
        }

        // ------------------------------------------------------
        // Chats
        // ------------------------------------------------------

        try {
          const resChats = await axios.get(
            `${BACKEND}/api/chats`,
            {
              headers: getAuthHeaders()
            }
          );

          if (mounted) {
            const rawChats = Array.isArray(resChats.data)
              ? resChats.data
              : resChats.data?.chats || [];

            const enriched = rawChats.map(chat => ({
              ...chat,

              pinned: chat.pinned || false,
              muted: chat.muted || false,
              archived: chat.archived || false,
              favourite: chat.favourite || false,

              unread: chat.unread ?? true,

              deleted: chat.deleted || false,

              accountUnavailable:
                chat.accountUnavailable || false
            }));

            setChats(enriched);
          }
        } catch (error) {
          console.error(
            'Chats request failed:',
            error.response?.status,
            error.response?.data,
            error.config?.url
          );

          if (mounted) {
            setChats([]);
          }
        }
      } catch (error) {
        console.error('Error loading messages:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    const interval = setInterval(fetchData, 60000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // ============================================================
  // USER SEARCH
  // ============================================================

  useEffect(() => {
    const query = searchQuery.trim();

    if (query.length < 2) {
      setUserResults([]);
      setSearchingUsers(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearchingUsers(true);

        const response = await axios.get(
          `${BACKEND}/api/users/search`,
          {
            params: {
              q: query
            },
            headers: getAuthHeaders()
          }
        );

        const users = Array.isArray(response.data)
          ? response.data
          : response.data?.users || [];

        setUserResults(users);
      } catch (error) {
        console.error(
          'User search failed:',
          error.response?.status,
          error.response?.data
        );

        setUserResults([]);
      } finally {
        setSearchingUsers(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ============================================================
  // CLOSE CONTEXT MENU
  // ============================================================

  useEffect(() => {
    const handleClick = event => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        closeContextMenu();
      }
    };

    if (contextMenu) {
      document.addEventListener(
        'mousedown',
        handleClick
      );

      document.addEventListener(
        'touchstart',
        handleClick
      );
    }

    return () => {
      document.removeEventListener(
        'mousedown',
        handleClick
      );

      document.removeEventListener(
        'touchstart',
        handleClick
      );
    };
  }, [contextMenu]);

  // ============================================================
  // SUSPENSION TIMER
  // ============================================================

  useEffect(() => {
    if (!restrictions.suspendUntil) {
      setTimeLeftString('');
      return;
    }

    const updateTime = () => {
      const diff =
        new Date(
          restrictions.suspendUntil
        ).getTime() -
        Date.now();

      if (diff <= 0) {
        setTimeLeftString('Refreshing...');

        setTimeout(() => {
          window.location.reload();
        }, 2000);

        return;
      }

      const d = Math.floor(
        diff / 86400000
      );

      const h = Math.floor(
        (diff % 86400000) / 3600000
      );

      const m = Math.floor(
        (diff % 3600000) / 60000
      );

      const s = Math.floor(
        (diff % 60000) / 1000
      );

      setTimeLeftString(
        d > 0
          ? `${d}d ${h}h ${m}m ${s}s`
          : `${h}h ${m}m ${s}s`
      );
    };

    updateTime();

    const timer = setInterval(
      updateTime,
      1000
    );

    return () =>
      clearInterval(timer);
  }, [restrictions.suspendUntil]);

  // ============================================================
  // SEARCH HELPERS
  // ============================================================

  const clearSearch = () => {
    setSearchQuery('');
    setUserResults([]);
  };

  const isSearching =
    searchQuery.trim().length >= 1;

  const filteredChats = chats.filter(chat =>
    (chat.name || '')
      .toLowerCase()
      .includes(
        searchQuery.trim().toLowerCase()
      )
  );

  // ============================================================
  // OPEN CHAT
  // ============================================================

  const handleChatClick = chat => {
    if (chat.accountUnavailable) {
      return;
    }

    if (
      restrictions.suspendUntil &&
      new Date(
        restrictions.suspendUntil
      ) > new Date()
    ) {
      return;
    }

    setChats(prev =>
      prev.map(c =>
        c.id === chat.id
          ? {
              ...c,
              unread: false
            }
          : c
      )
    );

    clearSearch();

    setActiveChat(chat);
  };

  // ============================================================
  // OPEN SEARCH USER
  // ============================================================

  const openSearchUser = async user => {
    if (!user?.id) {
      return;
    }

    if (
      restrictions.suspendUntil &&
      new Date(
        restrictions.suspendUntil
      ) > new Date()
    ) {
      return;
    }

    clearSearch();

    // ----------------------------------------------------------
    // Existing chat supplied by backend
    // ----------------------------------------------------------

    if (user.existingChatId) {
      setActiveChat({
        id: user.existingChatId,

        name:
          user.name ||
          user.username ||
          'Chat',

        avatar: user.avatar,

        otherUserId: user.id,

        type: 'private'
      });

      return;
    }

    // ----------------------------------------------------------
    // Try to find an existing chat locally
    // ----------------------------------------------------------

    const existingChat = chats.find(
      chat =>
        chat.otherUserId === user.id ||
        chat.userId === user.id
    );

    if (existingChat) {
      handleChatClick(existingChat);
      return;
    }

    // ----------------------------------------------------------
    // No existing chat
    //
    // We keep the user in the new-message screen rather than
    // incorrectly sending them to their profile.
    // ----------------------------------------------------------

    setView('create');

    // Keep selected user available for your future
    // create-chat implementation.
    setSelectedNewUser(user);
  };

  // ============================================================
  // NEW MESSAGE USER
  // ============================================================

  const [selectedNewUser, setSelectedNewUser] =
    useState(null);

  // ============================================================
  // LONG PRESS
  // ============================================================

  const handleLongPressStart = (
    event,
    chat
  ) => {
    if (
      event.target.closest('button')
    ) {
      return;
    }

    if (restrictions.suspendUntil) {
      return;
    }

    if (chat.accountUnavailable) {
      return;
    }

    longPressTimer.current =
      setTimeout(() => {
        const touch =
          event.touches?.[0];

        const clientX = touch
          ? touch.clientX
          : event.clientX;

        const clientY = touch
          ? touch.clientY
          : event.clientY;

        setContextMenu({
          chat,
          x: clientX,
          y: clientY
        });

        if (navigator.vibrate) {
          navigator.vibrate(50);
        }
      }, 500);
  };

  const handleLongPressEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(
        longPressTimer.current
      );

      longPressTimer.current = null;
    }
  };

  const closeContextMenu = () => {
    setContextMenu(null);
    setConfirmAction(null);
  };

  // ============================================================
  // PIN
  // ============================================================

  const togglePin = id => {
    setChats(prev => {
      const chat = prev.find(
        c => c.id === id
      );

      if (!chat) {
        return prev;
      }

      if (chat.pinned) {
        return prev.map(c =>
          c.id === id
            ? {
                ...c,
                pinned: false
              }
            : c
        );
      }

      const pinnedCount =
        prev.filter(c => c.pinned)
          .length;

      if (pinnedCount >= 3) {
        alert(
          'You can only pin up to 3 chats.'
        );

        return prev;
      }

      return prev.map(c =>
        c.id === id
          ? {
              ...c,
              pinned: true
            }
          : c
      );
    });

    closeContextMenu();
  };

  // ============================================================
  // MUTE
  // ============================================================

  const toggleMute = id => {
    setChats(prev =>
      prev.map(c =>
        c.id === id
          ? {
              ...c,
              muted: !c.muted
            }
          : c
      )
    );

    closeContextMenu();
  };

  // ============================================================
  // ARCHIVE
  // ============================================================

  const toggleArchive = id => {
    setChats(prev =>
      prev.map(c =>
        c.id === id
          ? {
              ...c,
              archived: !c.archived
            }
          : c
      )
    );

    closeContextMenu();
  };

  // ============================================================
  // FAVOURITE
  // ============================================================

  const toggleFavourite = id => {
    setChats(prev =>
      prev.map(c =>
        c.id === id
          ? {
              ...c,
              favourite: !c.favourite
            }
          : c
      )
    );

    closeContextMenu();
  };

  // ============================================================
  // READ / UNREAD
  // ============================================================

  const toggleUnread = id => {
    setChats(prev =>
      prev.map(c =>
        c.id === id
          ? {
              ...c,
              unread: !c.unread
            }
          : c
      )
    );

    closeContextMenu();
  };

  const markAsRead = id => {
    setChats(prev =>
      prev.map(c =>
        c.id === id
          ? {
              ...c,
              unread: false
            }
          : c
      )
    );

    closeContextMenu();
  };

  // ============================================================
  // PROFILE
  // ============================================================

  const viewProfile = chat => {
    if (chat.otherUserId) {
      navigate(
        `/viewprofile/${chat.otherUserId}`
      );
    }

    closeContextMenu();
  };

  // ============================================================
  // BLOCK
  // ============================================================

  const blockUser = chat => {
    setConfirmAction({
      type: 'block',
      chat,

      title: 'Block User',

      message:
        `Block ${chat.name}? They won't be able to message you or view your profile.`,

      confirmText: 'Block',

      danger: true
    });
  };

  // ============================================================
  // REPORT
  // ============================================================

  const reportUser = chat => {
    setConfirmAction({
      type: 'report',
      chat,

      title: 'Report User',

      message:
        `Report ${chat.name} for violating community guidelines?`,

      confirmText: 'Report',

      danger: true
    });
  };

  // ============================================================
  // DELETE
  // ============================================================

  const deleteChat = chat => {
    setConfirmAction({
      type: 'delete',
      chat,

      title: 'Delete Chat',

      message:
        'Are you sure you want to delete this conversation? This cannot be undone.',

      confirmText: 'Delete',

      danger: true
    });
  };

  // ============================================================
  // CONFIRM ACTION
  // ============================================================

  const executeConfirmAction =
    async () => {
      if (!confirmAction) {
        return;
      }

      const {
        type,
        chat
      } = confirmAction;

      try {
        // ------------------------------------------------------
        // BLOCK
        // ------------------------------------------------------

        if (type === 'block') {
          await axios.post(
            `${BACKEND}/api/users/block`,
            {
              userId:
                chat.otherUserId
            },
            {
              headers:
                getAuthHeaders()
            }
          );

          setChats(prev =>
            prev.filter(
              c => c.id !== chat.id
            )
          );
        }

        // ------------------------------------------------------
        // REPORT
        // ------------------------------------------------------

        else if (
          type === 'report'
        ) {
          await axios.post(
            `${BACKEND}/api/users/report`,
            {
              userId:
                chat.otherUserId,

              reason:
                'From chat menu'
            },
            {
              headers:
                getAuthHeaders()
            }
          );

          alert(
            'Report submitted. We will review this user.'
          );
        }

        // ------------------------------------------------------
        // DELETE
        // ------------------------------------------------------

        else if (
          type === 'delete'
        ) {
          setChats(prev =>
            prev.filter(
              c => c.id !== chat.id
            )
          );
        }
      } catch (error) {
        console.error(
          `Error during ${type}:`,
          error
        );

        alert(
          `Unable to ${type} this chat. Please try again.`
        );
      }

      closeContextMenu();
    };

  // ============================================================
  // CHAT GROUPS
  // ============================================================

  const pinnedChats =
    chats.filter(
      c =>
        c.pinned &&
        !c.archived
    );

  const otherChats =
    chats.filter(
      c =>
        !c.pinned &&
        !c.archived
    );

  const archivedChats =
    chats.filter(
      c => c.archived
    );

  const totalUnread =
    chats.filter(
      c =>
        !c.archived &&
        c.unread &&
        !c.accountUnavailable
    ).length;

  // ============================================================
  // MENU POSITION
  // ============================================================

  const getMenuPosition = () => {
    if (!contextMenu) {
      return {};
    }

    const menuWidth = 280;
    const menuHeight = 480;
    const padding = 12;

    let x = contextMenu.x;
    let y = contextMenu.y;

    if (
      x + menuWidth / 2 >
      window.innerWidth - padding
    ) {
      x =
        window.innerWidth -
        menuWidth / 2 -
        padding;
    }

    if (
      x - menuWidth / 2 <
      padding
    ) {
      x =
        menuWidth / 2 +
        padding;
    }

    if (
      y - menuHeight <
      padding
    ) {
      return {
        top: `${y + 8}px`,
        left: `${x}px`,
        transform:
          'translateX(-50%)'
      };
    }

    return {
      top: `${y}px`,
      left: `${x}px`,
      transform:
        'translate(-50%, -100%)'
    };
  };

  // ============================================================
  // CHAT ITEM
  // ============================================================

  const ChatItem = ({
    chat
  }) => {
    const isUnavailable =
      chat.accountUnavailable;

    return (
      <div
        onClick={() =>
          handleChatClick(chat)
        }
        onTouchStart={e =>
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
        onMouseDown={e =>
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
          px-3 py-3
          rounded-xl
          transition-all
          duration-150
          cursor-pointer
          select-none
          ${
            isUnavailable
              ? 'opacity-50 cursor-default'
              : 'hover:bg-white/5 active:scale-[0.99]'
          }
        `}
      >
        {/* Avatar */}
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
                src={
                  chat.avatar ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    chat.name || 'U'
                  )}&background=1e1e1e&color=999`
                }
                className="w-14 h-14 rounded-full object-cover bg-gray-800"
                alt=""
              />

              {chat.unread && (
                <div className="absolute bottom-0 right-0 w-4 h-4 bg-blue-500 rounded-full border-2 border-[#09090b]" />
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

        {/* Text */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {chat.favourite &&
              !isUnavailable && (
                <Star
                  size={11}
                  className="text-yellow-500 fill-yellow-500 flex-shrink-0"
                />
              )}

            <h3
              className={`
                text-[15px]
                truncate
                ${
                  chat.unread
                    ? 'font-bold text-white'
                    : 'font-medium text-gray-200'
                }
              `}
            >
              {isUnavailable
                ? 'Account Not Found'
                : chat.name ||
                  'Chat'}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <p
              className={`
                text-[13px]
                truncate
                ${
                  isUnavailable
                    ? 'text-gray-700'
                    : chat.unread
                      ? 'text-gray-300 font-medium'
                      : 'text-gray-500'
                }
              `}
            >
              {isUnavailable
                ? 'Account unavailable'
                : chat.lastMessage
                    ?.text ||
                  'Start a conversation'}
            </p>

            {!isUnavailable && (
              <>
                <span className="text-gray-700">
                  ·
                </span>

                <span className="text-xs text-gray-600 whitespace-nowrap">
                  {chat.lastMessage
                    ?.timestamp
                    ? new Date(
                        chat.lastMessage.timestamp
                      ).toLocaleTimeString(
                        [],
                        {
                          hour: '2-digit',
                          minute: '2-digit'
                        }
                      )
                    : 'Now'}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right status */}
        {!isUnavailable &&
          chat.muted && (
            <BellOff
              size={13}
              className="text-gray-600 flex-shrink-0"
            />
          )}
      </div>
    );
  };

  // ============================================================
  // SEARCH RESULT USER
  // ============================================================

  const UserSearchItem = ({
    user
  }) => (
    <button
      onClick={() =>
        openSearchUser(user)
      }
      className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/5 active:bg-white/10 transition-colors text-left"
    >
      <img
        src={
          user.avatar ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(
            user.name ||
              user.username ||
              'U'
          )}&background=1e1e1e&color=999`
        }
        className="w-12 h-12 rounded-full object-cover bg-gray-800 flex-shrink-0"
        alt=""
      />

      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-white truncate">
          {user.name ||
            user.username ||
            'User'}
        </p>

        {user.username && (
          <p className="text-xs text-gray-500 truncate">
            @{user.username}
          </p>
        )}
      </div>

      <ArrowRight
        size={16}
        className="text-gray-600"
      />
    </button>
  );

  // ============================================================
  // MENU ITEM
  // ============================================================

  const MenuItem = ({
    icon: Icon,
    label,
    onClick,
    danger,
    active,
    activeColor,
    disabled,
    dividerAfter
  }) => (
    <>
      <button
        onClick={onClick}
        disabled={disabled}
        className={`
          w-full flex items-center gap-3
          px-4 py-3
          text-sm transition-colors
          ${
            disabled
              ? 'opacity-30 cursor-not-allowed text-gray-600'
              : danger
                ? 'text-red-400 hover:bg-red-500/10'
                : 'text-white hover:bg-white/5'
          }
        `}
      >
        <Icon
          size={18}
          className={
            disabled
              ? 'text-gray-600'
              : danger
                ? 'text-red-400'
                : active
                  ? activeColor ||
                    'text-blue-500'
                  : 'text-gray-400'
          }
          fill={
            active &&
            !disabled
              ? 'currentColor'
              : 'none'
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

  // ============================================================
  // CONFIRM DIALOG
  // ============================================================

  const ConfirmDialog = () => {
    if (!confirmAction) {
      return null;
    }

    return (
      <div
        className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
        onClick={e => {
          if (
            e.target ===
            e.currentTarget
          ) {
            setConfirmAction(null);
          }
        }}
      >
        <div className="bg-[#1e1e1e] rounded-3xl w-full max-w-sm overflow-hidden border border-white/10 shadow-2xl">
          <div className="p-6 text-center">
            <div
              className={`
                w-14 h-14
                rounded-full
                mx-auto mb-4
                flex items-center
                justify-center
                ${
                  confirmAction.danger
                    ? 'bg-red-500/10 border border-red-500/20'
                    : 'bg-white/5 border border-white/10'
                }
              `}
            >
              {confirmAction.type ===
                'block' && (
                <Ban
                  size={24}
                  className="text-red-500"
                />
              )}

              {confirmAction.type ===
                'report' && (
                <AlertTriangle
                  size={24}
                  className="text-orange-500"
                />
              )}

              {confirmAction.type ===
                'delete' && (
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
              {confirmAction.message}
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
              className="flex-1 py-4 text-sm font-semibold text-red-500 hover:bg-red-500/10 transition-colors"
            >
              {confirmAction.confirmText}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // SEARCH OVERLAY
  // ============================================================

  const SearchResults = () => {
    if (!isSearching) {
      return null;
    }

    const showChats =
      searchQuery.trim().length > 0 &&
      filteredChats.length > 0;

    const showPeople =
      searchQuery.trim().length >= 2 &&
      userResults.length > 0;

    const noResults =
      !searchingUsers &&
      !showChats &&
      !showPeople;

    return (
      <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-[#18181b] border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[65vh] overflow-y-auto">
        {/* People */}
        {showPeople && (
          <div className="p-2">
            <div className="px-3 py-2 text-[10px] font-bold text-gray-500 uppercase tracking-[0.15em]">
              People
            </div>

            {userResults
              .slice(0, 10)
              .map(user => (
                <UserSearchItem
                  key={user.id}
                  user={user}
                />
              ))}
          </div>
        )}

        {/* Chats */}
        {showChats && (
          <div
            className={`
              p-2
              ${
                showPeople
                  ? 'border-t border-white/5'
                  : ''
              }
            `}
          >
            <div className="px-3 py-2 text-[10px] font-bold text-gray-500 uppercase tracking-[0.15em]">
              Chats
            </div>

            {filteredChats
              .slice(0, 8)
              .map(chat => (
                <ChatItem
                  key={chat.id}
                  chat={chat}
                />
              ))}
          </div>
        )}

        {/* Loading */}
        {searchingUsers &&
          userResults.length === 0 && (
            <div className="p-6 flex items-center justify-center gap-2 text-gray-500">
              <Loader2
                size={18}
                className="animate-spin"
              />

              <span className="text-sm">
                Searching...
              </span>
            </div>
          )}

        {/* No results */}
        {noResults && (
          <div className="p-8 text-center">
            <Search
              size={28}
              className="mx-auto mb-3 text-gray-700"
            />

            <p className="text-sm text-gray-400">
              No results found
            </p>

            <p className="text-xs text-gray-600 mt-1">
              Try another name or username
            </p>
          </div>
        )}
      </div>
    );
  };

  // ============================================================
  // SUSPENSION
  // ============================================================

  const suspended =
    restrictions.suspendUntil &&
    new Date(
      restrictions.suspendUntil
    ) > new Date();

  // ============================================================
  // RETURN
  // ============================================================

  return (
    <div className="relative h-[100dvh] w-full max-w-md mx-auto bg-[#09090b] text-white overflow-hidden flex flex-col font-sans">

      {/* ======================================================
          SUSPENSION OVERLAY
      ====================================================== */}

      {(restrictions.isBanned ||
        suspended) && (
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
              ? 'Account Banned'
              : 'Messaging Suspended'}
          </h2>

          <div className="max-w-xs text-gray-400 text-sm mb-8 space-y-2">
            {restrictions.isBanned ? (
              <p>
                Your account has been permanently banned due to repeated violations.
              </p>
            ) : (
              <div>
                <p>
                  You have violated our community guidelines.
                </p>

                <p className="text-gray-500 mt-2 text-xs">
                  Warning Level:{' '}
                  <span className="text-orange-400 font-bold">
                    {restrictions.warningCount}/4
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
                {timeLeftString}
              </div>
            </div>
          )}

          <button
            onClick={() =>
              navigate('/')
            }
            className="px-6 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors"
          >
            Return to Home
          </button>
        </div>
      )}

      {/* ======================================================
          CREATE CHAT
      ====================================================== */}

      {view === 'create' && (
        <div className="flex-1 flex flex-col h-full bg-[#09090b]">
          <div className="px-4 pt-12 pb-4 border-b border-white/5 flex items-center gap-3 bg-[#09090b] flex-shrink-0">
            <button
              onClick={() => {
                setSelectedNewUser(null);
                setView('list');
              }}
              className="p-1"
            >
              <ChevronLeft
                size={24}
              />
            </button>

            <h1 className="text-xl font-bold">
              New Message
            </h1>
          </div>

          {selectedNewUser ? (
            <div className="flex-1 p-6">
              <div className="flex items-center gap-3 bg-[#1e1e1e] rounded-2xl p-4 border border-white/5">
                <img
                  src={
                    selectedNewUser.avatar ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      selectedNewUser.name ||
                        selectedNewUser.username ||
                        'U'
                    )}`
                  }
                  className="w-12 h-12 rounded-full object-cover"
                  alt=""
                />

                <div>
                  <p className="font-semibold">
                    {selectedNewUser.name ||
                      selectedNewUser.username}
                  </p>

                  {selectedNewUser.username && (
                    <p className="text-xs text-gray-500">
                      @{selectedNewUser.username}
                    </p>
                  )}
                </div>
              </div>

              <p className="text-center text-sm text-gray-600 mt-10">
                New conversation
              </p>

              {/* Connect this button to your POST /api/chats
                  endpoint when your backend is ready. */}
              <button
                onClick={() =>
                  navigate(
                    `/viewprofile/${selectedNewUser.id}`
                  )
                }
                className="w-full mt-6 py-3 rounded-xl bg-white text-black font-semibold"
              >
                Continue
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-gray-400">
              <UserPlus
                size={48}
                className="mb-4 opacity-20"
              />

              <p>User selection UI</p>
            </div>
          )}
        </div>
      )}

      {/* ======================================================
          MESSAGE LIST
      ====================================================== */}

      {view === 'list' &&
        !activeChat && (
          <>
            {/* FIXED HEADER */}
            <div className="flex-shrink-0 px-4 pt-12 pb-3 bg-[#09090b] border-b border-white/5 z-30">

              {/* Top row */}
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-2xl font-bold tracking-tight">
                  Messages
                </h1>

                <button
                  onClick={() =>
                    setView('create')
                  }
                  className="p-2 rounded-full hover:bg-white/10 active:scale-95 transition-all"
                  aria-label="New message"
                >
                  <Edit3
                    size={22}
                  />
                </button>
              </div>

              {/* SEARCH */}
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                  size={18}
                />

                <input
                  type="text"
                  placeholder="Search"
                  value={searchQuery}
                  onChange={e =>
                    setSearchQuery(
                      e.target.value
                    )
                  }
                  className="w-full bg-[#1e1e1e] text-gray-200 pl-10 pr-10 py-2.5 rounded-xl border border-transparent focus:border-white/10 focus:outline-none transition-colors placeholder-gray-600"
                />

                {searchQuery && (
                  <button
                    onClick={
                      clearSearch
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-white/10"
                  >
                    {searchingUsers ? (
                      <Loader2
                        size={16}
                        className="text-gray-500 animate-spin"
                      />
                    ) : (
                      <X
                        size={16}
                        className="text-gray-500"
                      />
                    )}
                  </button>
                )}

                <SearchResults />
              </div>
            </div>

            {/* SCROLLABLE CONTENT */}
            <div className="flex-1 overflow-y-auto px-2 pb-4 custom-scroll">

              {/* REQUESTS */}
              <button
                onClick={() =>
                  navigate(
                    '/messagerequest'
                  )
                }
                className="w-full flex items-center justify-between p-3 mt-2 mb-3 rounded-xl hover:bg-white/5 active:bg-white/10 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-[#1e1e1e] flex items-center justify-center">
                    <UserPlus
                      size={19}
                      className="text-white"
                    />
                  </div>

                  <span className="font-semibold text-sm">
                    Message requests
                  </span>
                </div>

                <ChevronLeft
                  size={18}
                  className="rotate-180 text-gray-600"
                />
              </button>

              {/* LOADING */}
              {loading ? (
                <div className="flex justify-center pt-16">
                  <Loader2
                    className="animate-spin text-gray-500"
                    size={28}
                  />
                </div>
              ) : (
                <>
                  {/* PINNED */}
                  {pinnedChats.length >
                    0 && (
                    <div className="mb-2">
                      <div className="px-4 py-2 text-[10px] font-bold text-gray-600 uppercase tracking-[0.15em] flex items-center gap-2">
                        <Pin
                          size={10}
                        />
                        Pinned
                      </div>

                      {pinnedChats.map(
                        chat => (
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

                  {/* MESSAGES */}
                  <div>
                    {otherChats.length >
                      0 && (
                      <div className="px-4 py-2 text-[10px] font-bold text-gray-600 uppercase tracking-[0.15em]">
                        Messages
                      </div>
                    )}

                    {otherChats.map(
                      chat => (
                        <ChatItem
                          key={
                            chat.id
                          }
                          chat={chat}
                        />
                      )
                    )}
                  </div>

                  {/* EMPTY */}
                  {otherChats.length ===
                    0 &&
                    pinnedChats.length ===
                      0 &&
                    archivedChats.length ===
                      0 && (
                      <div className="text-center text-gray-600 mt-20 px-6">
                        <MessageSquare
                          size={42}
                          className="mx-auto mb-4 opacity-20"
                        />

                        <p className="text-sm">
                          No messages yet
                        </p>

                        <button
                          onClick={() =>
                            setView(
                              'create'
                            )
                          }
                          className="mt-4 text-sm text-blue-500 font-semibold"
                        >
                          Start a conversation
                        </button>
                      </div>
                    )}

                  {/* ARCHIVED */}
                  {archivedChats.length >
                    0 && (
                    <div className="mt-5">
                      <button
                        onClick={() =>
                          setShowArchived(
                            !showArchived
                          )
                        }
                        className="w-full flex items-center gap-2 px-4 py-3 text-[10px] font-bold text-gray-600 uppercase tracking-[0.15em]"
                      >
                        <Archive
                          size={12}
                        />

                        Archived

                        <span className="bg-white/5 px-1.5 py-0.5 rounded-full text-[10px]">
                          {
                            archivedChats.length
                          }
                        </span>

                        <ChevronLeft
                          size={14}
                          className={`
                            ml-auto transition-transform
                            ${
                              showArchived
                                ? '-rotate-90'
                                : 'rotate-90'
                            }
                          `}
                        />
                      </button>

                      {showArchived && (
                        <div>
                          {archivedChats.map(
                            chat => (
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
          ACTIVE CHAT
      ====================================================== */}

      {activeChat && (
        <ChatModule
          chatId={activeChat.id}
          chatName={
            activeChat.name ||
            'Chat'
          }
          chatAvatar={
            activeChat.avatar ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(
              activeChat.name ||
                'Chat'
            )}`
          }
          chatType={
            activeChat.type ||
            'private'
          }
          onBack={() =>
            setActiveChat(null)
          }
        />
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
              style={getMenuPosition()}
              onClick={e =>
                e.stopPropagation()
              }
            >
              {/* Header */}
              <div className="px-4 py-3 border-b border-white/10 flex items-center gap-3">
                <img
                  src={
                    contextMenu.chat
                      .avatar ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      contextMenu.chat
                        .name ||
                        'U'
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
                    {
                      contextMenu
                        .chat
                        .lastMessage
                        ?.text
                    }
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
                    contextMenu
                      .chat
                      .pinned
                      ? 'Unpin Chat'
                      : 'Pin Chat'
                  }
                  onClick={() =>
                    togglePin(
                      contextMenu
                        .chat
                        .id
                    )
                  }
                  active={
                    contextMenu
                      .chat
                      .pinned
                  }
                  activeColor="text-blue-500"
                />

                <MenuItem
                  icon={Star}
                  label={
                    contextMenu
                      .chat
                      .favourite
                      ? 'Unfavourite Chat'
                      : 'Favourite Chat'
                  }
                  onClick={() =>
                    toggleFavourite(
                      contextMenu
                        .chat
                        .id
                    )
                  }
                  active={
                    contextMenu
                      .chat
                      .favourite
                  }
                  activeColor="text-yellow-500"
                />

                <MenuItem
                  icon={BellOff}
                  label={
                    contextMenu
                      .chat
                      .muted
                      ? 'Unmute Notifications'
                      : 'Mute Notifications'
                  }
                  onClick={() =>
                    toggleMute(
                      contextMenu
                        .chat
                        .id
                    )
                  }
                  active={
                    contextMenu
                      .chat
                      .muted
                  }
                  activeColor="text-purple-500"
                />

                <MenuItem
                  icon={Archive}
                  label={
                    contextMenu
                      .chat
                      .archived
                      ? 'Unarchive Chat'
                      : 'Archive Chat'
                  }
                  onClick={() =>
                    toggleArchive(
                      contextMenu
                        .chat
                        .id
                    )
                  }
                  active={
                    contextMenu
                      .chat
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
                    contextMenu
                      .chat
                      .unread
                      ? CheckCheck
                      : Check
                  }
                  label={
                    contextMenu
                      .chat
                      .unread
                      ? 'Mark as Read'
                      : 'Mark as Unread'
                  }
                  onClick={() =>
                    contextMenu
                      .chat
                      .unread
                      ? markAsRead(
                          contextMenu
                            .chat
                            .id
                        )
                      : toggleUnread(
                          contextMenu
                            .chat
                            .id
                        )
                  }
                  active={
                    contextMenu
                      .chat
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
          CONFIRM DIALOG
      ====================================================== */}

      <ConfirmDialog />

      {/* ======================================================
          BOTTOM NAV
      ====================================================== */}

      {!activeChat &&
        view === 'list' && (
          <div className="flex-shrink-0 h-16 bg-[#09090b]/95 backdrop-blur-lg border-t border-white/5 flex justify-around items-center px-2 z-30">
            <NavButton
              icon={HomeIcon}
              label="Home"
              active={false}
              onClick={() =>
                navigate('/')
              }
            />

            <NavButton
              icon={Search}
              label="Search"
              active={false}
              onClick={() =>
                navigate('/explore')
              }
            />

            <NavButton
              icon={MessageSquare}
              label="Chats"
              active
              onClick={() => {
                setView('list');
                setActiveChat(null);
              }}
              badge={
                totalUnread ||
                null
              }
            />

            <NavButton
              icon={Grid3x3}
              label="Reels"
              active={false}
              onClick={() =>
                navigate('/reels')
              }
            />

            <div
              className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 border-2 border-[#09090b] -mt-6 cursor-pointer hover:scale-110 transition-transform"
              onClick={() =>
                navigate('/profile')
              }
            />
          </div>
        )}

      {/* ======================================================
          ANIMATIONS
      ====================================================== */}

      <style>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .custom-scroll {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }

        .custom-scroll::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
}

// ============================================================
// HOME ICON
// ============================================================

const HomeIcon = ({
  size = 24,
  strokeWidth = 2
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 10.5L12 3l9 7.5" />
    <path d="M5 9.5V21h14V9.5" />
    <path d="M9 21v-6h6v6" />
  </svg>
);

// ============================================================
// BOTTOM NAV BUTTON
// ============================================================

const NavButton = ({
  icon: Icon,
  label,
  active,
  onClick,
  badge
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
          ? 'text-white'
          : 'text-gray-500 hover:text-gray-300'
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
            ? '9+'
            : badge}
        </span>
      )}
    </div>

    <span className="text-[10px] font-medium">
      {label}
    </span>
  </button>
);
