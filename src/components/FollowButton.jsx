import React, { useState, useEffect } from 'react';
import { UserPlus, UserCheck, Loader2 } from 'lucide-react';
import axios from 'axios';
import { BACKEND } from '../utils/api';

export default function FollowButton({ 
  userId, 
  size = 'md', 
  showText = true,
  onFollowChange,
  variant = 'default' // 'default', 'compact', 'profile'
}) {
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("mintza_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Fetch initial follow status
  useEffect(() => {
    const fetchFollowStatus = async () => {
      try {
        const res = await axios.get(
          `${BACKEND}/api/users/${userId}/follow-status`,
          { headers: getAuthHeaders() }
        );
        setFollowing(res.data.following);
      } catch (err) {
        console.error('Failed to fetch follow status:', err);
      } finally {
        setInitialLoading(false);
      }
    };

    if (userId) {
      fetchFollowStatus();
    }
  }, [userId]);

  const handleFollowToggle = async (e) => {
    e?.stopPropagation();
    if (loading || initialLoading) return;

    setLoading(true);
    try {
      if (following) {
        await axios.delete(
          `${BACKEND}/api/users/${userId}/follow`,
          { headers: getAuthHeaders() }
        );
        setFollowing(false);
        onFollowChange?.(false);
      } else {
        await axios.post(
          `${BACKEND}/api/users/${userId}/follow`,
          {},
          { headers: getAuthHeaders() }
        );
        setFollowing(true);
        onFollowChange?.(true);
      }
    } catch (err) {
      console.error('Follow toggle error:', err);
      const errorMsg = err.response?.data?.error || 'Failed to update follow status';
      alert(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className={`${getSizeClasses(size)} flex items-center justify-center`}>
        <Loader2 size={getIconSize(size)} className="animate-spin text-gray-500" />
      </div>
    );
  }

  // Compact variant for lists
  if (variant === 'compact') {
    return (
      <button
        onClick={handleFollowToggle}
        disabled={loading}
        className={`
          flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 active:scale-95
          ${following 
            ? 'bg-white/5 border border-white/10 text-gray-400 hover:bg-white/10 hover:text-gray-300' 
            : 'bg-blue-500 text-white hover:bg-blue-600'
          }
          ${loading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        {loading ? (
          <Loader2 size={12} className="animate-spin" />
        ) : following ? (
          <UserCheck size={12} />
        ) : (
          <UserPlus size={12} />
        )}
        {showText && (following ? 'Following' : 'Follow')}
      </button>
    );
  }

  // Profile variant (larger)
  if (variant === 'profile') {
    return (
      <button
        onClick={handleFollowToggle}
        disabled={loading}
        className={`
          flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all duration-200 active:scale-[0.98]
          ${following 
            ? 'bg-white/5 border border-white/10 text-white hover:bg-white/10' 
            : 'bg-blue-500 text-white hover:bg-blue-600 shadow-lg shadow-blue-500/20'
          }
          ${loading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        {loading ? (
          <Loader2 size={18} className="animate-spin" />
        ) : following ? (
          <>
            <UserCheck size={18} />
            Following
          </>
        ) : (
          <>
            <UserPlus size={18} />
            Follow
          </>
        )}
      </button>
    );
  }

  // Default variant
  return (
    <button
      onClick={handleFollowToggle}
      disabled={loading}
      className={`
        flex items-center justify-center gap-2 ${getSizeClasses(size)} rounded-full font-semibold transition-all duration-200 active:scale-95
        ${following 
          ? 'bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10 hover:text-white' 
          : 'bg-blue-500 text-white hover:bg-blue-600 shadow-lg shadow-blue-500/20'
        }
        ${loading ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      {loading ? (
        <Loader2 size={getIconSize(size)} className="animate-spin" />
      ) : following ? (
        <UserCheck size={getIconSize(size)} />
      ) : (
        <UserPlus size={getIconSize(size)} />
      )}
      {showText && <span className={size === 'sm' ? 'text-xs' : 'text-sm'}>{following ? 'Following' : 'Follow'}</span>}
    </button>
  );
}

function getSizeClasses(size) {
  switch (size) {
    case 'sm': return 'px-3 py-1.5';
    case 'lg': return 'px-6 py-3';
    default: return 'px-4 py-2';
  }
}

function getIconSize(size) {
  switch (size) {
    case 'sm': return 14;
    case 'lg': return 20;
    default: return 16;
  }
}
