import React, {
  useEffect,
  useState,
  useCallback,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  getMessageRequests,
  acceptChatRequest,
  declineChatRequest,
} from "../utils/api";

export default function MessageRequest() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // --------------------------------------------------
  // LOAD MESSAGE REQUESTS
  // --------------------------------------------------

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getMessageRequests();

      console.log("Message requests response:", data);

      /*
       * Backend returns:
       *
       * {
       *   inbox: [...],
       *   requests: [...]
       * }
       *
       * Only show the requests here.
       */
      const messageRequests = Array.isArray(
        data?.requests
      )
        ? data.requests
        : [];

      setRequests(messageRequests);
    } catch (err) {
      console.error(
        "Failed to load message requests:",
        err
      );

      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          err?.message ||
          "Failed to load message requests."
      );

      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  // --------------------------------------------------
  // ACCEPT REQUEST
  // --------------------------------------------------

  const acceptRequest = async (chat) => {
    if (!chat?.id) {
      return;
    }

    try {
      setError("");

      await acceptChatRequest(chat.id);

      /*
       * Remove the request immediately from this page.
       */
      setRequests((previous) =>
        previous.filter(
          (item) => item.id !== chat.id
        )
      );

      /*
       * Return to Messages.
       *
       * refreshChats tells the Messages screen
       * to reload its chat list.
       *
       * openChat tells it which chat to open.
       */
      navigate("/messages", {
        replace: true,
        state: {
          refreshChats: true,
          openChat: chat,
        },
      });
    } catch (err) {
      console.error(
        "Failed to accept request:",
        err
      );

      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          err?.message ||
          "Failed to accept message request."
      );
    }
  };

  // --------------------------------------------------
  // DELETE / DECLINE REQUEST
  // --------------------------------------------------

  const declineRequest = async (chat) => {
    if (!chat?.id) {
      return;
    }

    const confirmed = window.confirm(
      "Delete this message request?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      await declineChatRequest(chat.id);

      /*
       * Remove it from the screen after
       * successful deletion.
       */
      setRequests((previous) =>
        previous.filter(
          (item) => item.id !== chat.id
        )
      );
    } catch (err) {
      console.error(
        "Failed to decline request:",
        err
      );

      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          err?.message ||
          "Failed to delete message request."
      );
    }
  };

  // --------------------------------------------------
  // OPEN REQUEST
  // --------------------------------------------------

  const openRequest = (chat) => {
    if (!chat?.id) {
      return;
    }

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
    return (
      chat?.otherUser ||
      chat?.other_user ||
      {}
    );
  };

  const getUsername = (chat) => {
    const user = getOtherUser(chat);

    return (
      chat?.other_username ||
      chat?.otherUsername ||
      user?.username ||
      user?.displayName ||
      "Unknown user"
    );
  };

  const getAvatar = (chat) => {
    const user = getOtherUser(chat);

    return (
      chat?.other_profile_url ||
      chat?.profile_url ||
      chat?.avatar ||
      user?.profile_url ||
      user?.profileUrl ||
      user?.avatar ||
      ""
    );
  };

  const getLastMessage = (chat) => {
    const message =
      chat?.lastMessage ||
      chat?.last_message;

    if (!message) {
      return "New message";
    }

    if (typeof message === "string") {
      return message;
    }

    return (
      message.text ||
      message.content ||
      "New message"
    );
  };

  // --------------------------------------------------
  // LOADING
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#09090b] text-white">
        <div className="flex items-center gap-3 px-4 pt-12 pb-4 border-b border-white/5">
          <button
            type="button"
            onClick={() =>
              navigate("/messages")
            }
            className="text-2xl text-gray-400 hover:text-white"
            aria-label="Back to Messages"
          >
            ←
          </button>

          <h1 className="text-xl font-bold">
            Message Requests
          </h1>
        </div>

        <div className="flex justify-center pt-20 text-gray-500">
          Loading requests...
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="min-h-[100dvh] bg-[#09090b] text-white">
      {/* HEADER */}
      <div className="flex items-center gap-3 px-4 pt-12 pb-4 border-b border-white/5">
        <button
          type="button"
          onClick={() =>
            navigate("/messages")
          }
          className="text-2xl text-gray-400 hover:text-white"
          aria-label="Back to Messages"
        >
          ←
        </button>

        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold">
            Message Requests
          </h1>

          {requests.length > 0 && (
            <span className="bg-blue-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {requests.length}
            </span>
          )}
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="mx-4 mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* EMPTY STATE */}
      {requests.length === 0 ? (
        <div className="text-center px-6 pt-24">
          <div className="text-5xl mb-5">
            💬
          </div>

          <h2 className="text-lg font-bold mb-2">
            No message requests
          </h2>

          <p className="text-sm text-gray-500">
            Messages from people you don't
            follow will appear here.
          </p>
        </div>
      ) : (
        /* REQUEST LIST */
        <div className="p-3 space-y-2">
          {requests.map((chat) => {
            const username =
              getUsername(chat);

            const avatar =
              getAvatar(chat);

            const lastMessage =
              getLastMessage(chat);

            return (
              <div
                key={chat.id}
                className="bg-[#1e1e1e] rounded-2xl border border-white/5 p-3"
              >
                {/* REQUEST PREVIEW */}
                <button
                  type="button"
                  className="w-full flex items-center gap-3 text-left"
                  onClick={() =>
                    openRequest(chat)
                  }
                >
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={username}
                      className="w-12 h-12 rounded-full object-cover bg-gray-800"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center font-bold">
                      {username
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">
                      {username}
                    </div>

                    <div className="text-sm text-gray-500 truncate">
                      {lastMessage}
                    </div>
                  </div>
                </button>

                {/* ACTION BUTTONS */}
                <div className="flex gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() =>
                      acceptRequest(chat)
                    }
                    className="flex-1 py-2.5 rounded-xl bg-blue-500 text-white font-semibold text-sm hover:bg-blue-600 active:bg-blue-700"
                  >
                    Accept
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      declineRequest(chat)
                    }
                    className="flex-1 py-2.5 rounded-xl bg-white/5 text-gray-300 font-semibold text-sm hover:bg-white/10 active:bg-white/15"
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
