// utils/transcode.js
import { FFmpeg } from '@ffmpeg/ffmpeg';

let ffmpeg = null;
let loadPromise = null;
let loadError = null;

const NEEDS_TRANSCODE = new Set(['mov', 'avi', 'wmv', 'flv', 'mkv', 'm4v', '3gp', 'mts', 'm2ts', 'ts']);

export function needsTranscode(file) {
  if (!file) return false;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return NEEDS_TRANSCODE.has(ext);
}

async function ensureLoaded(progressCallback) {
  // If already loaded successfully, return it
  if (ffmpeg && ffmpeg.loaded) return ffmpeg;

  // If previously failed, don't retry
  if (loadError) {
    throw new Error(loadError);
  }

  // If currently loading, wait for it
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      console.log('[Transcode] Loading FFmpeg WASM...');
      
      ffmpeg = new FFmpeg();
      
      ffmpeg.on('progress', ({ progress }) => {
        const pct = Math.max(0, Math.min(1, progress));
        console.log('[Transcode] Progress:', Math.round(pct * 100) + '%');
        if (progressCallback) progressCallback(pct);
      });

      // Try multiple CDN sources for reliability
      const sources = [
        {
          coreURL: 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js',
          wasmURL: 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm',
        },
        {
          coreURL: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js',
          wasmURL: 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm',
        },
        {
          coreURL: 'https://cdnjs.cloudflare.com/ajax/libs/ffmpeg-core@0.12.6/ffmpeg-core.js',
          wasmURL: 'https://cdnjs.cloudflare.com/ajax/libs/ffmpeg-core@0.12.6/ffmpeg-core.wasm',
        },
      ];

      for (const source of sources) {
        try {
          console.log('[Transcode] Trying CDN:', source.coreURL?.substring(0, 40) + '...');
          await ffmpeg.load({
            coreURL: source.coreURL,
            wasmURL: source.wasmURL,
          });
          console.log('[Transcode] FFmpeg loaded successfully!');
          loadError = null;
          return ffmpeg;
        } catch (err) {
          console.warn('[Transcode] CDN failed:', source.coreURL?.substring(0, 40) + '...', err.message);
          continue;
        }
      }

      throw new Error(
        'Could not load video converter. Please refresh the page and try again. If the issue persists, convert your video to MP4 before uploading using a tool like HandBrake (free) or VLC.'
      );
    } catch (err) {
      console.error('[Transcode] Load error:', err);
      loadError = err.message;
      loadPromise = null;
      throw err;
    }
  })();

  return loadPromise;
}

export async function transcodeToMp4(file, progressCallback) {
  await ensureLoaded(progressCallback);

  const ext = file.name.split('.').pop().toLowerCase();
  const inputName = `input.${ext}`;
  const outputName = 'output.mp4';

  await ffmpeg.writeFile(inputName, file);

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

  // Cleanup
  try { await ffmpeg.deleteFile(inputName); } catch (_) {}
  try { await ffmpeg.deleteFile(outputName); } catch (_) {}

  const mp4Blob = new Blob([data.buffer], { type: 'video/mp4' });
  const mp4Name = file.name.replace(/\.\w+$/, '.mp4');
  return new File([mp4Blob], mp4Name, {
    type: 'video/mp4',
    lastModified: Date.now(),
  });
}
