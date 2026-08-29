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
    const token = localStorage.getItem('mintza_token');

    return token
      ? { Authorization: `Bearer ${token}` }
      : {};
  };

  // Convert userId safely to a number
  const numericUserId = Number(userId);

  // ==========================================
  // FETCH FOLLOW STATUS
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchFollowStatus = async () => {
      if (
        !Number.isInteger(numericUserId) ||
        numericUserId <= 0
      ) {
        setInitialLoading(false);
        return;
      }

      setInitialLoading(true);

      try {
        const res = await axios.get(
          `${BACKEND}/api/users/${numericUserId}/follow-status`,
          {
            headers: getAuthHeaders()
          }
        );

        if (cancelled) return;

        setFollowing(res.data?.following === true);
        setRequested(res.data?.requested === true);

      } catch (err) {
        if (cancelled) return;

        console.error('Failed to fetch follow status:', {
          message: err.message,
          status: err.response?.status,
          data: err.response?.data,
          url: err.config?.url
        });

        setFollowing(false);
        setRequested(false);

      } finally {
        if (!cancelled) {
          setInitialLoading(false);
        }
      }
    };

    fetchFollowStatus();

    return () => {
      cancelled = true;
    };
  }, [numericUserId]);

  // ==========================================
  // FOLLOW / UNFOLLOW / CANCEL REQUEST
  // ==========================================

  const handleFollowToggle = async (e) => {
    e?.stopPropagation();

    if (
      loading ||
      initialLoading ||
      !Number.isInteger(numericUserId) ||
      numericUserId <= 0
    ) {
      return;
    }

    setLoading(true);

    try {
      // ========================================
      // FOLLOWING OR REQUESTED
      // DELETE = UNFOLLOW / CANCEL REQUEST
      // ========================================

      if (following || requested) {
        const res = await axios.delete(
          `${BACKEND}/api/users/${numericUserId}/follow`,
          {
            headers: getAuthHeaders()
          }
        );

        const newFollowing = res.data?.following === true;
        const newRequested = res.data?.requested === true;

        setFollowing(newFollowing);
        setRequested(newRequested);

        onFollowChange?.(
          newFollowing,
          newRequested
        );

        return;
      }

      // ========================================
      // NOT FOLLOWING
      // POST = FOLLOW / SEND REQUEST
      // ========================================

      const res = await axios.post(
        `${BACKEND}/api/users/${numericUserId}/follow`,
        {},
        {
          headers: getAuthHeaders()
        }
      );

      const newFollowing = res.data?.following === true;
      const newRequested = res.data?.requested === true;

      setFollowing(newFollowing);
      setRequested(newRequested);

      onFollowChange?.(
        newFollowing,
        newRequested
      );

    } catch (err) {
      console.error('Follow toggle error:', {
        message: err.message,
        status: err.response?.status,
        data: err.response?.data,
        url: err.config?.url,
        method: err.config?.method
      });

      const errorMessage =
        err.response?.data?.error ||
        'Something went wrong. Please try again.';

      alert(errorMessage);

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // INITIAL LOADING
  // ==========================================

  if (
    initialLoading ||
    !Number.isInteger(numericUserId) ||
    numericUserId <= 0
  ) {
    return (
      <div
        className={`${getSizeClasses(size)} flex items-center justify-center`}
      >
        <Loader2
          size={getIconSize(size)}
          className="animate-spin text-gray-500"
        />
      </div>
    );
  }

  // ==========================================
  // BUTTON STATE
  // ==========================================

  const isFollowing = following;
  const isRequested = requested && !following;

  const getButtonText = () => {
    if (isRequested) return 'Requested';
    if (isFollowing) return 'Following';
    return 'Follow';
  };

  // ==========================================
  // COMPACT VARIANT
  // ==========================================

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={handleFollowToggle}
        disabled={loading}
        aria-label={getButtonText()}
        className={`
          flex items-center gap-1.5
          px-3 py-1.5
          rounded-full
          text-xs font-semibold
          transition-all duration-200
          active:scale-95

          ${
            isRequested
              ? 'bg-gray-500/20 border border-gray-500/30 text-gray-400 hover:bg-gray-500/30'
              : isFollowing
                ? 'bg-white/5 border border-white/10 text-gray-400 hover:bg-white/10 hover:text-gray-300'
                : 'bg-blue-500 text-white hover:bg-blue-600'
          }

          ${
            loading
              ? 'opacity-50 cursor-not-allowed'
              : ''
          }
        `}
      >
        {loading ? (
          <Loader2
            size={12}
            className="animate-spin"
          />
        ) : isRequested ? (
          <Loader2
            size={12}
            className="text-gray-500"
          />
        ) : isFollowing ? (
          <UserCheck size={12} />
        ) : (
          <UserPlus size={12} />
        )}

        {showText && getButtonText()}
      </button>
    );
  }

  // ==========================================
  // PROFILE VARIANT
  // ==========================================

  if (variant === 'profile') {
    return (
      <button
        type="button"
        onClick={handleFollowToggle}
        disabled={loading}
        aria-label={getButtonText()}
        className={`
          flex items-center justify-center
          gap-2
          px-6 py-3
          rounded-xl
          text-sm font-bold
          transition-all duration-200
          active:scale-[0.98]

          ${
            isRequested
              ? 'bg-gray-500/20 border border-gray-500/30 text-gray-400 hover:bg-gray-500/30'
              : isFollowing
                ? 'bg-white/5 border border-white/10 text-white hover:bg-white/10'
                : 'bg-blue-500 text-white hover:bg-blue-600 shadow-lg shadow-blue-500/20'
          }

          ${
            loading
              ? 'opacity-50 cursor-not-allowed'
              : ''
          }
        `}
      >
        {loading ? (
          <Loader2
            size={18}
            className="animate-spin"
          />
        ) : isRequested ? (
          <>
            <Loader2
              size={18}
              className="text-gray-500"
            />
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

  // ==========================================
  // DEFAULT VARIANT
  // ==========================================

  return (
    <button
      type="button"
      onClick={handleFollowToggle}
      disabled={loading}
      aria-label={getButtonText()}
      className={`
        flex items-center justify-center
        gap-2
        ${getSizeClasses(size)}
        rounded-full
        font-semibold
        transition-all duration-200
        active:scale-95

        ${
          isRequested
            ? 'bg-gray-500/20 border border-gray-500/30 text-gray-400 hover:bg-gray-500/30'
            : isFollowing
              ? 'bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10 hover:text-white'
              : 'bg-blue-500 text-white hover:bg-blue-600 shadow-lg shadow-blue-500/20'
        }

        ${
          loading
            ? 'opacity-50 cursor-not-allowed'
            : ''
        }
      `}
    >
      {loading ? (
        <Loader2
          size={getIconSize(size)}
          className="animate-spin"
        />
      ) : isRequested ? (
        <Loader2
          size={getIconSize(size)}
          className="text-gray-500"
        />
      ) : isFollowing ? (
        <UserCheck
          size={getIconSize(size)}
        />
      ) : (
        <UserPlus
          size={getIconSize(size)}
        />
      )}

      {showText && (
        <span
          className={
            size === 'sm'
              ? 'text-xs'
              : 'text-sm'
          }
        >
          {getButtonText()}
        </span>
      )}
    </button>
  );
}

// ==========================================
// SIZE HELPERS
// ==========================================

function getSizeClasses(size) {
  switch (size) {
    case 'sm':
      return 'px-3 py-1.5';

    case 'lg':
      return 'px-6 py-3';

    default:
      return 'px-4 py-2';
  }
}

function getIconSize(size) {
  switch (size) {
    case 'sm':
      return 14;

    case 'lg':
      return 20;

    default:
      return 16;
  }
}
