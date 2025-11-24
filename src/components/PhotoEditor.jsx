// src/components/PhotoEditor.jsx
import React, { useRef, useState, useEffect } from "react";

/**
 * Minimal photo editor: rotate + crop to square.
 * For advanced editing, integrate a library like react-avatar-editor or Fabric.js.
 */

export default function PhotoEditor({ src, onDone, onCancel }) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const [angle, setAngle] = useState(0);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      draw();
    };
    img.src = src;
  }, [src, angle, scale]);

  function draw() {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const img = imgRef.current;
    if (!img || !ctx) return;

    // square canvas 800x800
    const size = 800;
    canvas.width = size;
    canvas.height = size;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.scale(scale, scale);

    // draw image centered
    const ratio = Math.min(size / img.width, size / img.height);
    const iw = img.width * ratio;
    const ih = img.height * ratio;
    ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
    ctx.restore();
  }

  const exportBlob = async () => {
    const canvas = canvasRef.current;
    return new Promise((res) => canvas.toBlob((b) => res(b), "image/jpeg", 0.92));
  };

  return (
    <div className="photo-editor fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4">
      <div className="bg-white rounded-lg p-4 w-full max-w-2xl">
        <div className="flex gap-2 mb-3">
          <button onClick={() => setAngle(a => a - 90)} className="px-3 py-2 bg-gray-200 rounded">⟲ Rotate</button>
          <button onClick={() => setScale(s => Math.max(0.2, s - 0.1))} className="px-3 py-2 bg-gray-200 rounded">-</button>
          <button onClick={() => setScale(s => Math.min(3, s + 0.1))} className="px-3 py-2 bg-gray-200 rounded">+</button>
          <div className="flex-1" />
          <button onClick={onCancel} className="px-3 py-2 bg-red-400 text-white rounded">Cancel</button>
          <button onClick={async () => { const blob = await exportBlob(); onDone(blob); }} className="px-3 py-2 bg-green-600 text-white rounded">Done</button>
        </div>

        <div className="flex justify-center">
          <canvas ref={canvasRef} className="border rounded shadow" />
        </div>
      </div>
    </div>
  );
}
