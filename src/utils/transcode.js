import { createFFmpeg, fetchFile } from '@ffmpeg/ffmpeg';

const ffmpeg = createFFmpeg({
  log: false,
  corePath: window.location.origin + '/ffmpeg-core.js',
});

let loadPromise = null;
let onProgress = null;

const NEEDS_TRANSCODE = new Set(['mov', 'avi', 'wmv', 'flv', 'mkv', 'm4v', '3gp', 'mts', 'm2ts']);

export function needsTranscode(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  return NEEDS_TRANSCODE.has(ext);
}

export async function transcodeToMp4(file, progressCallback) {
  const ext = file.name.split('.').pop().toLowerCase();
  const inputName = `input.${ext}`;
  const outputName = 'output.mp4';

  onProgress = progressCallback;

  if (!ffmpeg.isLoaded()) {
    if (!loadPromise) loadPromise = ffmpeg.load();
    try {
      await loadPromise;
    } catch (err) {
      loadPromise = null;
      throw err;
    }
  }

  ffmpeg.FS('writeFile', inputName, await fetchFile(file));

  await ffmpeg.run(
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
  );

  const data = ffmpeg.FS('readFile', outputName);

  try { ffmpeg.FS('unlink', inputName); } catch (_) {}
  try { ffmpeg.FS('unlink', outputName); } catch (_) {}

  onProgress = null;

  const mp4Blob = new Blob([data.buffer], { type: 'video/mp4' });
  const mp4Name = file.name.replace(/\.\w+$/, '.mp4');
  return new File([mp4Blob], mp4Name, {
    type: 'video/mp4',
    lastModified: Date.now(),
  });
}
