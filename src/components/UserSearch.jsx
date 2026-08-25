import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Loader2, UserPlus, MessageSquare, UserCheck } from 'lucide-react';
import axios from 'axios';
import { BACKEND } from '../utils/api';
import { useNavigate } from 'react-router-dom';
import FollowButton from './FollowButton';
import MessageButton from './MessageButton';

export default function UserSearch({ 
  placeholder = 'Search users...', 
  onSelect,
  showActions = true,
  autoFocus = false 
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("mintza_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const searchUsers = async () => {
      if (query.length < 2) {
        setResults([]);
        setShowResults(false);
        return;
      }

      setLoading(true);
      try {
        const res = await axios.get(
          `${BACKEND}/api/users/search?q=${encodeURIComponent(query)}&limit=10`,
          { headers: getAuthHeaders() }
        );
        setResults(res.data.users || []);
        setShowResults(true);
      } catch (err) {
        console.error('Search error:', err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    };

    const debounceTimer = setTimeout(searchUsers, 300);
    return () => clearTimeout(debounceTimer);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowResults(false);
      }
    };

    if (showResults) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showResults]);

  const handleSelectUser = (user) => {
    if (onSelect) {
      onSelect(user);
    } else {
      navigate(`/viewprofile/${user.id}`);
    }
    setShowResults(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
        <input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setShowResults(true)}
          className="w-full bg-[#1e1e1e] text-gray-200 pl-10 pr-10 py-2.5 rounded-xl border border-transparent focus:border-blue-500/50 focus:outline-none transition-colors placeholder-gray-600"
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setResults([]); setShowResults(false); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
          >
            <X size={18} />
          </button>
        )}
        {loading && (
          <Loader2 className="absolute right-10 top-1/2 -translate-y-1/2 animate-spin text-gray-500" size={18} />
        )}
      </div>

      {showResults && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 max-h-[400px] overflow-y-auto custom-scroll">
          {results.map((user) => (
            <div
              key={user.id}
              className="flex items-center gap-3 p-3 hover:bg-white/5 transition-colors cursor-pointer"
              onClick={() => handleSelectUser(user)}
            >
              <img
                src={user.profile_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.username)}&background=1e1e1e&color=999`}
                className="w-10 h-10 rounded-full object-cover bg-gray-800 flex-shrink-0"
                alt={user.username}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-white truncate">{user.username}</span>
                  {user.is_verified && (
                    <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-[8px] font-bold">✓</span>
                    </div>
                  )}
                  {user.is_musician && (
                    <span className="text-[10px] bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded-full font-medium">
                      🎵 Musician
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 truncate">
                  {user.followers_count || 0} followers
                </p>
              </div>

              {showActions && (
                <div className="flex items-center gap-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                  <FollowButton
                    userId={user.id}
                    size="sm"
                    variant="compact"
                    showText={false}
                  />
                  <MessageButton
                    userId={user.id}
                    username={user.username}
                    variant="icon"
                    size="sm"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showResults && query.length >= 2 && !loading && results.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl p-6 text-center z-50">
          <p className="text-gray-500 text-sm">No users found for "{query}"</p>
        </div>
      )}
    </div>
  );
}
