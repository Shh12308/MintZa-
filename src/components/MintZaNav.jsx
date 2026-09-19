import React, { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  Compass,
  Plus,
  MessageCircle,
  User,
  Trophy,
  Users,
  X,
  Video,
  Image,
  Music,
  Radio,
  PenLine,
} from "lucide-react";

const MAIN_PAGES = [
  {
    path: "/",
    label: "Home",
    icon: Home,
  },
  {
    path: "/explore",
    label: "Discover",
    icon: Compass,
  },
  {
    path: "/messages",
    label: "Messages",
    icon: MessageCircle,
  },
  {
    path: "/myprofile",
    label: "Profile",
    icon: User,
  },
];

const CREATE_OPTIONS = [
  {
    label: "Video",
    icon: Video,
    path: "/uploadv",
  },
  {
    label: "Short",
    icon: Video,
    path: "/uploads",
  },
  {
    label: "Photo",
    icon: Image,
    path: "/create",
  },
  {
    label: "Music",
    icon: Music,
    path: "/uploadm",
  },
  {
    label: "Go Live",
    icon: Radio,
    path: "/start",
  },
  {
    label: "Quest",
    icon: Trophy,
    path: "/quests",
  },
];

export default function MintZaNav() {
  const navigate = useNavigate();
  const location = useLocation();

  const [createOpen, setCreateOpen] = useState(false);

  const isActive = (path) => {
    if (path === "/") {
      return location.pathname === "/";
    }

    return location.pathname.startsWith(path);
  };

  const openCreate = () => {
    setCreateOpen(true);
  };

  const closeCreate = () => {
    setCreateOpen(false);
  };

  const goTo = (path) => {
    setCreateOpen(false);
    navigate(path);
  };

  return (
    <>
      {/* =====================================================
          MOBILE BOTTOM NAV
      ====================================================== */}

      <nav
        className="
          fixed bottom-0 left-0 right-0 z-[9000]
          border-t border-white/[0.08]
          bg-[#080a10]/95
          backdrop-blur-2xl
          md:hidden
        "
      >
        <div
          className="
            mx-auto
            flex h-[68px]
            max-w-xl
            items-center
            justify-around
            px-3
          "
        >
          {/* Home */}
          <NavItem
            icon={Home}
            label="Home"
            active={isActive("/")}
            onClick={() => navigate("/")}
          />

          {/* Discover */}
          <NavItem
            icon={Compass}
            label="Discover"
            active={isActive("/explore")}
            onClick={() => navigate("/explore")}
          />

          {/* CREATE */}
          <button
            type="button"
            onClick={openCreate}
            aria-label="Create"
            className="
              relative
              flex h-12 w-12
              items-center justify-center
              rounded-2xl
              bg-white
              text-black
              shadow-[0_6px_25px_rgba(255,255,255,.12)]
              transition
              hover:scale-105
              active:scale-95
            "
          >
            <Plus
              size={25}
              strokeWidth={2.5}
              className={`
                transition-transform duration-200
                ${createOpen ? "rotate-45" : ""}
              `}
            />
          </button>

          {/* Messages */}
          <NavItem
            icon={MessageCircle}
            label="Messages"
            active={isActive("/messages")}
            onClick={() => navigate("/messages")}
          />

          {/* Profile */}
          <NavItem
            icon={User}
            label="Profile"
            active={isActive("/myprofile")}
            onClick={() => navigate("/myprofile")}
          />
        </div>
      </nav>

      {/* =====================================================
          DESKTOP NAV
      ====================================================== */}

      <aside
        className="
          fixed left-0 top-0 bottom-0 z-[9000]
          hidden w-[82px]
          flex-col items-center
          border-r border-white/[0.07]
          bg-[#080a10]/95
          py-5
          backdrop-blur-2xl
          md:flex
          lg:w-[230px]
          lg:items-stretch
          lg:px-3
        "
      >
        {/* Logo */}
        <button
          type="button"
          onClick={() => navigate("/")}
          className="
            mb-8
            flex items-center justify-center
            lg:justify-start
            lg:px-3
          "
        >
          <span
            className="
              text-xl font-black
              tracking-tight
              text-white
            "
          >
            <span className="text-cyan-300">M</span>
            <span className="hidden lg:inline">intZa</span>
          </span>
        </button>

        {/* Navigation */}
        <div className="flex flex-1 flex-col gap-2">
          {MAIN_PAGES.slice(0, 2).map((item) => (
            <DesktopNavItem
              key={item.path}
              {...item}
              active={isActive(item.path)}
              onClick={() => navigate(item.path)}
            />
          ))}

          {/* Create */}
          <button
            type="button"
            onClick={openCreate}
            className="
              group
              flex items-center
              justify-center
              gap-3
              rounded-xl
              px-3 py-3
              text-gray-400
              transition
              hover:bg-white/[0.06]
              hover:text-white
              lg:justify-start
            "
          >
            <span
              className="
                flex h-9 w-9
                shrink-0
                items-center justify-center
                rounded-xl
                bg-white
                text-black
              "
            >
              <Plus size={19} />
            </span>

            <span className="hidden text-sm font-semibold lg:block">
              Create
            </span>
          </button>

          {/* Quests */}
          <DesktopNavItem
            path="/quests"
            label="Quests"
            icon={Trophy}
            active={isActive("/quests")}
            onClick={() => navigate("/quests")}
          />

          {/* Circles */}
          <DesktopNavItem
            path="/circles"
            label="Circles"
            icon={Users}
            active={isActive("/circles")}
            onClick={() => navigate("/circles")}
          />

          {/* Music */}
          <DesktopNavItem
            path="/music"
            label="Music"
            icon={Music}
            active={isActive("/music")}
            onClick={() => navigate("/music")}
          />

          {/* Live */}
          <DesktopNavItem
            path="/lives"
            label="Live"
            icon={Radio}
            active={isActive("/lives")}
            onClick={() => navigate("/lives")}
          />
        </div>

        {/* Bottom */}
        <div className="mt-auto">
          <DesktopNavItem
            path="/messages"
            label="Messages"
            icon={MessageCircle}
            active={isActive("/messages")}
            onClick={() => navigate("/messages")}
          />

          <DesktopNavItem
            path="/myprofile"
            label="Profile"
            icon={User}
            active={isActive("/myprofile")}
            onClick={() => navigate("/myprofile")}
          />
        </div>
      </aside>

      {/* =====================================================
          CREATE SHEET
      ====================================================== */}

      {createOpen && (
        <div
          className="
            fixed inset-0 z-[10000]
            flex items-end justify-center
            bg-black/60
            p-4
            backdrop-blur-sm
            md:items-center
          "
          onClick={closeCreate}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="
              w-full max-w-md
              rounded-3xl
              border border-white/[0.1]
              bg-[#10131b]
              p-5
              shadow-2xl
              animate-[navSheet_.2s_ease-out]
            "
          >
            {/* Header */}
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Create
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Make something for MintZa
                </p>
              </div>

              <button
                type="button"
                onClick={closeCreate}
                className="
                  flex h-9 w-9
                  items-center justify-center
                  rounded-full
                  bg-white/5
                  text-gray-400
                  transition
                  hover:bg-white/10
                  hover:text-white
                "
              >
                <X size={18} />
              </button>
            </div>

            {/* Options */}
            <div className="grid grid-cols-3 gap-3">
              {CREATE_OPTIONS.map((option) => {
                const Icon = option.icon;

                return (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => goTo(option.path)}
                    className="
                      group
                      flex flex-col
                      items-center
                      justify-center
                      gap-2
                      rounded-2xl
                      border border-white/[0.07]
                      bg-white/[0.035]
                      p-4
                      transition
                      hover:-translate-y-1
                      hover:bg-white/[0.07]
                      hover:border-cyan-300/20
                      active:scale-95
                    "
                  >
                    <span
                      className="
                        flex h-11 w-11
                        items-center justify-center
                        rounded-xl
                        bg-cyan-300/10
                        text-cyan-300
                        transition
                        group-hover:bg-cyan-300/15
                      "
                    >
                      <Icon size={20} />
                    </span>

                    <span className="text-xs font-semibold text-gray-300">
                      {option.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes navSheet {
          from {
            opacity: 0;
            transform: translateY(20px) scale(.98);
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

/* ============================================================
   MOBILE ITEM
============================================================ */

function NavItem({
  icon: Icon,
  label,
  active,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="
        flex min-w-[50px]
        flex-col items-center
        justify-center
        gap-1
        py-1
      "
    >
      <span
        className={`
          transition
          ${
            active
              ? "text-cyan-300"
              : "text-gray-500"
          }
        `}
      >
        <Icon
          size={21}
          strokeWidth={active ? 2.5 : 1.8}
        />
      </span>

      <span
        className={`
          text-[9px] font-medium
          ${
            active
              ? "text-cyan-300"
              : "text-gray-600"
          }
        `}
      >
        {label}
      </span>
    </button>
  );
}

/* ============================================================
   DESKTOP ITEM
============================================================ */

function DesktopNavItem({
  icon: Icon,
  label,
  active,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        flex items-center
        justify-center
        gap-3
        rounded-xl
        px-3 py-3
        transition
        lg:justify-start
        ${
          active
            ? "bg-cyan-300/10 text-cyan-300"
            : "text-gray-500 hover:bg-white/[0.05] hover:text-white"
        }
      `}
    >
      <Icon
        size={20}
        strokeWidth={active ? 2.4 : 1.8}
      />

      <span className="hidden text-sm font-semibold lg:block">
        {label}
      </span>
    </button>
  );
}
