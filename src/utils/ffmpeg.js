// src/utils/ffmpeg.js
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

const CORE_BASE = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';

const ffmpeg = new FFmpeg();

ffmpeg.on('log', ({ message }) => {
  console.log('[FFmpeg]', message);
});

let loadPromise = null;

export async function loadFFmpeg() {
  if (ffmpeg.loaded) return;

  if (!loadPromise) {
    loadPromise = (async () => {
      try {
        await ffmpeg.load({
          coreURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, 'text/javascript'),
          wasmURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, 'application/wasm'),
        });
        console.log('[FFmpeg] Loaded successfully');
      } catch (err) {
        loadPromise = null;
        console.error('[FFmpeg] Load failed:', err);
        throw err;
      }
    })();
  }

  return loadPromise;
}

// Re-export fetchFile for convenience
export { fetchFile } from '@ffmpeg/util';

// Default export for the old import pattern: `import { ffmpeg } from "../utils/ffmpeg"`
export default ffmpeg;
