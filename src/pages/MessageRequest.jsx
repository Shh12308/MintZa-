import React, { useEffect, useState } from "react";

const API_BASE = "https://your-backend.com"; // replace with your backend

export default function MessageRequests({ onBackToChats }) {
  const [user, setUser] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch current user
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return alert("Please log in");

    fetch(`${API_BASE}/user/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setUser(data);
        fetchRequests(data.id);
        initSSE(data.id);
      })
      .catch((err) => {
        console.error(err);
        alert("Error fetching user info");
      });
  }, []);

  // Fetch requests
  const fetchRequests = (userId) => {
    fetch(`${API_BASE}/message-requests`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setRequests(data);
        setLoading(false);
      })
      .catch((err) => console.error(err));
  };

  // Accept request
  const acceptRequest = async (requestId, senderId) => {
    try {
      await fetch(`${API_BASE}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sender_id: senderId, receiver_id: user.id }),
      });
      await fetch(`${API_BASE}/message-requests/${requestId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      fetchRequests(user.id);
      alert("Message request accepted!");
    } catch (err) {
      console.error(err);
      alert("Failed to accept request");
    }
  };

  // Reject request
  const rejectRequest = async (requestId) => {
    try {
      await fetch(`${API_BASE}/message-requests/${requestId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      fetchRequests(user.id);
      alert("Request rejected!");
    } catch (err) {
      console.error(err);
      alert("Failed to reject request");
    }
  };

  // SSE for real-time updates
  const initSSE = (userId) => {
    const eventSource = new EventSource(
      `${API_BASE}/message-requests/stream?user_id=${userId}`
    );
    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setRequests(data);
    };
    eventSource.onerror = (err) => {
      console.error("SSE error:", err);
      eventSource.close();
    };
  };

  return (
    <div
      style={{
        maxWidth: "600px",
        margin: "50px auto",
        padding: "20px",
        borderRadius: "12px",
        background: "#112240",
        color: "#e0e7ff",
        boxShadow:
          "0 0 15px 2px rgba(0, 255, 183, 0.2), inset 0 0 10px 2px rgba(0, 255, 183, 0.1)",
        border: "1px solid #00ffb7",
      }}
    >
      <button
        onClick={onBackToChats}
        style={{
          marginBottom: "16px",
          padding: "8px 12px",
          borderRadius: "6px",
          border: "none",
          background: "#00ffb7",
          color: "#000",
          cursor: "pointer",
        }}
      >
        ← Back to Chats
      </button>
      <h2 style={{ textAlign: "center", marginBottom: "20px" }}>
        Message Requests
      </h2>
      {loading ? (
        <p>Loading...</p>
      ) : requests.length === 0 ? (
        <p>No new message requests.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {requests.map((req) => (
            <li
              key={req.id}
              style={{
                display: "flex",
                alignItems: "center",
                padding: "14px 16px",
                borderBottom: "1px solid #003c24",
                marginBottom: "4px",
                borderRadius: "8px",
                background: "#081829",
              }}
            >
              <img
                src={req.sender.avatar || "https://i.pravatar.cc/150"}
                alt="avatar"
                style={{
                  width: "54px",
                  height: "54px",
                  borderRadius: "50%",
                  marginRight: "18px",
                  objectFit: "cover",
                  border: "2px solid #00ffb7",
                }}
              />
              <div style={{ flex: 1 }}>
                <strong style={{ fontSize: "17px", color: "#00ffb7" }}>
                  {req.sender.username || "Unknown"}
                </strong>
                <p style={{ margin: "5px 0 0 0", color: "#9ef2d0cc" }}>
                  {req.message_content}
                </p>
                <div style={{ marginTop: "8px", display: "flex", gap: "10px" }}>
                  <button
                    onClick={() => acceptRequest(req.id, req.sender.id)}
                    style={{
                      background: "#00ffb7",
                      color: "#000",
                      border: "none",
                      padding: "5px 10px",
                      borderRadius: "6px",
                      cursor: "pointer",
                    }}
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => rejectRequest(req.id)}
                    style={{
                      background: "#ff4d4d",
                      color: "#fff",
                      border: "none",
                      padding: "5px 10px",
                      borderRadius: "6px",
                      cursor: "pointer",
                    }}
                  >
                    Reject
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
