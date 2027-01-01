// Watch.jsx
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';

import { usePremium } from '../context/PremiumContext';
import Hls from 'hls.js';
import VidstackPlayer from './VidstackPlayer';
import { useUnifiedVideo } from '../context/UnifiedVideoContext';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BACKEND } from '../utils/api';

import {
  HeartIcon,
  HandThumbDownIcon,
  ShareIcon,
  BookmarkIcon,
  ArrowsPointingOutIcon,
  PlayIcon,
  PauseIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  ForwardIcon,
  BackwardIcon,
  ArrowLeftIcon,
  ExclamationTriangleIcon,
  HomeIcon,
  RectangleStackIcon,
  XMarkIcon,
  EllipsisHorizontalIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  FlagIcon,
  ScissorsIcon,
  LinkIcon,
  ChatBubbleLeftRightIcon,
  Cog6ToothIcon,
  ClipboardDocumentCheckIcon,
  CheckIcon,
  ChartBarIcon,
} from '@heroicons/react/24/solid';

/* ============================================================
   HELPERS
============================================================ */

const formatNumber = (n) => {
  if (n === null || n === undefined || n === '') return '0';

  if (typeof n === 'string') return n;

  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';

  return n.toString();
};

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }

  const total = Math.floor(seconds);

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (hours > 0) {
    return `${hours}:${minutes
      .toString()
      .padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  }

  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

const formatTimeAgo = (date) => {
  if (!date) return '';

  const diff =
    (Date.now() - new Date(date).getTime()) / 1000;

  if (!Number.isFinite(diff)) return '';

  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;

  return `${Math.floor(diff / 2592000)}mo ago`;
};

const isHlsStream = (url) => {
  if (!url) return false;

  const lower = String(url).toLowerCase();

  return (
    lower.includes('.m3u8') ||
    lower.includes('/hls/') ||
    lower.includes('format=m3u8')
  );
};

const buildUrl = (url, useProxy = false) => {
  if (!url) return '';

  const value = String(url);

  if (
    !value.startsWith('http://') &&
    !value.startsWith('https://')
  ) {
    const cfDomain = 'https://cdn.mintza.xyz';

    const fullUrl = `${cfDomain}/${value.replace(/^\/+/, '')}`;

    return useProxy
      ? `${BACKEND}/api/hls-proxy?url=${encodeURIComponent(fullUrl)}`
      : fullUrl;
  }

  if (useProxy) {
    return `${BACKEND}/api/hls-proxy?url=${encodeURIComponent(value)}`;
  }

  return value;
};

const mapVideo = (video) => {
  if (!video) return null;

  const rawVideoUrl =
    video.video_url ||
    video.src ||
    video.file_url ||
    video.url ||
    video.video ||
    '';

  const hls = isHlsStream(rawVideoUrl);

  return {
    ...video,

    channelName:
      video.username ||
      video.channelName ||
      'Unknown',

    channelAvatar: buildUrl(
      video.avatar ||
      video.profile_url ||
      video.channelAvatar ||
      ''
    ),

    channelSubscribers:
      video.subscriber_count ||
      video.channelSubscribers ||
      0,

    src: buildUrl(rawVideoUrl, hls),

    rawSrc: rawVideoUrl,

    isHls: hls,

    thumbnail: buildUrl(
      video.thumbnail_url ||
      video.thumbnail ||
      video.poster ||
      ''
    ),

    timeAgo:
      formatTimeAgo(video.created_at) ||
      video.timeAgo ||
      '',

    createdAt:
      video.created_at ||
      video.createdAt ||
      '',

    subtitles:
      video.auto_captions ||
      video.subtitles ||
      [],
  };
};

const authHeaders = () => {
  const token = localStorage.getItem('mintza_token');

  return {
    'Content-Type': 'application/json',
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {}),
  };
};

/* ============================================================
   TOAST
============================================================ */

function Toast({ message, onDone }) {
  useEffect(() => {
    if (!message) return;

    const timeout = setTimeout(onDone, 2500);

    return () => clearTimeout(timeout);
  }, [message, onDone]);

  if (!message) return null;

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[300] bg-[#f1f1f1] text-[#0f0f0f] px-5 py-2.5 rounded-lg text-sm font-medium shadow-xl">
      {message}
    </div>
  );
}

/* ============================================================
   SHARE MODAL
============================================================ */

function ShareModal({ video, onClose }) {
  const [copied, setCopied] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);

  const link = video
    ? `${window.location.origin}/watch/${video.id}`
    : '';

  const embedCode = `<iframe width="560" height="315" src="${link}" frameborder="0" allowfullscreen></iframe>`;

  const copyText = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);

      if (type === 'embed') {
        setEmbedCopied(true);

        setTimeout(() => {
          setEmbedCopied(false);
        }, 1500);
      } else {
        setCopied(true);

        setTimeout(() => {
          setCopied(false);
        }, 1500);
      }
    } catch {
      // Ignore clipboard failures.
    }
  };

  const socials = [
    {
      name: 'WhatsApp',
      color: '#25D366',
      letter: 'W',
      url: `https://wa.me/?text=${encodeURIComponent(link)}`,
    },
    {
      name: 'X',
      color: '#1DA1F2',
      letter: 'X',
      url: `https://twitter.com/intent/tweet?url=${encodeURIComponent(link)}`,
    },
    {
      name: 'Facebook',
      color: '#1877F2',
      letter: 'f',
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`,
    },
    {
      name: 'Telegram',
      color: '#0088cc',
      letter: 'T',
      url: `https://t.me/share/url?url=${encodeURIComponent(link)}`,
    },
    {
      name: 'Reddit',
      color: '#FF4500',
      letter: 'R',
      url: `https://reddit.com/submit?url=${encodeURIComponent(link)}`,
    },
    {
      name: 'Email',
      color: '#EA4335',
      letter: '@',
      url: `mailto:?body=${encodeURIComponent(link)}`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/70" />

      <div
        className="relative bg-[#272727] w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl p-5 pb-8 max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold">
            Share
          </h2>

          <button
            onClick={onClose}
            className="p-1.5 hover:bg-[#3a3a3a] rounded-full"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-4 justify-center mb-6 overflow-x-auto pb-2">
          {socials.map((social) => (
            <button
              key={social.name}
              className="flex flex-col items-center gap-1.5 flex-shrink-0 group"
              onClick={() => {
                window.open(
                  social.url,
                  '_blank',
                  'noopener,noreferrer'
                );
              }}
            >
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg transition-transform group-hover:scale-110"
                style={{
                  backgroundColor: social.color,
                }}
              >
                {social.letter}
              </div>

              <span className="text-[11px] text-[#aaa]">
                {social.name}
              </span>
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-[#aaa] mb-1.5 block">
              Link
            </label>

            <div className="flex gap-2">
              <input
                readOnly
                value={link}
                className="flex-1 min-w-0 bg-[#1a1a1a] border border-[#404040] rounded-lg px-3 py-2 text-sm text-[#f1f1f1] outline-none"
              />

              <button
                onClick={() => copyText(link, 'link')}
                className="px-4 py-2 bg-[#3ea6ff] text-[#0f0f0f] rounded-lg text-sm font-medium hover:bg-[#65b8ff] flex items-center gap-1.5 transition"
              >
                {copied ? (
                  <CheckIcon className="w-4 h-4" />
                ) : (
                  <ClipboardDocumentCheckIcon className="w-4 h-4" />
                )}

                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs text-[#aaa] mb-1.5 block">
              Embed code
            </label>

            <div className="flex gap-2">
              <input
                readOnly
                value={embedCode}
                className="flex-1 min-w-0 bg-[#1a1a1a] border border-[#404040] rounded-lg px-3 py-2 text-xs text-[#f1f1f1] outline-none font-mono"
              />

              <button
                onClick={() =>
                  copyText(embedCode, 'embed')
                }
                className="px-3 py-2 bg-[#3a3a3a] hover:bg-[#4a4a4a] rounded-lg text-sm transition"
              >
                {embedCopied ? (
                  <CheckIcon className="w-4 h-4" />
                ) : (
                  <ClipboardDocumentCheckIcon className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   MORE MENU
============================================================ */

function MoreMenu({
  onClose,
  onToast,
  onSave,
}) {
  const items = [
    {
      icon: BookmarkIcon,
      label: 'Save to Watch later',
      action: onSave,
    },
    {
      icon: RectangleStackIcon,
      label: 'Save to playlist',
      action: () => onToast('Playlist coming soon'),
    },
    {
      icon: ScissorsIcon,
      label: 'Clip',
      action: () => onToast('Clip coming soon'),
    },
    {
      icon: LinkIcon,
      label: 'Copy link',
      action: async () => {
        try {
          await navigator.clipboard.writeText(
            window.location.href
          );

          onToast('Link copied to clipboard');
        } catch {
          onToast('Could not copy link');
        }
      },
    },
    {
      icon: FlagIcon,
      label: 'Report',
      action: () => onToast('Report submitted'),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[150]"
      onClick={onClose}
    >
      <div
        className="absolute right-4 top-16 w-60 bg-[#272727] rounded-xl py-2 shadow-2xl border border-[#404040]/50"
        onClick={(e) => e.stopPropagation()}
      >
        {items.map((item, index) => {
          const Icon = item.icon;

          return (
            <button
              key={index}
              onClick={() => {
                item.action?.();
                onClose();
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#f1f1f1] hover:bg-[#3a3a3a] transition"
            >
              <Icon className="w-5 h-5 text-[#aaa]" />

              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================
   SETTINGS MENU
============================================================ */

function SettingsMenu({
  tracks,
  currentQuality,
  currentSpeed,
  showStats,
  isNativeVideo,
  onClose,
  onSelectQuality,
  onSelectSpeed,
  onToggleStats,
}) {
  const [page, setPage] = useState('main');

  const speeds = [
    0.25,
    0.5,
    0.75,
    1,
    1.25,
    1.5,
    1.75,
    2,
  ];

  const qualities = [
    ...new Map(
      (tracks || [])
        .filter((track) => track?.height)
        .map((track) => [
          Number(track.height),
          track,
        ])
    ).values(),
  ].sort((a, b) => b.height - a.height);

  return (
    <div
      className="fixed inset-0 z-[160]"
      onClick={onClose}
    >
      <div
        className="absolute right-2 bottom-16 w-64 bg-[#272727] rounded-xl py-2 shadow-2xl border border-[#404040]/50 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {page === 'main' && (
          <>
            {!isNativeVideo && (
              <button
                onClick={() => setPage('quality')}
                className="w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-[#3a3a3a]"
              >
                <span>Quality</span>

                <span className="flex items-center gap-2">
                  <span className="text-[#aaa] text-xs">
                    {currentQuality}
                  </span>

                  <ChevronLeftIcon className="w-4 h-4 rotate-180 text-[#aaa]" />
                </span>
              </button>
            )}

            <button
              onClick={() => setPage('speed')}
              className="w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-[#3a3a3a]"
            >
              <span>Playback speed</span>

              <span className="flex items-center gap-2">
                <span className="text-[#aaa] text-xs">
                  {currentSpeed === 1
                    ? 'Normal'
                    : `${currentSpeed}x`}
                </span>

                <ChevronLeftIcon className="w-4 h-4 rotate-180 text-[#aaa]" />
              </span>
            </button>

            <button
              onClick={() => {
                onToggleStats();
                onClose();
              }}
              className="w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-[#3a3a3a]"
            >
              <span className="flex items-center gap-2">
                <ChartBarIcon className="w-4 h-4 text-[#aaa]" />
                Stats for nerds
              </span>

              {showStats && (
                <CheckIcon className="w-4 h-4 text-[#3ea6ff]" />
              )}
            </button>
          </>
        )}

        {page === 'quality' && (
          <>
            <button
              onClick={() => setPage('main')}
              className="w-full flex items-center gap-2 px-3 py-3 text-sm border-b border-[#404040]"
            >
              <ChevronLeftIcon className="w-4 h-4" />

              <span className="font-medium">
                Quality
              </span>
            </button>

            <button
              onClick={() => onSelectQuality('auto')}
              className={`w-full px-4 py-2.5 text-sm hover:bg-[#3a3a3a] ${
                currentQuality === 'Auto'
                  ? 'text-[#3ea6ff] font-medium'
                  : ''
              }`}
            >
              <span className="flex justify-between">
                <span>Auto</span>

                {currentQuality === 'Auto' && (
                  <CheckIcon className="w-4 h-4" />
                )}
              </span>
            </button>

            {qualities.map((track) => {
              const fps =
                track.frameRate &&
                track.frameRate > 30
                  ? ` (${Math.round(
                      track.frameRate
                    )}fps)`
                  : '';

              const label = `${track.height}p${fps}`;

              return (
                <button
                  key={`${track.height}-${track.frameRate || ''}`}
                  onClick={() =>
                    onSelectQuality(track)
                  }
                  className={`w-full px-4 py-2.5 text-sm hover:bg-[#3a3a3a] ${
                    currentQuality === label
                      ? 'text-[#3ea6ff] font-medium'
                      : ''
                  }`}
                >
                  <span className="flex justify-between">
                    <span>{label}</span>

                    {currentQuality === label && (
                      <CheckIcon className="w-4 h-4" />
                    )}
                  </span>
                </button>
              );
            })}

            {qualities.length === 0 && (
              <div className="px-4 py-5 text-xs text-[#717171] text-center">
                No adaptive qualities available.
              </div>
            )}
          </>
        )}

        {page === 'speed' && (
          <>
            <button
              onClick={() => setPage('main')}
              className="w-full flex items-center gap-2 px-3 py-3 text-sm border-b border-[#404040]"
            >
              <ChevronLeftIcon className="w-4 h-4" />

              <span className="font-medium">
                Playback speed
              </span>
            </button>

            {speeds.map((speed) => (
              <button
                key={speed}
                onClick={() =>
                  onSelectSpeed(speed)
                }
                className={`w-full px-4 py-2.5 text-sm hover:bg-[#3a3a3a] ${
                  currentSpeed === speed
                    ? 'text-[#3ea6ff] font-medium'
                    : ''
                }`}
              >
                <span className="flex justify-between">
                  <span>
                    {speed === 1
                      ? 'Normal'
                      : `${speed}x`}
                  </span>

                  {currentSpeed === speed && (
                    <CheckIcon className="w-4 h-4" />
                  )}
                </span>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   STATS
============================================================ */

function StatsPanel({
  videoEl,
  isNativeVideo,
}) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!videoEl) {
      setStats(null);
      return;
    }

    const update = () => {
      try {
        const quality =
          videoEl.getVideoPlaybackQuality?.() || {};

        let bufferHealth = 0;

        if (
          videoEl.buffered &&
          videoEl.buffered.length > 0
        ) {
          bufferHealth =
            videoEl.buffered.end(
              videoEl.buffered.length - 1
            ) - videoEl.currentTime;
        }

        setStats({
          resolution:
            videoEl.videoWidth &&
            videoEl.videoHeight
              ? `${videoEl.videoWidth}×${videoEl.videoHeight}`
              : 'N/A',

          currentQuality: videoEl.videoHeight
            ? `${videoEl.videoHeight}p`
            : 'N/A',

          bandwidth: isNativeVideo
            ? 'Direct'
            : 'Adaptive',

          bufferHealth:
            `${Math.max(
              0,
              bufferHealth
            ).toFixed(1)}s`,

          volume:
            `${Math.round(
              videoEl.volume * 100
            )}%`,

          droppedFrames:
            quality.droppedVideoFrames || 0,

          currentTime:
            formatTime(videoEl.currentTime),
        });
      } catch {
        // Ignore transient media errors.
      }
    };

    update();

    const interval = setInterval(update, 500);

    return () => clearInterval(interval);
  }, [videoEl, isNativeVideo]);

  if (!stats) return null;

  const Row = ({ label, value }) => (
    <div className="flex justify-between gap-5">
      <span className="text-white/50">
        {label}
      </span>

      <span className="text-white/90">
        {value}
      </span>
    </div>
  );

  return (
    <div className="absolute top-4 left-4 z-[60] bg-black/85 backdrop-blur-sm text-[11px] font-mono p-3 rounded-lg pointer-events-none space-y-[3px] leading-relaxed min-w-[220px] border border-white/10">
      <div className="text-white/40 text-[9px] uppercase tracking-widest mb-1.5 font-sans font-bold">
        Stats for nerds
      </div>

      <Row
        label="Resolution"
        value={stats.resolution}
      />

      <Row
        label="Quality"
        value={stats.currentQuality}
      />

      <Row
        label="Bandwidth"
        value={stats.bandwidth}
      />

      <Row
        label="Buffer"
        value={stats.bufferHealth}
      />

      <Row
        label="Volume"
        value={stats.volume}
      />

      <Row
        label="Dropped"
        value={String(stats.droppedFrames)}
      />

      <Row
        label="Time"
        value={stats.currentTime}
      />
    </div>
  );
}

/* ============================================================
   SEEK OVERLAY
============================================================ */

function SeekOverlay({ direction, visible }) {
  if (!visible) return null;

  return (
    <div
      className={`absolute top-1/2 -translate-y-1/2 ${
        direction === 'left'
          ? 'left-8'
          : 'right-8'
      } z-[70] flex flex-col items-center gap-1 pointer-events-none`}
    >
      <div className="bg-black/65 p-3 rounded-full">
        {direction === 'left' ? (
          <BackwardIcon className="w-6 h-6 text-white" />
        ) : (
          <ForwardIcon className="w-6 h-6 text-white" />
        )}
      </div>

      <span className="text-xs text-white bg-black/65 px-2 py-0.5 rounded">
        10s
      </span>
    </div>
  );
}

/* ============================================================
   HEART
============================================================ */

function HeartBurst({ visible }) {
  if (!visible) return null;

  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[70] pointer-events-none">
      <HeartIcon className="w-20 h-20 text-white drop-shadow-2xl animate-[heartBurst_0.8s_ease_forwards]" />
    </div>
  );
}

/* ============================================================
   QUALITY BADGE
============================================================ */

function QualityBadge({ label, visible }) {
  if (!visible || !label) return null;

  return (
    <div className="absolute top-4 right-4 z-[70] bg-black/70 backdrop-blur-sm text-white text-xs font-semibold px-2.5 py-1 rounded-md">
      {label}
    </div>
  );
}

/* ============================================================
   DESCRIPTION
============================================================ */

function DescriptionBox({ video }) {
  const [open, setOpen] = useState(false);

  return (
    <div
      onClick={() => setOpen((value) => !value)}
      className={`relative mt-4 bg-[#272727] hover:bg-[#303030] p-3 rounded-xl cursor-pointer transition-colors ${
        open
          ? ''
          : 'max-h-[90px] overflow-hidden'
      }`}
    >
      <div className="flex gap-2 text-sm text-[#aaa] font-medium mb-1">
        <span>
          {formatNumber(video.views)} views
        </span>

        <span>•</span>

        <span>
          {video.createdAt
            ? new Date(
                video.createdAt
              ).toLocaleDateString(
                'en-US',
                {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                }
              )
            : ''}
        </span>
      </div>

      <p className="text-sm text-[#f1f1f1] whitespace-pre-wrap leading-relaxed">
        {video.description ||
          'No description available.'}
      </p>

      {!open && (
        <>
          <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-[#272727] to-transparent pointer-events-none" />

          <span className="relative -mt-4 block text-sm font-medium text-[#f1f1f1] z-10">
            ...more
          </span>
        </>
      )}

      {open && (
        <span className="block text-sm font-medium text-[#f1f1f1] mt-2">
          Show less
        </span>
      )}
    </div>
  );
}

/* ============================================================
   COMMENTS
============================================================ */

function CommentSection({
  videoId,
  user,
}) {
  const [comments, setComments] = useState([]);
  const [localComments, setLocalComments] =
    useState([]);

  const [newComment, setNewComment] =
    useState('');

  const [sort, setSort] = useState('top');
  const [showInput, setShowInput] =
    useState(false);

  useEffect(() => {
    if (!videoId) return;

    let cancelled = false;

    const loadComments = async () => {
      try {
        const response = await fetch(
          `${BACKEND}/api/videos/${videoId}/comments`,
          {
            headers: authHeaders(),
            credentials: 'include',
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        if (cancelled) return;

        setComments(
          Array.isArray(data.data)
            ? data.data
            : Array.isArray(data.comments)
            ? data.comments
            : []
        );
      } catch {
        // Ignore comments API failure.
      }
    };

    loadComments();

    return () => {
      cancelled = true;
    };
  }, [videoId]);

  const allComments = [
    ...localComments,
    ...comments,
  ];

  const sorted =
    sort === 'newest'
      ? [...allComments].reverse()
      : allComments;

  const handleSubmit = (event) => {
    event.preventDefault();

    const text = newComment.trim();

    if (!text) return;

    setLocalComments((previous) => [
      {
        id: `local-${Date.now()}`,

        authorAvatar:
          user?.avatar || '',

        authorName:
          user?.username || 'You',

        timeAgo: 'Just now',

        text,

        likes: 0,
      },

      ...previous,
    ]);

    setNewComment('');
    setShowInput(false);
  };

  return (
    <div className="mt-6 pb-10">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold">
          {allComments.length} Comments
        </h3>

        <button
          onClick={() =>
            setSort((value) =>
              value === 'top'
                ? 'newest'
                : 'top'
            )
          }
          className="flex items-center gap-1.5 text-sm text-[#aaa] hover:text-[#f1f1f1]"
        >
          <ChatBubbleLeftRightIcon className="w-5 h-5" />

          {sort === 'top'
            ? 'Top comments'
            : 'Newest first'}

          <ChevronDownIcon className="w-4 h-4" />
        </button>
      </div>

      <div className="flex gap-3 mb-8">
        <img
          src={
            user?.avatar ||
            'https://ui-avatars.com/api/?name=Me&background=717171&color=f1f1f1&size=80'
          }
          className="w-10 h-10 rounded-full flex-shrink-0"
          alt=""
        />

        <div className="flex-1">
          {!showInput ? (
            <input
              type="text"
              placeholder="Add a comment..."
              className="w-full bg-transparent border-b border-[#303030] focus:border-[#f1f1f1] pb-1.5 text-sm outline-none placeholder:text-[#717171]"
              onFocus={() =>
                setShowInput(true)
              }
            />
          ) : (
            <form onSubmit={handleSubmit}>
              <textarea
                value={newComment}
                onChange={(event) =>
                  setNewComment(
                    event.target.value
                  )
                }
                placeholder="Add a comment..."
                className="w-full bg-transparent outline-none text-sm resize-none min-h-[40px] placeholder:text-[#717171]"
                autoFocus
                rows={2}
              />

              <div className="flex items-center justify-between mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowInput(false);
                    setNewComment('');
                  }}
                  className="p-2 hover:bg-[#272727] rounded-full"
                >
                  <XMarkIcon className="w-5 h-5 text-[#aaa]" />
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowInput(false);
                      setNewComment('');
                    }}
                    className="px-4 py-1.5 text-sm rounded-full hover:bg-[#272727]"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={!newComment.trim()}
                    className="px-4 py-1.5 text-sm rounded-full bg-[#3ea6ff] text-[#0f0f0f] font-medium disabled:opacity-40"
                  >
                    Comment
                  </button>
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

            <p className="text-[#717171] text-sm">
              No comments yet.
            </p>
          </div>
        )}

        {sorted.map((comment) => {
          const name =
            comment.authorName ||
            comment.username ||
            'User';

          const avatar =
            comment.authorAvatar ||
            comment.profile_url ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(
              name
            )}&background=717171&color=f1f1f1&size=80`;

          return (
            <div
              key={comment.id}
              className="flex gap-3"
            >
              <img
                src={avatar}
                className="w-10 h-10 rounded-full flex-shrink-0"
                alt=""
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#f1f1f1]">
                    @{name}
                  </span>

                  <span className="text-[#717171]">
                    {comment.timeAgo}
                  </span>
                </div>

                <p className="text-sm text-[#e1e1e1] mt-0.5 whitespace-pre-wrap break-words">
                  {comment.text ||
                    comment.content}
                </p>

                <div className="flex items-center gap-4 mt-1.5">
                  <button className="flex items-center gap-1 text-[#aaa] hover:text-[#f1f1f1]">
                    <HeartIcon className="w-4 h-4" />

                    <span className="text-xs">
                      {comment.likes || ''}
                    </span>
                  </button>

                  <button className="text-xs text-[#aaa] hover:text-[#f1f1f1] font-medium">
                    Reply
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================
   RECOMMENDATIONS
============================================================ */

function RecommendedSidebar({
  videos,
  currentId,
  onLoad,
  onNavigate,
}) {
  const filtered = (videos || [])
    .filter(
      (video) =>
        String(video.id) !==
        String(currentId)
    )
    .slice(0, 15);

  if (filtered.length === 0) {
    return (
      <div className="text-center text-[#717171] text-sm py-16 border border-[#272727] rounded-xl">
        <RectangleStackIcon className="w-10 h-10 mx-auto mb-3 opacity-40" />

        No recommendations yet
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {filtered.map((video) => (
        <div
          key={video.id}
          onClick={() => {
            onLoad(video.id);
            onNavigate(`/watch/${video.id}`);
          }}
          className="flex gap-2 cursor-pointer group rounded-xl p-1 -m-1 hover:bg-[#272727] transition-colors"
        >
          <div className="relative w-[168px] h-[94px] flex-shrink-0 rounded-lg overflow-hidden bg-[#1a1a1a]">
            <img
              src={video.thumbnail}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              loading="lazy"
              alt=""
            />

            <span className="absolute bottom-1 right-1 bg-black/80 text-[11px] px-1.5 py-0.5 rounded font-medium">
              {formatTime(video.duration)}
            </span>
          </div>

          <div className="flex-1 py-0.5 min-w-0">
            <h4 className="text-[14px] font-medium leading-tight line-clamp-2 mb-1">
              {video.title}
            </h4>

            <p className="text-[12px] text-[#aaa]">
              {video.channelName}
            </p>

            <p className="text-[12px] text-[#717171]">
              {formatNumber(video.views)} views ·{' '}
              {video.timeAgo}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   MINI PLAYER
============================================================ */

function MiniPlayer({
  video,
  currentTime,
  isMuted,
  onClose,
  onExpand,
}) {
  const miniVideoRef = useRef(null);

  useEffect(() => {
    const mini = miniVideoRef.current;

    if (!mini) return;

    const sync = () => {
      if (
        Number.isFinite(currentTime) &&
        Math.abs(
          mini.currentTime - currentTime
        ) > 0.75
      ) {
        try {
          mini.currentTime = currentTime;
        } catch {
          // Ignore.
        }
      }
    };

    sync();
  }, [currentTime]);

  return (
    <div className="fixed z-[120] right-3 bottom-20 sm:bottom-5 w-[320px] max-w-[calc(100vw-24px)] bg-black rounded-xl overflow-hidden shadow-2xl border border-[#404040]/50">
      <video
        ref={miniVideoRef}
        src={video.src}
        className="w-full aspect-video object-cover"
        autoPlay
        muted={isMuted}
        playsInline
      />

      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/70 via-transparent to-transparent" />

      <div className="absolute top-2 right-2 flex gap-1.5 pointer-events-auto">
        <button
          onClick={onExpand}
          className="bg-black/70 hover:bg-black rounded-full p-1.5"
        >
          <ArrowsPointingOutIcon className="w-4 h-4 text-white" />
        </button>

        <button
          onClick={onClose}
          className="bg-black/70 hover:bg-black rounded-full p-1.5"
        >
          <XMarkIcon className="w-4 h-4 text-white" />
        </button>
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-2">
        <p className="text-xs text-white font-medium line-clamp-1">
          {video.title}
        </p>
      </div>
    </div>
  );
}

/* ============================================================
   MAIN WATCH
============================================================ */

export default function Watch() {
  const navigate = useNavigate();
  const { id: routeId } = useParams();

  const {
    currentVideo,
    setCurrentVideo,
    isMiniPlayer,
    setIsMiniPlayer,
    loadVideoById,
    videoLoading,
  } = useUnifiedVideo();

  const auth = useAuth();
  const user = auth?.user;
  const { isPlus, isElite } = usePremium();
const isAdFree = isPlus || isElite;

  const videoRef = useRef(null);
  const [showVideoAd, setShowVideoAd] = useState(false);
const [currentVideoAd, setCurrentVideoAd] = useState(null);
const [videoAdSkippable, setVideoAdSkippable] = useState(false);
const [videoAdCountdown, setVideoAdCountdown] = useState(0);
const videoAdRef = useRef(null);
const pendingVideoRef = useRef(null);
  const containerRef = useRef(null);
  const progressRef = useRef(null);

  const controlsTimeoutRef = useRef(null);
  const qualityBadgeTimeoutRef =
    useRef(null);

  const scrollSentinelRef = useRef(null);
  const lastTapRef = useRef({
    time: 0,
    x: 0,
    y: 0,
  });

  const errorShownRef = useRef(false);

  const [isPlaying, setIsPlaying] =
    useState(false);

  const [currentTime, setCurrentTime] =
    useState(0);

  const [duration, setDuration] =
    useState(0);

  const [volume, setVolume] =
    useState(0.8);

  const [isMuted, setIsMuted] =
    useState(false);

  const [showControls, setShowControls] =
    useState(true);

  const [isBuffering, setIsBuffering] =
    useState(false);

  const [theaterMode, setTheaterMode] =
    useState(false);

  const [buffered, setBuffered] =
    useState(0);

  const [videoError, setVideoError] =
    useState(false);

  const [errorMsg, setErrorMsg] =
    useState('');

  const [isNativeVideo, setIsNativeVideo] =
    useState(true);

  const [tracks, setTracks] =
    useState([]);

  const [currentQualityLabel, setCurrentQualityLabel] =
    useState('Auto');

  const [qualityBadgeLabel, setQualityBadgeLabel] =
    useState('');

  const [qualityBadgeVisible, setQualityBadgeVisible] =
    useState(false);

  const [showStats, setShowStats] =
    useState(false);

  const [currentSpeed, setCurrentSpeed] =
    useState(1);

  const [seekOverlay, setSeekOverlay] =
    useState(null);

  const [heartBurst, setHeartBurst] =
    useState(false);

  const [videos, setVideos] =
    useState([]);

  const [likes, setLikes] =
    useState(0);

  const [dislikes, setDislikes] =
    useState(0);

  const [liked, setLiked] =
    useState(false);

  const [disliked, setDisliked] =
    useState(false);

  const [subscribed, setSubscribed] =
    useState(false);

  const [saved, setSaved] =
    useState(false);

  const [showShare, setShowShare] =
    useState(false);

  const [showMore, setShowMore] =
    useState(false);

  const [showSettings, setShowSettings] =
    useState(false);

  const [toast, setToast] =
    useState(null);

  const [isMobile, setIsMobile] =
    useState(
      typeof window !== 'undefined' &&
        window.innerWidth < 1024
    );

  const [scrollMini, setScrollMini] =
    useState(false);

  /* ==========================================================
     QUALITY BADGE
  ========================================================== */

  const flashQualityBadge = useCallback(
    (label) => {
      setQualityBadgeLabel(label);
      setQualityBadgeVisible(true);

      clearTimeout(
        qualityBadgeTimeoutRef.current
      );

      qualityBadgeTimeoutRef.current =
        setTimeout(() => {
          setQualityBadgeVisible(false);
        }, 1800);
    },
    []
  );

  /* ==========================================================
     VIDEO LOADING
  ========================================================== */
useEffect(() => {
  if (!routeId) return;

  if (!/^\d+$/.test(String(routeId))) {
    navigate('/', { replace: true });
    return;
  }

  const videoAlreadyLoaded =
    currentVideo &&
    String(currentVideo.id) === String(routeId);

  let cancelled = false;

  const loadVideoWithAd = async () => {
    if (!isAdFree) {
      try {
        const response = await fetch(
          `${BACKEND}/api/ads/video`,
          {
            headers: authHeaders(),
            credentials: 'include',
          }
        );

        if (response.ok) {
          const data = await response.json();
          const ads = (data.ads || []).filter(
            (ad) =>
              ad.mediaUrl &&
              ad.mediaType === 'video'
          );

          if (!cancelled && ads.length > 0) {
            const selectedAd =
              ads[Math.floor(Math.random() * ads.length)];

            setCurrentVideoAd(selectedAd);
            setVideoAdSkippable(false);
            setVideoAdCountdown(
              Number(selectedAd.skipAfterSeconds) || 5
            );
            setShowVideoAd(true);
          }
        }
      } catch (err) {
        console.error('Video ad fetch failed:', err);
      }
    }

    if (!cancelled && !videoAlreadyLoaded) {
      loadVideoById(routeId);
    }
  };

  loadVideoWithAd();

  return () => {
    cancelled = true;
  };
}, [
  routeId,
  navigate,
  loadVideoById,
  isAdFree,
]);

  
// Pause the main video while an advert is playing.
useEffect(() => {
  if (!showVideoAd || !currentVideoAd) return;

  videoRef.current?.pause();

  const skipAfter =
    Number(currentVideoAd.skipAfterSeconds) || 5;

  setVideoAdCountdown(skipAfter);
  setVideoAdSkippable(false);
}, [showVideoAd, currentVideoAd]);

  // Play Mux HLS advert streams.
useEffect(() => {
  const video = videoAdRef.current;

  if (!showVideoAd || !currentVideoAd?.mediaUrl || !video) {
    return;
  }

  const streamUrl = currentVideoAd.mediaUrl;

  if (Hls.isSupported()) {
    const hls = new Hls();

    hls.on(Hls.Events.ERROR, (event, data) => {
  console.error("MUX HLS ERROR:", {
    type: data.type,
    details: data.details,
    fatal: data.fatal,
    url: data.url,
    response: data.response,
  });
});

    hls.loadSource(streamUrl);
    hls.attachMedia(video);

    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      video.play().catch((err) => {
        console.error("Advert playback failed:", err);
      });
    });

    return () => {
      hls.destroy();
    };
  }

  if (video.canPlayType("application/vnd.apple.mpegurl")) {
    video.src = streamUrl;
    video.play().catch((err) => {
      console.error("Native HLS advert playback failed:", err);
    });

    return () => {
      video.removeAttribute("src");
      video.load();
    };
  }

  console.error("This browser does not support HLS playback.");
}, [showVideoAd, currentVideoAd]);

  /* ==========================================================
     LOAD RECOMMENDATIONS
  ========================================================== */

  useEffect(() => {
    let cancelled = false;

    const loadVideos = async () => {
      try {
        const response = await fetch(
          `${BACKEND}/api/videos`,
          {
            headers: authHeaders(),
            credentials: 'include',
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        if (cancelled) return;

        const list = Array.isArray(data.data)
          ? data.data
          : [];

        setVideos(
          list.map(mapVideo).filter(Boolean)
        );
      } catch {
        // Ignore recommendation failure.
      }
    };

    loadVideos();

    return () => {
      cancelled = true;
    };
  }, []);

  /* ==========================================================
     RESET PLAYER STATE WHEN VIDEO CHANGES
  ========================================================== */

  useEffect(() => {
    if (!currentVideo) return;

    const mapped = mapVideo(currentVideo);

    if (!mapped) return;

    setLikes(
      Number(mapped.likes || 0)
    );

    setDislikes(
      Number(mapped.dislikes || 0)
    );

    setLiked(false);
    setDisliked(false);
    setSubscribed(false);
    setSaved(false);

    setCurrentSpeed(1);

    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setBuffered(0);

    setTracks([]);
    setCurrentQualityLabel('Auto');

    setQualityBadgeVisible(false);

    setVideoError(false);
    setErrorMsg('');

    errorShownRef.current = false;

    setIsNativeVideo(!mapped.isHls);

    videoRef.current = null;

    if (!mapped.rawSrc) {
      setVideoError(true);
      setErrorMsg(
        'No video URL found in database.'
      );
    } else {
      setIsBuffering(true);
    }

    window.scrollTo({
      top: 0,
      behavior: 'auto',
    });
  }, [currentVideo]);

  /* ==========================================================
     REACTION STATUS
  ========================================================== */

  useEffect(() => {
    if (!currentVideo?.id) return;

    let cancelled = false;

    const loadReaction = async () => {
      try {
        const response = await fetch(
          `${BACKEND}/api/videos/${currentVideo.id}/reaction-status`,
          {
            headers: authHeaders(),
            credentials: 'include',
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        if (cancelled) return;

        setLiked(Boolean(data.liked));
        setDisliked(Boolean(data.disliked));
      } catch {
        // Ignore.
      }
    };

    loadReaction();

    return () => {
      cancelled = true;
    };
  }, [currentVideo]);

  /* ==========================================================
     MOBILE
  ========================================================== */

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(
        window.innerWidth < 1024
      );
    };

    window.addEventListener(
      'resize',
      handleResize
    );

    return () => {
      window.removeEventListener(
        'resize',
        handleResize
      );
    };
  }, []);

  /* ==========================================================
     SCROLL MINI PLAYER
  ========================================================== */

  useEffect(() => {
    const sentinel =
      scrollSentinelRef.current;

    if (!sentinel) return;

    const observer =
      new IntersectionObserver(
        ([entry]) => {
          setScrollMini(
            !entry.isIntersecting
          );
        },
        {
          rootMargin:
            '0px 0px -150px 0px',
        }
      );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [currentVideo]);

  const showMiniPlayer =
    (isMiniPlayer || scrollMini) &&
    currentVideo;

  /* ==========================================================
     CONTROLS
  ========================================================== */

  const flashControls = useCallback(() => {
    setShowControls(true);

    clearTimeout(
      controlsTimeoutRef.current
    );

    if (isPlaying) {
      controlsTimeoutRef.current =
        setTimeout(() => {
          setShowControls(false);
        }, 3000);
    }
  }, [isPlaying]);

  useEffect(() => {
    return () => {
      clearTimeout(
        controlsTimeoutRef.current
      );

      clearTimeout(
        qualityBadgeTimeoutRef.current
      );
    };
  }, []);

  useEffect(() => {
    const handleMouseMove = () => {
      flashControls();
    };

    window.addEventListener(
      'mousemove',
      handleMouseMove
    );

    return () => {
      window.removeEventListener(
        'mousemove',
        handleMouseMove
      );
    };
  }, [flashControls]);

  /* ==========================================================
     PLAY / PAUSE
  ========================================================== */

  const togglePlay = useCallback(() => {
    const video = videoRef.current;

    if (!video) return;

    if (video.paused) {
      video.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      video.pause();
    }
  }, []);

    const closeVideoAd = useCallback(() => {
    setShowVideoAd(false);
    setCurrentVideoAd(null);
    setVideoAdSkippable(false);
    setVideoAdCountdown(0);

    if (videoAdRef.current) {
      videoAdRef.current.pause();
      videoAdRef.current.currentTime = 0;
    }

    if (videoRef.current) {
      videoRef.current.play().catch(() => {
        setIsPlaying(false);
      });
    }
  }, []);

  /* ==========================================================
     SEEK
  ========================================================== */

  const seekBy = useCallback(
    (seconds) => {
      const video = videoRef.current;

      if (!video) return;

      const max =
        Number.isFinite(video.duration)
          ? video.duration
          : Infinity;

      video.currentTime = Math.max(
        0,
        Math.min(
          max,
          video.currentTime + seconds
        )
      );
    },
    []
  );

  const seekFromPointer = useCallback(
    (clientX) => {
      const bar =
        progressRef.current;

      const video =
        videoRef.current;

      if (
        !bar ||
        !video ||
        !Number.isFinite(
          video.duration
        ) ||
        video.duration <= 0
      ) {
        return;
      }

      const rect =
        bar.getBoundingClientRect();

      const ratio = Math.min(
        1,
        Math.max(
          0,
          (clientX - rect.left) /
            rect.width
        )
      );

      video.currentTime =
        ratio * video.duration;
    },
    []
  );

  const handleProgressPointerDown = (
    event
  ) => {
    event.preventDefault();

    progressRef.current?.setPointerCapture?.(
      event.pointerId
    );

    seekFromPointer(
      event.clientX
    );
  };

  const handleProgressPointerMove = (
    event
  ) => {
    if (event.buttons !== 1) return;

    seekFromPointer(
      event.clientX
    );
  };

  /* ==========================================================
     VOLUME
  ========================================================== */

  const toggleMute = useCallback(() => {
    const video = videoRef.current;

    if (!video) return;

    video.muted = !video.muted;

    setIsMuted(video.muted);
  }, []);

  const handleVolumeChange = (
    event
  ) => {
    const value = Number(
      event.target.value
    );

    const video = videoRef.current;

    if (!video) return;

    video.volume = value;

    setVolume(value);

    if (value === 0) {
      video.muted = true;
      setIsMuted(true);
    } else {
      video.muted = false;
      setIsMuted(false);
    }
  };

  /* ==========================================================
     FULLSCREEN
  ========================================================== */

  const toggleFullscreen = useCallback(() => {
    try {
      if (
        document.fullscreenElement ||
        document.webkitFullscreenElement
      ) {
        const exit =
          document.exitFullscreen ||
          document.webkitExitFullscreen;

        if (exit) {
          exit.call(document);
        }

        return;
      }

      const video = videoRef.current;

      if (
        video?.webkitEnterFullscreen
      ) {
        video.webkitEnterFullscreen();
        return;
      }

      const container =
        containerRef.current;

      if (!container) return;

      const request =
        container.requestFullscreen ||
        container.webkitRequestFullscreen;

      if (request) {
        request.call(container);
      }
    } catch (error) {
      console.warn(
        'Fullscreen failed:',
        error
      );
    }
  }, []);

  /* ==========================================================
     DOUBLE TAP / DOUBLE CLICK
  ========================================================== */

  const handlePlayerTap = useCallback(
    (event) => {
      /*
       * Do not treat buttons/sliders as player
       * double taps.
       */
      if (
        event.target.closest('button') ||
        event.target.closest('input') ||
        event.target.closest(
          '[data-player-control]'
        )
      ) {
        return;
      }

      const container =
        containerRef.current;

      if (!container) return;

      const now = Date.now();

      const rect =
        container.getBoundingClientRect();

      const x =
        event.clientX - rect.left;

      const y =
        event.clientY - rect.top;

      const previous =
        lastTapRef.current;

      const isDoubleTap =
        now - previous.time < 300 &&
        Math.abs(x - previous.x) < 80 &&
        Math.abs(y - previous.y) < 80;

      if (isDoubleTap) {
        const third =
          rect.width / 3;

        if (x < third) {
          seekBy(-10);

          setSeekOverlay('left');

          setTimeout(() => {
            setSeekOverlay(null);
          }, 600);
        } else if (x > third * 2) {
          seekBy(10);

          setSeekOverlay('right');

          setTimeout(() => {
            setSeekOverlay(null);
          }, 600);
        } else {
          if (!liked) {
            setLiked(true);
            setLikes(
              (value) => value + 1
            );
          }

          setHeartBurst(true);

          setTimeout(() => {
            setHeartBurst(false);
          }, 800);
        }

        lastTapRef.current = {
          time: 0,
          x: 0,
          y: 0,
        };

        return;
      }

      lastTapRef.current = {
        time: now,
        x,
        y,
      };

      if (showControls) {
        setShowControls(false);

        clearTimeout(
          controlsTimeoutRef.current
        );
      } else {
        flashControls();
      }
    },
    [
      flashControls,
      liked,
      seekBy,
      showControls,
    ]
  );

  /* ==========================================================
     QUALITY
  ========================================================== */

  const handleSelectQuality =
    useCallback(
      (trackOrAuto) => {
        const api =
          window.__mintzaPlayerApi ||
          null;

        const playerApi =
          api;

        if (!playerApi) return;

        try {
          const player =
            playerApi.vidstackPlayer;

          if (!player) return;

          if (trackOrAuto === 'auto') {
            player.qualities?.autoSelect?.();

            setCurrentQualityLabel(
              'Auto'
            );

            flashQualityBadge('Auto');

            return;
          }

          const height = Number(
            trackOrAuto?.height
          );

          if (!height) return;

          const qualities = Array.from(
            player.qualities || []
          );

          const quality =
            qualities.find(
              (item) =>
                Number(item.height) ===
                height
            );

          if (!quality) return;

          quality.selected = true;

          const label = `${height}p`;

          setCurrentQualityLabel(label);

          flashQualityBadge(label);
        } catch (error) {
          console.warn(
            'Quality selection failed:',
            error
          );
        }
      },
      [flashQualityBadge]
    );

  /*
   * Keep the player API in a normal ref too.
   *
   * This avoids React state updates for every player
   * interaction.
   */
  const playerApiRef = useRef(null);

  const selectQuality = useCallback(
    (trackOrAuto) => {
      const api =
        playerApiRef.current;

      if (!api?.vidstackPlayer) {
        return;
      }

      try {
        const player =
          api.vidstackPlayer;

        if (trackOrAuto === 'auto') {
          player.qualities?.autoSelect?.();

          setCurrentQualityLabel(
            'Auto'
          );

          flashQualityBadge('Auto');

          return;
        }

        const height = Number(
          trackOrAuto?.height
        );

        const quality =
          Array.from(
            player.qualities || []
          ).find(
            (item) =>
              Number(item.height) ===
              height
          );

        if (!quality) return;

        quality.selected = true;

        const label = `${height}p`;

        setCurrentQualityLabel(label);

        flashQualityBadge(label);
      } catch (error) {
        console.warn(
          '[Watch] Quality selection failed:',
          error
        );
      }
    },
    [flashQualityBadge]
  );

  /* ==========================================================
     SPEED
  ========================================================== */

  const handleSelectSpeed =
    useCallback((speed) => {
      const video =
        videoRef.current;

      if (!video) return;

      video.playbackRate = speed;

      setCurrentSpeed(speed);
    }, []);

  /* ==========================================================
     REACTIONS
  ========================================================== */

  const handleLike = async () => {
    if (!currentVideo) return;

    const nextLiked = !liked;

    if (nextLiked) {
      setLiked(true);

      setLikes(
        (value) => value + 1
      );

      if (disliked) {
        setDisliked(false);

        setDislikes(
          (value) =>
            Math.max(0, value - 1)
        );
      }
    } else {
      setLiked(false);

      setLikes(
        (value) =>
          Math.max(0, value - 1)
      );
    }

    try {
      await fetch(
        `${BACKEND}/api/videos/${currentVideo.id}/react`,
        {
          method: 'POST',
          headers: authHeaders(),
          credentials: 'include',
          body: JSON.stringify({
            reaction: nextLiked
              ? 'like'
              : 'none',
          }),
        }
      );
    } catch {
      // Keep optimistic UI.
    }
  };

  const handleDislike = async () => {
    if (!currentVideo) return;

    const nextDisliked = !disliked;

    if (nextDisliked) {
      setDisliked(true);

      setDislikes(
        (value) => value + 1
      );

      if (liked) {
        setLiked(false);

        setLikes(
          (value) =>
            Math.max(0, value - 1)
        );
      }
    } else {
      setDisliked(false);

      setDislikes(
        (value) =>
          Math.max(0, value - 1)
      );
    }

    try {
      await fetch(
        `${BACKEND}/api/videos/${currentVideo.id}/react`,
        {
          method: 'POST',
          headers: authHeaders(),
          credentials: 'include',
          body: JSON.stringify({
            reaction: nextDisliked
              ? 'dislike'
              : 'none',
          }),
        }
      );
    } catch {
      // Keep optimistic UI.
    }
  };

  /* ==========================================================
     SAVE / SUBSCRIBE
  ========================================================== */

  const handleSubscribe = () => {
    setSubscribed(
      (value) => !value
    );
  };

  const handleSave = () => {
    const next = !saved;

    setSaved(next);

    setToast(
      next
        ? 'Saved to Watch later'
        : 'Removed from Saved'
    );
  };

  /* ==========================================================
     KEYBOARD SHORTCUTS
  ========================================================== */

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target =
        event.target;

      if (
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      ) {
        return;
      }

      switch (
        event.key.toLowerCase()
      ) {
        case ' ':
        case 'k':
          event.preventDefault();
          togglePlay();
          break;

        case 'arrowleft':
          event.preventDefault();
          seekBy(-5);
          break;

        case 'arrowright':
          event.preventDefault();
          seekBy(5);
          break;

        case 'j':
          event.preventDefault();
          seekBy(-10);
          break;

        case 'l':
          event.preventDefault();
          seekBy(10);
          break;

        case 'm':
          event.preventDefault();
          toggleMute();
          break;

        case 'f':
          event.preventDefault();
          toggleFullscreen();
          break;

        case 'escape':
          setShowSettings(false);
          setShowMore(false);
          setShowShare(false);
          break;

        default:
          break;
      }
    };

    window.addEventListener(
      'keydown',
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        'keydown',
        handleKeyDown
      );
    };
  }, [
    seekBy,
    toggleFullscreen,
    toggleMute,
    togglePlay,
  ]);

  /* ==========================================================
     MINI PLAYER
  ========================================================== */

  const hideMini = () => {
    setIsMiniPlayer(false);
    setScrollMini(false);
  };

  const expandMini = () => {
    setIsMiniPlayer(false);
    setScrollMini(false);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  /* ==========================================================
     LOADING
  ========================================================== */

  if (
    videoLoading &&
    !currentVideo
  ) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center">
        <div className="w-10 h-10 border-[3px] border-[#303030] border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!currentVideo) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center">
        <div className="text-center px-4">
          <p className="text-[#aaa] text-lg mb-4">
            Video not found or unavailable.
          </p>

          <button
            onClick={() => navigate('/')}
            className="px-6 py-2.5 bg-[#3ea6ff] text-[#0f0f0f] rounded-full font-medium hover:bg-[#65b8ff]"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const activeVideo =
    mapVideo(currentVideo);

  const progress =
    duration > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (currentTime / duration) * 100
          )
        )
      : 0;

  const hasNoVideoUrl =
    !activeVideo?.rawSrc;

  /* ==========================================================
     RENDER
  ========================================================== */

  return (
    <div
      className={`bg-[#0f0f0f] min-h-screen text-[#f1f1f1] ${
        theaterMode
          ? ''
          : 'max-w-[1800px] mx-auto'
      }`}
    >
      {/* ======================================================
          HEADER
      ====================================================== */}

      <header className="flex items-center gap-3 px-4 py-3 sticky top-0 bg-[#0f0f0f] z-[100] lg:static lg:bg-transparent">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-[#272727] rounded-full transition"
          aria-label="Go back"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </button>

        <div
          className="flex items-center gap-2 cursor-pointer"
          onClick={() => navigate('/')}
        >
          <HomeIcon className="w-6 h-6 text-red-600" />

          <span className="text-lg font-bold tracking-tight">
            MintZa
          </span>
        </div>
      </header>

      {/* ======================================================
          CONTENT
      ====================================================== */}

      <div
        className={`flex flex-col lg:flex-row gap-6 ${
          theaterMode
            ? ''
            : 'px-4 lg:px-6'
        }`}
      >
        {/* ====================================================
            MAIN COLUMN
        ==================================================== */}

        <div
          className={`flex-1 min-w-0 ${
            theaterMode ? 'w-full' : ''
          }`}
        >
          {/* ==================================================
              PLAYER
          ================================================== */}

          <div
            ref={containerRef}
            className={`relative bg-black w-full overflow-hidden group select-none ${
              showMiniPlayer &&
              isMobile
                ? 'h-0 opacity-0 pointer-events-none'
                : 'aspect-video'
            } transition-all duration-300`}
          >
            {!hasNoVideoUrl && (
              <VidstackPlayer
                key={activeVideo.src}
                src={activeVideo.src}
                rawSrc={activeVideo.rawSrc}
                isHls={activeVideo.isHls}
                poster={activeVideo.thumbnail}
                subtitles={
                  activeVideo.subtitles ||
                  []
                }
                autoplay={!showVideoAd}
                onContainerInteract={
                  handlePlayerTap
                }
                onContainerMouseMove={
                  flashControls
                }
                onPlayerReady={(api) => {
                  videoRef.current =
                    api.videoEl;

                  playerApiRef.current =
                    api;

                  // Compatibility for anything else
                  // in this page that needs the API.
                  window.__mintzaPlayerApi =
                    api;

                  setIsNativeVideo(
                    Boolean(api.isNative)
                  );

                  setVideoError(false);
                  setIsBuffering(false);

                  try {
                    const available =
                      api.shakaPlayer?.getVariantTracks?.() ||
                      [];

                    setTracks(
                      available.filter(
                        (track) =>
                          track?.height
                      )
                    );
                  } catch {
                    setTracks([]);
                  }

                  if (api.videoEl) {
                    api.videoEl.volume =
                      volume;

                    api.videoEl.muted =
                      isMuted;

                    api.videoEl.playbackRate =
                      currentSpeed;
                  }
                }}
                onLoadedMetadata={() => {
                  const video =
                    videoRef.current;

                  if (!video) return;

                  if (
                    Number.isFinite(
                      video.duration
                    )
                  ) {
                    setDuration(
                      video.duration
                    );
                  }

                  video.volume =
                    volume;

                  video.muted =
                    isMuted;

                  video.playbackRate =
                    currentSpeed;
                }}
                onTimeUpdate={() => {
                  const video =
                    videoRef.current;

                  if (!video) return;

                  setCurrentTime(
                    video.currentTime
                  );
                }}
                onProgress={() => {
                  const video =
                    videoRef.current;

                  if (
                    !video ||
                    !Number.isFinite(
                      video.duration
                    ) ||
                    video.duration <= 0
                  ) {
                    return;
                  }

                  try {
                    if (
                      video.buffered &&
                      video.buffered.length
                    ) {
                      const end =
                        video.buffered.end(
                          video.buffered
                            .length - 1
                        );

                      setBuffered(
                        Math.min(
                          100,
                          Math.max(
                            0,
                            (end /
                              video.duration) *
                              100
                          )
                        )
                      );
                    }
                  } catch {
                    // Ignore.
                  }
                }}
                onPlay={() => {
                  setIsPlaying(true);
                  setIsBuffering(false);
                }}
                onPause={() => {
                  setIsPlaying(false);
                }}
                onPlaying={() => {
                  setIsPlaying(true);
                  setIsBuffering(false);
                }}
                onWaiting={() => {
                  setIsBuffering(true);
                }}
                onCanPlay={() => {
                  setIsBuffering(false);
                }}
                onEnded={() => {
                  setIsPlaying(false);
                  setIsBuffering(false);
                }}
                onQualityChange={(
                  qualities
                ) => {
                  setTracks(
                    (qualities || []).filter(
                      (quality) =>
                        quality?.height
                    )
                  );
                }}
                onError={(error) => {
                  if (
                    errorShownRef.current
                  ) {
                    return;
                  }

                  errorShownRef.current =
                    true;

                  const code =
                    error?.code ??
                    error?.mediaError?.code;

                  let message =
                    'Failed to load video.';

                  if (code === 1) {
                    message =
                      'Loading aborted.';
                  } else if (
                    code === 2
                  ) {
                    message =
                      'Network error while loading video.';
                  } else if (
                    code === 3
                  ) {
                    message =
                      'Decoding error — the video may be corrupted.';
                  } else if (
                    code === 4
                  ) {
                    message =
                      'Video format not supported or the file could not be loaded.';
                  }

                  console.error(
                    '[Watch] Video playback error:',
                    error
                  );

                  setIsBuffering(false);
                  setVideoError(true);
                  setErrorMsg(message);
                }}
              />
            )}

                        {showVideoAd && currentVideoAd && (
              <div className="absolute inset-0 z-[90] flex flex-col items-center justify-center bg-black">
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">
                    Sponsored
                  </span>

                  <span className="text-xs text-white">
                    {videoAdSkippable
                      ? "You can skip this ad"
                      : `Skip in ${videoAdCountdown}s`}
                  </span>
                </div>

                <video
  ref={videoAdRef}
  src={currentVideoAd.mediaUrl}
  className="relative z-0 w-full h-full object-contain"
  autoPlay
  muted
  playsInline
  webkit-playsinline="true"
  preload="auto"
  onEnded={closeVideoAd}
  onCanPlay={(e) => {
    e.currentTarget.play().catch((err) => {
      console.error("Advert autoplay failed:", err);
    });
  }}
onTimeUpdate={(e) => {
  const skipAfter =
    Number(currentVideoAd.skipAfterSeconds) || 5;

  const remaining = Math.max(
    0,
    Math.ceil(skipAfter - e.currentTarget.currentTime)
  );

  setVideoAdCountdown(remaining);

  if (remaining === 0) {
    setVideoAdSkippable(true);
  }
}}
                />

                {currentVideoAd.ctaLink && (
  <button
    onClick={() => {
      window.open(
        currentVideoAd.ctaLink,
        "_blank",
        "noopener,noreferrer"
      );

      const token = localStorage.getItem("mintza_token");

      if (token) {
        fetch(`${BACKEND}/api/ads/click`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            adId: currentVideoAd.id,
            placement: "video_player"
          })
        }).catch((err) => {
          console.error("Advert click tracking failed:", err);
        });
      }
    }}
    className="absolute z-[110] bottom-6 left-6 rounded-lg bg-white px-6 py-3 font-bold text-black shadow-xl"
  >
    {currentVideoAd.ctaText || "Learn More"}
  </button>
)}

                {videoAdSkippable && (
                  <button
                    onClick={closeVideoAd}
                    className="absolute z-[110] bottom-6 right-6 rounded-lg bg-white px-6 py-4 font-bold text-black shadow-xl cursor-pointer pointer-events-auto"
                  >
                    Skip Ad
                  </button>
                )}
              </div>
            )}

            {/* ==================================================
                ERROR
            ================================================== */}

            {videoError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/95 z-[80] text-center px-4">
                <ExclamationTriangleIcon className="w-16 h-16 text-yellow-500 mb-4" />

                <p className="text-white text-lg font-medium mb-2">
                  Video Unavailable
                </p>

                <p className="text-gray-400 text-sm mb-5 max-w-sm">
                  {hasNoVideoUrl
                    ? 'This video has no source file.'
                    : errorMsg}
                </p>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      errorShownRef.current =
                        false;

                      setVideoError(false);
                      setErrorMsg('');

                      loadVideoById(
                        routeId
                      );
                    }}
                    className="px-6 py-2.5 bg-[#3ea6ff] text-[#0f0f0f] rounded-full font-medium hover:bg-[#65b8ff]"
                  >
                    Retry
                  </button>

                  <button
                    onClick={() =>
                      navigate('/')
                    }
                    className="px-6 py-2.5 bg-[#272727] text-white rounded-full font-medium hover:bg-[#3a3a3a]"
                  >
                    Go Home
                  </button>
                </div>
              </div>
            )}

            {/* ==================================================
                BUFFERING
            ================================================== */}

            {isBuffering &&
              !videoError && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[50]">
                  <div className="w-12 h-12 border-[3px] border-white/20 border-t-white rounded-full animate-spin" />
                </div>
              )}

            {/* ==================================================
                PAUSED ICON
            ================================================== */}

            {!isPlaying &&
              !isBuffering &&
              !videoError && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[40]">
                  <div className="bg-black/50 p-4 rounded-full backdrop-blur-sm">
                    <PlayIcon className="w-14 h-14 text-white ml-1" />
                  </div>
                </div>
              )}

            <SeekOverlay
              direction={seekOverlay}
              visible={Boolean(
                seekOverlay
              )}
            />

            <HeartBurst
              visible={heartBurst}
            />

            <QualityBadge
              label={qualityBadgeLabel}
              visible={
                qualityBadgeVisible
              }
            />

            {showStats && (
              <StatsPanel
                videoEl={videoRef.current}
                isNativeVideo={
                  isNativeVideo
                }
              />
            )}

            {/* ==================================================
                CUSTOM CONTROLS
            ================================================== */}

            {!videoError && (
              <div
                data-player-control
                className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent pt-20 pb-2.5 px-3 transition-opacity duration-200 z-[90] ${
                  showControls
                    ? 'opacity-100'
                    : 'opacity-0 pointer-events-none'
                }`}
                onClick={(event) =>
                  event.stopPropagation()
                }
              >
                {/* ==============================
                    PROGRESS
                ============================== */}

                <div
                  ref={progressRef}
                  data-player-control
                  className="relative w-full h-1 bg-white/25 rounded-full cursor-pointer hover:h-[5px] transition-all mb-2.5 touch-none"
                  onPointerDown={
                    handleProgressPointerDown
                  }
                  onPointerMove={
                    handleProgressPointerMove
                  }
                >
                  {/* Buffered */}
                  <div
                    className="absolute inset-y-0 left-0 bg-white/35 rounded-full"
                    style={{
                      width: `${buffered}%`,
                    }}
                  />

                  {/* Played */}
                  <div
                    className="absolute inset-y-0 left-0 bg-red-600 rounded-full"
                    style={{
                      width: `${progress}%`,
                    }}
                  >
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-red-600 rounded-full opacity-0 group-hover:opacity-100 shadow" />
                  </div>
                </div>

                {/* ==============================
                    BUTTON ROW
                ============================== */}

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 sm:gap-2">
                    {/* Play */}
                    <button
                      data-player-control
                      onClick={
                        togglePlay
                      }
                      className="p-1.5 hover:bg-white/10 rounded-full transition"
                      aria-label={
                        isPlaying
                          ? 'Pause'
                          : 'Play'
                      }
                    >
                      {isPlaying ? (
                        <PauseIcon className="w-5 h-5" />
                      ) : (
                        <PlayIcon className="w-5 h-5" />
                      )}
                    </button>

                    {/* Back 10 */}
                    <button
                      data-player-control
                      onClick={() =>
                        seekBy(-10)
                      }
                      className="p-1.5 hover:bg-white/10 rounded-full transition hidden sm:block"
                      aria-label="Back 10 seconds"
                    >
                      <BackwardIcon className="w-5 h-5" />
                    </button>

                    {/* Forward 10 */}
                    <button
                      data-player-control
                      onClick={() =>
                        seekBy(10)
                      }
                      className="p-1.5 hover:bg-white/10 rounded-full transition hidden sm:block"
                      aria-label="Forward 10 seconds"
                    >
                      <ForwardIcon className="w-5 h-5" />
                    </button>

                    {/* Volume */}
                    <div
                      data-player-control
                      className="flex items-center group/volume"
                    >
                      <button
                        data-player-control
                        onClick={
                          toggleMute
                        }
                        className="p-1.5 hover:bg-white/10 rounded-full transition"
                        aria-label={
                          isMuted
                            ? 'Unmute'
                            : 'Mute'
                        }
                      >
                        {isMuted ||
                        volume === 0 ? (
                          <SpeakerXMarkIcon className="w-5 h-5" />
                        ) : (
                          <SpeakerWaveIcon className="w-5 h-5" />
                        )}
                      </button>

                      <input
                        data-player-control
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={
                          isMuted
                            ? 0
                            : volume
                        }
                        onChange={
                          handleVolumeChange
                        }
                        className="w-0 group-hover/volume:w-[72px] transition-all duration-200 overflow-hidden accent-white h-1 cursor-pointer appearance-none bg-white/30 rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full"
                      />
                    </div>

                    {/* Time */}
                    <div className="flex items-center gap-1.5 ml-1">
                      <span className="text-[13px] text-white/90 font-medium tabular-nums">
                        {formatTime(
                          currentTime
                        )}
                      </span>

                      <span className="text-[13px] text-white/50">
                        /
                      </span>

                      <span className="text-[13px] text-white/50 tabular-nums">
                        {formatTime(
                          duration
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Right controls */}
                  <div className="flex items-center gap-0.5 sm:gap-1">
                    {/* Theater */}
                    <button
                      data-player-control
                      onClick={() =>
                        setTheaterMode(
                          (value) =>
                            !value
                        )
                      }
                      className="p-1.5 hover:bg-white/10 rounded-full transition hidden md:block"
                      aria-label="Theater mode"
                    >
                      <RectangleStackIcon className="w-5 h-5" />
                    </button>

                    {/* Mini player */}
                    <button
                      data-player-control
                      onClick={() =>
                        setIsMiniPlayer(
                          (value) =>
                            !value
                        )
                      }
                      className="p-1.5 hover:bg-white/10 rounded-full transition hidden sm:block"
                      aria-label="Mini player"
                    >
                      <RectangleStackIcon className="w-5 h-5" />
                    </button>

                    {/* Settings */}
                    <button
                      data-player-control
                      onClick={() =>
                        setShowSettings(
                          true
                        )
                      }
                      className="p-1.5 hover:bg-white/10 rounded-full transition"
                      aria-label="Settings"
                    >
                      <Cog6ToothIcon className="w-5 h-5" />
                    </button>

                    {/* Fullscreen */}
                    <button
                      data-player-control
                      onClick={
                        toggleFullscreen
                      }
                      className="p-1.5 hover:bg-white/10 rounded-full transition"
                      aria-label="Fullscreen"
                    >
                      <ArrowsPointingOutIcon className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sentinel */}
          <div
            ref={scrollSentinelRef}
            className="h-px"
          />

          {/* ==================================================
              TITLE
          ================================================== */}

          <div className="mt-3">
            <h1 className="text-xl font-bold leading-tight">
              {activeVideo.title}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
              {/* Channel */}
              <div className="flex items-center gap-3">
                <img
                  src={
                    activeVideo.channelAvatar ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      activeVideo.channelName
                    )}&background=717171&color=f1f1f1&size=80`
                  }
                  className="w-10 h-10 rounded-full"
                  alt=""
                />

                <div>
                  <p className="text-sm font-medium">
                    {
                      activeVideo.channelName
                    }
                  </p>

                  <p className="text-xs text-[#aaa]">
                    {formatNumber(
                      activeVideo.channelSubscribers
                    )}{' '}
                    subscribers
                  </p>
                </div>

                <button
                  onClick={
                    handleSubscribe
                  }
                  className={`ml-2 px-4 py-2 rounded-full text-sm font-medium transition ${
                    subscribed
                      ? 'bg-[#272727] hover:bg-[#3a3a3a] text-[#f1f1f1]'
                      : 'bg-white text-[#0f0f0f] hover:bg-gray-200'
                  }`}
                >
                  {subscribed
                    ? 'Subscribed'
                    : 'Subscribe'}
                </button>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Like / Dislike */}
                <div className="flex items-center bg-[#272727] rounded-full overflow-hidden">
                  <button
                    onClick={
                      handleLike
                    }
                    className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition ${
                      liked
                        ? 'text-[#3ea6ff]'
                        : 'hover:bg-[#3a3a3a]'
                    }`}
                  >
                    <HeartIcon className="w-5 h-5" />

                    {formatNumber(likes)}
                  </button>

                  <div className="w-px h-6 bg-[#404040]" />

                  <button
                    onClick={
                      handleDislike
                    }
                    className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition ${
                      disliked
                        ? 'text-[#3ea6ff]'
                        : 'hover:bg-[#3a3a3a]'
                    }`}
                  >
                    <HandThumbDownIcon className="w-5 h-5" />

                    {formatNumber(
                      dislikes
                    )}
                  </button>
                </div>

                {/* Share */}
                <button
                  onClick={() =>
                    setShowShare(
                      true
                    )
                  }
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#272727] hover:bg-[#3a3a3a] rounded-full text-sm font-medium transition"
                >
                  <ShareIcon className="w-5 h-5" />

                  Share
                </button>

                {/* More */}
                <button
                  onClick={() =>
                    setShowMore(true)
                  }
                  className="p-2 bg-[#272727] hover:bg-[#3a3a3a] rounded-full transition"
                  aria-label="More"
                >
                  <EllipsisHorizontalIcon className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Description */}
          <DescriptionBox
            video={activeVideo}
          />

          {/* Comments */}
          <CommentSection
            videoId={activeVideo.id}
            user={user}
          />
        </div>

        {/* ====================================================
            SIDEBAR
        ==================================================== */}

        <div
          className={`lg:w-[402px] flex-shrink-0 ${
            theaterMode
              ? 'hidden'
              : ''
          }`}
        >
          <RecommendedSidebar
            videos={videos}
            currentId={activeVideo.id}
            onLoad={loadVideoById}
            onNavigate={navigate}
          />
        </div>
      </div>

      {/* ======================================================
          MINI PLAYER
      ====================================================== */}

      {showMiniPlayer && (
        <MiniPlayer
          video={activeVideo}
          currentTime={currentTime}
          isMuted={isMuted}
          onClose={hideMini}
          onExpand={expandMini}
        />
      )}

      {/* ======================================================
          MODALS
      ====================================================== */}

      {showShare && (
        <ShareModal
          video={activeVideo}
          onClose={() =>
            setShowShare(false)
          }
        />
      )}

      {showMore && (
        <MoreMenu
          onClose={() =>
            setShowMore(false)
          }
          onToast={setToast}
          onSave={handleSave}
        />
      )}

      {showSettings && (
        <SettingsMenu
          tracks={tracks}
          currentQuality={
            currentQualityLabel
          }
          currentSpeed={currentSpeed}
          showStats={showStats}
          isNativeVideo={
            isNativeVideo
          }
          onClose={() =>
            setShowSettings(false)
          }
          onSelectQuality={
            selectQuality
          }
          onSelectSpeed={
            handleSelectSpeed
          }
          onToggleStats={() =>
            setShowStats(
              (value) => !value
            )
          }
        />
      )}

      <Toast
        message={toast}
        onDone={() =>
          setToast(null)
        }
      />
    </div>
  );
}
