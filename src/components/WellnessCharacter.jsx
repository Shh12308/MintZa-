import React, { useCallback, useEffect, useState } from "react";
import "./WellnessCharacter.css";

const MESSAGES = [
  {
    text: "Hey, you've been here a little while. Maybe take a tiny break? 💛",
    icon: "🌿",
  },
  {
    text: "Quick water check 💧 Have you had a drink recently?",
    icon: "💧",
  },
  {
    text: "Your eyes deserve a little break too. Look away from the screen for a moment 🌱",
    icon: "👀",
  },
  {
    text: "No rush. Stretch your shoulders and take a slow breath with me 🤍",
    icon: "🌬️",
  },
  {
    text: "You've been scrolling for a while. Want to pause for a minute?",
    icon: "☁️",
  },
  {
    text: "Tiny reminder: drink some water, relax your shoulders, and keep going when you're ready 💙",
    icon: "✨",
  },
];

const STORAGE_KEY = "mintza_wellness_last_shown";

const SHOW_AFTER_MS = 25 * 60 * 1000;
const MIN_REPEAT_MS = 45 * 60 * 1000;

export default function WellnessCharacter() {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const chooseMessage = useCallback(() => {
    const randomIndex = Math.floor(Math.random() * MESSAGES.length);
    return MESSAGES[randomIndex];
  }, []);

  const showReminder = useCallback(() => {
    const now = Date.now();
    const lastShown = Number(
      localStorage.getItem(STORAGE_KEY) || 0
    );

    if (lastShown && now - lastShown < MIN_REPEAT_MS) {
      return;
    }

    const selected = chooseMessage();

    setMessage(selected);
    setVisible(true);
    setExpanded(true);

    localStorage.setItem(STORAGE_KEY, String(now));

    // Automatically collapse the message after a while.
    window.setTimeout(() => {
      setExpanded(false);
    }, 9000);
  }, [chooseMessage]);

  useEffect(() => {
    const startedAt = Date.now();

    const timer = window.setTimeout(() => {
      const elapsed = Date.now() - startedAt;

      if (elapsed >= SHOW_AFTER_MS) {
        showReminder();
      }
    }, SHOW_AFTER_MS);

    return () => window.clearTimeout(timer);
  }, [showReminder]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState !== "visible") {
        return;
      }

      const lastShown = Number(
        localStorage.getItem(STORAGE_KEY) || 0
      );

      const timeSinceLastReminder = Date.now() - lastShown;

      if (
        timeSinceLastReminder > MIN_REPEAT_MS &&
        !visible
      ) {
        // Don't immediately interrupt the user when
        // they return to the app.
        window.setTimeout(() => {
          showReminder();
        }, 5000);
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [showReminder, visible]);

  const dismiss = () => {
    setExpanded(false);

    window.setTimeout(() => {
      setVisible(false);
    }, 250);
  };

  const toggleMessage = () => {
    if (!message) return;

    setExpanded((current) => !current);
  };

  if (!visible || !message) {
    return null;
  }

  return (
    <div
      className={`wellness-character-container ${
        expanded ? "is-expanded" : ""
      }`}
      aria-live="polite"
    >
      {expanded && (
        <div className="wellness-message">
          <button
            className="wellness-close"
            onClick={dismiss}
            aria-label="Dismiss reminder"
          >
            ×
          </button>

          <div className="wellness-message-icon">
            {message.icon}
          </div>

          <div className="wellness-message-content">
            <div className="wellness-message-title">
              Tiny reminder
            </div>

            <div className="wellness-message-text">
              {message.text}
            </div>

            <button
              className="wellness-message-action"
              onClick={dismiss}
            >
              I'm good 💛
            </button>
          </div>
        </div>
      )}

      <button
        className="wellness-character-button"
        onClick={toggleMessage}
        aria-label="Wellness reminder"
      >
        <div className="wellness-glow" />

        <div className="wellness-character">
          <div className="character-leaf character-leaf-left" />
          <div className="character-leaf character-leaf-right" />

          <div className="character-body">
            <div className="character-face">
              <span className="character-eye character-eye-left" />
              <span className="character-eye character-eye-right" />

              <span className="character-mouth" />
            </div>
          </div>

          <div className="character-shadow" />
        </div>

        <span className="wellness-spark spark-one">✦</span>
        <span className="wellness-spark spark-two">·</span>
        <span className="wellness-spark spark-three">✦</span>
      </button>
    </div>
  );
}
