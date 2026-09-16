import React, { useEffect, useState } from "react";
import {
  Heart,
  Droplets,
  Coffee,
  Wind,
  Sparkles,
  X,
} from "lucide-react";

export default function WellnessCharacter() {
  const [visible, setVisible] = useState(true);
  const [seconds, setSeconds] = useState(5);
  const [phase, setPhase] = useState("message");

  useEffect(() => {
    if (!visible) return;

    if (phase !== "timer") return;

    if (seconds <= 0) {
      setPhase("complete");
      return;
    }

    const timer = setTimeout(() => {
      setSeconds((value) => value - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [seconds, phase, visible]);

  const startBreak = () => {
    setSeconds(5);
    setPhase("timer");
  };

  const closeWellness = () => {
    setVisible(false);
  };

  const resetWellness = () => {
    setSeconds(5);
    setPhase("message");
  };

  if (!visible) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[9999] w-screen h-[100dvh] bg-[#09090b] text-white flex items-center justify-center overflow-hidden">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[15%] left-[15%] w-64 h-64 bg-blue-500/10 rounded-full blur-[100px]" />

        <div className="absolute bottom-[15%] right-[10%] w-72 h-72 bg-purple-500/10 rounded-full blur-[120px]" />

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-500/5 rounded-full blur-[100px]" />
      </div>

      {/* Close */}
      <button
        type="button"
        onClick={closeWellness}
        aria-label="Close wellness reminder"
        className="absolute top-5 right-5 z-20 w-11 h-11 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-gray-300 hover:bg-white/15 transition-colors"
      >
        <X size={22} />
      </button>

      {/* Main content */}
      <div className="relative z-10 w-full max-w-md px-6 flex flex-col items-center text-center">
        {/* Character */}
        <div className="relative mb-8">
          {/* Character glow */}
          <div className="absolute inset-0 rounded-full bg-blue-400/20 blur-3xl scale-125" />

          {/* Character body */}
          <div className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-full bg-gradient-to-br from-blue-400 via-cyan-400 to-purple-500 shadow-2xl flex items-center justify-center">
            {/* Face */}
            <div className="relative w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-[#dff8ff] flex flex-col items-center justify-center shadow-inner">
              {/* Hair */}
              <div className="absolute -top-3 left-6 right-6 h-14 bg-[#25253a] rounded-t-full rounded-b-[45%]" />

              {/* Eyes */}
              <div className="flex items-center gap-8 mt-3">
                <div className="w-4 h-5 rounded-full bg-[#171725]" />
                <div className="w-4 h-5 rounded-full bg-[#171725]" />
              </div>

              {/* Cheeks */}
              <div className="absolute top-[58%] left-7 w-7 h-3 rounded-full bg-pink-300/50" />
              <div className="absolute top-[58%] right-7 w-7 h-3 rounded-full bg-pink-300/50" />

              {/* Smile */}
              <div className="mt-3 w-10 h-5 border-b-4 border-[#25253a] rounded-full" />

              {/* Little heart */}
              <div className="absolute -right-1 bottom-5 text-pink-400">
                <Heart size={20} fill="currentColor" />
              </div>
            </div>
          </div>

          {/* Sparkles */}
          <Sparkles
            size={24}
            className="absolute -top-2 -right-5 text-yellow-300 animate-pulse"
          />

          <Sparkles
            size={18}
            className="absolute bottom-4 -left-7 text-cyan-300 animate-pulse"
          />
        </div>

        {/* MESSAGE */}
        {phase === "message" && (
          <>
            <div className="flex items-center gap-2 mb-3 text-cyan-300">
              <Heart size={18} fill="currentColor" />
              <span className="text-sm font-semibold uppercase tracking-widest">
                Tiny wellness break
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
              Hey, take a little break 💙
            </h1>

            <p className="text-gray-400 text-base sm:text-lg leading-relaxed max-w-sm mb-8">
              You've been scrolling for a while.
              <br />
              Let's pause for just a moment.
            </p>

            {/* Quick wellness suggestions */}
            <div className="grid grid-cols-3 gap-3 w-full max-w-sm mb-8">
              <WellnessTip
                icon={Droplets}
                title="Water"
                text="Have a sip"
              />

              <WellnessTip
                icon={Wind}
                title="Breathe"
                text="Slow breath"
              />

              <WellnessTip
                icon={Coffee}
                title="Rest"
                text="Relax your eyes"
              />
            </div>

            <button
              type="button"
              onClick={startBreak}
              className="w-full max-w-sm py-4 rounded-2xl bg-white text-black font-bold text-base hover:bg-gray-200 active:scale-[0.98] transition-all shadow-xl"
            >
              Take 5 seconds
            </button>

            <p className="text-xs text-gray-600 mt-4">
              No pressure — just looking after you.
            </p>
          </>
        )}

        {/* TIMER */}
        {phase === "timer" && (
          <>
            <div className="flex items-center gap-2 mb-4 text-cyan-300">
              <Wind size={20} />
              <span className="font-semibold">
                Slow down
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold mb-3">
              Take a breath
            </h1>

            <p className="text-gray-400 mb-8">
              Put your phone down for a few seconds.
            </p>

            {/* Timer */}
            <div className="relative w-40 h-40 mb-8">
              <div className="absolute inset-0 rounded-full border-4 border-white/10" />

              <div
                className="absolute inset-0 rounded-full border-4 border-cyan-400 transition-all duration-1000"
                style={{
                  clipPath: `inset(${100 - seconds * 20}% 0 0 0)`,
                }}
              />

              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-6xl font-bold tabular-nums">
                  {seconds}
                </span>
              </div>
            </div>

            <p className="text-gray-500 text-sm">
              Breathe in... and breathe out...
            </p>
          </>
        )}

        {/* COMPLETE */}
        {phase === "complete" && (
          <>
            <div className="flex items-center gap-2 mb-4 text-green-400">
              <Heart size={20} fill="currentColor" />
              <span className="font-semibold">
                Nice one
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold mb-4">
              That was enough. 💙
            </h1>

            <p className="text-gray-400 text-base leading-relaxed max-w-sm mb-8">
              Remember to drink some water, stretch,
              and give your eyes a rest when you need it.
            </p>

            <button
              type="button"
              onClick={closeWellness}
              className="w-full max-w-sm py-4 rounded-2xl bg-white text-black font-bold hover:bg-gray-200 transition-colors"
            >
              Back to MintZa
            </button>

            <button
              type="button"
              onClick={resetWellness}
              className="mt-4 text-sm text-gray-500 hover:text-gray-300"
            >
              Do another little break
            </button>
          </>
        )}
      </div>

      {/* Bottom reassurance */}
      <div className="absolute bottom-5 left-0 right-0 text-center px-6">
        <p className="text-[11px] text-gray-600">
          MintZa cares about your wellbeing.
        </p>
      </div>
    </div>
  );
}

function WellnessTip({ icon: Icon, title, text }) {
  return (
    <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
      <Icon
        size={22}
        className="mx-auto mb-2 text-cyan-300"
      />

      <p className="text-sm font-semibold text-white">
        {title}
      </p>

      <p className="text-[11px] text-gray-500 mt-1">
        {text}
      </p>
    </div>
  );
}
