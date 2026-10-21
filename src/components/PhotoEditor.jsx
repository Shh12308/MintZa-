import React, { useCallback, useEffect, useRef, useState } from "react";

const COLORS = ["#FFFFFF", "#00D6A0", "#FF4D8D", "#FFD166", "#8B7CFF", "#111827"];

/** Snap editor: rotate, zoom, caption overlay, freehand drawing, colour and export. */
export default function PhotoEditor({ src, onDone, onCancel }) {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const drawingRef = useRef(false);
  const strokesRef = useRef([]);
  const [angle, setAngle] = useState(0);
  const [scale, setScale] = useState(1);
  const [caption, setCaption] = useState("");
  const [captionStyle, setCaptionStyle] = useState("bold");
  const [color, setColor] = useState("#FFFFFF");
  const [brushSize, setBrushSize] = useState(5);
  const [tool, setTool] = useState("text");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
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
    const width = 900;
    const height = 1200;
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = "#101216";
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate((angle * Math.PI) / 180);
    const fit = Math.min(width / img.width, height / img.height) * scale;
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
      ctx.moveTo(stroke.points[0].x * width, stroke.points[0].y * height);
      for (const p of stroke.points.slice(1)) ctx.lineTo(p.x * width, p.y * height);
      ctx.stroke();
      ctx.restore();
    }
    if (caption.trim()) {
      ctx.save();
      const fontSize = captionStyle === "small" ? 34 : 52;
      ctx.font = `${captionStyle === "italic" ? "italic " : ""}800 ${fontSize}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lines = caption.split("\n").slice(0, 4);
      const lineHeight = fontSize * 1.2;
      const maxWidth = width - 80;
      const measured = lines.map((line) => {
        let out = line;
        while (ctx.measureText(out).width > maxWidth && out.length > 1) out = `${out.slice(0, -2)}…`;
        return out;
      });
      const blockHeight = measured.length * lineHeight + 22;
      const y = height * 0.28;
      if (captionStyle === "box") {
        ctx.fillStyle = color === "#FFFFFF" ? "rgba(0,0,0,.72)" : color;
        ctx.fillRect(40, y - blockHeight / 2, width - 80, blockHeight);
        ctx.fillStyle = color === "#111827" ? "#FFFFFF" : "#101216";
      } else {
        ctx.lineWidth = 7;
        ctx.strokeStyle = captionStyle === "plain" ? "rgba(0,0,0,0)" : "rgba(0,0,0,.75)";
        ctx.fillStyle = color;
      }
      measured.forEach((line, i) => {
        const ly = y - ((measured.length - 1) * lineHeight) / 2 + i * lineHeight;
        if (captionStyle !== "box" && captionStyle !== "plain") ctx.strokeText(line, width / 2, ly, maxWidth);
        ctx.fillText(line, width / 2, ly, maxWidth);
      });
      ctx.restore();
    }
  }, [angle, scale, caption, captionStyle, color]);

  useEffect(() => { renderCanvas(); }, [renderCanvas]);

  const getPoint = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) };
  };
  const startDraw = (event) => {
    if (tool !== "draw") return;
    event.preventDefault();
    drawingRef.current = true;
    canvasRef.current.setPointerCapture?.(event.pointerId);
    strokesRef.current.push({ color, size: brushSize * 2, points: [getPoint(event)] });
    renderCanvas();
  };
  const moveDraw = (event) => {
    if (!drawingRef.current) return;
    strokesRef.current[strokesRef.current.length - 1].points.push(getPoint(event));
    renderCanvas();
  };
  const endDraw = () => { drawingRef.current = false; };
  const undo = () => { strokesRef.current.pop(); renderCanvas(); };
  const exportImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas || busy) return;
    setBusy(true); setError("");
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.94));
      if (!blob) throw new Error("Could not export this edit. Try another photo.");
      onDone?.(blob);
    } catch (e) { setError(e.message || "Could not export this edit."); setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[10010] flex flex-col bg-[#080a0e] text-white" role="dialog" aria-modal="true" aria-label="Edit Snap">
      <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3" style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)" }}>
        <button type="button" onClick={onCancel} className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold">Cancel</button>
        <div className="text-center"><div className="text-sm font-extrabold tracking-wide">MINTZA <span className="text-[#00D6A0]">STUDIO</span></div><div className="text-[11px] text-white/50">Make it yours</div></div>
        <button type="button" onClick={exportImage} disabled={busy} className="rounded-full bg-[#00D6A0] px-5 py-2 text-sm font-extrabold text-[#04110e] disabled:opacity-50">{busy ? "Saving…" : "Done ✓"}</button>
      </header>
      <main className="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 py-3">
        <canvas ref={canvasRef} onPointerDown={startDraw} onPointerMove={moveDraw} onPointerUp={endDraw} onPointerCancel={endDraw} className={`max-h-full max-w-full rounded-2xl border border-white/10 bg-black shadow-2xl ${tool === "draw" ? "cursor-crosshair touch-none" : ""}`} style={{ aspectRatio: "3 / 4", height: "100%", width: "auto", maxWidth: "100%" }} />
      </main>
      <section className="max-h-[42vh] overflow-y-auto border-t border-white/10 bg-[#101319] px-4 pt-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 14px)" }}>
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {[{id:"text",label:"Aa Text"},{id:"draw",label:"✎ Draw"},{id:"adjust",label:"☼ Adjust"}].map((item) => <button key={item.id} type="button" onClick={() => setTool(item.id)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${tool === item.id ? "bg-[#00D6A0] text-[#04110e]" : "bg-white/5 text-white/75"}`}>{item.label}</button>)}
          <button type="button" onClick={() => setAngle((a) => a + 90)} className="shrink-0 rounded-full bg-white/5 px-4 py-2 text-sm font-bold">↻ Rotate</button>
          <button type="button" onClick={undo} disabled={!strokesRef.current.length} className="shrink-0 rounded-full bg-white/5 px-4 py-2 text-sm font-bold disabled:opacity-35">↶ Undo</button>
        </div>
        {tool === "text" && <div className="space-y-3"><textarea value={caption} onChange={(e) => setCaption(e.target.value.slice(0, 120))} rows={2} maxLength={120} placeholder="Add a caption… say something ✨" className="w-full resize-none rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#00D6A0]"/><div className="flex items-center justify-between gap-3"><div className="flex flex-wrap gap-2">{[{id:"bold",label:"Bold"},{id:"plain",label:"Clean"},{id:"box",label:"Highlight"},{id:"italic",label:"Italic"},{id:"small",label:"Small"}].map((s) => <button key={s.id} type="button" onClick={() => setCaptionStyle(s.id)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${captionStyle === s.id ? "bg-white text-black" : "bg-white/5 text-white/70"}`}>{s.label}</button>)}</div><span className="text-xs text-white/40">{caption.length}/120</span></div></div>}
        {tool === "draw" && <div className="space-y-3"><div className="flex flex-wrap items-center gap-3">{COLORS.map((c) => <button key={c} type="button" onClick={() => setColor(c)} aria-label={`Brush colour ${c}`} className={`h-8 w-8 rounded-full border-2 ${color === c ? "border-[#00D6A0] ring-2 ring-[#00D6A0]/30" : "border-white/20"}`} style={{ backgroundColor: c }} />)}</div><label className="flex items-center gap-3 text-xs text-white/60">Brush size <input type="range" min="2" max="12" value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="flex-1 accent-[#00D6A0]" /></label><p className="text-xs text-white/45">Draw directly on the photo with your finger or mouse.</p></div>}
        {tool === "adjust" && <div className="space-y-3"><label className="flex items-center gap-3 text-xs text-white/60">Zoom <input type="range" min="0.7" max="2.5" step="0.05" value={scale} onChange={(e) => setScale(Number(e.target.value))} className="flex-1 accent-[#00D6A0]" /><span className="w-10 text-right">{scale.toFixed(2)}×</span></label><div className="flex gap-2"><button type="button" onClick={() => { setAngle(0); setScale(1); }} className="rounded-lg bg-white/5 px-3 py-2 text-xs font-bold">Reset adjustments</button><button type="button" onClick={() => { strokesRef.current = []; setCaption(""); renderCanvas(); }} className="rounded-lg bg-white/5 px-3 py-2 text-xs font-bold">Clear text & drawing</button></div></div>}
        {error && <p role="alert" className="mt-3 rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p>}
      </section>
    </div>
  );
}
