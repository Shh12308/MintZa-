import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import axios from 'axios';
import { BACKEND } from '../utils/api';
import FollowButton from '../components/FollowButton';
import MessageButton from '../components/MessageButton';

function getMyIdFromToken() {
  try {
    const token = localStorage.getItem('mintza_token');
    if (!token) return null;
    return JSON.parse(atob(token.split('.')[1])).id ?? null;
  } catch {
    return null;
  }
}

export default function ViewProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [followers, setFollowers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getAuthHeaders = () => {
    const token = localStorage.getItem('mintza_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    axios
      .get(`${BACKEND}/api/users/username/${encodeURIComponent(username)}`, {
        headers: getAuthHeaders(),
      })
      .then((res) => {
        if (cancelled) return;
        setProfile(res.data);
        setFollowers(res.data.followers_count ?? 0);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.error || 'Profile not found');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [username]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-gray-500">
        <Loader2 className="animate-spin" size={24} />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-black gap-3 text-white px-6">
        <p className="text-gray-400 text-center">{error}</p>
        <button onClick={() => navigate(-1)}
          className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm">
          Go back
        </button>
      </div>
    );
  }

  const isMe = Number(profile.id) === Number(getMyIdFromToken());

  return (
    <div className="min-h-screen bg-black text-white"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="flex items-center px-4 py-3 border-b border-white/10">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-white/10">
          <ArrowLeft size={20} />
        </button>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4">
          {profile.profile_url ? (
            <img src={profile.profile_url} alt=""
              className="w-20 h-20 rounded-full object-cover border border-white/10" />
          ) : (
            <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center text-2xl font-bold">
              {profile.username?.[0]?.toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold flex items-center gap-1">
              {profile.username}
              {profile.is_verified && <span className="text-blue-400 text-sm">✔</span>}
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              {followers} followers · {profile.following_count} following
            </p>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          {isMe ? (
            <button
              onClick={() => navigate('/settings')}
              className="px-6 py-3 rounded-xl text-sm font-bold bg-white/5 border border-white/10"
            >
              Edit Profile
            </button>
          ) : (
            <>
              <FollowButton
                userId={profile.id}
                variant="profile"
                onFollowChange={(isFollowing) =>
                  setFollowers((c) => Math.max(0, c + (isFollowing ? 1 : -1)))
                }
              />
              <MessageButton
                userId={profile.id}
                username={profile.username}
                variant="profile"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
