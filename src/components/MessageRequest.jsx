import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { BACKEND } from "../utils/api";

export default function MessageRequest() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getToken = () =>
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("authToken");

  const authConfig = () => {
    const token = getToken();

    return token
      ? {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      : {};
  };

  // --------------------------------------------------
  // LOAD MESSAGE REQUESTS
  // --------------------------------------------------
  const loadRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await axios.get(`${BACKEND}/chats`, authConfig());

      const data = res.data || {};

      // Backend returns:
      // {
      //   chats: [],
      //   inbox: [],
      //   requests: []
      // }
      //
      // Use requests first, with a fallback for older responses.
      let incomingRequests = Array.isArray(data.requests)
        ? data.requests
        : [];

      if (!incomingRequests.length && Array.isArray(data.chats)) {
        incomingRequests = data.chats.filter((chat) => chat.isRequest);
      }

      setRequests(incomingRequests);
    } catch (err) {
      console.error("Failed to load message requests:", err);

      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load message requests."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  // --------------------------------------------------
  // ACCEPT REQUEST
  // --------------------------------------------------
  const acceptRequest = async (chat) => {
    if (!chat?.id) return;

    try {
      setError("");

      await axios.post(
        `${BACKEND}/chats/${chat.id}/accept`,
        {},
        authConfig()
      );

      // Remove it immediately from requests.
      setRequests((prev) => prev.filter((item) => item.id !== chat.id));

      // Go back to Messages and tell Messages to refresh.
      navigate("/messages", {
        replace: true,
        state: {
          refreshChats: true,
          openChat: chat,
        },
      });
    } catch (err) {
      console.error("Failed to accept message request:", err);

      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to accept message request."
      );
    }
  };

  // --------------------------------------------------
  // DECLINE REQUEST
  // --------------------------------------------------
  const declineRequest = async (chat) => {
    if (!chat?.id) return;

    const confirmed = window.confirm(
      "Decline this message request?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await axios.delete(
        `${BACKEND}/chats/${chat.id}`,
        authConfig()
      );

      setRequests((prev) => prev.filter((item) => item.id !== chat.id));
    } catch (err) {
      console.error("Failed to decline message request:", err);

      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to decline message request."
      );
    }
  };

  // --------------------------------------------------
  // OPEN REQUEST
  // --------------------------------------------------
  const openRequest = (chat) => {
    if (!chat?.id) return;

    // Open through the main Messages page.
    // This avoids relying on a separate /chat/:id route.
    navigate("/messages", {
      state: {
        openChat: chat,
      },
    });
  };

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------
  const getOtherUser = (chat) => {
    if (chat?.otherUser) {
      return chat.otherUser;
    }

    return {
      id: chat?.otherUserId || chat?.other_user_id,
      username:
        chat?.otherUsername ||
        chat?.other_username ||
        chat?.username ||
        "Unknown user",
      profile_url:
        chat?.profileUrl ||
        chat?.profile_url ||
        chat?.avatar ||
        "",
    };
  };

  const getUsername = (chat) => {
    const user = getOtherUser(chat);

    return (
      user?.username ||
      chat?.otherUsername ||
      chat?.other_username ||
      "Unknown user"
    );
  };

  const getAvatar = (chat) => {
    const user = getOtherUser(chat);

    return (
      user?.profile_url ||
      user?.avatar ||
      chat?.avatar ||
      ""
    );
  };

  const getLastMessage = (chat) => {
    if (!chat?.lastMessage) {
      return "New message";
    }

    if (typeof chat.lastMessage === "string") {
      return chat.lastMessage;
    }

    return (
      chat.lastMessage.text ||
      chat.lastMessage.content ||
      "New message"
    );
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------
  if (loading) {
    return (
      <div className="message-requests">
        <div className="message-requests-header">
          <button
            type="button"
            onClick={() => navigate("/messages")}
            className="back-button"
          >
            ←
          </button>

          <h1>Message Requests</h1>
        </div>

        <div className="message-requests-loading">
          Loading requests...
        </div>
      </div>
    );
  }

  return (
    <div className="message-requests">
      <div className="message-requests-header">
        <button
          type="button"
          onClick={() => navigate("/messages")}
          className="back-button"
          aria-label="Back to Messages"
        >
          ←
        </button>

        <div>
          <h1>Message Requests</h1>

          {requests.length > 0 && (
            <span className="request-count">
              {requests.length}
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="message-request-error">
          {error}
        </div>
      )}

      {requests.length === 0 ? (
        <div className="message-requests-empty">
          <div className="empty-icon">💬</div>

          <h2>No message requests</h2>

          <p>
            Messages from people you don't follow will appear here.
          </p>
        </div>
      ) : (
        <div className="message-request-list">
          {requests.map((chat) => {
            const username = getUsername(chat);
            const avatar = getAvatar(chat);
            const lastMessage = getLastMessage(chat);

            return (
              <div
                key={chat.id}
                className="message-request-item"
              >
                <button
                  type="button"
                  className="message-request-main"
                  onClick={() => openRequest(chat)}
                >
                  <div className="message-request-avatar">
                    {avatar ? (
                      <img
                        src={avatar}
                        alt={username}
                      />
                    ) : (
                      <div className="message-request-avatar-placeholder">
                        {username.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>

                  <div className="message-request-info">
                    <div className="message-request-username">
                      {username}
                    </div>

                    <div className="message-request-preview">
                      {lastMessage}
                    </div>
                  </div>
                </button>

                <div className="message-request-actions">
                  <button
                    type="button"
                    className="accept-request-button"
                    onClick={() => acceptRequest(chat)}
                  >
                    Accept
                  </button>

                  <button
                    type="button"
                    className="decline-request-button"
                    onClick={() => declineRequest(chat)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
