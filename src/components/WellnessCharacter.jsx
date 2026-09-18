import React, { useEffect, useMemo, useState } from "react";
import {
  Heart,
  Droplets,
  Coffee,
  Wind,
  Sparkles,
  X,
  Check,
  RotateCcw,
  ArrowUp,
  Eye,
  Waves,
} from "lucide-react";

const BREAK_DURATION = 5;

export default function WellnessCharacter() {
  const [visible, setVisible] = useState(true);
  const [seconds, setSeconds] = useState(BREAK_DURATION);
  const [phase, setPhase] = useState("message");

  const progress = useMemo(
    () => ((BREAK_DURATION - seconds) / BREAK_DURATION) * 100,
    [seconds]
  );

  useEffect(() => {
    if (!visible || phase !== "timer") return;

    if (seconds <= 0) {
      setPhase("complete");
      return;
    }

    const timer = window.setTimeout(() => {
      setSeconds((value) => value - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [seconds, phase, visible]);

  const startBreak = () => {
    setSeconds(BREAK_DURATION);
    setPhase("timer");
  };

  const closeWellness = () => {
    setVisible(false);
  };

  const resetWellness = () => {
    setSeconds(BREAK_DURATION);
    setPhase("message");
  };

  if (!visible) return null;

  return (
    <div
      className="
        fixed inset-0 z-[9999]
        min-h-[100dvh] w-full
        overflow-hidden
        bg-[#05070d]
        text-white
        selection:bg-cyan-300/20
      "
    >
      {/* -------------------------------------------------------
          ANIMATED BACKGROUND
      -------------------------------------------------------- */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Main radial light */}
        <div
          className="
            absolute left-1/2 top-1/2
            h-[600px] w-[600px]
            -translate-x-1/2 -translate-y-1/2
            rounded-full
            bg-cyan-400/[0.055]
            blur-[120px]
            animate-[pulse_6s_ease-in-out_infinite]
          "
        />

        {/* Floating blobs */}
        <div
          className="
            absolute -left-32 top-[8%]
            h-80 w-80
            rounded-full
            bg-blue-500/[0.10]
            blur-[100px]
            animate-[floatSlow_12s_ease-in-out_infinite]
          "
        />

        <div
          className="
            absolute -right-32 bottom-[5%]
            h-96 w-96
            rounded-full
            bg-purple-500/[0.10]
            blur-[120px]
            animate-[floatReverse_14s_ease-in-out_infinite]
          "
        />

        <div
          className="
            absolute left-[10%] bottom-[20%]
            h-32 w-32
            rounded-full
            bg-cyan-300/[0.06]
            blur-[70px]
            animate-[drift_10s_ease-in-out_infinite]
          "
        />

        {/* Subtle grid */}
        <div
          className="
            absolute inset-0 opacity-[0.025]
            [background-image:linear-gradient(rgba(255,255,255,.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.5)_1px,transparent_1px)]
            [background-size:40px_40px]
          "
        />
      </div>

      {/* -------------------------------------------------------
          FLOATING PARTICLES
      -------------------------------------------------------- */}
      <FloatingParticles />

      {/* -------------------------------------------------------
          CLOSE BUTTON
      -------------------------------------------------------- */}
      <button
        type="button"
        onClick={closeWellness}
        aria-label="Close wellness reminder"
        className="
          group absolute right-4 top-4 z-50
          flex h-11 w-11 items-center justify-center
          rounded-full
          border border-white/10
          bg-white/[0.06]
          text-gray-400
          backdrop-blur-xl
          transition-all duration-300
          hover:scale-110
          hover:border-white/20
          hover:bg-white/[0.12]
          hover:text-white
          active:scale-95
          sm:right-6 sm:top-6
        "
      >
        <X
          size={20}
          className="transition-transform duration-300 group-hover:rotate-90"
        />
      </button>

      {/* -------------------------------------------------------
          MAIN
      -------------------------------------------------------- */}
      <main
        className="
          relative z-10
          flex min-h-[100dvh]
          w-full items-center justify-center
          overflow-y-auto
          px-5 py-16 sm:px-6
        "
      >
        <div className="flex w-full max-w-xl flex-col items-center text-center">
          {/* Character */}
          <div
            className={`
              relative mb-8
              transition-all duration-700
              ${
                phase === "timer"
                  ? "scale-105"
                  : phase === "complete"
                  ? "scale-110"
                  : "scale-100"
              }
            `}
          >
            <WellnessCharacterFace phase={phase} />

            {/* Sparkles */}
            <Sparkles
              size={25}
              className="
                absolute -right-8 top-0
                text-yellow-300
                animate-[sparkle_2s_ease-in-out_infinite]
              "
            />

            <Sparkles
              size={18}
              className="
                absolute -bottom-1 -left-8
                text-cyan-300
                animate-[sparkle_2.5s_ease-in-out_infinite]
              "
            />

            <div
              className="
                absolute -bottom-4 left-1/2
                h-3 w-28
                -translate-x-1/2
                rounded-full
                bg-cyan-400/20
                blur-xl
                animate-[shadowPulse_3s_ease-in-out_infinite]
              "
            />
          </div>

          {/* ---------------------------------------------------
              MESSAGE
          ---------------------------------------------------- */}
          {phase === "message" && (
            <section
              key="message"
              className="w-full animate-[fadeUp_.6s_ease-out]"
            >
              <StatusBadge
                icon={<Heart size={15} fill="currentColor" />}
                text="Tiny wellness break"
              />

              <h1
                className="
                  mt-4
                  text-3xl font-black tracking-tight
                  sm:text-5xl
                "
              >
                Hey, let's pause
                <span
                  className="
                    block
                    bg-gradient-to-r
                    from-cyan-300
                    via-blue-300
                    to-purple-300
                    bg-clip-text
                    text-transparent
                  "
                >
                  for a moment.
                </span>
              </h1>

              <p
                className="
                  mx-auto mt-5 max-w-md
                  text-sm leading-7 text-gray-400
                  sm:text-base
                "
              >
                You've been scrolling for a while.
                Give your mind and eyes a tiny reset.
              </p>

              {/* Wellness suggestions */}
              <div className="mt-8 grid w-full grid-cols-3 gap-2.5 sm:gap-3">
                <WellnessTip
                  icon={Droplets}
                  title="Hydrate"
                  text="Have a sip"
                  delay="0ms"
                />

                <WellnessTip
                  icon={Wind}
                  title="Breathe"
                  text="Slow it down"
                  delay="100ms"
                />

                <WellnessTip
                  icon={Eye}
                  title="Rest"
                  text="Relax your eyes"
                  delay="200ms"
                />
              </div>

              {/* CTA */}
              <button
                type="button"
                onClick={startBreak}
                className="
                  group relative mt-7 w-full overflow-hidden
                  rounded-2xl
                  bg-white px-6 py-4
                  font-bold text-black
                  shadow-[0_15px_60px_rgba(255,255,255,.08)]
                  transition-all duration-300
                  hover:-translate-y-1
                  hover:shadow-[0_20px_70px_rgba(34,211,238,.15)]
                  active:translate-y-0
                  active:scale-[0.985]
                "
              >
                {/* Shine animation */}
                <span
                  className="
                    absolute inset-y-0 -left-1/2
                    w-1/3
                    -skew-x-12
                    bg-gradient-to-r
                    from-transparent
                    via-white/70
                    to-transparent
                    transition-transform duration-700
                    group-hover:translate-x-[500%]
                  "
                />

                <span className="relative flex items-center justify-center gap-2">
                  Take a 5-second reset
                  <ArrowUp
                    size={17}
                    className="rotate-45 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                  />
                </span>
              </button>

              <p className="mt-4 text-[11px] text-gray-600">
                No pressure — just looking after you.
              </p>
            </section>
          )}

          {/* ---------------------------------------------------
              TIMER
          ---------------------------------------------------- */}
          {phase === "timer" && (
            <section
              key="timer"
              className="w-full animate-[fadeUp_.5s_ease-out]"
            >
              <StatusBadge
                icon={<Wind size={16} />}
                text="Slow down"
                active
              />

              <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
                Take a breath.
              </h1>

              <p className="mt-4 text-sm text-gray-400 sm:text-base">
                Let your shoulders drop.
                <br />
                Follow the rhythm.
              </p>

              {/* Breathing instruction */}
              <div className="mt-7 flex items-center justify-center gap-2 text-sm text-cyan-300">
                <Waves size={17} className="animate-pulse" />

                <span className="animate-[fadeText_4s_ease-in-out_infinite]">
                  {seconds % 2 === 0 ? "Breathe in..." : "Breathe out..."}
                </span>
              </div>

              {/* Circular timer */}
              <CircularTimer
                seconds={seconds}
                progress={progress}
              />

              <p className="mt-2 text-xs text-gray-600">
                Just {seconds === 1 ? "one more second" : `${seconds} seconds`}...
              </p>
            </section>
          )}

          {/* ---------------------------------------------------
              COMPLETE
          ---------------------------------------------------- */}
          {phase === "complete" && (
            <section
              key="complete"
              className="w-full animate-[success_.8s_cubic-bezier(.16,1,.3,1)]"
            >
              <div className="mb-4 flex justify-center">
                <div
                  className="
                    flex h-12 w-12 items-center justify-center
                    rounded-full
                    border border-emerald-300/20
                    bg-emerald-400/10
                    text-emerald-300
                    shadow-[0_0_40px_rgba(52,211,153,.12)]
                    animate-[successIcon_.7s_ease-out]
                  "
                >
                  <Check size={23} strokeWidth={2.5} />
                </div>
              </div>

              <StatusBadge
                icon={<Heart size={15} fill="currentColor" />}
                text="Nice one"
                success
              />

              <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
                That was enough.
                <span className="ml-2">💙</span>
              </h1>

              <p
                className="
                  mx-auto mt-5 max-w-md
                  text-sm leading-7 text-gray-400
                  sm:text-base
                "
              >
                A tiny pause can make a difference.
                Drink some water, stretch a little,
                and give your eyes a rest whenever you need it.
              </p>

              <button
                type="button"
                onClick={closeWellness}
                className="
                  mt-8 w-full rounded-2xl
                  bg-white px-6 py-4
                  font-bold text-black
                  transition-all duration-300
                  hover:-translate-y-1
                  hover:bg-gray-100
                  active:scale-[0.985]
                "
              >
                Back to MintZa
              </button>

              <button
                type="button"
                onClick={resetWellness}
                className="
                  mt-4 inline-flex items-center gap-2
                  text-sm text-gray-500
                  transition-colors
                  hover:text-white
                "
              >
                <RotateCcw size={14} />
                Do another little break
              </button>
            </section>
          )}
        </div>
      </main>

      {/* Bottom reassurance */}
      <div
        className="
          absolute bottom-4 left-0 right-0 z-20
          px-6 text-center
        "
      >
        <p className="text-[10px] tracking-wide text-gray-700 sm:text-[11px]">
          <span className="mr-1 text-cyan-400/60">✦</span>
          MintZa cares about your wellbeing.
        </p>
      </div>

      {/* -------------------------------------------------------
          CUSTOM ANIMATIONS
      -------------------------------------------------------- */}
      <style>{`
        @keyframes floatSlow {
          0%, 100% {
            transform: translate3d(0, 0, 0) scale(1);
          }
          50% {
            transform: translate3d(80px, 40px, 0) scale(1.15);
          }
        }

        @keyframes floatReverse {
          0%, 100% {
            transform: translate3d(0, 0, 0) scale(1);
          }
          50% {
            transform: translate3d(-70px, -50px, 0) scale(1.1);
          }
        }

        @keyframes drift {
          0%, 100% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(50px, -30px, 0);
          }
        }

        @keyframes sparkle {
          0%, 100% {
            opacity: .35;
            transform: scale(.8) rotate(0deg);
          }
          50% {
            opacity: 1;
            transform: scale(1.2) rotate(15deg);
          }
        }

        @keyframes shadowPulse {
          0%, 100% {
            opacity: .35;
            transform: translateX(-50%) scale(.8);
          }
          50% {
            opacity: .7;
            transform: translateX(-50%) scale(1.15);
          }
        }

        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeText {
          0%, 100% {
            opacity: .45;
            transform: translateY(2px);
          }
          50% {
            opacity: 1;
            transform: translateY(-2px);
          }
        }

        @keyframes success {
          from {
            opacity: 0;
            transform: scale(.92) translateY(12px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        @keyframes successIcon {
          0% {
            opacity: 0;
            transform: scale(.3) rotate(-20deg);
          }
          70% {
            transform: scale(1.15) rotate(4deg);
          }
          100% {
            opacity: 1;
            transform: scale(1) rotate(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>
    </div>
  );
}

/* ============================================================
   CHARACTER
============================================================ */

function WellnessCharacterFace({ phase }) {
  const isBreathing = phase === "timer";
  const isComplete = phase === "complete";

  return (
    <div className="relative">
      {/* Outer glow */}
      <div
        className={`
          absolute inset-[-20px]
          rounded-full
          blur-3xl
          transition-all duration-1000
          ${
            isComplete
              ? "bg-emerald-400/20"
              : isBreathing
              ? "bg-cyan-400/25"
              : "bg-blue-400/20"
          }
        `}
      />

      {/* Character body */}
      <div
        className={`
          relative flex h-48 w-48 items-center justify-center
          rounded-full
          bg-gradient-to-br
          from-blue-400
          via-cyan-400
          to-purple-500
          shadow-[0_20px_70px_rgba(34,211,238,.15)]
          transition-all duration-1000
          sm:h-56 sm:w-56
          ${
            isBreathing
              ? "animate-[characterBreath_4s_ease-in-out_infinite]"
              : "animate-[characterFloat_4s_ease-in-out_infinite]"
          }
        `}
      >
        {/* Inner shine */}
        <div
          className="
            absolute left-7 top-5
            h-12 w-24
            rotate-[-25deg]
            rounded-full
            bg-white/20
            blur-xl
          "
        />

        {/* Face */}
        <div
          className="
            relative
            flex h-40 w-40
            flex-col items-center justify-center
            rounded-full
            bg-gradient-to-br
            from-[#f1fcff]
            to-[#d6f5fc]
            shadow-[inset_0_-10px_25px_rgba(14,165,233,.08)]
            sm:h-48 sm:w-48
          "
        >
          {/* Hair */}
          <div
            className="
              absolute -top-2 left-5 right-5
              h-14
              rounded-t-[60%]
              rounded-b-[45%]
              bg-[#202235]
              shadow-lg
            "
          >
            <div className="absolute left-8 top-1 h-7 w-12 rotate-[-15deg] rounded-full bg-white/5" />
          </div>

          {/* Eyes */}
          <div className="mt-5 flex items-center gap-9">
            <BlinkingEye />
            <BlinkingEye delay="180ms" />
          </div>

          {/* Cheeks */}
          <div
            className="
              absolute left-6 top-[58%]
              h-3 w-8 rounded-full
              bg-pink-300/50
              blur-[1px]
            "
          />

          <div
            className="
              absolute right-6 top-[58%]
              h-3 w-8 rounded-full
              bg-pink-300/50
              blur-[1px]
            "
          />

          {/* Smile */}
          <div
            className={`
              mt-3 h-5 w-10
              rounded-b-full
              border-b-4
              transition-all duration-500
              ${
                isComplete
                  ? "w-12 border-emerald-500"
                  : "border-[#25253a]"
              }
            `}
          />

          {/* Heart */}
          <Heart
            size={20}
            fill="currentColor"
            className="
              absolute bottom-5 right-0
              text-pink-400
              animate-[heartbeat_1.8s_ease-in-out_infinite]
            "
          />
        </div>

        {/* Orbiting sparkle */}
        <div
          className="
            absolute inset-0
            animate-[spin_12s_linear_infinite]
          "
        >
          <div
            className="
              absolute -right-2 top-1/2
              h-2 w-2 rounded-full
              bg-white/80
              shadow-[0_0_15px_rgba(255,255,255,.8)]
            "
          />
        </div>
      </div>

      <style>{`
        @keyframes characterFloat {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-8px) rotate(.5deg);
          }
        }

        @keyframes characterBreath {
          0%, 100% {
            transform: scale(.96) translateY(0);
          }
          50% {
            transform: scale(1.035) translateY(-5px);
          }
        }

        @keyframes heartbeat {
          0%, 100% {
            transform: scale(1);
          }
          12% {
            transform: scale(1.15);
          }
          24% {
            transform: scale(1);
          }
          36% {
            transform: scale(1.08);
          }
          48% {
            transform: scale(1);
          }
        }
      `}</style>
    </div>
  );
}

/* ============================================================
   BLINKING EYE
============================================================ */

function BlinkingEye({ delay = "0ms" }) {
  return (
    <div
      className="
        relative h-5 w-4
        overflow-hidden
        rounded-full
        bg-[#171725]
        animate-[blink_5s_ease-in-out_infinite]
      "
      style={{ animationDelay: delay }}
    >
      <div
        className="
          absolute left-[3px] top-[3px]
          h-1.5 w-1.5
          rounded-full
          bg-white/80
        "
      />

      <style>{`
        @keyframes blink {
          0%, 43%, 47%, 100% {
            transform: scaleY(1);
          }
          45% {
            transform: scaleY(.08);
          }
        }
      `}</style>
    </div>
  );
}

/* ============================================================
   CIRCULAR TIMER
============================================================ */

function CircularTimer({ seconds, progress }) {
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div
      className="
        relative mt-8
        flex h-52 w-52
        items-center justify-center
      "
    >
      {/* Outer glow */}
      <div
        className="
          absolute inset-5
          rounded-full
          bg-cyan-400/10
          blur-2xl
          animate-[pulse_3s_ease-in-out_infinite]
        "
      />

      <svg
        className="absolute inset-0 h-full w-full -rotate-90"
        viewBox="0 0 180 180"
      >
        {/* Track */}
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,.07)"
          strokeWidth="6"
        />

        {/* Progress */}
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke="url(#timerGradient)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-linear"
        />

        <defs>
          <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="50%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#a78bfa" />
          </linearGradient>
        </defs>
      </svg>

      {/* Tick marks */}
      <div className="absolute inset-3 rounded-full border border-white/[0.04]" />

      {/* Number */}
      <div className="relative flex flex-col items-center">
        <span className="text-7xl font-black tabular-nums tracking-tighter">
          {seconds}
        </span>

        <span className="mt-[-4px] text-[10px] font-semibold uppercase tracking-[.3em] text-gray-500">
          seconds
        </span>
      </div>
    </div>
  );
}

/* ============================================================
   STATUS BADGE
============================================================ */

function StatusBadge({
  icon,
  text,
  active = false,
  success = false,
}) {
  return (
    <div
      className={`
        inline-flex items-center gap-2
        rounded-full
        border px-3 py-1.5
        text-[11px] font-bold uppercase tracking-[.16em]
        backdrop-blur-xl
        ${
          success
            ? "border-emerald-300/20 bg-emerald-300/10 text-emerald-300"
            : active
            ? "border-cyan-300/20 bg-cyan-300/10 text-cyan-300"
            : "border-cyan-300/10 bg-cyan-300/[0.06] text-cyan-300"
        }
      `}
    >
      <span className={active ? "animate-pulse" : ""}>{icon}</span>
      {text}
    </div>
  );
}

/* ============================================================
   WELLNESS TIP
============================================================ */

function WellnessTip({
  icon: Icon,
  title,
  text,
  delay = "0ms",
}) {
  return (
    <div
      className="
        group
        relative overflow-hidden
        rounded-2xl
        border border-white/[0.08]
        bg-white/[0.035]
        p-3.5
        backdrop-blur-xl
        transition-all duration-300
        hover:-translate-y-1
        hover:border-cyan-300/20
        hover:bg-white/[0.07]
        sm:p-4
        animate-[fadeUp_.7s_ease-out_both]
      "
      style={{ animationDelay: delay }}
    >
      {/* Hover glow */}
      <div
        className="
          pointer-events-none
          absolute -right-8 -top-8
          h-20 w-20
          rounded-full
          bg-cyan-400/10
          blur-2xl
          opacity-0
          transition-opacity duration-300
          group-hover:opacity-100
        "
      />

      <Icon
        size={21}
        className="
          relative mx-auto mb-2
          text-cyan-300
          transition-transform duration-300
          group-hover:scale-110
          group-hover:-rotate-3
        "
      />

      <p className="relative text-xs font-bold text-white sm:text-sm">
        {title}
      </p>

      <p className="relative mt-1 text-[10px] text-gray-500 sm:text-[11px]">
        {text}
      </p>
    </div>
  );
}

/* ============================================================
   FLOATING PARTICLES
============================================================ */

function FloatingParticles() {
  const particles = [
    { left: "9%", top: "24%", size: 4, delay: "0s", duration: "7s" },
    { left: "18%", top: "72%", size: 3, delay: "1s", duration: "9s" },
    { left: "82%", top: "28%", size: 3, delay: "2s", duration: "8s" },
    { left: "90%", top: "68%", size: 4, delay: "1.5s", duration: "10s" },
    { left: "73%", top: "12%", size: 2, delay: "3s", duration: "6s" },
    { left: "27%", top: "14%", size: 2, delay: "2.5s", duration: "11s" },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 z-[1] overflow-hidden">
      {particles.map((particle, index) => (
        <span
          key={index}
          className="
            absolute rounded-full
            bg-white/30
            shadow-[0_0_12px_rgba(255,255,255,.25)]
            animate-[particleFloat_var(--duration)_ease-in-out_infinite]
          "
          style={{
            left: particle.left,
            top: particle.top,
            width: particle.size,
            height: particle.size,
            animationDelay: particle.delay,
            "--duration": particle.duration,
          }}
        />
      ))}

      <style>{`
        @keyframes particleFloat {
          0%, 100% {
            opacity: .1;
            transform: translateY(0) scale(.8);
          }
          50% {
            opacity: .7;
            transform: translateY(-30px) scale(1.2);
          }
        }
      `}</style>
    </div>
  );
}
