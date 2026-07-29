import React, { useState, useEffect, useRef, useCallback } from 'react';
// IMPORTANT: Shaka Player must be installed — npm install shaka-player
import shaka from 'shaka-player';
import { useUnifiedVideo } from "../context/UnifiedVideoContext";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { BACKEND } from "../utils/api";
import {
  HeartIcon, HandThumbDownIcon, ShareIcon, BookmarkIcon,
  ArrowsPointingOutIcon, PlayIcon, PauseIcon,
  SpeakerWaveIcon, SpeakerXMarkIcon, ForwardIcon, BackwardIcon,
  ArrowLeftIcon, ExclamationTriangleIcon, HomeIcon,
  RectangleStackIcon, XMarkIcon, EllipsisHorizontalIcon,
  ChevronDownIcon, ChevronUpIcon, ChevronLeftIcon,
  FlagIcon, ScissorsIcon,
  LinkIcon, ChatBubbleLeftRightIcon, Cog6ToothIcon,
  ClipboardDocumentCheckIcon, CheckIcon, BellIcon,
  ChartBarIcon,
} from '@heroicons/react/24/solid';

// --- CONSOLE ERROR SUPPRESSION ---
(() => {
  const o = console.error;
  const p = ['AbortError', 'NotAllowedError'];
  console.error = function (...a) { if (!a.some(x => typeof x === 'string' && p.some(q => x.includes(q)))) o.apply(console, a); };
})();

/* ===================== HELPERS ===================== */
const formatNumber = (n) => {
  if (!n) return '0';
  if (typeof n === 'string') return n;
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return n.toString();
};
const formatTime = (s) => {
  if (isNaN(s)) return '0:00';
  if (s >= 3600) {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
    return `${h}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  }
  return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}`;
};
const formatTimeAgo = (d) => {
  if (!d) return '';
  const diff = (Date.now() - new Date(d)) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
  return `${Math.floor(diff / 2592000)}mo ago`;
};
const mapVideo = (v) => ({
  ...v,
  channelName: v.username || v.channelName || 'Unknown',
  channelAvatar: v.avatar || v.profile_url || v.channelAvatar || '',
  channelSubscribers: v.subscriber_count || v.channelSubscribers || 0,
  src: v.video_url || v.src || '',
  thumbnail: v.thumbnail_url || v.thumbnail || '',
  timeAgo: formatTimeAgo(v.created_at) || v.timeAgo || '',
  createdAt: v.created_at || v.createdAt || '',
  subtitles: v.auto_captions || v.subtitles || [],
});
const authHeaders = () => {
  const t = localStorage.getItem('mintza_token');
  return { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) };
};

/* ===================== TOAST ===================== */
function Toast({ message, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2500); return () => clearTimeout(t); }, [onDone]);
  if (!message) return null;
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[200] bg-[#f1f1f1] text-[#0f0f0f] px-5 py-2.5 rounded-lg text-sm font-medium shadow-xl animate-[slideUp_0.25s_ease]">
      {message}
    </div>
  );
}

