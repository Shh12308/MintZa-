import MediaPreview from "./MediaPreview";

export default function MessageItem({ message }) {
  return (
    <div className="bg-gray-800 p-4 rounded-lg">
      <p className="text-sm text-gray-400 mb-1">
        Chat: {message.chatCode} — Sender: {message.sender}
      </p>

      {message.content && (
        <p className="mb-2 whitespace-pre-wrap">{message.content}</p>
      )}

      {message.media && (
        <MediaPreview media={message.media} />
      )}

      <p className="text-xs text-gray-500 mt-2">
        {new Date(message.timestamp).toLocaleString()}
      </p>
    </div>
  );
}
