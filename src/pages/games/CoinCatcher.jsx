// src/pages/games/CoinCatcher.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Coins, ArrowLeft, Heart, Zap, Shield, Magnet } from "lucide-react";

const ITEM_TYPES = {
  coin: { emoji: "🪙", points: 1, color: "yellow", size: 40 },
  silver: { emoji: "🥈", points: 3, color: "gray", size: 36 },
  gold: { emoji: "🥇", points: 10, color: "gold", size: 44 },
  diamond: { emoji: "💎", points: 25, color: "cyan", size: 38 },
  bomb: { emoji: "💣", points: -1, color: "red", size: 42 },
  heart: { emoji: "❤️", points: 0, color: "pink", size: 36 },
  magnet: { emoji: "🧲", points: 0, color: "purple", size: 36 },
  star: { emoji: "⭐", points: 5, color: "yellow", size: 38 },
};

export default function CoinCatcher({ balance, onUpdateBalance }) {
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [gameState, setGameState] = useState("menu"); // menu, playing, gameover
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(parseInt(localStorage.getItem("coinCatcher_highscore") || "0"));
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [magnetActive, setMagnetActive] = useState(false);
  const [shieldActive, setShieldActive] = useState(false);
  const [combo, setCombo] = useState(0);
  const [totalCoins, setTotalCoins] = useState(0);
  const [showLevelUp, setShowLevelUp] = useState(false);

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

  const CANVAS_WIDTH = 400;
  const CANVAS_HEIGHT = 600;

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

    const itemDef = ITEM_TYPES[type];
    itemsRef.current.push({
      x: Math.random() * (CANVAS_WIDTH - itemDef.size) + itemDef.size / 2,
      y: -itemDef.size,
      type,
      ...itemDef,
      speed: 2 + Math.random() * 2 + difficultyRef.current * 0.3,
    });
  }, []);

  const addParticles = (x, y, color, count = 8) => {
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
  };

  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    // Clear
    ctx.fillStyle = "#0e0e10";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw grid lines for depth
    ctx.strokeStyle = "#1a1a1e";
    ctx.lineWidth = 1;
    for (let y = 0; y < CANVAS_HEIGHT; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // Spawn items
    spawnTimerRef.current++;
    const spawnRate = Math.max(15, 40 - difficultyRef.current * 3);
    if (spawnTimerRef.current >= spawnRate) {
      spawnItem();
      spawnTimerRef.current = 0;
    }

    // Update and draw items
    const player = playerRef.current;
    itemsRef.current = itemsRef.current.filter((item) => {
      // Magnet effect
      if (magnetRef.current && item.points > 0) {
        const dx = player.x - item.x;
        item.x += dx * 0.08;
      }

      item.y += item.speed;

      // Draw item
      ctx.font = `${item.size}px serif`;
      ctx.textAlign = "center";
      ctx.fillText(item.emoji, item.x, item.y);

      // Collision with player
      if (
        item.y + item.size / 2 > CANVAS_HEIGHT - 30 &&
        item.y - item.size / 2 < CANVAS_HEIGHT - 10 &&
        item.x > player.x - player.width / 2 - 10 &&
        item.x < player.x + player.width / 2 + 10
      ) {
        // Caught!
        if (item.type === "bomb") {
          if (shieldRef.current) {
            shieldRef.current = false;
            setShieldActive(false);
            addParticles(item.x, item.y, "#4488ff");
          } else {
            livesRef.current--;
            setLives(livesRef.current);
            comboRef.current = 0;
            setCombo(0);
            addParticles(item.x, item.y, "#ff4444", 15);
            if (livesRef.current <= 0) {
              setGameState("gameover");
              const finalScore = Math.floor(scoreRef.current);
              if (finalScore > highScore) {
                setHighScore(finalScore);
                localStorage.setItem("coinCatcher_highscore", finalScore.toString());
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
          // Score item
          comboRef.current++;
          setCombo(comboRef.current);
          const comboMult = 1 + Math.floor(comboRef.current / 10) * 0.5;
          const points = Math.floor(item.points * comboMult);
          scoreRef.current += points;
          setScore(Math.floor(scoreRef.current));
          setTotalCoins((t) => t + points);

          // Level up every 100 points
          const newLevel = Math.floor(scoreRef.current / 100) + 1;
          if (newLevel > levelRef.current) {
            levelRef.current = newLevel;
            difficultyRef.current = 1 + (newLevel - 1) * 0.5;
            setLevel(newLevel);
            setShowLevelUp(true);
            setTimeout(() => setShowLevelUp(false), 1500);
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

    // Update and draw particles
    particlesRef.current = particlesRef.current.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.2;
      p.life -= 0.03;

      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      return p.life > 0;
    });

    // Draw player (basket)
    const gradient = ctx.createLinearGradient(
      player.x - player.width / 2, CANVAS_HEIGHT - 30,
      player.x + player.width / 2, CANVAS_HEIGHT - 10
    );
    gradient.addColorStop(0, "#9146FF");
    gradient.addColorStop(1, "#6B21A8");
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(player.x - player.width / 2, CANVAS_HEIGHT - 30, player.width, 20, 5);
    ctx.fill();

    // Shield effect
    if (shieldRef.current) {
      ctx.strokeStyle = "rgba(68, 136, 255, 0.5)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, CANVAS_HEIGHT - 20, 50, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Magnet indicator
    if (magnetRef.current) {
      ctx.strokeStyle = "rgba(170, 68, 255, 0.3)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(player.x, CANVAS_HEIGHT - 20, 80 + i * 30, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // HUD
    ctx.fillStyle = "white";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`Score: ${Math.floor(scoreRef.current)}`, 10, 30);
    
    ctx.font = "14px sans-serif";
    ctx.fillStyle = "#adadb8";
    ctx.fillText(`Level ${levelRef.current}`, 10, 50);

    // Lives
    ctx.textAlign = "right";
    ctx.font = "20px serif";
    let heartsStr = "";
    for (let i = 0; i < livesRef.current; i++) heartsStr += "❤️";
    ctx.fillText(heartsStr, CANVAS_WIDTH - 10, 30);

    // Combo
    if (comboRef.current >= 5) {
      ctx.textAlign = "center";
      ctx.font = "bold 16px sans-serif";
      ctx.fillStyle = "#ff8800";
      ctx.fillText(`🔥 ${comboRef.current}x Combo!`, CANVAS_WIDTH / 2, 30);
    }

    // Level up notification
    if (showLevelUp) {
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(0, CANVAS_HEIGHT / 2 - 40, CANVAS_WIDTH, 80);
      ctx.fillStyle = "#9146FF";
      ctx.font = "bold 32px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`LEVEL ${level}!`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);
    }

    if (gameState === "playing") {
      animFrameRef.current = requestAnimationFrame(gameLoop);
    }
  }, [gameState, highScore, spawnItem]);

  // Handle mouse/touch
  const handleMove = (clientX) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const x = (clientX - rect.left) * scaleX;
    playerRef.current.x = Math.max(40, Math.min(CANVAS_WIDTH - 40, x));
  };

  useEffect(() => {
    const handleMouseMove = (e) => handleMove(e.clientX);
    const handleTouchMove = (e) => {
      e.preventDefault();
      handleMove(e.touches[0].clientX);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("touchmove", handleTouchMove, { passive: false });

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  // Start game
  const startGame = () => {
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

    setScore(0);
    setLives(3);
    setLevel(1);
    setCombo(0);
    setMagnetActive(false);
    setShieldActive(false);
    setTotalCoins(0);
    setGameState("playing");

    animFrameRef.current = requestAnimationFrame(gameLoop);
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Save coins when game ends
  useEffect(() => {
    if (gameState === "gameover" && totalCoins > 0) {
      onUpdateBalance?.(balance + totalCoins);
    }
  }, [gameState, totalCoins]);

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white flex flex-col items-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate("/games")} className="flex items-center gap-2 text-[#adadb8] hover:text-white">
            <ArrowLeft /> Back
          </button>
          <div className="flex items-center gap-2 text-yellow-400 font-bold">
            <Coins className="w-5 h-5" />
            {balance.toLocaleString()}
          </div>
        </div>

        <h1 className="text-2xl font-black text-center mb-2">Coin Catcher</h1>
        <p className="text-[#adadb8] text-center text-sm mb-4">Move to catch coins, avoid bombs!</p>

        <div className="relative mx-auto" style={{ maxWidth: CANVAS_WIDTH }}>
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full rounded-xl border border-[#2f2f35]"
            style={{ aspectRatio: `${CANVAS_WIDTH}/${CANVAS_HEIGHT}` }}
          />

          {/* Menu Overlay */}
          {gameState === "menu" && (
            <div className="absolute inset-0 bg-black/80 rounded-xl flex flex-col items-center justify-center">
              <div className="text-6xl mb-4">🪙</div>
              <h2 className="text-3xl font-black mb-2">Coin Catcher</h2>
              <p className="text-[#adadb8] text-sm mb-2">High Score: {highScore}</p>
              <div className="flex gap-3 mb-6 text-2xl">
                <span title="Coin">🪙</span>
                <span title="Star">⭐</span>
                <span title="Gold">🥇</span>
                <span title="Diamond">💎</span>
                <span title="Heart">❤️</span>
                <span title="Magnet">🧲</span>
                <span title="Bomb - Avoid!">💣</span>
              </div>
              <button
                onClick={startGame}
                className="bg-[#9146FF] hover:bg-[#7c3aed] px-8 py-3 rounded-xl font-black text-lg transition"
              >
                PLAY
              </button>
            </div>
          )}

          {/* Game Over Overlay */}
          {gameState === "gameover" && (
            <div className="absolute inset-0 bg-black/80 rounded-xl flex flex-col items-center justify-center">
              <div className="text-5xl mb-4">💀</div>
              <h2 className="text-3xl font-black mb-2">Game Over!</h2>
              <div className="space-y-1 text-center mb-6">
                <p className="text-xl font-bold text-yellow-400">Score: {score}</p>
                <p className="text-[#adadb8]">Level: {level}</p>
                <p className="text-[#adadb8]">High Score: {highScore}</p>
                <p className="text-green-400 font-bold mt-2">+{totalCoins} coins earned!</p>
              </div>
              <button
                onClick={startGame}
                className="bg-[#9146FF] hover:bg-[#7c3aed] px-8 py-3 rounded-xl font-black text-lg transition"
              >
                PLAY AGAIN
              </button>
            </div>
          )}
        </div>

        {/* Active Powerups */}
        <div className="flex gap-3 mt-4 justify-center">
          {magnetActive && (
            <div className="flex items-center gap-1 bg-purple-500/20 text-purple-400 px-3 py-1 rounded-full text-sm">
              <Magnet className="w-4 h-4" /> Magnet Active
            </div>
          )}
          {shieldActive && (
            <div className="flex items-center gap-1 bg-blue-500/20 text-blue-400 px-3 py-1 rounded-full text-sm">
              <Shield className="w-4 h-4" /> Shield Active
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
