// src/utils/videoCompress.js
import { createFFmpeg, fetchFile } from "@ffmpeg/ffmpeg";

const ffmpeg = createFFmpeg({ log: true });

export async function compressVideoFile(file, options = {}) {
  if (!ffmpeg.isLoaded()) await ffmpeg.load();

  const { maxWidth = 720, maxHeight = 1280, bitrate = "1000k" } = options;

  // Convert file to Uint8Array
  const data = await fetchFile(file);
  const inputName = "input.mp4";
  const outputName = "output.mp4";

  ffmpeg.FS("writeFile", inputName, data);

  // Compress and resize while maintaining aspect ratio
  await ffmpeg.run(
    "-i",
    inputName,
    "-vf",
    `scale='min(${maxWidth},iw)':'min(${maxHeight},ih)':force_original_aspect_ratio=decrease`,
    "-b:v",
    bitrate,
    "-c:a",
    "aac",
    "-movflags",
    "faststart",
    outputName
  );

  const compressedData = ffmpeg.FS("readFile", outputName);
  const blob = new Blob([compressedData.buffer], { type: "video/mp4" });

  return new File([blob], `video-${Date.now()}.mp4`, { type: "video/mp4" });
}
