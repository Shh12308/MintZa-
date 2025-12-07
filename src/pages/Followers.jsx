import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "https://YOUR_BACKEND_URL/api";

export default function Followers() {
  const [followers, setFollowers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFollowers = async () => {
    try {
      const { data } = await axios.get(`${API}/followers`, { withCredentials: true });
      setFollowers(data.followers);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const followBack = async (userId) => {
    try {
      await axios.post(`${API}/follow/${userId}`, {}, { withCredentials: true });
      setFollowers((prev) =>
        prev.map((f) => (f.id === userId ? { ...f, isFollowingBack: true } : f))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const formatTime = (t) => new Date(t).toLocaleDateString();

  useEffect(() => {
    fetchFollowers();
  }, []);

  return (
    <div className="bg-black text-white min-h-screen">
      <header className="px-6 py-4 border-b border-gray-800 fixed top-0 w-full bg-black">
        <h1 className="text-xl font-bold">Followers</h1>
      </header>

      <main className="pt-20 pb-12 px-4 space-y-3">
        {loading && <div className="text-gray-400 text-center mt-10">Loading…</div>}

        {!loading && followers.length === 0 && (
          <div className="text-gray-400 text-center mt-10 text-sm">
            You don’t have any followers yet
          </div>
        )}

        {followers.map((f) => (
          <div key={f.id} className="flex items-center justify-between p-4 bg-gray-900 rounded-xl">
            <div className="flex items-center gap-3">
              <img
                src={f.avatar || "/default-avatar.png"}
                className="w-12 h-12 rounded-full"
                alt="avatar"
              />
              <div>
                <div className="font-semibold text-sm">{f.username}</div>
                <div className="text-xs text-gray-400">Followed {formatTime(f.followedAt)}</div>
              </div>
            </div>

            {!f.isFollowingBack && (
              <button
                onClick={() => followBack(f.id)}
                className="bg-white text-black px-3 py-1 rounded-full text-sm"
              >
                Follow Back
              </button>
            )}
            {f.isFollowingBack && (
              <div className="text-xs text-gray-500">Following</div>
            )}
          </div>
        ))}
      </main>
    </div>
  );
}
