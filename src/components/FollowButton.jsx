import React, { useState, useEffect } from 'react';
import { UserPlus, UserCheck, Loader2 } from 'lucide-react';
import axios from 'axios';
import { BACKEND } from '../utils/api';

export default function FollowButton({ 
  userId, 
  size = 'md', 
  showText = true,
  onFollowChange,
  variant = 'default'
}) {
  const [following, setFollowing] = useState(false);
  const [requested, setRequested] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("mintza_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Ensure userId is a number
  const numericUserId = parseInt(userId);

  // Fetch initial follow status
  useEffect(() => {
    const fetchFollowStatus = async () => {
      if (!numericUserId || isNaN(numericUserId)) {
        setInitialLoading(false);
        return;
      }

      try {
        const res = await axios.get(
          `${BACKEND}/api/users/${numericUserId}/follow-status`,
          { headers: getAuthHeaders() }
        );
        setFollowing(res.data.following || false);
        setRequested(res.data.requested || false);
      } catch (err) {
        console.error('Failed to fetch follow status:', err);
      } finally {
        setInitialLoading(false);
      }
    };

    fetchFollowStatus();
  }, [numericUserId]);

  const handleFollowToggle = async (e) => {
    e?.stopPropagation();
    if (loading || initialLoading || !numericUserId) return;

    setLoading(true);
    try {
      if (following) {
        await axios.delete(
          `${BACKEND}/api/users/${numericUserId}/follow`,
          { headers: getAuthHeaders() }
        );
        setFollowing(false);
        setRequested(false);
        onFollowChange?.(false);
      } else {
        const res = await axios.post(
          `${BACKEND}/api/users/${numericUserId}/follow`,
          {},
          { headers: getAuthHeaders() }
        );
        // For private accounts, res.data.requested will be true
        if (res.data.requested) {
          setRequested(true);
          setFollowing(false);
          onFollowChange?.(false, true); // (following, requested)
        } else {
          setFollowing(true);
          setRequested(false);
          onFollowChange?.(true, false);
        }
      }
    } catch (err) {
      console.error('Follow toggle error:', err);
      if (err.response?.data?.error) {
        alert(err.response.data.error);
      }
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading || !numericUserId) {
    return (
      <div className={`${getSizeClasses(size)} flex items-center justify-center`}>
        <Loader2 size={getIconSize(size)} className="animate-spin text-gray-500" />
      </div>
    );
  }

  // Determine button state
  const isFollowing = following;
  const isRequested = requested && !following;

  // Get button text
  const getButtonText = () => {
    if (isRequested) return 'Requested';
    if (isFollowing) return 'Following';
    return 'Follow';
  };

  // Compact variant
  if (variant === 'compact') {
    return (
      <button
        onClick={handleFollowToggle}
        disabled={loading}
        className={`
          flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 active:scale-95
          ${isRequested 
            ? 'bg-gray-500/20 border border-gray-500/30 text-gray-400 cursor-default' 
            : isFollowing 
              ? 'bg-white/5 border border-white/10 text-gray-400 hover:bg-white/10 hover:text-gray-300' 
              : 'bg-blue-500 text-white hover:bg-blue-600'
          }
          ${loading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        {loading ? (
          <Loader2 size={12} className="animate-spin" />
        ) : isRequested ? (
          <Loader2 size={12} className="text-gray-500" />
        ) : isFollowing ? (
          <UserCheck size={12} />
        ) : (
          <UserPlus size={12} />
        )}
        {showText && getButtonText()}
      </button>
    );
  }

  // Profile variant
  if (variant === 'profile') {
    return (
      <button
        onClick={handleFollowToggle}
        disabled={loading || isRequested}
        className={`
          flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all duration-200 active:scale-[0.98]
          ${isRequested 
            ? 'bg-gray-500/20 border border-gray-500/30 text-gray-400 cursor-default' 
            : isFollowing 
              ? 'bg-white/5 border border-white/10 text-white hover:bg-white/10' 
              : 'bg-blue-500 text-white hover:bg-blue-600 shadow-lg shadow-blue-500/20'
          }
          ${loading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        {loading ? (
          <Loader2 size={18} className="animate-spin" />
        ) : isRequested ? (
          <>
            <Loader2 size={18} className="text-gray-500" />
            Requested
          </>
        ) : isFollowing ? (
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
      disabled={loading || isRequested}
      className={`
        flex items-center justify-center gap-2 ${getSizeClasses(size)} rounded-full font-semibold transition-all duration-200 active:scale-95
        ${isRequested 
          ? 'bg-gray-500/20 border border-gray-500/30 text-gray-400 cursor-default' 
          : isFollowing 
            ? 'bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10 hover:text-white' 
            : 'bg-blue-500 text-white hover:bg-blue-600 shadow-lg shadow-blue-500/20'
        }
        ${loading ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      {loading ? (
        <Loader2 size={getIconSize(size)} className="animate-spin" />
      ) : isRequested ? (
        <Loader2 size={getIconSize(size)} className="text-gray-500" />
      ) : isFollowing ? (
        <UserCheck size={getIconSize(size)} />
      ) : (
        <UserPlus size={getIconSize(size)} />
      )}
      {showText && <span className={size === 'sm' ? 'text-xs' : 'text-sm'}>{getButtonText()}</span>}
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
