import React, { useCallback, useEffect, useRef, useState } from "react";

const COLORS = ["#FFFFFF", "#00D6A0", "#FF4D8D", "#FFD166", "#8B7CFF", "#111827"];
const STICKERS = ["🔥", "❤️", "😂", "😍", "✨", "💯", "😎", "🥹", "💚", "🎉", "👀", "⭐"];
const W = 900;
const H = 1200;

export default function PhotoEditor({ src, onDone, onCancel }) {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const drawingRef = useRef(false);
  const dragRef = useRef(null);
  const strokesRef = useRef([]);
  const [angle, setAngle] = useState(0);
  const [scale, setScale] = useState(1);
  const [caption, setCaption] = useState("");
  const [captionStyle, setCaptionStyle] = useState("bold");
  const [captionPosition, setCaptionPosition] = useState({ x: 0.5, y: 0.25 });
  const [color, setColor] = useState("#FFFFFF");
  const [brushSize, setBrushSize] = useState(5);
  const [tool, setTool] = useState("text");
  const [stickers, setStickers] = useState([]);
  const [selectedSticker, setSelectedSticker] = useState(null);
  const [cropRect, setCropRect] = useState({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
  const [cropAspect, setCropAspect] = useState("free");
  const [cropSelection, setCropSelection] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    // Do not force crossOrigin for local/data/blob URLs; remote servers must allow CORS
    // for canvas export to work.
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
    if (tool === "text" && caption.trim() && Math.abs(point.x - captionPosition.x) < 0.35 && Math.abs(point.y - captionPosition.y) < 0.15) {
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
    let x2 = Math.max(cropSelection.start.x, cropSelection.end.x);
    let y2 = Math.max(cropSelection.start.y, cropSelection.end.y);
    if (x2 - x1 < 0.08 || y2 - y1 < 0.08) {
      setError("Drag across the photo to select a larger crop area.");
      return;
    }
    if (cropAspect !== "free") {
      const target = cropAspect === "square" ? 1 : cropAspect === "portrait" ? 3 / 4 : 4 / 3;
      let cw = x2 - x1;
      let ch = y2 - y1;
      const current = (cw * W) / (ch * H);
      if (current > target) cw = (ch * H * target) / W;
      else ch = (cw * W) / (target * H);
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2;
      x2 = Math.min(1, cx + cw / 2); y2 = Math.min(1, cy + ch / 2);
      const nx = Math.max(0, cx - cw / 2); const ny = Math.max(0, cy - ch / 2);
      const out = document.createElement("canvas");
      out.width = W; out.height = H;
      out.getContext("2d").drawImage(canvasRef.current, nx * W, ny * H, cw * W, ch * H, 0, 0, W, H);
      const cropped = new Image();
      cropped.onload = () => {
        imageRef.current = cropped;
        setAngle(0); setScale(1); strokesRef.current = []; setStickers([]); setCaption("");
        setCaptionPosition({ x: 0.5, y: 0.25 }); setCropSelection(null); setTool("text");
        renderCanvas();
      };
      cropped.src = out.toDataURL("image/png");
      return;
    }
    const out = document.createElement("canvas");
    out.width = W; out.height = H;
    out.getContext("2d").drawImage(canvasRef.current, x1 * W, y1 * H, (x2 - x1) * W, (y2 - y1) * H, 0, 0, W, H);
    const cropped = new Image();
    cropped.onload = () => {
      imageRef.current = cropped;
      setAngle(0); setScale(1); strokesRef.current = []; setStickers([]); setCaption("");
      setCaptionPosition({ x: 0.5, y: 0.25 }); setCropSelection(null); setTool("text");
      renderCanvas();
    };
    cropped.src = out.toDataURL("image/png");
  };

  const exportImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas || busy) return;
    setBusy(true); setError("");
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.94));
      if (!blob) throw new Error("Could not export this edit. Try another photo.");
      await onDone?.(blob);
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

  return (
    <div className="fixed inset-0 z-[10010] flex flex-col bg-[#080a0e] text-white" role="dialog" aria-modal="true" aria-label="Edit Snap">
      <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3" style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)" }}>
        <button type="button" onClick={onCancel} className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold">Cancel</button>
        <div className="text-center"><div className="text-sm font-extrabold tracking-wide">MINTZA <span className="text-[#00D6A0]">STUDIO</span></div><div className="text-[11px] text-white/50">Make it yours</div></div>
        <button type="button" onClick={exportImage} disabled={busy} className="rounded-full bg-[#00D6A0] px-5 py-2 text-sm font-extrabold text-[#04110e] disabled:opacity-50">{busy ? "Saving…" : "Done ✓"}</button>
      </header>

      <main className="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-3">
        <div className="relative flex h-full max-h-full items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={startInteraction}
            onPointerMove={moveInteraction}
            onPointerUp={endInteraction}
            onPointerCancel={endInteraction}
            className={`max-h-full max-w-full rounded-2xl border border-white/10 bg-black shadow-2xl ${tool === "draw" || tool === "crop" ? "cursor-crosshair touch-none" : "touch-pan-y"}`}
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
      </main>

      <section className="max-h-[44vh] overflow-y-auto border-t border-white/10 bg-[#101319] px-4 pt-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 14px)" }}>
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {[{id:"text",label:"Aa Text"},{id:"stickers",label:"✨ Stickers"},{id:"draw",label:"✎ Draw"},{id:"crop",label:"▣ Crop"},{id:"adjust",label:"☼ Adjust"}].map((item) =>
            <button key={item.id} type="button" onClick={() => { setTool(item.id); setError(""); setCropSelection(null); }} className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${tool === item.id ? "bg-[#00D6A0] text-[#04110e]" : "bg-white/5 text-white/75"}`}>{item.label}</button>
          )}
          <button type="button" onClick={() => setAngle((a) => a + 90)} className="shrink-0 rounded-full bg-white/5 px-4 py-2 text-sm font-bold">↻ Rotate</button>
          <button type="button" onClick={() => { if (tool === "stickers" && selectedSticker) setStickers((old) => old.filter((s) => s.id !== selectedSticker)); else if (strokesRef.current.length) { strokesRef.current.pop(); renderCanvas(); } }} className="shrink-0 rounded-full bg-white/5 px-4 py-2 text-sm font-bold">↶ Undo / Remove</button>
        </div>

        {tool === "text" && <div className="space-y-3">
          <textarea value={caption} onChange={(e) => setCaption(e.target.value.slice(0, 120))} rows={2} maxLength={120} placeholder="Add a caption… drag the text on the photo ✨" className="w-full resize-none rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#00D6A0]" />
          <div className="flex items-center justify-between gap-3"><div className="flex flex-wrap gap-2">{[{id:"bold",label:"Bold"},{id:"plain",label:"Clean"},{id:"box",label:"Highlight"},{id:"italic",label:"Italic"},{id:"small",label:"Small"}].map((s) => <button key={s.id} type="button" onClick={() => setCaptionStyle(s.id)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${captionStyle === s.id ? "bg-white text-black" : "bg-white/5 text-white/70"}`}>{s.label}</button>)}</div><span className="text-xs text-white/40">{caption.length}/120</span></div>
          <p className="text-xs text-white/45">Tip: drag your caption directly on the photo to position it.</p>
        </div>}

        {tool === "stickers" && <div className="space-y-3">
          <div className="grid grid-cols-6 gap-2">{STICKERS.map((emoji) => <button key={emoji} type="button" onClick={() => addSticker(emoji)} aria-label={`Add ${emoji} sticker`} className="rounded-xl border border-white/10 bg-white/5 py-2 text-2xl transition hover:bg-white/10">{emoji}</button>)}</div>
          <div className="flex items-center justify-between"><p className="text-xs text-white/45">Tap a sticker to add it, then drag it on the photo.</p><button type="button" disabled={!selectedSticker} onClick={() => { setStickers((old) => old.filter((s) => s.id !== selectedSticker)); setSelectedSticker(null); }} className="rounded-lg bg-white/5 px-3 py-2 text-xs font-bold disabled:opacity-40">Remove selected</button></div>
        </div>}

        {tool === "draw" && <div className="space-y-3"><div className="flex flex-wrap items-center gap-3">{COLORS.map((c) => <button key={c} type="button" onClick={() => setColor(c)} aria-label={`Brush colour ${c}`} className={`h-8 w-8 rounded-full border-2 ${color === c ? "border-[#00D6A0] ring-2 ring-[#00D6A0]/30" : "border-white/20"}`} style={{ backgroundColor: c }} />)}</div><label className="flex items-center gap-3 text-xs text-white/60">Brush size <input type="range" min="2" max="12" value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="flex-1 accent-[#00D6A0]" /></label><p className="text-xs text-white/45">Draw directly on the photo with your finger or mouse.</p></div>}

        {tool === "crop" && <div className="space-y-3">
          <p className="text-sm text-white/70">Drag across the photo to select the area to keep, then apply crop.</p>
          <div className="flex flex-wrap gap-2">{[{id:"free",label:"Free"},{id:"square",label:"1:1 Square"},{id:"portrait",label:"3:4 Portrait"},{id:"landscape",label:"4:3 Landscape"}].map((a) => <button key={a.id} type="button" onClick={() => setCropAspect(a.id)} className={`rounded-lg px-3 py-2 text-xs font-bold ${cropAspect === a.id ? "bg-white text-black" : "bg-white/5 text-white/70"}`}>{a.label}</button>)}</div>
          <div className="flex gap-2"><button type="button" onClick={() => setCropSelection(null)} className="rounded-lg bg-white/5 px-3 py-2 text-xs font-bold">Reset selection</button><button type="button" onClick={applyCrop} disabled={!cropSelection} className="rounded-lg bg-[#00D6A0] px-4 py-2 text-xs font-extrabold text-[#04110e] disabled:opacity-40">Apply crop</button></div>
        </div>}

        {tool === "adjust" && <div className="space-y-3"><label className="flex items-center gap-3 text-xs text-white/60">Zoom <input type="range" min="0.7" max="2.5" step="0.05" value={scale} onChange={(e) => setScale(Number(e.target.value))} className="flex-1 accent-[#00D6A0]" /><span className="w-10 text-right">{scale.toFixed(2)}×</span></label><div className="flex gap-2"><button type="button" onClick={() => { setAngle(0); setScale(1); }} className="rounded-lg bg-white/5 px-3 py-2 text-xs font-bold">Reset adjustments</button><button type="button" onClick={() => { strokesRef.current = []; setCaption(""); setStickers([]); setCaptionPosition({ x: 0.5, y: 0.25 }); renderCanvas(); }} className="rounded-lg bg-white/5 px-3 py-2 text-xs font-bold">Clear edits</button></div></div>}
        {error && <p role="alert" className="mt-3 rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p>}
      </section>
    </div>
  );
}
