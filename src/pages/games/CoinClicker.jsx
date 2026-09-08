import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  Coins,
  ArrowLeft,
  Zap,
  MousePointer,
  Clock,
  Star,
  Trophy,
  Crown,
  Sparkles,
  Rocket,
} from "lucide-react";
import { useGameBalance } from "../../context/GameContext";
import { BACKEND } from "../../utils/api";

const SAVE_KEY = "coinClicker_save";

// Change this if your backend uses a different endpoint.
const COIN_CLICKER_ENDPOINT = `${BACKEND}/games/coin-clicker`;

const UPGRADES = [
  {
    id: "click_power",
    name: "Click Power",
    desc: "+1 coin per click",
    icon: MousePointer,
    baseCost: 10,
    costMultiplier: 1.5,
    effect: (level) => ({
      clicks: level,
    }),
  },
  {
    id: "auto_clicker",
    name: "Auto Clicker",
    desc: "+1 coin per second",
    icon: Clock,
    baseCost: 50,
    costMultiplier: 1.6,
    effect: (level) => ({
      perSecond: level,
    }),
  },
  {
    id: "coin_magnet",
    name: "Coin Magnet",
    desc: "+5 coins per second",
    icon: Sparkles,
    baseCost: 200,
    costMultiplier: 1.7,
    effect: (level) => ({
      perSecond: level * 5,
    }),
  },
  {
    id: "coin_factory",
    name: "Coin Factory",
    desc: "+25 coins per second",
    icon: Rocket,
    baseCost: 1000,
    costMultiplier: 1.8,
    effect: (level) => ({
      perSecond: level * 25,
    }),
  },
  {
    id: "golden_touch",
    name: "Golden Touch",
    desc: "3× click power",
    icon: Crown,
    baseCost: 5000,
    costMultiplier: 2,
    effect: (level) => ({
      clickMultiplier: Math.pow(3, level),
    }),
  },
  {
    id: "lucky_charm",
    name: "Lucky Charm",
    desc: "Chance for 10× clicks",
    icon: Star,
    baseCost: 2500,
    costMultiplier: 1.9,
    effect: (level) => ({
      luckyChance: Math.min(0.5, level * 0.1),
    }),
  },
];

const ACHIEVEMENTS = [
  {
    id: "click_100",
    name: "First Steps",
    desc: "Click 100 times",
    check: (s) => s.totalClicks >= 100,
    reward: 50,
    icon: "👣",
  },
  {
    id: "click_1000",
    name: "Click Master",
    desc: "Click 1,000 times",
    check: (s) => s.totalClicks >= 1000,
    reward: 500,
    icon: "🖱️",
  },
  {
    id: "click_10000",
    name: "Click Legend",
    desc: "Click 10,000 times",
    check: (s) => s.totalClicks >= 10000,
    reward: 5000,
    icon: "⚡",
  },
  {
    id: "coins_1000",
    name: "Penny Saver",
    desc: "Earn 1,000 coins",
    check: (s) => s.totalEarned >= 1000,
    reward: 100,
    icon: "🐷",
  },
  {
    id: "coins_10000",
    name: "Coin Collector",
    desc: "Earn 10,000 coins",
    check: (s) => s.totalEarned >= 10000,
    reward: 1000,
    icon: "💰",
  },
  {
    id: "coins_100000",
    name: "Coin Mogul",
    desc: "Earn 100,000 coins",
    check: (s) => s.totalEarned >= 100000,
    reward: 10000,
    icon: "👑",
  },
  {
    id: "coins_1000000",
    name: "Coin Billionaire",
    desc: "Earn 1,000,000 coins",
    check: (s) => s.totalEarned >= 1000000,
    reward: 100000,
    icon: "🌟",
  },
  {
    id: "upgrade_5",
    name: "Upgrader",
    desc: "Buy 5 upgrades",
    check: (s) => s.totalUpgrades >= 5,
    reward: 200,
    icon: "🔧",
  },
  {
    id: "upgrade_25",
    name: "Upgrade Addict",
    desc: "Buy 25 upgrades",
    check: (s) => s.totalUpgrades >= 25,
    reward: 2000,
    icon: "🛠️",
  },
  {
    id: "lucky",
    name: "Lucky!",
    desc: "Get a 10× lucky click",
    check: (s) => s.luckyClicks >= 1,
    reward: 500,
    icon: "🍀",
  },
  {
    id: "speed_100",
    name: "Speed Demon",
    desc: "100 coins/sec",
    check: (s) => s.perSecond >= 100,
    reward: 5000,
    icon: "🚀",
  },
  {
    id: "prestige_1",
    name: "Rebirth",
    desc: "Prestige once",
    check: (s) => s.prestigeCount >= 1,
    reward: 0,
    icon: "♻️",
  },
];

