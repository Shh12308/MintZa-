import React, { useEffect, useState } from "react";
import {
  Heart,
  Droplets,
  Wind,
  Eye,
  X,
  Check,
  Sparkles,
  Moon,
  Sun,
  Smile,
  Meh,
  Frown,
  ChevronRight,
  RotateCcw,
  Play,
  Flame,
  Coffee,
  Music2,
  Brain,
  Smartphone,
} from "lucide-react";

/*
|--------------------------------------------------------------------------
| OPTIONS
|--------------------------------------------------------------------------
*/

const MOODS = [
  {
    id: "great",
    label: "Feeling good",
    emoji: "😌",
    icon: Smile,
  },
  {
    id: "okay",
    label: "Kinda meh",
    emoji: "😐",
    icon: Meh,
  },
  {
    id: "low",
    label: "Not great",
    emoji: "😕",
    icon: Frown,
  },
];

const WELLNESS_CARDS = [
  {
    id: "breathe",
    title: "Take a breath",
    description:
      "Your brain has been doing a lot. Give it 30 seconds to chill.",
    icon: Wind,
    emoji: "🌬️",
    color: "cyan",
    duration: 30,
  },
  {
    id: "water",
    title: "Hydration check",
    description:
      "When was your last sip? Grab some water and reset.",
    icon: Droplets,
    emoji: "💧",
    color: "blue",
    duration: 20,
  },
  {
    id: "eyes",
    title: "Look away",
    description:
      "Your eyes have been staring at pixels. Look somewhere far away.",
    icon: Eye,
    emoji: "👀",
    color: "purple",
    duration: 20,
  },
  {
    id: "move",
    title: "Tiny movement",
    description:
      "Stand up, stretch your shoulders and shake out the scroll.",
    icon: Sparkles,
    emoji: "✨",
    color: "pink",
    duration: 30,
  },
];

/*
|--------------------------------------------------------------------------
| MAIN
|--------------------------------------------------------------------------
*/

export default function WellnessCharacter() {
  const [open, setOpen] = useState(true);

  const [screen, setScreen] = useState("home");

  const [mood, setMood] = useState(null);

  const [activeCard, setActiveCard] = useState(null);

  const [remaining, setRemaining] = useState(0);

  const [completed, setCompleted] = useState(false);

  const [liked, setLiked] = useState(false);

  const [affirmationIndex, setAffirmationIndex] = useState(0);

  const affirmations = [
    "You don't have to have everything figured out.",
    "Rest is not something you need to earn.",
    "You're doing better than you think.",
    "It's okay to slow down.",
    "You are allowed to protect your peace.",
    "One small thing at a time.",
  ];

  /*
  |--------------------------------------------------------------------------
  | TIMER
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (screen !== "activity" || remaining <= 0) return;

    const timer = window.setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          setCompleted(true);
          setScreen("complete");
          return 0;
        }

        return value - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [screen, remaining]);

  /*
  |--------------------------------------------------------------------------
  | ACTIONS
  |--------------------------------------------------------------------------
  */

  const close = () => {
    setOpen(false);
  };

  const startActivity = (card) => {
    setActiveCard(card);
    setRemaining(card.duration);
    setCompleted(false);
    setScreen("activity");
  };

  const chooseMood = (value) => {
    setMood(value);
  };

  const finishActivity = () => {
    setCompleted(true);
    setScreen("complete");
  };

  const goHome = () => {
    setScreen("home");
    setCompleted(false);
    setActiveCard(null);
    setRemaining(0);
  };

  const nextAffirmation = () => {
    setAffirmationIndex(
      (value) => (value + 1) % affirmations.length
    );
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] overflow-hidden bg-[#08070d] text-white">

      {/* ======================================================
          BACKGROUND
      ====================================================== */}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-fuchsia-500/[0.13] blur-[120px]" />

        <div className="absolute right-[-150px] top-[25%] h-[450px] w-[450px] rounded-full bg-cyan-400/[0.10] blur-[130px]" />

        <div className="absolute bottom-[-200px] left-[20%] h-[500px] w-[500px] rounded-full bg-purple-500/[0.10] blur-[140px]" />

        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(8,7,13,.35)_100%)]" />
      </div>

      {/* ======================================================
          CLOSE
      ====================================================== */}

      <button
        type="button"
        onClick={close}
        aria-label="Close wellness"
        className="
          absolute
          right-4
          top-4
          z-50
          flex
          h-11
          w-11
          items-center
          justify-center
          rounded-full
          border
          border-white/10
          bg-white/[0.06]
          text-white/60
          backdrop-blur-xl
          transition
          hover:bg-white/10
          hover:text-white
          active:scale-95
        "
      >
        <X size={20} />
      </button>

      {/* ======================================================
          CONTENT
      ====================================================== */}

      <div className="relative flex min-h-[100dvh] items-center justify-center overflow-y-auto px-5 py-10">

        <div className="w-full max-w-md">

          {/* ==================================================
              HOME
          ================================================== */}

          {screen === "home" && (
            <HomeScreen
              mood={mood}
              chooseMood={chooseMood}
              startActivity={startActivity}
              liked={liked}
              setLiked={setLiked}
              affirmation={affirmations[affirmationIndex]}
              nextAffirmation={nextAffirmation}
            />
          )}

          {/* ==================================================
              ACTIVITY
          ================================================== */}

          {screen === "activity" && activeCard && (
            <ActivityScreen
              card={activeCard}
              remaining={remaining}
              finishActivity={finishActivity}
            />
          )}

          {/* ==================================================
              COMPLETE
          ================================================== */}

          {screen === "complete" && (
            <CompleteScreen
              card={activeCard}
              goHome={goHome}
              startActivity={startActivity}
            />
          )}

        </div>
      </div>

      {/* ======================================================
          BOTTOM LABEL
      ====================================================== */}

      <div className="pointer-events-none absolute bottom-4 left-0 right-0 text-center">
        <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-white/20">
          your little wellness corner
        </span>
      </div>
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| HOME SCREEN
|--------------------------------------------------------------------------
*/

