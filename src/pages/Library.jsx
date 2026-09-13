import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  History, Heart, Music, Clock, PlayCircle, Flame,
  Trash2, Home, Radio, MessageSquare, Bell,
  Search, Menu, ChevronLeft, Settings, MoreHorizontal
} from "lucide-react";
import { BACKEND } from '../utils/api';

const LibraryCardSkeleton = () => (
  <div className="flex flex-col gap-3 cursor-default animate-pulse">
    <div className="aspect-video w-full bg-[#18181b] rounded-xl"></div>
    <div className="flex gap-3">
      <div className="w-10 h-10 rounded-full bg-[#18181b]"></div>
      <div className="flex flex-col gap-2 flex-1">
        <div className="h-4 bg-[#18181b] rounded w-3/4"></div>
        <div className="h-3 bg-[#26262c] rounded w-1/2"></div>
      </div>
    </div>
  </div>
);

const LibraryCard = ({ item, type }) => {
  const isShort = item.type === "short";
  const aspectClass = isShort ? "aspect-[9/16]" : "aspect-video";

  const TypeIcon =
    type === "music" ? Music : isShort ? Flame : PlayCircle;

  return (
    <div className="group flex flex-col gap-3">
      <Link
        to={`/watch/${item.id}`}
        className={`relative w-full rounded-xl overflow-hidden bg-[#18181b] border border-transparent group-hover:border-[#9146FF] transition ${aspectClass}`}
      >
        <img
          src={item.thumbnail}
          alt={item.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
        />

        <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
          <TypeIcon size={32} className="text-white" />
        </div>

        <span className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded">
          {item.duration}
        </span>
      </Link>

      <div className="flex gap-3 px-1">
        <div className="w-10 h-10 rounded-full overflow-hidden bg-[#18181b]">
          <img
            src={item.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"}
            alt={item.creator_name}
          />
        </div>

        <div className="flex flex-col flex-1 min-w-0">
          <Link className="font-semibold text-sm truncate">
            {item.title}
          </Link>
          <p className="text-xs text-[#adadb8] truncate">
            {item.creator_name}
          </p>
        </div>
        <button className="opacity-0 group-hover:opacity-100">
          <MoreHorizontal size={16} />
        </button>
      </div>
    </div>
  );
};

export default function Library() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("history");
  const [error, setError] = useState(null);

  const tabs = [
    { id: "history", label: "History", icon: History },
    { id: "liked", label: "Liked Videos", icon: Heart },
    { id: "music", label: "Music", icon: Music },
  ];

  const activeTabData = tabs.find(t => t.id === activeTab);
  const ActiveIcon = activeTabData?.icon;

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        let endpoint = `${BACKEND}/users/me/history`;
        if (activeTab === "liked") endpoint = `${BACKEND}/users/me/liked`;
        if (activeTab === "music") endpoint = `${BACKEND}/users/me/music`;

        const token = localStorage.getItem('mintza_token');

        const headers = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        const res = await fetch(endpoint, {
          method: 'GET',
          credentials: 'include',
          headers,
        });

        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem('mintza_token');
          window.location.href = '/login';
          return;
        }

        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}));
          throw new Error(errorData.message || `Server error: ${res.status}`);
        }

        const json = await res.json();

        let items = [];
        if (Array.isArray(json)) {
          items = json;
        } else if (json.data && Array.isArray(json.data)) {
          items = json.data;
        } else if (json.data?.items && Array.isArray(json.data.items)) {
          items = json.data.items;
        } else if (json.data?.tracks && Array.isArray(json.data.tracks)) {
          items = json.data.tracks;
        } else if (json.items && Array.isArray(json.items)) {
          items = json.items;
        }

        setData(items);

      } catch (err) {
        console.error("Failed loading:", err);
        setError(err.message);
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-[#0e0e10] text-white p-6">

      {/* Tabs */}
      <div className="flex gap-6 border-b border-[#1f1f23] mb-6">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-2 border-b-2 ${
              activeTab === tab.id
                ? "border-[#9146FF] text-[#9146FF]"
                : "border-transparent text-[#adadb8]"
            }`}
          >
            <tab.icon size={16} className="inline mr-1" />
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      {/* GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">

        {loading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <LibraryCardSkeleton key={i} />
          ))
        ) : data.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-20 text-[#adadb8]">
            <div className="w-16 h-16 rounded-full bg-[#18181b] flex items-center justify-center mb-4">
              {ActiveIcon && <ActiveIcon size={32} />}
            </div>
            <p className="text-lg font-semibold">
              No {activeTabData?.label?.toLowerCase()} yet
            </p>
            <p className="text-sm mt-2">
              Start watching to populate this list
            </p>
          </div>
        ) : (
          data.map(item => (
            <LibraryCard key={item.id} item={item} type={activeTab} />
          ))
        )}

      </div>
    </div>
  );
}