const DEFAULT_STATE = {
  coins: 0,
  totalClicks: 0,
  totalEarned: 0,
  totalUpgrades: 0,
  luckyClicks: 0,
  upgradeLevels: {},
  prestigeCount: 0,
  prestigeBonus: 1,
  unlockedAchievements: [],
};

const formatNumber = (value) => {
  if (
    value == null ||
    Number.isNaN(Number(value)) ||
    !Number.isFinite(Number(value))
  ) {
    return "0";
  }

  const n = Number(value);

  if (n < 1000) {
    return Math.floor(n).toString();
  }

  if (n < 1_000_000) {
    return `${(n / 1_000).toFixed(1)}K`;
  }

  if (n < 1_000_000_000) {
    return `${(n / 1_000_000).toFixed(2)}M`;
  }

  if (n < 1_000_000_000_000) {
    return `${(n / 1_000_000_000).toFixed(2)}B`;
  }

  return `${(n / 1_000_000_000_000).toFixed(2)}T`;
};

const sanitizeNumber = (value, fallback = 0) => {
  const n = Number(value);

  if (!Number.isFinite(n)) {
    return fallback;
  }

  return Math.max(0, n);
};

const sanitizeState = (data = {}) => {
  return {
    coins: sanitizeNumber(data.coins),
    totalClicks: Math.floor(
      sanitizeNumber(data.totalClicks)
    ),
    totalEarned: sanitizeNumber(data.totalEarned),
    totalUpgrades: Math.floor(
      sanitizeNumber(data.totalUpgrades)
    ),
    luckyClicks: Math.floor(
      sanitizeNumber(data.luckyClicks)
    ),
    upgradeLevels:
      data.upgradeLevels &&
      typeof data.upgradeLevels === "object"
        ? data.upgradeLevels
        : {},
    prestigeCount: Math.floor(
      sanitizeNumber(data.prestigeCount)
    ),
    prestigeBonus: Math.max(
      1,
      sanitizeNumber(data.prestigeBonus, 1)
    ),
    unlockedAchievements: Array.isArray(
      data.unlockedAchievements
    )
      ? data.unlockedAchievements
      : [],
  };
};