function HomeScreen({
  mood,
  chooseMood,
  startActivity,
  liked,
  setLiked,
  affirmation,
  nextAffirmation,
}) {
  return (
    <div className="animate-[fadeUp_.45s_ease-out]">

      {/* ------------------------------------------------------
          TOP PROFILE / STREAK
      ------------------------------------------------------ */}

      <div className="mb-7 flex items-center justify-between">

        <div className="flex items-center gap-3">

          <div
            className="
              flex
              h-11
              w-11
              items-center
              justify-center
              rounded-2xl
              bg-gradient-to-br
              from-fuchsia-400
              to-purple-500
              text-xl
              shadow-lg
            "
          >
            ✨
          </div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-white/40">
              your space
            </p>

            <p className="text-sm font-bold text-white">
              Little Reset
            </p>
          </div>

        </div>

        <div
          className="
            flex
            items-center
            gap-1.5
            rounded-full
            border
            border-orange-300/10
            bg-orange-300/[0.08]
            px-3
            py-2
            text-xs
            font-bold
            text-orange-300
          "
        >
          <Flame size={14} fill="currentColor" />
          3 day streak
        </div>

      </div>

      {/* ------------------------------------------------------
          HERO
      ------------------------------------------------------ */}

      <div className="relative mb-6 overflow-hidden rounded-[30px] border border-white/10 bg-white/[0.055] p-6 backdrop-blur-xl">

        <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-fuchsia-400/10 blur-3xl" />

        <div className="relative">

          <div className="mb-5 flex justify-center">
            <Character
              mood={mood}
              size="small"
            />
          </div>

          <div className="text-center">

            <div
              className="
                mx-auto
                mb-3
                inline-flex
                items-center
                gap-1.5
                rounded-full
                border
                border-fuchsia-300/10
                bg-fuchsia-300/[0.08]
                px-3
                py-1.5
                text-[10px]
                font-bold
                uppercase
                tracking-wider
                text-fuchsia-300
              "
            >
              <Sparkles size={12} />
              wellness but make it easy
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              How are you
              <br />
              <span className="bg-gradient-to-r from-fuchsia-300 via-purple-300 to-cyan-300 bg-clip-text text-transparent">
                actually feeling?
              </span>
            </h1>

            <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-white/45">
              No pressure. No judgement. Just a tiny check-in.
            </p>

          </div>

        </div>
      </div>

      {/* ------------------------------------------------------
          MOOD SELECTOR
      ------------------------------------------------------ */}

      <div className="mb-6">

        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-bold text-white/70">
            Pick your vibe
          </p>

          {mood && (
            <span className="text-[10px] text-white/30">
              saved for today
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">

          {MOODS.map((item) => {
            const selected = mood === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => chooseMood(item.id)}
                className={`
                  group
                  rounded-2xl
                  border
                  px-2
                  py-4
                  text-center
                  transition
                  active:scale-[0.97]
                  ${
                    selected
                      ? "border-fuchsia-300/30 bg-fuchsia-300/10"
                      : "border-white/[0.08] bg-white/[0.035] hover:bg-white/[0.07]"
                  }
                `}
              >

                <div
                  className={`
                    mx-auto
                    mb-2
                    text-2xl
                    transition
                    ${
                      selected
                        ? "scale-110"
                        : "group-hover:scale-105"
                    }
                  `}
                >
                  {item.emoji}
                </div>

                <p
                  className={`
                    text-[11px]
                    font-semibold
                    ${
                      selected
                        ? "text-white"
                        : "text-white/45"
                    }
                  `}
                >
                  {item.label}
                </p>

              </button>
            );
          })}

        </div>
      </div>

      {/* ------------------------------------------------------
          FOR YOU
      ------------------------------------------------------ */}

      <div className="mb-6">

        <div className="mb-3 flex items-center justify-between">

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">
              For you
            </p>

            <h2 className="mt-1 text-lg font-black">
              What do you need right now?
            </h2>
          </div>

          <Sparkles
            size={19}
            className="text-fuchsia-300"
          />

        </div>

        <div className="space-y-2">

          {WELLNESS_CARDS.slice(0, 3).map((card) => (
            <WellnessCard
              key={card.id}
              card={card}
              onClick={() => startActivity(card)}
            />
          ))}

        </div>

      </div>

      {/* ------------------------------------------------------
          AFFIRMATION
      ------------------------------------------------------ */}

      <div
        className="
          relative
          overflow-hidden
          rounded-[26px]
          border
          border-cyan-300/10
          bg-gradient-to-br
          from-cyan-300/[0.08]
          via-white/[0.035]
          to-purple-300/[0.08]
          p-5
        "
      >

        <div className="absolute right-[-30px] top-[-30px] h-24 w-24 rounded-full bg-cyan-300/10 blur-2xl" />

        <div className="relative">

          <div className="mb-4 flex items-center justify-between">

            <div className="flex items-center gap-2">

              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-300/10">
                <Heart
                  size={15}
                  fill="currentColor"
                  className="text-cyan-300"
                />
              </div>

              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                reminder
              </span>

            </div>

            <button
              type="button"
              onClick={nextAffirmation}
              className="
                rounded-full
                p-2
                text-white/30
                transition
                hover:bg-white/5
                hover:text-white
              "
              aria-label="Next affirmation"
            >
              <RotateCcw size={14} />
            </button>

          </div>

          <p className="text-lg font-bold leading-7">
            “{affirmation}”
          </p>

        </div>
      </div>

      {/* ------------------------------------------------------
          MINI NAV
      ------------------------------------------------------ */}

      <div className="mt-5 grid grid-cols-3 gap-2">

        <MiniAction
          icon={Moon}
          label="Sleep"
        />

        <MiniAction
          icon={Music2}
          label="Vibes"
        />

        <MiniAction
          icon={Brain}
          label="Mind"
        />

      </div>

    </div>
  );
}

