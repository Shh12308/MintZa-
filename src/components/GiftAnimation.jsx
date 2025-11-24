import { useEffect, useState } from "react";

export default function GiftAnimation({ gift, onFinish }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // remove animation automatically after 2 seconds
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onFinish, 500); // small fade-out delay
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed bottom-10 left-1/2 -translate-x-1/2 pointer-events-none">
      {gift.type === "rose" && <RoseAnimation />}
      {gift.type === "diamond" && <DiamondAnimation />}
      {gift.type === "rocket" && <RocketAnimation />}
      {gift.type === "giftbox" && <GiftBoxAnimation />}
    </div>
  );
}

/* -------------------- ROSE -------------------- */
function RoseAnimation() {
  return (
    <div className="animate-roseFall opacity-100">
      <svg width="90" height="90" viewBox="0 0 24 24" fill="red">
        <path d="M12 2c2 0 4 2 4 4s-2 4-4 4-4-2-4-4 2-4 4-4zM6 22s2-6 6-6 6 6 6 6H6z" />
      </svg>
    </div>
  );
}

/* ------------------- DIAMOND ------------------- */
function DiamondAnimation() {
  return (
    <div className="relative flex justify-center">
      <div className="animate-diamondPulse">
        <svg width="120" height="120" viewBox="0 0 24 24" fill="#3ab7ff">
          <path d="M12 2l7 7-7 13L5 9l7-7z" />
        </svg>
      </div>

      {/* Shards */}
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className={`absolute w-3 h-3 bg-blue-300 rounded-full animate-shard${
            i + 1
          }`}
        ></div>
      ))}
    </div>
  );
}

/* ------------------- ROCKET ------------------- */
function RocketAnimation() {
  return (
    <div className="animate-rocketLaunch flex flex-col items-center">
      <svg width="100" height="100" viewBox="0 0 24 24" fill="#ff4b4b">
        <path d="M12 2c4 2 6 6 6 10s-2 8-6 10c-4-2-6-6-6-10s2-8 6-10z" />
        <circle cx="12" cy="12" r="3" fill="white" />
      </svg>

      {/* smoke */}
      <div className="w-6 h-6 bg-gray-300 rounded-full opacity-70 animate-smoke"></div>
    </div>
  );
}

/* ------------------ GIFT BOX ------------------ */
function GiftBoxAnimation() {
  return (
    <div className="animate-giftPop relative">
      <svg width="120" height="120" viewBox="0 0 24 24" fill="gold">
        <path d="M4 10h16v10H4V10zm2-6h4v4H6V4zm6 0h4v4h-4V4z" />
        <path d="M2 8h20v2H2z" fill="red" />
      </svg>

      {/* Confetti */}
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className={`absolute w-2 h-2 bg-pink-500 rounded-full animate-confetti${
            i + 1
          }`}
        ></div>
      ))}
    </div>
  );
}
