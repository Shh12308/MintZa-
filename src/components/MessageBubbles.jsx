export default function MessageBubble({ msg, isMe }) {
  return (
    <div className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[70%] p-3 rounded-lg ${
          isMe ? "bg-blue-600" : "bg-gray-700"
        }`}
      >
        {msg.text && <p>{msg.text}</p>}

        {msg.image && (
          <img
            src={msg.image}
            className="rounded mt-2 max-h-56 object-cover"
          />
        )}

        {msg.video && (
          <video
            src={msg.video}
            controls
            className="rounded mt-2 max-h-56"
          />
        )}

        {msg.audio && (
          <audio controls className="mt-2 w-full">
            <source src={msg.audio} />
          </audio>
        )}
      </div>
    </div>
  );
}