/*
|--------------------------------------------------------------------------
| WELLNESS CARD
|--------------------------------------------------------------------------
*/

function WellnessCard({ card, onClick }) {
  const Icon = card.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className="
        group
        flex
        w-full
        items-center
        gap-4
        rounded-[22px]
        border
        border-white/[0.08]
        bg-white/[0.04]
        p-4
        text-left
        transition
        hover:-translate-y-0.5
        hover:bg-white/[0.075]
        active:scale-[0.985]
      "
    >

      <div
        className="
          flex
          h-12
          w-12
          shrink-0
          items-center
          justify-center
          rounded-2xl
          bg-white/[0.07]
          text-xl
        "
      >
        {card.emoji}
      </div>

      <div className="min-w-0 flex-1">

        <div className="flex items-center gap-2">

          <p className="text-sm font-bold">
            {card.title}
          </p>

          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[9px] font-semibold text-white/30">
            {card.duration}s
          </span>

        </div>

        <p className="mt-1 line-clamp-2 text-xs leading-5 text-white/35">
          {card.description}
        </p>

      </div>

      <ChevronRight
        size={18}
        className="
          shrink-0
          text-white/20
          transition
          group-hover:translate-x-1
          group-hover:text-white/50
        "
      />

    </button>
  );
}

/*
|--------------------------------------------------------------------------
| ACTIVITY SCREEN
|--------------------------------------------------------------------------
*/

