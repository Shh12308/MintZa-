import React, { useEffect, useState } from "react";

/**
 * MediaPreview — accepts a `media` object: { url, type }
 * Used by ChatModule's gallery tab
 */
export const MediaPreview = ({ media }) => {
  const [objectUrl, setObjectUrl] = useState(null);

  useEffect(() => {
    if (!media?.url) return;

    // If it's already a blob URL or data URL, use directly
    if (media.url.startsWith('blob:') || media.url.startsWith('data:')) {
      setObjectUrl(media.url);
      return () => {};
    }

    // If it's a File object (from input)
    if (media.url instanceof File || media.url instanceof Blob) {
      const url = URL.createObjectURL(media.url);
      setObjectUrl(url);
      return () => URL.revokeObjectURL(url);
    }

    // Regular URL string
    setObjectUrl(media.url);
    return () => {};
  }, [media]);

  if (!media || !objectUrl) return null;

  switch (media.type) {
    case "image":
    case "gif":
      return <img src={objectUrl} className="rounded-xl max-w-xs max-h-64 object-cover" alt="" />;
    case "video":
      return <video src={objectUrl} controls playsInline className="rounded-xl max-w-xs max-h-64 object-cover" />;
    case "audio":
      return <audio src={objectUrl} controls className="w-full" />;
    default:
      return null;
  }
};

export default MediaPreview;
