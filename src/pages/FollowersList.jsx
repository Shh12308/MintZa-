import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Loader2 } from 'lucide-react';
import axios from 'axios';
import { BACKEND } from '../utils/api';
import FollowButton from '../components/FollowButton';
import MessageButton from '../components/MessageButton';

export default function FollowersList() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("mintza_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  useEffect(() => {
    fetchUsers();
  }, [userId]);

  const fetchUsers = async (offset = 0) => {
    if (offset === 0) setLoading(true);
    else setLoadingMore(true);

    try {
      const res = await axios.get(
        `${BACKEND}/api/users/${userId}/followers?limit=20&offset=${offset}`,
        { headers: getAuthHeaders() }
      );

      if (offset === 0) {
        setUsers(res.data.followers);
        setTotal(res.data.total);
      } else {
        setUsers(prev => [...prev, ...res.data.followers]);
      }
      setHasMore(res.data.hasMore);
    } catch (err) {
      console.error('Fetch followers error:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleFollowChange = (userId, isFollowing) => {
    setUsers(prev => prev.map(u => 
      u.id === userId 
        ? { ...u, is_following: isFollowing, followers_count: u.followers_count + (isFollowing ? 1 : -1) }
        : u
    ));
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      <div className="sticky top-0 bg-[#09090b]/95 backdrop-blur-lg border-b border-white/5 z-10">
        <div className="flex items-center gap-3 px-4 pt-12 pb-3">
          <button onClick={() => navigate(-1)} className="p-1">
            <ChevronLeft size={24} />
          </button>
          <div>
            <h1 className="text-lg font-bold">Followers</h1>
            <p className="text-xs text-gray-500">{total} followers</p>
          </div>
        </div>
      </div>

      <div className="px-4 py-3">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-gray-500" size={32} />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-20 text-gray-500">
            <p>No followers yet</p>
          </div>
        ) : (
          <div className="space-y-1">
            {users.map(user => (
              <div
                key={user.id}
                className="flex items-center gap-3 p-3 rounded-2xl hover:bg-white/5 transition-colors cursor-pointer"
                onClick={() => navigate(`/viewprofile/${user.id}`)}
              >
                <img
                  src={user.profile_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.username)}&background=1e1e1e&color=999`}
                  className="w-12 h-12 rounded-full object-cover bg-gray-800"
                  alt={user.username}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white truncate">{user.username}</span>
                    {user.is_verified && (
                      <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-[8px] font-bold">✓</span>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">{user.followers_count} followers</p>
                </div>

                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <FollowButton
                    userId={user.id}
                    size="sm"
                    variant="compact"
                    onFollowChange={(isFollowing) => handleFollowChange(user.id, isFollowing)}
                  />
                  <MessageButton
                    userId={user.id}
                    username={user.username}
                    variant="icon"
                    size="sm"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {loadingMore && (
          <div className="flex justify-center py-4">
            <Loader2 className="animate-spin text-gray-500" size={24} />
          </div>
        )}

        {hasMore && !loadingMore && (
          <button
            onClick={() => fetchUsers(users.length)}
            className="w-full py-3 text-blue-500 text-sm font-medium hover:text-blue-400 transition-colors"
          >
            Load more
          </button>
        )}
      </div>
    </div>
  );
}
