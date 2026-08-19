import { FFmpeg } from "@ffmpeg/ffmpeg";
import { toBlobURL, fetchFile } from "@ffmpeg/util";

const ffmpeg = new FFmpeg();

// Track load state
let _loaded = false;
let _loading = false;
let _loadPromise = null;

async function loadFFmpeg() {
  if (_loaded) return true;
  if (_loading) return _loadPromise;

  _loading = true;
  _loadPromise = (async () => {
    try {
      const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm";

      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
        // Only needed for multi-threaded; single-threaded works without these
        // workerURL: await toBlobURL(`${baseURL}/ffmpeg-core.worker.js`, "text/javascript"),
      });

      _loaded = true;
      console.log("[FFmpeg] Loaded successfully (single-threaded)");
      return true;
    } catch (err) {
      console.error("[FFmpeg] Load failed:", err);
      _loading = false;
      _loadPromise = null;
      throw err;
    }
  })();

  return _loadPromise;
}

// Compatibility wrapper: old API used ffmpeg.run(args...)
// v0.12 uses ffmpeg.exec(args...)
const originalExec = ffmpeg.exec.bind(ffmpeg);
ffmpeg.exec = async function (...args) {
  // v0.12 accepts array directly
  return originalExec(args[0]);
};

// v0.12 uses ffmpeg.writeFile(name, data) where data is Uint8Array
// v0.11 used ffmpeg.FS("writeFile", name, data)
ffmpeg.FS = function (operation, filename, data) {
  if (operation === "writeFile") {
    return ffmpeg.writeFile(filename, data);
  }
  if (operation === "readFile") {
    return ffmpeg.readFile(filename);
  }
  if (operation === "unlink") {
    return ffmpeg.deleteFile(filename);
  }
  throw new Error(`FS operation "${operation}" not supported in v0.12 compat layer`);
};

// Expose isLoaded for the old API pattern
ffmpeg.isLoaded = () => _loaded;

export { ffmpeg, fetchFile, loadFFmpeg };
