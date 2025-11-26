import { useEffect, useState } from "react";
import { socket } from "../utils/socket";
import MessageItem from "../components/MessageItem";

export default function LiveMessages() {
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    socket.on("message_admin_feed", (msg) => {
      setMessages((prev) => [msg, ...prev]);
    });

    return () => socket.off("message_admin_feed");
  }, []);

  return (
    <div className="p-6 bg-gray-900 text-white min-h-screen">
      <h1 className="text-2xl font-bold mb-4">Live Message Monitor</h1>

      <div className="flex flex-col gap-4">
        {messages.map((msg, i) => (
          <MessageItem key={i} message={msg} />
        ))}
      </div>
    </div>
  );
}
