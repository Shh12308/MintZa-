import React, { useState } from 'react';
import { MessageSquare, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BACKEND } from '../utils/api';

export default function MessageButton({ 
  userId, 
  username,
  size = 'md',
  variant = 'default' // 'default', 'compact', 'profile', 'icon'
}) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("mintza_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const handleSendMessage = async (e) => {
    e?.stopPropagation();
    if (loading) return;

    setLoading(true);
    try {
      // Create or get existing chat
      const res = await axios.post(
        `${BACKEND}/api/chats/direct`,
        { userId },
        { headers: getAuthHeaders() }
      );

      // Navigate to messages and open the chat
      navigate('/messages', { 
        state: { 
          openChat: {
            id: res.data.id,
            name: res.data.name,
            avatar: res.data.avatar,
            type: res.data.type,
            otherUserId: userId
          }
        }
      });
      
    } catch (err) {
      console.error('Create chat error:', err);
      const errorMsg = err.response?.data?.error || 'Failed to start conversation';
      alert(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Icon-only variant
  if (variant === 'icon') {
    return (
      <button
        onClick={handleSendMessage}
        disabled={loading}
        className={`
          p-2 rounded-full transition-all duration-200 active:scale-90
          ${size === 'sm' ? 'hover:bg-white/5' : 'hover:bg-white/10'}
          ${loading ? 'opacity-50 cursor-not-allowed' : 'text-gray-400 hover:text-white'}
        `}
        title={`Message ${username || 'user'}`}
      >
        {loading ? (
          <Loader2 size={size === 'sm' ? 16 : 20} className="animate-spin" />
        ) : (
          <MessageSquare size={size === 'sm' ? 16 : 20} />
        )}
      </button>
    );
  }

  // Compact variant
  if (variant === 'compact') {
    return (
      <button
        onClick={handleSendMessage}
        disabled={loading}
        className={`
          flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold 
          bg-white/5 border border-white/10 text-gray-300 
          hover:bg-white/10 hover:text-white transition-all duration-200 active:scale-95
          ${loading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        {loading ? (
          <Loader2 size={12} className="animate-spin" />
        ) : (
          <MessageSquare size={12} />
        )}
        Message
      </button>
    );
  }

  // Profile variant (larger)
  if (variant === 'profile') {
    return (
      <button
        onClick={handleSendMessage}
        disabled={loading}
        className={`
          flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold 
          bg-white/5 border border-white/10 text-white 
          hover:bg-white/10 transition-all duration-200 active:scale-[0.98]
          ${loading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        {loading ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <MessageSquare size={18} />
        )}
        Message
      </button>
    );
  }

  // Default variant
  return (
    <button
      onClick={handleSendMessage}
      disabled={loading}
      className={`
        flex items-center justify-center gap-2 ${size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'} 
        rounded-full font-semibold 
        bg-white/5 border border-white/10 text-gray-300 
        hover:bg-white/10 hover:text-white transition-all duration-200 active:scale-95
        ${loading ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      {loading ? (
        <Loader2 size={size === 'sm' ? 14 : 16} className="animate-spin" />
      ) : (
        <MessageSquare size={size === 'sm' ? 14 : 16} />
      )}
      Message
    </button>
  );
}
