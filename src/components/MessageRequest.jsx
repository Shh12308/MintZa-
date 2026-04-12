import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  X, Check, UserPlus, ChevronLeft, Search, ShieldCheck 
} from 'lucide-react';
import { MessageApp } from '../pages/Messages'; // Assuming the main app is exported as MessageApp or similar

export default function MessageRequestsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const response = await axios.get('/api/messages/requests');
        setRequests(Array.isArray(response.data) ? response.data : []);
      } catch (error) {
        console.error("Failed to fetch requests", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  const handleRequest = async (id, action) => {
    // Optimistic update
    setRequests(prev => prev.filter(req => req.id !== id));
    
    try {
      if (action === 'accept') {
        await axios.post(`/api/messages/requests/${id}/accept`);
      } else {
        await axios.delete(`/api/messages/requests/${id}`);
      }
    } catch (error) {
      console.error("Failed to handle request", error);
      // Revert on error if needed
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white pb-20">
      {/* Header */}
      <div className="px-4 pt-12 pb-4 bg-[#09090b] sticky top-0 z-10 border-b border-white/5">
        <div className="flex items-center gap-4 mb-4">
          <button onClick={() => navigate(-1)} className="p-1">
            <ChevronLeft size={28} />
          </button>
          <h1 className="text-2xl font-bold">Requests</h1>
        </div>
        
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
          <input 
            type="text" 
            placeholder="Search requests..." 
            className="w-full bg-[#1e1e1e] text-gray-200 pl-10 pr-4 py-2.5 rounded-xl border border-transparent focus:border-blue-500/50 focus:outline-none transition-colors placeholder-gray-600"
          />
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-500">
             <ShieldCheck size={48} className="mb-4 opacity-20" />
             <p className="font-medium text-gray-400">No pending requests</p>
             <p className="text-xs mt-1">You're all caught up!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {requests.map((req) => (
              <div key={req.id} className="flex items-center gap-3 p-4 bg-[#1e1e1e] rounded-2xl border border-white/5 hover:border-white/10 transition-colors">
                <img 
                  src={req.avatar || `https://picsum.photos/seed/${req.id}/100/100`} 
                  alt={req.username} 
                  className="w-14 h-14 rounded-full object-cover border border-white/10"
                />
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-white truncate">{req.username || 'Unknown User'}</h3>
                    <span className="text-[10px] text-gray-500 bg-white/5 px-1.5 py-0.5 rounded">1d</span>
                  </div>
                  <p className="text-sm text-gray-400 truncate mt-0.5">
                    {req.message || `Requested to connect with you.`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => handleRequest(req.id, 'decline')}
                    className="w-10 h-10 rounded-full bg-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-500 flex items-center justify-center transition-all"
                    title="Decline"
                  >
                    <X size={20} />
                  </button>
                  <button 
                    onClick={() => handleRequest(req.id, 'accept')}
                    className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shadow-lg shadow-blue-600/30 transition-all hover:scale-105"
                    title="Accept"
                  >
                    <Check size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
