import { useEffect, useState } from "react";

export const MediaPreview = ({ file }) => {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!file || !url) return null;

  if (file.type.startsWith("image")) {
    return (
      <img
        src={url}
        className="max-w-full max-h-full rounded-xl object-cover"
      />
    );
  }

  if (file.type.startsWith("video")) {
    return (
      <video
        src={url}
        controls
        playsInline
        className="max-w-full max-h-full rounded-xl object-cover"
      />
    );
  }

  return null;
};
