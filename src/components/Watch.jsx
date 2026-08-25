// Watch.jsx - Updated with proper error handling
import React, { useState, useEffect, useRef, useCallback } from 'react';
import HlsVideo from "../components/HlsVideo";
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
  ChevronDownIcon, ChevronLeftIcon,
  FlagIcon, ScissorsIcon,
  LinkIcon, ChatBubbleLeftRightIcon, Cog6ToothIcon,
  ClipboardDocumentCheckIcon, CheckIcon, BellIcon,
  ChartBarIcon,
} from '@heroicons/react/24/solid';

const formatNumber = (n) => {
  if (!n) return '0';
  if (typeof n === 'string') return n;
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return n.toString();
};
const formatTime = (s) => {
  if (isNaN(s) || s == null) return '0:00';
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

const buildUrl = (url, useProxy = false) => {
  if (!url) return '';
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    const cfDomain = 'https://cdn.mintza.xyz';
    const fullUrl = `${cfDomain}/${url}`;
    return useProxy ? `${BACKEND}/api/hls-proxy?url=${encodeURIComponent(fullUrl)}` : fullUrl;
  }
  if (useProxy) {
    return `${BACKEND}/api/hls-proxy?url=${encodeURIComponent(url)}`;
  }
  return url;
};

const mapVideo = (v) => {
  const rawVideoUrl = v.video_url || v.src || v.file_url || v.url || v.video || '';
  return {
    ...v,
    channelName: v.username || v.channelName || 'Unknown',
    channelAvatar: buildUrl(v.avatar || v.profile_url || v.channelAvatar || ''),
    channelSubscribers: v.subscriber_count || v.channelSubscribers || 0,
    src: buildUrl(rawVideoUrl, true),
    rawSrc: rawVideoUrl, // Keep raw URL for debugging
    thumbnail: buildUrl(v.thumbnail_url || v.thumbnail || v.poster || ''),
    timeAgo: formatTimeAgo(v.created_at) || v.timeAgo || '',
    createdAt: v.created_at || v.createdAt || '',
    subtitles: v.auto_captions || v.subtitles || [],
  };
};

const authHeaders = () => {
  const t = localStorage.getItem('mintza_token');
  return { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) };
};

function Toast({ message, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2500); return () => clearTimeout(t); }, [onDone]);
  if (!message) return null;
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[200] bg-[#f1f1f1] text-[#0f0f0f] px-5 py-2.5 rounded-lg text-sm font-medium shadow-xl animate-[slideUp_0.25s_ease]">
      {message}
    </div>
  );
}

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

