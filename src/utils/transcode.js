import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpeg = null;
let loadPromise = null;

const CORE_BASE = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';

const NEEDS_TRANSCODE = new Set(['mov', 'avi', 'wmv', 'flv', 'mkv', 'm4v', '3gp', 'mts', 'm2ts']);

export function needsTranscode(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  return NEEDS_TRANSCODE.has(ext);
}

async function ensureLoaded(progressCallback) {
  if (ffmpeg && ffmpeg.loaded) return;

  if (!ffmpeg) {
    ffmpeg = new FFmpeg();
    ffmpeg.on('progress', ({ progress }) => {
      if (progressCallback) progressCallback(Math.max(0, Math.min(1, progress)));
    });
  }

  if (!loadPromise) {
    loadPromise = (async () => {
      try {
        const baseURL = CORE_BASE;
        await ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
        });
      } catch (err) {
        loadPromise = null;
        throw err;
      }
    })();
  }

  await loadPromise;
}

export async function transcodeToMp4(file, progressCallback) {
  await ensureLoaded(progressCallback);

  const ext = file.name.split('.').pop().toLowerCase();
  const inputName = `input.${ext}`;
  const outputName = 'output.mp4';

  await ffmpeg.writeFile(inputName, await fetchFile(file));

  await ffmpeg.exec([
    '-i', inputName,
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '23',
    '-maxrate', '5M',
    '-bufsize', '10M',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '48000',
    '-movflags', '+faststart',
    '-vf', 'scale=-2:min(1080\\,ih)',
    '-y',
    outputName,
  ]);

  const data = await ffmpeg.readFile(outputName);

  try { await ffmpeg.deleteFile(inputName); } catch (_) {}
  try { await ffmpeg.deleteFile(outputName); } catch (_) {}

  const mp4Blob = new Blob([data.buffer], { type: 'video/mp4' });
  const mp4Name = file.name.replace(/\.\w+$/, '.mp4');
  return new File([mp4Blob], mp4Name, {
    type: 'video/mp4',
    lastModified: Date.now(),
  });
}