function ActivityScreen({
  card,
  remaining,
  finishActivity,
}) {
  const progress =
    card.duration > 0
      ? ((card.duration - remaining) / card.duration) * 100
      : 0;

  const Icon = card.icon;

  return (
    <div className="animate-[fadeUp_.4s_ease-out]">

      {/* Back label */}

      <div className="mb-8 flex items-center justify-between">

        <div className="flex items-center gap-2 text-xs font-semibold text-white/30">
          <div className="h-2 w-2 animate-pulse rounded-full bg-fuchsia-300" />
          tiny reset in progress
        </div>

        <span className="text-xs font-bold text-white/20">
          {remaining}s
        </span>

      </div>

      {/* Character */}

      <div className="mb-8 flex justify-center">
        <Character
          activity={card.id}
          size="large"
        />
      </div>

      {/* Title */}

      <div className="text-center">

        <div
          className="
            mx-auto
            mb-4
            flex
            h-12
            w-12
            items-center
            justify-center
            rounded-2xl
            bg-white/[0.07]
          "
        >
          <Icon
            size={23}
            className="text-cyan-300"
          />
        </div>

        <h1 className="text-3xl font-black tracking-tight">
          {card.title}
        </h1>

        <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-white/40">
          {card.description}
        </p>

      </div>

      {/* Timer */}

      <div className="mt-9">

        <div className="mb-2 flex justify-between text-[10px] font-bold uppercase tracking-wider text-white/20">
          <span>reset</span>
          <span>{Math.round(progress)}%</span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-white/[0.07]">

          <div
            className="
              h-full
              rounded-full
              bg-gradient-to-r
              from-cyan-300
              via-purple-300
              to-fuchsia-300
              transition-all
              duration-1000
              ease-linear
            "
            style={{
              width: `${progress}%`,
            }}
          />

        </div>

      </div>

      {/* Big number */}

      <div className="mt-8 text-center">

        <span className="text-7xl font-black tabular-nums tracking-tight">
          {remaining}
        </span>

        <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.3em] text-white/20">
          seconds
        </p>

      </div>

      {/* Instruction */}

      <div
        className="
          mt-7
          rounded-[22px]
          border
          border-white/[0.07]
          bg-white/[0.035]
          p-4
          text-center
        "
      >

        {card.id === "breathe" && (
          <div>
            <p className="text-sm font-bold">
              Breathe in...
            </p>
            <p className="mt-1 text-xs text-white/30">
              ...and slowly let it out.
            </p>
          </div>
        )}

        {card.id === "water" && (
          <div>
            <p className="text-sm font-bold">
              Go get that water 💧
            </p>
            <p className="mt-1 text-xs text-white/30">
              Future you will appreciate it.
            </p>
          </div>
        )}

        {card.id === "eyes" && (
          <div>
            <p className="text-sm font-bold">
              Find something far away 👀
            </p>
            <p className="mt-1 text-xs text-white/30">
              Give those eyes a proper break.
            </p>
          </div>
        )}

        {card.id === "move" && (
          <div>
            <p className="text-sm font-bold">
              Shake it out ✨
            </p>
            <p className="mt-1 text-xs text-white/30">
              Roll your shoulders and stretch.
            </p>
          </div>
        )}

      </div>

      {/* Skip */}

      <button
        type="button"
        onClick={finishActivity}
        className="
          mt-6
          w-full
          rounded-2xl
          border
          border-white/[0.08]
          bg-white/[0.035]
          px-5
          py-3
          text-xs
          font-semibold
          text-white/35
          transition
          hover:bg-white/[0.07]
          hover:text-white
        "
      >
        I'm ready already
      </button>

    </div>
  );
}

