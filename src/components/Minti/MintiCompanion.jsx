import React from "react";

import {
  useMinti,
} from "./useMinti";

import MintiNotification
  from "./MintiNotification";

export default function MintiCompanion() {
  const {
    reminder,
    dismissReminder,
    acceptReminder,
  } = useMinti();

  return (
    <>
      <MintiNotification
        reminder={reminder}
        onAccept={acceptReminder}
        onDismiss={dismissReminder}
      />

      <style>{`

        @keyframes mintiNotificationIn {
          0% {
            opacity: 0;
            transform:
              translateY(25px)
              scale(0.96);
          }

          100% {
            opacity: 1;
            transform:
              translateY(0)
              scale(1);
          }
        }

        @keyframes mintiFloat {
          0%,
          100% {
            transform:
              translateY(0);
          }

          50% {
            transform:
              translateY(-5px);
          }
        }

        @keyframes mintiBounce {
          0%,
          100% {
            transform:
              translateY(0)
              rotate(0deg);
          }

          50% {
            transform:
              translateY(-7px)
              rotate(-4deg);
          }
        }

        @keyframes mintiStretch {
          0%,
          100% {
            transform:
              scaleY(1);
          }

          50% {
            transform:
              scaleY(1.08);
          }
        }

        @keyframes mintiHappy {
          0%,
          100% {
            transform:
              scale(1)
              rotate(0deg);
          }

          25% {
            transform:
              scale(1.05)
              rotate(-4deg);
          }

          75% {
            transform:
              scale(1.05)
              rotate(4deg);
          }
        }

        @keyframes mintiSleep {
          0%,
          100% {
            transform:
              translateY(0);
            opacity: 1;
          }

          50% {
            transform:
              translateY(3px);
            opacity: 0.75;
          }
        }

      `}</style>
    </>
  );
}
