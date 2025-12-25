import { useEffect, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL;
const tabs = ["all", "video", "short", "music"];

export default function History() {
  const [activeTab, setActiveTab] = useState("all");
  const [items, setItems] = useState([]);
  const token = localStorage.getItem("token");

  useEffect(() => {
    const url =
      activeTab === "all"
        ? `${API}/api/history`
        : `${API}/api/history?type=${activeTab}`;

    axios
      .get(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => setItems(res.data))
      .catch(console.error);
  }, [activeTab]);

  return (
    <div className="yt-history-page">
      <h2>History</h2>

      {/* Tabs */}
      <div className="yt-tabs">
        {tabs.map(tab => (
          <button
            key={tab}
            className={activeTab === tab ? "active" : ""}
            onClick={() => setActiveTab(tab)}
          >
            {tab === "all" && "All"}
            {tab === "video" && "Videos"}
            {tab === "short" && "Shorts"}
            {tab === "music" && "Music"}
          </button>
        ))}
      </div>

      {/* History List */}
      {!items.length && <p>No history found</p>}

      {items.map(item => (
        <div className="yt-item" key={item.id}>
          <img src={item.thumbnail_url} alt={item.title} />
          <div className="info">
            <h4>{item.title}</h4>
            <small>
              {new Date(item.watched_at).toLocaleString()}
            </small>
          </div>
        </div>
      ))}
    </div>
  );
}
