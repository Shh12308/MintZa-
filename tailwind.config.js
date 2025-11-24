/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],

  theme: {
    extend: {
      /* -------------------- KEYFRAMES -------------------- */
      keyframes: {
        /* 🌹 Rose Fall */
        roseFall: {
          "0%": { transform: "translateY(0)", opacity: "1" },
          "100%": { transform: "translateY(200px)", opacity: "0" }
        },

        /* 💎 Diamond Glow */
        diamondPulse: {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.35)" }
        },

        /* 💎 Diamond Shards (6 presets) */
        shard1: { "0%": { transform: "translate(0,0)" }, "100%": { transform: "translate(-40px,-60px)", opacity: "0" } },
        shard2: { "0%": { transform: "translate(0,0)" }, "100%": { transform: "translate(40px,-50px)", opacity: "0" } },
        shard3: { "0%": { transform: "translate(0,0)" }, "100%": { transform: "translate(-20px,-80px)", opacity: "0" } },
        shard4: { "0%": { transform: "translate(0,0)" }, "100%": { transform: "translate(20px,-90px)", opacity: "0" } },
        shard5: { "0%": { transform: "translate(0,0)" }, "100%": { transform: "translate(-50px,-40px)", opacity: "0" } },
        shard6: { "0%": { transform: "translate(0,0)" }, "100%": { transform: "translate(50px,-40px)", opacity: "0" } },

        /* 🚀 Rocket Launching */
        rocketLaunch: {
          "0%": { transform: "translateY(0)" },
          "100%": { transform: "translateY(-320px)" }
        },

        /* 🚀 Rocket Smoke */
        smoke: {
          "0%": { opacity: "0.8", transform: "scale(1)" },
          "100%": { opacity: "0", transform: "scale(2)" }
        },

        /* 🎁 Gift pop */
        giftPop: {
          "0%": { transform: "scale(0.4)", opacity: "0" },
          "100%": { transform: "scale(1.2)", opacity: "1" }
        },

        /* 🎊 Confetti animations (12 presets) */
        ...Array.from({ length: 12 }).reduce((acc, _, i) => {
          acc[`confetti${i + 1}`] = {
            "0%": { transform: "translate(0,0) rotate(0)", opacity: "1" },
            "100%": {
              transform: `translate(${(Math.random() * 200 - 100).toFixed(0)}px, 200px) rotate(${(Math.random() * 720).toFixed(0)}deg)`,
              opacity: "0"
            }
          };
          return acc;
        }, {}),
      },

      /* -------------------- ANIMATIONS -------------------- */
      animation: {
        roseFall: "roseFall 2s ease-out forwards",
        diamondPulse: "diamondPulse 1.5s ease-out infinite",

        shard1: "shard1 1.2s ease-out forwards",
        shard2: "shard2 1.2s ease-out forwards",
        shard3: "shard3 1.2s ease-out forwards",
        shard4: "shard4 1.2s ease-out forwards",
        shard5: "shard5 1.2s ease-out forwards",
        shard6: "shard6 1.2s ease-out forwards",

        rocketLaunch: "rocketLaunch 1.4s ease-out forwards",
        smoke: "smoke 1.5s ease-out forwards",
        giftPop: "giftPop 0.7s ease-out forwards",

        ...Array.from({ length: 12 }).reduce((acc, _, i) => {
          acc[`confetti${i + 1}`] = `confetti${i + 1} 1.3s ease-out forwards`;
          return acc;
        }, {}),
      },
    },
  },

  plugins: [],
};