/* ===================== SHARE MODAL ===================== */
function ShareModal({ video, onClose }) {
  const [copied, setCopied] = useState(false);
  const link = video ? `${window.location.origin}/watch/${video.id}` : '';
  const embedCode = `<iframe width="560" height="315" src="${link}" frameborder="0" allowfullscreen></iframe>`;
  const copy = (text) => { navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); };
  const socials = [
    { name: 'WhatsApp', color: '#25D366', letter: 'W' },
    { name: 'Twitter', color: '#1DA1F2', letter: 'X' },
    { name: 'Facebook', color: '#1877F2', letter: 'f' },
    { name: 'Telegram', color: '#0088cc', letter: 'T' },
    { name: 'Reddit', color: '#FF4500', letter: 'R' },
    { name: 'Email', color: '#EA4335', letter: '@' },
  ];
  return (
    <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70" />
      <div className="relative bg-[#272727] w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl p-5 pb-8 animate-[slideUp_0.3s_ease] max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold">Share</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-[#3a3a3a] rounded-full"><XMarkIcon className="w-5 h-5" /></button>
        </div>
        <div className="flex gap-4 justify-center mb-6 overflow-x-auto pb-2">
          {socials.map((s) => (
            <button key={s.name} className="flex flex-col items-center gap-1.5 flex-shrink-0 group"
              onClick={() => window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(link)}`, '_blank')}>
              <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg transition-transform group-hover:scale-110"
                style={{ backgroundColor: s.color }}>{s.letter}</div>
              <span className="text-[11px] text-[#aaa]">{s.name}</span>
            </button>
          ))}
        </div>
        <div className="space-y-4">
          <div>
            <label className="text-xs text-[#aaa] mb-1.5 block">Link</label>
            <div className="flex gap-2">
              <input readOnly value={link} className="flex-1 bg-[#1a1a1a] border border-[#404040] rounded-lg px-3 py-2 text-sm text-[#f1f1f1] outline-none focus:border-[#3ea6ff]" />
              <button onClick={() => copy(link)} className="px-4 py-2 bg-[#3ea6ff] text-[#0f0f0f] rounded-lg text-sm font-medium hover:bg-[#65b8ff] flex items-center gap-1.5 transition">
                {copied ? <CheckIcon className="w-4 h-4" /> : <ClipboardDocumentCheckIcon className="w-4 h-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
          <div>
            <label className="text-xs text-[#aaa] mb-1.5 block">Embed code</label>
            <div className="flex gap-2">
              <input readOnly value={embedCode} className="flex-1 bg-[#1a1a1a] border border-[#404040] rounded-lg px-3 py-2 text-xs text-[#f1f1f1] outline-none focus:border-[#3ea6ff] font-mono" />
              <button onClick={() => copy(embedCode)} className="px-3 py-2 bg-[#3a3a3a] hover:bg-[#4a4a4a] rounded-lg text-sm transition">
                <ClipboardDocumentCheckIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ===================== MORE MENU ===================== */
function MoreMenu({ onClose, onToast }) {
  const items = [
    { icon: BookmarkIcon, label: 'Save to Watch later' },
    { icon: RectangleStackIcon, label: 'Save to playlist' },
    { icon: ScissorsIcon, label: 'Clip' },
    { icon: LinkIcon, label: 'Copy link', action: () => { navigator.clipboard.writeText(window.location.href); onToast('Link copied to clipboard'); } },
    { icon: FlagIcon, label: 'Report' },
  ];
  return (
    <div className="fixed inset-0 z-[100]" onClick={onClose}>
      <div className="absolute inset-0" />
      <div className="absolute right-4 top-full mt-1 w-60 bg-[#272727] rounded-xl py-2 shadow-2xl border border-[#404040]/50 animate-[fadeIn_0.15s_ease]" onClick={(e) => e.stopPropagation()}>
        {items.map((item, i) => (
          <button key={i} onClick={() => { item.action?.(); onClose(); }}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition">
            <item.icon className="w-5 h-5 text-[#aaa]" />
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ===================== SETTINGS MENU (Quality / Speed / Stats) ===================== */
function SettingsMenu({
  tracks, currentQuality, currentSpeed, showStats,
  onClose, onSelectQuality, onSelectSpeed, onToggleStats,
}) {
  const [page, setPage] = useState('main');
  const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

  // Deduplicate tracks by height, keep highest bandwidth per height
  const qualities = [...new Map(
    tracks.map(t => [t.height, t])
  ).values()].sort((a, b) => b.height - a.height);

  const handleSelectQuality = (trackOrAuto) => {
    onSelectQuality(trackOrAuto);
    onClose();
  };
  const handleSelectSpeed = (s) => {
    onSelectSpeed(s);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100]" onClick={onClose}>
      <div className="absolute inset-0" />
      <div
        className="absolute right-2 bottom-16 w-60 bg-[#272727] rounded-xl py-2 shadow-2xl border border-[#404040]/50 animate-[fadeIn_0.15s_ease] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* --- MAIN PAGE --- */}
        {page === 'main' && (
          <>
            <button
              onClick={() => setPage('quality')}
              className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition"
            >
              <span>Quality</span>
              <span className="flex items-center gap-2">
                <span className="text-[#aaa] text-xs">{currentQuality}</span>
                <ChevronLeftIcon className="w-4 h-4 rotate-180 text-[#aaa]" />
              </span>
            </button>
            <button
              onClick={() => setPage('speed')}
              className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition"
            >
              <span>Playback speed</span>
              <span className="flex items-center gap-2">
                <span className="text-[#aaa] text-xs">{currentSpeed === 1 ? 'Normal' : `${currentSpeed}x`}</span>
                <ChevronLeftIcon className="w-4 h-4 rotate-180 text-[#aaa]" />
              </span>
            </button>
            <button
              onClick={() => { onToggleStats(); onClose(); }}
              className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition"
            >
              <span className="flex items-center gap-2">
                <ChartBarIcon className="w-4 h-4 text-[#aaa]" />
                Stats for nerds
              </span>
              {showStats && <CheckIcon className="w-4 h-4 text-[#3ea6ff]" />}
            </button>
          </>
        )}

        {/* --- QUALITY PAGE --- */}
        {page === 'quality' && (
          <>
            <button
              onClick={() => setPage('main')}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition border-b border-[#404040] mb-1"
            >
              <ChevronLeftIcon className="w-4 h-4" />
              <span className="font-medium">Quality</span>
            </button>
            <button
              onClick={() => handleSelectQuality('auto')}
              className={`w-full text-right px-4 py-2 text-sm hover:bg-[#3a3a3a] transition ${currentQuality === 'Auto' ? 'text-[#3ea6ff] font-medium' : 'text-[#f1f1f1]'}`}
            >
              <span className="flex items-center justify-between">
                <span>Auto</span>
                {currentQuality === 'Auto' && <CheckIcon className="w-4 h-4" />}
              </span>
            </button>
            {qualities.map((t) => {
              const label = `${t.height}p${t.frameRate > 30 ? ` (${Math.round(t.frameRate)}fps)` : ''}`;
              const isActive = currentQuality === label;
              return (
                <button
                  key={t.height}
                  onClick={() => handleSelectQuality(t)}
                  className={`w-full text-right px-4 py-2 text-sm hover:bg-[#3a3a3a] transition ${isActive ? 'text-[#3ea6ff] font-medium' : 'text-[#f1f1f1]'}`}
                >
                  <span className="flex items-center justify-between">
                    <span>{label}</span>
                    {isActive && <CheckIcon className="w-4 h-4" />}
                  </span>
                </button>
              );
            })}
            {qualities.length === 0 && (
              <div className="px-4 py-4 text-xs text-[#717171] text-center">
                No adaptive qualities available.<br />This video may not use HLS/DASH streaming.
              </div>
            )}
          </>
        )}

        {/* --- SPEED PAGE --- */}
        {page === 'speed' && (
          <>
            <button
              onClick={() => setPage('main')}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition border-b border-[#404040] mb-1"
            >
              <ChevronLeftIcon className="w-4 h-4" />
              <span className="font-medium">Playback speed</span>
            </button>
            {speeds.map((s) => {
              const isActive = currentSpeed === s;
              return (
                <button
                  key={s}
                  onClick={() => handleSelectSpeed(s)}
                  className={`w-full text-right px-4 py-2 text-sm hover:bg-[#3a3a3a] transition ${isActive ? 'text-[#3ea6ff] font-medium' : 'text-[#f1f1f1]'}`}
                >
                  <span className="flex items-center justify-between">
                    <span>{s === 1 ? 'Normal' : `${s}x`}</span>
                    {isActive && <CheckIcon className="w-4 h-4" />}
                  </span>
                </button>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

/* ===================== STATS FOR NERDS PANEL ===================== */
function StatsPanel({ shakaPlayer, videoEl }) {
  const [stats, setStats] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(true);
    const interval = setInterval(() => {
      if (!shakaPlayer || !videoEl) return;
      try {
        const s = shakaPlayer.getStats();
        let activeHeight = 'N/A';
        try {
          const vTracks = shakaPlayer.getVariantTracks();
          const active = vTracks.find(t => t.active);
          if (active) activeHeight = `${active.height}p`;
        } catch (e) { /* no tracks */ }

        setStats({
          resolution: s.width && s.height ? `${s.width}×${s.height}` : 'N/A',
          currentQuality: activeHeight,
          bandwidth: s.bandwidthEstimate ? `${(s.bandwidthEstimate / 1e6).toFixed(2)} Mbps` : 'N/A',
          streamBandwidth: s.streamBandwidth ? `${(s.streamBandwidth / 1e6).toFixed(2)} Mbps` : 'N/A',
          bufferHealth: typeof s.bufferLength === 'number' ? `${s.bufferLength.toFixed(1)}s` : 'N/A',
          bufferFullness: typeof s.bufferFullness === 'number' ? `${(s.bufferFullness * 100).toFixed(0)}%` : 'N/A',
          volume: `${Math.round(videoEl.volume * 100)}%`,
          droppedFrames: s.droppedFrames ?? 0,
          decodedFrames: s.decodedFrames ?? 0,
          corruptedFrames: s.corruptedFrames ?? 0,
          currentTime: formatTime(videoEl.currentTime),
          loadLatency: s.loadLatencyMs ? `${s.loadLatencyMs.toFixed(0)}ms` : 'N/A',
          bufferingTime: s.bufferingTimeMs ? `${(s.bufferingTimeMs / 1000).toFixed(1)}s` : 'N/A',
        });
      } catch (e) { /* stats not available */ }
    }, 500);
    return () => { clearInterval(interval); setVisible(false); };
  }, [shakaPlayer, videoEl]);

  if (!visible || !stats) return null;

  const Row = ({ label, value }) => (
    <div className="flex justify-between gap-4">
      <span className="text-white/50">{label}</span>
      <span className="text-white/90">{value}</span>
    </div>
  );

  return (
    <div className="absolute top-4 left-4 z-40 bg-black/85 backdrop-blur-sm text-[11px] font-mono p-3 rounded-lg pointer-events-none space-y-[3px] leading-relaxed min-w-[220px] border border-white/10">
      <div className="text-white/40 text-[9px] uppercase tracking-widest mb-1.5 font-sans font-bold">Stats for nerds</div>
      <Row label="Resolution" value={stats.resolution} />
      <Row label="Current quality" value={stats.currentQuality} />
      <Row label="Bandwidth" value={stats.bandwidth} />
      <Row label="Stream bitrate" value={stats.streamBandwidth} />
      <Row label="Buffer health" value={stats.bufferHealth} />
      <Row label="Buffer fullness" value={stats.bufferFullness} />
      <Row label="Volume" value={stats.volume} />
      <Row label="Dropped frames" value={String(stats.droppedFrames)} />
      <Row label="Decoded frames" value={String(stats.decodedFrames)} />
      <Row label="Corrupted frames" value={String(stats.corruptedFrames)} />
      <Row label="Current time" value={stats.currentTime} />
      <Row label="Load latency" value={stats.loadLatency} />
      <Row label="Buffering time" value={stats.bufferingTime} />
    </div>
  );
}

/* ===================== SEEK OVERLAY ===================== */
function SeekOverlay({ direction, visible }) {
  if (!visible) return null;
  return (
    <div className={`absolute top-1/2 -translate-y-1/2 ${direction === 'left' ? 'left-8' : 'right-8'} z-30 flex flex-col items-center gap-1 pointer-events-none animate-[fadeIn_0.15s_ease]`}>
      <div className="bg-black/60 p-2.5 rounded-full">
        {direction === 'left' ? <BackwardIcon className="w-6 h-6 text-white" /> : <ForwardIcon className="w-6 h-6 text-white" />}
      </div>
      <span className="text-xs text-white bg-black/60 px-2 py-0.5 rounded">10s</span>
    </div>
  );
}

/* ===================== HEART ANIMATION ===================== */
function HeartBurst({ visible }) {
  if (!visible) return null;
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none">
      <HeartIcon className="w-20 h-20 text-white drop-shadow-2xl animate-[heartBurst_0.8s_ease_forwards]" />
    </div>
  );
}

/* ===================== QUALITY BADGE ===================== */
function QualityBadge({ label, visible }) {
  if (!visible || !label) return null;
  return (
    <div className="absolute top-4 right-4 z-30 bg-black/70 backdrop-blur-sm text-white text-xs font-semibold px-2.5 py-1 rounded-md animate-[fadeIn_0.2s_ease]">
      {label}
    </div>
  );
}

/* ===================== DESCRIPTION BOX ===================== */
function DescriptionBox({ video, open, onToggle }) {
  const [descOpen, setDescOpen] = useState(false);
  const isOpen = open !== undefined ? open : descOpen;
  const toggle = onToggle || (() => setDescOpen(v => !v));
  return (
    <div
      onClick={toggle}
      className={`relative mt-4 bg-[#272727] hover:bg-[#303030] p-3 rounded-xl cursor-pointer transition-colors ${isOpen ? '' : 'max-h-[80px] overflow-hidden'}`}
    >
      <div className="flex gap-2 text-sm text-[#aaa] font-medium mb-1">
        <span>{formatNumber(video.views)} views</span>
        <span>•</span>
        <span>{video.createdAt ? new Date(video.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : ''}</span>
      </div>
      <p className="text-sm text-[#f1f1f1] whitespace-pre-wrap leading-relaxed">{video.description || 'No description available.'}</p>
      {!isOpen && (
        <>
          <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-[#272727] to-transparent pointer-events-none" />
          <span className="relative -mt-4 block text-sm font-medium text-[#f1f1f1] z-10">...more</span>
        </>
      )}
      {isOpen && <span className="block text-sm font-medium text-[#f1f1f1] mt-2">Show less</span>}
    </div>
  );
}

/* ===================== COMMENT SECTION ===================== */
function CommentSection({ videoId, user }) {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [sort, setSort] = useState('top');
  const [showInput, setShowInput] = useState(false);
  const [localComments, setLocalComments] = useState([]);
  useEffect(() => {
    if (!videoId) return;
    (async () => {
      try {
        const r = await fetch(`${BACKEND}/api/videos/${videoId}/comments`, { headers: authHeaders(), credentials: 'include' });
        if (r.ok) { const d = await r.json(); setComments(Array.isArray(d.data) ? d.data : []); }
      } catch (_) { }
    })();
  }, [videoId]);
  const allComments = [...localComments, ...comments];
  const sorted = sort === 'newest' ? [...allComments].reverse() : allComments;
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setLocalComments(prev => [{
      id: Date.now(), authorAvatar: user?.avatar, authorName: user?.username || 'You',
      timeAgo: 'Just now', text: newComment, likes: 0
    }, ...prev]);
    setNewComment('');
  };
  return (
    <div className="mt-6 pb-10">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold">{allComments.length} Comments</h3>
        <button onClick={() => setSort(s => s === 'top' ? 'newest' : 'top')}
          className="flex items-center gap-1.5 text-sm text-[#aaa] hover:text-[#f1f1f1] transition">
          <ChatBubbleLeftRightIcon className="w-5 h-5" />
          {sort === 'top' ? 'Top comments' : 'Newest first'}
          <ChevronDownIcon className="w-4 h-4" />
        </button>
      </div>
      <div className="flex gap-3 mb-8">
        <img src={user?.avatar || `https://ui-avatars.com/api/?name=Me&background=717171&color=f1f1f1&size=80`}
          className="w-10 h-10 rounded-full flex-shrink-0 cursor-pointer" alt="" />
        <div className="flex-1">
          {!showInput ? (
            <input type="text" placeholder="Add a comment..."
              className="w-full bg-transparent border-b border-[#303030] focus:border-[#f1f1f1] pb-1.5 text-sm outline-none transition-colors placeholder:text-[#717171]"
              onFocus={() => setShowInput(true)} />
          ) : (
            <form onSubmit={handleSubmit}>
              <textarea placeholder="Add a comment..."
                className="w-full bg-transparent outline-none text-sm resize-none min-h-[40px] placeholder:text-[#717171]"
                value={newComment} onChange={(e) => setNewComment(e.target.value)} autoFocus rows={1} />
              <div className="flex items-center justify-between mt-2">
                <button type="button" onClick={() => { setShowInput(false); setNewComment(''); }}
                  className="p-2 hover:bg-[#272727] rounded-full transition"><XMarkIcon className="w-5 h-5 text-[#aaa]" /></button>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => { setShowInput(false); setNewComment(''); }}
                    className="px-4 py-1.5 text-sm rounded-full hover:bg-[#272727] font-medium transition">Cancel</button>
                  <button type="submit" disabled={!newComment.trim()}
                    className="px-4 py-1.5 text-sm rounded-full bg-[#3ea6ff] text-[#0f0f0f] font-medium hover:bg-[#65b8ff] disabled:opacity-40 disabled:cursor-not-allowed transition">Comment</button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
      <div className="space-y-5">
        {sorted.length === 0 && (
          <div className="text-center py-12">
            <ChatBubbleLeftRightIcon className="w-12 h-12 text-[#303030] mx-auto mb-3" />
            <p className="text-[#717171] text-sm">No comments yet. Be the first to comment!</p>
          </div>
        )}
        {sorted.map((c) => (
          <div key={c.id} className="flex gap-3">
            <img src={c.authorAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(c.authorName)}&background=717171&color=f1f1f1&size=80`}
              className="w-10 h-10 rounded-full flex-shrink-0" alt="" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-[13px]">
                <span className="font-medium text-[#f1f1f1]">@{c.authorName}</span>
                <span className="text-[#717171]">{c.timeAgo}</span>
              </div>
              <p className="text-sm text-[#e1e1e1] mt-0.5 whitespace-pre-wrap break-words">{c.text}</p>
              <div className="flex items-center gap-4 mt-1.5">
                <button className="flex items-center gap-1 text-[#aaa] hover:text-[#f1f1f1] transition">
                  <HeartIcon className="w-4 h-4" />
                  <span className="text-xs">{c.likes || ''}</span>
                </button>
                <button className="text-xs text-[#aaa] hover:text-[#f1f1f1] font-medium transition">Reply</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===================== RECOMMENDED SIDEBAR ===================== */
function RecommendedSidebar({ videos, currentId, onLoad, onNavigate }) {
  if (videos.length === 0) return (
    <div className="text-center text-[#717171] text-sm py-16 border border-[#272727] rounded-xl">
      <RectangleStackIcon className="w-10 h-10 mx-auto mb-3 opacity-40" />
      No recommendations yet
    </div>
  );
  return (
    <div className="space-y-2">
      {videos.filter(v => String(v.id) !== String(currentId)).slice(0, 15).map((video) => (
        <div key={video.id} onClick={() => { onLoad(video.id); onNavigate(`/watch/${video.id}`); }}
          className="flex gap-2 cursor-pointer group rounded-xl p-1 -m-1 hover:bg-[#272727] transition-colors">
          <div className="relative w-[168px] h-[94px] flex-shrink-0 rounded-lg overflow-hidden bg-[#1a1a1a]">
            <img src={video.thumbnail} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" loading="lazy" alt="" />
            <span className="absolute bottom-1 right-1 bg-black/80 text-[11px] px-1.5 py-0.5 rounded font-medium">{formatTime(video.duration)}</span>
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
          </div>
          <div className="flex-1 py-0.5 min-w-0">
            <h4 className="text-[14px] font-medium leading-tight line-clamp-2 mb-1 text-[#f1f1f1] group-hover:text-white transition-colors">{video.title}</h4>
            <p className="text-[12px] text-[#aaa] hover:text-[#f1f1f1] transition-colors">{video.channelName}</p>
            <p className="text-[12px] text-[#717171]">{formatNumber(video.views)} views · {video.timeAgo}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ===================== MINI PLAYER ===================== */
function MiniPlayer({ video, isMuted, onClose, onExpand, onDragStart, onDragMove, onDragEnd, isDragging }) {
  return (
    <div
      className="fixed z-[90] bg-black rounded-xl overflow-hidden shadow-2xl border border-[#404040]/40 group"
      style={{
        width: Math.min(320, window.innerWidth - 32),
        height: Math.min(180, (window.innerWidth - 32) * 9 / 16),
        bottom: 80,
        right: 12,
        transition: isDragging ? 'none' : 'all 0.2s ease',
        touchAction: 'none',
      }}
      onMouseDown={onDragStart} onMouseMove={onDragMove} onMouseUp={onDragEnd}
      onTouchStart={onDragStart} onTouchMove={onDragMove} onTouchEnd={onDragEnd}
    >
      <video src={video.src || video.video_url} className="w-full h-full object-cover" autoPlay muted={isMuted} playsInline />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={(e) => { e.stopPropagation(); onExpand(); }} className="bg-black/70 hover:bg-black rounded-full p-1.5 transition">
          <ArrowsPointingOutIcon className="w-3.5 h-3.5 text-white" />
        </button>
        <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="bg-black/70 hover:bg-black rounded-full p-1.5 transition">
          <XMarkIcon className="w-3.5 h-3.5 text-white" />
        </button>
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <p className="text-xs text-white font-medium line-clamp-1 drop-shadow-lg">{video.title}</p>
      </div>
    </div>
  );
}

/* ===================== MAIN WATCH COMPONENT ===================== */
export default function Watch() {
  const navigate = useNavigate();
  const { id: routeId } = useParams();
  const { currentVideo, setCurrentVideo, isMiniPlayer, setIsMiniPlayer, loadVideoById, videoLoading, videoError } = useUnifiedVideo();
  const { user } = useAuth() || {};

  // Refs
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const progressRef = useRef(null);
  const controlsTimeout = useRef(null);
  const scrollSentinelRef = useRef(null);
  const lastTapRef = useRef({ time: 0, x: 0, y: 0 });
  const miniDragRef = useRef({ x: 0, y: 0 });

  /* ============ SHAKA PLAYER STATE ============ */
  const shakaPlayerRef = useRef(null);
  const shakaReadyRef = useRef(false);
  const qualityBadgeTimeout = useRef(null);

  // Player State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const [buffered, setBuffered] = useState(0);

  /* ============ SHAKA-SPECIFIC STATE ============ */
  const [tracks, setTracks] = useState([]);
  const [currentQualityLabel, setCurrentQualityLabel] = useState('Auto');
  const [qualityBadgeLabel, setQualityBadgeLabel] = useState('');
  const [qualityBadgeVisible, setQualityBadgeVisible] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [currentSpeed, setCurrentSpeed] = useState(1);

  // Gesture State
  const [seekOverlay, setSeekOverlay] = useState(null);
  const [heartBurst, setHeartBurst] = useState(false);

  // UI State
  const [videos, setVideos] = useState([]);
  const [likes, setLikes] = useState(0);
  const [dislikes, setDislikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const [scrollMini, setScrollMini] = useState(false);
  const [isDraggingMini, setIsDraggingMini] = useState(false);

  /* ============ SHAKA PLAYER INITIALIZATION ============ */
  useEffect(() => {
    // Install polyfills (idempotent — safe to call multiple times)
    shaka.polyfill.installAll();

    if (!shaka.Player.isBrowserSupported()) {
      console.warn('Shaka Player: Browser not fully supported. Falling back to native video.');
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    const player = new shaka.Player();
    shakaPlayerRef.current = player;

    player.attach(video);

    // Configure for YouTube-like experience
    player.configure({
      streaming: {
        abr: {
          enabled: true,
          defaultBandwidthEstimate: 5_000_000, // 5 Mbps default estimate
          switchInterval: 8, // Don't switch quality too often
        },
        bufferingGoal: 30,     // Buffer 30 seconds ahead
        rebufferingGoal: 2,    // Rebuffer when less than 2s
        bufferBehind: 30,      // Keep max 30s behind playhead
        startAtSegmentBoundary: true,
        ignoreTextStreamFailures: true,
      },
      media: {
        video: {
          // Prefer smoother quality switches
          smoothPlayback: true,
        },
      },
    });

    // Listen for automatic quality changes (ABR)
    player.addEventListener('adaptation', () => {
      try {
        const config = player.getConfiguration();
        if (config.streaming.abr.enabled) {
          const vTracks = player.getVariantTracks();
          const active = vTracks.find(t => t.active);
          if (active) {
            const label = `${active.height}p`;
            setCurrentQualityLabel(label);
            flashQualityBadge(label);
          }
        }
      } catch (e) { /* no tracks available */ }
    });

    // Listen for track list changes (e.g., new period in live stream)
    player.addEventListener('trackschanged', () => {
      try {
        const vTracks = player.getVariantTracks();
        setTracks(vTracks.filter(t => t.height));
      } catch (e) { /* ignore */ }
    });

    player.addEventListener('error', (event) => {
      const detail = event.detail;
      if (detail && detail.category !== shaka.util.Error.Category.NETWORK) {
        console.error('Shaka Player error:', detail);
      }
    });

    shakaReadyRef.current = true;

    return () => {
      player.destroy().catch(() => {});
      shakaPlayerRef.current = null;
      shakaReadyRef.current = false;
    };
  }, []); // Only init once

  /* ============ FLASH QUALITY BADGE ============ */
  const flashQualityBadge = useCallback((label) => {
    setQualityBadgeLabel(label);
    setQualityBadgeVisible(true);
    clearTimeout(qualityBadgeTimeout.current);
    qualityBadgeTimeout.current = setTimeout(() => setQualityBadgeVisible(false), 2000);
  }, []);

  /* ============ LOAD VIDEO SOURCE VIA SHAKA ============ */
  useEffect(() => {
    const player = shakaPlayerRef.current;
    const video = videoRef.current;
    if (!video || !currentVideo?.src) return;

    // Reset states
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setBuffered(0);
    setTracks([]);
    setCurrentQualityLabel('Auto');
    setQualityBadgeVisible(false);
    setIsBuffering(true);

    const src = currentVideo.src;
    const isManifest = /\.m3u8(\?|$)/i.test(src) || /\.mpd(\?|$)/i.test(src);

    if (isManifest && player && shakaReadyRef.current) {
      // Use Shaka for HLS/DASH manifests
      player.unload().then(() => {
        return player.load(src);
      }).then(() => {
        // Successfully loaded manifest — extract quality tracks
        try {
          const vTracks = player.getVariantTracks();
          const filtered = vTracks.filter(t => t.height);
          setTracks(filtered);
          if (filtered.length > 0) {
            const active = filtered.find(t => t.active);
            if (active) {
              const label = `${active.height}p`;
              setCurrentQualityLabel(label);
              flashQualityBadge(label);
            }
          }
        } catch (e) { /* no variant tracks */ }
      }).catch((err) => {
        console.warn('Shaka failed to load manifest, falling back to native:', err);
        setTracks([]);
        setCurrentQualityLabel('Auto');
        // Fallback: set src directly
        try { player.detach(); } catch (e) { /* ignore */ }
        video.src = src;
        video.load().catch(() => {});
      });
    } else {
      // Direct MP4 / non-manifest — use native video
      // Detach Shaka to avoid conflicts
      if (player && shakaReadyRef.current) {
        try { player.detach(); } catch (e) { /* ignore */ }
      }
      setTracks([]);
      setCurrentQualityLabel('Auto');
      video.src = src;
      video.load().catch(() => {});
    }
  }, [currentVideo?.src, flashQualityBadge]);

  /* ============ QUALITY SELECTION ============ */
  const handleSelectQuality = useCallback((trackOrAuto) => {
    const player = shakaPlayerRef.current;
    if (!player) return;

    if (trackOrAuto === 'auto') {
      // Re-enable adaptive bitrate
      player.configure('streaming.abr.enabled', true);
      setCurrentQualityLabel('Auto');
      flashQualityBadge('Auto');
    } else {
      // Manual quality selection — disable ABR
      player.configure('streaming.abr.enabled', false);
      player.selectVariantTrack(trackOrAuto, true); // true = clear buffer and rebuffer at new quality
      const label = `${trackOrAuto.height}p${trackOrAuto.frameRate > 30 ? ` (${Math.round(trackOrAuto.frameRate)}fps)` : ''}`;
      setCurrentQualityLabel(label);
      flashQualityBadge(label);
    }
  }, [flashQualityBadge]);

  /* ============ SPEED SELECTION ============ */
  const handleSelectSpeed = useCallback((speed) => {
    const video = videoRef.current;
    if (video) video.playbackRate = speed;
    setCurrentSpeed(speed);
  }, []);

  /* ============ DATA LOADING ============ */
  useEffect(() => {
    if (!routeId || (currentVideo && String(currentVideo.id) === String(routeId))) return;
    loadVideoById(routeId);
  }, [routeId]);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${BACKEND}/api/videos`, { credentials: 'include' }).catch(() => null);
        if (r?.ok) { const d = await r.json(); setVideos((Array.isArray(d.data) ? d.data : []).map(mapVideo)); }
      } catch (_) { }
    })();
  }, []);

  useEffect(() => {
    if (!currentVideo) return;
    const m = mapVideo(currentVideo);
    setCurrentVideo(m);
    setLikes(m.likes || 0);
    setDislikes(m.dislikes || 0);
    setLiked(false);
    setDisliked(false);
    setSubscribed(false);
    setSaved(false);
    setCurrentSpeed(1);
    window.scrollTo(0, 0);
  }, [currentVideo?.id]);

  useEffect(() => {
    if (!currentVideo?.id || String(currentVideo.id).startsWith('mock-')) return;
    (async () => {
      try {
        const r = await fetch(`${BACKEND}/api/videos/${currentVideo.id}/interaction`, { headers: authHeaders(), credentials: 'include' });
        if (r.ok) { const d = await r.json(); setLiked(d.liked); setDisliked(d.disliked); setSubscribed(d.subscribed); }
      } catch (_) { }
    })();
  }, [currentVideo?.id]);

  // --- Responsive ---
  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);

  // --- Scroll → Mini Player (mobile) ---
  useEffect(() => {
    const sentinel = scrollSentinelRef.current;
    if (!sentinel) return;
    const obs = new IntersectionObserver(([e]) => setScrollMini(!e.isIntersecting), { rootMargin: '0px 0px -150px 0px' });
    obs.observe(sentinel);
    return () => obs.disconnect();
  }, [currentVideo?.id]);

  const showMiniPlayer = (isMiniPlayer || scrollMini) && currentVideo;
  const hideMini = () => { setIsMiniPlayer(false); setScrollMini(false); };
  const expandMini = () => { hideMini(); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  // --- Video Controls ---
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) videoRef.current.play().catch(() => setIsPlaying(false));
    else videoRef.current.pause();
  };

  const handleTimeUpdate = () => { if (videoRef.current) setCurrentTime(videoRef.current.currentTime); };
  const handleProgress = () => {
    if (!videoRef.current) return;
    const b = videoRef.current.buffered;
    if (b.length > 0) setBuffered((b.end(b.length - 1) / videoRef.current.duration) * 100);
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
    videoRef.current.volume = volume;
    videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
  };

  const handleProgressClick = (e) => {
    if (!progressRef.current || !videoRef.current) return;
    const rect = progressRef.current.getBoundingClientRect();
    videoRef.current.currentTime = ((e.clientX - rect.left) / rect.width) * duration;
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  const handleVolumeChange = (e) => {
    const v = parseFloat(e.target.value);
    if (!videoRef.current) return;
    videoRef.current.volume = v;
    setVolume(v);
    if (v === 0) videoRef.current.muted = true;
    else if (videoRef.current.muted) { videoRef.current.muted = false; setIsMuted(false); }
  };

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
      }
      if (videoRef.current?.webkitEnterFullscreen) { videoRef.current.webkitEnterFullscreen(); return; }
      if (containerRef.current) {
        (containerRef.current.requestFullscreen || containerRef.current.webkitRequestFullscreen).call(containerRef.current);
      }
    } catch (e) { console.warn('Fullscreen blocked:', e); }
  };

  // --- Controls Auto-hide ---
  const flashControls = () => {
    setShowControls(true);
    clearTimeout(controlsTimeout.current);
    if (isPlaying) controlsTimeout.current = setTimeout(() => setShowControls(false), 3000);
  };
  useEffect(() => {
    const fn = () => flashControls();
    window.addEventListener('mousemove', fn);
    return () => window.removeEventListener('mousemove', fn);
  }, [isPlaying]);

  // --- Double-Tap Gestures ---
  const handlePlayerTap = (e) => {
    const now = Date.now();
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const last = lastTapRef.current;
    if (now - last.time < 300 && Math.abs(x - last.x) < 60 && Math.abs(y - last.y) < 60) {
      const third = rect.width / 3;
      if (x < third) {
        if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
        setSeekOverlay('left');
        setTimeout(() => setSeekOverlay(null), 600);
      } else if (x > third * 2) {
        if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10);
        setSeekOverlay('right');
        setTimeout(() => setSeekOverlay(null), 600);
      } else {
        if (!liked) { setLiked(true); setLikes(l => l + 1); }
        setHeartBurst(true);
        setTimeout(() => setHeartBurst(false), 800);
      }
      lastTapRef.current = { time: 0, x: 0, y: 0 };
    } else {
      lastTapRef.current = { time: now, x, y };
      if (showControls) { setShowControls(false); clearTimeout(controlsTimeout.current); }
      else flashControls();
    }
  };

  // --- Mini Player Drag ---
  const miniDragStart = (e) => {
    e.stopPropagation();
    setIsDraggingMini(true);
    const t = e.touches ? e.touches[0] : e;
    miniDragRef.current = { x: t.clientX, y: t.clientY };
  };
  const miniDragMove = (e) => {
    if (!isDraggingMini) return;
    const t = e.touches ? e.touches[0] : e;
    const dx = t.clientX - miniDragRef.current.x;
    const dy = t.clientY - miniDragRef.current.y;
    if (Math.abs(dy) > 60 || Math.abs(dx) > 100) hideMini();
  };

  // --- Actions ---
  const handleLike = async () => {
    if (!currentVideo || String(currentVideo.id).startsWith('mock-')) return;
    if (liked) { setLiked(false); setLikes(l => l - 1); }
    else { setLiked(true); setLikes(l => l + 1); if (disliked) { setDisliked(false); setDislikes(d => d - 1); } }
    try { await fetch(`${BACKEND}/api/videos/${currentVideo.id}/like`, { method: 'POST', headers: authHeaders(), credentials: 'include' }); } catch (_) { }
  };
  const handleDislike = async () => {
    if (!currentVideo || String(currentVideo.id).startsWith('mock-')) return;
    if (disliked) { setDisliked(false); setDislikes(d => d - 1); }
    else { setDisliked(true); setDislikes(d => d + 1); if (liked) { setLiked(false); setLikes(l => l - 1); } }
  };
  const handleSubscribe = async () => {
    if (!currentVideo || String(currentVideo.id).startsWith('mock-')) return;
    setSubscribed(s => !s);
    try { await fetch(`${BACKEND}/api/channels/${currentVideo.username || currentVideo.channelName}/subscribe`, { method: 'POST', headers: authHeaders(), credentials: 'include' }); } catch (_) { }
  };
  const handleSave = () => { setSaved(s => !s); setToast(saved ? 'Removed from Saved' : 'Saved to Watch later'); };

  // --- Keyboard Shortcuts ---
  useEffect(() => {
    const fn = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      switch (e.key.toLowerCase()) {
        case ' ': case 'k': e.preventDefault(); togglePlay(); break;
        case 'arrowleft': e.preventDefault(); if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 5); break;
        case 'arrowright': e.preventDefault(); if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 5); break;
        case 'j': if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10); break;
        case 'l': if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10); break;
        case 'm': toggleMute(); break;
        case 'f': toggleFullscreen(); break;
        case 't': setTheaterMode(v => !v); break;
        case 'i': setIsMiniPlayer(v => !v); break;
        case 'u': setShowStats(v => !v); break; // Toggle stats
        case '>': handleSelectSpeed(Math.min(2, currentSpeed + 0.25)); break;
        case '<': handleSelectSpeed(Math.max(0.25, currentSpeed - 0.25)); break;
      }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [duration, isMuted, currentSpeed, handleSelectSpeed]);

  // --- Loading / Error ---
  if (videoError && !currentVideo) return (
    <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col items-center justify-center p-8">
      <ExclamationTriangleIcon className="w-16 h-16 text-red-500 mb-4" />
      <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
      <p className="text-[#aaa] text-sm mb-6">Failed to load this video. Please try again.</p>
      <button onClick={() => loadVideoById(routeId)} className="px-6 py-2.5 bg-[#3ea6ff] text-[#0f0f0f] rounded-full font-medium hover:bg-[#65b8ff] transition">Retry</button>
    </div>
  );
  if (videoLoading && !currentVideo) return (
    <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center">
      <div className="w-10 h-10 border-[3px] border-[#303030] border-t-white rounded-full animate-spin" />
    </div>
  );
  if (!currentVideo) return null;

  const progress = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className={`bg-[#0f0f0f] min-h-screen text-[#f1f1f1] ${theaterMode ? '' : 'max-w-[1800px] mx-auto'} transition-all duration-300`}>

      {/* ===== HEADER ===== */}
      <header className="flex items-center gap-3 px-4 py-3 sticky top-0 bg-[#0f0f0f] z-50 lg:static lg:bg-transparent">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-[#272727] rounded-full transition">
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
          <HomeIcon className="w-6 h-6 text-red-600" />
          <span className="text-lg font-bold tracking-tight">MintZa</span>
        </div>
      </header>

      {/* ===== MAIN LAYOUT ===== */}
      <div className={`flex flex-col lg:flex-row gap-6 ${theaterMode ? '' : 'px-4 lg:px-6'}`}>

        {/* --- LEFT COLUMN --- */}
        <div className={`flex-1 min-w-0 ${theaterMode ? 'w-full' : ''}`}>

          {/* ===== VIDEO PLAYER ===== */}
          <div
            ref={containerRef}
            className={`relative bg-black w-full overflow-hidden group select-none ${showMiniPlayer && isMobile ? 'h-0 opacity-0 pointer-events-none' : 'aspect-video'} transition-all duration-300`}
            onClick={handlePlayerTap}
            onMouseMove={flashControls}
            onDoubleClick={(e) => e.preventDefault()}
          >
            <video
              ref={videoRef}
              className="w-full h-full object-contain"
              onTimeUpdate={handleTimeUpdate}
              onProgress={handleProgress}
              onLoadedMetadata={handleLoadedMetadata}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onWaiting={() => setIsBuffering(true)}
              onCanPlay={() => setIsBuffering(false)}
              onEnded={() => setIsPlaying(false)}
              playsInline
              crossOrigin="anonymous"
            />

            {/* Buffering Spinner */}
            {isBuffering && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                <div className="w-12 h-12 border-[3px] border-white/20 border-t-white rounded-full animate-spin" />
              </div>
            )}

            {/* Center Play Button (paused) */}
            {!isPlaying && !isBuffering && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                <div className="bg-black/50 p-4 rounded-full backdrop-blur-sm">
                  <PlayIcon className="w-14 h-14 text-white ml-1" />
                </div>
              </div>
            )}

            {/* Overlays */}
            <SeekOverlay direction={seekOverlay} visible={!!seekOverlay} />
            <HeartBurst visible={heartBurst} />
            <QualityBadge label={qualityBadgeLabel} visible={qualityBadgeVisible} />

            {/* Stats for Nerds */}
            {showStats && (
              <StatsPanel shakaPlayer={shakaPlayerRef.current} videoEl={videoRef.current} />
            )}

            {/* ===== CONTROLS OVERLAY ===== */}
            <div
              className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-20 pb-2.5 px-3 transition-opacity duration-200 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Progress Bar */}
              <div
                ref={progressRef}
                className="relative w-full h-1 bg-white/20 rounded-full group/bar cursor-pointer hover:h-[6px] transition-all mb-2.5"
                onClick={handleProgressClick}
              >
                <div className="absolute h-full bg-white/30 rounded-full" style={{ width: `${buffered}%` }} />
                <div className="absolute h-full bg-red-600 rounded-full" style={{ width: `${progress}%` }}>
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-red-600 rounded-full opacity-0 group-hover/bar:opacity-100 transition-opacity shadow" />
                </div>
              </div>

              {/* Control Buttons Row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 sm:gap-2">
                  <button onClick={togglePlay} className="p-1.5 hover:bg-white/10 rounded-full transition">
                    {isPlaying ? <PauseIcon className="w-5 h-5" /> : <PlayIcon className="w-5 h-5" />}
                  </button>
                  <button onClick={() => { if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10); }}
                    className="p-1.5 hover:bg-white/10 rounded-full transition hidden sm:block">
                    <BackwardIcon className="w-5 h-5" />
                  </button>
                  <button onClick={() => { if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10); }}
                    className="p-1.5 hover:bg-white/10 rounded-full transition hidden sm:block">
                    <ForwardIcon className="w-5 h-5" />
                  </button>

                  {/* Volume */}
                  <div className="flex items-center group/vol">
                    <button onClick={toggleMute} className="p-1.5 hover:bg-white/10 rounded-full transition">
                      {isMuted || volume === 0 ? <SpeakerXMarkIcon className="w-5 h-5" /> : <SpeakerWaveIcon className="w-5 h-5" />}
                    </button>
                    <input type="range" min="0" max="1" step="0.05"
                      value={isMuted ? 0 : volume}
                      onChange={handleVolumeChange}
                      className="w-0 group-hover/vol:w-[72px] transition-all duration-200 overflow-hidden accent-white h-1 cursor-pointer appearance-none bg-white/30 rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full"
                    />
                  </div>

                  {/* Time + Quality Badge */}
                  <div className="flex items-center gap-1.5 ml-1">
                    <span className="text-[13px] text-white/90 font-medium tabular-nums">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                    {currentQualityLabel !== 'Auto' && (
                      <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-semibold leading-none">
                        {currentQualityLabel}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-0.5">
                  {/* Settings (Quality / Speed / Stats) */}
                  <button onClick={() => setShowSettings(true)} className="p-1.5 hover:bg-white/10 rounded-full transition" title="Settings">
                    <Cog6ToothIcon className="w-5 h-5" />
                  </button>
                  <button onClick={() => setIsMiniPlayer(true)} className="p-1.5 hover:bg-white/10 rounded-full transition hidden sm:block" title="Mini player (I)">
                    <RectangleStackIcon className="w-5 h-5" />
                  </button>
                  <button onClick={() => setTheaterMode(v => !v)} className="p-1.5 hover:bg-white/10 rounded-full transition hidden sm:block" title="Theater mode (T)">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                  </button>
                  <button onClick={toggleFullscreen} className="p-1.5 hover:bg-white/10 rounded-full transition" title="Fullscreen (F)">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Scroll Sentinel */}
          <div ref={scrollSentinelRef} className="h-px" />

          {/* ===== VIDEO META ===== */}
          <div className="mt-3 pb-4">
            <h1 className="text-xl font-bold leading-snug mb-3">{currentVideo.title}</h1>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Channel */}
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={currentVideo.channelAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentVideo.channelName)}&background=717171&color=f1f1f1&size=80`}
                  className="w-9 h-9 rounded-full flex-shrink-0 cursor-pointer hover:opacity-80 transition"
                  alt=""
                  onClick={() => navigate(`/profile/${currentVideo.username || currentVideo.channelName}`)}
                />
                <div className="min-w-0 cursor-pointer" onClick={() => navigate(`/profile/${currentVideo.username || currentVideo.channelName}`)}>
                  <h3 className="text-sm font-medium hover:text-white transition truncate">{currentVideo.channelName}</h3>
                  <p className="text-xs text-[#aaa]">{formatNumber(currentVideo.channelSubscribers)} subscribers</p>
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <button onClick={handleSubscribe}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${subscribed ? 'bg-[#272727] text-[#f1f1f1] hover:bg-[#3a3a3a]' : 'bg-white text-[#0f0f0f] hover:bg-gray-200'}`}>
                    {subscribed ? 'Subscribed' : 'Subscribe'}
                  </button>
                  {subscribed && (
                    <button className="p-2 bg-[#272727] hover:bg-[#3a3a3a] rounded-full transition">
                      <BellIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Action Pills */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex bg-[#272727] rounded-full overflow-hidden">
                  <button onClick={handleLike}
                    className={`flex items-center gap-1.5 px-4 py-2 hover:bg-[#3a3a3a] transition text-sm ${liked ? 'text-[#3ea6ff]' : ''}`}>
                    <HeartIcon className={`w-5 h-5 transition-transform ${liked ? 'scale-110' : ''}`} />
                    <span className="font-medium">{formatNumber(likes)}</span>
                  </button>
                  <div className="w-px bg-[#404040]" />
                  <button onClick={handleDislike}
                    className={`flex items-center px-4 py-2 hover:bg-[#3a3a3a] transition ${disliked ? 'text-[#3ea6ff]' : ''}`}>
                    <HandThumbDownIcon className={`w-5 h-5 transition-transform ${disliked ? 'scale-110' : ''}`} />
                  </button>
                </div>
                <button onClick={() => setShowShare(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#272727] hover:bg-[#3a3a3a] rounded-full transition text-sm">
                  <ShareIcon className="w-5 h-5" />
                  <span className="font-medium">Share</span>
                </button>
                <button onClick={handleSave}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full transition text-sm ${saved ? 'bg-[#3ea6ff]/20 text-[#3ea6ff]' : 'bg-[#272727] hover:bg-[#3a3a3a]'}`}>
                  <BookmarkIcon className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} />
                  <span className="font-medium">{saved ? 'Saved' : 'Save'}</span>
                </button>
                <div className="relative">
                  <button onClick={() => setShowMore(v => !v)}
                    className="flex items-center p-2 bg-[#272727] hover:bg-[#3a3a3a] rounded-full transition">
                    <EllipsisHorizontalIcon className="w-5 h-5" />
                  </button>
                  {showMore && <MoreMenu onClose={() => setShowMore(false)} onToast={setToast} />}
                </div>
              </div>
            </div>
            <DescriptionBox video={currentVideo} />
          </div>

          {/* ===== COMMENTS ===== */}
          <CommentSection videoId={currentVideo.id} user={user} />

          {/* ===== MOBILE RECOMMENDED ===== */}
          {isMobile && (
            <div className="lg:hidden pb-10">
              <h3 className="text-base font-bold mb-4">Up next</h3>
              <RecommendedSidebar videos={videos} currentId={currentVideo.id} onLoad={loadVideoById} onNavigate={(path) => navigate(path)} />
            </div>
          )}
        </div>

        {/* --- RIGHT SIDEBAR --- */}
        {!theaterMode && (
          <div className="hidden lg:block w-[402px] flex-shrink-0">
            <div className="sticky top-16 max-h-[calc(100vh-80px)] overflow-y-auto pr-1 custom-scrollbar">
              <RecommendedSidebar videos={videos} currentId={currentVideo.id} onLoad={loadVideoById} onNavigate={(path) => navigate(path)} />
            </div>
          </div>
        )}
      </div>

      {/* ===== MINI PLAYER ===== */}
      {showMiniPlayer && (
        <MiniPlayer
          video={currentVideo} isMuted={isDraggingMini}
          onClose={() => { hideMini(); setCurrentVideo(null); navigate('/'); }}
          onExpand={expandMini}
          onDragStart={miniDragStart} onDragMove={miniDragMove}
          onDragEnd={() => setIsDraggingMini(false)} isDragging={isDraggingMini}
        />
      )}

      {/* ===== SHARE MODAL ===== */}
      {showShare && <ShareModal video={currentVideo} onClose={() => setShowShare(false)} />}

      {/* ===== SETTINGS MENU (replaces SpeedMenu) ===== */}
      {showSettings && (
        <SettingsMenu
          tracks={tracks}
          currentQuality={currentQualityLabel}
          currentSpeed={currentSpeed}
          showStats={showStats}
          onClose={() => setShowSettings(false)}
          onSelectQuality={handleSelectQuality}
          onSelectSpeed={handleSelectSpeed}
          onToggleStats={() => setShowStats(v => !v)}
        />
      )}

      {/* ===== TOAST ===== */}
      <Toast message={toast} onDone={() => setToast(null)} />

      {/* ===== GLOBAL STYLES ===== */}
      <style>{`
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes heartBurst {
          0% { transform: translate(-50%,-50%) scale(0); opacity: 1; }
          50% { transform: translate(-50%,-50%) scale(1.3); opacity: 0.8; }
          100% { transform: translate(-50%,-50%) scale(1.5); opacity: 0; }
        }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #404040; border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #555; }
        input[type="range"]::-webkit-slider-runnable-track { background: rgba(255,255,255,0.3); border-radius: 4px; height: 4px; }
      `}</style>
    </div>
  );
}
