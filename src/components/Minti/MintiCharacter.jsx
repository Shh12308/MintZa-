import React from "react";

export default function MintiCharacter({
  animation = "idle",
  size = "normal",
}) {
  const sizes = {
    small: "w-14 h-14",
    normal: "w-20 h-20",
    large: "w-28 h-28",
  };

  const animations = {
    idle:
      "animate-[mintiFloat_3s_ease-in-out_infinite]",

    drink:
      "animate-[mintiBounce_1.2s_ease-in-out_infinite]",

    stretch:
      "animate-[mintiStretch_1.5s_ease-in-out_infinite]",

    sleep:
      "animate-[mintiSleep_3s_ease-in-out_infinite]",

    happy:
      "animate-[mintiHappy_1s_ease-in-out_infinite]",

    sit:
      "animate-[mintiFloat_4s_ease-in-out_infinite]",
  };

  return (
    <div
      className={`
        ${sizes[size] || sizes.normal}
        ${
          animations[animation] ||
          animations.idle
        }
        flex
        items-center
        justify-center
        rounded-full
        bg-gradient-to-br
        from-blue-400/20
        to-purple-500/20
        border
        border-white/10
        shadow-lg
        overflow-hidden
      `}
    >
      {/* Temporary character */}
      <div className="text-4xl select-none">
        🧸
      </div>
    </div>
  );
}
