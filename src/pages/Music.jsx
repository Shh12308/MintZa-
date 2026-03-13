import React, { useState, useRef, useEffect, useCallback } from 'react';

// Types
interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  year: number;
  genre: string;
  mood: string;
  duration: number;
  cover: string;
  plays: number;
  likes: number;
  dateAdded: string;
}

interface Playlist {
  id: string;
  name: string;
  tracks: Track[];
}

// Sample Data
const sampleTracks: Track[] = [
  {
    id: '1',
    title: 'Midnight Dreams',
    artist: 'Luna Echo',
    album: 'Celestial',
    year: 2024,
    genre: 'electronic',
    mood: 'relaxed',
    duration: 245,
    cover: 'https://picsum.photos/seed/track1/300/300.jpg',
    plays: 125000,
    likes: 8500,
    dateAdded: '2024-01-15'
  },
  {
    id: '2',
    title: 'Golden Hour',
    artist: 'The Sunsets',
    album: 'Horizons',
    year: 2023,
    genre: 'pop',
    mood: 'happy',
    duration: 198,
    cover: 'https://picsum.photos/seed/track2/300/300.jpg',
    plays: 89000,
    likes: 6200,
    dateAdded: '2024-02-20'
  },
  {
    id: '3',
    title: 'Electric Pulse',
    artist: 'Neon Waves',
    album: 'Synthesis',
    year: 2024,
    genre: 'electronic',
    mood: 'energetic',
    duration: 312,
    cover: 'https://picsum.photos/seed/track3/300/300.jpg',
    plays: 156000,
    likes: 9800,
    dateAdded: '2024-03-10'
  },
  {
    id: '4',
    title: 'Acoustic Sessions',
    artist: 'River Stone',
    album: 'Unplugged',
    year: 2022,
    genre: 'folk',
    mood: 'relaxed',
    duration: 267,
    cover: 'https://picsum.photos/seed/track4/300/300.jpg',
    plays: 67000,
    likes: 4500,
    dateAdded: '2024-01-05'
  },
  {
    id: '5',
    title: 'City Lights',
    artist: 'Urban Jazz',
    album: 'Metropolis',
    year: 2023,
    genre: 'jazz',
    mood: 'focused',
    duration: 289,
    cover: 'https://picsum.photos/seed/track5/300/300.jpg',
    plays: 92000,
    likes: 7100,
    dateAdded: '2024-02-14'
  },
  {
    id: '6',
    title: 'Summer Breeze',
    artist: 'Coastal Vibes',
    album: 'Beach Days',
    year: 2024,
    genre: 'pop',
    mood: 'happy',
    duration: 224,
    cover: 'https://picsum.photos/seed/track6/300/300.jpg',
    plays: 178000,
    likes: 11200,
    dateAdded: '2024-03-25'
  },
  {
    id: '7',
    title: 'Dark Matter',
    artist: 'Cosmic Drift',
    album: 'Space Odyssey',
    year: 2023,
    genre: 'electronic',
    mood: 'dark',
    duration: 356,
    cover: 'https://picsum.photos/seed/track7/300/300.jpg',
    plays: 103000,
    likes: 8900,
    dateAdded: '2024-01-28'
  },
  {
    id: '8',
    title: 'Morning Coffee',
    artist: 'Jazz Trio',
    album: 'Café Sessions',
    year: 2022,
    genre: 'jazz',
    mood: 'relaxed',
    duration: 194,
    cover: 'https://picsum.photos/seed/track8/300/300.jpg',
    plays: 76000,
    likes: 5300,
    dateAdded: '2024-02-08'
  }
];

// Icon Components
const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const FilterIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
  </svg>
);

const SortIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
  </svg>
);

const ListIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

const GridIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
  </svg>
);

const SettingsIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const FullscreenIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
  </svg>
);

const MinimizeIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
  </svg>
);

const HeartOutlineIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const HeartFilledIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
  </svg>
);

const AddIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

const MoreIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
  </svg>
);

const PlayIcon = () => (
  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
    <path d="M8 5v14l11-7z"/>
  </svg>
);

const PauseIcon = () => (
  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
    <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
  </svg>
);

const PrevIcon = () => (
  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
    <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
  </svg>
);

const NextIcon = () => (
  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
    <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
  </svg>
);

const ShuffleOffIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const ShuffleOnIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z"/>
  </svg>
);

const RepeatIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const RepeatAllIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>
  </svg>
);

const RepeatOneIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z"/>
  </svg>
);

const MuteIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>
  </svg>
);

const LowVolumeIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z"/>
  </svg>
);

const HighVolumeIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
  </svg>
);

const QueueIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
  </svg>
);

const LyricsIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

const EqualizerIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
  </svg>
);

const VisualizerIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);

const PlaylistIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
  </svg>
);

const ShareIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m9.032 4.026a9.001 9.001 0 01-7.432 0m9.032-4.026A9.001 9.001 0 0112 3c-4.474 0-8.268 3.12-9.032 7.326m0 0A9.001 9.001 0 0012 21c4.474 0 8.268-3.12 9.032-7.326" />
  </svg>
);

const DownloadIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
  </svg>
);

const XIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

// Helper Functions
const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const MusicPlayer: React.FC = () => {
  // State
  const [tracks, setTracks] = useState<Track[]>(sampleTracks);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(-1);
  const [playing, setPlaying] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.7);
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [repeat, setRepeat] = useState<'none' | 'all' | 'one'>('none');
  const [queue, setQueue] = useState<Track[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [showFilter, setShowFilter] = useState<boolean>(false);
  const [showSort, setShowSort] = useState<boolean>(false);
  const [showFull, setShowFull] = useState<boolean>(false);
  const [showQueue, setShowQueue] = useState<boolean>(false);
  const [showLyrics, setShowLyrics] = useState<boolean>(false);
  const [showEqualizer, setShowEqualizer] = useState<boolean>(false);
  const [showVisualizer, setShowVisualizer] = useState<boolean>(false);
  const [showPlaylist, setShowPlaylist] = useState<boolean>(false);
  const [showShare, setShowShare] = useState<boolean>(false);
  const [showDownload, setShowDownload] = useState<boolean>(false);
  const [showMore, setShowMore] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterGenre, setFilterGenre] = useState<string>('all');
  const [filterMood, setFilterMood] = useState<string>('all');
  const [filterDuration, setFilterDuration] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('title');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [groupBy, setGroupBy] = useState<string>('none');
  const [arrangeBy, setArrangeBy] = useState<string>('manual');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [gridColumns, setGridColumns] = useState<number>(3);
  const [imageSize, setImageSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [textSize, setTextSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [equalizerPreset, setEqualizerPreset] = useState<string>('flat');
  const [customEQ, setCustomEQ] = useState<{ [key: string]: number }>({
    '60': 0,
    '230': 0,
    '910': 0,
    '4k': 0,
    '14k': 0
  });

  // Refs
  const audioRef = useRef<HTMLAudioElement>(null);
  const progressBarRef = useRef<HTMLInputElement>(null);
  const volumeBarRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const animationRef = useRef<number>();

  // Filter tracks
  const filterTracks = useCallback((tracks: Track[]): Track[] => {
    let filtered = [...tracks];
    
    if (searchQuery) {
      filtered = filtered.filter(track => 
        track.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        track.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
        track.album.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    if (filterGenre !== 'all') {
      filtered = filtered.filter(track => track.genre === filterGenre);
    }
    
    if (filterMood !== 'all') {
      filtered = filtered.filter(track => track.mood === filterMood);
    }
    
    if (filterDuration !== 'all') {
      filtered = filtered.filter(track => {
        if (filterDuration === 'short') return track.duration < 180;
        if (filterDuration === 'medium') return track.duration >= 180 && track.duration <= 360;
        if (filterDuration === 'long') return track.duration > 360;
        return true;
      });
    }
    
    if (filterYear !== 'all') {
      filtered = filtered.filter(track => track.year.toString() === filterYear);
    }
    
    return filtered;
  }, [searchQuery, filterGenre, filterMood, filterDuration, filterYear]);

  // Sort tracks
  const sortTracks = useCallback((tracks: Track[]): Track[] => {
    const sorted = [...tracks];
    
    sorted.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'artist':
          comparison = a.artist.localeCompare(b.artist);
          break;
        case 'album':
          comparison = a.album.localeCompare(b.album);
          break;
        case 'year':
          comparison = a.year - b.year;
          break;
        case 'duration':
          comparison = a.duration - b.duration;
          break;
        case 'plays':
          comparison = a.plays - b.plays;
          break;
        case 'likes':
          comparison = a.likes - b.likes;
          break;
        case 'dateAdded':
          comparison = new Date(a.dateAdded).getTime() - new Date(b.dateAdded).getTime();
          break;
        default:
          comparison = 0;
      }
      
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    
    return sorted;
  }, [sortBy, sortOrder]);

  // Group tracks
  const groupTracks = useCallback((tracks: Track[]): Track[] | { [key: string]: Track[] } => {
    if (groupBy === 'none') return tracks;
    
    const grouped: { [key: string]: Track[] } = {};
    
    tracks.forEach(track => {
      let key = '';
      
      switch (groupBy) {
        case 'artist':
          key = track.artist;
          break;
        case 'album':
          key = track.album;
          break;
        case 'genre':
          key = track.genre;
          break;
        case 'year':
          key = track.year.toString();
          break;
        default:
          key = 'default';
      }
      
      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(track);
    });
    
    return grouped;
  }, [groupBy]);

  // Get sorted and filtered tracks
  const getSortedTracks = useCallback(() => {
    const filtered = filterTracks(tracks);
    const sorted = sortTracks(filtered);
    return groupTracks(sorted);
  }, [tracks, filterTracks, sortTracks, groupTracks]);

  const sortedTracks = getSortedTracks();

  // Audio controls
  const togglePlay = useCallback(() => {
    if (!audioRef.current || !currentTrack) return;
    
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setPlaying(!playing);
  }, [playing, currentTrack]);

  const handleTrackSelect = useCallback((track: Track, index: number) => {
    setCurrentTrack(track);
    setCurrentTrackIndex(index);
    setPlaying(true);
    
    if (audioRef.current) {
      audioRef.current.src = `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${track.id}.mp3`;
      audioRef.current.play();
    }
  }, []);

  const nextTrack = useCallback(() => {
    if (shuffle) {
      const randomIndex = Math.floor(Math.random() * tracks.length);
      handleTrackSelect(tracks[randomIndex], randomIndex);
    } else if (currentTrackIndex < tracks.length - 1) {
      handleTrackSelect(tracks[currentTrackIndex + 1], currentTrackIndex + 1);
    } else if (repeat === 'all') {
      handleTrackSelect(tracks[0], 0);
    }
  }, [shuffle, currentTrackIndex, tracks, repeat, handleTrackSelect]);

  const prevTrack = useCallback(() => {
    if (currentTrackIndex > 0) {
      handleTrackSelect(tracks[currentTrackIndex - 1], currentTrackIndex - 1);
    } else if (repeat === 'all') {
      handleTrackSelect(tracks[tracks.length - 1], tracks.length - 1);
    }
  }, [currentTrackIndex, tracks, repeat, handleTrackSelect]);

  const seek = useCallback((time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setProgress(time);
    }
  }, []);

  const changeVolume = useCallback((vol: number) => {
    if (audioRef.current) {
      audioRef.current.volume = vol;
      setVolume(vol);
    }
  }, []);

  // Queue management
  const addToQueue = useCallback((track: Track) => {
    setQueue(prev => [...prev, track]);
  }, []);

  const removeFromQueue = useCallback((index: number) => {
    setQueue(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearQueue = useCallback(() => {
    setQueue([]);
  }, []);

  // Favorites management
  const addToFavorites = useCallback((trackId: string) => {
    setFavorites(prev => [...prev, trackId]);
  }, []);

  const removeFromFavorites = useCallback((trackId: string) => {
    setFavorites(prev => prev.filter(id => id !== trackId));
  }, []);

  // Playlist management
  const createPlaylist = useCallback((name: string) => {
    const newPlaylist: Playlist = {
      id: Date.now().toString(),
      name,
      tracks: []
    };
    setPlaylists(prev => [...prev, newPlaylist]);
  }, []);

  const addToPlaylist = useCallback((playlistId: string, track: Track) => {
    setPlaylists(prev => prev.map(playlist => 
      playlist.id === playlistId 
        ? { ...playlist, tracks: [...playlist.tracks, track] }
        : playlist
    ));
  }, []);

  // Visualizer
  const drawVisualizer = useCallback(() => {
    if (!canvasRef.current || !audioRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);
    
    // Simple visualization
    const barCount = 50;
    const barWidth = width / barCount;
    
    for (let i = 0; i < barCount; i++) {
      const barHeight = Math.random() * height * 0.8;
      const hue = (i / barCount) * 360;
      
      ctx.fillStyle = `hsl(${hue}, 70%, 50%)`;
      ctx.fillRect(i * barWidth, height - barHeight, barWidth - 2, barHeight);
    }
    
    if (playing) {
      animationRef.current = requestAnimationFrame(drawVisualizer);
    }
  }, [playing]);

  // Effects
  useEffect(() => {
    if (showVisualizer && playing) {
      drawVisualizer();
    } else if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [showVisualizer, playing, drawVisualizer]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    const updateProgress = () => {
      setProgress(audio.currentTime);
    };
    
    const updateDuration = () => {
      setDuration(audio.duration || 0);
    };
    
    const handleEnded = () => {
      if (repeat === 'one') {
        audio.currentTime = 0;
        audio.play();
      } else if (repeat === 'all' || shuffle) {
        nextTrack();
      } else {
        setPlaying(false);
      }
    };
    
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);
    
    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [repeat, shuffle, nextTrack]);

  // Get grid columns class
  const getGridColsClass = () => {
    switch (gridColumns) {
      case 2: return 'grid-cols-1 sm:grid-cols-2';
      case 3: return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
      case 4: return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';
      case 5: return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5';
      default: return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      {/* Hidden audio element */}
      <audio ref={audioRef} />
      
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-blue-400">Music</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSearch(!showSearch)}
            className="p-2 bg-gray-800 rounded hover:bg-gray-700"
          >
            <SearchIcon />
          </button>
          <button
            onClick={() => setShowFilter(!showFilter)}
            className="p-2 bg-gray-800 rounded hover:bg-gray-700"
          >
            <FilterIcon />
          </button>
          <button
            onClick={() => setShowSort(!showSort)}
            className="p-2 bg-gray-800 rounded hover:bg-gray-700"
          >
            <SortIcon />
          </button>
          <button
            onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
            className="p-2 bg-gray-800 rounded hover:bg-gray-700"
          >
            {viewMode === "grid" ? <ListIcon /> : <GridIcon />}
          </button>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 bg-gray-800 rounded hover:bg-gray-700"
          >
            <SettingsIcon />
          </button>
          <button
            onClick={() => setShowFull(!showFull)}
            className="px-3 py-2 bg-gray-800 rounded hover:bg-gray-700"
          >
            {showFull ? <MinimizeIcon /> : <FullscreenIcon />}
          </button>
        </div>
      </div>

      {/* Search Bar */}
      {showSearch && (
        <div className="mb-6">
          <div className="relative">
            <input
              ref={searchRef}
              type="text"
              placeholder="Search tracks, artists, albums..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 pl-10 bg-gray-800 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="absolute left-3 top-2.5 text-gray-400">
              <SearchIcon />
            </div>
          </div>
        </div>
      )}

      {/* Filter Options */}
      {showFilter && (
        <div className="mb-6 p-4 bg-gray-800 rounded">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Genre</label>
              <select
                value={filterGenre}
                onChange={(e) => setFilterGenre(e.target.value)}
                className="w-full px-3 py-1 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Genres</option>
                <option value="rock">Rock</option>
                <option value="pop">Pop</option>
                <option value="jazz">Jazz</option>
                <option value="classical">Classical</option>
                <option value="electronic">Electronic</option>
                <option value="hip-hop">Hip Hop</option>
                <option value="country">Country</option>
                <option value="r&b">R&B</option>
                <option value="reggae">Reggae</option>
                <option value="folk">Folk</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Mood</label>
              <select
                value={filterMood}
                onChange={(e) => setFilterMood(e.target.value)}
                className="w-full px-3 py-1 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Moods</option>
                <option value="happy">Happy</option>
                <option value="sad">Sad</option>
                <option value="energetic">Energetic</option>
                <option value="relaxed">Relaxed</option>
                <option value="focused">Focused</option>
                <option value="romantic">Romantic</option>
                <option value="dark">Dark</option>
                <option value="uplifting">Uplifting</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Duration</label>
              <select
                value={filterDuration}
                onChange={(e) => setFilterDuration(e.target.value)}
                className="w-full px-3 py-1 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Durations</option>
                <option value="short">Short (&lt; 3 min)</option>
                <option value="medium">Medium (3-6 min)</option>
                <option value="long">Long (&gt; 6 min)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Year</label>
              <select
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                className="w-full px-3 py-1 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Years</option>
                <option value="2024">2024</option>
                <option value="2023">2023</option>
                <option value="2022">2022</option>
                <option value="2021">2021</option>
                <option value="2020">2020</option>
                <option value="2019">2019</option>
                <option value="2018">2018</option>
                <option value="2017">2017</option>
                <option value="2016">2016</option>
                <option value="2015">2015</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Sort Options */}
      {showSort && (
        <div className="mb-6 p-4 bg-gray-800 rounded">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-1 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="title">Title</option>
                <option value="artist">Artist</option>
                <option value="album">Album</option>
                <option value="year">Year</option>
                <option value="duration">Duration</option>
                <option value="plays">Plays</option>
                <option value="likes">Likes</option>
                <option value="dateAdded">Date Added</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Order</label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
                className="w-full px-3 py-1 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Group By</label>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value)}
                className="w-full px-3 py-1 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="none">None</option>
                <option value="artist">Artist</option>
                <option value="album">Album</option>
                <option value="genre">Genre</option>
                <option value="year">Year</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Grid Columns</label>
              <select
                value={gridColumns}
                onChange={(e) => setGridColumns(Number(e.target.value))}
                className="w-full px-3 py-1 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={2}>2 Columns</option>
                <option value={3}>3 Columns</option>
                <option value={4}>4 Columns</option>
                <option value={5}>5 Columns</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Tracks Display */}
      <div className={viewMode === "grid" ? 
        `grid ${getGridColsClass()} gap-4 mb-6` : 
        "space-y-2 mb-6"}>
        {Array.isArray(sortedTracks) ? (
          sortedTracks.map((track, idx) => (
            <div
              key={track.id}
              className={viewMode === "grid" ? 
                "bg-gray-800 p-4 rounded-lg shadow cursor-pointer hover:scale-105 transition transform" :
                "bg-gray-800 p-3 rounded-lg shadow cursor-pointer hover:bg-gray-700 transition flex items-center justify-between"}
              onClick={() => handleTrackSelect(track, idx)}
            >
              {viewMode === "grid" ? (
                <>
                  <img 
                    src={track.cover} 
                    alt={track.title} 
                    className={`w-full object-cover rounded mb-2 ${
                      imageSize === "small" ? "h-32" :
                      imageSize === "medium" ? "h-48" :
                      imageSize === "large" ? "h-64" : "h-48"
                    }`} 
                  />
                  <div className="mt-2">
                    <h3 className={`font-semibold ${
                      textSize === "small" ? "text-sm" :
                      textSize === "medium" ? "text-base" :
                      textSize === "large" ? "text-lg" : "text-base"
                    }`}>{track.title}</h3>
                    <p className="text-sm text-gray-400">{track.artist}</p>
                    <p className="text-xs text-gray-500">{track.album}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-400">{formatTime(track.duration)}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (favorites.includes(track.id)) {
                              removeFromFavorites(track.id);
                            } else {
                              addToFavorites(track.id);
                            }
                          }}
                          className="p-1 hover:bg-gray-700 rounded"
                        >
                          {favorites.includes(track.id) ? <HeartFilledIcon /> : <HeartOutlineIcon />}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            addToQueue(track);
                          }}
                          className="p-1 hover:bg-gray-700 rounded"
                        >
                          <AddIcon />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowMore(!showMore);
                          }}
                          className="p-1 hover:bg-gray-700 rounded"
                        >
                          <MoreIcon />
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    <img 
                      src={track.cover} 
                      alt={track.title} 
                      className="w-12 h-12 object-cover rounded" 
                    />
                    <div>
                      <h3 className="font-semibold">{track.title}</h3>
                      <p className="text-sm text-gray-400">{track.artist} • {track.album}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-400">{formatTime(track.duration)}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (favorites.includes(track.id)) {
                          removeFromFavorites(track.id);
                        } else {
                          addToFavorites(track.id);
                        }
                      }}
                      className="p-1 hover:bg-gray-700 rounded"
                    >
                      {favorites.includes(track.id) ? <HeartFilledIcon /> : <HeartOutlineIcon />}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addToQueue(track);
                      }}
                      className="p-1 hover:bg-gray-700 rounded"
                    >
                      <AddIcon />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowMore(!showMore);
                      }}
                      className="p-1 hover:bg-gray-700 rounded"
                    >
                      <MoreIcon />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        ) : (
          Object.entries(sortedTracks).map(([group, groupTracks]) => (
            <div key={group} className="mb-6">
              <h2 className="text-xl font-bold mb-3 text-blue-400">{group}</h2>
              <div className={viewMode === "grid" ? 
                `grid ${getGridColsClass()} gap-4` : 
                "space-y-2"}>
                {groupTracks.map((track, idx) => (
                  <div
                    key={track.id}
                    className={viewMode === "grid" ? 
                      "bg-gray-800 p-4 rounded-lg shadow cursor-pointer hover:scale-105 transition transform" :
                      "bg-gray-800 p-3 rounded-lg shadow cursor-pointer hover:bg-gray-700 transition flex items-center justify-between"}
                    onClick={() => handleTrackSelect(track, idx)}
                  >
                    {viewMode === "grid" ? (
                      <>
                        <img 
                          src={track.cover} 
                          alt={track.title} 
                          className="w-full h-48 object-cover rounded mb-2" 
                        />
                        <div className="mt-2">
                          <h3 className="text-lg font-semibold">{track.title}</h3>
                          <p className="text-sm text-gray-400">{track.artist}</p>
                          <p className="text-xs text-gray-500">{track.album}</p>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-xs text-gray-400">{formatTime(track.duration)}</span>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (favorites.includes(track.id)) {
                                    removeFromFavorites(track.id);
                                  } else {
                                    addToFavorites(track.id);
                                  }
                                }}
                                className="p-1 hover:bg-gray-700 rounded"
                              >
                                {favorites.includes(track.id) ? <HeartFilledIcon /> : <HeartOutlineIcon />}
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  addToQueue(track);
                                }}
                                className="p-1 hover:bg-gray-700 rounded"
                              >
                                <AddIcon />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowMore(!showMore);
                                }}
                                className="p-1 hover:bg-gray-700 rounded"
                              >
                                <MoreIcon />
                              </button>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center gap-3">
                          <img 
                            src={track.cover} 
                            alt={track.title} 
                            className="w-12 h-12 object-cover rounded" 
                          />
                          <div>
                            <h3 className="font-semibold">{track.title}</h3>
                            <p className="text-sm text-gray-400">{track.artist} • {track.album}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-gray-400">{formatTime(track.duration)}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (favorites.includes(track.id)) {
                                removeFromFavorites(track.id);
                              } else {
                                addToFavorites(track.id);
                              }
                            }}
                            className="p-1 hover:bg-gray-700 rounded"
                          >
                            {favorites.includes(track.id) ? <HeartFilledIcon /> : <HeartOutlineIcon />}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              addToQueue(track);
                            }}
                            className="p-1 hover:bg-gray-700 rounded"
                          >
                            <AddIcon />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowMore(!showMore);
                            }}
                            className="p-1 hover:bg-gray-700 rounded"
                          >
                            <MoreIcon />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Mini Player */}
      {currentTrack && !showFull && (
        <div className="fixed bottom-0 left-0 right-0 bg-gray-800 p-4 border-t border-gray-700">
          <div className="flex items-center justify-between max-w-6xl mx-auto">
            <div className="flex items-center gap-3">
              <img 
                src={currentTrack.cover} 
                alt={currentTrack.title} 
                className="w-12 h-12 object-cover rounded" 
              />
              <div>
                <h3 className="font-semibold">{currentTrack.title}</h3>
                <p className="text-sm text-gray-400">{currentTrack.artist}</p>
              </div>
            </div>
            
            <div className="flex-1 max-w-2xl mx-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShuffle(!shuffle)}
                  className={`p-2 rounded ${shuffle ? "bg-blue-500" : "hover:bg-gray-700"}`}
                >
                  {shuffle ? <ShuffleOnIcon /> : <ShuffleOffIcon />}
                </button>
                <button
                  onClick={prevTrack}
                  className="p-2 rounded hover:bg-gray-700"
                >
                  <PrevIcon />
                </button>
                <button
                  onClick={togglePlay}
                  className="p-3 rounded-full bg-blue-500 hover:bg-blue-600"
                >
                  {playing ? <PauseIcon /> : <PlayIcon />}
                </button>
                <button
                  onClick={nextTrack}
                  className="p-2 rounded hover:bg-gray-700"
                >
                  <NextIcon />
                </button>
                <button
                  onClick={() => setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")}
                  className={`p-2 rounded ${repeat !== "none" ? "bg-blue-500" : "hover:bg-gray-700"}`}
                >
                  {repeat === "one" ? <RepeatOneIcon /> : repeat === "all" ? <RepeatAllIcon /> : <RepeatIcon />}
                </button>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-gray-400">{formatTime(progress)}</span>
                <input
                  ref={progressBarRef}
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={progress}
                  onChange={(e) => seek(Number(e.target.value))}
                  className="flex-1 h-1 bg-gray-700 rounded appearance-none cursor-pointer"
                />
                <span className="text-xs text-gray-400">{formatTime(duration)}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  if (favorites.includes(currentTrack.id)) {
                    removeFromFavorites(currentTrack.id);
                  } else {
                    addToFavorites(currentTrack.id);
                  }
                }}
                className="p-2 rounded hover:bg-gray-700"
              >
                {favorites.includes(currentTrack.id) ? <HeartFilledIcon /> : <HeartOutlineIcon />}
              </button>
              <button
                onClick={() => setShowQueue(!showQueue)}
                className="p-2 rounded hover:bg-gray-700"
              >
                <QueueIcon />
              </button>
              <button
                onClick={() => setShowLyrics(!showLyrics)}
                className="p-2 rounded hover:bg-gray-700"
              >
                <LyricsIcon />
              </button>
              <button
                onClick={() => setShowEqualizer(!showEqualizer)}
                className="p-2 rounded hover:bg-gray-700"
              >
                <EqualizerIcon />
              </button>
              <button
                onClick={() => setShowVisualizer(!showVisualizer)}
                className="p-2 rounded hover:bg-gray-700"
              >
                <VisualizerIcon />
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => changeVolume(0)}
                  className="p-1 rounded hover:bg-gray-700"
                >
                  {volume === 0 ? <MuteIcon /> : volume < 0.5 ? <LowVolumeIcon /> : <HighVolumeIcon />}
                </button>
                <input
                  ref={volumeBarRef}
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={(e) => changeVolume(Number(e.target.value))}
                  className="w-20 h-1 bg-gray-700 rounded appearance-none cursor-pointer"
                />
              </div>
              <button
                onClick={() => setShowFull(true)}
                className="p-2 rounded hover:bg-gray-700"
              >
                <FullscreenIcon />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Player */}
      {showFull && currentTrack && (
        <div className="fixed inset-0 bg-black bg-opacity-95 flex flex-col items-center justify-center p-6 z-50">
          <div className="max-w-4xl w-full">
            <div className="flex justify-between items-center mb-6">
              <button
                onClick={() => setShowFull(false)}
                className="p-2 bg-gray-800 rounded hover:bg-gray-700"
              >
                <MinimizeIcon />
              </button>
              <h2 className="text-xl font-bold">Now Playing</h2>
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 bg-gray-800 rounded hover:bg-gray-700"
              >
                <SettingsIcon />
              </button>
            </div>
            
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex-1">
                <img 
                  src={currentTrack.cover} 
                  alt={currentTrack.title} 
                  className="w-full max-w-md mx-auto object-cover rounded-lg mb-4" 
                />
                <div className="text-center mb-4">
                  <h2 className="text-2xl font-bold mb-2">{currentTrack.title}</h2>
                  <p className="text-gray-400 mb-1">{currentTrack.artist}</p>
                  <p className="text-sm text-gray-500">{currentTrack.album} • {currentTrack.year}</p>
                </div>
                
                {/* Visualizer */}
                {showVisualizer && (
                  <div className="mb-4">
                    <canvas
                      ref={canvasRef}
                      width={800}
                      height={200}
                      className="w-full h-48 bg-gray-800 rounded"
                    />
                  </div>
                )}
                
                {/* Progress Bar */}
                <div className="mb-4">
                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    value={progress}
                    onChange={(e) => seek(Number(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between mt-1">
                    <span className="text-sm text-gray-400">{formatTime(progress)}</span>
                    <span className="text-sm text-gray-400">{formatTime(duration)}</span>
                  </div>
                </div>
                
                {/* Controls */}
                <div className="flex items-center justify-center gap-4 mb-4">
                  <button
                    onClick={() => setShuffle(!shuffle)}
                    className={`p-3 rounded-full ${shuffle ? "bg-blue-500" : "hover:bg-gray-800"}`}
                  >
                    {shuffle ? <ShuffleOnIcon /> : <ShuffleOffIcon />}
                  </button>
                  <button
                    onClick={prevTrack}
                    className="p-3 rounded-full hover:bg-gray-800"
                  >
                    <PrevIcon />
                  </button>
                  <button
                    onClick={togglePlay}
                    className="p-4 rounded-full bg-blue-500 hover:bg-blue-600"
                  >
                    {playing ? <PauseIcon /> : <PlayIcon />}
                  </button>
                  <button
                    onClick={nextTrack}
                    className="p-3 rounded-full hover:bg-gray-800"
                  >
                    <NextIcon />
                  </button>
                  <button
                    onClick={() => setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")}
                    className={`p-3 rounded-full ${repeat !== "none" ? "bg-blue-500" : "hover:bg-gray-800"}`}
                  >
                    {repeat === "one" ? <RepeatOneIcon /> : repeat === "all" ? <RepeatAllIcon /> : <RepeatIcon />}
                  </button>
                </div>
                
                {/* Volume Control */}
                <div className="flex items-center justify-center gap-3 mb-4">
                  <button
                    onClick={() => changeVolume(0)}
                    className="p-2 rounded hover:bg-gray-800"
                  >
                    {volume === 0 ? <MuteIcon /> : volume < 0.5 ? <LowVolumeIcon /> : <HighVolumeIcon />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volume}
                    onChange={(e) => changeVolume(Number(e.target.value))}
                    className="w-32 h-1 bg-gray-700 rounded appearance-none cursor-pointer"
                  />
                  <span className="text-sm text-gray-400">{Math.round(volume * 100)}%</span>
                </div>
                
                {/* Action Buttons */}
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => {
                      if (favorites.includes(currentTrack.id)) {
                        removeFromFavorites(currentTrack.id);
                      } else {
                        addToFavorites(currentTrack.id);
                      }
                    }}
                    className="p-2 rounded hover:bg-gray-800"
                  >
                    {favorites.includes(currentTrack.id) ? <HeartFilledIcon /> : <HeartOutlineIcon />}
                  </button>
                  <button
                    onClick={() => setShowQueue(!showQueue)}
                    className="p-2 rounded hover:bg-gray-800"
                  >
                    <QueueIcon />
                  </button>
                  <button
                    onClick={() => setShowLyrics(!showLyrics)}
                    className="p-2 rounded hover:bg-gray-800"
                  >
                    <LyricsIcon />
                  </button>
                  <button
                    onClick={() => setShowEqualizer(!showEqualizer)}
                    className="p-2 rounded hover:bg-gray-800"
                  >
                    <EqualizerIcon />
                  </button>
                  <button
                    onClick={() => setShowVisualizer(!showVisualizer)}
                    className="p-2 rounded hover:bg-gray-800"
                  >
                    <VisualizerIcon />
                  </button>
                  <button
                    onClick={() => setShowPlaylist(!showPlaylist)}
                    className="p-2 rounded hover:bg-gray-800"
                  >
                    <PlaylistIcon />
                  </button>
                  <button
                    onClick={() => setShowShare(!showShare)}
                    className="p-2 rounded hover:bg-gray-800"
                  >
                    <ShareIcon />
                  </button>
                  <button
                    onClick={() => setShowDownload(!showDownload)}
                    className="p-2 rounded hover:bg-gray-800"
                  >
                    <DownloadIcon />
                  </button>
                  <button
                    onClick={() => setShowMore(!showMore)}
                    className="p-2 rounded hover:bg-gray-800"
                  >
                    <MoreIcon />
                  </button>
                </div>
              </div>
              
              {/* Side Panels */}
              <div className="flex-1 space-y-4">
                {/* Queue */}
                {showQueue && (
                  <div className="bg-gray-800 p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-bold">Queue</h3>
                      <button
                        onClick={clearQueue}
                        className="text-sm text-blue-400 hover:text-blue-300"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {queue.length > 0 ? queue.map((track, idx) => (
                        <div
                          key={track.id}
                          className="flex items-center gap-2 p-2 hover:bg-gray-700 rounded cursor-pointer"
                          onClick={() => handleTrackSelect(track, currentTrackIndex + idx + 1)}
                        >
                          <span className="text-sm text-gray-400">{idx + 1}</span>
                          <img 
                            src={track.cover} 
                            alt={track.title} 
                            className="w-8 h-8 object-cover rounded" 
                          />
                          <div className="flex-1">
                            <p className="text-sm font-medium">{track.title}</p>
                            <p className="text-xs text-gray-400">{track.artist}</p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFromQueue(idx);
                            }}
                            className="p-1 hover:bg-gray-600 rounded"
                          >
                            <XIcon />
                          </button>
                        </div>
                      )) : (
                        <p className="text-sm text-gray-400 text-center py-4">Queue is empty</p>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Lyrics */}
                {showLyrics && (
                  <div className="bg-gray-800 p-4 rounded-lg">
                    <h3 className="font-bold mb-3">Lyrics</h3>
                    <div className="max-h-64 overflow-y-auto text-sm text-gray-300">
                      <p className="mb-2">[Verse 1]</p>
                      <p className="mb-2">Looking at the stars tonight</p>
                      <p className="mb-2">Wondering where you are</p>
                      <p className="mb-2">The city lights are shining bright</p>
                      <p className="mb-2">But you're so far</p>
                      <p className="mb-2">[Chorus]</p>
                      <p className="mb-2">Dancing in the moonlight</p>
                      <p className="mb-2">Feeling so alive</p>
                      <p className="mb-2">Everything feels right</p>
                      <p className="mb-2">When I'm with you tonight</p>
                    </div>
                  </div>
                )}
                
                {/* Equalizer */}
                {showEqualizer && (
                  <div className="bg-gray-800 p-4 rounded-lg">
                    <h3 className="font-bold mb-3">Equalizer</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm mb-1">Preset</label>
                        <select
                          value={equalizerPreset}
                          onChange={(e) => setEqualizerPreset(e.target.value)}
                          className="w-full px-3 py-1 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="flat">Flat</option>
                          <option value="rock">Rock</option>
                          <option value="pop">Pop</option>
                          <option value="jazz">Jazz</option>
                          <option value="classical">Classical</option>
                          <option value="electronic">Electronic</option>
                          <option value="hip-hop">Hip Hop</option>
                          <option value="country">Country</option>
                          <option value="custom">Custom</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        {Object.entries(customEQ).map(([freq, gain]) => (
                          <div key={freq}>
                            <label className="block text-xs text-center mb-1">{freq}Hz</label>
                            <input
                              type="range"
                              min={-12}
                              max={12}
                              value={gain}
                              onChange={(e) => setCustomEQ({...customEQ, [freq]: Number(e.target.value)})}
                              className="w-full h-20 bg-gray-700 rounded appearance-none cursor-pointer"
                              style={{ writingMode: 'bt-lr' }}
                            />
                            <span className="block text-xs text-center mt-1">{gain}dB</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Playlist */}
                {showPlaylist && (
                  <div className="bg-gray-800 p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-bold">Playlists</h3>
                      <button
                        onClick={() => {
                          const name = prompt("Enter playlist name:");
                          if (name) createPlaylist(name);
                        }}
                        className="text-sm text-blue-400 hover:text-blue-300"
                      >
                        New
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {playlists.length > 0 ? playlists.map((playlist) => (
                        <div
                          key={playlist.id}
                          className="flex items-center gap-2 p-2 hover:bg-gray-700 rounded cursor-pointer"
                        >
                          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded flex items-center justify-center">
                            <PlaylistIcon />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium">{playlist.name}</p>
                            <p className="text-xs text-gray-400">{playlist.tracks.length} tracks</p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              addToPlaylist(playlist.id, currentTrack);
                            }}
                            className="p-1 hover:bg-gray-600 rounded"
                          >
                            <AddIcon />
                          </button>
                        </div>
                      )) : (
                        <p className="text-sm text-gray-400 text-center py-4">No playlists yet</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MusicPlayer;
