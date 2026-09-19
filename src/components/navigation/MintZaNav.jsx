import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  Compass,
  Play,
  Music,
  Radio,
  MessageCircle,
  User,
  Gamepad2,
  ShoppingBag,
  Crown,
  Heart,
  Settings,
  Bell,
  Library,
  X,
  Menu,
  Plus,
  Upload,
  ChevronRight,
} from "lucide-react";

const PAGE_GROUPS = [
  {
    title: "Main",
    items: [
      {
        label: "Home",
        description: "Your personalised feed",
        icon: Home,
        path: "/",
      },
      {
        label: "Explore",
        description: "Discover new content",
        icon: Compass,
        path: "/explore",
      },
      {
        label: "Shorts",
        description: "Quick videos",
        icon: Play,
        path: "/shorts",
      },
      {
        label: "Music",
        description: "Listen & discover",
        icon: Music,
        path: "/music",
      },
      {
        label: "Live",
        description: "Watch live creators",
        icon: Radio,
        path: "/lives",
      },
    ],
  },

  {
    title: "You",
    items: [
      {
        label: "Messages",
        description: "Chat with friends",
        icon: MessageCircle,
        path: "/messages",
      },
      {
        label: "Notifications",
        description: "See what's happening",
        icon: Bell,
        path: "/notifications",
      },
      {
        label: "Profile",
        description: "Your MintZa profile",
        icon: User,
        path: "/myprofile",
      },
      {
        label: "Library",
        description: "Saved content",
        icon: Library,
        path: "/library",
      },
    ],
  },

  {
    title: "More MintZa",
    items: [
      {
        label: "Games",
        description: "Play MintZa games",
        icon: Gamepad2,
        path: "/games",
      },
      {
        label: "Shop",
        description: "Explore the marketplace",
        icon: ShoppingBag,
        path: "/shop",
      },
      {
        label: "Premium",
        description: "Unlock more features",
        icon: Crown,
        path: "/premium",
      },
      {
        label: "Faith",
        description: "Faith & devotionals",
        icon: Heart,
        path: "/faith",
      },
    ],
  },
];

const CREATE_ITEMS = [
  {
    label: "Upload Video",
    icon: Upload,
    path: "/uploadv",
  },
  {
    label: "Create Short",
    icon: Play,
    path: "/uploads",
  },
  {
    label: "Upload Music",
    icon: Music,
    path: "/uploadm",
  },
  {
    label: "Go Live",
    icon: Radio,
    path: "/start",
  },
];

