export default function MediaPreview({ media }) {
  if (!media) return null;

  switch (media.type) {
    case "image":
      return <img src={media.url} className="rounded-lg max-w-xs" />;

    case "video":
      return (
        <video controls className="rounded-lg max-w-xs">
          <source src={media.url} />
        </video>
      );

    case "audio":
      return (
        <audio controls className="w-full">
          <source src={media.url} />
        </audio>
      );

    case "gif":
      return <img src={media.url} className="rounded-lg max-w-xs" />;

    default:
      return null;
  }
}
