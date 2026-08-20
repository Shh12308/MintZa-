import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Coins, ArrowLeft, Magnet } from "lucide-react";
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
  const [gameState, setGameState] = useState("menu");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(
    parseInt(localStorage.getItem("coinCatcher_highscore") || "0")
  );
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [magnetActive, setMagnetActive] = useState(false);
  const [combo, setCombo] = useState(0);
  const [totalCoins, setTotalCoins] = useState(0);

  // --- ALL mutable game state lives in refs ---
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
  const animFrameRef = useRef(null);
  const gameStateRef = useRef("menu");
  const showLevelUpRef = useRef(false);
  const totalCoinsRef = useRef(0);
  const coinsPaidRef = useRef(false);

  const spawnItem = useCallback(() => {
    const rand = Math.random();
    let type;
    if (rand < 0.45) type = "coin";
    else if (rand < 0.6) type = "star";
    else if (rand < 0.7) type = "silver";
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
      speed: 2 + Math.random() * 2 + difficultyRef.current * 0.3,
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

  // --- Stable game loop: reads ONLY from refs, never from state ---
  const gameLoop = useCallback(() => {
    if (gameStateRef.current !== "playing") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    // Clear
    ctx.fillStyle = "#0e0e10";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Grid lines
    ctx.strokeStyle = "#1a1a1e";
    ctx.lineWidth = 1;
    for (let gy = 0; gy < CANVAS_HEIGHT; gy += 40) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(CANVAS_WIDTH, gy);
      ctx.stroke();
    }

    // Spawn
    spawnTimerRef.current++;
    const spawnRate = Math.max(15, 40 - difficultyRef.current * 3);
    if (spawnTimerRef.current >= spawnRate) {
      spawnItem();
      spawnTimerRef.current = 0;
    }

    const player = playerRef.current;
    const playerTop = CANVAS_HEIGHT - 30;
    const playerBot = CANVAS_HEIGHT - 10;

    // Items
    itemsRef.current = itemsRef.current.filter((item) => {
      // Magnet pull
      if (magnetRef.current && item.points > 0) {
        const dx = player.x - item.x;
        item.x += dx * 0.08;
      }

      item.y += item.speed;

      // Draw emoji
      ctx.font = `${item.size}px serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.emoji, item.x, item.y);

      // Collision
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
            livesRef.current--;
            setLives(livesRef.current);
            comboRef.current = 0;
            setCombo(0);
            addParticles(item.x, item.y, "#ff4444", 15);
            if (livesRef.current <= 0) {
              gameStateRef.current = "gameover";
              const finalScore = Math.floor(scoreRef.current);
              setGameState("gameover");
              const hs = parseInt(
                localStorage.getItem("coinCatcher_highscore") || "0"
              );
              if (finalScore > hs) {
                setHighScore(finalScore);
                localStorage.setItem(
                  "coinCatcher_highscore",
                  String(finalScore)
                );
              }
            }
          }
        } else if (item.type === "heart") {
          livesRef.current = Math.min(5, livesRef.current + 1);
          setLives(livesRef.current);
          addParticles(item.x, item.y, "#ff66aa");
        } else if (item.type === "magnet") {
          magnetRef.current = true;
          setMagnetActive(true);
          setTimeout(() => {
            magnetRef.current = false;
            setMagnetActive(false);
          }, 5000);
          addParticles(item.x, item.y, "#aa44ff");
        } else {
          // Scoring item
          comboRef.current++;
          setCombo(comboRef.current);
          const comboMult = 1 + Math.floor(comboRef.current / 10) * 0.5;
          const points = Math.floor(item.points * comboMult);
          scoreRef.current += points;
          totalCoinsRef.current += points;
          setScore(Math.floor(scoreRef.current));
          setTotalCoins(totalCoinsRef.current);

          // Level up check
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

      // Off screen
      if (item.y > CANVAS_HEIGHT + 50) {
        if (item.points > 0) {
          comboRef.current = 0;
          setCombo(0);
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
    grad.addColorStop(0, "#9146FF");
    grad.addColorStop(1, "#6B21A8");
    ctx.fillStyle = grad;
    drawRoundRect(ctx, player.x - player.width / 2, playerTop, player.width, 20, 5);

    // Shield bubble
    if (shieldRef.current) {
      ctx.strokeStyle = "rgba(68, 136, 255, 0.5)";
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
        ctx.arc(player.x, CANVAS_HEIGHT - 20, 80 + i * 30, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // --- HUD ---
    ctx.textBaseline = "top";

    // Score
    ctx.fillStyle = "white";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(String(Math.floor(scoreRef.current)), 10, 10);

    // Level
    ctx.font = "14px sans-serif";
    ctx.fillStyle = "#adadb8";
    ctx.fillText("Level " + String(levelRef.current), 10, 32);

    // Lives
    ctx.textAlign = "right";
    ctx.font = "20px serif";
    let hearts = "";
    for (let i = 0; i < livesRef.current; i++) hearts += "\u2764\uFE0F";
    ctx.fillText(hearts, CANVAS_WIDTH - 10, 10);

    // Combo
    if (comboRef.current >= 5) {
      ctx.textAlign = "center";
      ctx.font = "bold 16px sans-serif";
      ctx.fillStyle = "#ff8800";
      ctx.fillText(
        "\uD83D\uDD25 " + comboRef.current + "x Combo!",
        CANVAS_WIDTH / 2,
        10
      );
    }

    // Level-up banner
    if (showLevelUpRef.current) {
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(0, CANVAS_HEIGHT / 2 - 40, CANVAS_WIDTH, 80);
      ctx.fillStyle = "#9146FF";
      ctx.font = "bold 32px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        "LEVEL " + levelRef.current + "!",
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2
      );
    }

    // Continue loop
    if (gameStateRef.current === "playing") {
      animFrameRef.current = requestAnimationFrame(gameLoop);
    }
  }, [spawnItem, addParticles]);

  // --- Input ---
  const handleMove = useCallback((clientX) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const x = (clientX - rect.left) * scaleX;
    playerRef.current.x = Math.max(40, Math.min(CANVAS_WIDTH - 40, x));
  }, []);

  useEffect(() => {
    const onMouse = (e) => {
      if (gameStateRef.current === "playing") handleMove(e.clientX);
    };
    const onTouch = (e) => {
      if (gameStateRef.current === "playing") {
        e.preventDefault();
        handleMove(e.touches[0].clientX);
      }
    };
    window.addEventListener("mousemove", onMouse);
    window.addEventListener("touchmove", onTouch, { passive: false });
    return () => {
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("touchmove", onTouch);
    };
  }, [handleMove]);

  // --- Start / Restart ---
  const startGame = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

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
    gameStateRef.current = "playing";

    setScore(0);
    setLives(3);
    setLevel(1);
    setCombo(0);
    setMagnetActive(false);
    setTotalCoins(0);
    setGameState("playing");

    animFrameRef.current = requestAnimationFrame(gameLoop);
  }, [gameLoop]);

  // --- Pay out coins exactly once on game over ---
  useEffect(() => {
    if (
      gameState === "gameover" &&
      !coinsPaidRef.current &&
      totalCoinsRef.current > 0
    ) {
      coinsPaidRef.current = true;
      addBalance(totalCoinsRef.current);
    }
  }, [gameState, addBalance]);

  // --- Cleanup ---
  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // --- Stop loop when navigating away ---
  const handleBack = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    gameStateRef.current = "menu";
    navigate("/games");
  }, [navigate]);

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white flex flex-col items-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 text-[#adadb8] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" /> Back
          </button>
          <div className="flex items-center gap-2 text-yellow-400 font-bold">
            <Coins className="w-5 h-5" />
            {(balance ?? 0).toLocaleString()}
          </div>
        </div>

        <h1 className="text-2xl font-black text-center mb-2">Coin Catcher</h1>
        <p className="text-[#adadb8] text-center text-sm mb-4">
          Move to catch coins, avoid bombs!
        </p>

        {/* Canvas wrapper */}
        <div className="relative mx-auto" style={{ maxWidth: CANVAS_WIDTH }}>
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full rounded-xl border border-[#2f2f35]"
            style={{ aspectRatio: `${CANVAS_WIDTH}/${CANVAS_HEIGHT}` }}
          />

          {/* Menu overlay */}
          {gameState === "menu" && (
            <div className="absolute inset-0 bg-black/80 rounded-xl flex flex-col items-center justify-center gap-2">
              <div className="text-6xl mb-2">🪙</div>
              <h2 className="text-3xl font-black">Coin Catcher</h2>
              <p className="text-[#adadb8] text-sm">
                High Score: {highScore}
              </p>
              <div className="flex gap-3 my-4 text-2xl">
                <span title="+1 pt">🪙</span>
                <span title="+5 pt">⭐</span>
                <span title="+10 pt">🥇</span>
                <span title="+25 pt">💎</span>
                <span title="+1 life">❤️</span>
                <span title="5s magnet">🧲</span>
                <span title="Avoid!">💣</span>
              </div>
              <button
                onClick={startGame}
                className="bg-[#9146FF] hover:bg-[#7c3aed] active:scale-95 px-8 py-3 rounded-xl font-black text-lg transition-all"
              >
                PLAY
              </button>
            </div>
          )}

          {/* Game over overlay */}
          {gameState === "gameover" && (
            <div className="absolute inset-0 bg-black/80 rounded-xl flex flex-col items-center justify-center gap-1">
              <div className="text-5xl mb-2">💀</div>
              <h2 className="text-3xl font-black">Game Over!</h2>
              <p className="text-xl font-bold text-yellow-400 mt-2">
                Score: {score}
              </p>
              <p className="text-[#adadb8]">Level: {level}</p>
              <p className="text-[#adadb8]">High Score: {highScore}</p>
              {totalCoins > 0 && (
                <p className="text-green-400 font-bold mt-2">
                  +{totalCoins} coins earned!
                </p>
              )}
              <button
                onClick={startGame}
                className="bg-[#9146FF] hover:bg-[#7c3aed] active:scale-95 px-8 py-3 rounded-xl font-black text-lg transition-all mt-4"
              >
                PLAY AGAIN
              </button>
            </div>
          )}
        </div>

        {/* Magnet indicator */}
        {magnetActive && (
          <div className="flex justify-center mt-4">
            <div className="flex items-center gap-1.5 bg-purple-500/20 text-purple-400 px-4 py-1.5 rounded-full text-sm font-bold">
              <Magnet className="w-4 h-4" /> Magnet Active
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