/*
|--------------------------------------------------------------------------
| COMPLETE SCREEN
|--------------------------------------------------------------------------
*/

function CompleteScreen({
  card,
  goHome,
  startActivity,
}) {
  return (
    <div className="animate-[fadeUp_.45s_ease-out] text-center">

      <div className="mb-8 flex justify-center">
        <Character
          complete
          size="large"
        />
      </div>

      <div
        className="
          mx-auto
          mb-4
          inline-flex
          items-center
          gap-2
          rounded-full
          border
          border-emerald-300/10
          bg-emerald-300/[0.08]
          px-3
          py-1.5
          text-[10px]
          font-bold
          uppercase
          tracking-wider
          text-emerald-300
        "
      >
        <Check size={13} />
        reset complete
      </div>

      <h1 className="text-4xl font-black tracking-tight">
        Look at you. ✨
      </h1>

      <p className="mx-auto mt-4 max-w-xs text-sm leading-6 text-white/40">
        You just gave yourself a little space.
        That's actually pretty important.
      </p>

      {/* Achievement */}

      <div
        className="
          mt-7
          rounded-[24px]
          border
          border-white/[0.08]
          bg-white/[0.035]
          p-5
        "
      >

        <div className="flex items-center gap-4">

          <div
            className="
              flex
              h-12
              w-12
              items-center
              justify-center
              rounded-2xl
              bg-orange-300/10
            "
          >
            <Flame
              size={22}
              fill="currentColor"
              className="text-orange-300"
            />
          </div>

          <div className="text-left">

            <p className="text-sm font-bold">
              3 day wellness streak
            </p>

            <p className="mt-1 text-xs text-white/30">
              Keep looking after yourself.
            </p>

          </div>

        </div>

      </div>

      {/* Buttons */}

      <button
        type="button"
        onClick={goHome}
        className="
          mt-6
          flex
          w-full
          items-center
          justify-center
          gap-2
          rounded-2xl
          bg-white
          px-6
          py-4
          font-bold
          text-black
          transition
          hover:bg-gray-100
          active:scale-[0.98]
        "
      >
        <Sparkles size={17} />
        Back to my space
      </button>

      {card && (
        <button
          type="button"
          onClick={() => startActivity(card)}
          className="
            mt-4
            text-sm
            font-semibold
            text-white/30
            transition
            hover:text-white
          "
        >
          Do it again
        </button>
      )}

    </div>
  );
}

/*
|--------------------------------------------------------------------------
| CHARACTER
|--------------------------------------------------------------------------
*/

