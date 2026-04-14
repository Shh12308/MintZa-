import { useEffect, useState } from "react";

export const MediaPreview = ({ file }) => {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  if (!file) return null;

  const isImage = file.type?.startsWith("image");
  const isVideo = file.type?.startsWith("video");

  if (!url) {
    return (
      <div className="w-full h-40 bg-gray-800 animate-pulse rounded" />
    );
  }

  if (isImage) {
    return (
      <img
        src={url}
        alt="preview"
        className="max-w-full rounded object-cover"
      />
    );
  }

  if (isVideo) {
    return (
      <video
        src={url}
        controls
        playsInline
        className="max-w-full rounded object-cover"
      />
    );
  }

  return null;
};