function SettingsMenu({ tracks, currentQuality, currentSpeed, showStats, onClose, onSelectQuality, onSelectSpeed, onToggleStats }) {
  const [page, setPage] = useState('main');
  const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const qualities = [...new Map(tracks.map(t => [t.height, t])).values()].sort((a, b) => b.height - a.height);
  const handleSelectQuality = (t) => { onSelectQuality(t); onClose(); };
  const handleSelectSpeed = (s) => { onSelectSpeed(s); onClose(); };
  return (
    <div className="fixed inset-0 z-[100]" onClick={onClose}>
      <div className="absolute inset-0" />
      <div className="absolute right-2 bottom-16 w-60 bg-[#272727] rounded-xl py-2 shadow-2xl border border-[#404040]/50 animate-[fadeIn_0.15s_ease] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        {page === 'main' && (
          <>
            <button onClick={() => setPage('quality')} className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition">
              <span>Quality</span>
              <span className="flex items-center gap-2"><span className="text-[#aaa] text-xs">{currentQuality}</span><ChevronLeftIcon className="w-4 h-4 rotate-180 text-[#aaa]" /></span>
            </button>
            <button onClick={() => setPage('speed')} className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition">
              <span>Playback speed</span>
              <span className="flex items-center gap-2"><span className="text-[#aaa] text-xs">{currentSpeed === 1 ? 'Normal' : `${currentSpeed}x`}</span><ChevronLeftIcon className="w-4 h-4 rotate-180 text-[#aaa]" /></span>
            </button>
            <button onClick={() => { onToggleStats(); onClose(); }} className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition">
              <span className="flex items-center gap-2"><ChartBarIcon className="w-4 h-4 text-[#aaa]" />Stats for nerds</span>
              {showStats && <CheckIcon className="w-4 h-4 text-[#3ea6ff]" />}
            </button>
          </>
        )}
        {page === 'quality' && (
          <>
            <button onClick={() => setPage('main')} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition border-b border-[#404040] mb-1">
              <ChevronLeftIcon className="w-4 h-4" /><span className="font-medium">Quality</span>
            </button>
            <button onClick={() => handleSelectQuality('auto')} className={`w-full px-4 py-2 text-sm hover:bg-[#3a3a3a] transition ${currentQuality === 'Auto' ? 'text-[#3ea6ff] font-medium' : 'text-[#f1f1f1]'}`}>
              <span className="flex items-center justify-between"><span>Auto</span>{currentQuality === 'Auto' && <CheckIcon className="w-4 h-4" />}</span>
            </button>
            {qualities.map((t) => {
              const label = `${t.height}p${t.frameRate > 30 ? ` (${Math.round(t.frameRate)}fps)` : ''}`;
              return (
                <button key={t.height} onClick={() => handleSelectQuality(t)} className={`w-full px-4 py-2 text-sm hover:bg-[#3a3a3a] transition ${currentQuality === label ? 'text-[#3ea6ff] font-medium' : 'text-[#f1f1f1]'}`}>
                  <span className="flex items-center justify-between"><span>{label}</span>{currentQuality === label && <CheckIcon className="w-4 h-4" />}</span>
                </button>
              );
            })}
            {qualities.length === 0 && <div className="px-4 py-4 text-xs text-[#717171] text-center">No adaptive qualities available.</div>}
          </>
        )}
        {page === 'speed' && (
          <>
            <button onClick={() => setPage('main')} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition border-b border-[#404040] mb-1">
              <ChevronLeftIcon className="w-4 h-4" /><span className="font-medium">Playback speed</span>
            </button>
            {speeds.map((s) => (
              <button key={s} onClick={() => handleSelectSpeed(s)} className={`w-full px-4 py-2 text-sm hover:bg-[#3a3a3a] transition ${currentSpeed === s ? 'text-[#3ea6ff] font-medium' : 'text-[#f1f1f1]'}`}>
                <span className="flex items-center justify-between"><span>{s === 1 ? 'Normal' : `${s}x`}</span>{currentSpeed === s && <CheckIcon className="w-4 h-4" />}</span>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function StatsPanel({ shakaPlayer, videoEl }) {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    const interval = setInterval(() => {
      if (!shakaPlayer || !videoEl) return;
      try {
        const s = shakaPlayer.getStats();
        let activeHeight = 'N/A';
        try { const vTracks = shakaPlayer.getVariantTracks(); const active = vTracks.find(t => t.active); if (active) activeHeight = `${active.height}p`; } catch (e) {}
        setStats({
          resolution: s.width && s.height ? `${s.width}×${s.height}` : 'N/A',
          currentQuality: activeHeight,
          bandwidth: s.bandwidthEstimate ? `${(s.bandwidthEstimate / 1e6).toFixed(2)} Mbps` : 'N/A',
          bufferHealth: typeof s.bufferLength === 'number' ? `${s.bufferLength.toFixed(1)}s` : 'N/A',
          volume: `${Math.round(videoEl.volume * 100)}%`,
          droppedFrames: s.droppedFrames ?? 0,
          currentTime: formatTime(videoEl.currentTime),
        });
      } catch (e) {}
    }, 500);
    return () => clearInterval(interval);
  }, [shakaPlayer, videoEl]);
  if (!stats) return null;
  const Row = ({ label, value }) => (
    <div className="flex justify-between gap-4"><span className="text-white/50">{label}</span><span className="text-white/90">{value}</span></div>
  );
  return (
    <div className="absolute top-4 left-4 z-40 bg-black/85 backdrop-blur-sm text-[11px] font-mono p-3 rounded-lg pointer-events-none space-y-[3px] leading-relaxed min-w-[220px] border border-white/10">
      <div className="text-white/40 text-[9px] uppercase tracking-widest mb-1.5 font-sans font-bold">Stats for nerds</div>
      <Row label="Resolution" value={stats.resolution} />
      <Row label="Quality" value={stats.currentQuality} />
      <Row label="Bandwidth" value={stats.bandwidth} />
      <Row label="Buffer" value={stats.bufferHealth} />
      <Row label="Volume" value={stats.volume} />
      <Row label="Dropped" value={String(stats.droppedFrames)} />
      <Row label="Time" value={stats.currentTime} />
    </div>
  );
}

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

function HeartBurst({ visible }) {
  if (!visible) return null;
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none">
      <HeartIcon className="w-20 h-20 text-white drop-shadow-2xl animate-[heartBurst_0.8s_ease_forwards]" />
    </div>
  );
}

function QualityBadge({ label, visible }) {
  if (!visible || !label) return null;
  return (
    <div className="absolute top-4 right-4 z-30 bg-black/70 backdrop-blur-sm text-white text-xs font-semibold px-2.5 py-1 rounded-md animate-[fadeIn_0.2s_ease]">{label}</div>
  );
}

function DescriptionBox({ video }) {
  const [descOpen, setDescOpen] = useState(false);
  return (
    <div onClick={() => setDescOpen(v => !v)}
      className={`relative mt-4 bg-[#272727] hover:bg-[#303030] p-3 rounded-xl cursor-pointer transition-colors ${descOpen ? '' : 'max-h-[80px] overflow-hidden'}`}>
      <div className="flex gap-2 text-sm text-[#aaa] font-medium mb-1">
        <span>{formatNumber(video.views)} views</span><span>•</span>
        <span>{video.createdAt ? new Date(video.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : ''}</span>
      </div>
      <p className="text-sm text-[#f1f1f1] whitespace-pre-wrap leading-relaxed">{video.description || 'No description available.'}</p>
      {!descOpen && (<><div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-[#272727] to-transparent pointer-events-none" /><span className="relative -mt-4 block text-sm font-medium text-[#f1f1f1] z-10">...more</span></>)}
      {descOpen && <span className="block text-sm font-medium text-[#f1f1f1] mt-2">Show less</span>}
    </div>
  );
}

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
        if (r.ok) { const d = await r.json(); setComments(Array.isArray(d.data) ? d.data : Array.isArray(d.comments) ? d.comments : []); }
      } catch (_) {}
    })();
  }, [videoId]);
  
  const allComments = [...localComments, ...comments];
  const sorted = sort === 'newest' ? [...allComments].reverse() : allComments;
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setLocalComments(prev => [{ id: Date.now(), authorAvatar: user?.avatar, authorName: user?.username || 'You', timeAgo: 'Just now', text: newComment, likes: 0 }, ...prev]);
    setNewComment('');
  };
  return (
    <div className="mt-6 pb-10">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold">{allComments.length} Comments</h3>
        <button onClick={() => setSort(s => s === 'top' ? 'newest' : 'top')} className="flex items-center gap-1.5 text-sm text-[#aaa] hover:text-[#f1f1f1] transition">
          <ChatBubbleLeftRightIcon className="w-5 h-5" />{sort === 'top' ? 'Top comments' : 'Newest first'}<ChevronDownIcon className="w-4 h-4" />
        </button>
      </div>
      <div className="flex gap-3 mb-8">
        <img src={user?.avatar || `https://ui-avatars.com/api/?name=Me&background=717171&color=f1f1f1&size=80`} className="w-10 h-10 rounded-full flex-shrink-0 cursor-pointer" alt="" />
        <div className="flex-1">
          {!showInput ? (
            <input type="text" placeholder="Add a comment..." className="w-full bg-transparent border-b border-[#303030] focus:border-[#f1f1f1] pb-1.5 text-sm outline-none transition-colors placeholder:text-[#717171]" onFocus={() => setShowInput(true)} />
          ) : (
            <form onSubmit={handleSubmit}>
              <textarea placeholder="Add a comment..." className="w-full bg-transparent outline-none text-sm resize-none min-h-[40px] placeholder:text-[#717171]" value={newComment} onChange={(e) => setNewComment(e.target.value)} autoFocus rows={1} />
              <div className="flex items-center justify-between mt-2">
                <button type="button" onClick={() => { setShowInput(false); setNewComment(''); }} className="p-2 hover:bg-[#272727] rounded-full transition"><XMarkIcon className="w-5 h-5 text-[#aaa]" /></button>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => { setShowInput(false); setNewComment(''); }} className="px-4 py-1.5 text-sm rounded-full hover:bg-[#272727] font-medium transition">Cancel</button>
                  <button type="submit" disabled={!newComment.trim()} className="px-4 py-1.5 text-sm rounded-full bg-[#3ea6ff] text-[#0f0f0f] font-medium hover:bg-[#65b8ff] disabled:opacity-40 disabled:cursor-not-allowed transition">Comment</button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
      <div className="space-y-5">
        {sorted.length === 0 && (<div className="text-center py-12"><ChatBubbleLeftRightIcon className="w-12 h-12 text-[#303030] mx-auto mb-3" /><p className="text-[#717171] text-sm">No comments yet.</p></div>)}
        {sorted.map((c) => (
          <div key={c.id} className="flex gap-3">
            <img src={c.authorAvatar || c.profile_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(c.authorName || c.username)}&background=717171&color=f1f1f1&size=80`} className="w-10 h-10 rounded-full flex-shrink-0" alt="" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-[13px]"><span className="font-medium text-[#f1f1f1]">@{c.authorName || c.username}</span><span className="text-[#717171]">{c.timeAgo}</span></div>
              <p className="text-sm text-[#e1e1e1] mt-0.5 whitespace-pre-wrap break-words">{c.text || c.content}</p>
              <div className="flex items-center gap-4 mt-1.5">
                <button className="flex items-center gap-1 text-[#aaa] hover:text-[#f1f1f1] transition"><HeartIcon className="w-4 h-4" /><span className="text-xs">{c.likes || ''}</span></button>
                <button className="text-xs text-[#aaa] hover:text-[#f1f1f1] font-medium transition">Reply</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecommendedSidebar({ videos, currentId, onLoad, onNavigate }) {
  if (videos.length === 0) return (
    <div className="text-center text-[#717171] text-sm py-16 border border-[#272727] rounded-xl">
      <RectangleStackIcon className="w-10 h-10 mx-auto mb-3 opacity-40" />No recommendations yet
    </div>
  );
  return (
    <div className="space-y-2">
      {videos.filter(v => String(v.id) !== String(currentId)).slice(0, 15).map((video) => (
        <div key={video.id} onClick={() => { onLoad(video.id); onNavigate(`/watch/${video.id}`); }} className="flex gap-2 cursor-pointer group rounded-xl p-1 -m-1 hover:bg-[#272727] transition-colors">
          <div className="relative w-[168px] h-[94px] flex-shrink-0 rounded-lg overflow-hidden bg-[#1a1a1a]">
            <img src={video.thumbnail} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" loading="lazy" alt="" />
            <span className="absolute bottom-1 right-1 bg-black/80 text-[11px] px-1.5 py-0.5 rounded font-medium">{formatTime(video.duration)}</span>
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

function MiniPlayer({ video, isMuted, onClose, onExpand, onDragStart, onDragMove, onDragEnd, isDragging }) {
  return (
    <div className="fixed z-[90] bg-black rounded-xl overflow-hidden shadow-2xl border border-[#404040]/40 group"
      style={{ width: Math.min(320, window.innerWidth - 32), height: Math.min(180, (window.innerWidth - 32) * 9 / 16), bottom: 80, right: 12, transition: isDragging ? 'none' : 'all 0.2s ease', touchAction: 'none' }}
      onMouseDown={onDragStart} onMouseMove={onDragMove} onMouseUp={onDragEnd} onTouchStart={onDragStart} onTouchMove={onDragMove} onTouchEnd={onDragEnd}>
      <video src={video.src || video.video_url} className="w-full h-full object-cover" autoPlay muted={isMuted} playsInline />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={(e) => { e.stopPropagation(); onExpand(); }} className="bg-black/70 hover:bg-black rounded-full p-1.5 transition"><ArrowsPointingOutIcon className="w-3.5 h-3.5 text-white" /></button>
        <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="bg-black/70 hover:bg-black rounded-full p-1.5 transition"><XMarkIcon className="w-3.5 h-3.5 text-white" /></button>
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity"><p className="text-xs text-white font-medium line-clamp-1 drop-shadow-lg">{video.title}</p></div>
    </div>
  );
}

/* ===================== MAIN WATCH COMPONENT ===================== */
export default function Watch() {
  const navigate = useNavigate();
  const { id: routeId } = useParams();
  const { currentVideo, setCurrentVideo, isMiniPlayer, setIsMiniPlayer, loadVideoById, videoLoading } = useUnifiedVideo();
  const { user } = useAuth() || {};

  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const progressRef = useRef(null);
  const controlsTimeout = useRef(null);
  const scrollSentinelRef = useRef(null);
  const lastTapRef = useRef({ time: 0, x: 0, y: 0 });
  const miniDragRef = useRef({ x: 0, y: 0 });
  const shakaPlayerRef = useRef(null);
  const qualityBadgeTimeout = useRef(null);
  const errorShownRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const [buffered, setBuffered] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [tracks, setTracks] = useState([]);
  const [currentQualityLabel, setCurrentQualityLabel] = useState('Auto');
  const [qualityBadgeLabel, setQualityBadgeLabel] = useState('');
  const [qualityBadgeVisible, setQualityBadgeVisible] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [currentSpeed, setCurrentSpeed] = useState(1);

  const [seekOverlay, setSeekOverlay] = useState(null);
  const [heartBurst, setHeartBurst] = useState(false);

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

  const flashQualityBadge = useCallback((label) => {
    setQualityBadgeLabel(label);
    setQualityBadgeVisible(true);
    clearTimeout(qualityBadgeTimeout.current);
    qualityBadgeTimeout.current = setTimeout(() => setQualityBadgeVisible(false), 2000);
  }, []);

// In Watch.jsx - Update handleSelectQuality for Vidstack
const handleSelectQuality = useCallback((trackOrAuto) => {
  const player = shakaPlayerRef.current?.vidstackPlayer;
  if (!player) return;
  
  try {
    if (trackOrAuto === 'auto') {
      player.qualities.autoSelect();
      setCurrentQualityLabel('Auto');
      flashQualityBadge('Auto');
    } else {
      const quality = player.qualities.getSelected();
      if (quality) {
        quality.select(trackOrAuto.height, true);
        const label = `${trackOrAuto.height}p`;
        setCurrentQualityLabel(label);
        flashQualityBadge(label);
      }
    }
  } catch (e) {
    console.warn('Failed to select quality:', e);
  }
}, [flashQualityBadge]);

// Update tracks changed listener
onPlayerReady={(api) => {
  videoRef.current = api.videoEl;
  shakaPlayerRef.current = api;
  setIsNativeVideo(api.isNative);
  setVideoError(false);
  setIsBuffering(false);

  // Listen for quality changes
  const player = api.vidstackPlayer;
  if (player) {
    const updateTracks = () => {
      const qualities = player.qualities;
      if (qualities) {
        setTracks(qualities.map(q => ({
          height: q.height,
          width: q.width,
          bitrate: q.bitrate,
          frameRate: q.frameRate,
          active: q.selected,
        })));
      }
    };
    updateTracks();
    player.listen('quality-change', updateTracks);
    player.listen('qualities-change', updateTracks);
  }

  // Video events
  const video = api.videoEl;
  if (video) {
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("progress", handleProgress);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("play", () => setIsPlaying(true));
    video.addEventListener("pause", () => setIsPlaying(false));
    video.addEventListener("waiting", () => setIsBuffering(true));
    video.addEventListener("canplay", () => setIsBuffering(false));
    video.addEventListener("ended", () => setIsPlaying(false));
  }
}}

  const handleSelectSpeed = useCallback((speed) => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
    setCurrentSpeed(speed);
  }, []);

  useEffect(() => {
    if (!routeId || (currentVideo && String(currentVideo.id) === String(routeId))) return;
    loadVideoById(routeId);
  }, [routeId]);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${BACKEND}/api/videos`, { headers: authHeaders(), credentials: 'include' }).catch(() => null);
        if (r?.ok) { const d = await r.json(); setVideos((Array.isArray(d.data) ? d.data : []).map(mapVideo)); }
      } catch (_) {}
    })();
  }, []);

  // Reset state when video changes
  useEffect(() => {
    if (!currentVideo) return;
    const m = mapVideo(currentVideo);
    setCurrentVideo(m);
    setLikes(m.likes || 0);
    setDislikes(m.dislikes || 0);
    setLiked(false); setDisliked(false); setSubscribed(false); setSaved(false);
    setCurrentSpeed(1); setIsPlaying(false); setCurrentTime(0); setDuration(0); setBuffered(0);
    setTracks([]); setCurrentQualityLabel('Auto'); setQualityBadgeVisible(false);
    setVideoError(false); setErrorMsg(''); errorShownRef.current = false;
    
    // Check if video URL exists
    const rawUrl = currentVideo.video_url || currentVideo.src || currentVideo.file_url || currentVideo.url || currentVideo.video;
    if (!rawUrl) {
      setVideoError(true);
      setErrorMsg('No video URL found in database');
      console.error('[Watch] No video_url for video:', currentVideo.id);
    } else {
      console.log('[Watch] Video URL:', rawUrl);
      setIsBuffering(true);
    }
    
    window.scrollTo(0, 0);
  }, [currentVideo?.id]);

  useEffect(() => {
    if (!currentVideo?.id) return;
    (async () => {
      try {
        const r = await fetch(`${BACKEND}/api/videos/${currentVideo.id}/reaction-status`, { headers: authHeaders(), credentials: 'include' });
        if (r.ok) { const d = await r.json(); setLiked(d.liked); setDisliked(d.disliked); }
      } catch (_) {}
    })();
  }, [currentVideo?.id]);

  useEffect(() => {
    const fn = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);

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

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) videoRef.current.play().catch(() => setIsPlaying(false));
    else videoRef.current.pause();
  };
  const handleTimeUpdate = () => { if (videoRef.current) setCurrentTime(videoRef.current.currentTime); };
  const handleProgress = () => {
    if (!videoRef.current) return;
    const b = videoRef.current.buffered;
    if (b.length > 0 && videoRef.current.duration) setBuffered((b.end(b.length - 1) / videoRef.current.duration) * 100);
  };
  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
    videoRef.current.volume = volume;
    videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
  };
  const handleProgressClick = (e) => {
    if (!progressRef.current || !videoRef.current || !duration) return;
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
    videoRef.current.volume = v; setVolume(v);
    if (v === 0) videoRef.current.muted = true;
    else if (videoRef.current.muted) { videoRef.current.muted = false; setIsMuted(false); }
  };
  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      if (videoRef.current?.webkitEnterFullscreen) { videoRef.current.webkitEnterFullscreen(); return; }
      if (containerRef.current) { (containerRef.current.requestFullscreen || containerRef.current.webkitRequestFullscreen).call(containerRef.current); }
    } catch (e) { console.warn('Fullscreen blocked:', e); }
  };

  const flashControls = () => {
    setShowControls(true); clearTimeout(controlsTimeout.current);
    if (isPlaying) controlsTimeout.current = setTimeout(() => setShowControls(false), 3000);
  };
  useEffect(() => { const fn = () => flashControls(); window.addEventListener('mousemove', fn); return () => window.removeEventListener('mousemove', fn); }, [isPlaying]);

  const handlePlayerTap = (e) => {
    const now = Date.now(); const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left; const y = e.clientY - rect.top; const last = lastTapRef.current;
    if (now - last.time < 300 && Math.abs(x - last.x) < 60 && Math.abs(y - last.y) < 60) {
      const third = rect.width / 3;
      if (x < third) { if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10); setSeekOverlay('left'); setTimeout(() => setSeekOverlay(null), 600); }
      else if (x > third * 2) { if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10); setSeekOverlay('right'); setTimeout(() => setSeekOverlay(null), 600); }
      else { if (!liked) { setLiked(true); setLikes(l => l + 1); } setHeartBurst(true); setTimeout(() => setHeartBurst(false), 800); }
      lastTapRef.current = { time: 0, x: 0, y: 0 };
    } else {
      lastTapRef.current = { time: now, x, y };
      if (showControls) { setShowControls(false); clearTimeout(controlsTimeout.current); } else flashControls();
    }
  };

  const miniDragStart = (e) => { e.stopPropagation(); setIsDraggingMini(true); const t = e.touches ? e.touches[0] : e; miniDragRef.current = { x: t.clientX, y: t.clientY }; };
  const miniDragMove = (e) => { if (!isDraggingMini) return; const t = e.touches ? e.touches[0] : e; const dx = t.clientX - miniDragRef.current.x; const dy = t.clientY - miniDragRef.current.y; if (Math.abs(dy) > 60 || Math.abs(dx) > 100) hideMini(); };
  const miniDragEnd = () => setIsDraggingMini(false);

  const handleLike = async () => {
    if (!currentVideo) return;
    const newLiked = !liked;
    if (newLiked) { setLiked(true); setLikes(l => l + 1); if (disliked) { setDisliked(false); setDislikes(d => d - 1); } }
    else { setLiked(false); setLikes(l => l - 1); }
    try { await fetch(`${BACKEND}/api/videos/${currentVideo.id}/react`, { method: 'POST', headers: authHeaders(), credentials: 'include', body: JSON.stringify({ reaction: newLiked ? 'like' : 'none' }) }); } catch (_) {}
  };
  
  const handleDislike = async () => {
    if (!currentVideo) return;
    const newDisliked = !disliked;
    if (newDisliked) { setDisliked(true); setDislikes(d => d + 1); if (liked) { setLiked(false); setLikes(l => l - 1); } }
    else { setDisliked(false); setDislikes(d => d - 1); }
    try { await fetch(`${BACKEND}/api/videos/${currentVideo.id}/react`, { method: 'POST', headers: authHeaders(), credentials: 'include', body: JSON.stringify({ reaction: newDisliked ? 'dislike' : 'none' }) }); } catch (_) {}
  };

  const handleSubscribe = async () => { if (!currentVideo) return; setSubscribed(s => !s); };
  const handleSave = () => { setSaved(s => !s); setToast(saved ? 'Removed from Saved' : 'Saved to Watch later'); };

  useEffect(() => {
    const fn = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      switch (e.key.toLowerCase()) {
        case ' ': case 'k': e.preventDefault(); togglePlay(); break;
        case 'arrowleft': e.preventDefault(); if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 5); break;
        case 'arrowright': e.preventDefault(); if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 5); break;
        case 'm': toggleMute(); break;
        case 'f': toggleFullscreen(); break;
      }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [duration, isMuted]);

  if (videoLoading && !currentVideo) return (
    <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center">
      <div className="w-10 h-10 border-[3px] border-[#303030] border-t-white rounded-full animate-spin" />
    </div>
  );

  if (!currentVideo) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center">
        <div className="text-center px-4">
          <p className="text-[#aaa] text-lg mb-4">Video not found or unavailable.</p>
          <button onClick={() => navigate('/')} className="px-6 py-2.5 bg-[#3ea6ff] text-[#0f0f0f] rounded-full font-medium hover:bg-[#65b8ff] transition">Go Home</button>
        </div>
      </div>
    );
  }

  const activeVideo = mapVideo(currentVideo);
  const progress = duration ? (currentTime / duration) * 100 : 0;
  const hasNoVideoUrl = !activeVideo.rawSrc;

  return (
    <div className={`bg-[#0f0f0f] min-h-screen text-[#f1f1f1] ${theaterMode ? '' : 'max-w-[1800px] mx-auto'} transition-all duration-300`}>
      <header className="flex items-center gap-3 px-4 py-3 sticky top-0 bg-[#0f0f0f] z-50 lg:static lg:bg-transparent">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-[#272727] rounded-full transition"><ArrowLeftIcon className="w-5 h-5" /></button>
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
          <HomeIcon className="w-6 h-6 text-red-600" /><span className="text-lg font-bold tracking-tight">MintZa</span>
        </div>
      </header>

      <div className={`flex flex-col lg:flex-row gap-6 ${theaterMode ? '' : 'px-4 lg:px-6'}`}>
        <div className={`flex-1 min-w-0 ${theaterMode ? 'w-full' : ''}`}>
          <div ref={containerRef}
            className={`relative bg-black w-full overflow-hidden group select-none ${showMiniPlayer && isMobile ? 'h-0 opacity-0 pointer-events-none' : 'aspect-video'} transition-all duration-300`}>

            {/* Don't even try to load if no URL */}
            {!hasNoVideoUrl && (
              <HlsVideo
                key={activeVideo.src} // Force re-mount on URL change
                src={activeVideo.src}
                subtitles={activeVideo.subtitles || []}
                autoplay
                controls={false}
                onContainerInteract={handlePlayerTap}
                onContainerMouseMove={flashControls}
                onError={(err) => { 
                  // Only show error once per video
                  if (!errorShownRef.current) {
                    errorShownRef.current = true;
                    console.error('[Watch] Video failed to load:', err);
                    setIsBuffering(false);
                    setVideoError(true);
                    setErrorMsg(err?.message || 'Failed to load video. The file may not exist.');
                  }
                }}
                onPlayerReady={(api) => {
                  videoRef.current = api.videoEl;
                  shakaPlayerRef.current = api.shakaPlayer;
                  setVideoError(false);
                  setIsBuffering(false);

                  const handleTracksChanged = () => {
                    try {
                      const variantTracks = api.shakaPlayer.getVariantTracks().filter(t => t.height);
                      if (variantTracks.length > 0) setTracks(variantTracks);
                    } catch (e) {}
                  };
                  handleTracksChanged();
                  api.shakaPlayer.addEventListener('trackschanged', handleTracksChanged);

                  const video = api.videoEl;
                  video.addEventListener("timeupdate", handleTimeUpdate);
                  video.addEventListener("progress", handleProgress);
                  video.addEventListener("loadedmetadata", handleLoadedMetadata);
                  video.addEventListener("play", () => setIsPlaying(true));
                  video.addEventListener("pause", () => setIsPlaying(false));
                  video.addEventListener("waiting", () => setIsBuffering(true));
                  video.addEventListener("canplay", () => setIsBuffering(false));
                  video.addEventListener("ended", () => setIsPlaying(false));
                }}
              />
            )}

            {/* Video Error State */}
            {videoError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 z-20">
                <ExclamationTriangleIcon className="w-16 h-16 text-yellow-500 mb-4" />
                <p className="text-white text-lg font-medium mb-2">Video Unavailable</p>
                <p className="text-gray-400 text-sm mb-2 max-w-xs text-center px-4">
                  {hasNoVideoUrl ? 'This video has no source file.' : errorMsg}
                </p>
                {/* Debug info - remove in production */}
                {process.env.NODE_ENV === 'development' && activeVideo.rawSrc && (
                  <p className="text-gray-600 text-[10px] font-mono max-w-sm text-center px-4 mb-4 break-all">
                    URL: {activeVideo.rawSrc}
                  </p>
                )}
                <button onClick={() => navigate('/')} className="px-6 py-2.5 bg-white text-black rounded-full font-medium hover:bg-gray-200 transition">
                  Go Home
                </button>
              </div>
            )}

            {/* Loading spinner */}
            {isBuffering && !videoError && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                <div className="w-12 h-12 border-[3px] border-white/20 border-t-white rounded-full animate-spin" />
              </div>
            )}
            
            {/* Play button overlay */}
            {!isPlaying && !isBuffering && !videoError && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                <div className="bg-black/50 p-4 rounded-full backdrop-blur-sm"><PlayIcon className="w-14 h-14 text-white ml-1" /></div>
              </div>
            )}
            
            <SeekOverlay direction={seekOverlay} visible={!!seekOverlay} />
            <HeartBurst visible={heartBurst} />
            <QualityBadge label={qualityBadgeLabel} visible={qualityBadgeVisible} />
            {showStats && <StatsPanel shakaPlayer={shakaPlayerRef.current} videoEl={videoRef.current} />}

            {/* Controls */}
            {!videoError && (
              <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-20 pb-2.5 px-3 transition-opacity duration-200 z-50 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={(e) => e.stopPropagation()}>
                <div ref={progressRef} className="relative w-full h-1 bg-white/20 rounded-full group/bar cursor-pointer hover:h-[6px] transition-all mb-2.5" onClick={handleProgressClick}>
                  <div className="absolute h-full bg-white/30 rounded-full" style={{ width: `${buffered}%` }} />
                  <div className="absolute h-full bg-red-600 rounded-full" style={{ width: `${progress}%` }}>
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-red-600 rounded-full opacity-0 group-hover/bar:opacity-100 transition-opacity shadow" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 sm:gap-2">
                    <button onClick={togglePlay} className="p-1.5 hover:bg-white/10 rounded-full transition">
                      {isPlaying ? <PauseIcon className="w-5 h-5" /> : <PlayIcon className="w-5 h-5" />}
                    </button>
                    <button onClick={() => { if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10); }} className="p-1.5 hover:bg-white/10 rounded-full transition hidden sm:block"><BackwardIcon className="w-5 h-5" /></button>
                    <button onClick={() => { if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10); }} className="p-1.5 hover:bg-white/10 rounded-full transition hidden sm:block"><ForwardIcon className="w-5 h-5" /></button>
                    <div className="flex items-center group/vol">
                      <button onClick={toggleMute} className="p-1.5 hover:bg-white/10 rounded-full transition">
                        {isMuted || volume === 0 ? <SpeakerXMarkIcon className="w-5 h-5" /> : <SpeakerWaveIcon className="w-5 h-5" />}
                      </button>
                      <input type="range" min="0" max="1" step="0.05" value={isMuted ? 0 : volume} onChange={handleVolumeChange}
                        className="w-0 group-hover/vol:w-[72px] transition-all duration-200 overflow-hidden accent-white h-1 cursor-pointer appearance-none bg-white/30 rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full" />
                    </div>
                    <div className="flex items-center gap-1.5 ml-1">
                      <span className="text-[13px] text-white/90 font-medium tabular-nums">{formatTime(currentTime)}</span>
                      <span className="text-[13px] text-white/50">/</span>
                      <span className="text-[13px] text-white/50 tabular-nums">{formatTime(duration)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 sm:gap-1">
                    <button onClick={() => setShowSettings(true)} className="p-1.5 hover:bg-white/10 rounded-full transition"><Cog6ToothIcon className="w-5 h-5" /></button>
                    <button onClick={toggleFullscreen} className="p-1.5 hover:bg-white/10 rounded-full transition"><ArrowsPointingOutIcon className="w-5 h-5" /></button>
                    <button onClick={() => setIsMiniPlayer(v => !v)} className="p-1.5 hover:bg-white/10 rounded-full transition hidden sm:block"><RectangleStackIcon className="w-5 h-5" /></button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div ref={scrollSentinelRef} className="h-px" />

          <div className="mt-3">
            <h1 className="text-xl font-bold leading-tight">{activeVideo.title}</h1>
            <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
              <div className="flex items-center gap-3">
                <img src={activeVideo.channelAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(activeVideo.channelName)}&background=717171&color=f1f1f1&size=80`} className="w-10 h-10 rounded-full cursor-pointer" alt="" />
                <div>
                  <p className="text-sm font-medium">{activeVideo.channelName}</p>
                  <p className="text-xs text-[#aaa]">{formatNumber(activeVideo.channelSubscribers)} subscribers</p>
                </div>
                <button onClick={handleSubscribe} className={`ml-2 px-4 py-2 rounded-full text-sm font-medium transition ${subscribed ? 'bg-[#272727] hover:bg-[#3a3a3a] text-[#f1f1f1]' : 'bg-white text-[#0f0f0f] hover:bg-gray-200'}`}>
                  {subscribed ? 'Subscribed' : 'Subscribe'}
                </button>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center bg-[#272727] rounded-full overflow-hidden">
                  <button onClick={handleLike} className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition ${liked ? 'text-[#3ea6ff]' : 'hover:bg-[#3a3a3a]'}`}>
                    <HeartIcon className="w-5 h-5" />{formatNumber(likes)}
                  </button>
                  <div className="w-px h-6 bg-[#404040]" />
                  <button onClick={handleDislike} className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition ${disliked ? 'text-[#3ea6ff]' : 'hover:bg-[#3a3a3a]'}`}>
                    <HandThumbDownIcon className="w-5 h-5" />{formatNumber(dislikes)}
                  </button>
                </div>
                <button onClick={() => setShowShare(true)} className="flex items-center gap-1.5 px-4 py-2 bg-[#272727] hover:bg-[#3a3a3a] rounded-full text-sm font-medium transition">
                  <ShareIcon className="w-5 h-5" />Share
                </button>
                <button onClick={handleSave} className={`flex items-center gap-1.5 p-2 rounded-full transition ${saved ? 'bg-[#3ea6ff]/20 text-[#3ea6ff]' : 'bg-[#272727] hover:bg-[#3a3a3a]'}`}>
                  <BookmarkIcon className="w-5 h-5" />
                </button>
                <div className="relative">
                  <button onClick={() => setShowMore(v => !v)} className="flex items-center p-2 bg-[#272727] hover:bg-[#3a3a3a] rounded-full transition">
                    <EllipsisHorizontalIcon className="w-5 h-5" />
                  </button>
                  {showMore && <MoreMenu onClose={() => setShowMore(false)} onToast={setToast} />}
                </div>
              </div>
            </div>

            <DescriptionBox video={activeVideo} />
            <CommentSection videoId={activeVideo.id} user={user} />
          </div>
        </div>

        <div className={`w-full lg:w-[402px] flex-shrink-0 ${theaterMode ? 'hidden' : ''}`}>
          <RecommendedSidebar videos={videos} currentId={activeVideo.id} onLoad={loadVideoById} onNavigate={(path) => navigate(path)} />
        </div>
      </div>

      {showMiniPlayer && !videoError && (
        <MiniPlayer video={activeVideo} isMuted={isMuted} onClose={hideMini} onExpand={expandMini} onDragStart={miniDragStart} onDragMove={miniDragMove} onDragEnd={miniDragEnd} isDragging={isDraggingMini} />
      )}

      {showShare && <ShareModal video={activeVideo} onClose={() => setShowShare(false)} />}
      {showSettings && (
        <SettingsMenu tracks={tracks} currentQuality={currentQualityLabel} currentSpeed={currentSpeed} showStats={showStats} onClose={() => setShowSettings(false)} onSelectQuality={handleSelectQuality} onSelectSpeed={handleSelectSpeed} onToggleStats={() => setShowStats(v => !v)} />
      )}
      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  );
}
