import React from "react";

import MintiCharacter
  from "./MintiCharacter";

export default function MintiNotification({
  reminder,
  onAccept,
  onDismiss,
}) {
  if (!reminder) {
    return null;
  }

  return (
    <div
      className="
        fixed
        left-1/2
        -translate-x-1/2

        bottom-24

        z-[9999]

        w-[calc(100%-24px)]
        max-w-md

        pointer-events-auto

        animate-[mintiNotificationIn_0.4s_ease-out]
      "
    >
      <div
        className="
          relative

          overflow-hidden

          rounded-3xl

          border
          border-white/10

          bg-[#17171b]/95

          backdrop-blur-xl

          shadow-2xl

          p-4
        "
      >
        {/* Soft glow */}

        <div
          className="
            absolute
            -top-16
            -right-16
            w-32
            h-32
            rounded-full
            bg-blue-500/10
            blur-3xl
            pointer-events-none
          "
        />

        <div className="relative flex gap-3">
          {/* Character */}

          <div className="flex-shrink-0">
            <MintiCharacter
              animation={
                reminder.animation
              }
              size="small"
            />
          </div>

          {/* Content */}

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3
                className="
                  text-sm
                  font-bold
                  text-white
                "
              >
                Minti
              </h3>

              <button
                onClick={onDismiss}
                className="
                  text-gray-500
                  hover:text-white
                  transition
                  text-lg
                  leading-none
                "
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <p
              className="
                text-sm
                font-semibold
                text-white
                mt-0.5
              "
            >
              {reminder.title}
            </p>

            <p
              className="
                text-xs
                text-gray-400
                leading-relaxed
                mt-1
              "
            >
              {reminder.message}
            </p>

            {/* Buttons */}

            <div className="flex gap-2 mt-3">
              <button
                onClick={onAccept}
                className="
                  px-4
                  py-2

                  rounded-full

                  bg-white
                  text-black

                  text-xs
                  font-bold

                  hover:bg-gray-200

                  active:scale-95

                  transition
                "
              >
                {reminder.primaryAction}
              </button>

              <button
                onClick={onDismiss}
                className="
                  px-4
                  py-2

                  rounded-full

                  bg-white/5
                  border
                  border-white/10

                  text-gray-400

                  text-xs
                  font-semibold

                  hover:bg-white/10
                  hover:text-white

                  transition
                "
              >
                {reminder.secondaryAction}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
