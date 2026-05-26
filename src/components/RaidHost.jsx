// components/RaidHost.jsx
import { useState, useCallback, useMemo } from "react";
import { Zap, Users, Search, X, ArrowRight, Tv } from "lucide-react";

export function RaidPanel({ streamId, socket, currentViewers }) {
  const [isRaiding, setIsRaiding] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [showPanel, setShowPanel] = useState(false);
  const [raidCountdown, setRaidCountdown] = useState(null);

  const searchChannels = useCallback(async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const res = await fetch(`${BACKEND}/api/livestreams/search?q=${encodeURIComponent(query)}&exclude=${streamId}`);
      const data = await res.json();
      setSearchResults(data.streams || []);
    } catch (err) {
      console.error("Search error:", err);
    }
  }, [streamId]);

  const initiateRaid = useCallback(async () => {
    if (!selectedChannel) return;

    // Start countdown
    setRaidCountdown(5);
    setIsRaiding(true);

    const countdownInterval = setInterval(() => {
      setRaidCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          
          // Execute raid
          socket?.emit("initiate-raid", {
            fromStreamId: streamId,
            toStreamId: selectedChannel.stream_id,
            viewerCount: currentViewers
          });

          setTimeout(() => {
            setIsRaiding(false);
            setShowPanel(false);
            setSelectedChannel(null);
          }, 1000);

          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [selectedChannel, streamId, socket, currentViewers]);

  return (
    <>
      <button
        onClick={() => setShowPanel(!showPanel)}
        className="flex items-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-sm font-medium transition-colors"
        disabled={isRaiding}
      >
        <Zap className="w-4 h-4" />
        Raid
      </button>

      {/* Raid Countdown Overlay */}
      {isRaiding && raidCountdown > 0 && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center">
          <div className="text-center">
            <div className="text-8xl font-black text-purple-400 animate-pulse">
              {raidCountdown}
            </div>
            <p className="text-2xl font-bold mt-4">
              Raiding {selectedChannel?.username}!
            </p>
            <p className="text-gray-400 mt-2">
              {currentViewers.toLocaleString()} viewers incoming
            </p>
            {selectedChannel && (
              <div className="mt-6 flex items-center justify-center gap-4">
                <img 
                  src={selectedChannel.avatar} 
                  alt={selectedChannel.username}
                  className="w-20 h-20 rounded-full border-4 border-purple-500"
                />
                <ArrowRight className="w-8 h-8 text-purple-400" />
                <div className="text-left">
                  <p className="font-bold text-lg">{selectedChannel.title}</p>
                  <p className="text-gray-400 flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {selectedChannel.viewers.toLocaleString()} viewers
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Raid Panel */}
      {showPanel && (
        <div className="fixed inset-0 bg-black/60 z-40 flex items-center justify-center p-4">
          <div className="bg-gray-900 w-full max-w-lg rounded-2xl border border-gray-700 overflow-hidden">
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <h3 className="font-bold flex items-center gap-2">
                <Zap className="w-5 h-5 text-purple-400" />
                Raid a Channel
              </h3>
              <button onClick={() => setShowPanel(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search */}
            <div className="p-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    searchChannels(e.target.value);
                  }}
                  placeholder="Search for a live channel..."
                  className="w-full pl-10 pr-4 py-2 bg-gray-800 rounded-lg text-sm focus:ring-1 focus:ring-purple-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Results */}
            <div className="max-h-96 overflow-y-auto px-4 pb-4 space-y-2">
              {searchResults.length === 0 && searchQuery && (
                <p className="text-center text-gray-500 text-sm py-8">
                  No live channels found
                </p>
              )}

              {searchResults.map(channel => (
                <button
                  key={channel.stream_id}
                  onClick={() => setSelectedChannel(channel)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${
                    selectedChannel?.stream_id === channel.stream_id
                      ? "border-purple-500 bg-purple-500/10"
                      : "border-gray-700 hover:border-gray-600 hover:bg-gray-800/50"
                  }`}
                >
                  <img 
                    src={channel.avatar} 
                    alt={channel.username}
                    className="w-12 h-12 rounded-full"
                  />
                  <div className="flex-1 text-left">
                    <p className="font-medium flex items-center gap-2">
                      {channel.username}
                      <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    </p>
                    <p className="text-sm text-gray-400 truncate">{channel.title}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {channel.viewers.toLocaleString()} viewers
                    </p>
                  </div>
                  {selectedChannel?.stream_id === channel.stream_id && (
                    <span className="text-purple-400">✓</span>
                  )}
                </button>
              ))}
            </div>

            {/* Raid Button */}
            {selectedChannel && (
              <div className="p-4 border-t border-gray-700 bg-gray-800/50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-gray-400">
                    Raiding with <strong className="text-white">{currentViewers.toLocaleString()}</strong> viewers
                  </span>
                </div>
                <button
                  onClick={initiateRaid}
                  className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 rounded-xl font-bold text-lg transition-all flex items-center justify-center gap-2"
                >
                  <Zap className="w-5 h-5" />
                  RAID NOW
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export function HostMode({ streamId, socket, isOwner }) {
  const [isHosting, setIsHosting] = useState(false);
  const [hostedChannel, setHostedChannel] = useState(null);
  const [showPanel, setShowPanel] = useState(false);

  const startHosting = useCallback((channel) => {
    socket?.emit("start-host", {
      streamId,
      hostedStreamId: channel.stream_id
    });
    setHostedChannel(channel);
    setIsHosting(true);
    setShowPanel(false);
  }, [streamId, socket]);

  const stopHosting = useCallback(() => {
    socket?.emit("stop-host", { streamId });
    setHostedChannel(null);
    setIsHosting(false);
  }, [streamId, socket]);

  return (
    <>
      {isOwner && (
        <button
          onClick={() => isHosting ? stopHosting() : setShowPanel(!showPanel)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            isHosting 
              ? "bg-red-600 hover:bg-red-700" 
              : "bg-gray-700 hover:bg-gray-600"
          }`}
        >
          <Tv className="w-4 h-4" />
          {isHosting ? "Stop Host" : "Host"}
        </button>
      )}

      {/* Hosted Channel Display */}
      {isHosting && hostedChannel && (
        <div className="absolute inset-0 bg-black z-20 flex items-center justify-center">
          <div className="text-center">
            <p className="text-gray-400 mb-2">Now Hosting</p>
            <img 
              src={hostedChannel.avatar} 
              alt={hostedChannel.username}
              className="w-24 h-24 rounded-full mx-auto mb-4 border-4 border-blue-500"
            />
            <h2 className="text-2xl font-bold">{hostedChannel.username}</h2>
            <p className="text-gray-400 mt-2">{hostedChannel.title}</p>
            <button 
              onClick={stopHosting}
              className="mt-4 px-6 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm"
            >
              Back to My Stream
            </button>
          </div>
        </div>
      )}
    </>
  );
}