function Character({
  mood,
  activity,
  complete,
  size = "large",
}) {
  const small = size === "small";

  return (
    <div className="relative">

      {/* Glow */}

      <div
        className={`
          absolute
          inset-[-35px]
          rounded-full
          blur-[50px]
          transition-all
          duration-700
          ${
            complete
              ? "bg-emerald-300/20"
              : "bg-fuchsia-300/15"
          }
        `}
      />

      {/* Character body */}

      <div
        className={`
          relative
          flex
          items-center
          justify-center
          rounded-[45%]
          bg-gradient-to-br
          from-fuchsia-300
          via-purple-400
          to-cyan-400
          shadow-[0_25px_80px_rgba(180,100,255,.22)]
          ${
            small
              ? "h-28 w-28"
              : "h-44 w-44"
          }
          ${
            activity === "breathe"
              ? "animate-[breathe_4s_ease-in-out_infinite]"
              : "animate-[float_4s_ease-in-out_infinite]"
          }
        `}
      >

        {/* Face */}

        <div
          className={`
            relative
            flex
            flex-col
            items-center
            justify-center
            rounded-full
            bg-[#f7f2ff]
            shadow-inner
            ${
              small
                ? "h-24 w-24"
                : "h-36 w-36"
            }
          `}
        >

          {/* Hair */}

          <div
            className="
              absolute
              -top-1
              left-3
              right-3
              h-12
              rounded-t-full
              rounded-b-[55%]
              bg-[#30243f]
            "
          />

          {/* Hair highlights */}

          <div className="absolute left-5 top-2 h-2 w-6 rotate-[-20deg] rounded-full bg-white/10" />

          <div className="absolute right-7 top-3 h-2 w-4 rotate-[20deg] rounded-full bg-white/10" />

          {/* Eyes */}

          <div
            className={`
              flex
              ${
                small
                  ? "gap-5"
                  : "gap-7"
              }
            `}
          >

            <span
              className={`
                rounded-full
                bg-[#242031]
                ${
                  small
                    ? "h-3 w-2.5"
                    : "h-4 w-3"
                }
              `}
            />

            <span
              className={`
                rounded-full
                bg-[#242031]
                ${
                  small
                    ? "h-3 w-2.5"
                    : "h-4 w-3"
                }
              `}
            />

          </div>

          {/* Cheeks */}

          <span className="absolute left-3 top-[59%] h-2.5 w-5 rounded-full bg-pink-300/40" />

          <span className="absolute right-3 top-[59%] h-2.5 w-5 rounded-full bg-pink-300/40" />

          {/* Mouth */}

          {complete ? (
            <div className="mt-3 h-4 w-9 rounded-b-full border-b-4 border-emerald-400" />
          ) : (
            <div className="mt-3 h-3 w-6 rounded-b-full border-b-2 border-[#30243f]" />
          )}

          {/* Heart */}

          <Heart
            size={small ? 14 : 18}
            fill="currentColor"
            className="
              absolute
              bottom-3
              right-0
              animate-[heart_2s_ease-in-out_infinite]
              text-pink-400
            "
          />

        </div>

        {/* Sparkles */}

        <div className="absolute -right-3 top-5 animate-[sparkle_2s_ease-in-out_infinite] text-lg">
          ✦
        </div>

        <div className="absolute -left-4 bottom-7 animate-[sparkle_2.5s_ease-in-out_infinite] text-sm text-white/70">
          ✦
        </div>

      </div>
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| MINI ACTION
|--------------------------------------------------------------------------
*/

function MiniAction({ icon: Icon, label }) {
  return (
    <button
      type="button"
      className="
        flex
        items-center
        justify-center
        gap-2
        rounded-2xl
        border
        border-white/[0.07]
        bg-white/[0.035]
        px-3
        py-3
        text-xs
        font-semibold
        text-white/35
        transition
        hover:bg-white/[0.07]
        hover:text-white
      "
    >
      <Icon size={14} />
      {label}
    </button>
  );
}

/*
|--------------------------------------------------------------------------
| ANIMATIONS
|--------------------------------------------------------------------------
*/

const animationStyles = `
  @keyframes fadeUp {
    from {
      opacity: 0;
      transform: translateY(14px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes float {
    0%, 100% {
      transform: translateY(0) rotate(0deg);
    }

    50% {
      transform: translateY(-7px) rotate(1deg);
    }
  }

  @keyframes breathe {
    0%, 100% {
      transform: scale(.96);
    }

    50% {
      transform: scale(1.04);
    }
  }

  @keyframes heart {
    0%, 100% {
      transform: scale(1);
    }

    50% {
      transform: scale(1.15);
    }
  }

  @keyframes sparkle {
    0%, 100% {
      opacity: .35;
      transform: scale(.8) rotate(0deg);
    }

    50% {
      opacity: 1;
      transform: scale(1.15) rotate(20deg);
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

/*
|--------------------------------------------------------------------------
| INJECT STYLES
|--------------------------------------------------------------------------
*/

if (typeof document !== "undefined") {
  const STYLE_ID = "wellness-young-people-styles";

  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");

    style.id = STYLE_ID;

    style.textContent = animationStyles;

    document.head.appendChild(style);
  }
}
