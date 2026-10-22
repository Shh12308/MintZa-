import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  TypeIcon, PencilIcon, SmileIcon, MusicIcon, ClockIcon, EyeIcon,
  ScissorsIcon, SearchIcon, RotateCwIcon, UndoIcon, XIcon, CheckIcon,
  PlayIcon, PauseIcon, InfinityIcon, LockIcon, RepeatIcon, NumberOneIcon,
} from "./SnapIcons.jsx";

const COLORS = ["#FFFFFF", "#00D6A0", "#FF4D8D", "#FFD166", "#8B7CFF", "#111827"];
const STICKERS = ["🔥", "❤️", "😂", "😍", "✨", "💯", "😎", "🥹", "💚", "🎉", "👀", "⭐", "🙏", "💀", "🤡", "👏"];
const TIMER_OPTIONS = [1, 2, 3, 5, 7, 10];
const VIEW_MODE_ICONS = {
  once: NumberOneIcon,
  replay: RepeatIcon,
  loop: InfinityIcon,
};
const VIEW_MODES = [
  { id: "once", label: "View Once", desc: "Disappears after viewing" },
  { id: "replay", label: "Replay", desc: "Can be replayed once" },
  { id: "loop", label: "Loop", desc: "Stays in the chat" },
];
const SOUNDS = [
  { id: "summer-vibes", name: "Summer Vibes", artist: "DJ Wave", category: "Trending", duration: "0:15" },
  { id: "chill-lofi", name: "Chill Lo-Fi Beat", artist: "Beat Maker", category: "Trending", duration: "0:30" },
  { id: "epic-build", name: "Epic Build Up", artist: "Cinematic FX", category: "Trending", duration: "0:20" },
  { id: "funny-laugh", name: "Funny Laugh", artist: "Sound FX", category: "Funny", duration: "0:03" },
  { id: "swoosh", name: "Swoosh Transition", artist: "Sound FX", category: "Funny", duration: "0:02" },
  { id: "bell-ding", name: "Bell Ding", artist: "Sound FX", category: "Funny", duration: "0:02" },
  { id: "applause", name: "Applause", artist: "Crowd FX", category: "Funny", duration: "0:05" },
  { id: "sad-violin", name: "Sad Violin", artist: "Dramatic", category: "Dramatic", duration: "0:08" },
  { id: "party-horn", name: "Party Horn", artist: "Celebration", category: "Dramatic", duration: "0:04" },
  { id: "heart-beat", name: "Heart Beat", artist: "Dramatic", category: "Dramatic", duration: "0:05" },
  { id: "ocean-wave", name: "Ocean Waves", artist: "Nature", category: "Ambient", duration: "0:30" },
  { id: "bird-chirp", name: "Bird Chirp", artist: "Nature", category: "Ambient", duration: "0:05" },
  { id: "rain", name: "Gentle Rain", artist: "Nature", category: "Ambient", duration: "0:30" },
  { id: "magic-sparkle", name: "Magic Sparkle", artist: "Fantasy", category: "Ambient", duration: "0:04" },
];
const SOUND_CATEGORIES = ["All", "Trending", "Funny", "Dramatic", "Ambient"];
const W = 900;
const H = 1200;

const TOOLS = [
  { id: "text", Icon: TypeIcon, label: "Text", kind: "panel" },
  { id: "draw", Icon: PencilIcon, label: "Draw", kind: "panel" },
  { id: "sticker", Icon: SmileIcon, label: "Sticker", kind: "panel" },
  { id: "music", Icon: MusicIcon, label: "Sound", kind: "panel" },
  { id: "timer", Icon: ClockIcon, label: "Timer", kind: "panel" },
  { id: "view", Icon: EyeIcon, label: "View", kind: "panel" },
  { id: "crop", Icon: ScissorsIcon, label: "Crop", kind: "panel" },
  { id: "adjust", Icon: SearchIcon, label: "Adjust", kind: "panel" },
  { id: "rotate", Icon: RotateCwIcon, label: "Rotate", kind: "action" },
  { id: "undo", Icon: UndoIcon, label: "Undo", kind: "action" },
];

