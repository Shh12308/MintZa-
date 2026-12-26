
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Coins, ArrowLeft, Magnet, Clock, Heart, Trophy } from "lucide-react";
import { useGameBalance } from "../../context/GameContext";

const ITEM_TYPES = {
  coin: { emoji: "🪙", points: 1, color: "#ffdd44", size: 40 },
  silver: { emoji: "🥈", points: 3, color: "#aaaaaa", size: 36 },
  gold: { emoji: "🥇", points: 10, color: "#ffd700", size: 44 },
  diamond: { emoji: "💎", points: 25, color: "#44ffff", size: 38 },
  bomb: { emoji: "💣", points: -1, color: "#ff4444", size: 42 },
  heart: { emoji: "❤️", points: 0, color: "#ff66aa", size: 36 },
  magnet: { emoji: "🧲", points: 0, color: "#aa44ff", size: 36 },
  star: { emoji: "⭐", points: 5, color: "#ffdd44", size: 38 },
};

const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;
const GAME_DURATION = 60;

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
}

export default function CoinCatcher() {
  const navigate = useNavigate();
  const { balance, addBalance } = useGameBalance();

  const canvasRef = useRef(null);
  const animFrameRef = useRef(null);
  const magnetTimeoutRef = useRef(null);

  const [gameState, setGameState] = useState("menu");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(
    parseInt(localStorage.getItem("coinCatcher_highscore") || "0", 10)
  );
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [magnetActive, setMagnetActive] = useState(false);
  const [combo, setCombo] = useState(0);
  const [totalCoins, setTotalCoins] = useState(0);

  const playerRef = useRef({ x: 200, width: 80, height: 20 });
  const itemsRef = useRef([]);
  const particlesRef = useRef([]);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const levelRef = useRef(1);
  const comboRef = useRef(0);
  const magnetRef = useRef(false);
  const shieldRef = useRef(false);
  const spawnTimerRef = useRef(0);
  const difficultyRef = useRef(1);
  const gameStateRef = useRef("menu");
  const showLevelUpRef = useRef(false);
  const totalCoinsRef = useRef(0);
  const coinsPaidRef = useRef(false);

  const spawnItem = useCallback(() => {
    const rand = Math.random();
    let type;

    if (rand < 0.45) type = "coin";
    else if (rand < 0.60) type = "star";
    else if (rand < 0.70) type = "silver";
    else if (rand < 0.78) type = "gold";
    else if (rand < 0.82) type = "diamond";
    else if (rand < 0.92) type = "bomb";
    else if (rand < 0.96) type = "heart";
    else type = "magnet";

    const def = ITEM_TYPES[type];

    itemsRef.current.push({
      x: Math.random() * (CANVAS_WIDTH - def.size) + def.size / 2,
      y: -def.size,
      type,
      emoji: def.emoji,
      points: def.points,
      color: def.color,
      size: def.size,
      speed: 3 + Math.random() * 2.5 + difficultyRef.current * 0.65,
    });
  }, []);

  const addParticles = useCallback((x, y, color, count = 8) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8 - 2,
        life: 1,
        color,
        size: Math.random() * 4 + 2,
      });
    }
  }, []);

  const gameLoop = useCallback(() => {
    if (gameStateRef.current !== "playing") return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#090914";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Background grid
    ctx.strokeStyle = "#19192b";
    ctx.lineWidth = 1;

    for (let gy = 0; gy < CANVAS_HEIGHT; gy += 40) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(CANVAS_WIDTH, gy);
      ctx.stroke();
    }

    // Spawn items more frequently as difficulty increases
    spawnTimerRef.current++;

    const spawnRate = Math.max(
      9,
      30 - difficultyRef.current * 3
    );

    if (spawnTimerRef.current >= spawnRate) {
      spawnItem();
      spawnTimerRef.current = 0;
    }

    const player = playerRef.current;
    const playerTop = CANVAS_HEIGHT - 30;
    const playerBot = CANVAS_HEIGHT - 10;

    itemsRef.current = itemsRef.current.filter((item) => {
      if (gameStateRef.current !== "playing") return false;

      // Magnet pulls scoring items towards the player
      if (magnetRef.current && item.points > 0) {
        const dx = player.x - item.x;
        item.x += dx * 0.08;
      }

      item.y += item.speed;

      ctx.font = `${item.size}px serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.emoji, item.x, item.y);

      // Collision detection
      if (
        item.y + item.size / 2 > playerTop &&
        item.y - item.size / 2 < playerBot &&
        item.x > player.x - player.width / 2 - 10 &&
        item.x < player.x + player.width / 2 + 10
      ) {
        if (item.type === "bomb") {
          if (shieldRef.current) {
            shieldRef.current = false;
            addParticles(item.x, item.y, "#4488ff");
          } else {
            livesRef.current = Math.max(0, livesRef.current - 1);
            setLives(livesRef.current);

            comboRef.current = 0;
            setCombo(0);

            addParticles(item.x, item.y, "#ff4444", 15);

            if (livesRef.current <= 0) {
              gameStateRef.current = "gameover";
              setGameState("gameover");
            }
          }
        } else if (item.type === "heart") {
          livesRef.current = Math.min(5, livesRef.current + 1);
          setLives(livesRef.current);
          addParticles(item.x, item.y, "#ff66aa");
        } else if (item.type === "magnet") {
          magnetRef.current = true;
          setMagnetActive(true);

          if (magnetTimeoutRef.current) {
            clearTimeout(magnetTimeoutRef.current);
          }

          magnetTimeoutRef.current = setTimeout(() => {
            magnetRef.current = false;
            setMagnetActive(false);
          }, 5000);

          addParticles(item.x, item.y, "#aa44ff");
        } else {
          comboRef.current++;
          setCombo(comboRef.current);

          const comboMult =
            1 + Math.floor(comboRef.current / 10) * 0.5;

          const points = Math.floor(item.points * comboMult);

          scoreRef.current += points;
          totalCoinsRef.current += points;

          setScore(Math.floor(scoreRef.current));
          setTotalCoins(totalCoinsRef.current);

          const newLevel = Math.floor(scoreRef.current / 100) + 1;

          if (newLevel > levelRef.current) {
            levelRef.current = newLevel;
            difficultyRef.current = 1 + (newLevel - 1) * 0.5;

            setLevel(newLevel);
            showLevelUpRef.current = true;

            setTimeout(() => {
              showLevelUpRef.current = false;
            }, 1500);
          }

          addParticles(item.x, item.y, item.color);
        }

        return false;
      }

      // Missing a scoring item costs one life
      if (item.y > CANVAS_HEIGHT + 50) {
        if (item.points > 0) {
          comboRef.current = 0;
          setCombo(0);

          livesRef.current = Math.max(0, livesRef.current - 1);
          setLives(livesRef.current);

          addParticles(
            item.x,
            CANVAS_HEIGHT - 25,
            "#ff4444",
            8
          );

          if (livesRef.current <= 0) {
            gameStateRef.current = "gameover";
            setGameState("gameover");
          }
        }

        return false;
      }

      return true;
    });

    // Particles
    particlesRef.current = particlesRef.current.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.2;
      p.life -= 0.03;

      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      return p.life > 0;
    });

    // Player paddle
    const grad = ctx.createLinearGradient(
      player.x - player.width / 2,
      playerTop,
      player.x + player.width / 2,
      playerBot
    );

    grad.addColorStop(0, "#b56bff");
    grad.addColorStop(1, "#7024d6");

    ctx.fillStyle = grad;

    drawRoundRect(
      ctx,
      player.x - player.width / 2,
      playerTop,
      player.width,
      20,
      8
    );

    // Shield
    if (shieldRef.current) {
      ctx.strokeStyle = "rgba(68, 136, 255, 0.6)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, CANVAS_HEIGHT - 20, 50, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Magnet rings
    if (magnetRef.current) {
      ctx.strokeStyle = "rgba(170, 68, 255, 0.3)";
      ctx.lineWidth = 2;

      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(
          player.x,
          CANVAS_HEIGHT - 20,
          80 + i * 30,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
    }

    // Canvas HUD
    ctx.textBaseline = "top";
    ctx.fillStyle = "white";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(String(Math.floor(scoreRef.current)), 12, 12);

    ctx.font = "14px sans-serif";
    ctx.fillStyle = "#adadb8";
    ctx.fillText("LEVEL " + levelRef.current, 12, 36);

    ctx.textAlign = "right";
    ctx.font = "20px serif";

    let hearts = "";
    for (let i = 0; i < livesRef.current; i++) {
      hearts += "❤️";
    }

    ctx.fillText(hearts, CANVAS_WIDTH - 12, 12);

    if (comboRef.current >= 5) {
      ctx.textAlign = "center";
      ctx.font = "bold 16px sans-serif";
      ctx.fillStyle = "#ff8800";

      ctx.fillText(
        "🔥 " + comboRef.current + "x COMBO!",
        CANVAS_WIDTH / 2,
        12
      );
    }

    if (showLevelUpRef.current) {
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(0, CANVAS_HEIGHT / 2 - 40, CANVAS_WIDTH, 80);

      ctx.fillStyle = "#b56bff";
      ctx.font = "bold 32px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.fillText(
        "LEVEL " + levelRef.current + "!",
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2
      );
    }

    if (gameStateRef.current === "playing") {
      animFrameRef.current = requestAnimationFrame(gameLoop);
    }
  }, [spawnItem, addParticles]);

  // Convert finger or mouse position into canvas coordinates
  const handleMove = useCallback((clientX) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const x = (clientX - rect.left) * scaleX;

    playerRef.current.x = Math.max(
      40,
      Math.min(CANVAS_WIDTH - 40, x)
    );
  }, []);

  // Start / restart
  const startGame = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }

    if (magnetTimeoutRef.current) {
      clearTimeout(magnetTimeoutRef.current);
    }

    scoreRef.current = 0;
    livesRef.current = 3;
    levelRef.current = 1;
    comboRef.current = 0;
    magnetRef.current = false;
    shieldRef.current = false;
    difficultyRef.current = 1;
    spawnTimerRef.current = 0;
    itemsRef.current = [];
    particlesRef.current = [];
    totalCoinsRef.current = 0;
    coinsPaidRef.current = false;
    showLevelUpRef.current = false;
    playerRef.current.x = 200;

    gameStateRef.current = "playing";

    setScore(0);
    setLives(3);
    setLevel(1);
    setCombo(0);
    setTimeLeft(GAME_DURATION);
    setMagnetActive(false);
    setTotalCoins(0);
    setGameState("playing");

    animFrameRef.current = requestAnimationFrame(gameLoop);
  }, [gameLoop]);

  // Countdown timer
  useEffect(() => {
    if (gameState !== "playing") return;

    const timer = setInterval(() => {
      setTimeLeft((current) => {
        if (current <= 1) {
          gameStateRef.current = "gameover";
          setGameState("gameover");
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState]);

  // Update high score and pay out coins once on game over
  useEffect(() => {
    if (gameState !== "gameover") return;

    const finalScore = Math.floor(scoreRef.current);
    const savedHighScore = parseInt(
      localStorage.getItem("coinCatcher_highscore") || "0",
      10
    );

    if (finalScore > savedHighScore) {
      setHighScore(finalScore);
      localStorage.setItem(
        "coinCatcher_highscore",
        String(finalScore)
      );
    }

    if (!coinsPaidRef.current && totalCoinsRef.current > 0) {
      coinsPaidRef.current = true;
      addBalance(totalCoinsRef.current);
    }
  }, [gameState, addBalance]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }

      if (magnetTimeoutRef.current) {
        clearTimeout(magnetTimeoutRef.current);
      }
    };
  }, []);

  const handleBack = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }

    if (magnetTimeoutRef.current) {
      clearTimeout(magnetTimeoutRef.current);
    }

    gameStateRef.current = "menu";
    navigate("/games");
  }, [navigate]);

  const handlePointerMove = (e) => {
    if (gameStateRef.current === "playing") {
      handleMove(e.clientX);
    }
  };

  const handlePointerDown = (e) => {
    if (gameStateRef.current === "playing") {
      handleMove(e.clientX);
    }
  };

  return (
    <div className="min-h-screen bg-[#080812] text-white flex flex-col items-center px-3 py-4 sm:px-5">
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-semibold">Back</span>
          </button>

          <div className="flex items-center gap-2 bg-yellow-400/10 border border-yellow-400/20 text-yellow-400 px-3 py-2 rounded-full font-bold text-sm">
            <Coins className="w-4 h-4" />
            {(balance ?? 0).toLocaleString()}
          </div>
        </div>

        {/* Title */}
        <div className="text-center mb-5">
          <div className="text-4xl mb-2">🪙</div>
          <h1 className="text-3xl font-black tracking-tight">
            Coin Catcher
          </h1>
          <p className="text-gray-400 text-sm mt-2">
            Catch coins. Dodge bombs. Beat your high score.
          </p>
        </div>

        {/* Game statistics */}
        <div className="grid grid-cols-4 gap-2 mb-3">
          <div className="bg-[#151525] border border-white/10 rounded-xl p-2 text-center">
            <div className="text-[10px] text-gray-400 uppercase font-bold">
              Score
            </div>
            <div className="text-lg font-black text-white">
              {score}
            </div>
          </div>

          <div className="bg-[#151525] border border-white/10 rounded-xl p-2 text-center">
            <div className="text-[10px] text-gray-400 uppercase font-bold">
              Time
            </div>
            <div className={`text-lg font-black ${timeLeft <= 10 && gameState === "playing" ? "text-red-400 animate-pulse" : "text-cyan-400"}`}>
              {timeLeft}s
            </div>
          </div>

          <div className="bg-[#151525] border border-white/10 rounded-xl p-2 text-center">
            <div className="text-[10px] text-gray-400 uppercase font-bold">
              Lives
            </div>
            <div className="text-lg font-black text-pink-400">
              {lives}/5
            </div>
          </div>

          <div className="bg-[#151525] border border-white/10 rounded-xl p-2 text-center">
            <div className="text-[10px] text-gray-400 uppercase font-bold">
              Level
            </div>
            <div className="text-lg font-black text-purple-400">
              {level}
            </div>
          </div>
        </div>

        {/* Game canvas */}
        <div className="relative mx-auto overflow-hidden rounded-2xl border border-purple-500/30 shadow-[0_0_35px_rgba(145,70,255,0.12)] bg-[#090914]">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            className="block w-full"
            style={{
              aspectRatio: `${CANVAS_WIDTH}/${CANVAS_HEIGHT}`,
              touchAction: "none",
              userSelect: "none",
            }}
          />

          {/* Menu */}
          {gameState === "menu" && (
            <div className="absolute inset-0 bg-[#080812]/95 flex flex-col items-center justify-center px-5 text-center">
              <div className="text-6xl mb-4">🪙</div>

              <h2 className="text-3xl font-black mb-2">
                Ready to Catch?
              </h2>

              <p className="text-gray-400 text-sm mb-5 max-w-xs">
                You have 60 seconds and 3 lives. Don't let the coins fall!
              </p>

              <div className="grid grid-cols-4 gap-4 text-3xl mb-6">
                <span title="Coin">🪙</span>
                <span title="Star">⭐</span>
                <span title="Gold">🥇</span>
                <span title="Diamond">💎</span>
                <span title="Heart">❤️</span>
                <span title="Magnet">🧲</span>
                <span title="Bomb">💣</span>
                <span title="Silver">🥈</span>
              </div>

              <div className="bg-white/5 rounded-xl p-3 w-full mb-5 text-sm text-gray-300">
                <p>🪙 Catch coins to score points</p>
                <p>💣 Avoid bombs and missed coins</p>
                <p>❤️ Hearts restore lost lives</p>
                <p>🧲 Magnets attract coins for 5 seconds</p>
              </div>

              <p className="text-xs text-yellow-400 mb-4">
                Best Score: {highScore}
              </p>

              <button
                onClick={startGame}
                className="w-full max-w-xs bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 active:scale-95 px-8 py-4 rounded-2xl font-black text-lg shadow-lg shadow-purple-900/30 transition-all"
              >
                PLAY NOW
              </button>
            </div>
          )}

          {/* Game over */}
          {gameState === "gameover" && (
            <div className="absolute inset-0 bg-[#080812]/95 flex flex-col items-center justify-center px-5 text-center">
              <div className="text-6xl mb-3">💀</div>

              <h2 className="text-3xl font-black">
                Game Over!
              </h2>

              <p className="text-gray-400 text-sm mt-2">
                {timeLeft === 0 ? "Time ran out!" : "You've run out of lives!"}
              </p>

              <div className="grid grid-cols-2 gap-3 w-full max-w-xs mt-6">
                <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                  <p className="text-xs text-gray-400">FINAL SCORE</p>
                  <p className="text-2xl font-black text-yellow-400">
                    {score}
                  </p>
                </div>

                <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                  <p className="text-xs text-gray-400">LEVEL</p>
                  <p className="text-2xl font-black text-purple-400">
                    {level}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-4 text-yellow-400 font-bold">
                <Trophy className="w-5 h-5" />
                High Score: {highScore}
              </div>

              {totalCoins > 0 && (
                <div className="mt-4 bg-green-500/10 border border-green-500/20 rounded-xl px-5 py-3 text-green-400 font-bold">
                  +{totalCoins} coins earned!
                </div>
              )}

              <button
                onClick={startGame}
                className="w-full max-w-xs bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 active:scale-95 px-8 py-4 rounded-2xl font-black text-lg mt-6 transition-all"
              >
                PLAY AGAIN
              </button>

              <button
                onClick={handleBack}
                className="text-gray-400 text-sm mt-4 hover:text-white"
              >
                Back to Games
              </button>
            </div>
          )}
        </div>

        {/* Active power-up */}
        {magnetActive && gameState === "playing" && (
          <div className="flex justify-center mt-4">
            <div className="flex items-center gap-2 bg-purple-500/15 border border-purple-500/30 text-purple-300 px-4 py-2 rounded-full text-sm font-bold">
              <Magnet className="w-4 h-4" />
              Magnet Active
            </div>
          </div>
        )}

        {/* Combo */}
        {combo >= 5 && gameState === "playing" && (
          <div className="text-center mt-3 text-orange-400 font-black text-sm">
            🔥 {combo} COMBO!
          </div>
        )}

        <p className="text-center text-gray-600 text-xs mt-5">
          Move your finger across the game to control your catcher.
        </p>
      </div>
    </div>
  );
}
