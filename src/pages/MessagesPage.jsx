import { useState, useEffect } from "react";
import { BACKEND_URL } from "../config";
import ChatModule from "../components/ChatModule";

export default function MessagesPage() {
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [mutualFriends, setMutualFriends] = useState([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [user, setUser] = useState(null);

  // Calculate age from DOB
  function calculateAge(dob) {
    if (!dob) return null;
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  }

  const isAdult = user && calculateAge(user.dob) >= 18;

  // Fetch user (includes DOB)
  useEffect(() => {
    const fetchUser = async () => {
      const res = await fetch(`${BACKEND_URL}/api/users/me`, {
        credentials: "include",
      });
      const data = await res.json();
      setUser(data.user);
    };
    fetchUser();
  }, []);

  // Fetch chats
  useEffect(() => {
    const fetchChats = async () => {
      const res = await fetch(`${BACKEND_URL}/api/chats`, {
        credentials: "include",
      });
      const data = await res.json();
      setChats(data.chats || []);
    };
    fetchChats();
  }, []);

  // Fetch mutual friends
  useEffect(() => {
    if (!showNewChat) return;
    const fetchFriends = async () => {
      const res = await fetch(`${BACKEND_URL}/api/users/mutual-friends`, {
        credentials: "include",
      });
      const data = await res.json();
      setMutualFriends(data.friends || []);
    };
    fetchFriends();
  }, [showNewChat]);

  const openChat = (chatId) => setActiveChatId(chatId);
  const closeChat = () => setActiveChatId(null);

  const toggleUserSelection = (userId) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const createChat = async () => {
    if (selectedUsers.length === 0) return alert("Select at least one user!");
    const res = await fetch(`${BACKEND_URL}/api/chats`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ users: selectedUsers }),
    });
    const data = await res.json();
    if (data.success) {
      setChats((prev) => [...prev, data.chat]);
      setShowNewChat(false);
      setSelectedUsers([]);
      setActiveChatId(data.chat.id);
    } else {
      alert("Failed to create chat");
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Messages</h1>
        <button
          onClick={() => setShowNewChat(true)}
          className="bg-blue-600 px-3 py-1 rounded hover:bg-blue-500"
        >
          + New Chat
        </button>
      </div>

      {/* Chat List */}
      <div className="flex flex-col gap-3 overflow-y-auto flex-1">
        {chats.map((chat) => (
          <ChatModule
            key={chat.id}
            chat={chat}
            active={activeChatId === chat.id}
            onOpen={() => openChat(chat.id)}
            onClose={closeChat}
            isAdult={isAdult} // ← RESTRICTION FLAG
          />
        ))}
      </div>

      {/* New Chat Modal */}
      {showNewChat && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-800 w-full max-w-md p-4 rounded-lg flex flex-col">
            <h2 className="text-xl font-bold mb-2">Start New Chat</h2>
            <p className="text-gray-300 mb-2">Select mutual friends:</p>
            <div className="flex flex-col gap-2 max-h-64 overflow-y-auto mb-4">
              {mutualFriends.map((user) => (
                <div
                  key={user.id}
                  className={`p-2 rounded cursor-pointer flex justify-between items-center ${
                    selectedUsers.includes(user.id)
                      ? "bg-blue-600"
                      : "bg-gray-700 hover:bg-gray-600"
                  }`}
                  onClick={() => toggleUserSelection(user.id)}
                >
                  <span>{user.username}</span>
                  {selectedUsers.includes(user.id) && <span>✓</span>}
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                className="px-4 py-2 bg-gray-600 rounded hover:bg-gray-500"
                onClick={() => setShowNewChat(false)}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-500"
                onClick={createChat}
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
