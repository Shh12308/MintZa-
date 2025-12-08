import React, { useState } from "react";
import axios from "axios";

const API = "https://YOUR_BACKEND_URL/api";

export default function AdminWarningPanel({ adminKey }) {
  const [userId, setUserId] = useState("");
  const [reason, setReason] = useState("");
  const [warningType, setWarningType] = useState("message");
  const [loading, setLoading] = useState(false);

  const sendWarning = async () => {
    if (!userId || !reason) return alert("Fill user and reason");
    setLoading(true);
    try {
      const res = await axios.post(`${API}/admin/warn`, { userId, reason, warningType }, {
        headers: { "x-admin-key": adminKey }
      });
      alert("Warning issued");
      setUserId(""); setReason("");
    } catch (e) {
      console.error(e);
      alert("Failed to issue");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 bg-white rounded text-black">
      <h2 className="font-semibold mb-2">Issue Warning</h2>
      <input className="w-full p-2 border mb-2" placeholder="User ID" value={userId} onChange={e=>setUserId(e.target.value)} />
      <select className="w-full p-2 border mb-2" value={warningType} onChange={e=>setWarningType(e.target.value)}>
        <option value="message">Message</option>
        <option value="livestream">Livestream</option>
        <option value="post">Post</option>
        <option value="comment">Comment</option>
      </select>
      <textarea className="w-full p-2 border mb-2" placeholder="Reason" value={reason} onChange={e=>setReason(e.target.value)} />
      <div className="flex gap-2">
        <button className="px-4 py-2 bg-red-500 text-white rounded" onClick={sendWarning} disabled={loading}>Warn</button>
      </div>
    </div>
  );
}
