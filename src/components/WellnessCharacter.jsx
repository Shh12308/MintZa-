import React, { useEffect, useState } from "react";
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

export default function WellnessCharacter() {
  const [visible, setVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    // =====================================================
    // TEST MODE
    // =====================================================
    // Character appears 3 seconds after opening the app.
    //
    // When you're ready for production, change this to:
    //
    // const SHOW_AFTER_MS = 25 * 60 * 1000;
    //
    // =====================================================

    const SHOW_AFTER_MS = 3000;

    const timer = setTimeout(() => {
      const random =
        MESSAGES[Math.floor(Math.random() * MESSAGES.length)];

      setMessage(random);
      setVisible(true);
      setExpanded(true);
    }, SHOW_AFTER_MS);

    return () => clearTimeout(timer);
  }, []);

  const dismiss = () => {
    setExpanded(false);

    setTimeout(() => {
      setVisible(false);
    }, 200);
  };

  const toggleMessage = () => {
    setExpanded((current) => !current);
  };

  if (!visible || !message) {
    return null;
  }

  return (
    <div className="wellness-character-container">
      {/* ===================================================
          MESSAGE
      =================================================== */}

      {expanded && (
        <div className="wellness-message">
          <button
            className="wellness-close"
            onClick={dismiss}
            aria-label="Close"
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

      {/* ===================================================
          CHARACTER
      =================================================== */}

      <button
        className="wellness-character-button"
        onClick={toggleMessage}
        aria-label="Wellness companion"
      >
        <div className="wellness-glow" />

        <div className="wellness-character">
          {/* Leaves */}
          <div className="character-leaf character-leaf-left" />
          <div className="character-leaf character-leaf-right" />

          {/* Body */}
          <div className="character-body">

            {/* Face */}
            <div className="character-face">
              <span className="character-eye character-eye-left" />
              <span className="character-eye character-eye-right" />

              <span className="character-mouth" />
            </div>

          </div>

          <div className="character-shadow" />
        </div>

        {/* Little floating sparkles */}
        <span className="wellness-spark spark-one">
          ✦
        </span>

        <span className="wellness-spark spark-two">
          ·
        </span>

        <span className="wellness-spark spark-three">
          ✦
        </span>
      </button>
    </div>
  );
}
