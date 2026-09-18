import React, { useEffect, useRef, useState } from "react";
import {
  Heart,
  Droplets,
  Wind,
  Eye,
  X,
  Check,
  Play,
  Coffee,
} from "lucide-react";

const BREAK_OPTIONS = [
  { seconds: 5, label: "5 sec" },
  { seconds: 30, label: "30 sec" },
  { seconds: 60, label: "1 min" },
];

export default function WellnessCharacter() {
  const [open, setOpen] = useState(true);
  const [screen, setScreen] = useState("intro");
  const [duration, setDuration] = useState(30);
  const [remaining, setRemaining] = useState(30);

  const endTimeRef = useRef(null);

  /*
   * Reliable countdown.
   *
   * Instead of decreasing the timer based purely on
   * animation frames, we calculate the actual remaining
   * time. This prevents the countdown drifting or glitching
   * when the browser throttles the tab.
   */
  useEffect(() => {
    if (screen !== "break") return;

    endTimeRef.current = Date.now() + remaining * 1000;

    const interval = window.setInterval(() => {
      const msLeft = endTimeRef.current - Date.now();
      const secondsLeft = Math.max(0, Math.ceil(msLeft / 1000));

      setRemaining(secondsLeft);

      if (secondsLeft <= 0) {
        window.clearInterval(interval);
        setScreen("complete");
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [screen]);

  const startBreak = () => {
    setRemaining(duration);
    endTimeRef.current = Date.now() + duration * 1000;
    setScreen("break");
  };

  const close = () => {
    setOpen(false);
  };

  const chooseDuration = (seconds) => {
    setDuration(seconds);
    setRemaining(seconds);
  };

  const backToIntro = () => {
    setRemaining(duration);
    setScreen("intro");
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-[#07090f] text-white">
      {/* Calm background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/[0.06] blur-[100px]" />

        <div className="absolute -left-32 top-20 h-64 w-64 rounded-full bg-blue-500/[0.06] blur-[90px]" />

        <div className="absolute -right-32 bottom-20 h-72 w-72 rounded-full bg-purple-500/[0.06] blur-[100px]" />
      </div>

      {/* Close */}
      <button
        type="button"
        onClick={close}
        aria-label="Close break reminder"
        className="
          absolute right-4 top-4 z-20
          flex h-11 w-11 items-center justify-center
          rounded-full
          border border-white/10
          bg-white/5
          text-gray-400
          transition
          hover:bg-white/10
          hover:text-white
          active:scale-95
        "
      >
        <X size={20} />
      </button>

      <div className="relative flex min-h-[100dvh] items-center justify-center overflow-y-auto px-5 py-16">
        <div className="w-full max-w-md text-center">

          {/* CHARACTER */}
          <div className="mb-8 flex justify-center">
            <Character screen={screen} />
          </div>

          {/* INTRO */}
          {screen === "intro" && (
            <IntroScreen
              duration={duration}
              chooseDuration={chooseDuration}
              startBreak={startBreak}
              close={close}
            />
          )}

          {/* BREAK */}
          {screen === "break" && (
            <BreakScreen
              remaining={remaining}
              duration={duration}
            />
          )}

          {/* COMPLETE */}
          {screen === "complete" && (
            <CompleteScreen
              backToIntro={backToIntro}
              close={close}
            />
          )}
        </div>
      </div>

      <p className="absolute bottom-4 left-0 right-0 text-center text-[11px] text-gray-600">
        A small break when you need one.
      </p>
    </div>
  );
}

/* ============================================================
   INTRO
============================================================ */

function IntroScreen({
  duration,
  chooseDuration,
  startBreak,
  close,
}) {
  return (
    <div className="animate-[fadeIn_.35s_ease-out]">
      <div
        className="
          mx-auto mb-4
          inline-flex items-center gap-2
          rounded-full
          border border-cyan-300/10
          bg-cyan-300/[0.06]
          px-3 py-1.5
          text-[11px] font-semibold uppercase tracking-wider
          text-cyan-300
        "
      >
        <Heart size={14} fill="currentColor" />
        Quick reset
      </div>

      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Fancy a little break?
      </h1>

      <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-gray-400 sm:text-base">
        You've been here for a while. Taking a short pause can
        be a nice way to reset.
      </p>

      {/* Suggestions */}
      <div className="mt-7 grid grid-cols-3 gap-2">
        <Tip
          icon={Droplets}
          title="Water"
          text="Have a sip"
        />

        <Tip
          icon={Eye}
          title="Eyes"
          text="Look away"
        />

        <Tip
          icon={Wind}
          title="Breathe"
          text="Slow down"
        />
      </div>

      {/* Duration */}
      <div className="mt-7">
        <p className="mb-3 text-xs font-medium text-gray-500">
          How long would you like?
        </p>

        <div className="grid grid-cols-3 gap-2">
          {BREAK_OPTIONS.map((option) => {
            const selected = duration === option.seconds;

            return (
              <button
                key={option.seconds}
                type="button"
                onClick={() => chooseDuration(option.seconds)}
                className={`
                  rounded-xl
                  border px-3 py-3
                  text-sm font-semibold
                  transition
                  active:scale-[0.98]
                  ${
                    selected
                      ? "border-cyan-300/30 bg-cyan-300/10 text-cyan-200"
                      : "border-white/10 bg-white/[0.035] text-gray-400 hover:bg-white/[0.07] hover:text-white"
                  }
                `}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Start */}
      <button
        type="button"
        onClick={startBreak}
        className="
          mt-5 flex w-full items-center justify-center gap-2
          rounded-2xl
          bg-white
          px-6 py-4
          font-bold text-black
          transition
          hover:bg-gray-100
          active:scale-[0.98]
        "
      >
        <Play size={17} fill="currentColor" />
        Start my break
      </button>

      {/* Skip */}
      <button
        type="button"
        onClick={close}
        className="
          mt-4 text-sm
          text-gray-500
          transition
          hover:text-gray-300
        "
      >
        Not right now
      </button>
    </div>
  );
}

/* ============================================================
   BREAK SCREEN
============================================================ */

function BreakScreen({ remaining, duration }) {
  const progress =
    duration > 0
      ? ((duration - remaining) / duration) * 100
      : 0;

  return (
    <div className="animate-[fadeIn_.35s_ease-out]">
      <div
        className="
          mx-auto mb-4
          inline-flex items-center gap-2
          text-sm font-semibold
          text-cyan-300
        "
      >
        <Wind size={17} />
        Take it easy
      </div>

      <h1 className="text-3xl font-bold sm:text-4xl">
        Time to reset.
      </h1>

      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-gray-400">
        Put your screen down if you can.
        Take a slow breath and let your eyes relax.
      </p>

      {/* Timer */}
      <div className="relative mx-auto mt-8 h-48 w-48">
        <svg
          className="h-full w-full -rotate-90"
          viewBox="0 0 200 200"
        >
          <circle
            cx="100"
            cy="100"
            r="82"
            fill="none"
            stroke="rgba(255,255,255,.08)"
            strokeWidth="7"
          />

          <circle
            cx="100"
            cy="100"
            r="82"
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 82}
            strokeDashoffset={
              2 * Math.PI * 82 * (1 - progress / 100)
            }
            className="
              text-cyan-400
              transition-[stroke-dashoffset]
              duration-200
              ease-linear
            "
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-6xl font-bold tabular-nums">
            {remaining}
          </span>

          <span className="mt-1 text-[10px] uppercase tracking-[0.25em] text-gray-500">
            seconds
          </span>
        </div>
      </div>

      {/* Simple breathing circle */}
      <div className="mt-7 flex items-center justify-center gap-3 text-sm text-gray-400">
        <div className="h-2 w-2 rounded-full bg-cyan-300" />
        <span>Slow breath in</span>
        <div className="h-2 w-2 rounded-full bg-purple-300" />
        <span>Slow breath out</span>
      </div>

      <p className="mt-7 text-xs text-gray-600">
        Your break will finish automatically.
      </p>
    </div>
  );
}

/* ============================================================
   COMPLETE
============================================================ */

function CompleteScreen({ backToIntro, close }) {
  return (
    <div className="animate-[fadeIn_.4s_ease-out]">
      <div
        className="
          mx-auto mb-5
          flex h-14 w-14
          items-center justify-center
          rounded-full
          border border-emerald-300/20
          bg-emerald-300/10
          text-emerald-300
        "
      >
        <Check size={26} />
      </div>

      <div
        className="
          mx-auto mb-4
          inline-flex items-center gap-2
          rounded-full
          border border-emerald-300/10
          bg-emerald-300/[0.06]
          px-3 py-1.5
          text-[11px] font-semibold uppercase tracking-wider
          text-emerald-300
        "
      >
        <Heart size={14} fill="currentColor" />
        Break complete
      </div>

      <h1 className="text-3xl font-bold sm:text-4xl">
        Nice reset. 💙
      </h1>

      <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-gray-400 sm:text-base">
        That's it. You can carry on whenever you're ready.
        Remember to take another break if you need one.
      </p>

      <button
        type="button"
        onClick={close}
        className="
          mt-7 w-full
          rounded-2xl
          bg-white
          px-6 py-4
          font-bold text-black
          transition
          hover:bg-gray-100
          active:scale-[0.98]
        "
      >
        Continue
      </button>

      <button
        type="button"
        onClick={backToIntro}
        className="
          mt-4
          text-sm text-gray-500
          transition
          hover:text-white
        "
      >
        Take another break
      </button>
    </div>
  );
}

/* ============================================================
   CHARACTER
============================================================ */

function Character({ screen }) {
  const breathing = screen === "break";
  const complete = screen === "complete";

  return (
    <div className="relative">
      {/* Glow */}
      <div
        className={`
          absolute inset-[-20px]
          rounded-full blur-3xl
          transition-all duration-700
          ${
            complete
              ? "bg-emerald-400/15"
              : "bg-cyan-400/15"
          }
        `}
      />

      {/* Character */}
      <div
        className={`
          relative
          flex h-40 w-40 items-center justify-center
          rounded-full
          bg-gradient-to-br
          from-blue-400
          via-cyan-400
          to-purple-500
          shadow-2xl
          sm:h-44 sm:w-44
          ${
            breathing
              ? "animate-[breathe_4s_ease-in-out_infinite]"
              : "animate-[float_4s_ease-in-out_infinite]"
          }
        `}
      >
        {/* Face */}
        <div
          className="
            relative
            flex h-32 w-32
            flex-col items-center justify-center
            rounded-full
            bg-[#e5f9fd]
            sm:h-36 sm:w-36
          "
        >
          {/* Hair */}
          <div
            className="
              absolute -top-1 left-4 right-4
              h-12
              rounded-t-full
              rounded-b-[45%]
              bg-[#25253a]
            "
          />

          {/* Eyes */}
          <div className="mt-4 flex gap-7">
            <span className="h-4 w-3 rounded-full bg-[#171725]" />
            <span className="h-4 w-3 rounded-full bg-[#171725]" />
          </div>

          {/* Cheeks */}
          <span className="absolute left-4 top-[59%] h-2.5 w-6 rounded-full bg-pink-300/50" />
          <span className="absolute right-4 top-[59%] h-2.5 w-6 rounded-full bg-pink-300/50" />

          {/* Smile */}
          <div
            className={`
              mt-3 h-4 w-8
              rounded-b-full border-b-3
              ${
                complete
                  ? "border-emerald-500"
                  : "border-[#25253a]"
              }
            `}
          />

          <Heart
            size={17}
            fill="currentColor"
            className="
              absolute bottom-4 right-0
              text-pink-400
              animate-[heart_2s_ease-in-out_infinite]
            "
          />
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   TIP
============================================================ */

function Tip({ icon: Icon, title, text }) {
  return (
    <div
      className="
        rounded-2xl
        border border-white/[0.08]
        bg-white/[0.035]
        px-2 py-3
      "
    >
      <Icon
        size={20}
        className="mx-auto mb-2 text-cyan-300"
      />

      <p className="text-xs font-semibold text-white">
        {title}
      </p>

      <p className="mt-1 text-[10px] text-gray-500">
        {text}
      </p>
    </div>
  );
}

/* ============================================================
   ANIMATIONS
============================================================ */

const animationStyles = `
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(8px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes float {
    0%, 100% {
      transform: translateY(0);
    }

    50% {
      transform: translateY(-6px);
    }
  }

  @keyframes breathe {
    0%, 100% {
      transform: scale(.97);
    }

    50% {
      transform: scale(1.03);
    }
  }

  @keyframes heart {
    0%, 100% {
      transform: scale(1);
    }

    50% {
      transform: scale(1.12);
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
`;

// Inject animation styles once.
if (typeof document !== "undefined") {
  const STYLE_ID = "mintza-wellness-styles";

  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = animationStyles;
    document.head.appendChild(style);
  }
}
