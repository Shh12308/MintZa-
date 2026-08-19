import { createFFmpeg, fetchFile } from "@ffmpeg/ffmpeg";

const ffmpeg = createFFmpeg({
  corePath: "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js",
  log: false,
});

// Wrap load with a stabilization delay
const originalLoad = ffmpeg.load.bind(ffmpeg);
ffmpeg.load = async function () {
  if (ffmpeg.isLoaded()) return;
  const result = await originalLoad();
  // Give the WASM filesystem a moment to fully initialize
  await new Promise((r) => setTimeout(r, 200));
  return result;
};

export { ffmpeg, fetchFile };
