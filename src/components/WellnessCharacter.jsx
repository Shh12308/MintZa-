import React, { useEffect, useState } from "react";
import "./WellnessCharacter.css";

const MESSAGES = [
  {
    title: "Let's take a little pause 💛",
    text: "You've been scrolling for a while. Give your eyes and mind a tiny moment to rest.",
    icon: "🌿",
  },
  {
    title: "How about some water? 💧",
    text: "Take a sip of water, relax your shoulders, and come back when you're ready.",
    icon: "💧",
  },
  {
    title: "Give your eyes a break 👀",
    text: "Look away from your screen for a few seconds and let your eyes relax.",
    icon: "🌱",
  },
  {
    title: "Take a slow breath 🌬️",
    text: "Breathe in slowly, breathe out slowly. There's no rush.",
    icon: "☁️",
  },
  {
    title: "You've been here a while 💙",
    text: "A little break can help. Stretch, get some water, or simply look away from the screen.",
    icon: "✨",
  },
];

export default function WellnessCharacter() {
  const [visible, setVisible] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [canContinue, setCanContinue] = useState(false);
  const [message, setMessage] = useState(null);

  /*
   * ==========================================================
   * TEST MODE
   * ==========================================================
   *
   * Currently appears 3 seconds after opening the app.
   *
   * For production you can change:
   *
   * const SHOW_AFTER_MS = 25 * 60 * 1000;
   *
   * ==========================================================
   */

  useEffect(() => {
    const SHOW_AFTER_MS = 3000;

    const timer = setTimeout(() => {
      const selected =
        MESSAGES[
          Math.floor(Math.random() * MESSAGES.length)
        ];

      setMessage(selected);
      setVisible(true);
      setCountdown(5);
      setCanContinue(false);
    }, SHOW_AFTER_MS);

    return () => clearTimeout(timer);
  }, []);

  /*
   * ==========================================================
   * 5 SECOND COUNTDOWN
   * ==========================================================
   */

  useEffect(() => {
    if (!visible) return;

    if (countdown <= 0) {
      setCanContinue(true);
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((current) => current - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [visible, countdown]);

  /*
   * ==========================================================
   * CONTINUE
   * ==========================================================
   */

  const continueToMintza = () => {
    if (!canContinue) return;

    setVisible(false);
  };

  /*
   * ==========================================================
   * LONGER BREAK
   * ==========================================================
   */

  const takeLongerBreak = () => {
    setVisible(false);

    /*
     * Optional:
     * You can later use this to navigate to a
     * dedicated wellbeing/break page.
     */

    console.log("User chose to take a longer break");
  };

  if (!visible || !message) {
    return null;
  }

  return (
    <div className="wellness-overlay">

      {/* ======================================================
          BACKGROUND
      ====================================================== */}

      <div className="wellness-background">
        <div className="wellness-orb wellness-orb-one" />
        <div className="wellness-orb wellness-orb-two" />
        <div className="wellness-orb wellness-orb-three" />
      </div>

      {/* ======================================================
          CONTENT
      ====================================================== */}

      <div className="wellness-content">

        {/* Character */}
        <div className="wellness-character-stage">

          <div className="wellness-character-glow" />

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

              {/* Little arms */}
              <div className="character-arm character-arm-left" />
              <div className="character-arm character-arm-right" />

            </div>

            <div className="character-shadow" />

          </div>

          {/* Floating particles */}
          <span className="wellness-particle particle-one">
            ✦
          </span>

          <span className="wellness-particle particle-two">
            ·
          </span>

          <span className="wellness-particle particle-three">
            ✦
          </span>

          <span className="wellness-particle particle-four">
            ·
          </span>

        </div>

        {/* ====================================================
            MESSAGE
        ==================================================== */}

        <div className="wellness-card">

          <div className="wellness-icon">
            {message.icon}
          </div>

          <h1 className="wellness-title">
            {message.title}
          </h1>

          <p className="wellness-text">
            {message.text}
          </p>

          {/* ==================================================
              COUNTDOWN
          ================================================== */}

          {!canContinue ? (
            <div className="wellness-countdown-container">

              <div className="wellness-countdown">
                {countdown}
              </div>

              <p className="wellness-countdown-text">
                Take a moment...
              </p>

            </div>
          ) : (
            <div className="wellness-ready">

              <div className="wellness-ready-check">
                ✓
              </div>

              <span>
                Ready when you are
              </span>

            </div>
          )}

          {/* ==================================================
              ACTIONS
          ================================================== */}

          <div className="wellness-actions">

            <button
              type="button"
              className={`wellness-continue ${
                !canContinue
                  ? "wellness-continue-disabled"
                  : ""
              }`}
              disabled={!canContinue}
              onClick={continueToMintza}
            >
              Continue to Mintza
            </button>

            <button
              type="button"
              className="wellness-break"
              onClick={takeLongerBreak}
            >
              Take a longer break
            </button>

          </div>

          <p className="wellness-footer">
            Looking after yourself matters 💛
          </p>

        </div>

      </div>

    </div>
  );
}
:::

## `WellnessCharacter.css`

:::writing{variant="standard" id="28461" title="Full-screen WellnessCharacter.css"}
```css
/* ============================================================
   FULL SCREEN WELLNESS EXPERIENCE
   ============================================================ */

.wellness-overlay {
  position: fixed;

  inset: 0;

  width: 100vw;
  height: 100dvh;

  z-index: 999999;

  overflow: hidden;

  display: flex;
  align-items: center;
  justify-content: center;

  background:
    radial-gradient(
      circle at 50% 20%,
      rgba(120, 180, 165, 0.16),
      transparent 35%
    ),
    #09090b;

  color: white;

  animation: wellnessOverlayIn 0.45s ease-out;
}


/* ============================================================
   BACKGROUND
   ============================================================ */

.wellness-background {
  position: absolute;

  inset: 0;

  overflow: hidden;

  pointer-events: none;
}

.wellness-orb {
  position: absolute;

  border-radius: 50%;

  filter: blur(80px);

  opacity: 0.25;

  animation: wellnessOrbFloat 10s ease-in-out infinite;
}

.wellness-orb-one {
  width: 300px;
  height: 300px;

  top: -100px;
  left: -100px;

  background: rgba(100, 180, 160, 0.25);
}

.wellness-orb-two {
  width: 250px;
  height: 250px;

  right: -100px;
  bottom: -50px;

  background: rgba(100, 130, 190, 0.2);

  animation-delay: 2s;
}

.wellness-orb-three {
  width: 180px;
  height: 180px;

  right: 20%;
  top: 15%;

  background: rgba(170, 150, 210, 0.12);

  animation-delay: 4s;
}


/* ============================================================
   CONTENT
   ============================================================ */

.wellness-content {
  position: relative;

  z-index: 2;

  width: min(100%, 500px);

  max-height: 100dvh;

  padding:
    max(30px, env(safe-area-inset-top))
    24px
    max(30px, env(safe-area-inset-bottom))
    24px;

  display: flex;
  flex-direction: column;

  align-items: center;
  justify-content: center;

  text-align: center;

  overflow-y: auto;
}


/* ============================================================
   CHARACTER STAGE
   ============================================================ */

.wellness-character-stage {
  position: relative;

  width: 190px;
  height: 190px;

  margin-bottom: 8px;

  display: flex;
  align-items: center;
  justify-content: center;
}


/* ============================================================
   CHARACTER GLOW
   ============================================================ */

.wellness-character-glow {
  position: absolute;

  width: 150px;
  height: 150px;

  border-radius: 50%;

  background: rgba(150, 210, 190, 0.13);

  filter: blur(25px);

  animation: characterGlow 4s ease-in-out infinite;
}


/* ============================================================
   CHARACTER
   ============================================================ */

.wellness-character {
  position: relative;

  width: 125px;
  height: 140px;

  animation: characterFloat 4s ease-in-out infinite;
}


/* ============================================================
   BODY
   ============================================================ */

.character-body {
  position: absolute;

  left: 50%;
  bottom: 10px;

  width: 110px;
  height: 110px;

  transform: translateX(-50%);

  border-radius:
    50%
    50%
    45%
    45%;

  background:
    radial-gradient(
      circle at 35% 25%,
      rgba(255,255,255,0.98),
      rgba(235,247,242,0.95) 45%,
      rgba(205,230,222,0.98) 100%
    );

  border:
    2px solid rgba(255,255,255,0.65);

  box-shadow:
    inset 0 -12px 20px rgba(90,150,135,0.1),
    0 15px 35px rgba(0,0,0,0.2);
}


/* ============================================================
   FACE
   ============================================================ */

.character-face {
  position: absolute;

  left: 50%;
  top: 40px;

  width: 58px;
  height: 38px;

  transform: translateX(-50%);
}


/* ============================================================
   EYES
   ============================================================ */

.character-eye {
  position: absolute;

  top: 6px;

  width: 8px;
  height: 11px;

  border-radius: 50%;

  background: #364042;

  animation: characterBlink 5s infinite;
}

.character-eye-left {
  left: 8px;
}

.character-eye-right {
  right: 8px;
}


/* ============================================================
   SMILE
   ============================================================ */

.character-mouth {
  position: absolute;

  left: 50%;
  top: 19px;

  width: 17px;
  height: 9px;

  transform: translateX(-50%);

  border-bottom:
    2px solid #536263;

  border-radius:
    0 0 20px 20px;
}


/* ============================================================
   ARMS
   ============================================================ */

.character-arm {
  position: absolute;

  width: 30px;
  height: 13px;

  top: 66px;

  border-radius: 999px;

  background: #d8ebe5;
}

.character-arm-left {
  left: -15px;

  transform: rotate(25deg);
}

.character-arm-right {
  right: -15px;

  transform: rotate(-25deg);
}


/* ============================================================
   LEAVES
   ============================================================ */

.character-leaf {
  position: absolute;

  width: 45px;
  height: 25px;

  background:
    linear-gradient(
      135deg,
      rgba(165,215,195,0.95),
      rgba(110,175,150,0.9)
    );

  border-radius:
    100%
    0
    100%
    0;

  z-index: -1;
}

.character-leaf-left {
  left: 3px;
  top: 12px;

  transform: rotate(-30deg);
}

.character-leaf-right {
  right: 3px;
  top: 12px;

  transform:
    scaleX(-1)
    rotate(-30deg);
}


/* ============================================================
   SHADOW
   ============================================================ */

.character-shadow {
  position: absolute;

  left: 50%;
  bottom: 0;

  width: 80px;
  height: 13px;

  transform: translateX(-50%);

  border-radius: 50%;

  background: rgba(0,0,0,0.16);

  filter: blur(5px);

  z-index: -2;
}


/* ============================================================
   PARTICLES
   ============================================================ */

.wellness-particle {
  position: absolute;

  color: rgba(255,255,255,0.65);

  font-size: 18px;

  animation: particleFloat 3s ease-in-out infinite;
}

.particle-one {
  top: 10px;
  right: 10px;
}

.particle-two {
  left: 10px;
  top: 55px;

  animation-delay: 0.7s;
}

.particle-three {
  right: 20px;
  bottom: 25px;

  font-size: 12px;

  animation-delay: 1.4s;
}

.particle-four {
  left: 25px;
  bottom: 35px;

  animation-delay: 2s;
}


/* ============================================================
   CARD
   ============================================================ */

.wellness-card {
  width: 100%;

  padding: 24px;

  border-radius: 28px;

  background:
    rgba(255,255,255,0.045);

  border:
    1px solid rgba(255,255,255,0.08);

  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);

  box-shadow:
    0 20px 60px rgba(0,0,0,0.2);
}


/* ============================================================
   ICON
   ============================================================ */

.wellness-icon {
  width: 52px;
  height: 52px;

  margin: 0 auto 14px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 17px;

  background: rgba(255,255,255,0.07);

  font-size: 27px;
}


/* ============================================================
   TITLE
   ============================================================ */

.wellness-title {
  margin: 0;

  font-size: 27px;
  line-height: 1.2;

  font-weight: 750;

  letter-spacing: -0.03em;
}


/* ============================================================
   TEXT
   ============================================================ */

.wellness-text {
  margin: 12px auto 0;

  max-width: 370px;

  color: rgba(255,255,255,0.62);

  font-size: 15px;
  line-height: 1.55;
}


/* ============================================================
   COUNTDOWN
   ============================================================ */

.wellness-countdown-container {
  margin: 22px auto 0;
}

.wellness-countdown {
  width: 58px;
  height: 58px;

  margin: 0 auto;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 50%;

  background: rgba(255,255,255,0.07);

  border:
    1px solid rgba(255,255,255,0.1);

  font-size: 22px;
  font-weight: 700;

  font-variant-numeric: tabular-nums;
}

.wellness-countdown-text {
  margin: 8px 0 0;

  color: rgba(255,255,255,0.42);

  font-size: 11px;

  text-transform: uppercase;

  letter-spacing: 0.12em;
}


/* ============================================================
   READY
   ============================================================ */

.wellness-ready {
  margin: 22px auto 0;

  display: flex;
  align-items: center;
  justify-content: center;

  gap: 8px;

  color: rgba(255,255,255,0.6);

  font-size: 12px;
}

.wellness-ready-check {
  width: 20px;
  height: 20px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 50%;

  background: rgba(130,200,170,0.15);

  color: #9bd3ba;

  font-size: 11px;
}


/* ============================================================
   ACTIONS
   ============================================================ */

.wellness-actions {
  margin-top: 22px;

  display: flex;
  flex-direction: column;

  gap: 10px;
}


/* Continue */

.wellness-continue {
  width: 100%;

  min-height: 50px;

  border: none;
  border-radius: 999px;

  background: white;

  color: #101113;

  font-size: 14px;
  font-weight: 700;

  cursor: pointer;

  transition:
    transform 0.2s ease,
    opacity 0.2s ease;
}

.wellness-continue:hover:not(:disabled) {
  transform: translateY(-1px);
}

.wellness-continue:active:not(:disabled) {
  transform: scale(0.98);
}

.wellness-continue-disabled {
  opacity: 0.25;

  cursor: not-allowed;
}


/* Longer break */

.wellness-break {
  min-height: 44px;

  border: none;

  background: transparent;

  color: rgba(255,255,255,0.55);

  font-size: 13px;
  font-weight: 600;

  cursor: pointer;
}

.wellness-break:hover {
  color: white;
}


/* ============================================================
   FOOTER
   ============================================================ */

.wellness-footer {
  margin: 18px 0 0;

  color: rgba(255,255,255,0.28);

  font-size: 11px;
}


/* ============================================================
   ANIMATIONS
   ============================================================ */

@keyframes wellnessOverlayIn {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes characterFloat {
  0%,
  100% {
    transform: translateY(0) rotate(-2deg);
  }

  50% {
    transform: translateY(-10px) rotate(2deg);
  }
}

@keyframes characterGlow {
  0%,
  100% {
    opacity: 0.55;
    transform: scale(0.9);
  }

  50% {
    opacity: 1;
    transform: scale(1.08);
  }
}

@keyframes characterBlink {
  0%,
  45%,
  48%,
  100% {
    transform: scaleY(1);
  }

  46%,
  47% {
    transform: scaleY(0.1);
  }
}

@keyframes particleFloat {
  0%,
  100% {
    opacity: 0.3;
    transform: translateY(0);
  }

  50% {
    opacity: 0.9;
    transform: translateY(-8px);
  }
}

@keyframes wellnessOrbFloat {
  0%,
  100% {
    transform: translate(0, 0);
  }

  50% {
    transform: translate(20px, -20px);
  }
}


/* ============================================================
   MOBILE
   ============================================================ */

@media (max-width: 480px) {
  .wellness-content {
    padding-left: 18px;
    padding-right: 18px;
  }

  .wellness-character-stage {
    width: 160px;
    height: 160px;
  }

  .wellness-character {
    transform: scale(0.88);
  }

  .wellness-card {
    padding: 21px 18px;
  }

  .wellness-title {
    font-size: 24px;
  }

  .wellness-text {
    font-size: 14px;
  }
}


/* ============================================================
   SMALL HEIGHT PHONES
   ============================================================ */

@media (max-height: 700px) {
  .wellness-character-stage {
    transform: scale(0.75);
    margin-bottom: -20px;
  }

  .wellness-card {
    padding: 18px;
  }

  .wellness-title {
    font-size: 22px;
  }

  .wellness-text {
    margin-top: 8px;
  }

  .wellness-actions {
    margin-top: 15px;
  }

  .wellness-footer {
    margin-top: 10px;
  }
}


/* ============================================================
   REDUCED MOTION
   ============================================================ */

@media (prefers-reduced-motion: reduce) {
  .wellness-overlay,
  .wellness-character,
  .wellness-character-glow,
  .wellness-particle,
  .wellness-orb,
  .character-eye {
    animation: none;
  }
}