export default function PhotoEditor({
  src,
  onDone,
  onCancel,
  initialTimer = 5,
  initialViewMode = "once",
  initialSound = null,
}) {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const drawingRef = useRef(false);
  const dragRef = useRef(null);
  const strokesRef = useRef([]);
  const audioCtxRef = useRef(null);

  const [angle, setAngle] = useState(0);
  const [scale, setScale] = useState(1);
  const [caption, setCaption] = useState("");
  const [captionStyle, setCaptionStyle] = useState("bold");
  const [captionPosition, setCaptionPosition] = useState({ x: 0.5, y: 0.25 });
  const [color, setColor] = useState("#FFFFFF");
  const [brushSize, setBrushSize] = useState(5);
  const [tool, setTool] = useState(null);
  const [stickers, setStickers] = useState([]);
  const [selectedSticker, setSelectedSticker] = useState(null);
  const [cropAspect, setCropAspect] = useState("free");
  const [cropSelection, setCropSelection] = useState(null);

  // Snap-level settings
  const [snapTimer, setSnapTimer] = useState(initialTimer);
  const [viewMode, setViewMode] = useState(initialViewMode);
  const [selectedSound, setSelectedSound] = useState(initialSound);
  const [soundSearch, setSoundSearch] = useState("");
  const [soundCategory, setSoundCategory] = useState("All");
  const [previewingSound, setPreviewingSound] = useState(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    if (/^https?:/i.test(src || "")) img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      imageRef.current = img;
      renderCanvas();
    };
    img.onerror = () => setError("This photo could not be opened for editing.");
    img.src = src;
    return () => { cancelled = true; };
  }, [src]);

  // ============================================================
  // SOUND PREVIEW (Web Audio API - generates tones)
  // ============================================================
  const previewSound = useCallback((sound) => {
    if (!sound) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();
      ctx.resume?.();

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      // Map sound category to tone type
      const freqMap = {
        "summer-vibes": 440, "chill-lofi": 330, "epic-build": 220,
        "funny-laugh": 880, "swoosh": 1200, "bell-ding": 660,
        "applause": 550, "sad-violin": 200, "party-horn": 784,
        "heart-beat": 100, "ocean-wave": 150, "bird-chirp": 1400,
        "rain": 300, "magic-sparkle": 1000,
      };
      osc.frequency.value = freqMap[sound.id] || 440;
      osc.type = sound.category === "Funny" ? "square" : sound.category === "Ambient" ? "sine" : "triangle";

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      osc.start(now);
      osc.stop(now + 0.6);
    } catch (e) {
      // Audio not available
    }

    setPreviewingSound(sound.id);
    setTimeout(() => setPreviewingSound(null), 700);
  }, []);

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = W;
    canvas.height = H;
    ctx.fillStyle = "#101216";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate((angle * Math.PI) / 180);
    const fit = Math.min(W / img.width, H / img.height) * scale;
    ctx.drawImage(img, -img.width * fit / 2, -img.height * fit / 2, img.width * fit, img.height * fit);
    ctx.restore();

    for (const stroke of strokesRef.current) {
      if (stroke.points.length < 2) continue;
      ctx.save();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * W, stroke.points[0].y * H);
      for (const p of stroke.points.slice(1)) ctx.lineTo(p.x * W, p.y * H);
      ctx.stroke();
      ctx.restore();
    }

    stickers.forEach((sticker) => {
      ctx.save();
      ctx.font = `${sticker.size || 76}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sticker.emoji, sticker.x * W, sticker.y * H);
      ctx.restore();
    });

    if (caption.trim()) {
      ctx.save();
      const fontSize = captionStyle === "small" ? 34 : 52;
      ctx.font = `${captionStyle === "italic" ? "italic " : ""}800 ${fontSize}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lines = caption.split("\n").slice(0, 4);
      const lineHeight = fontSize * 1.2;
      const maxWidth = W - 80;
      const measured = lines.map((line) => {
        let out = line;
        while (ctx.measureText(out).width > maxWidth && out.length > 1) out = `${out.slice(0, -2)}…`;
        return out;
      });
      const blockHeight = measured.length * lineHeight + 22;
      const x = captionPosition.x * W;
      const y = captionPosition.y * H;
      if (captionStyle === "box") {
        ctx.fillStyle = color === "#FFFFFF" ? "rgba(0,0,0,.72)" : color;
        ctx.fillRect(Math.max(12, x - W * 0.42), y - blockHeight / 2, W * 0.84, blockHeight);
        ctx.fillStyle = color === "#111827" ? "#FFFFFF" : "#101216";
      } else {
        ctx.lineWidth = 7;
        ctx.strokeStyle = captionStyle === "plain" ? "rgba(0,0,0,0)" : "rgba(0,0,0,.75)";
        ctx.fillStyle = color;
      }
      measured.forEach((line, i) => {
        const ly = y - ((measured.length - 1) * lineHeight) / 2 + i * lineHeight;
        if (captionStyle !== "box" && captionStyle !== "plain") ctx.strokeText(line, x, ly, maxWidth);
        ctx.fillText(line, x, ly, maxWidth);
      });
      ctx.restore();
    }
  }, [angle, scale, caption, captionStyle, color, captionPosition, stickers]);

  useEffect(() => { renderCanvas(); }, [renderCanvas]);

  const getPoint = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    };
  };

  const startInteraction = (event) => {
    const point = getPoint(event);
    if (tool === "draw") {
      event.preventDefault();
      drawingRef.current = true;
      canvasRef.current.setPointerCapture?.(event.pointerId);
      strokesRef.current.push({ color, size: brushSize * 2, points: [point] });
      renderCanvas();
      return;
    }
    if (tool === "crop") {
      event.preventDefault();
      canvasRef.current.setPointerCapture?.(event.pointerId);
      setCropSelection({ start: point, end: point });
      return;
    }
    // Drag caption when no draw/crop tool active and caption exists
    if ((!tool || tool === "text") && caption.trim() && Math.abs(point.x - captionPosition.x) < 0.35 && Math.abs(point.y - captionPosition.y) < 0.15) {
      event.preventDefault();
      canvasRef.current.setPointerCapture?.(event.pointerId);
      dragRef.current = { kind: "caption" };
      return;
    }
    const sticker = [...stickers].reverse().find((s) => Math.abs(point.x - s.x) < 0.09 && Math.abs(point.y - s.y) < 0.09);
    if (sticker) {
      event.preventDefault();
      canvasRef.current.setPointerCapture?.(event.pointerId);
      setSelectedSticker(sticker.id);
      dragRef.current = { kind: "sticker", id: sticker.id };
    } else {
      setSelectedSticker(null);
    }
  };

  const moveInteraction = (event) => {
    const point = getPoint(event);
    if (drawingRef.current) {
      strokesRef.current[strokesRef.current.length - 1].points.push(point);
      renderCanvas();
      return;
    }
    if (tool === "crop" && cropSelection) {
      setCropSelection((old) => old ? { ...old, end: point } : old);
      return;
    }
    if (dragRef.current?.kind === "caption") {
      setCaptionPosition({ x: point.x, y: point.y });
    } else if (dragRef.current?.kind === "sticker") {
      setStickers((old) => old.map((s) => s.id === dragRef.current.id ? { ...s, x: point.x, y: point.y } : s));
    }
  };

  const endInteraction = () => {
    drawingRef.current = false;
    dragRef.current = null;
  };

  const addSticker = (emoji) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setStickers((old) => [...old, { id, emoji, x: 0.5, y: 0.55, size: 78 }]);
    setSelectedSticker(id);
  };

  const applyCrop = () => {
    if (!cropSelection) return;
    const x1 = Math.min(cropSelection.start.x, cropSelection.end.x);
    const y1 = Math.min(cropSelection.start.y, cropSelection.end.y);
    const x2 = Math.max(cropSelection.start.x, cropSelection.end.x);
    const y2 = Math.max(cropSelection.start.y, cropSelection.end.y);
    if (x2 - x1 < 0.08 || y2 - y1 < 0.08) {
      setError("Drag across the photo to select a larger crop area.");
      return;
    }
    const target = cropAspect === "free" ? (x2 - x1) * W / ((y2 - y1) * H) : cropAspect === "square" ? 1 : cropAspect === "portrait" ? 3 / 4 : 4 / 3;
    let cw = x2 - x1;
    let ch = y2 - y1;
    const current = (cw * W) / (ch * H);
    if (cropAspect !== "free") {
      if (current > target) cw = (ch * H * target) / W;
      else ch = (cw * W) / (target * H);
    }
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const nx = Math.max(0, cx - cw / 2);
    const ny = Math.max(0, cy - ch / 2);
    const out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    out.getContext("2d").drawImage(canvasRef.current, nx * W, ny * H, cw * W, ch * H, 0, 0, W, H);
    const cropped = new Image();
    cropped.onload = () => {
      imageRef.current = cropped;
      setAngle(0); setScale(1); strokesRef.current = []; setStickers([]); setCaption("");
      setCaptionPosition({ x: 0.5, y: 0.25 }); setCropSelection(null); setTool(null);
      renderCanvas();
    };
    cropped.src = out.toDataURL("image/png");
  };

  const handleToolClick = (item) => {
    setError("");
    if (item.kind === "action") {
      if (item.id === "rotate") setAngle((a) => a + 90);
      else if (item.id === "undo") {
        if (tool === "sticker" && selectedSticker) {
          setStickers((old) => old.filter((s) => s.id !== selectedSticker));
          setSelectedSticker(null);
        } else if (strokesRef.current.length) {
          strokesRef.current.pop();
          renderCanvas();
        }
      }
      return;
    }
    // Toggle panel
    setTool((current) => (current === item.id ? null : item.id));
    setCropSelection(null);
  };

  const exportImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas || busy) return;
    setBusy(true);
    setError("");
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.94));
      if (!blob) throw new Error("Could not export this edit. Try another photo.");
      await onDone?.(blob, { timer: snapTimer, viewMode, sound: selectedSound });
    } catch (e) {
      setError(e.message || "Could not export this edit.");
      setBusy(false);
    }
  };

  const cropOverlay = cropSelection ? {
    left: `${Math.min(cropSelection.start.x, cropSelection.end.x) * 100}%`,
    top: `${Math.min(cropSelection.start.y, cropSelection.end.y) * 100}%`,
    width: `${Math.abs(cropSelection.end.x - cropSelection.start.x) * 100}%`,
    height: `${Math.abs(cropSelection.end.y - cropSelection.start.y) * 100}%`,
  } : null;

  const filteredSounds = SOUNDS.filter((s) => {
    const matchCat = soundCategory === "All" || s.category === soundCategory;
    const matchSearch = !soundSearch.trim() ||
      s.name.toLowerCase().includes(soundSearch.toLowerCase()) ||
      s.artist.toLowerCase().includes(soundSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  const activeViewMode = VIEW_MODES.find((v) => v.id === viewMode) || VIEW_MODES[0];

  const renderContextPanel = () => {
    if (!tool) return null;

    if (tool === "text") {
      return (
        <div className="space-y-2.5">
          <textarea value={caption} onChange={(e) => setCaption(e.target.value.slice(0, 120))} rows={2} maxLength={120} placeholder="Add a caption… drag it on the photo ✨" className="w-full resize-none rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#00D6A0]" />
          <div className="flex flex-wrap items-center gap-2">
            {[{id:"bold",label:"Bold"},{id:"plain",label:"Clean"},{id:"box",label:"Highlight"},{id:"italic",label:"Italic"},{id:"small",label:"Small"}].map((s) => (
              <button key={s.id} type="button" onClick={() => setCaptionStyle(s.id)} className={`rounded-lg px-2.5 py-1 text-xs font-bold ${captionStyle === s.id ? "bg-white text-black" : "bg-white/5 text-white/70"}`}>{s.label}</button>
            ))}
            <div className="ml-auto flex gap-1.5">
              {COLORS.map((c) => (
                <button key={c} type="button" onClick={() => setColor(c)} className={`h-6 w-6 rounded-full border-2 ${color === c ? "border-[#00D6A0]" : "border-white/20"}`} style={{ backgroundColor: c }} />
              ))}
            </div>
            <span className="text-xs text-white/40">{caption.length}/120</span>
          </div>
          <p className="text-[11px] text-white/40">Tip: drag the text on the photo to reposition it.</p>
        </div>
      );
    }
    if (tool === "draw") {
      return (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            {COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} className={`h-8 w-8 rounded-full border-2 ${color === c ? "border-[#00D6A0] ring-2 ring-[#00D6A0]/30" : "border-white/20"}`} style={{ backgroundColor: c }} />
            ))}
            <label className="ml-auto flex items-center gap-2 text-xs text-white/60">Size <input type="range" min="2" max="12" value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="w-24 accent-[#00D6A0]" /></label>
          </div>
          <p className="text-[11px] text-white/40">Draw directly on the photo. Tap Undo to remove the last stroke.</p>
        </div>
      );
    }
    if (tool === "sticker") {
      return (
        <div className="space-y-2.5">
          <div className="grid grid-cols-8 gap-1.5">{STICKERS.map((emoji) => (
            <button key={emoji} type="button" onClick={() => addSticker(emoji)} className="rounded-lg border border-white/10 bg-white/5 py-1.5 text-xl transition hover:bg-white/10">{emoji}</button>
          ))}</div>
          {selectedSticker && (
            <button type="button" onClick={() => { setStickers((old) => old.filter((s) => s.id !== selectedSticker)); setSelectedSticker(null); }} className="rounded-lg bg-white/5 px-3 py-1.5 text-xs font-bold">Remove selected sticker</button>
          )}
          <p className="text-[11px] text-white/40">Tap to add, then drag stickers on the photo.</p>
        </div>
      );
    }
    if (tool === "music") {
      return (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <input type="text" value={soundSearch} onChange={(e) => setSoundSearch(e.target.value)} placeholder="Search sounds…" className="flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#00D6A0]" />
            {selectedSound && (
              <button type="button" onClick={() => setSelectedSound(null)} className="rounded-lg bg-white/5 px-3 py-2 text-xs font-bold text-white/70">Remove</button>
            )}
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {SOUND_CATEGORIES.map((cat) => (
              <button key={cat} type="button" onClick={() => setSoundCategory(cat)} className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${soundCategory === cat ? "bg-white text-black" : "bg-white/5 text-white/70"}`}>{cat}</button>
            ))}
          </div>
          {selectedSound && (
            <div className="rounded-xl border border-[#00D6A0]/30 bg-[#00D6A0]/10 px-3 py-2">
              <p className="text-xs text-white/50">Selected</p>
              <p className="text-sm font-bold text-white">🎵 {selectedSound.name}</p>
              <p className="text-xs text-white/50">{selectedSound.artist} · {selectedSound.duration}</p>
            </div>
          )}
          <div className="max-h-40 overflow-y-auto space-y-1">
            {filteredSounds.length === 0 ? (
              <p className="py-4 text-center text-xs text-white/40">No sounds found</p>
            ) : filteredSounds.map((s) => (
              <div key={s.id} className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition ${selectedSound?.id === s.id ? "border-[#00D6A0] bg-[#00D6A0]/10" : "border-white/10 bg-white/5 hover:bg-white/10"}`}>
                <button type="button" onClick={() => previewSound(s)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm hover:bg-white/20" aria-label={`Preview ${s.name}`}>
                  {previewingSound === s.id ? "⏸" : "▶"}
                </button>
                <button type="button" onClick={() => setSelectedSound(s)} className="flex-1 text-left">
                  <p className="text-sm font-bold text-white">{s.name}</p>
                  <p className="text-[11px] text-white/50">{s.artist} · {s.duration}</p>
                </button>
                {selectedSound?.id === s.id && <span className="text-[#00D6A0]">✓</span>}
              </div>
            ))}
          </div>
        </div>
      );
    }
    if (tool === "timer") {
      return (
        <div className="space-y-2">
          <p className="text-xs text-white/50">How long viewers can see this Snap</p>
          <div className="flex flex-wrap gap-2">
            {TIMER_OPTIONS.map((t) => (
              <button key={t} type="button" onClick={() => setSnapTimer(t)} className={`h-12 w-14 rounded-xl text-sm font-extrabold transition ${snapTimer === t ? "bg-[#00D6A0] text-[#04110e]" : "bg-white/5 text-white/75 hover:bg-white/10"}`}>{t}s</button>
            ))}
            <button type="button" onClick={() => setSnapTimer(null)} className={`h-12 w-14 rounded-xl text-lg font-extrabold transition ${snapTimer === null ? "bg-[#00D6A0] text-[#04110e]" : "bg-white/5 text-white/75 hover:bg-white/10"}`}>∞</button>
          </div>
        </div>
      );
    }
    if (tool === "view") {
      return (
        <div className="space-y-2">
          <p className="text-xs text-white/50">Who can replay this Snap</p>
          <div className="grid grid-cols-3 gap-2">
            {VIEW_MODES.map((v) => (
              <button key={v.id} type="button" onClick={() => setViewMode(v.id)} className={`rounded-xl border p-2.5 text-center transition ${viewMode === v.id ? "border-[#00D6A0] bg-[#00D6A0]/10" : "border-white/10 bg-white/5 hover:bg-white/10"}`}>
                <div className="text-xl">{v.icon}</div>
                <div className="mt-1 text-xs font-bold text-white">{v.label}</div>
                <div className="mt-0.5 text-[10px] leading-tight text-white/45">{v.desc}</div>
              </button>
            ))}
          </div>
        </div>
      );
    }
    if (tool === "crop") {
      return (
        <div className="space-y-2.5">
          <p className="text-sm text-white/70">Drag across the photo to select the area to keep.</p>
          <div className="flex flex-wrap gap-2">{[{id:"free",label:"Free"},{id:"square",label:"1:1"},{id:"portrait",label:"3:4"},{id:"landscape",label:"4:3"}].map((a) => (
            <button key={a.id} type="button" onClick={() => setCropAspect(a.id)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${cropAspect === a.id ? "bg-white text-black" : "bg-white/5 text-white/70"}`}>{a.label}</button>
          ))}</div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setCropSelection(null)} className="rounded-lg bg-white/5 px-3 py-1.5 text-xs font-bold">Reset</button>
            <button type="button" onClick={applyCrop} disabled={!cropSelection} className="rounded-lg bg-[#00D6A0] px-4 py-1.5 text-xs font-extrabold text-[#04110e] disabled:opacity-40">Apply crop</button>
          </div>
        </div>
      );
    }
    if (tool === "adjust") {
      return (
        <div className="space-y-2.5">
          <label className="flex items-center gap-3 text-xs text-white/60">Zoom <input type="range" min="0.7" max="2.5" step="0.05" value={scale} onChange={(e) => setScale(Number(e.target.value))} className="flex-1 accent-[#00D6A0]" /><span className="w-10 text-right">{scale.toFixed(2)}×</span></label>
          <div className="flex gap-2">
            <button type="button" onClick={() => { setAngle(0); setScale(1); }} className="rounded-lg bg-white/5 px-3 py-1.5 text-xs font-bold">Reset</button>
            <button type="button" onClick={() => { strokesRef.current = []; setCaption(""); setStickers([]); setCaptionPosition({ x: 0.5, y: 0.25 }); renderCanvas(); }} className="rounded-lg bg-white/5 px-3 py-1.5 text-xs font-bold">Clear edits</button>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="fixed inset-0 z-[10010] flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label="Edit Snap">
      {/* FULL-SCREEN CANVAS + FLOATING CONTROLS */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        {/* CLOSE (top-left, floating) */}
        <button
          type="button"
          onClick={onCancel}
          className="absolute left-4 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-2xl font-light backdrop-blur-md transition active:scale-90 hover:bg-black/60"
          style={{ top: "calc(env(safe-area-inset-top) + 16px)" }}
          aria-label="Close"
        >
          ×
        </button>

        {/* DONE (top-right, floating) */}
        <button
          type="button"
          onClick={exportImage}
          disabled={busy}
          className="absolute right-4 z-30 rounded-full bg-white px-5 py-2 text-sm font-bold text-black backdrop-blur-md transition active:scale-95 disabled:opacity-50 hover:bg-white/90"
          style={{ top: "calc(env(safe-area-inset-top) + 16px)" }}
        >
          {busy ? "…" : "Done"}
        </button>

        <div className="relative flex h-full max-h-full items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={startInteraction}
            onPointerMove={moveInteraction}
            onPointerUp={endInteraction}
            onPointerCancel={endInteraction}
            className={`max-h-full max-w-full rounded-2xl bg-black shadow-2xl ${tool === "draw" || tool === "crop" ? "cursor-crosshair touch-none" : "touch-pan-y"}`}
            style={{ aspectRatio: "3 / 4", height: "100%", width: "auto", maxWidth: "100%" }}
          />
          {cropOverlay && (
            <div className="pointer-events-none absolute rounded border-2 border-[#00D6A0] bg-[#00D6A0]/10" style={cropOverlay}>
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
                {[...Array(9)].map((_, i) => <span key={i} className="border border-white/25" />)}
              </div>
            </div>
          )}
        </div>

        {/* FLOATING TOOL BAR (right side, overlaid on photo) */}
        <div className="absolute right-2 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-1.5 sm:right-3">
          {TOOLS.map((item) => {
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleToolClick(item)}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-base font-bold backdrop-blur-xl transition active:scale-90 ${
                  active
                    ? "bg-[#00D6A0] text-[#04110e] shadow-lg shadow-[#00D6A0]/30"
                    : "bg-black/45 text-white border border-white/10 hover:bg-black/65"
                }`}
                aria-label={item.label}
                title={item.label}
              >
                {item.icon}
              </button>
            );
          })}
        </div>

        {/* SNAP SETTINGS BADGE (top-left, overlaid on photo) */}
        <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
          <span className="flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold backdrop-blur-md">
            <span>⏱</span>
            <span>{snapTimer == null ? "∞" : `${snapTimer}s`}</span>
          </span>
          <span className="flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold backdrop-blur-md">
            <span>{activeViewMode.icon}</span>
          </span>
          {selectedSound && (
            <span className="flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold backdrop-blur-md">
              <span>🎵</span>
              <span className="max-w-[80px] truncate">{selectedSound.name}</span>
            </span>
          )}
        </div>
      </div>

      {/* CONTEXT PANEL (slides up from bottom) */}
      {tool && (
        <section className="max-h-[40vh] overflow-y-auto border-t border-white/10 bg-[#101319] px-4 pt-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 14px)" }}>
          {renderContextPanel()}
        </section>
      )}

      {error && (
        <div className="absolute bottom-4 left-4 right-4 z-30 rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm text-red-200 backdrop-blur-xl">
          {error}
        </div>
      )}
    </div>
  );
}