export default function CoinClicker() {
  const navigate = useNavigate();
  const { addBalance } = useGameBalance();

  const [coins, setCoins] = useState(
    DEFAULT_STATE.coins
  );

  const [totalClicks, setTotalClicks] = useState(
    DEFAULT_STATE.totalClicks
  );

  const [totalEarned, setTotalEarned] = useState(
    DEFAULT_STATE.totalEarned
  );

  const [totalUpgrades, setTotalUpgrades] = useState(
    DEFAULT_STATE.totalUpgrades
  );

  const [luckyClicks, setLuckyClicks] = useState(
    DEFAULT_STATE.luckyClicks
  );

  const [perSecond, setPerSecond] = useState(0);

  const [upgradeLevels, setUpgradeLevels] = useState(
    DEFAULT_STATE.upgradeLevels
  );

  const [prestigeCount, setPrestigeCount] = useState(
    DEFAULT_STATE.prestigeCount
  );

  const [prestigeBonus, setPrestigeBonus] = useState(
    DEFAULT_STATE.prestigeBonus
  );

  const [floatingTexts, setFloatingTexts] = useState([]);
  const [clickEffects, setClickEffects] = useState([]);

  const [showPrestige, setShowPrestige] = useState(false);
  const [newAchievement, setNewAchievement] =
    useState(null);

  const [unlockedAchievements, setUnlockedAchievements] =
    useState(new Set());

  const [combo, setCombo] = useState(0);

  const [backendStatus, setBackendStatus] =
    useState("loading");

  const coinRef = useRef(null);
  const comboTimerRef = useRef(null);

  const loadedRef = useRef(false);
  const savingRef = useRef(false);
  const saveTimerRef = useRef(null);

  const unlockedRef = useRef(new Set());

  /*
   * Prevents achievement rewards from being paid more than once.
   */
  const achievementRewardsRef = useRef(new Set());

  /*
   * Prevents accidentally crediting the global balance when
   * merely loading an existing backend save.
   */
  const balanceSyncedRef = useRef(false);

  /*
   * Keep the latest state available for backend saves.
   */
  const stateRef = useRef(DEFAULT_STATE);

  /*
   * Keep addBalance stable without forcing unrelated effects
   * to recreate timers when the context function changes.
   */
  const addBalanceRef = useRef(addBalance);

  useEffect(() => {
    addBalanceRef.current = addBalance;
  }, [addBalance]);

  /*
   * Build current save state.
   */
  const getSaveState = useCallback(() => {
    return {
      coins,
      totalClicks,
      totalEarned,
      totalUpgrades,
      luckyClicks,
      upgradeLevels,
      prestigeCount,
      prestigeBonus,
      unlockedAchievements: [
        ...unlockedAchievements,
      ],
    };
  }, [
    coins,
    totalClicks,
    totalEarned,
    totalUpgrades,
    luckyClicks,
    upgradeLevels,
    prestigeCount,
    prestigeBonus,
    unlockedAchievements,
  ]);

  /*
   * Keep stateRef current.
   */
  useEffect(() => {
    stateRef.current = getSaveState();
  }, [getSaveState]);

  /*
   * Read local save first so the game can start immediately.
   */
  useEffect(() => {
    let cancelled = false;

    const loadLocalSave = () => {
      try {
        const saved =
          localStorage.getItem(SAVE_KEY);

        if (!saved) {
          return null;
        }

        const parsed = JSON.parse(saved);

        return sanitizeState(parsed);
      } catch (error) {
        console.error(
          "Failed to load local Coin Clicker save:",
          error
        );

        return null;
      }
    };

    const applyState = (data) => {
      if (!data || cancelled) return;

      const state = sanitizeState(data);

      setCoins(state.coins);
      setTotalClicks(state.totalClicks);
      setTotalEarned(state.totalEarned);
      setTotalUpgrades(state.totalUpgrades);
      setLuckyClicks(state.luckyClicks);
      setUpgradeLevels(state.upgradeLevels);
      setPrestigeCount(state.prestigeCount);
      setPrestigeBonus(state.prestigeBonus);

      const achievements = new Set(
        state.unlockedAchievements
      );

      unlockedRef.current = achievements;

      setUnlockedAchievements(
        new Set(achievements)
      );

      stateRef.current = {
        ...state,
      };
    };

    const localState = loadLocalSave();

    if (localState) {
      applyState(localState);
    }

    /*
     * Backend load.
     *
     * Expected endpoint:
     * GET /games/coin-clicker
     *
     * Supported response shapes:
     * { ...gameState }
     * { data: { ...gameState } }
     * { game: { ...gameState } }
     */
    const loadBackend = async () => {
      try {
        const response = await fetch(
          COIN_CLICKER_ENDPOINT,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (!response.ok) {
          if (response.status === 404) {
            /*
             * No backend save exists yet.
             * LocalStorage remains the source until first save.
             */
            setBackendStatus("offline");
            return;
          }

          throw new Error(
            `Backend returned ${response.status}`
          );
        }

        const result = await response.json();

        const backendState =
          result?.data ||
          result?.game ||
          result;

        if (
          backendState &&
          typeof backendState === "object"
        ) {
          const state =
            sanitizeState(backendState);

          /*
           * Backend is authoritative when it has an
           * actual game state.
           */
          applyState(state);
        }

        setBackendStatus("connected");
      } catch (error) {
        console.warn(
          "Coin Clicker backend load failed. Using local save:",
          error
        );

        setBackendStatus("offline");
      } finally {
        if (!cancelled) {
          loadedRef.current = true;
        }
      }
    };

    loadBackend();

    return () => {
      cancelled = true;
    };
  }, []);

  /*
   * Save locally whenever state changes.
   */
  useEffect(() => {
    if (!loadedRef.current) return;

    const saveData = getSaveState();

    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify(saveData)
      );
    } catch (error) {
      console.error(
        "Failed to save Coin Clicker locally:",
        error
      );
    }
  }, [getSaveState]);

  /*
   * Save game state to backend.
   *
   * Expected endpoint:
   * PUT /games/coin-clicker
   *
   * If your backend uses POST instead, change method below.
   */
  const saveToBackend = useCallback(
    async (data = stateRef.current) => {
      if (!loadedRef.current) return;

      if (savingRef.current) {
        return;
      }

      savingRef.current = true;

      try {
        const response = await fetch(
          COIN_CLICKER_ENDPOINT,
          {
            method: "PUT",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify(
              sanitizeState(data)
            ),
          }
        );

        if (!response.ok) {
          throw new Error(
            `Backend returned ${response.status}`
          );
        }

        setBackendStatus("connected");
      } catch (error) {
        console.warn(
          "Failed to save Coin Clicker to backend:",
          error
        );

        setBackendStatus("offline");
      } finally {
        savingRef.current = false;
      }
    },
    []
  );

  /*
   * Debounced backend save.
   *
   * We don't send an HTTP request on every click.
   */
  useEffect(() => {
    if (!loadedRef.current) return;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      saveToBackend(getSaveState());
    }, 1000);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [getSaveState, saveToBackend]);

  /*
   * Save when the user leaves/hides the page.
   */
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "hidden" &&
        loadedRef.current
      ) {
        /*
         * localStorage is synchronous, so save it immediately.
         */
        try {
          localStorage.setItem(
            SAVE_KEY,
            JSON.stringify(stateRef.current)
          );
        } catch (error) {
          console.error(
            "Failed to save Coin Clicker:",
            error
          );
        }
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  /*
   * Calculate passive income.
   */
  useEffect(() => {
    let ps = 0;

    Object.entries(upgradeLevels).forEach(
      ([id, level]) => {
        const safeLevel = Number(level);

        if (
          !Number.isFinite(safeLevel) ||
          safeLevel <= 0
        ) {
          return;
        }

        const upgrade = UPGRADES.find(
          (item) => item.id === id
        );

        if (!upgrade) return;

        const effect =
          upgrade.effect(safeLevel);

        ps += effect.perSecond || 0;
      }
    );

    setPerSecond(ps * prestigeBonus);
  }, [upgradeLevels, prestigeBonus]);

  /*
   * Passive income.
   *
   * Runs once every second instead of every 100ms.
   * This avoids floating point drift and unnecessary renders.
   */
  useEffect(() => {
    if (perSecond <= 0) {
      return undefined;
    }

    const interval = setInterval(() => {
      const earned = perSecond;

      setCoins((current) => current + earned);
      setTotalEarned(
        (current) => current + earned
      );

      /*
       * Passive income is part of the local game balance.
       */
      addBalanceRef.current(earned);
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [perSecond]);

  /*
   * Calculate click power.
   */
  const getClickPower = useCallback(() => {
    let power = 1;
    let clickMultiplier = 1;

    Object.entries(upgradeLevels).forEach(
      ([id, level]) => {
        const safeLevel = Number(level);

        if (
          !Number.isFinite(safeLevel) ||
          safeLevel <= 0
        ) {
          return;
        }

        const upgrade = UPGRADES.find(
          (item) => item.id === id
        );

        if (!upgrade) return;

        const effect =
          upgrade.effect(safeLevel);

        power += effect.clicks || 0;

        clickMultiplier *=
          effect.clickMultiplier || 1;
      }
    );

    return Math.max(
      1,
      Math.floor(
        power *
          clickMultiplier *
          prestigeBonus *
          (1 + combo * 0.1)
      )
    );
  }, [
    upgradeLevels,
    prestigeBonus,
    combo,
  ]);

  /*
   * Achievement checker.
   */
  const checkAchievements = useCallback(
    (stats) => {
      ACHIEVEMENTS.forEach(
        (achievement) => {
          if (
            unlockedRef.current.has(
              achievement.id
            )
          ) {
            return;
          }

          if (!achievement.check(stats)) {
            return;
          }

          unlockedRef.current.add(
            achievement.id
          );

          setUnlockedAchievements(
            new Set(unlockedRef.current)
          );

          setNewAchievement(
            achievement
          );

          setTimeout(() => {
            setNewAchievement(
              (current) =>
                current?.id ===
                achievement.id
                  ? null
                  : current
            );
          }, 3000);

          /*
           * Achievement reward is paid once.
           */
          if (
            achievement.reward > 0 &&
            !achievementRewardsRef.current.has(
              achievement.id
            )
          ) {
            achievementRewardsRef.current.add(
              achievement.id
            );

            setCoins(
              (current) =>
                current + achievement.reward
            );

            setTotalEarned(
              (current) =>
                current + achievement.reward
            );

            addBalanceRef.current(
              achievement.reward
            );
          }
        }
      );
    },
    []
  );

  /*
   * Check achievements whenever important stats change.
   */
  useEffect(() => {
    if (!loadedRef.current) return;

    checkAchievements({
      totalClicks,
      totalEarned,
      totalUpgrades,
      luckyClicks,
      perSecond,
      prestigeCount,
    });
  }, [
    totalClicks,
    totalEarned,
    totalUpgrades,
    luckyClicks,
    perSecond,
    prestigeCount,
    checkAchievements,
  ]);

  /*
   * Handle coin click.
   */
  const handleClick = (event) => {
    const basePower = getClickPower();

    let earned = basePower;
    let isLucky = false;

    const luckyLevel =
      Number(
        upgradeLevels.lucky_charm || 0
      );

    if (luckyLevel > 0) {
      const luckyChance = Math.min(
        0.5,
        luckyLevel * 0.1
      );

      if (
        Math.random() <
        luckyChance
      ) {
        earned *= 10;
        isLucky = true;

        setLuckyClicks(
          (current) => current + 1
        );
      }
    }

    setCoins(
      (current) => current + earned
    );

    setTotalEarned(
      (current) => current + earned
    );

    setTotalClicks(
      (current) => current + 1
    );

    /*
     * Add the click reward to global balance exactly once.
     */
    addBalanceRef.current(earned);

    /*
     * Floating text.
     */
    const rect =
      coinRef.current?.getBoundingClientRect();

    if (rect) {
      const x =
        event.clientX -
        rect.left +
        (Math.random() - 0.5) * 60;

      const y =
        event.clientY -
        rect.top -
        20;

      const id = `${Date.now()}-${Math.random()}`;

      setFloatingTexts(
        (current) => [
          ...current.slice(-15),
          {
            id,
            x,
            y,
            text: `+${formatNumber(
              earned
            )}`,
            lucky: isLucky,
          },
        ]
      );

      setTimeout(() => {
        setFloatingTexts(
          (current) =>
            current.filter(
              (item) =>
                item.id !== id
            )
        );
      }, 1000);
    }

    /*
     * Particle effect.
     */
    const particleId = `${Date.now()}-${Math.random()}`;

    setClickEffects(
      (current) => [
        ...current.slice(-10),
        {
          id: particleId,
          x: event.clientX,
          y: event.clientY,
        },
      ]
    );

    setTimeout(() => {
      setClickEffects(
        (current) =>
          current.filter(
            (item) =>
              item.id !== particleId
          )
      );
    }, 600);

    /*
     * Combo.
     */
    setCombo(
      (current) =>
        Math.min(current + 1, 50)
    );

    clearTimeout(
      comboTimerRef.current
    );

    comboTimerRef.current =
      setTimeout(() => {
        setCombo(0);
      }, 1000);
  };

  /*
   * Buy upgrade.
   */
  const buyUpgrade = (upgrade) => {
    const level = Number(
      upgradeLevels[upgrade.id] || 0
    );

    const cost = Math.floor(
      upgrade.baseCost *
        Math.pow(
          upgrade.costMultiplier,
          level
        )
    );

    if (
      !Number.isFinite(cost) ||
      cost <= 0 ||
      coins < cost
    ) {
      return;
    }

    setCoins(
      (current) => current - cost
    );

    setUpgradeLevels(
      (current) => ({
        ...current,
        [upgrade.id]:
          Number(
            current[upgrade.id] || 0
          ) + 1,
      })
    );

    setTotalUpgrades(
      (current) => current + 1
    );
  };

  /*
   * Prestige requirement.
   */
  const nextPrestigeReq =
    10_000 *
    Math.pow(
      10,
      prestigeCount
    );

  const canPrestige =
    totalEarned >=
    nextPrestigeReq;

  /*
   * Prestige.
   */
  const handlePrestige = () => {
    if (!canPrestige) return;

    const nextPrestigeCount =
      prestigeCount + 1;

    const nextPrestigeBonus =
      prestigeBonus + 0.5;

    setPrestigeCount(
      nextPrestigeCount
    );

    setPrestigeBonus(
      nextPrestigeBonus
    );

    /*
     * Reset current run.
     *
     * Lifetime totalEarned and lifetime totalClicks
     * remain intact so achievements don't regress.
     */
    setCoins(0);
    setUpgradeLevels({});
    setTotalUpgrades(0);
    setLuckyClicks(0);
    setPerSecond(0);
    setCombo(0);

    setShowPrestige(false);

    /*
     * Save immediately after prestige.
     */
    const nextState = {
      ...stateRef.current,
      coins: 0,
      upgradeLevels: {},
      totalUpgrades: 0,
      luckyClicks: 0,
      prestigeCount: nextPrestigeCount,
      prestigeBonus: nextPrestigeBonus,
    };

    stateRef.current = nextState;

    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify(nextState)
      );
    } catch (error) {
      console.error(
        "Failed to save prestige locally:",
        error
      );
    }

    saveToBackend(nextState);
  };

  /*
   * Cleanup.
   */
  useEffect(() => {
    return () => {
      clearTimeout(
        comboTimerRef.current
      );

      if (saveTimerRef.current) {
        clearTimeout(
          saveTimerRef.current
        );
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white">
      {newAchievement && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-yellow-600 to-orange-600 px-6 py-3 rounded-xl shadow-2xl animate-bounce">
          <div className="flex items-center gap-3">
            <span className="text-3xl">
              {newAchievement.icon}
            </span>

            <div>
              <p className="font-black text-sm">
                Achievement Unlocked!
              </p>

              <p className="text-yellow-200 text-xs">
                {newAchievement.name}
              </p>

              {newAchievement.reward >
                0 && (
                <p className="text-yellow-100 text-xs font-bold">
                  +
                  {formatNumber(
                    newAchievement.reward
                  )}{" "}
                  coins
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {clickEffects.map(
        (particle) => (
          <div
            key={particle.id}
            className="fixed pointer-events-none z-40"
            style={{
              left: particle.x,
              top: particle.y,
            }}
          >
            {[...Array(6)].map(
              (_, index) => (
                <div
                  key={index}
                  className="absolute w-2 h-2 bg-yellow-400 rounded-full animate-ping"
                  style={{
                    transform: `
                      rotate(${index * 60}deg)
                      translateX(20px)
                    `,
                    animationDuration:
                      "0.5s",
                  }}
                />
              )
            )}
          </div>
        )
      )}

      <div className="bg-[#18181b] border-b border-[#2f2f35] p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button
            onClick={() =>
              navigate("/games")
            }
            className="flex items-center gap-2 text-[#adadb8] hover:text-white"
          >
            <ArrowLeft />
            Back
          </button>

          <div className="flex items-center gap-4">
            {prestigeCount > 0 && (
              <div className="flex items-center gap-1 text-orange-400 text-sm font-bold">
                <Crown className="w-4 h-4" />
                ×{prestigeBonus}
              </div>
            )}

            <div className="flex items-center gap-1 text-yellow-400 font-bold">
              <Coins className="w-5 h-5" />
              {formatNumber(coins)}
            </div>

            <div
              className={`text-[10px] font-bold ${
                backendStatus ===
                "connected"
                  ? "text-green-400"
                  : backendStatus ===
                    "loading"
                  ? "text-yellow-400"
                  : "text-[#56565f]"
              }`}
              title={
                backendStatus ===
                "connected"
                  ? "Game saved to backend"
                  : backendStatus ===
                    "loading"
                  ? "Connecting to backend..."
                  : "Using local save"
              }
            >
              ●{" "}
              {backendStatus ===
              "connected"
                ? "SYNCED"
                : backendStatus ===
                  "loading"
                ? "SYNCING"
                : "LOCAL"}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="flex flex-col items-center">
            <div className="grid grid-cols-3 gap-2 w-full mb-6">
              <div className="bg-[#18181b] rounded-xl p-3 text-center">
                <div className="text-xs text-[#adadb8]">
                  Per Click
                </div>

                <div className="text-lg font-bold text-yellow-400">
                  {formatNumber(
                    getClickPower()
                  )}
                </div>
              </div>

              <div className="bg-[#18181b] rounded-xl p-3 text-center">
                <div className="text-xs text-[#adadb8]">
                  Per Second
                </div>

                <div className="text-lg font-bold text-green-400">
                  {formatNumber(
                    perSecond
                  )}
                </div>
              </div>

              <div className="bg-[#18181b] rounded-xl p-3 text-center">
                <div className="text-xs text-[#adadb8]">
                  Total Clicks
                </div>

                <div className="text-lg font-bold text-blue-400">
                  {formatNumber(
                    totalClicks
                  )}
                </div>
              </div>
            </div>

            {combo > 2 && (
              <div className="mb-2 text-center animate-pulse">
                <span className="text-sm font-black text-orange-400">
                  🔥 {combo}x COMBO! (+
                  {combo * 10}% bonus)
                </span>
              </div>
            )}

            <div
              className="relative"
              ref={coinRef}
            >
              <button
                onClick={handleClick}
                aria-label="Click coin"
                className="w-48 h-48 rounded-full bg-gradient-to-br from-yellow-400 via-yellow-500 to-orange-500 hover:from-yellow-300 hover:via-yellow-400 hover:to-orange-400 active:scale-95 transition-all shadow-xl shadow-yellow-500/20 flex items-center justify-center select-none"
              >
                <Coins className="w-24 h-24 text-yellow-900" />
              </button>

              {floatingTexts.map(
                (text) => (
                  <div
                    key={text.id}
                    className={`absolute pointer-events-none font-black text-lg animate-float-up ${
                      text.lucky
                        ? "text-orange-400 text-2xl"
                        : "text-white"
                    }`}
                    style={{
                      left: text.x,
                      top: text.y,
                    }}
                  >
                    {text.lucky &&
                      "🍀 "}
                    {text.text}
                  </div>
                )
              )}
            </div>

            <p className="text-[#56565f] text-sm mt-4">
              Click the coin!
            </p>

            <button
              onClick={() => {
                if (canPrestige) {
                  setShowPrestige(
                    true
                  );
                }
              }}
              disabled={!canPrestige}
              className={`mt-4 px-6 py-2 rounded-lg text-sm font-bold border transition ${
                canPrestige
                  ? "border-orange-500 text-orange-400 hover:bg-orange-500/10"
                  : "border-[#2f2f35] text-[#56565f] cursor-not-allowed"
              }`}
            >
              <Crown className="w-4 h-4 inline mr-1" />
              Prestige (
              {prestigeCount})
            </button>
          </div>

          <div>
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Zap className="text-yellow-400" />
              Upgrades
            </h2>

            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2">
              {UPGRADES.map(
                (upgrade) => {
                  const level =
                    Number(
                      upgradeLevels[
                        upgrade.id
                      ] || 0
                    );

                  const cost =
                    Math.floor(
                      upgrade.baseCost *
                        Math.pow(
                          upgrade.costMultiplier,
                          level
                        )
                    );

                  const canAfford =
                    coins >= cost;

                  const Icon =
                    upgrade.icon;

                  return (
                    <button
                      key={
                        upgrade.id
                      }
                      onClick={() =>
                        buyUpgrade(
                          upgrade
                        )
                      }
                      disabled={
                        !canAfford
                      }
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                        canAfford
                          ? "bg-[#18181b] border-[#2f2f35] hover:border-yellow-500/50 hover:bg-yellow-500/5"
                          : "bg-[#18181b] border-[#1f1f23] opacity-60"
                      }`}
                    >
                      <div
                        className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${
                          canAfford
                            ? "bg-yellow-500/10 text-yellow-400"
                            : "bg-[#2f2f35] text-[#56565f]"
                        }`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm">
                            {
                              upgrade.name
                            }
                          </span>

                          <span className="text-xs text-[#adadb8]">
                            Lv.
                            {
                              level
                            }
                          </span>
                        </div>

                        <p className="text-xs text-[#56565f]">
                          {
                            upgrade.desc
                          }
                        </p>

                        {level >
                          0 && (
                          <div className="mt-1 h-1 bg-[#2f2f35] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-yellow-500 rounded-full transition-all"
                              style={{
                                width: `${
                                  Math.min(
                                    100,
                                    (level %
                                      10) *
                                      10 +
                                      10
                                  )
                                }%`,
                              }}
                            />
                          </div>
                        )}
                      </div>

                      <div
                        className={`shrink-0 px-3 py-1 rounded-lg text-sm font-bold ${
                          canAfford
                            ? "bg-yellow-500/10 text-yellow-400"
                            : "bg-[#2f2f35] text-[#56565f]"
                        }`}
                      >
                        <Coins className="w-3 h-3 inline" />{" "}
                        {formatNumber(
                          cost
                        )}
                      </div>
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>

        <div className="mt-8">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Trophy className="text-yellow-400" />
            Achievements (
            {
              unlockedAchievements.size
            }
            /
            {
              ACHIEVEMENTS.length
            }
            )
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {ACHIEVEMENTS.map(
              (achievement) => {
                const unlocked =
                  unlockedAchievements.has(
                    achievement.id
                  );

                return (
                  <div
                    key={
                      achievement.id
                    }
                    className={`p-3 rounded-xl border text-center transition ${
                      unlocked
                        ? "bg-yellow-500/10 border-yellow-500/30"
                        : "bg-[#18181b] border-[#1f1f23] opacity-50"
                    }`}
                  >
                    <div className="text-2xl mb-1">
                      {
                        achievement.icon
                      }
                    </div>

                    <div className="text-xs font-bold">
                      {
                        achievement.name
                      }
                    </div>

                    <div className="text-[10px] text-[#56565f]">
                      {
                        achievement.desc
                      }
                    </div>

                    {achievement.reward >
                      0 && (
                      <div
                        className={`text-[10px] mt-1 ${
                          unlocked
                            ? "text-yellow-400"
                            : "text-[#56565f]"
                        }`}
                      >
                        +
                        {formatNumber(
                          achievement.reward
                        )}
                      </div>
                    )}
                  </div>
                );
              }
            )}
          </div>
        </div>
      </div>

      {showPrestige && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#18181b] rounded-2xl p-6 max-w-sm w-full border border-[#2f2f35]">
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">
                ♻️
              </div>

              <h2 className="text-2xl font-black">
                Prestige
              </h2>

              <p className="text-[#adadb8] text-sm mt-2">
                Reset your upgrades
                and current run for a
                permanent{" "}
                <span className="text-orange-400 font-bold">
                  +0.5× bonus
                </span>{" "}
                to earnings.
              </p>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-[#adadb8]">
                  Current Bonus
                </span>

                <span className="text-orange-400 font-bold">
                  {prestigeBonus}×
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-[#adadb8]">
                  New Bonus
                </span>

                <span className="text-green-400 font-bold">
                  {prestigeBonus +
                    0.5}
                  ×
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-[#adadb8]">
                  Required
                </span>

                <span className="text-green-400">
                  {formatNumber(
                    totalEarned
                  )}{" "}
                  /{" "}
                  {formatNumber(
                    nextPrestigeReq
                  )}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() =>
                  setShowPrestige(
                    false
                  )
                }
                className="flex-1 py-3 rounded-xl border border-[#2f2f35] font-bold"
              >
                Cancel
              </button>

              <button
                onClick={
                  handlePrestige
                }
                disabled={
                  !canPrestige
                }
                className="flex-1 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-[#2f2f35] disabled:text-[#56565f] font-bold transition"
              >
                Prestige!
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes float-up {
          from {
            opacity: 1;
            transform: translateY(0);
          }

          to {
            opacity: 0;
            transform: translateY(-60px);
          }
        }

        .animate-float-up {
          animation: float-up 1s ease-out forwards;
        }
      `}</style>
    </div>
  );
}
