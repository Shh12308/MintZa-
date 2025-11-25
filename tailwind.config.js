// tailwind.config.js
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      keyframes: {
        // Rose falls
        roseFall: {
          '0%': { transform: 'translateY(-50px) rotate(0deg)', opacity: '0' },
          '50%': { opacity: '1' },
          '100%': { transform: 'translateY(200px) rotate(360deg)', opacity: '0' },
        },
        // Diamond pulse
        diamondPulse: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.8' },
          '50%': { transform: 'scale(1.3)', opacity: '1' },
        },
        // Shards fly
        shard1: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(-30px,-50px)', opacity: 0 } },
        shard2: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(40px,-60px)', opacity: 0 } },
        shard3: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(-50px,-30px)', opacity: 0 } },
        shard4: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(50px,-40px)', opacity: 0 } },
        shard5: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(-20px,-70px)', opacity: 0 } },
        shard6: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(30px,-80px)', opacity: 0 } },
        // Rocket launch
        rocketLaunch: {
          '0%': { transform: 'translateY(0)', opacity: 1 },
          '100%': { transform: 'translateY(-400px)', opacity: 0 },
        },
        smoke: {
          '0%': { transform: 'translateY(0) scale(0.5)', opacity: 0.7 },
          '100%': { transform: 'translateY(-100px) scale(1.2)', opacity: 0 },
        },
        // Gift box pop
        giftPop: {
          '0%': { transform: 'scale(0)', opacity: 0 },
          '50%': { transform: 'scale(1.2)', opacity: 1 },
          '100%': { transform: 'scale(1)', opacity: 1 },
        },
        // Confetti explode
        confetti1: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(-30px,-50px)', opacity: 0 } },
        confetti2: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(40px,-60px)', opacity: 0 } },
        confetti3: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(-50px,-30px)', opacity: 0 } },
        confetti4: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(50px,-40px)', opacity: 0 } },
        confetti5: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(-20px,-70px)', opacity: 0 } },
        confetti6: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(30px,-80px)', opacity: 0 } },
        confetti7: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(-40px,-60px)', opacity: 0 } },
        confetti8: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(50px,-70px)', opacity: 0 } },
        confetti9: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(-60px,-40px)', opacity: 0 } },
        confetti10: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(70px,-50px)', opacity: 0 } },
        confetti11: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(-80px,-60px)', opacity: 0 } },
        confetti12: { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(90px,-70px)', opacity: 0 } },
      },
      animation: {
        roseFall: 'roseFall 2s ease-in-out forwards',
        diamondPulse: 'diamondPulse 1.5s ease-in-out infinite',
        shard1: 'shard1 1s ease-out forwards',
        shard2: 'shard2 1s ease-out forwards',
        shard3: 'shard3 1s ease-out forwards',
        shard4: 'shard4 1s ease-out forwards',
        shard5: 'shard5 1s ease-out forwards',
        shard6: 'shard6 1s ease-out forwards',
        rocketLaunch: 'rocketLaunch 2s ease-in forwards',
        smoke: 'smoke 2s ease-out forwards',
        giftPop: 'giftPop 0.5s ease-out forwards',
        confetti1: 'confetti1 1s ease-out forwards',
        confetti2: 'confetti2 1s ease-out forwards',
        confetti3: 'confetti3 1s ease-out forwards',
        confetti4: 'confetti4 1s ease-out forwards',
        confetti5: 'confetti5 1s ease-out forwards',
        confetti6: 'confetti6 1s ease-out forwards',
        confetti7: 'confetti7 1s ease-out forwards',
        confetti8: 'confetti8 1s ease-out forwards',
        confetti9: 'confetti9 1s ease-out forwards',
        confetti10: 'confetti10 1s ease-out forwards',
        confetti11: 'confetti11 1s ease-out forwards',
        confetti12: 'confetti12 1s ease-out forwards',
      },
    },
  },
  plugins: [],
};