export default function MintZaNav() {
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const menuRef = useRef(null);

  /* ============================================================
     CLOSE MENU WHEN CLICKING OUTSIDE
  ============================================================ */

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setOpen(false);
        setCreateOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  /* ============================================================
     CLOSE WITH ESC
  ============================================================ */

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        setCreateOpen(false);
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, []);

  /* ============================================================
     NAVIGATION
  ============================================================ */

  const goTo = (path) => {
    setOpen(false);
    setCreateOpen(false);
    navigate(path);
  };

  const isActive = (path) => {
    if (path === "/") {
      return location.pathname === "/";
    }

    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* ========================================================
          FLOATING MENU BUTTON
      ======================================================== */}

      <div
        ref={menuRef}
        className="
          fixed
          bottom-5
          left-5
          z-[9998]
          md:bottom-6
          md:left-6
        "
      >
        <button
          type="button"
          onClick={() => {
            setOpen((value) => !value);
            setCreateOpen(false);
          }}
          aria-label="Open MintZa navigation"
          aria-expanded={open}
          className="
            group
            flex
            items-center
            gap-2
            rounded-2xl
            border
            border-white/10
            bg-[#11141c]/95
            px-4
            py-3
            text-white
            shadow-[0_10px_40px_rgba(0,0,0,.45)]
            backdrop-blur-xl
            transition-all
            duration-200
            hover:-translate-y-1
            hover:border-cyan-300/30
            hover:bg-[#171b25]
            active:scale-95
          "
        >
          <span
            className="
              flex
              h-8
              w-8
              items-center
              justify-center
              rounded-xl
              bg-cyan-300/10
              text-cyan-300
            "
          >
            {open ? (
              <X size={19} />
            ) : (
              <Menu size={19} />
            )}
          </span>

          <span className="hidden text-sm font-bold sm:block">
            MintZa
          </span>
        </button>

        {/* ======================================================
            MENU PANEL
        ====================================================== */}

        {open && (
          <div
            className="
              absolute
              bottom-[calc(100%+12px)]
              left-0
              w-[330px]
              max-w-[calc(100vw-32px)]
              overflow-hidden
              rounded-3xl
              border
              border-white/10
              bg-[#0d1017]/98
              shadow-[0_25px_80px_rgba(0,0,0,.55)]
              backdrop-blur-2xl
              animate-[mintzaMenuIn_.18s_ease-out]
            "
          >
            {/* ==================================================
                HEADER
            ================================================== */}

            <div
              className="
                flex
                items-center
                justify-between
                border-b
                border-white/[0.07]
                px-5
                py-4
              "
            >
              <div>
                <p className="text-lg font-black text-white">
                  MintZa
                </p>

                <p className="text-xs text-gray-500">
                  Where would you like to go?
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="
                  flex
                  h-8
                  w-8
                  items-center
                  justify-center
                  rounded-full
                  text-gray-500
                  transition
                  hover:bg-white/10
                  hover:text-white
                "
              >
                <X size={17} />
              </button>
            </div>

            {/* ==================================================
                PAGE GROUPS
            ================================================== */}

            <div
              className="
                max-h-[65vh]
                overflow-y-auto
                p-3
              "
            >
              {PAGE_GROUPS.map((group) => (
                <div
                  key={group.title}
                  className="mb-4 last:mb-1"
                >
                  <p
                    className="
                      px-3
                      pb-2
                      text-[10px]
                      font-bold
                      uppercase
                      tracking-[0.18em]
                      text-gray-600
                    "
                  >
                    {group.title}
                  </p>

                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.path);

                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => goTo(item.path)}
                          className={`
                            group/item
                            flex
                            w-full
                            items-center
                            gap-3
                            rounded-2xl
                            px-3
                            py-3
                            text-left
                            transition-all
                            ${
                              active
                                ? "bg-cyan-300/10"
                                : "hover:bg-white/[0.055]"
                            }
                          `}
                        >
                          <span
                            className={`
                              flex
                              h-10
                              w-10
                              shrink-0
                              items-center
                              justify-center
                              rounded-xl
                              transition
                              ${
                                active
                                  ? "bg-cyan-300/15 text-cyan-300"
                                  : "bg-white/[0.045] text-gray-400 group-hover/item:text-white"
                              }
                            `}
                          >
                            <Icon size={19} />
                          </span>

                          <span className="min-w-0 flex-1">
                            <span
                              className={`
                                block
                                text-sm
                                font-semibold
                                ${
                                  active
                                    ? "text-cyan-300"
                                    : "text-gray-200"
                                }
                              `}
                            >
                              {item.label}
                            </span>

                            <span className="block truncate text-[11px] text-gray-600">
                              {item.description}
                            </span>
                          </span>

                          <ChevronRight
                            size={16}
                            className="
                              text-gray-700
                              transition
                              group-hover/item:translate-x-0.5
                              group-hover/item:text-gray-400
                            "
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* ==================================================
                  CREATE
              ================================================== */}

              <div className="border-t border-white/[0.07] pt-3">
                <button
                  type="button"
                  onClick={() =>
                    setCreateOpen((value) => !value)
                  }
                  className="
                    flex
                    w-full
                    items-center
                    gap-3
                    rounded-2xl
                    bg-white/[0.035]
                    px-3
                    py-3
                    text-left
                    transition
                    hover:bg-white/[0.07]
                  "
                >
                  <span
                    className="
                      flex
                      h-10
                      w-10
                      items-center
                      justify-center
                      rounded-xl
                      bg-white
                      text-black
                    "
                  >
                    <Plus size={20} />
                  </span>

                  <span className="flex-1">
                    <span className="block text-sm font-bold text-white">
                      Create
                    </span>

                    <span className="block text-[11px] text-gray-600">
                      Share something with MintZa
                    </span>
                  </span>

                  <ChevronRight
                    size={16}
                    className={`
                      text-gray-500
                      transition-transform
                      ${
                        createOpen
                          ? "rotate-90"
                          : ""
                      }
                    `}
                  />
                </button>

                {/* CREATE OPTIONS */}

                {createOpen && (
                  <div
                    className="
                      mt-2
                      grid
                      grid-cols-2
                      gap-2
                      rounded-2xl
                      bg-black/20
                      p-2
                    "
                  >
                    {CREATE_ITEMS.map((item) => {
                      const Icon = item.icon;

                      return (
                        <button
                          key={item.path}
                          type="button"
                          onClick={() => goTo(item.path)}
                          className="
                            flex
                            items-center
                            gap-2
                            rounded-xl
                            border
                            border-white/[0.05]
                            bg-white/[0.025]
                            p-3
                            text-left
                            transition
                            hover:bg-white/[0.07]
                            active:scale-95
                          "
                        >
                          <Icon
                            size={17}
                            className="text-cyan-300"
                          />

                          <span className="text-[11px] font-semibold text-gray-300">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================
          ANIMATION
      ======================================================== */}

      <style>{`
        @keyframes mintzaMenuIn {
          from {
            opacity: 0;
            transform: translateY(8px) scale(.97);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </>
  );
}
