import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";
import { IoCall, IoVideocam } from "react-icons/io5";

export default function ChatWindow({ chat, onClose }) {
  return (
    <div className="fixed right-4 bottom-4 w-96 bg-gray-900 rounded-lg shadow-xl flex flex-col z-50">

      {/* HEADER */}
      <div className="p-3 bg-gray-800 flex justify-between items-center rounded-t-lg">
        <div>
          <p className="font-bold">{chat.title}</p>
        </div>

        <div className="flex items-center gap-3 text-xl">
          <IoCall className="cursor-pointer hover:text-green-400" />
          <IoVideocam className="cursor-pointer hover:text-red-400" />
          <button onClick={onClose}>✕</button>
        </div>
      </div>

      {/* MESSAGES */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {chat.messages?.map((m) => (
          <MessageBubble key={m.id} msg={m} isMe={m.isMe} />
        ))}
      </div>

      {/* INPUT */}
      <MessageInput chatId={chat.id} />
    </div>
  );
}
