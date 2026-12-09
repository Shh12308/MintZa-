// src/context/WatchHistoryContext.js
import { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";
import { BACKEND } from "../utils/api";

const API = BACKEND;

// Tabs for filtering
const tabs = ["all", "video", "short", "music", "likes"];

const WatchHistoryContext = createContext();

// Provider component
export const WatchHistoryProvider = ({ children }) => {
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem("mintza_token") || localStorage.getItem("token");

  const fetchHistory = async (type = activeTab) => {
    setLoading(true);
    try {
      const url =
        type === "all" ? `${API}/api/history` : `${API}/api/history?type=${type}`;
      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setHistory(res.data || []);
    } catch (error) {
      console.error("Failed to fetch history:", error);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch history whenever activeTab changes
  useEffect(() => {
    fetchHistory(activeTab);
  }, [activeTab]);

  // Add new watched item locally (optional, instant UI)
  const addToHistory = (item) => {
    setHistory((prev) => {
      if (prev.find((v) => v.id === item.id)) return prev;
      return [item, ...prev];
    });
  };

  // Clear history
  const clearHistory = () => setHistory([]);

  return (
    <WatchHistoryContext.Provider
      value={{ history, activeTab, setActiveTab, tabs, loading, addToHistory, clearHistory }}
    >
      {children}
    </WatchHistoryContext.Provider>
  );
};

// Custom hook to use history
export const useWatchHistory = () => useContext(WatchHistoryContext);

// ------------------- COMPONENT TO DISPLAY HISTORY ------------------- //
export const WatchHistoryComponent = () => {
  const { history, activeTab, setActiveTab, tabs, loading } = useWatchHistory();

  return (
    <div className="yt-history-page">
      <h2>History</h2>

      {/* Tabs */}
      <div className="yt-tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? "active" : ""}
            onClick={() => setActiveTab(tab)}
          >
            {tab === "all" && "All"}
            {tab === "video" && "Videos"}
            {tab === "short" && "Shorts"}
            {tab === "music" && "Music"}
            {tab === "likes" && "Likes"}
          </button>
        ))}
      </div>

      {/* History List */}
      {loading ? (
        <p>Loading...</p>
      ) : !history.length ? (
        <p>No history found</p>
      ) : (
        history.map((item) => (
          <div className="yt-item" key={item.id}>
            <img src={item.thumbnail_url} alt={item.title} />
            <div className="info">
              <h4>{item.title}</h4>
              <small>{new Date(item.watched_at).toLocaleString()}</small>
              {item.type && <span className="type-badge">{item.type}</span>}
            </div>
          </div>
        ))
      )}
    </div>
  );
};
