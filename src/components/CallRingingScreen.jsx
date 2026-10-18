
import React, { useEffect, useRef } from "react";
import {
  Phone,
  PhoneOff,
  Video,
  Mic,
  MessageCircle,
} from "lucide-react";

export default function CallRingingScreen({
  direction = "outgoing", // "incoming" | "outgoing"
  callingUser,
  callType = "video", // "video" | "audio"
  status = "ringing", // "ringing" | "connecting"
  onAccept,
  onDecline,
  onCancel,
}) {
  const audioRef = useRef(null);

  const name =
    callingUser?.name ||
    callingUser?.username ||
    callingUser?.displayName ||
    "Contact";

  const avatar =
    callingUser?.avatar ||
    callingUser?.photoURL ||
    callingUser?.profilePicture ||
    callingUser?.image;

  const incoming = direction === "incoming";
  const videoCall = callType === "video";

  useEffect(() => {
    if (status !== "ringing") return;

    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.45;

    // Browsers may require a user gesture before playing audio.
    audio.play().catch(() => {});

    return () => {
      audio.pause();
      audio.currentTime = 0;
    };
  }, [status, direction]);

  return (
    <div className="fixed inset-0 z-[10000] flex flex-col
      items-center justify-between overflow-hidden
      bg-[#090b12] px-6 py-10 text-white">

      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-0 h-80 w-80
          rounded-full bg-violet-600/30 blur-[100px]" />
        <div className="absolute -right-24 top-1/3 h-80 w-80
          rounded-full bg-blue-500/25 blur-[110px]" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72
          rounded-full bg-fuchsia-500/15 blur-[100px]" />
      </div>

      <audio
        ref={audioRef}
        src="/sounds/call-ringing.mp3"
        loop
        preload="auto"
      />

      {/* Header */}
      <header className="relative z-10 flex w-full max-w-md
        items-center justify-between">
        <div className="flex items-center gap-2 text-sm
          font-medium text-white/75">
          <span className="h-2 w-2 animate-pulse rounded-full
            bg-green-400" />
          {incoming ? "Incoming call" : "Calling"}
        </div>

        <div className="rounded-full border border-white/10
          bg-white/10 px-3 py-1.5 text-xs text-white/75">
          {videoCall ? "Video call" : "Voice call"}
        </div>
      </header>

      {/* Caller identity */}
      <main className="relative z-10 flex flex-1 flex-col
        items-center justify-center text-center">

        <div className="relative mb-9 flex h-44 w-44
          items-center justify-center">
          {/* Animated rings */}
          <span className="absolute inset-0 rounded-full
            border border-white/20 animate-ping [animation-duration:2.4s]" />
          <span className="absolute inset-3 rounded-full
            border border-violet-300/30 animate-pulse" />
          <span className="absolute inset-6 rounded-full
            bg-gradient-to-br from-violet-500/25 to-blue-500/25
            blur-xl" />

          <div className="relative flex h-32 w-32
            items-center justify-center overflow-hidden
            rounded-full border border-white/20
            bg-gradient-to-br from-violet-500 to-blue-600
            text-5xl font-semibold shadow-2xl shadow-violet-950/50">
            {avatar ? (
              <img
                src={avatar}
                alt={name}
                className="h-full w-full object-cover"
              />
            ) : (
              name.charAt(0).toUpperCase()
            )}
          </div>
        </div>

        <h1 className="max-w-full truncate text-3xl
          font-semibold tracking-tight sm:text-4xl">
          {name}
        </h1>

        <p className="mt-4 flex items-center gap-2
          text-sm text-white/65">
          {incoming ? (
            <>
              <Phone size={15} />
              {status === "connecting"
                ? "Connecting…"
                : `Incoming ${videoCall ? "video" : "voice"} call`}
            </>
          ) : (
            <>
              {status === "connecting"
                ? "Connecting…"
                : "Ringing"}
              {status === "ringing" && (
                <span className="flex gap-1">
                  <span className="animate-bounce">.</span>
                  <span className="animate-bounce [animation-delay:150ms]">.</span>
                  <span className="animate-bounce [animation-delay:300ms]">.</span>
                </span>
              )}
            </>
          )}
        </p>

        {!incoming && status === "ringing" && (
          <p className="mt-2 text-xs text-white/35">
            Waiting for them to answer
          </p>
        )}
      </main>

      {/* Call controls */}
      <footer className="relative z-10 w-full max-w-md pb-4">
        {incoming ? (
          <div className="flex items-center justify-center gap-12">
            <button
              type="button"
              onClick={onDecline}
              className="flex flex-col items-center gap-3"
              aria-label="Decline call"
            >
              <span className="flex h-16 w-16 items-center
                justify-center rounded-full bg-red-500
                shadow-lg shadow-red-950/40 transition
                hover:scale-105 hover:bg-red-400">
                <PhoneOff size={27} />
              </span>
              <span className="text-xs text-white/75">
                Decline
              </span>
            </button>

            <button
              type="button"
              onClick={onAccept}
              className="flex flex-col items-center gap-3"
              aria-label="Accept call"
            >
              <span className="flex h-16 w-16 items-center
                justify-center rounded-full bg-green-500
                shadow-lg shadow-green-950/40
                animate-pulse transition hover:scale-105
                hover:bg-green-400">
                {videoCall ? <Video size={27} /> : <Phone size={27} />}
              </span>
              <span className="text-xs text-white/75">
                Accept
              </span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-12">
            <button
              type="button"
              onClick={onCancel}
              className="flex flex-col items-center gap-3"
              aria-label="Cancel call"
            >
              <span className="flex h-16 w-16 items-center
                justify-center rounded-full bg-red-500
                shadow-lg shadow-red-950/40 transition
                hover:scale-105 hover:bg-red-400">
                <PhoneOff size={27} />
              </span>
              <span className="text-xs text-white/75">
                Cancel
              </span>
            </button>
          </div>
        )}

        <p className="mt-8 text-center text-xs text-white/35">
          <Mic size={13} className="mr-1 inline" />
          {incoming
            ? "Your microphone starts when you accept"
            : "Your call is being placed securely"}
        </p>
      </footer>
    </div>
  );
}
