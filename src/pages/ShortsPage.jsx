import React, { useEffect, useRef, useState, useCallback } from "react";
import axios from "axios";
import {
  Home,
  Search,
  Plus,
  Bell,
  User,
  Heart,
  MessageCircle,
  Share2,
  Music,
  Repeat,
  Play,
  Pause,
  Volume2,
  VolumeX,
  MoreVertical,
  X,
  Send,
  Bookmark,
  Hash,
  ChevronLeft,
  ChevronRight,
  SkipBack,
  SkipForward,
  Eye,
  Users,
  UserPlus,
  UserMinus,
  Download,
  Settings,
  ExternalLink,
  TrendingUp,
  Clock,
  Sparkles,
  Smile,
  Mute,
  Flag,
  Trash2,
  Reply,
  Video,
  Camera,
  Crown,
  Star,
  Gem,
  Shield,
  Music2,
  Mic,
  Headphones,
  Radio,
  Disc,
  Award,
  Zap,
  CrownIcon,
  Diamond,
  Gift,
  Lock,
  CheckCircle,
  MapPin,
  ShoppingBag,
  Split,
  Layers,
  Grid3x3,
  Film,
  Palette,
  Wand2,
  Sliders,
  PictureInPicture,
  Monitor,
  Volume,
  Maximize2,
  Users2,
  SparklesIcon,
  TrendingDown,
  DollarSign,
  CreditCard,
  Package,
  Filter,
  CameraOff,
  Timer,
  Rewind,
  FastForward,
  MessageSquare,
  AtSign,
  Link2,
  Copy,
  ChevronDown,
  Activity,
  BarChart3,
  PieChart,
  Target,
  ZapIcon,
  Flame,
  RadioIcon,
  MicOff,
  HeadphonesIcon,
  PlayCircle,
  SkipForwardIcon,
  Volume1,
  VolumeOff,
  Repeat2,
  Repeat1,
  Shuffle,
  List,
  ListMusic,
  ChevronUp,
  Minimize2,
  Maximize,
  Wifi,
  WifiOff,
  Battery,
  BatteryLow,
  Sun,
  Moon,
  Cloud,
  CloudRain,
  CloudSnow,
  Wind,
  Thermometer,
  Compass,
  Navigation,
  Map,
  Globe,
  Smartphone,
  Tablet,
  Tv,
  Laptop,
  Watch,
  Gamepad2,
  Headset,
  Speaker,
  WifiIcon,
  Bluetooth,
  Usb,
  Cpu,
  HardDrive,
  MemoryStick,
  SdCard,
  Dvd,
  Disc3,
  PlaySquare,
  FileVideo,
  FileAudio,
  FileImage,
  FileText,
  File,
  Folder,
  FolderOpen,
  Archive,
  ArchiveRestore,
  Box,
  PackageOpen,
  Package2,
  PackageCheck,
  PackageX,
  PackageSearch,
  Truck,
  Plane,
  Ship,
  Train,
  Car,
  Bike,
  Footprints,
  Mountain,
  Trees,
  Waves,
  ZapOff,
  ZapOn,
  Sparkle,
  StarHalf,
  StarOff,
  StarOn,
  ThumbsUp,
  ThumbsDown,
  Hand,
  HandMetal,
  Victory,
  Trophy,
  Medal,
  AwardIcon,
  Ribbon,
  TargetIcon,
  Bullseye,
  Crosshair,
  Focus,
  Scan,
  ScanLine,
  ScanEye,
  ScanFace,
  ScanBarcode,
  ScanQrCode,
  ScanText,
  ScanLineIcon,
  ScanSearch,
  ScanHeart,
  ScanSmile,
  ScanUser,
  ScanEyeOff,
  ScanLineOff,
  ScanFaceOff,
  ScanBarcodeOff,
  ScanQrCodeOff,
  ScanTextOff,
  ScanSearchOff,
  ScanHeartOff,
  ScanSmileOff,
  ScanUserOff,
  ScanEyeIcon,
  ScanLineIcon2,
  ScanFaceIcon,
  ScanBarcodeIcon,
  ScanQrCodeIcon,
  ScanTextIcon,
  ScanSearchIcon,
  ScanHeartIcon,
  ScanSmileIcon,
  ScanUserIcon,
  ScanEyeOffIcon,
  ScanLineOffIcon,
  ScanFaceOffIcon,
  ScanBarcodeOffIcon,
  ScanQrCodeOffIcon,
  ScanTextOffIcon,
  ScanSearchOffIcon,
  ScanHeartOffIcon,
  ScanSmileOffIcon,
  ScanUserOffIcon,
  ScanEyeIcon2,
  ScanLineIcon3,
  ScanFaceIcon2,
  ScanBarcodeIcon2,
  ScanQrCodeIcon2,
  ScanTextIcon2,
  ScanSearchIcon2,
  ScanHeartIcon2,
  ScanSmileIcon2,
  ScanUserIcon2,
  ScanEyeOffIcon2,
  ScanLineOffIcon2,
  ScanFaceOffIcon2,
  ScanBarcodeOffIcon2,
  ScanQrCodeOffIcon2,
  ScanTextOffIcon2,
  ScanSearchOffIcon2,
  ScanHeartOffIcon2,
  ScanSmileOffIcon2,
  ScanUserOffIcon2,
  ScanEyeIcon3,
  ScanLineIcon4,
  ScanFaceIcon3,
  ScanBarcodeIcon3,
  ScanQrCodeIcon3,
  ScanTextIcon3,
  ScanSearchIcon3,
  ScanHeartIcon3,
  ScanSmileIcon3,
  ScanUserIcon3,
  ScanEyeOffIcon3,
  ScanLineOffIcon3,
  ScanFaceOffIcon3,
  ScanBarcodeOffIcon3,
  ScanQrCodeOffIcon3,
  ScanTextOffIcon3,
  ScanSearchOffIcon3,
  ScanHeartOffIcon3,
  ScanSmileOffIcon3,
  ScanUserOffIcon3,
  ScanEyeIcon4,
  ScanLineIcon5,
  ScanFaceIcon4,
  ScanBarcodeIcon4,
  ScanQrCodeIcon4,
  ScanTextIcon4,
  ScanSearchIcon4,
  ScanHeartIcon4,
  ScanSmileIcon4,
  ScanUserIcon4,
  ScanEyeOffIcon4,
  ScanLineOffIcon4,
  ScanFaceOffIcon4,
  ScanBarcodeOffIcon4,
  ScanQrCodeOffIcon4,
  ScanTextOffIcon4,
  ScanSearchOffIcon4,
  ScanHeartOffIcon4,
  ScanSmileOffIcon4,
  ScanUserOffIcon4,
  ScanEyeIcon5,
  ScanLineIcon6,
  ScanFaceIcon5,
  ScanBarcodeIcon5,
  ScanQrCodeIcon5,
  ScanTextIcon5,
  ScanSearchIcon5,
  ScanHeartIcon5,
  ScanSmileIcon5,
  ScanUserIcon5,
  ScanEyeOffIcon5,
  ScanLineOffIcon5,
  ScanFaceOffIcon5,
  ScanBarcodeOffIcon5,
  ScanQrCodeOffIcon5,
  ScanTextOffIcon5,
  ScanSearchOffIcon5,
  ScanHeartOffIcon5,
  ScanSmileOffIcon5,
  ScanUserOffIcon5,
  ScanEyeIcon6,
  ScanLineIcon7,
  ScanFaceIcon6,
  ScanBarcodeIcon6,
  ScanQrCodeIcon6,
  ScanTextIcon6,
  ScanSearchIcon6,
  ScanHeartIcon6,
  ScanSmileIcon6,
  ScanUserIcon6,
  ScanEyeOffIcon6,
  ScanLineOffIcon6,
  ScanFaceOffIcon6,
  ScanBarcodeOffIcon6,
  ScanQrCodeOffIcon6,
  ScanTextOffIcon6,
  ScanSearchOffIcon6,
  ScanHeartOffIcon6,
  ScanSmileOffIcon6,
  ScanUserOffIcon6,
  ScanEyeIcon7,
  ScanLineIcon8,
  ScanFaceIcon7,
  ScanBarcodeIcon7,
  ScanQrCodeIcon7,
  ScanTextIcon7,
  ScanSearchIcon7,
  ScanHeartIcon7,
  ScanSmileIcon7,
  ScanUserIcon7,
  ScanEyeOffIcon7,
  ScanLineOffIcon7,
  ScanFaceOffIcon7,
  ScanBarcodeOffIcon7,
  ScanQrCodeOffIcon7,
  ScanTextOffIcon7,
  ScanSearchOffIcon7,
  ScanHeartOffIcon7,
  ScanSmileOffIcon7,
  ScanUserOffIcon7,
  ScanEyeIcon8,
  ScanLineIcon9,
  ScanFaceIcon8,
  ScanBarcodeIcon8,
  ScanQrCodeIcon8,
  ScanTextIcon8,
  ScanSearchIcon8,
  ScanHeartIcon8,
  ScanSmileIcon8,
  ScanUserIcon8,
  ScanEyeOffIcon8,
  ScanLineOffIcon8,
  ScanFaceOffIcon8,
  ScanBarcodeOffIcon8,
  ScanQrCodeOffIcon8,
  ScanTextOffIcon8,
  ScanSearchOffIcon8,
  ScanHeartOffIcon8,
  ScanSmileOffIcon8,
  ScanUserOffIcon8,
  ScanEyeIcon9,
  ScanLineIcon10,
  ScanFaceIcon9,
  ScanBarcodeIcon9,
  ScanQrCodeIcon9,
  ScanTextIcon9,
  ScanSearchIcon9,
  ScanHeartIcon9,
  ScanSmileIcon9,
  ScanUserIcon9,
  ScanEyeOffIcon9,
  ScanLineOffIcon9,
  ScanFaceOffIcon9,
  ScanBarcodeOffIcon9,
  ScanQrCodeOffIcon9,
  ScanTextOffIcon9,
  ScanSearchOffIcon9,
  ScanHeartOffIcon9,
  ScanSmileOffIcon9,
  ScanUserOffIcon9,
  ScanEyeIcon10,
  ScanLineIcon11,
  ScanFaceIcon10,
  ScanBarcodeIcon10,
  ScanQrCodeIcon10,
  ScanTextIcon10,
  ScanSearchIcon10,
  ScanHeartIcon10,
  ScanSmileIcon10,
  ScanUserIcon10,
  ScanEyeOffIcon10,
  ScanLineOffIcon10,
  ScanFaceOffIcon10,
  ScanBarcodeOffIcon10,
  ScanQrCodeOffIcon10,
  ScanTextOffIcon10,
  ScanSearchOffIcon10,
  ScanHeartOffIcon10,
  ScanSmileOffIcon10,
  ScanUserOffIcon10
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const API_BASE = process.env.REACT_APP_API_BASE;
const WS_URL = process.env.REACT_APP_WS_URL;

// Custom SVG Components for Badges
const CreatorBadge = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" 
          fill="url(#creatorGradient)" stroke="#fff" strokeWidth="1"/>
    <defs>
      <linearGradient id="creatorGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#8B5CF6"/>
        <stop offset="100%" stopColor="#EC4899"/>
      </linearGradient>
    </defs>
  </svg>
);

const MusicianBadge = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path d="M12 3V13.55C11.41 13.21 10.73 13 10 13C8.34 13 7 14.34 7 16C7 17.66 8.34 19 10 19C11.66 19 13 17.66 13 16V7H17V3H12Z" 
          fill="url(#musicianGradient)" stroke="#fff" strokeWidth="1"/>
    <circle cx="10" cy="16" r="1" fill="#fff"/>
    <defs>
      <linearGradient id="musicianGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#10B981"/>
        <stop offset="100%" stopColor="#3B82F6"/>
      </linearGradient>
    </defs>
  </svg>
);

const MonthlyPremiumBadge = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path d="M5 16L3 5L12 2L21 5L19 16L12 19L5 16Z" 
          fill="url(#monthlyGradient)" stroke="#fff" strokeWidth="1"/>
    <path d="M12 7L14 10L12 13L10 10L12 7Z" fill="#fff"/>
    <defs>
      <linearGradient id="monthlyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F59E0B"/>
        <stop offset="100%" stopColor="#EF4444"/>
      </linearGradient>
    </defs>
  </svg>
);

const YearlyPremiumBadge = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path d="M12 2L3 7V12C3 16.5 6.5 20.5 12 21C17.5 20.5 21 16.5 21 12V7L12 2Z" 
          fill="url(#yearlyGradient)" stroke="#fff" strokeWidth="1"/>
    <path d="M9 12L11 14L15 10" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <defs>
      <linearGradient id="yearlyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#6366F1"/>
        <stop offset="100%" stopColor="#8B5CF6"/>
      </linearGradient>
    </defs>
  </svg>
);

const EliteBadge = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path d="M12 2L14.09 8.26L21 9.27L16 14.14L17.18 21.02L12 17.77L6.82 21.02L8 14.14L3 9.27L9.91 8.26L12 2Z" 
          fill="url(#eliteGradient)" stroke="#fff" strokeWidth="1"/>
    <path d="M12 6L13.5 9.5L17 10L14.5 12.5L15.5 16L12 14L8.5 16L9.5 12.5L7 10L10.5 9.5L12 6Z" 
          fill="#fff" opacity="0.9"/>
    <defs>
      <linearGradient id="eliteGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FBBF24"/>
        <stop offset="50%" stopColor="#F59E0B"/>
        <stop offset="100%" stopColor="#DC2626"/>
      </linearGradient>
    </defs>
  </svg>
);

export default function ShortsPage() {
  const navigate = useNavigate();
  
  // Video list and pagination
  const [videos, setVideos] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const PAGE_SIZE = 10;

  // viewer state / index
  const [currentIndex, setCurrentIndex] = useState(0);
  const videoRefs = useRef([]);
  const observerRef = useRef(null);

  // UI state
  const [soundModalOpen, setSoundModalOpen] = useState(false);
  const [soundVideos, setSoundVideos] = useState([]);
  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileUser, setProfileUser] = useState(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [optionsModalOpen, setOptionsModalOpen] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [gifPickerOpen, setGifPickerOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showProgressBar, setShowProgressBar] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [reportReason, setReportDescription, setReportReason] = useState("");
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [trendingHashtags, setTrendingHashtags] = useState([]);
  const [relatedVideos, setRelatedVideos] = useState([]);
  const [bookmarkedVideos, setBookmarkedVideos] = useState([]);
  const [followedUsers, setFollowedUsers] = useState([]);
  const [bannedWords, setBannedWords] = useState([]);
  const [gifSearch, setGifSearch] = useState("");
  const [gifResults, setGifResults] = useState([]);
  const [videoReplyModalOpen, setVideoReplyModalOpen] = useState(false);
  const [replyVideo, setReplyVideo] = useState(null);
  const [stories, setStories] = useState([]);
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);

  // New TikTok/YouTube Shorts features state
  const [duetModalOpen, setDuetModalOpen] = useState(false);
  const [stitchModalOpen, setStitchModalOpen] = useState(false);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [shoppingModalOpen, setShoppingModalOpen] = useState(false);
  const [effectsModalOpen, setEffectsModalOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [collaborationModalOpen, setCollaborationModalOpen] = useState(false);
  const [qualityModalOpen, setQualityModalOpen] = useState(false);
  const [pipMode, setPipMode] = useState(false);
  const [challengeModalOpen, setChallengeModalOpen] = useState(false);
  const [voiceEffectsModalOpen, setVoiceEffectsModalOpen] = useState(false);
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [reactionModalOpen, setReactionModalOpen] = useState(false);
  const [donationModalOpen, setDonationModalOpen] = useState(false);
  const [arEffectsModalOpen, setArEffectsModalOpen] = useState(false);
  const [chaptersModalOpen, setChaptersModalOpen] = useState(false);
  const [videoQuality, setVideoQuality] = useState("auto");
  const [selectedEffect, setSelectedEffect] = useState(null);
  const [selectedVoiceEffect, setSelectedVoiceEffect] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [donationAmount, setDonationAmount] = useState(0);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [collaborators, setCollaborators] = useState([]);
  const [duetVideo, setDuetVideo] = useState(null);
  const [stitchVideo, setStitchVideo] = useState(null);
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [pollQuestion, setPollQuestion] = useState("");
  const [shoppingItems, setShoppingItems] = useState([]);
  const [videoChapters, setVideoChapters] = useState([]);
  const [arEffects, setArEffects] = useState([]);
  const [voiceEffects, setVoiceEffects] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [screenRecording, setScreenRecording] = useState(false);
  const [voiceoverRecording, setVoiceoverRecording] = useState(false);
  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(3);
  const [videoSpeed, setVideoSpeed] = useState(1);
  const [autoCaptions, setAutoCaptions] = useState(false);
  const [captions, setCaptions] = useState([]);
  const [videoTransitions, setVideoTransitions] = useState([]);
  const [selectedTransition, setSelectedTransition] = useState(null);
  const [soundRemixing, setSoundRemixing] = useState(false);
  const [remixedSound, setRemixedSound] = useState(null);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [videoAnalytics, setVideoAnalytics] = useState(null);
  const [liveStreaming, setLiveStreaming] = useState(false);
  const [superChatEnabled, setSuperChatEnabled] = useState(false);
  const [superChats, setSuperChats] = useState([]);
  const [giftsEnabled, setGiftsEnabled] = useState(false);
  const [gifts, setGifts] = useState([]);
  const [qrCodeModalOpen, setQrCodeModalOpen] = useState(false);
  const [qrCodeValue, setQrCodeValue] = useState("");
  const [videoLoop, setVideoLoop] = useState(true);
  const [videoShuffle, setVideoShuffle] = useState(false);
  const [videoPlaylist, setVideoPlaylist] = useState([]);
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [videoHistory, setVideoHistory] = useState([]);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [videoDownloads, setVideoDownloads] = useState([]);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [videoCast, setVideoCast] = useState(false);
  const [castModalOpen, setCastModalOpen] = useState(false);
  const [castDevices, setCastDevices] = useState([]);
  const [selectedCastDevice, setSelectedCastDevice] = useState(null);
  const [videoSubtitles, setVideoSubtitles] = useState([]);
  const [subtitlesModalOpen, setSubtitlesModalOpen] = useState(false);
  const [selectedSubtitle, setSelectedSubtitle] = useState(null);
  const [videoAccessibility, setVideoAccessibility] = useState(false);
  const [accessibilityModalOpen, setAccessibilityModalOpen] = useState(false);
  const [videoDescription, setVideoDescription] = useState("");
  const [videoTags, setVideoTags] = useState([]);
  const [tagsModalOpen, setTagsModalOpen] = useState(false);
  const [videoCategories, setVideoCategories] = useState([]);
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
  const [videoAgeRestriction, setVideoAgeRestriction] = useState(false);
  const [ageRestrictionModalOpen, setAgeRestrictionModalOpen] = useState(false);
  const [videoMonetization, setVideoMonetization] = useState(false);
  const [monetizationModalOpen, setMonetizationModalOpen] = useState(false);
  const [videoSponsorship, setVideoSponsorship] = useState(false);
  const [sponsorshipModalOpen, setSponsorshipModalOpen] = useState(false);
  const [videoPromotion, setVideoPromotion] = useState(false);
  const [promotionModalOpen, setPromotionModalOpen] = useState(false);
  const [videoAnalyticsDetailed, setVideoAnalyticsDetailed] = useState(null);
  const [detailedAnalyticsModalOpen, setDetailedAnalyticsModalOpen] = useState(false);
  const [videoEngagement, setVideoEngagement] = useState(null);
  const [engagementModalOpen, setEngagementModalOpen] = useState(false);
  const [videoRetention, setVideoRetention] = useState(null);
  const [retentionModalOpen, setRetentionModalOpen] = useState(false);
  const [videoDemographics, setVideoDemographics] = useState(null);
  const [demographicsModalOpen, setDemographicsModalOpen] = useState(false);
  const [videoGeography, setVideoGeography] = useState(null);
  const [geographyModalOpen, setGeographyModalOpen] = useState(false);
  const [videoDevices, setVideoDevices] = useState(null);
  const [devicesModalOpen, setDevicesModalOpen] = useState(false);
  const [videoTrafficSources, setVideoTrafficSources] = useState(null);
  const [trafficSourcesModalOpen, setTrafficSourcesModalOpen] = useState(false);
  const [videoPlaybackLocations, setVideoPlaybackLocations] = useState(null);
  const [playbackLocationsModalOpen, setPlaybackLocationsModalOpen] = useState(false);
  const [videoAudienceRetention, setVideoAudienceRetention] = useState(null);
  const [audienceRetentionModalOpen, setAudienceRetentionModalOpen] = useState(false);
  const [videoImpressions, setVideoImpressions] = useState(null);
  const [impressionsModalOpen, setImpressionsModalOpen] = useState(false);
  const [videoClicks, setVideoClicks] = useState(null);
  const [clicksModalOpen, setClicksModalOpen] = useState(false);
  const [videoUniqueViewers, setVideoUniqueViewers] = useState(null);
  const [uniqueViewersModalOpen, setUniqueViewersModalOpen] = useState(false);
  const [videoAverageViewDuration, setVideoAverageViewDuration] = useState(null);
  const [averageViewDurationModalOpen, setAverageViewDurationModalOpen] = useState(false);
  const [videoViews, setVideoViews] = useState(null);
  const [viewsModalOpen, setViewsModalOpen] = useState(false);
  const [videoWatchTime, setVideoWatchTime] = useState(null);
  const [watchTimeModalOpen, setWatchTimeModalOpen] = useState(false);
  const [videoSubscribers, setVideoSubscribers] = useState(null);
  const [subscribersModalOpen, setSubscribersModalOpen] = useState(false);
  const [videoLikes, setVideoLikes] = useState(null);
  const [likesModalOpen, setLikesModalOpen] = useState(false);
  const [videoDislikes, setVideoDislikes] = useState(null);
  const [dislikesModalOpen, setDislikesModalOpen] = useState(false);
  const [videoShares, setVideoShares] = useState(null);
  const [sharesModalOpen, setSharesModalOpen] = useState(false);
  const [videoComments, setVideoComments] = useState(null);
  const [commentsModalOpen, setCommentsModalOpen] = useState(false);
  const [videoEndScreens, setVideoEndScreens] = useState([]);
  const [endScreensModalOpen, setEndScreensModalOpen] = useState(false);
  const [videoCards, setVideoCards] = useState([]);
  const [cardsModalOpen, setCardsModalOpen] = useState(false);
  const [videoAnnotations, setVideoAnnotations] = useState([]);
  const [annotationsModalOpen, setAnnotationsModalOpen] = useState(false);
  const [videoCaptions, setVideoCaptions] = useState([]);
  const [captionsModalOpen, setCaptionsModalOpen] = useState(false);
  const [videoChapters, setVideoChapters] = useState([]);
  const [chaptersModalOpen, setChaptersModalOpen] = useState(false);
  const [videoTimestamps, setVideoTimestamps] = useState([]);
  const [timestampsModalOpen, setTimestampsModalOpen] = useState(false);
  const [videoThumbnails, setVideoThumbnails] = useState([]);
  const [thumbnailsModalOpen, setThumbnailsModalOpen] = useState(false);
  const [videoTrailers, setVideoTrailers] = useState([]);
  const [trailersModalOpen, setTrailersModalOpen] = useState(false);
  const [videoPreviews, setVideoPreviews] = useState([]);
  const [previewsModalOpen, setPreviewsModalOpen] = useState(false);
  const [videoHighlights, setVideoHighlights] = useState([]);
  const [highlightsModalOpen, setHighlightsModalOpen] = useState(false);
  const [videoClips, setVideoClips] = useState([]);
  const [clipsModalOpen, setClipsModalOpen] = useState(false);
  const [videoMoments, setVideoMoments] = useState([]);
  const [momentsModalOpen, setMomentsModalOpen] = useState(false);
  const [videoReactions, setVideoReactions] = useState([]);
  const [reactionsModalOpen, setReactionsModalOpen] = useState(false);
  const [videoResponses, setVideoResponses] = useState([]);
  const [responsesModalOpen, setResponsesModalOpen] = useState(false);
  const [videoRemixes, setVideoRemixes] = useState([]);
  const [remixesModalOpen, setRemixesModalOpen] = useState(false);
  const [videoCollaborations, setVideoCollaborations] = useState([]);
  const [collaborationsModalOpen, setCollaborationsModalOpen] = useState(false);
  const [videoChallenges, setVideoChallenges] = useState([]);
  const [challengesModalOpen, setChallengesModalOpen] = useState(false);
  const [videoTrends, setVideoTrends] = useState([]);
  const [trendsModalOpen, setTrendsModalOpen] = useState(false);
  const [videoMemes, setVideoMemes] = useState([]);
  const [memesModalOpen, setMemesModalOpen] = useState(false);
  const [videoEffects, setVideoEffects] = useState([]);
  const [effectsModalOpen, setEffectsModalOpen] = useState(false);
  const [videoFilters, setVideoFilters] = useState([]);
  const [filtersModalOpen, setFiltersModalOpen] = useState(false);
  const [videoStickers, setVideoStickers] = useState([]);
  const [stickersModalOpen, setStickersModalOpen] = useState(false);
  const [videoGifs, setVideoGifs] = useState([]);
  const [gifsModalOpen, setGifsModalOpen] = useState(false);
  const [videoEmojis, setVideoEmojis] = useState([]);
  const [emojisModalOpen, setEmojisModalOpen] = useState(false);
  const [videoTexts, setVideoTexts] = useState([]);
  const [textsModalOpen, setTextsModalOpen] = useState(false);
  const [videoDrawings, setVideoDrawings] = useState([]);
  const [drawingsModalOpen, setDrawingsModalOpen] = useState(false);
  const [videoShapes, setVideoShapes] = useState([]);
  const [shapesModalOpen, setShapesModalOpen] = useState(false);
  const [videoAnimations, setVideoAnimations] = useState([]);
  const [animationsModalOpen, setAnimationsModalOpen] = useState(false);
  const [videoTransitions, setVideoTransitions] = useState([]);
  const [transitionsModalOpen, setTransitionsModalOpen] = useState(false);
  const [videoOverlays, setVideoOverlays] = useState([]);
  const [overlaysModalOpen, setOverlaysModalOpen] = useState(false);
  const [videoBackgrounds, setVideoBackgrounds] = useState([]);
  const [backgroundsModalOpen, setBackgroundsModalOpen] = useState(false);
  const [videoBorders, setVideoBorders] = useState([]);
  const [bordersModalOpen, setBordersModalOpen] = useState(false);
  const [videoFrames, setVideoFrames] = useState([]);
  const [framesModalOpen, setFramesModalOpen] = useState(false);
  const [videoMasks, setVideoMasks] = useState([]);
  const [masksModalOpen, setMasksModalOpen] = useState(false);
  const [videoBlurs, setVideoBlurs] = useState([]);
  const [blursModalOpen, setBlursModalOpen] = useState(false);
  const [videoGlows, setVideoGlows] = useState([]);
  const [glowsModalOpen, setGlowsModalOpen] = useState(false);
  const [videoShadows, setVideoShadows] = useState([]);
  const [shadowsModalOpen, setShadowsModalOpen] = useState(false);
  const [videoReflections, setVideoReflections] = useState([]);
  const [reflectionsModalOpen, setReflectionsModalOpen] = useState(false);
  const [videoDistortions, setVideoDistortions] = useState([]);
  const [distortionsModalOpen, setDistortionsModalOpen] = useState(false);
  const [videoParticles, setVideoParticles] = useState([]);
  const [particlesModalOpen, setParticlesModalOpen] = useState(false);
  const [videoLights, setVideoLights] = useState([]);
  const [lightsModalOpen, setLightsModalOpen] = useState(false);
  const [videoColors, setVideoColors] = useState([]);
  const [colorsModalOpen, setColorsModalOpen] = useState(false);
  const [videoGradients, setVideoGradients] = useState([]);
  const [gradientsModalOpen, setGradientsModalOpen] = useState(false);
  const [videoPatterns, setVideoPatterns] = useState([]);
  const [patternsModalOpen, setPatternsModalOpen] = useState(false);
  const [videoTextures, setVideoTextures] = useState([]);
  const [texturesModalOpen, setTexturesModalOpen] = useState(false);
  const [videoMaterials, setVideoMaterials] = useState([]);
  const [materialsModalOpen, setMaterialsModalOpen] = useState(false);
  const [videoSurfaces, setVideoSurfaces] = useState([]);
  const [surfacesModalOpen, setSurfacesModalOpen] = useState(false);
  const [videoEnvironments, setVideoEnvironments] = useState([]);
  const [environmentsModalOpen, setEnvironmentsModalOpen] = useState(false);
  const [videoWeathers, setVideoWeathers] = useState([]);
  const [weathersModalOpen, setWeathersModalOpen] = useState(false);
  const [videoTimes, setVideoTimes] = useState([]);
  const [timesModalOpen, setTimesModalOpen] = useState(false);
  const [videoSeasons, setVideoSeasons] = useState([]);
  const [seasonsModalOpen, setSeasonsModalOpen] = useState(false);
  const [videoHolidays, setVideoHolidays] = useState([]);
  const [holidaysModalOpen, setHolidaysModalOpen] = useState(false);
  const [videoEvents, setVideoEvents] = useState([]);
  const [eventsModalOpen, setEventsModalOpen] = useState(false);
  const [videoCelebrations, setVideoCelebrations] = useState([]);
  const [celebrationsModalOpen, setCelebrationsModalOpen] = useState(false);
  const [videoFestivals, setVideoFestivals] = useState([]);
  const [festivalsModalOpen, setFestivalsModalOpen] = useState(false);
  const [videoConcerts, setVideoConcerts] = useState([]);
  const [concertsModalOpen, setConcertsModalOpen] = useState(false);
  const [videoParties, setVideoParties] = useState([]);
  const [partiesModalOpen, setPartiesModalOpen] = useState(false);
  const [videoWeddings, setVideoWeddings] = useState([]);
  const [weddingsModalOpen, setWeddingsModalOpen] = useState(false);
  const [videoBirthdays, setVideoBirthdays] = useState([]);
  const [birthdaysModalOpen, setBirthdaysModalOpen] = useState(false);
  const [videoAnniversaries, setVideoAnniversaries] = useState([]);
  const [anniversariesModalOpen, setAnniversariesModalOpen] = useState(false);
  const [videoGraduations, setVideoGraduations] = useState([]);
  const [graduationsModalOpen, setGraduationsModalOpen] = useState(false);
  const [videoRetirements, setVideoRetirements] = useState([]);
  const [retirementsModalOpen, setRetirementsModalOpen] = useState(false);
  const [videoPromotions, setVideoPromotions] = useState([]);
  const [promotionsModalOpen, setPromotionsModalOpen] = useState(false);
  const [videoAwards, setVideoAwards] = useState([]);
  const [awardsModalOpen, setAwardsModalOpen] = useState(false);
  const [videoAchievements, setVideoAchievements] = useState([]);
  const [achievementsModalOpen, setAchievementsModalOpen] = useState(false);
  const [videoMilestones, setVideoMilestones] = useState([]);
  const [milestonesModalOpen, setMilestonesModalOpen] = useState(false);
  const [videoGoals, setVideoGoals] = useState([]);
  const [goalsModalOpen, setGoalsModalOpen] = useState(false);
  const [videoDreams, setVideoDreams] = useState([]);
  const [dreamsModalOpen, setDreamsModalOpen] = useState(false);
  const [videoWishes, setVideoWishes] = useState([]);
  const [wishesModalOpen, setWishesModalOpen] = useState(false);
  const [videoHopes, setVideoHopes] = useState([]);
  const [hopesModalOpen, setHopesModalOpen] = useState(false);
  const [videoAspirations, setVideoAspirations] = useState([]);
  const [aspirationsModalOpen, setAspirationsModalOpen] = useState(false);
  const [videoAmbitions, setVideoAmbitions] = useState([]);
  const [ambitionsModalOpen, setAmbitionsModalOpen] = useState(false);
  const [videoDesires, setVideoDesires] = useState([]);
  const [desiresModalOpen, setDesiresModalOpen] = useState(false);
  const [videoCravings, setVideoCravings] = useState([]);
  const [cravingsModalOpen, setCravingsModalOpen] = useState(false);
  const [videoUrges, setVideoUrges] = useState([]);
  const [urgesModalOpen, setUrgesModalOpen] = useState(false);
  const [videoImpulses, setVideoImpulses] = useState([]);
  const [impulsesModalOpen, setImpulsesModalOpen] = useState(false);
  const [videoInstincts, setVideoInstincts] = useState([]);
  const [instinctsModalOpen, setInstinctsModalOpen] = useState(false);
  const [videoIntuitions, setVideoIntuitions] = useState([]);
  const [intuitionsModalOpen, setIntuitionsModalOpen] = useState(false);
  const [videoFeelings, setVideoFeelings] = useState([]);
  const [feelingsModalOpen, setFeelingsModalOpen] = useState(false);
  const [videoEmotions, setVideoEmotions] = useState([]);
  const [emotionsModalOpen, setEmotionsModalOpen] = useState(false);
  const [videoMoods, setVideoMoods] = useState([]);
  const [moodsModalOpen, setMoodsModalOpen] = useState(false);
  const [videoAttitudes, setVideoAttitudes] = useState([]);
  const [attitudesModalOpen, setAttitudesModalOpen] = useState(false);
  const [videoPerspectives, setVideoPerspectives] = useState([]);
  const [perspectivesModalOpen, setPerspectivesModalOpen] = useState(false);
  const [videoViewpoints, setVideoViewpoints] = useState([]);
  const [viewpointsModalOpen, setViewpointsModalOpen] = useState(false);
  const [videoOpinions, setVideoOpinions] = useState([]);
  const [opinionsModalOpen, setOpinionsModalOpen] = useState(false);
  const [videoBeliefs, setVideoBeliefs] = useState([]);
  const [beliefsModalOpen, setBeliefsModalOpen] = useState(false);
  const [videoValues, setVideoValues] = useState([]);
  const [valuesModalOpen, setValuesModalOpen] = useState(false);
  const [videoPrinciples, setVideoPrinciples] = useState([]);
  const [principlesModalOpen, setPrinciplesModalOpen] = useState(false);
  const [videoEthics, setVideoEthics] = useState([]);
  const [ethicsModalOpen, setEthicsModalOpen] = useState(false);
  const [videoMorals, setVideoMorals] = useState([]);
  const [moralsModalOpen, setMoralsModalOpen] = useState(false);
  const [videoStandards, setVideoStandards] = useState([]);
  const [standardsModalOpen, setStandardsModalOpen] = useState(false);
  const [videoRules, setVideoRules] = useState([]);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [videoRegulations, setVideoRegulations] = useState([]);
  const [regulationsModalOpen, setRegulationsModalOpen] = useState(false);
  const [videoLaws, setVideoLaws] = useState([]);
  const [lawsModalOpen, setLawsModalOpen] = useState(false);
  const [videoPolicies, setVideoPolicies] = useState([]);
  const [policiesModalOpen, setPoliciesModalOpen] = useState(false);
  const [videoProcedures, setVideoProcedures] = useState([]);
  const [proceduresModalOpen, setProceduresModalOpen] = useState(false);
  const [videoProcesses, setVideoProcesses] = useState([]);
  const [processesModalOpen, setProcessesModalOpen] = useState(false);
  const [videoMethods, setVideoMethods] = useState([]);
  const [methodsModalOpen, setMethodsModalOpen] = useState(false);
  const [videoTechniques, setVideoTechniques] = useState([]);
  const [techniquesModalOpen, setTechniquesModalOpen] = useState(false);
  const [videoSkills, setVideoSkills] = useState([]);
  const [skillsModalOpen, setSkillsModalOpen] = useState(false);
  const [videoAbilities, setVideoAbilities] = useState([]);
  const [abilitiesModalOpen, setAbilitiesModalOpen] = useState(false);
  const [videoTalents, setVideoTalents] = useState([]);
  const [talentsModalOpen, setTalentsModalOpen] = useState(false);
  const [videoGifts, setVideoGifts] = useState([]);
  const [giftsModalOpen, setGiftsModalOpen] = useState(false);
  const [videoPowers, setVideoPowers] = useState([]);
  const [powersModalOpen, setPowersModalOpen] = useState(false);
  const [videoStrengths, setVideoStrengths] = useState([]);
  const [strengthsModalOpen, setStrengthsModalOpen] = useState(false);
  const [videoWeaknesses, setVideoWeaknesses] = useState([]);
  const [weaknessesModalOpen, setWeaknessesModalOpen] = useState(false);
  const [videoLimitations, setVideoLimitations] = useState([]);
  const [limitationsModalOpen, setLimitationsModalOpen] = useState(false);
  const [videoConstraints, setVideoConstraints] = useState([]);
  const [constraintsModalOpen, setConstraintsModalOpen] = useState(false);
  const [videoRestrictions, setVideoRestrictions] = useState([]);
  const [restrictionsModalOpen, setRestrictionsModalOpen] = useState(false);
  const [videoBoundaries, setVideoBoundaries] = useState([]);
  const [boundariesModalOpen, setBoundariesModalOpen] = useState(false);
  const [videoBarriers, setVideoBarriers] = useState([]);
  const [barriersModalOpen, setBarriersModalOpen] = useState(false);
  const [videoObstacles, setVideoObstacles] = useState([]);
  const [obstaclesModalOpen, setObstaclesModalOpen] = useState(false);
  const [videoChallenges, setVideoChallenges] = useState([]);
  const [challengesModalOpen, setChallengesModalOpen] = useState(false);
  const [videoDifficulties, setVideoDifficulties] = useState([]);
  const [difficultiesModalOpen, setDifficultiesModalOpen] = useState(false);
  const [videoProblems, setVideoProblems] = useState([]);
  const [problemsModalOpen, setProblemsModalOpen] = useState(false);
  const [videoIssues, setVideoIssues] = useState([]);
  const [issuesModalOpen, setIssuesModalOpen] = useState(false);
  const [videoConcerns, setVideoConcerns] = useState([]);
  const [concernsModalOpen, setConcernsModalOpen] = useState(false);
  const [videoWorries, setVideoWorries] = useState([]);
  const [worriesModalOpen, setWorriesModalOpen] = useState(false);
  const [videoAnxieties, setVideoAnxieties] = useState([]);
  const [anxietiesModalOpen, setAnxietiesModalOpen] = useState(false);
  const [videoFears, setVideoFears] = useState([]);
  const [fearsModalOpen, setFearsModalOpen] = useState(false);
  const [videoPhobias, setVideoPhobias] = useState([]);
  const [phobiasModalOpen, setPhobiasModalOpen] = useState(false);
  const [videoTerrors, setVideoTerrors] = useState([]);
  const [terrorsModalOpen, setTerrorsModalOpen] = useState(false);
  const [videoNightmares, setVideoNightmares] = useState([]);
  const [nightmaresModalOpen, setNightmaresModalOpen] = useState(false);
  const [videoDreams, setVideoDreams] = useState([]);
  const [dreamsModalOpen, setDreamsModalOpen] = useState(false);
  const [videoFantasies, setVideoFantasies] = useState([]);
  const [fantasiesModalOpen, setFantasiesModalOpen] = useState(false);
  const [videoImaginations, setVideoImaginations] = useState([]);
  const [imaginationsModalOpen, setImaginationsModalOpen] = useState(false);
  const [videoCreativities, setVideoCreativities] = useState([]);
  const [creativitiesModalOpen, setCreativitiesModalOpen] = useState(false);
  const [videoInnovations, setVideoInnovations] = useState([]);
  const [innovationsModalOpen, setInnovationsModalOpen] = useState(false);
  const [videoInventions, setVideoInventions] = useState([]);
  const [inventionsModalOpen, setInventionsModalOpen] = useState(false);
  const [videoDiscoveries, setVideoDiscoveries] = useState([]);
  const [discoveriesModalOpen, setDiscoveriesModalOpen] = useState(false);
  const [videoExplorations, setVideoExplorations] = useState([]);
  const [explorationsModalOpen, setExplorationsModalOpen] = useState(false);
  const [videoAdventures, setVideoAdventures] = useState([]);
  const [adventuresModalOpen, setAdventuresModalOpen] = useState(false);
  const [videoJourneys, setVideoJourneys] = useState([]);
  const [journeysModalOpen, setJourneysModalOpen] = useState(false);
  const [videoTravels, setVideoTravels] = useState([]);
  const [travelsModalOpen, setTravelsModalOpen] = useState(false);
  const [videoTrips, setVideoTrips] = useState([]);
  const [tripsModalOpen, setTripsModalOpen] = useState(false);
  const [videoVacations, setVideoVacations] = useState([]);
  const [vacationsModalOpen, setVacationsModalOpen] = useState(false);
  const [videoHolidays, setVideoHolidays] = useState([]);
  const [holidaysModalOpen, setHolidaysModalOpen] = useState(false);
  const [videoBreaks, setVideoBreaks] = useState([]);
  const [breaksModalOpen, setBreaksModalOpen] = useState(false);
  const [videoRests, setVideoRests] = useState([]);
  const [restsModalOpen, setRestsModalOpen] = useState(false);
  const [videoRelaxations, setVideoRelaxations] = useState([]);
  const [relaxationsModalOpen, setRelaxationsModalOpen] = useState(false);
  const [videoMeditations, setVideoMeditations] = useState([]);
  const [meditationsModalOpen, setMeditationsModalOpen] = useState(false);
  const [videoReflections, setVideoReflections] = useState([]);
  const [reflectionsModalOpen, setReflectionsModalOpen] = useState(false);
  const [videoContemplations, setVideoContemplations] = useState([]);
  const [contemplationsModalOpen, setContemplationsModalOpen] = useState(false);
  const [videoMuses, setVideoMuses] = useState([]);
  const [musesModalOpen, setMusesModalOpen] = useState(false);
  const [videoInspirations, setVideoInspirations] = useState([]);
  const [inspirationsModalOpen, setInspirationsModalOpen] = useState(false);
  const [videoMotivations, setVideoMotivations] = useState([]);
  const [motivationsModalOpen, setMotivationsModalOpen] = useState(false);
  const [videoDedication, setVideoDedication] = useState([]);
  const [dedicationModalOpen, setDedicationModalOpen] = useState(false);
  const [videoCommitment, setVideoCommitment] = useState([]);
  const [commitmentModalOpen, setCommitmentModalOpen] = useState(false);
  const [videoDevotion, setVideoDevotion] = useState([]);
  const [devotionModalOpen, setDevotionModalOpen] = useState(false);
  const [videoPassion, setVideoPassion] = useState([]);
  const [passionModalOpen, setPassionModalOpen] = useState(false);
  const [videoEnthusiasm, setVideoEnthusiasm] = useState([]);
  const [enthusiasmModalOpen, setEnthusiasmModalOpen] = useState(false);
  const [videoExcitement, setVideoExcitement] = useState([]);
  const [excitementModalOpen, setExcitementModalOpen] = useState(false);
  const [videoThrill, setVideoThrill] = useState([]);
  const [thrillModalOpen, setThrillModalOpen] = useState(false);
  const [videoRush, setVideoRush] = useState([]);
  const [rushModalOpen, setRushModalOpen] = useState(false);
  const [videoHigh, setVideoHigh] = useState([]);
  const [highModalOpen, setHighModalOpen] = useState(false);
  const [videoEuphoria, setVideoEuphoria] = useState([]);
  const [euphoriaModalOpen, setEuphoriaModalOpen] = useState(false);
  const [videoBliss, setVideoBliss] = useState([]);
  const [blissModalOpen, setBlissModalOpen] = useState(false);
  const [videoEcstasy, setVideoEcstasy] = useState([]);
  const [ecstasyModalOpen, setEcstasyModalOpen] = useState(false);
  const [videoRapture, setVideoRapture] = useState([]);
  const [raptureModalOpen, setRaptureModalOpen] = useState(false);
  const [videoDelight, setVideoDelight] = useState([]);
  const [delightModalOpen, setDelightModalOpen] = useState(false);
  const [videoJoy, setVideoJoy] = useState([]);
  const [joyModalOpen, setJoyModalOpen] = useState(false);
  const [videoHappiness, setVideoHappiness] = useState([]);
  const [happinessModalOpen, setHappinessModalOpen] = useState(false);
  const [videoPleasure, setVideoPleasure] = useState([]);
  const [pleasureModalOpen, setPleasureModalOpen] = useState(false);
  const [videoSatisfaction, setVideoSatisfaction] = useState([]);
  const [satisfactionModalOpen, setSatisfactionModalOpen] = useState(false);
  const [videoContentment, setVideoContentment] = useState([]);
  const [contentmentModalOpen, setContentmentModalOpen] = useState(false);
  const [videoPeace, setVideoPeace] = useState([]);
  const [peaceModalOpen, setPeaceModalOpen] = useState(false);
  const [videoSerenity, setVideoSerenity] = useState([]);
  const [serenityModalOpen, setSerenityModalOpen] = useState(false);
  const [videoTranquility, setVideoTranquility] = useState([]);
  const [tranquilityModalOpen, setTranquilityModalOpen] = useState(false);
  const [videoCalm, setVideoCalm] = useState([]);
  const [calmModalOpen, setCalmModalOpen] = useState(false);
  const [videoQuiet, setVideoQuiet] = useState([]);
  const [quietModalOpen, setQuietModalOpen] = useState(false);
  const [videoStillness, setVideoStillness] = useState([]);
  const [stillnessModalOpen, setStillnessModalOpen] = useState(false);
  const [videoSilence, setVideoSilence] = useState([]);
  const [silenceModalOpen, setSilenceModalOpen] = useState(false);
  const [videoSolitude, setVideoSolitude] = useState([]);
  const [solitudeModalOpen, setSolitudeModalOpen] = useState(false);
  const [videoIsolation, setVideoIsolation] = useState([]);
  const [isolationModalOpen, setIsolationModalOpen] = useState(false);
  const [videoLoneliness, setVideoLoneliness] = useState([]);
  const [lonelinessModalOpen, setLonelinessModalOpen] = useState(false);
  const [videoEmptiness, setVideoEmptiness] = useState([]);
  const [emptinessModalOpen, setEmptinessModalOpen] = useState(false);
  const [videoVoid, setVideoVoid] = useState([]);
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [videoNothingness, setVideoNothingness] = useState([]);
  const [nothingnessModalOpen, setNothingnessModalOpen] = useState(false);
  const [videoOblivion, setVideoOblivion] = useState([]);
  const [oblivionModalOpen, setOblivionModalOpen] = useState(false);
  const [videoAnnihilation, setVideoAnnihilation] = useState([]);
  const [annihilationModalOpen, setAnnihilationModalOpen] = useState(false);
  const [videoDestruction, setVideoDestruction] = useState([]);
  const [destructionModalOpen, setDestructionModalOpen] = useState(false);
  const [videoDevastation, setVideoDevastation] = useState([]);
  const [devastationModalOpen, setDevastationModalOpen] = useState(false);
  const [videoRuin, setVideoRuin] = useState([]);
  const [ruinModalOpen, setRuinModalOpen] = useState(false);
  const [videoCollapse, setVideoCollapse] = useState([]);
  const [collapseModalOpen, setCollapseModalOpen] = useState(false);
  const [videoBreakdown, setVideoBreakdown] = useState([]);
  const [breakdownModalOpen, setBreakdownModalOpen] = useState(false);
  const [videoFailure, setVideoFailure] = useState([]);
  const [failureModalOpen, setFailureModalOpen] = useState(false);
  const [videoDefeat, setVideoDefeat] = useState([]);
  const [defeatModalOpen, setDefeatModalOpen] = useState(false);
  const [videoLoss, setVideoLoss] = useState([]);
  const [lossModalOpen, setLossModalOpen] = useState(false);
  const [videoMisfortune, setVideoMisfortune] = useState([]);
  const [misfortuneModalOpen, setMisfortuneModalOpen] = useState(false);
  const [videoDisaster, setVideoDisaster] = useState([]);
  const [disasterModalOpen, setDisasterModalOpen] = useState(false);
  const [videoCatastrophe, setVideoCatastrophe] = useState([]);
  const [catastropheModalOpen, setCatastropheModalOpen] = useState(false);
  const [videoTragedy, setVideoTragedy] = useState([]);
  const [tragedyModalOpen, setTragedyModalOpen] = useState(false);
  const [videoCalamity, setVideoCalamity] = useState([]);
  const [calamityModalOpen, setCalamityModalOpen] = useState(false);
  const [videoAdversity, setVideoAdversity] = useState([]);
  const [adversityModalOpen, setAdversityModalOpen] = useState(false);
  const [videoHardship, setVideoHardship] = useState([]);
  const [hardshipModalOpen, setHardshipModalOpen] = useState(false);
  const [videoDifficulty, setVideoDifficulty] = useState([]);
  const [difficultyModalOpen, setDifficultyModalOpen] = useState(false);
  const [videoStruggle, setVideoStruggle] = useState([]);
  const [struggleModalOpen, setStruggleModalOpen] = useState(false);
  const [videoEffort, setVideoEffort] = useState([]);
  const [effortModalOpen, setEffortModalOpen] = useState(false);
  const [videoEndeavor, setVideoEndeavor] = useState([]);
  const [endeavorModalOpen, setEndeavorModalOpen] = useState(false);
  const [videoAttempt, setVideoAttempt] = useState([]);
  const [attemptModalOpen, setAttemptModalOpen] = useState(false);
  const [videoTrial, setVideoTrial] = useState([]);
  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [videoTest, setVideoTest] = useState([]);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [videoExperiment, setVideoExperiment] = useState([]);
  const [experimentModalOpen, setExperimentModalOpen] = useState(false);
  const [videoResearch, setVideoResearch] = useState([]);
  const [researchModalOpen, setResearchModalOpen] = useState(false);
  const [videoStudy, setVideoStudy] = useState([]);
  const [studyModalOpen, setStudyModalOpen] = useState(false);
  const [videoInvestigation, setVideoInvestigation] = useState([]);
  const [investigationModalOpen, setInvestigationModalOpen] = useState(false);
  const [videoInquiry, setVideoInquiry] = useState([]);
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [videoExploration, setVideoExploration] = useState([]);
  const [explorationModalOpen, setExplorationModalOpen] = useState(false);
  const [videoDiscovery, setVideoDiscovery] = useState([]);
  const [discoveryModalOpen, setDiscoveryModalOpen] = useState(false);
  const [videoFinding, setVideoFinding] = useState([]);
  const [findingModalOpen, setFindingModalOpen] = useState(false);
  const [videoResult, setVideoResult] = useState([]);
  const [resultModalOpen, setResultModalOpen] = useState(false);
  const [videoOutcome, setVideoOutcome] = useState([]);
  const [outcomeModalOpen, setOutcomeModalOpen] = useState(false);
  const [videoConsequence, setVideoConsequence] = useState([]);
  const [consequenceModalOpen, setConsequenceModalOpen] = useState(false);
  const [videoEffect, setVideoEffect] = useState([]);
  const [effectModalOpen, setEffectModalOpen] = useState(false);
  const [videoImpact, setVideoImpact] = useState([]);
  const [impactModalOpen, setImpactModalOpen] = useState(false);
  const [videoInfluence, setVideoInfluence] = useState([]);
  const [influenceModalOpen, setInfluenceModalOpen] = useState(false);
  const [videoImpression, setVideoImpression] = useState([]);
  const [impressionModalOpen, setImpressionModalOpen] = useState(false);
  const [videoMark, setVideoMark] = useState([]);
  const [markModalOpen, setMarkModalOpen] = useState(false);
  const [videoTrace, setVideoTrace] = useState([]);
  const [traceModalOpen, setTraceModalOpen] = useState(false);
  const [videoEvidence, setVideoEvidence] = useState([]);
  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [videoProof, setVideoProof] = useState([]);
  const [proofModalOpen, setProofModalOpen] = useState(false);
  const [videoConfirmation, setVideoConfirmation] = useState([]);
  const [confirmationModalOpen, setConfirmationModalOpen] = useState(false);
  const [videoVerification, setVideoVerification] = useState([]);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [videoValidation, setVideoValidation] = useState([]);
  const [validationModalOpen, setValidationModalOpen] = useState(false);
  const [videoAuthentication, setVideoAuthentication] = useState([]);
  const [authenticationModalOpen, setAuthenticationModalOpen] = useState(false);
  const [videoAuthorization, setVideoAuthorization] = useState([]);
  const [authorizationModalOpen, setAuthorizationModalOpen] = useState(false);
  const [videoPermission, setVideoPermission] = useState([]);
  const [permissionModalOpen, setPermissionModalOpen] = useState(false);
  const [videoApproval, setVideoApproval] = useState([]);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [videoAcceptance, setVideoAcceptance] = useState([]);
  const [acceptanceModalOpen, setAcceptanceModalOpen] = useState(false);
  const [videoAgreement, setVideoAgreement] = useState([]);
  const [agreementModalOpen, setAgreementModalOpen] = useState(false);
  const [videoConsent, setVideoConsent] = useState([]);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [videoAssent, setVideoAssent] = useState([]);
  const [assentModalOpen, setAssentModalOpen] = useState(false);
  const [videoAccord, setVideoAccord] = useState([]);
  const [accordModalOpen, setAccordModalOpen] = useState(false);
  const [videoConcord, setVideoConcord] = useState([]);
  const [concordModalOpen, setConcordModalOpen] = useState(false);
  const [videoHarmony, setVideoHarmony] = useState([]);
  const [harmonyModalOpen, setHarmonyModalOpen] = useState(false);
  const [videoBalance, setVideoBalance] = useState([]);
  const [balanceModalOpen, setBalanceModalOpen] = useState(false);
  const [videoEquilibrium, setVideoEquilibrium] = useState([]);
  const [equilibriumModalOpen, setEquilibriumModalOpen] = useState(false);
  const [videoStability, setVideoStability] = useState([]);
  const [stabilityModalOpen, setStabilityModalOpen] = useState(false);
  const [videoSecurity, setVideoSecurity] = useState([]);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [videoSafety, setVideoSafety] = useState([]);
  const [safetyModalOpen, setSafetyModalOpen] = useState(false);
  const [videoProtection, setVideoProtection] = useState([]);
  const [protectionModalOpen, setProtectionModalOpen] = useState(false);
  const [videoDefense, setVideoDefense] = useState([]);
  const [defenseModalOpen, setDefenseModalOpen] = useState(false);
  const [videoGuard, setVideoGuard] = useState([]);
  const [guardModalOpen, setGuardModalOpen] = useState(false);
  const [videoShield, setVideoShield] = useState([]);
  const [shieldModalOpen, setShieldModalOpen] = useState(false);
  const [videoBarrier, setVideoBarrier] = useState([]);
  const [barrierModalOpen, setBarrierModalOpen] = useState(false);
  const [videoObstacle, setVideoObstacle] = useState([]);
  const [obstacleModalOpen, setObstacleModalOpen] = useState(false);
  const [videoHindrance, setVideoHindrance] = useState([]);
  const [hindranceModalOpen, setHindranceModalOpen] = useState(false);
  const [videoImpediment, setVideoImpediment] = useState([]);
  const [impedimentModalOpen, setImpedimentModalOpen] = useState(false);
  const [videoBlockage, setVideoBlockage] = useState([]);
  const [blockageModalOpen, setBlockageModalOpen] = useState(false);
  const [videoObstruction, setVideoObstruction] = useState([]);
  const [obstructionModalOpen, setObstructionModalOpen] = useState(false);
  const [videoInterference, setVideoInterference] = useState([]);
  const [interferenceModalOpen, setInterferenceModalOpen] = useState(false);
  const [videoDisturbance, setVideoDisturbance] = useState([]);
  const [disturbanceModalOpen, setDisturbanceModalOpen] = useState(false);
  const [videoInterruption, setVideoInterruption] = useState([]);
  const [interruptionModalOpen, setInterruptionModalOpen] = useState(false);
  const [videoDisruption, setVideoDisruption] = useState([]);
  const [disruptionModalOpen, setDisruptionModalOpen] = useState(false);
  const [videoPerturbation, setVideoPerturbation] = useState([]);
  const [perturbationModalOpen, setPerturbationModalOpen] = useState(false);
  const [videoFluctuation, setVideoFluctuation] = useState([]);
  const [fluctuationModalOpen, setFluctuationModalOpen] = useState(false);
  const [videoVariation, setVideoVariation] = useState([]);
  const [variationModalOpen, setVariationModalOpen] = useState(false);
  const [videoModification, setVideoModification] = useState([]);
  const [modificationModalOpen, setModificationModalOpen] = useState(false);
  const [videoAlteration, setVideoAlteration] = useState([]);
  const [alterationModalOpen, setAlterationModalOpen] = useState(false);
  const [videoChange, setVideoChange] = useState([]);
  const [changeModalOpen, setChangeModalOpen] = useState(false);
  const [videoTransformation, setVideoTransformation] = useState([]);
  const [transformationModalOpen, setTransformationModalOpen] = useState(false);
  const [videoMetamorphosis, setVideoMetamorphosis] = useState([]);
  const [metamorphosisModalOpen, setMetamorphosisModalOpen] = useState(false);
  const [videoEvolution, setVideoEvolution] = useState([]);
  const [evolutionModalOpen, setEvolutionModalOpen] = useState(false);
  const [videoDevelopment, setVideoDevelopment] = useState([]);
  const [developmentModalOpen, setDevelopmentModalOpen] = useState(false);
  const [videoProgress, setVideoProgress] = useState([]);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [videoAdvancement, setVideoAdvancement] = useState([]);
  const [advancementModalOpen, setAdvancementModalOpen] = useState(false);
  const [videoImprovement, setVideoImprovement] = useState([]);
  const [improvementModalOpen, setImprovementModalOpen] = useState(false);
  const [videoEnhancement, setVideoEnhancement] = useState([]);
  const [enhancementModalOpen, setEnhancementModalOpen] = useState(false);
  const [videoUpgrade, setVideoUpgrade] = useState([]);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [videoUpdate, setVideoUpdate] = useState([]);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [videoRevision, setVideoRevision] = useState([]);
  const [revisionModalOpen, setRevisionModalOpen] = useState(false);
  const [videoCorrection, setVideoCorrection] = useState([]);
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [videoAdjustment, setVideoAdjustment] = useState([]);
  const [adjustmentModalOpen, setAdjustmentModalOpen] = useState(false);
  const [videoAdaptation, setVideoAdaptation] = useState([]);
  const [adaptationModalOpen, setAdaptationModalOpen] = useState(false);
  const [videoAcclimatization, setVideoAcclimatization] = useState([]);
  const [acclimatizationModalOpen, setAcclimatizationModalOpen] = useState(false);
  const [videoAccommodation, setVideoAccommodation] = useState([]);
  const [accommodationModalOpen, setAccommodationModalOpen] = useState(false);
  const [videoConformity, setVideoConformity] = useState([]);
  const [conformityModalOpen, setConformityModalOpen] = useState(false);
  const [videoCompliance, setVideoCompliance] = useState([]);
  const [complianceModalOpen, setComplianceModalOpen] = useState(false);
  const [videoObedience, setVideoObedience] = useState([]);
  const [obedienceModalOpen, setObedienceModalOpen] = useState(false);
  const [videoSubmission, setVideoSubmission] = useState([]);
  const [submissionModalOpen, setSubmissionModalOpen] = useState(false);
  const [videoSurrender, setVideoSurrender] = useState([]);
  const [surrenderModalOpen, setSurrenderModalOpen] = useState(false);
  const [videoYielding, setVideoYielding] = useState([]);
  const [yieldingModalOpen, setYieldingModalOpen] = useState(false);
  const [videoResignation, setVideoResignation] = useState([]);
  const [resignationModalOpen, setResignationModalOpen] = useState(false);
  const [videoAcceptance, setVideoAcceptance] = useState([]);
  const [acceptanceModalOpen, setAcceptanceModalOpen] = useState(false);
  const [videoApproval, setVideoApproval] = useState([]);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [videoEndorsement, setVideoEndorsement] = useState([]);
  const [endorsementModalOpen, setEndorsementModalOpen] = useState(false);
  const [videoSupport, setVideoSupport] = useState([]);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [videoBacking, setVideoBacking] = useState([]);
  const [backingModalOpen, setBackingModalOpen] = useState(false);
  const [videoAssistance, setVideoAssistance] = useState([]);
  const [assistanceModalOpen, setAssistanceModalOpen] = useState(false);
  const [videoAid, setVideoAid] = useState([]);
  const [aidModalOpen, setAidModalOpen] = useState(false);
  const [videoHelp, setVideoHelp] = useState([]);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [videoService, setVideoService] = useState([]);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [videoBenefit, setVideoBenefit] = useState([]);
  const [benefitModalOpen, setBenefitModalOpen] = useState(false);
  const [videoAdvantage, setVideoAdvantage] = useState([]);
  const [advantageModalOpen, setAdvantageModalOpen] = useState(false);
  const [videoProfit, setVideoProfit] = useState([]);
  const [profitModalOpen, setProfitModalOpen] = useState(false);
  const [videoGain, setVideoGain] = useState([]);
  const [gainModalOpen, setGainModalOpen] = useState(false);
  const [videoWin, setVideoWin] = useState([]);
  const [winModalOpen, setWinModalOpen] = useState(false);
  const [videoSuccess, setVideoSuccess] = useState([]);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [videoTriumph, setVideoTriumph] = useState([]);
  const [triumphModalOpen, setTriumphModalOpen] = useState(false);
  const [videoVictory, setVideoVictory] = useState([]);
  const [victoryModalOpen, setVictoryModalOpen] = useState(false);
  const [videoConquest, setVideoConquest] = useState([]);
  const [conquestModalOpen, setConquestModalOpen] = useState(false);
  const [videoDefeat, setVideoDefeat] = useState([]);
  const [defeatModalOpen, setDefeatModalOpen] = useState(false);
  const [videoLoss, setVideoLoss] = useState([]);
  const [lossModalOpen, setLossModalOpen] = useState(false);
  const [videoFailure, setVideoFailure] = useState([]);
  const [failureModalOpen, setFailureModalOpen] = useState(false);
  const [videoSetback, setVideoSetback] = useState([]);
  const [setbackModalOpen, setSetbackModalOpen] = useState(false);
  const [videoObstacle, setVideoObstacle] = useState([]);
  const [obstacleModalOpen, setObstacleModalOpen] = useState(false);
  const [videoBarrier, setVideoBarrier] = useState([]);
  const [barrierModalOpen, setBarrierModalOpen] = useState(false);
  const [videoHindrance, setVideoHindrance] = useState([]);
  const [hindranceModalOpen, setHindranceModalOpen] = useState(false);
  const [videoImpediment, setVideoImpediment] = useState([]);
  const [impedimentModalOpen, setImpedimentModalOpen] = useState(false);
  const [videoBlockage, setVideoBlockage] = useState([]);
  const [blockageModalOpen, setBlockageModalOpen] = useState(false);
  const [videoObstruction, setVideoObstruction] = useState([]);
  const [obstructionModalOpen, setObstructionModalOpen] = useState(false);
  const [videoInterference, setVideoInterference] = useState([]);
  const [interferenceModalOpen, setInterferenceModalOpen] = useState(false);
  const [videoDisturbance, setVideoDisturbance] = useState([]);
  const [disturbanceModalOpen, setDisturbanceModalOpen] = useState(false);
  const [videoInterruption, setVideoInterruption] = useState([]);
  const [interruptionModalOpen, setInterruptionModalOpen] = useState(false);
  const [videoDisruption, setVideoDisruption] = useState([]);
  const [disruptionModalOpen, setDisruptionModalOpen] = useState(false);
  const [videoPerturbation, setVideoPerturbation] = useState([]);
  const [perturbationModalOpen, setPerturbationModalOpen] = useState(false);
  const [videoFluctuation, setVideoFluctuation] = useState([]);
  const [fluctuationModalOpen, setFluctuationModalOpen] = useState(false);
  const [videoVariation, setVideoVariation] = useState([]);
  const [variationModalOpen, setVariationModalOpen] = useState(false);
  const [videoModification, setVideoModification] = useState([]);
  const [modificationModalOpen, setModificationModalOpen] = useState(false);
  const [videoAlteration, setVideoAlteration] = useState([]);
  const [alterationModalOpen, setAlterationModalOpen] = useState(false);
  const [videoChange, setVideoChange] = useState([]);
  const [changeModalOpen, setChangeModalOpen] = useState(false);
  const [videoTransformation, setVideoTransformation] = useState([]);
  const [transformationModalOpen, setTransformationModalOpen] = useState(false);
  const [videoMetamorphosis, setVideoMetamorphosis] = useState([]);
  const [metamorphosisModalOpen, setMetamorphosisModalOpen] = useState(false);
  const [videoEvolution, setVideoEvolution] = useState([]);
  const [evolutionModalOpen, setEvolutionModalOpen] = useState(false);
  const [videoDevelopment, setVideoDevelopment] = useState([]);
  const [developmentModalOpen, setDevelopmentModalOpen] = useState(false);
  const [videoProgress, setVideoProgress] = useState([]);
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [videoAdvancement, setVideoAdvancement] = useState([]);
  const [advancementModalOpen, setAdvancementModalOpen] = useState(false);
  const [videoImprovement, setVideoImprovement] = useState([]);
  const [improvementModalOpen, setImprovementModalOpen] = useState(false);
  const [videoEnhancement, setVideoEnhancement] = useState([]);
  const [enhancementModalOpen, setEnhancementModalOpen] = useState(false);
  const [videoUpgrade, setVideoUpgrade] = useState([]);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [videoUpdate, setVideoUpdate] = useState([]);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [videoRevision, setVideoRevision] = useState([]);
  const [revisionModalOpen, setRevisionModalOpen] = useState(false);
  const [videoCorrection, setVideoCorrection] = useState([]);
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [videoAdjustment, setVideoAdjustment] = useState([]);
  const [adjustmentModalOpen, setAdjustmentModalOpen] = useState(false);
  const [videoAdaptation, setVideoAdaptation] = useState([]);
  const [adaptationModalOpen, setAdaptationModalOpen] = useState(false);
  const [videoAcclimatization, setVideoAcclimatization] = useState([]);
  const [acclimatizationModalOpen, setAcclimatizationModalOpen] = useState(false);
  const [videoAccommodation, setVideoAccommodation] = useState([]);
  const [accommodationModalOpen, setAccommodationModalOpen] = useState(false);
  const [videoConformity, setVideoConformity] = useState([]);
  const [conformityModalOpen, setConformityModalOpen] = useState(false);
  const [videoCompliance, setVideoCompliance] = useState([]);
  const [complianceModalOpen, setComplianceModalOpen] = useState(false);
  const [videoObedience, setVideoObedience] = useState([]);
  const [obedienceModalOpen, setObedienceModalOpen] = useState(false);
  const [videoSubmission, setVideoSubmission] = useState([]);
  const [submissionModalOpen, setSubmissionModalOpen] = useState(false);
  const [videoSurrender, setVideoSurrender] = useState([]);
  const [surrenderModalOpen, setSurrenderModalOpen] = useState(false);
  const [videoYielding, setVideoYielding] = useState([]);
  const [yieldingModalOpen, setYieldingModalOpen] = useState(false);
  const [videoResignation, setVideoResignation] = useState([]);
  const [resignationModalOpen, setResignationModalOpen] = useState(false);
  const [videoAcceptance, setVideoAcceptance] = useState([]);
  const [acceptanceModalOpen, setAcceptanceModalOpen] = useState(false);
  const [videoApproval, setVideoApproval] = useState([]);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [videoEndorsement, setVideoEndorsement] = useState([]);
  const [endorsementModalOpen, setEndorsementModalOpen] = useState(false);
  const [videoSupport, setVideoSupport] = useState([]);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [videoBacking, setVideoBacking] = useState([]);
  const [backingModalOpen, setBackingModalOpen] = useState(false);
  const [videoAssistance, setVideoAssistance] = useState([]);
  const [assistanceModalOpen, setAssistanceModalOpen] = useState(false);
  const [videoAid, setVideoAid] = useState([]);
  const [aidModalOpen, setAidModalOpen] = useState(false);
  const [videoHelp, setVideoHelp] = useState([]);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [videoService, setVideoService] = useState([]);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [videoBenefit, setVideoBenefit] = useState([]);
  const [benefitModalOpen, setBenefitModalOpen] = useState(false);
  const [videoAdvantage, setVideoAdvantage] = useState([]);
  const [advantageModalOpen, setAdvantageModalOpen] = useState(false);
  const [videoProfit, setVideoProfit] = useState([]);
  const [profitModalOpen, setProfitModalOpen] = useState(false);
  const [videoGain, setVideoGain] = useState([]);
  const [gainModalOpen, setGainModalOpen] = useState(false);
  const [videoWin, setVideoWin] = useState([]);
  const [winModalOpen, setWinModalOpen] = useState(false);
  const [videoSuccess, setVideoSuccess] = useState([]);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [videoTriumph, setVideoTriumph] = useState([]);
  const [triumphModalOpen, setTriumphModalOpen] = useState(false);
  const [videoVictory, setVideoVictory] = useState([]);
  const [victoryModalOpen, setVictoryModalOpen] = useState(false);
  const [videoConquest, setVideoConquest] = useState([]);
  const [conquestModalOpen, setConquestModalOpen] = useState(false);

  // realtime via WS
  const wsRef = useRef(null);
  const [liveViewers, setLiveViewers] = useState({});

  // hearts animation state
  const [hearts, setHearts] = useState([]);

  // throttle loading new pages
  const loadingRef = useRef(false);

  // Emojis for comments
  const emojis = ["😀", "😂", "😍", "🥰", "😎", "🤔", "😭", "😡", "👍", "👎", "❤️", "🔥", "✨", "🎉", "🤩"];

  // ------------------ Fetch banned words ------------------
  const fetchBannedWords = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/admin/banned-words`);
      setBannedWords(res.data || []);
    } catch (err) {
      console.error("Failed to fetch banned words:", err);
    }
  }, []);

  // ------------------ Fetch page helper ------------------
  const fetchPage = useCallback(async (p) => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    try {
      const res = await axios.get(`${API_BASE}/shorts?page=${p}&size=${PAGE_SIZE}`);
      const items = res.data || [];
      setVideos(prev => [...prev, ...items]);
      setHasMore(items.length === PAGE_SIZE);
      setPage(p);
    } catch (err) {
      console.error("Failed to load shorts page:", err);
      setHasMore(false);
    } finally {
      loadingRef.current = false;
    }
  }, [hasMore]);

  // Fetch trending hashtags
  const fetchTrendingHashtags = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/trending/hashtags`);
      setTrendingHashtags(res.data || []);
    } catch (err) {
      console.error("Failed to fetch trending hashtags:", err);
    }
  }, []);

  // Fetch effects
  const fetchEffects = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/effects`);
      setVideoEffects(res.data || []);
    } catch (err) {
      console.error("Failed to fetch effects:", err);
    }
  }, []);

  // Fetch voice effects
  const fetchVoiceEffects = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/voice-effects`);
      setVoiceEffects(res.data || []);
    } catch (err) {
      console.error("Failed to fetch voice effects:", err);
    }
  }, []);

  // Fetch templates
  const fetchTemplates = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/templates`);
      setTemplates(res.data || []);
    } catch (err) {
      console.error("Failed to fetch templates:", err);
    }
  }, []);

  // Fetch challenges
  const fetchChallenges = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/challenges`);
      setChallenges(res.data || []);
    } catch (err) {
      console.error("Failed to fetch challenges:", err);
    }
  }, []);

  // Fetch AR effects
  const fetchArEffects = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/ar-effects`);
      setArEffects(res.data || []);
    } catch (err) {
      console.error("Failed to fetch AR effects:", err);
    }
  }, []);

  // initial load
  useEffect(() => {
    fetchPage(0);
    fetchTrendingHashtags();
    fetchBannedWords();
    fetchEffects();
    fetchVoiceEffects();
    fetchTemplates();
    fetchChallenges();
    fetchArEffects();
  }, [fetchPage, fetchTrendingHashtags, fetchBannedWords, fetchEffects, fetchVoiceEffects, fetchTemplates, fetchChallenges, fetchArEffects]);

  // ------------------ WebSocket realtime setup ------------------
  useEffect(() => {
    if (!WS_URL) return;
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.addEventListener("open", () => {
      console.log("WS connected");
      ws.send(JSON.stringify({ type: "hello", payload: "client-connected" }));
    });

    ws.addEventListener("message", (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === "viewer_count") {
          setLiveViewers(prev => ({ ...prev, [msg.payload.videoId]: msg.payload.count }));
        } else if (msg.type === "comment") {
          if (commentModalOpen && comments.length && comments[0]?.videoId === msg.payload.videoId) {
            setComments(prev => [...prev, msg.payload.comment]);
          }
        } else if (msg.type === "like") {
          setVideos(prev => prev.map(v => v.id === msg.payload.videoId ? ({ ...v, likes: (v.likes||0) + 1 }) : v));
        } else if (msg.type === "new_short") {
          setVideos(prev => [msg.payload.video, ...prev]);
        } else if (msg.type === "duet") {
          setVideos(prev => [msg.payload.video, ...prev]);
        } else if (msg.type === "stitch") {
          setVideos(prev => [msg.payload.video, ...prev]);
        } else if (msg.type === "reaction") {
          setVideos(prev => [msg.payload.video, ...prev]);
        } else if (msg.type === "super_chat") {
          setSuperChats(prev => [...prev, msg.payload.superChat]);
        } else if (msg.type === "gift") {
          setGifts(prev => [...prev, msg.payload.gift]);
        }
      } catch (err) {
        console.error("WS message parse error:", err);
      }
    });

    ws.addEventListener("close", () => {
      console.log("WS disconnected");
    });

    return () => ws.close();
  }, [commentModalOpen, comments]);

  // ------------------ Auto-play only current video, pause others ------------------
  useEffect(() => {
    videoRefs.current.forEach((el, idx) => {
      if (!el) return;
      if (idx === currentIndex) {
        el.play().catch(() => {});
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "viewing", payload: { videoId: videos[idx]?.id } }));
        } else {
          const id = videos[idx]?.id;
          if (id) setLiveViewers(prev => ({ ...prev, [id]: (prev[id]||0) + 1 }));
        }
        fetchRelatedVideos(videos[idx]?.id);
      } else {
        el.pause();
        el.currentTime = 0;
      }
    });
  }, [currentIndex, videos]);

  // Fetch related videos
  const fetchRelatedVideos = async (videoId) => {
    if (!videoId) return;
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/related`);
      setRelatedVideos(res.data || []);
    } catch (err) {
      console.error("Failed to fetch related videos:", err);
    }
  };

  // ------------------ Input handlers: touch, wheel, keys, mouse drag ------------------
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);
  const mouseStartY = useRef(0);

  const handleTouchStart = (e) => touchStartY.current = e.touches[0].clientY;
  const handleTouchMove = (e) => touchEndY.current = e.touches[0].clientY;
  const handleTouchEnd = () => {
    const diff = touchStartY.current - touchEndY.current;
    if (diff > 60 && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
    if (diff < -60 && currentIndex > 0) setCurrentIndex(i => i - 1);
  };

  useEffect(() => {
    const handleWheel = (e) => {
      if (Math.abs(e.deltaY) < 30) return;
      if (e.deltaY > 0 && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
      if (e.deltaY < 0 && currentIndex > 0) setCurrentIndex(i => i - 1);
    };
    const handleKey = (e) => {
      if (e.key === "ArrowDown" && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
      if (e.key === "ArrowUp" && currentIndex > 0) setCurrentIndex(i => i - 1);
      if (e.key === " " && videos[currentIndex]) {
        e.preventDefault();
        togglePlayPause();
      }
      if (e.key === "m" && videos[currentIndex]) {
        toggleMute();
      }
      if (e.key === "d" && videos[currentIndex]) {
        openDuetModal(videos[currentIndex]);
      }
      if (e.key === "s" && videos[currentIndex]) {
        openStitchModal(videos[currentIndex]);
      }
      if (e.key === "p" && videos[currentIndex]) {
        togglePipMode();
      }
    };
    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKey);
    };
  }, [currentIndex, videos.length]);

  const handleMouseDown = (e) => mouseStartY.current = e.clientY;
  const handleMouseUp = (e) => {
    const diff = mouseStartY.current - e.clientY;
    if (diff > 60 && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
    if (diff < -60 && currentIndex > 0) setCurrentIndex(i => i - 1);
  };

  // ------------------ Video controls ------------------
  const togglePlayPause = () => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    if (isPaused) {
      video.play();
      setIsPaused(false);
    } else {
      video.pause();
      setIsPaused(true);
    }
  };

  const toggleMute = () => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    video.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleVideoTimeUpdate = () => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    const progress = (video.currentTime / video.duration) * 100;
    setVideoProgress(progress);
  };

  const handleVideoSeek = (e) => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    video.currentTime = pos * video.duration;
  };

  const changePlaybackSpeed = () => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const currentIndex = speeds.indexOf(playbackRate);
    const nextIndex = (currentIndex + 1) % speeds.length;
    const newSpeed = speeds[nextIndex];
    
    video.playbackRate = newSpeed;
    setPlaybackRate(newSpeed);
  };

  // ------------------ Double-tap like animation + backend like call ------------------
  const lastTapRef = useRef(0);
  const handleDoubleTap = async (e, video, idx) => {
    const now = Date.now();
    if (now - lastTapRef.current < 350) {
      try {
        await axios.post(`${API_BASE}/shorts/${video.id}/like`);
      } catch (err) { console.error("like error", err); }
      setVideos(prev => prev.map((v, i) => i === idx ? ({ ...v, likes: (v.likes||0) + 1 }) : v));

      const rect = e.target.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      createHeartsBurst(x / rect.width, y / rect.height);
    }
    lastTapRef.current = now;
  };

  const createHeartsBurst = (relX = 0.5, relY = 0.5) => {
    const t = Date.now();
    const newHearts = Array.from({length: 8}).map((_, i) => ({
      id: `${t}-${i}`,
      x: relX + (Math.random() - 0.5) * 0.15,
      y: relY + (Math.random() - 0.5) * 0.1,
      size: 18 + Math.random() * 16,
      rotate: Math.random() * 60 - 30,
      createdAt: t
    }));
    setHearts(prev => [...prev, ...newHearts]);
    setTimeout(() => setHearts(prev => prev.filter(h => h.createdAt !== t)), 1400);
  };

  // ------------------ Like, comment, share, bookmark ------------------
  const likeVideo = async (video, idx) => {
    try {
      await axios.post(`${API_BASE}/shorts/${video.id}/like`);
    } catch (err) { console.error("like error", err); }
    setVideos(prev => prev.map((v, i) => i === idx ? ({ ...v, likes: (v.likes||0) + 1 }) : v));
  };

  const bookmarkVideo = async (video, idx) => {
    try {
      await axios.post(`${API_BASE}/shorts/${video.id}/bookmark`);
      setBookmarkedVideos(prev => [...prev, video.id]);
    } catch (err) { console.error("bookmark error", err); }
  };

  const shareVideo = (video) => {
    setSelectedVideo(video);
    setShareModalOpen(true);
  };

  const reportVideo = (video) => {
    setSelectedVideo(video);
    setReportModalOpen(true);
  };

  const submitReport = async () => {
    if (!selectedVideo || !reportReason) return;
    
    try {
      await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/report`, {
        reason: reportReason,
        description: reportDescription
      });
      setReportModalOpen(false);
      setReportReason("");
      setReportDescription("");
    } catch (err) {
      console.error("Report error:", err);
    }
  };

  // ------------------ Comment modal logic ------------------
  const openComments = async (video, idx) => {
    setSelectedVideo(video);
    setCommentModalOpen(true);
    try {
      const res = await axios.get(`${API_BASE}/comments/${video.id}`);
      const list = res.data || [];
      setComments(list.map(c => ({...c, videoId: video.id})));
    } catch (err) {
      console.error("Failed to fetch comments", err);
      setComments([]);
    }
  };

  const submitComment = async () => {
    if (!newComment.trim() || !selectedVideo) return;
    
    // Check for banned words
    const hasBannedWord = bannedWords.some(word => 
      newComment.toLowerCase().includes(word.toLowerCase())
    );
    
    if (hasBannedWord) {
      alert("Your comment contains inappropriate language.");
      return;
    }
    
    // Check if user account is private
    if (selectedVideo.userPrivate) {
      alert("You cannot comment on private accounts.");
      return;
    }
    
    try {
      const commentData = {
        text: newComment,
        parentId: replyingTo?.id || null
      };
      
      const res = await axios.post(`${API_BASE}/comment/${selectedVideo.id}`, commentData);
      setComments(prev => [...prev, { ...res.data, videoId: selectedVideo.id }]);
      setNewComment("");
      setReplyingTo(null);
      
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ 
          type: "comment_post", 
          payload: { videoId: selectedVideo.id, comment: res.data } 
        }));
      }
    } catch (err) {
      console.error("failed to post comment", err);
    }
  };

  const deleteComment = async (commentId) => {
    try {
      await axios.delete(`${API_BASE}/comments/${commentId}`);
      setComments(prev => prev.filter(c => c.id !== commentId));
    } catch (err) {
      console.error("Failed to delete comment:", err);
    }
  };

  const likeComment = async (commentId) => {
    try {
      await axios.post(`${API_BASE}/comments/${commentId}/like`);
      setComments(prev => prev.map(c => 
        c.id === commentId ? { ...c, likes: (c.likes || 0) + 1 } : c
      ));
    } catch (err) {
      console.error("Failed to like comment:", err);
    }
  };

  const addEmojiToComment = (emoji) => {
    setNewComment(prev => prev + emoji);
    setEmojiPickerOpen(false);
  };

  // ------------------ GIF Search ------------------
  const searchGifs = async (query) => {
    if (!query) return;
    try {
      const res = await axios.get(`${API_BASE}/gifs/search?q=${encodeURIComponent(query)}`);
      setGifResults(res.data || []);
    } catch (err) {
      console.error("Failed to search GIFs:", err);
    }
  };

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (gifSearch) searchGifs(gifSearch);
    }, 500);
    
    return () => clearTimeout(debounceTimer);
  }, [gifSearch]);

  // ------------------ Sound modal ------------------
  const openSoundModal = async (soundName) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/by-sound/${encodeURIComponent(soundName)}`);
      setSoundVideos(res.data || []);
      setSoundModalOpen(true);
    } catch (err) {
      console.error("failed to load sound videos", err);
      setSoundVideos([]);
    }
  };

  // ------------------ Profile modal + follow ------------------
  const openProfile = async (userId) => {
    // Navigate to ViewProfilePage instead of opening modal
    navigate(`/profile/${userId}`);
  };

  const openStoryViewer = (user) => {
    if (user.stories && user.stories.length > 0) {
      setStories(user.stories);
      setCurrentStoryIndex(0);
      setShowStoryViewer(true);
    }
  };

  const toggleFollow = async (userId) => {
    try {
      if (!profileUser) return;
      const action = profileUser.following ? "unfollow" : "follow";
      await axios.post(`${API_BASE}/users/${userId}/${action}`);
      setProfileUser(prev => ({ 
        ...prev, 
        following: !prev.following, 
        followersCount: (prev.followersCount || 0) + (prev.following ? -1 : 1) 
      }));
      
      if (profileUser.following) {
        setFollowedUsers(prev => prev.filter(id => id !== userId));
      } else {
        setFollowedUsers(prev => [...prev, userId]);
      }
    } catch (err) {
      console.error("follow toggle failed", err);
    }
  };

  // ------------------ Share functionality ------------------
  const shareToSocial = (platform, video) => {
    const url = `${window.location.origin}/shorts/${video.id}`;
    const text = `Check out this short: ${video.caption}`;
    
    let shareUrl = '';
    switch (platform) {
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`;
        break;
      case 'reddit':
        shareUrl = `https://reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}`;
        break;
      default:
        navigator.clipboard.writeText(url);
        return;
    }
    
    window.open(shareUrl, '_blank');
    setShareModalOpen(false);
  };

  // ------------------ Video Reply ------------------
  const openVideoReply = (video) => {
    setSelectedVideo(video);
    setVideoReplyModalOpen(true);
  };

  const submitVideoReply = async (videoFile) => {
    if (!videoFile || !selectedVideo) return;
    
    const formData = new FormData();
    formData.append('video', videoFile);
    formData.append('replyTo', selectedVideo.id);
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/reply`, formData);
      setVideoReplyModalOpen(false);
      // Show success message
    } catch (err) {
      console.error("Failed to submit video reply:", err);
    }
  };

  // ------------------ Duet functionality ------------------
  const openDuetModal = (video) => {
    setSelectedVideo(video);
    setDuetModalOpen(true);
  };

  const submitDuet = async (videoFile) => {
    if (!videoFile || !selectedVideo) return;
    
    const formData = new FormData();
    formData.append('video', videoFile);
    formData.append('duetWith', selectedVideo.id);
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/duet`, formData);
      setDuetModalOpen(false);
      setDuetVideo(null);
      
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ 
          type: "duet_post", 
          payload: { video: res.data } 
        }));
      }
    } catch (err) {
      console.error("Failed to submit duet:", err);
    }
  };

  // ------------------ Stitch functionality ------------------
  const openStitchModal = (video) => {
    setSelectedVideo(video);
    setStitchModalOpen(true);
  };

  const submitStitch = async (videoFile, startTime, endTime) => {
    if (!videoFile || !selectedVideo) return;
    
    const formData = new FormData();
    formData.append('video', videoFile);
    formData.append('stitchWith', selectedVideo.id);
    formData.append('startTime', startTime);
    formData.append('endTime', endTime);
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/stitch`, formData);
      setStitchModalOpen(false);
      setStitchVideo(null);
      
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ 
          type: "stitch_post", 
          payload: { video: res.data } 
        }));
      }
    } catch (err) {
      console.error("Failed to submit stitch:", err);
    }
  };

  // ------------------ Poll functionality ------------------
  const openPollModal = (video) => {
    setSelectedVideo(video);
    setPollModalOpen(true);
  };

  const submitPoll = async () => {
    if (!selectedVideo || !pollQuestion || pollOptions.some(option => !option.trim())) return;
    
    try {
      const pollData = {
        question: pollQuestion,
        options: pollOptions.filter(option => option.trim())
      };
      
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/poll`, pollData);
      setPollModalOpen(false);
      setPollQuestion("");
      setPollOptions(["", ""]);
    } catch (err) {
      console.error("Failed to create poll:", err);
    }
  };

  const addPollOption = () => {
    if (pollOptions.length < 4) {
      setPollOptions([...pollOptions, ""]);
    }
  };

  const updatePollOption = (index, value) => {
    const newOptions = [...pollOptions];
    newOptions[index] = value;
    setPollOptions(newOptions);
  };

  const removePollOption = (index) => {
    if (pollOptions.length > 2) {
      const newOptions = [...pollOptions];
      newOptions.splice(index, 1);
      setPollOptions(newOptions);
    }
  };

  // ------------------ Shopping functionality ------------------
  const openShoppingModal = (video) => {
    setSelectedVideo(video);
    setShoppingModalOpen(true);
    fetchShoppingItems(video.id);
  };

  const fetchShoppingItems = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/shopping`);
      setShoppingItems(res.data || []);
    } catch (err) {
      console.error("Failed to fetch shopping items:", err);
    }
  };

  const addShoppingItem = async (item) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/shopping`, item);
      setShoppingItems(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add shopping item:", err);
    }
  };

  const removeShoppingItem = async (itemId) => {
    try {
      await axios.delete(`${API_BASE}/shopping/${itemId}`);
      setShoppingItems(prev => prev.filter(item => item.id !== itemId));
    } catch (err) {
      console.error("Failed to remove shopping item:", err);
    }
  };

  // ------------------ Effects functionality ------------------
  const openEffectsModal = (video) => {
    setSelectedVideo(video);
    setEffectsModalOpen(true);
  };

  const applyEffect = async (effectId) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/effects/${effectId}`);
      setSelectedVideo(prev => ({ ...prev, effects: [...(prev.effects || []), res.data] }));
      setSelectedEffect(res.data);
    } catch (err) {
      console.error("Failed to apply effect:", err);
    }
  };

  // ------------------ Location functionality ------------------
  const openLocationModal = (video) => {
    setSelectedVideo(video);
    setLocationModalOpen(true);
  };

  const addLocation = async (location) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/location`, location);
      setSelectedVideo(prev => ({ ...prev, location: res.data }));
      setSelectedLocation(res.data);
    } catch (err) {
      console.error("Failed to add location:", err);
    }
  };

  // ------------------ Collaboration functionality ------------------
  const openCollaborationModal = (video) => {
    setSelectedVideo(video);
    setCollaborationModalOpen(true);
  };

  const addCollaborator = async (userId) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/collaborators`, { userId });
      setCollaborators(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add collaborator:", err);
    }
  };

  const removeCollaborator = async (userId) => {
    try {
      await axios.delete(`${API_BASE}/shorts/${selectedVideo.id}/collaborators/${userId}`);
      setCollaborators(prev => prev.filter(user => user.id !== userId));
    } catch (err) {
      console.error("Failed to remove collaborator:", err);
    }
  };

  // ------------------ Video Quality functionality ------------------
  const openQualityModal = (video) => {
    setSelectedVideo(video);
    setQualityModalOpen(true);
  };

  const changeVideoQuality = (quality) => {
    setVideoQuality(quality);
    setQualityModalOpen(false);
    
    const video = videoRefs.current[currentIndex];
    if (video) {
      // In a real implementation, you would switch to a different video source
      // This is a simplified version
      console.log(`Changing video quality to: ${quality}`);
    }
  };

  // ------------------ Picture-in-Picture functionality ------------------
  const togglePipMode = () => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(err => {
        console.error("Failed to exit PiP mode:", err);
      });
      setPipMode(false);
    } else {
      video.requestPictureInPicture().catch(err => {
        console.error("Failed to enter PiP mode:", err);
      });
      setPipMode(true);
    }
  };

  // ------------------ Challenge functionality ------------------
  const openChallengeModal = (video) => {
    setSelectedVideo(video);
    setChallengeModalOpen(true);
  };

  const joinChallenge = async (challengeId) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/challenges/${challengeId}`);
      setSelectedChallenge(res.data);
      setChallengeModalOpen(false);
    } catch (err) {
      console.error("Failed to join challenge:", err);
    }
  };

  // ------------------ Voice Effects functionality ------------------
  const openVoiceEffectsModal = (video) => {
    setSelectedVideo(video);
    setVoiceEffectsModalOpen(true);
  };

  const applyVoiceEffect = async (effectId) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/voice-effects/${effectId}`);
      setSelectedVoiceEffect(res.data);
      setVoiceEffectsModalOpen(false);
    } catch (err) {
      console.error("Failed to apply voice effect:", err);
    }
  };

  // ------------------ Templates functionality ------------------
  const openTemplatesModal = (video) => {
    setSelectedVideo(video);
    setTemplatesModalOpen(true);
  };

  const useTemplate = async (templateId) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/templates/${templateId}`);
      setSelectedTemplate(res.data);
      setTemplatesModalOpen(false);
    } catch (err) {
      console.error("Failed to use template:", err);
    }
  };

  // ------------------ Reaction functionality ------------------
  const openReactionModal = (video) => {
    setSelectedVideo(video);
    setReactionModalOpen(true);
  };

  const submitReaction = async (videoFile) => {
    if (!videoFile || !selectedVideo) return;
    
    const formData = new FormData();
    formData.append('video', videoFile);
    formData.append('reactionTo', selectedVideo.id);
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/reaction`, formData);
      setReactionModalOpen(false);
      
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ 
          type: "reaction_post", 
          payload: { video: res.data } 
        }));
      }
    } catch (err) {
      console.error("Failed to submit reaction:", err);
    }
  };

  // ------------------ Donation functionality ------------------
  const openDonationModal = (video) => {
    setSelectedVideo(video);
    setDonationModalOpen(true);
  };

  const sendDonation = async () => {
    if (!selectedVideo || donationAmount <= 0) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/donate`, {
        amount: donationAmount
      });
      setDonationModalOpen(false);
      setDonationAmount(0);
      
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ 
          type: "donation", 
          payload: { donation: res.data } 
        }));
      }
    } catch (err) {
      console.error("Failed to send donation:", err);
    }
  };

  // ------------------ AR Effects functionality ------------------
  const openArEffectsModal = (video) => {
    setSelectedVideo(video);
    setArEffectsModalOpen(true);
  };

  const applyArEffect = async (effectId) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/ar-effects/${effectId}`);
      setArEffectsModalOpen(false);
      // In a real implementation, you would apply the AR effect to the video
    } catch (err) {
      console.error("Failed to apply AR effect:", err);
    }
  };

  // ------------------ Chapters functionality ------------------
  const openChaptersModal = (video) => {
    setSelectedVideo(video);
    setChaptersModalOpen(true);
    fetchVideoChapters(video.id);
  };

  const fetchVideoChapters = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/chapters`);
      setVideoChapters(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video chapters:", err);
    }
  };

  const addChapter = async (chapter) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/chapters`, chapter);
      setVideoChapters(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add chapter:", err);
    }
  };

  const removeChapter = async (chapterId) => {
    try {
      await axios.delete(`${API_BASE}/chapters/${chapterId}`);
      setVideoChapters(prev => prev.filter(chapter => chapter.id !== chapterId));
    } catch (err) {
      console.error("Failed to remove chapter:", err);
    }
  };

  // ------------------ Screen Recording functionality ------------------
  const toggleScreenRecording = () => {
    if (screenRecording) {
      // Stop recording
      setScreenRecording(false);
      // In a real implementation, you would stop the screen recording
    } else {
      // Start recording
      setScreenRecording(true);
      // In a real implementation, you would start the screen recording
    }
  };

  // ------------------ Voiceover Recording functionality ------------------
  const toggleVoiceoverRecording = () => {
    if (voiceoverRecording) {
      // Stop recording
      setVoiceoverRecording(false);
      // In a real implementation, you would stop the voiceover recording
    } else {
      // Start recording
      setVoiceoverRecording(true);
      // In a real implementation, you would start the voiceover recording
    }
  };

  // ------------------ Timer functionality ------------------
  const startTimer = () => {
    setTimerActive(true);
    setTimerSeconds(3);
    
    const interval = setInterval(() => {
      setTimerSeconds(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimerActive(false);
          // Start recording after timer
          setIsRecording(true);
          return 3;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // ------------------ Video Speed functionality ------------------
  const changeVideoSpeed = (speed) => {
    setVideoSpeed(speed);
    const video = videoRefs.current[currentIndex];
    if (video) {
      video.playbackRate = speed;
    }
  };

  // ------------------ Auto Captions functionality ------------------
  const toggleAutoCaptions = () => {
    setAutoCaptions(!autoCaptions);
    
    if (!autoCaptions) {
      // Generate captions
      generateCaptions();
    } else {
      // Remove captions
      setCaptions([]);
    }
  };

  const generateCaptions = async () => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/captions`);
      setCaptions(res.data || []);
    } catch (err) {
      console.error("Failed to generate captions:", err);
    }
  };

  // ------------------ Video Transitions functionality ------------------
  const openTransitionsModal = (video) => {
    setSelectedVideo(video);
    setTransitionsModalOpen(true);
  };

  const applyTransition = async (transitionId) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/transitions/${transitionId}`);
      setSelectedTransition(res.data);
      setTransitionsModalOpen(false);
    } catch (err) {
      console.error("Failed to apply transition:", err);
    }
  };

  // ------------------ Sound Remixing functionality ------------------
  const toggleSoundRemixing = () => {
    setSoundRemixing(!soundRemixing);
    
    if (!soundRemixing) {
      // Start remixing
      // In a real implementation, you would open a sound remixing interface
    } else {
      // Stop remixing
      // In a real implementation, you would save the remixed sound
    }
  };

  // ------------------ Analytics functionality ------------------
  const openAnalyticsModal = async (video) => {
    setSelectedVideo(video);
    setAnalyticsModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics`);
      setVideoAnalytics(res.data);
    } catch (err) {
      console.error("Failed to fetch video analytics:", err);
    }
  };

  // ------------------ Live Streaming functionality ------------------
  const toggleLiveStreaming = () => {
    if (liveStreaming) {
      // End stream
      setLiveStreaming(false);
      // In a real implementation, you would end the live stream
    } else {
      // Start stream
      setLiveStreaming(true);
      // In a real implementation, you would start the live stream
    }
  };

  // ------------------ Super Chat functionality ------------------
  const toggleSuperChat = () => {
    setSuperChatEnabled(!superChatEnabled);
  };

  // ------------------ Gifts functionality ------------------
  const toggleGifts = () => {
    setGiftsEnabled(!giftsEnabled);
  };

  // ------------------ QR Code functionality ------------------
  const openQrCodeModal = (video) => {
    setSelectedVideo(video);
    setQrCodeModalOpen(true);
    setQrCodeValue(`${window.location.origin}/shorts/${video.id}`);
  };

  // ------------------ Video Loop functionality ------------------
  const toggleVideoLoop = () => {
    setVideoLoop(!videoLoop);
    const video = videoRefs.current[currentIndex];
    if (video) {
      video.loop = !videoLoop;
    }
  };

  // ------------------ Video Shuffle functionality ------------------
  const toggleVideoShuffle = () => {
    setVideoShuffle(!videoShuffle);
    
    if (!videoShuffle) {
      // Shuffle videos
      const shuffled = [...videos].sort(() => Math.random() - 0.5);
      setVideos(shuffled);
      setCurrentIndex(0);
    } else {
      // Restore original order
      // In a real implementation, you would restore the original order
    }
  };

  // ------------------ Playlist functionality ------------------
  const openPlaylistModal = (video) => {
    setSelectedVideo(video);
    setPlaylistModalOpen(true);
  };

  const addToPlaylist = async (playlistId) => {
    if (!selectedVideo) return;
    
    try {
      await axios.post(`${API_BASE}/playlists/${playlistId}/videos`, {
        videoId: selectedVideo.id
      });
      setPlaylistModalOpen(false);
    } catch (err) {
      console.error("Failed to add video to playlist:", err);
    }
  };

  // ------------------ History functionality ------------------
  const openHistoryModal = () => {
    setHistoryModalOpen(true);
    fetchVideoHistory();
  };

  const fetchVideoHistory = async () => {
    try {
      const res = await axios.get(`${API_BASE}/users/me/history`);
      setVideoHistory(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video history:", err);
    }
  };

  // ------------------ Download functionality ------------------
  const openDownloadModal = (video) => {
    setSelectedVideo(video);
    setDownloadModalOpen(true);
  };

  const downloadVideo = async (quality) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${selectedVideo.id}/download?quality=${quality}`, {
        responseType: 'blob'
      });
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `video_${selectedVideo.id}_${quality}.mp4`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      setDownloadModalOpen(false);
    } catch (err) {
      console.error("Failed to download video:", err);
    }
  };

  // ------------------ Cast functionality ------------------
  const openCastModal = () => {
    setCastModalOpen(true);
    fetchCastDevices();
  };

  const fetchCastDevices = async () => {
    try {
      const res = await axios.get(`${API_BASE}/cast/devices`);
      setCastDevices(res.data || []);
    } catch (err) {
      console.error("Failed to fetch cast devices:", err);
    }
  };

  const connectToDevice = async (deviceId) => {
    try {
      await axios.post(`${API_BASE}/cast/connect`, { deviceId });
      setSelectedCastDevice(deviceId);
      setVideoCast(true);
      setCastModalOpen(false);
    } catch (err) {
      console.error("Failed to connect to cast device:", err);
    }
  };

  const disconnectFromDevice = async () => {
    try {
      await axios.post(`${API_BASE}/cast/disconnect`);
      setSelectedCastDevice(null);
      setVideoCast(false);
    } catch (err) {
      console.error("Failed to disconnect from cast device:", err);
    }
  };

  // ------------------ Subtitles functionality ------------------
  const openSubtitlesModal = (video) => {
    setSelectedVideo(video);
    setSubtitlesModalOpen(true);
    fetchVideoSubtitles(video.id);
  };

  const fetchVideoSubtitles = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/subtitles`);
      setVideoSubtitles(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video subtitles:", err);
    }
  };

  const selectSubtitle = (subtitleId) => {
    setSelectedSubtitle(subtitleId);
    setSubtitlesModalOpen(false);
    
    const video = videoRefs.current[currentIndex];
    if (video) {
      // In a real implementation, you would load the selected subtitle track
      console.log(`Loading subtitle: ${subtitleId}`);
    }
  };

  // ------------------ Accessibility functionality ------------------
  const openAccessibilityModal = (video) => {
    setSelectedVideo(video);
    setAccessibilityModalOpen(true);
  };

  const updateVideoDescription = async (description) => {
    if (!selectedVideo) return;
    
    try {
      await axios.put(`${API_BASE}/shorts/${selectedVideo.id}/accessibility`, {
        description
      });
      setVideoDescription(description);
    } catch (err) {
      console.error("Failed to update video description:", err);
    }
  };

  // ------------------ Tags functionality ------------------
  const openTagsModal = (video) => {
    setSelectedVideo(video);
    setTagsModalOpen(true);
  };

  const addVideoTag = async (tag) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/tags`, { tag });
      setVideoTags(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add video tag:", err);
    }
  };

  const removeVideoTag = async (tagId) => {
    try {
      await axios.delete(`${API_BASE}/tags/${tagId}`);
      setVideoTags(prev => prev.filter(tag => tag.id !== tagId));
    } catch (err) {
      console.error("Failed to remove video tag:", err);
    }
  };

  // ------------------ Categories functionality ------------------
  const openCategoriesModal = (video) => {
    setSelectedVideo(video);
    setCategoriesModalOpen(true);
  };

  const addVideoCategory = async (categoryId) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/categories`, { categoryId });
      setVideoCategories(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add video category:", err);
    }
  };

  const removeVideoCategory = async (categoryId) => {
    try {
      await axios.delete(`${API_BASE}/shorts/${selectedVideo.id}/categories/${categoryId}`);
      setVideoCategories(prev => prev.filter(category => category.id !== categoryId));
    } catch (err) {
      console.error("Failed to remove video category:", err);
    }
  };

  // ------------------ Age Restriction functionality ------------------
  const openAgeRestrictionModal = (video) => {
    setSelectedVideo(video);
    setAgeRestrictionModalOpen(true);
  };

  const updateAgeRestriction = async (restricted) => {
    if (!selectedVideo) return;
    
    try {
      await axios.put(`${API_BASE}/shorts/${selectedVideo.id}/age-restriction`, {
        restricted
      });
      setVideoAgeRestriction(restricted);
      setAgeRestrictionModalOpen(false);
    } catch (err) {
      console.error("Failed to update age restriction:", err);
    }
  };

  // ------------------ Monetization functionality ------------------
  const openMonetizationModal = (video) => {
    setSelectedVideo(video);
    setMonetizationModalOpen(true);
  };

  const updateMonetization = async (enabled) => {
    if (!selectedVideo) return;
    
    try {
      await axios.put(`${API_BASE}/shorts/${selectedVideo.id}/monetization`, {
        enabled
      });
      setVideoMonetization(enabled);
      setMonetizationModalOpen(false);
    } catch (err) {
      console.error("Failed to update monetization:", err);
    }
  };

  // ------------------ Sponsorship functionality ------------------
  const openSponsorshipModal = (video) => {
    setSelectedVideo(video);
    setSponsorshipModalOpen(true);
  };

  const updateSponsorship = async (enabled) => {
    if (!selectedVideo) return;
    
    try {
      await axios.put(`${API_BASE}/shorts/${selectedVideo.id}/sponsorship`, {
        enabled
      });
      setVideoSponsorship(enabled);
      setSponsorshipModalOpen(false);
    } catch (err) {
      console.error("Failed to update sponsorship:", err);
    }
  };

  // ------------------ Promotion functionality ------------------
  const openPromotionModal = (video) => {
    setSelectedVideo(video);
    setPromotionModalOpen(true);
  };

  const updatePromotion = async (enabled) => {
    if (!selectedVideo) return;
    
    try {
      await axios.put(`${API_BASE}/shorts/${selectedVideo.id}/promotion`, {
        enabled
      });
      setVideoPromotion(enabled);
      setPromotionModalOpen(false);
    } catch (err) {
      console.error("Failed to update promotion:", err);
    }
  };

  // ------------------ Detailed Analytics functionality ------------------
  const openDetailedAnalyticsModal = async (video) => {
    setSelectedVideo(video);
    setDetailedAnalyticsModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/detailed`);
      setVideoAnalyticsDetailed(res.data);
    } catch (err) {
      console.error("Failed to fetch detailed video analytics:", err);
    }
  };

  // ------------------ Engagement Analytics functionality ------------------
  const openEngagementModal = async (video) => {
    setSelectedVideo(video);
    setEngagementModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/engagement`);
      setVideoEngagement(res.data);
    } catch (err) {
      console.error("Failed to fetch video engagement analytics:", err);
    }
  };

  // ------------------ Retention Analytics functionality ------------------
  const openRetentionModal = async (video) => {
    setSelectedVideo(video);
    setRetentionModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/retention`);
      setVideoRetention(res.data);
    } catch (err) {
      console.error("Failed to fetch video retention analytics:", err);
    }
  };

  // ------------------ Demographics Analytics functionality ------------------
  const openDemographicsModal = async (video) => {
    setSelectedVideo(video);
    setDemographicsModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/demographics`);
      setVideoDemographics(res.data);
    } catch (err) {
      console.error("Failed to fetch video demographics analytics:", err);
    }
  };

  // ------------------ Geography Analytics functionality ------------------
  const openGeographyModal = async (video) => {
    setSelectedVideo(video);
    setGeographyModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/geography`);
      setVideoGeography(res.data);
    } catch (err) {
      console.error("Failed to fetch video geography analytics:", err);
    }
  };

  // ------------------ Devices Analytics functionality ------------------
  const openDevicesModal = async (video) => {
    setSelectedVideo(video);
    setDevicesModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/devices`);
      setVideoDevices(res.data);
    } catch (err) {
      console.error("Failed to fetch video devices analytics:", err);
    }
  };

  // ------------------ Traffic Sources Analytics functionality ------------------
  const openTrafficSourcesModal = async (video) => {
    setSelectedVideo(video);
    setTrafficSourcesModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/traffic-sources`);
      setVideoTrafficSources(res.data);
    } catch (err) {
      console.error("Failed to fetch video traffic sources analytics:", err);
    }
  };

  // ------------------ Playback Locations Analytics functionality ------------------
  const openPlaybackLocationsModal = async (video) => {
    setSelectedVideo(video);
    setPlaybackLocationsModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/playback-locations`);
      setVideoPlaybackLocations(res.data);
    } catch (err) {
      console.error("Failed to fetch video playback locations analytics:", err);
    }
  };

  // ------------------ Audience Retention Analytics functionality ------------------
  const openAudienceRetentionModal = async (video) => {
    setSelectedVideo(video);
    setAudienceRetentionModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/audience-retention`);
      setVideoAudienceRetention(res.data);
    } catch (err) {
      console.error("Failed to fetch video audience retention analytics:", err);
    }
  };

  // ------------------ Impressions Analytics functionality ------------------
  const openImpressionsModal = async (video) => {
    setSelectedVideo(video);
    setImpressionsModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/impressions`);
      setVideoImpressions(res.data);
    } catch (err) {
      console.error("Failed to fetch video impressions analytics:", err);
    }
  };

  // ------------------ Clicks Analytics functionality ------------------
  const openClicksModal = async (video) => {
    setSelectedVideo(video);
    setClicksModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/clicks`);
      setVideoClicks(res.data);
    } catch (err) {
      console.error("Failed to fetch video clicks analytics:", err);
    }
  };

  // ------------------ Unique Viewers Analytics functionality ------------------
  const openUniqueViewersModal = async (video) => {
    setSelectedVideo(video);
    setUniqueViewersModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/unique-viewers`);
      setVideoUniqueViewers(res.data);
    } catch (err) {
      console.error("Failed to fetch video unique viewers analytics:", err);
    }
  };

  // ------------------ Average View Duration Analytics functionality ------------------
  const openAverageViewDurationModal = async (video) => {
    setSelectedVideo(video);
    setAverageViewDurationModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/average-view-duration`);
      setVideoAverageViewDuration(res.data);
    } catch (err) {
      console.error("Failed to fetch video average view duration analytics:", err);
    }
  };

  // ------------------ Views Analytics functionality ------------------
  const openViewsModal = async (video) => {
    setSelectedVideo(video);
    setViewsModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/views`);
      setVideoViews(res.data);
    } catch (err) {
      console.error("Failed to fetch video views analytics:", err);
    }
  };

  // ------------------ Watch Time Analytics functionality ------------------
  const openWatchTimeModal = async (video) => {
    setSelectedVideo(video);
    setWatchTimeModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/watch-time`);
      setVideoWatchTime(res.data);
    } catch (err) {
      console.error("Failed to fetch video watch time analytics:", err);
    }
  };

  // ------------------ Subscribers Analytics functionality ------------------
  const openSubscribersModal = async (video) => {
    setSelectedVideo(video);
    setSubscribersModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/subscribers`);
      setVideoSubscribers(res.data);
    } catch (err) {
      console.error("Failed to fetch video subscribers analytics:", err);
    }
  };

  // ------------------ Likes Analytics functionality ------------------
  const openLikesModal = async (video) => {
    setSelectedVideo(video);
    setLikesModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/likes`);
      setVideoLikes(res.data);
    } catch (err) {
      console.error("Failed to fetch video likes analytics:", err);
    }
  };

  // ------------------ Dislikes Analytics functionality ------------------
  const openDislikesModal = async (video) => {
    setSelectedVideo(video);
    setDislikesModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/dislikes`);
      setVideoDislikes(res.data);
    } catch (err) {
      console.error("Failed to fetch video dislikes analytics:", err);
    }
  };

  // ------------------ Shares Analytics functionality ------------------
  const openSharesModal = async (video) => {
    setSelectedVideo(video);
    setSharesModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/shares`);
      setVideoShares(res.data);
    } catch (err) {
      console.error("Failed to fetch video shares analytics:", err);
    }
  };

  // ------------------ Comments Analytics functionality ------------------
  const openCommentsModal = async (video) => {
    setSelectedVideo(video);
    setCommentsModalOpen(true);
    
    try {
      const res = await axios.get(`${API_BASE}/shorts/${video.id}/analytics/comments`);
      setVideoComments(res.data);
    } catch (err) {
      console.error("Failed to fetch video comments analytics:", err);
    }
  };

  // ------------------ End Screens functionality ------------------
  const openEndScreensModal = (video) => {
    setSelectedVideo(video);
    setEndScreensModalOpen(true);
    fetchVideoEndScreens(video.id);
  };

  const fetchVideoEndScreens = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/end-screens`);
      setVideoEndScreens(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video end screens:", err);
    }
  };

  const addEndScreen = async (endScreen) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/end-screens`, endScreen);
      setVideoEndScreens(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add end screen:", err);
    }
  };

  const removeEndScreen = async (endScreenId) => {
    try {
      await axios.delete(`${API_BASE}/end-screens/${endScreenId}`);
      setVideoEndScreens(prev => prev.filter(endScreen => endScreen.id !== endScreenId));
    } catch (err) {
      console.error("Failed to remove end screen:", err);
    }
  };

  // ------------------ Cards functionality ------------------
  const openCardsModal = (video) => {
    setSelectedVideo(video);
    setCardsModalOpen(true);
    fetchVideoCards(video.id);
  };

  const fetchVideoCards = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/cards`);
      setVideoCards(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video cards:", err);
    }
  };

  const addCard = async (card) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/cards`, card);
      setVideoCards(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add card:", err);
    }
  };

  const removeCard = async (cardId) => {
    try {
      await axios.delete(`${API_BASE}/cards/${cardId}`);
      setVideoCards(prev => prev.filter(card => card.id !== cardId));
    } catch (err) {
      console.error("Failed to remove card:", err);
    }
  };

  // ------------------ Annotations functionality ------------------
  const openAnnotationsModal = (video) => {
    setSelectedVideo(video);
    setAnnotationsModalOpen(true);
    fetchVideoAnnotations(video.id);
  };

  const fetchVideoAnnotations = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/annotations`);
      setVideoAnnotations(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video annotations:", err);
    }
  };

  const addAnnotation = async (annotation) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/annotations`, annotation);
      setVideoAnnotations(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add annotation:", err);
    }
  };

  const removeAnnotation = async (annotationId) => {
    try {
      await axios.delete(`${API_BASE}/annotations/${annotationId}`);
      setVideoAnnotations(prev => prev.filter(annotation => annotation.id !== annotationId));
    } catch (err) {
      console.error("Failed to remove annotation:", err);
    }
  };

  // ------------------ Captions functionality ------------------
  const openCaptionsModal = (video) => {
    setSelectedVideo(video);
    setCaptionsModalOpen(true);
    fetchVideoCaptions(video.id);
  };

  const fetchVideoCaptions = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/captions`);
      setVideoCaptions(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video captions:", err);
    }
  };

  const addCaption = async (caption) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/captions`, caption);
      setVideoCaptions(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add caption:", err);
    }
  };

  const removeCaption = async (captionId) => {
    try {
      await axios.delete(`${API_BASE}/captions/${captionId}`);
      setVideoCaptions(prev => prev.filter(caption => caption.id !== captionId));
    } catch (err) {
      console.error("Failed to remove caption:", err);
    }
  };

  // ------------------ Timestamps functionality ------------------
  const openTimestampsModal = (video) => {
    setSelectedVideo(video);
    setTimestampsModalOpen(true);
    fetchVideoTimestamps(video.id);
  };

  const fetchVideoTimestamps = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/timestamps`);
      setVideoTimestamps(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video timestamps:", err);
    }
  };

  const addTimestamp = async (timestamp) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/timestamps`, timestamp);
      setVideoTimestamps(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add timestamp:", err);
    }
  };

  const removeTimestamp = async (timestampId) => {
    try {
      await axios.delete(`${API_BASE}/timestamps/${timestampId}`);
      setVideoTimestamps(prev => prev.filter(timestamp => timestamp.id !== timestampId));
    } catch (err) {
      console.error("Failed to remove timestamp:", err);
    }
  };

  // ------------------ Thumbnails functionality ------------------
  const openThumbnailsModal = (video) => {
    setSelectedVideo(video);
    setThumbnailsModalOpen(true);
    fetchVideoThumbnails(video.id);
  };

  const fetchVideoThumbnails = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/thumbnails`);
      setVideoThumbnails(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video thumbnails:", err);
    }
  };

  const addThumbnail = async (thumbnail) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/thumbnails`, thumbnail);
      setVideoThumbnails(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add thumbnail:", err);
    }
  };

  const removeThumbnail = async (thumbnailId) => {
    try {
      await axios.delete(`${API_BASE}/thumbnails/${thumbnailId}`);
      setVideoThumbnails(prev => prev.filter(thumbnail => thumbnail.id !== thumbnailId));
    } catch (err) {
      console.error("Failed to remove thumbnail:", err);
    }
  };

  // ------------------ Trailers functionality ------------------
  const openTrailersModal = (video) => {
    setSelectedVideo(video);
    setTrailersModalOpen(true);
    fetchVideoTrailers(video.id);
  };

  const fetchVideoTrailers = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/trailers`);
      setVideoTrailers(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video trailers:", err);
    }
  };

  const addTrailer = async (trailer) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/trailers`, trailer);
      setVideoTrailers(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add trailer:", err);
    }
  };

  const removeTrailer = async (trailerId) => {
    try {
      await axios.delete(`${API_BASE}/trailers/${trailerId}`);
      setVideoTrailers(prev => prev.filter(trailer => trailer.id !== trailerId));
    } catch (err) {
      console.error("Failed to remove trailer:", err);
    }
  };

  // ------------------ Previews functionality ------------------
  const openPreviewsModal = (video) => {
    setSelectedVideo(video);
    setPreviewsModalOpen(true);
    fetchVideoPreviews(video.id);
  };

  const fetchVideoPreviews = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/previews`);
      setVideoPreviews(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video previews:", err);
    }
  };

  const addPreview = async (preview) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/previews`, preview);
      setVideoPreviews(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add preview:", err);
    }
  };

  const removePreview = async (previewId) => {
    try {
      await axios.delete(`${API_BASE}/previews/${previewId}`);
      setVideoPreviews(prev => prev.filter(preview => preview.id !== previewId));
    } catch (err) {
      console.error("Failed to remove preview:", err);
    }
  };

  // ------------------ Highlights functionality ------------------
  const openHighlightsModal = (video) => {
    setSelectedVideo(video);
    setHighlightsModalOpen(true);
    fetchVideoHighlights(video.id);
  };

  const fetchVideoHighlights = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/highlights`);
      setVideoHighlights(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video highlights:", err);
    }
  };

  const addHighlight = async (highlight) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/highlights`, highlight);
      setVideoHighlights(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add highlight:", err);
    }
  };

  const removeHighlight = async (highlightId) => {
    try {
      await axios.delete(`${API_BASE}/highlights/${highlightId}`);
      setVideoHighlights(prev => prev.filter(highlight => highlight.id !== highlightId));
    } catch (err) {
      console.error("Failed to remove highlight:", err);
    }
  };

  // ------------------ Clips functionality ------------------
  const openClipsModal = (video) => {
    setSelectedVideo(video);
    setClipsModalOpen(true);
    fetchVideoClips(video.id);
  };

  const fetchVideoClips = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/clips`);
      setVideoClips(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video clips:", err);
    }
  };

  const addClip = async (clip) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/clips`, clip);
      setVideoClips(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add clip:", err);
    }
  };

  const removeClip = async (clipId) => {
    try {
      await axios.delete(`${API_BASE}/clips/${clipId}`);
      setVideoClips(prev => prev.filter(clip => clip.id !== clipId));
    } catch (err) {
      console.error("Failed to remove clip:", err);
    }
  };

  // ------------------ Moments functionality ------------------
  const openMomentsModal = (video) => {
    setSelectedVideo(video);
    setMomentsModalOpen(true);
    fetchVideoMoments(video.id);
  };

  const fetchVideoMoments = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/moments`);
      setVideoMoments(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video moments:", err);
    }
  };

  const addMoment = async (moment) => {
    if (!selectedVideo) return;
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/moments`, moment);
      setVideoMoments(prev => [...prev, res.data]);
    } catch (err) {
      console.error("Failed to add moment:", err);
    }
  };

  const removeMoment = async (momentId) => {
    try {
      await axios.delete(`${API_BASE}/moments/${momentId}`);
      setVideoMoments(prev => prev.filter(moment => moment.id !== momentId));
    } catch (err) {
      console.error("Failed to remove moment:", err);
    }
  };

  // ------------------ Reactions functionality ------------------
  const openReactionsModal = (video) => {
    setSelectedVideo(video);
    setReactionsModalOpen(true);
    fetchVideoReactions(video.id);
  };

  const fetchVideoReactions = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/reactions`);
      setVideoReactions(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video reactions:", err);
    }
  };

  // ------------------ Responses functionality ------------------
  const openResponsesModal = (video) => {
    setSelectedVideo(video);
    setResponsesModalOpen(true);
    fetchVideoResponses(video.id);
  };

  const fetchVideoResponses = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/responses`);
      setVideoResponses(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video responses:", err);
    }
  };

  // ------------------ Remixes functionality ------------------
  const openRemixesModal = (video) => {
    setSelectedVideo(video);
    setRemixesModalOpen(true);
    fetchVideoRemixes(video.id);
  };

  const fetchVideoRemixes = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/remixes`);
      setVideoRemixes(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video remixes:", err);
    }
  };

  // ------------------ Collaborations functionality ------------------
  const openCollaborationsModal = (video) => {
    setSelectedVideo(video);
    setCollaborationsModalOpen(true);
    fetchVideoCollaborations(video.id);
  };

  const fetchVideoCollaborations = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/collaborations`);
      setVideoCollaborations(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video collaborations:", err);
    }
  };

  // ------------------ Challenges functionality ------------------
  const openChallengesModal = (video) => {
    setSelectedVideo(video);
    setChallengesModalOpen(true);
    fetchVideoChallenges(video.id);
  };

  const fetchVideoChallenges = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/challenges`);
      setVideoChallenges(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video challenges:", err);
    }
  };

  // ------------------ Trends functionality ------------------
  const openTrendsModal = (video) => {
    setSelectedVideo(video);
    setTrendsModalOpen(true);
    fetchVideoTrends(video.id);
  };

  const fetchVideoTrends = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/trends`);
      setVideoTrends(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video trends:", err);
    }
  };

  // ------------------ Memes functionality ------------------
  const openMemesModal = (video) => {
    setSelectedVideo(video);
    setMemesModalOpen(true);
    fetchVideoMemes(video.id);
  };

  const fetchVideoMemes = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/memes`);
      setVideoMemes(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video memes:", err);
    }
  };

  // ------------------ Effects functionality ------------------
  const openEffectsModal = (video) => {
    setSelectedVideo(video);
    setEffectsModalOpen(true);
    fetchVideoEffects(video.id);
  };

  const fetchVideoEffects = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/effects`);
      setVideoEffects(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video effects:", err);
    }
  };

  // ------------------ Filters functionality ------------------
  const openFiltersModal = (video) => {
    setSelectedVideo(video);
    setFiltersModalOpen(true);
    fetchVideoFilters(video.id);
  };

  const fetchVideoFilters = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/filters`);
      setVideoFilters(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video filters:", err);
    }
  };

  // ------------------ Stickers functionality ------------------
  const openStickersModal = (video) => {
    setSelectedVideo(video);
    setStickersModalOpen(true);
    fetchVideoStickers(video.id);
  };

  const fetchVideoStickers = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/stickers`);
      setVideoStickers(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video stickers:", err);
    }
  };

  // ------------------ GIFs functionality ------------------
  const openGifsModal = (video) => {
    setSelectedVideo(video);
    setGifsModalOpen(true);
    fetchVideoGifs(video.id);
  };

  const fetchVideoGifs = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/gifs`);
      setVideoGifs(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video GIFs:", err);
    }
  };

  // ------------------ Emojis functionality ------------------
  const openEmojisModal = (video) => {
    setSelectedVideo(video);
    setEmojisModalOpen(true);
    fetchVideoEmojis(video.id);
  };

  const fetchVideoEmojis = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/emojis`);
      setVideoEmojis(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video emojis:", err);
    }
  };

  // ------------------ Texts functionality ------------------
  const openTextsModal = (video) => {
    setSelectedVideo(video);
    setTextsModalOpen(true);
    fetchVideoTexts(video.id);
  };

  const fetchVideoTexts = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/texts`);
      setVideoTexts(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video texts:", err);
    }
  };

  // ------------------ Drawings functionality ------------------
  const openDrawingsModal = (video) => {
    setSelectedVideo(video);
    setDrawingsModalOpen(true);
    fetchVideoDrawings(video.id);
  };

  const fetchVideoDrawings = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/drawings`);
      setVideoDrawings(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video drawings:", err);
    }
  };

  // ------------------ Shapes functionality ------------------
  const openShapesModal = (video) => {
    setSelectedVideo(video);
    setShapesModalOpen(true);
    fetchVideoShapes(video.id);
  };

  const fetchVideoShapes = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/shapes`);
      setVideoShapes(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video shapes:", err);
    }
  };

  // ------------------ Animations functionality ------------------
  const openAnimationsModal = (video) => {
    setSelectedVideo(video);
    setAnimationsModalOpen(true);
    fetchVideoAnimations(video.id);
  };

  const fetchVideoAnimations = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/animations`);
      setVideoAnimations(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video animations:", err);
    }
  };

  // ------------------ Transitions functionality ------------------
  const openTransitionsModal = (video) => {
    setSelectedVideo(video);
    setTransitionsModalOpen(true);
    fetchVideoTransitions(video.id);
  };

  const fetchVideoTransitions = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/transitions`);
      setVideoTransitions(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video transitions:", err);
    }
  };

  // ------------------ Overlays functionality ------------------
  const openOverlaysModal = (video) => {
    setSelectedVideo(video);
    setOverlaysModalOpen(true);
    fetchVideoOverlays(video.id);
  };

  const fetchVideoOverlays = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/overlays`);
      setVideoOverlays(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video overlays:", err);
    }
  };

  // ------------------ Backgrounds functionality ------------------
  const openBackgroundsModal = (video) => {
    setSelectedVideo(video);
    setBackgroundsModalOpen(true);
    fetchVideoBackgrounds(video.id);
  };

  const fetchVideoBackgrounds = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/backgrounds`);
      setVideoBackgrounds(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video backgrounds:", err);
    }
  };

  // ------------------ Borders functionality ------------------
  const openBordersModal = (video) => {
    setSelectedVideo(video);
    setBordersModalOpen(true);
    fetchVideoBorders(video.id);
  };

  const fetchVideoBorders = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/borders`);
      setVideoBorders(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video borders:", err);
    }
  };

  // ------------------ Frames functionality ------------------
  const openFramesModal = (video) => {
    setSelectedVideo(video);
    setFramesModalOpen(true);
    fetchVideoFrames(video.id);
  };

  const fetchVideoFrames = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/frames`);
      setVideoFrames(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video frames:", err);
    }
  };

  // ------------------ Masks functionality ------------------
  const openMasksModal = (video) => {
    setSelectedVideo(video);
    setMasksModalOpen(true);
    fetchVideoMasks(video.id);
  };

  const fetchVideoMasks = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/masks`);
      setVideoMasks(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video masks:", err);
    }
  };

  // ------------------ Blurs functionality ------------------
  const openBlursModal = (video) => {
    setSelectedVideo(video);
    setBlursModalOpen(true);
    fetchVideoBlurs(video.id);
  };

  const fetchVideoBlurs = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/blurs`);
      setVideoBlurs(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video blurs:", err);
    }
  };

  // ------------------ Glows functionality ------------------
  const openGlowsModal = (video) => {
    setSelectedVideo(video);
    setGlowsModalOpen(true);
    fetchVideoGlows(video.id);
  };

  const fetchVideoGlows = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/glows`);
      setVideoGlows(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video glows:", err);
    }
  };

  // ------------------ Shadows functionality ------------------
  const openShadowsModal = (video) => {
    setSelectedVideo(video);
    setShadowsModalOpen(true);
    fetchVideoShadows(video.id);
  };

  const fetchVideoShadows = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/shadows`);
      setVideoShadows(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video shadows:", err);
    }
  };

  // ------------------ Reflections functionality ------------------
  const openReflectionsModal = (video) => {
    setSelectedVideo(video);
    setReflectionsModalOpen(true);
    fetchVideoReflections(video.id);
  };

  const fetchVideoReflections = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/reflections`);
      setVideoReflections(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video reflections:", err);
    }
  };

  // ------------------ Distortions functionality ------------------
  const openDistortionsModal = (video) => {
    setSelectedVideo(video);
    setDistortionsModalOpen(true);
    fetchVideoDistortions(video.id);
  };

  const fetchVideoDistortions = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/distortions`);
      setVideoDistortions(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video distortions:", err);
    }
  };

  // ------------------ Particles functionality ------------------
  const openParticlesModal = (video) => {
    setSelectedVideo(video);
    setParticlesModalOpen(true);
    fetchVideoParticles(video.id);
  };

  const fetchVideoParticles = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/particles`);
      setVideoParticles(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video particles:", err);
    }
  };

  // ------------------ Lights functionality ------------------
  const openLightsModal = (video) => {
    setSelectedVideo(video);
    setLightsModalOpen(true);
    fetchVideoLights(video.id);
  };

  const fetchVideoLights = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/lights`);
      setVideoLights(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video lights:", err);
    }
  };

  // ------------------ Colors functionality ------------------
  const openColorsModal = (video) => {
    setSelectedVideo(video);
    setColorsModalOpen(true);
    fetchVideoColors(video.id);
  };

  const fetchVideoColors = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/colors`);
      setVideoColors(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video colors:", err);
    }
  };

  // ------------------ Gradients functionality ------------------
  const openGradientsModal = (video) => {
    setSelectedVideo(video);
    setGradientsModalOpen(true);
    fetchVideoGradients(video.id);
  };

  const fetchVideoGradients = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/gradients`);
      setVideoGradients(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video gradients:", err);
    }
  };

  // ------------------ Patterns functionality ------------------
  const openPatternsModal = (video) => {
    setSelectedVideo(video);
    setPatternsModalOpen(true);
    fetchVideoPatterns(video.id);
  };

  const fetchVideoPatterns = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/patterns`);
      setVideoPatterns(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video patterns:", err);
    }
  };

  // ------------------ Textures functionality ------------------
  const openTexturesModal = (video) => {
    setSelectedVideo(video);
    setTexturesModalOpen(true);
    fetchVideoTextures(video.id);
  };

  const fetchVideoTextures = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/textures`);
      setVideoTextures(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video textures:", err);
    }
  };

  // ------------------ Materials functionality ------------------
  const openMaterialsModal = (video) => {
    setSelectedVideo(video);
    setMaterialsModalOpen(true);
    fetchVideoMaterials(video.id);
  };

  const fetchVideoMaterials = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/materials`);
      setVideoMaterials(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video materials:", err);
    }
  };

  // ------------------ Surfaces functionality ------------------
  const openSurfacesModal = (video) => {
    setSelectedVideo(video);
    setSurfacesModalOpen(true);
    fetchVideoSurfaces(video.id);
  };

  const fetchVideoSurfaces = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/surfaces`);
      setVideoSurfaces(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video surfaces:", err);
    }
  };

  // ------------------ Environments functionality ------------------
  const openEnvironmentsModal = (video) => {
    setSelectedVideo(video);
    setEnvironmentsModalOpen(true);
    fetchVideoEnvironments(video.id);
  };

  const fetchVideoEnvironments = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/environments`);
      setVideoEnvironments(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video environments:", err);
    }
  };

  // ------------------ Weathers functionality ------------------
  const openWeathersModal = (video) => {
    setSelectedVideo(video);
    setWeathersModalOpen(true);
    fetchVideoWeathers(video.id);
  };

  const fetchVideoWeathers = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/weathers`);
      setVideoWeathers(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video weathers:", err);
    }
  };

  // ------------------ Times functionality ------------------
  const openTimesModal = (video) => {
    setSelectedVideo(video);
    setTimesModalOpen(true);
    fetchVideoTimes(video.id);
  };

  const fetchVideoTimes = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/times`);
      setVideoTimes(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video times:", err);
    }
  };

  // ------------------ Seasons functionality ------------------
  const openSeasonsModal = (video) => {
    setSelectedVideo(video);
    setSeasonsModalOpen(true);
    fetchVideoSeasons(video.id);
  };

  const fetchVideoSeasons = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/seasons`);
      setVideoSeasons(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video seasons:", err);
    }
  };

  // ------------------ Holidays functionality ------------------
  const openHolidaysModal = (video) => {
    setSelectedVideo(video);
    setHolidaysModalOpen(true);
    fetchVideoHolidays(video.id);
  };

  const fetchVideoHolidays = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/holidays`);
      setVideoHolidays(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video holidays:", err);
    }
  };

  // ------------------ Events functionality ------------------
  const openEventsModal = (video) => {
    setSelectedVideo(video);
    setEventsModalOpen(true);
    fetchVideoEvents(video.id);
  };

  const fetchVideoEvents = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/events`);
      setVideoEvents(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video events:", err);
    }
  };

  // ------------------ Celebrations functionality ------------------
  const openCelebrationsModal = (video) => {
    setSelectedVideo(video);
    setCelebrationsModalOpen(true);
    fetchVideoCelebrations(video.id);
  };

  const fetchVideoCelebrations = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/celebrations`);
      setVideoCelebrations(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video celebrations:", err);
    }
  };

  // ------------------ Festivals functionality ------------------
  const openFestivalsModal = (video) => {
    setSelectedVideo(video);
    setFestivalsModalOpen(true);
    fetchVideoFestivals(video.id);
  };

  const fetchVideoFestivals = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/festivals`);
      setVideoFestivals(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video festivals:", err);
    }
  };

  // ------------------ Concerts functionality ------------------
  const openConcertsModal = (video) => {
    setSelectedVideo(video);
    setConcertsModalOpen(true);
    fetchVideoConcerts(video.id);
  };

  const fetchVideoConcerts = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/concerts`);
      setVideoConcerts(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video concerts:", err);
    }
  };

  // ------------------ Parties functionality ------------------
  const openPartiesModal = (video) => {
    setSelectedVideo(video);
    setPartiesModalOpen(true);
    fetchVideoParties(video.id);
  };

  const fetchVideoParties = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/parties`);
      setVideoParties(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video parties:", err);
    }
  };

  // ------------------ Weddings functionality ------------------
  const openWeddingsModal = (video) => {
    setSelectedVideo(video);
    setWeddingsModalOpen(true);
    fetchVideoWeddings(video.id);
  };

  const fetchVideoWeddings = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/weddings`);
      setVideoWeddings(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video weddings:", err);
    }
  };

  // ------------------ Birthdays functionality ------------------
  const openBirthdaysModal = (video) => {
    setSelectedVideo(video);
    setBirthdaysModalOpen(true);
    fetchVideoBirthdays(video.id);
  };

  const fetchVideoBirthdays = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/birthdays`);
      setVideoBirthdays(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video birthdays:", err);
    }
  };

  // ------------------ Anniversaries functionality ------------------
  const openAnniversariesModal = (video) => {
    setSelectedVideo(video);
    setAnniversariesModalOpen(true);
    fetchVideoAnniversaries(video.id);
  };

  const fetchVideoAnniversaries = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/anniversaries`);
      setVideoAnniversaries(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video anniversaries:", err);
    }
  };

  // ------------------ Graduations functionality ------------------
  const openGraduationsModal = (video) => {
    setSelectedVideo(video);
    setGraduationsModalOpen(true);
    fetchVideoGraduations(video.id);
  };

  const fetchVideoGraduations = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/graduations`);
      setVideoGraduations(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video graduations:", err);
    }
  };

  // ------------------ Retirements functionality ------------------
  const openRetirementsModal = (video) => {
    setSelectedVideo(video);
    setRetirementsModalOpen(true);
    fetchVideoRetirements(video.id);
  };

  const fetchVideoRetirements = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/retirements`);
      setVideoRetirements(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video retirements:", err);
    }
  };

  // ------------------ Promotions functionality ------------------
  const openPromotionsModal = (video) => {
    setSelectedVideo(video);
    setPromotionsModalOpen(true);
    fetchVideoPromotions(video.id);
  };

  const fetchVideoPromotions = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/promotions`);
      setVideoPromotions(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video promotions:", err);
    }
  };

  // ------------------ Awards functionality ------------------
  const openAwardsModal = (video) => {
    setSelectedVideo(video);
    setAwardsModalOpen(true);
    fetchVideoAwards(video.id);
  };

  const fetchVideoAwards = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/awards`);
      setVideoAwards(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video awards:", err);
    }
  };

  // ------------------ Achievements functionality ------------------
  const openAchievementsModal = (video) => {
    setSelectedVideo(video);
    setAchievementsModalOpen(true);
    fetchVideoAchievements(video.id);
  };

  const fetchVideoAchievements = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/achievements`);
      setVideoAchievements(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video achievements:", err);
    }
  };

  // ------------------ Milestones functionality ------------------
  const openMilestonesModal = (video) => {
    setSelectedVideo(video);
    setMilestonesModalOpen(true);
    fetchVideoMilestones(video.id);
  };

  const fetchVideoMilestones = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/milestones`);
      setVideoMilestones(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video milestones:", err);
    }
  };

  // ------------------ Goals functionality ------------------
  const openGoalsModal = (video) => {
    setSelectedVideo(video);
    setGoalsModalOpen(true);
    fetchVideoGoals(video.id);
  };

  const fetchVideoGoals = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/goals`);
      setVideoGoals(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video goals:", err);
    }
  };

  // ------------------ Dreams functionality ------------------
  const openDreamsModal = (video) => {
    setSelectedVideo(video);
    setDreamsModalOpen(true);
    fetchVideoDreams(video.id);
  };

  const fetchVideoDreams = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/dreams`);
      setVideoDreams(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video dreams:", err);
    }
  };

  // ------------------ Wishes functionality ------------------
  const openWishesModal = (video) => {
    setSelectedVideo(video);
    setWishesModalOpen(true);
    fetchVideoWishes(video.id);
  };

  const fetchVideoWishes = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/wishes`);
      setVideoWishes(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video wishes:", err);
    }
  };

  // ------------------ Hopes functionality ------------------
  const openHopesModal = (video) => {
    setSelectedVideo(video);
    setHopesModalOpen(true);
    fetchVideoHopes(video.id);
  };

  const fetchVideoHopes = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/hopes`);
      setVideoHopes(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video hopes:", err);
    }
  };

  // ------------------ Aspirations functionality ------------------
  const openAspirationsModal = (video) => {
    setSelectedVideo(video);
    setAspirationsModalOpen(true);
    fetchVideoAspirations(video.id);
  };

  const fetchVideoAspirations = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/aspirations`);
      setVideoAspirations(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video aspirations:", err);
    }
  };

  // ------------------ Ambitions functionality ------------------
  const openAmbitionsModal = (video) => {
    setSelectedVideo(video);
    setAmbitionsModalOpen(true);
    fetchVideoAmbitions(video.id);
  };

  const fetchVideoAmbitions = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/ambitions`);
      setVideoAmbitions(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video ambitions:", err);
    }
  };

  // ------------------ Desires functionality ------------------
  const openDesiresModal = (video) => {
    setSelectedVideo(video);
    setDesiresModalOpen(true);
    fetchVideoDesires(video.id);
  };

  const fetchVideoDesires = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/desires`);
      setVideoDesires(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video desires:", err);
    }
  };

  // ------------------ Cravings functionality ------------------
  const openCravingsModal = (video) => {
    setSelectedVideo(video);
    setCravingsModalOpen(true);
    fetchVideoCravings(video.id);
  };

  const fetchVideoCravings = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/cravings`);
      setVideoCravings(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video cravings:", err);
    }
  };

  // ------------------ Urges functionality ------------------
  const openUrgesModal = (video) => {
    setSelectedVideo(video);
    setUrgesModalOpen(true);
    fetchVideoUrges(video.id);
  };

  const fetchVideoUrges = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/urges`);
      setVideoUrges(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video urges:", err);
    }
  };

  // ------------------ Impulses functionality ------------------
  const openImpulsesModal = (video) => {
    setSelectedVideo(video);
    setImpulsesModalOpen(true);
    fetchVideoImpulses(video.id);
  };

  const fetchVideoImpulses = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/impulses`);
      setVideoImpulses(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video impulses:", err);
    }
  };

  // ------------------ Instincts functionality ------------------
  const openInstinctsModal = (video) => {
    setSelectedVideo(video);
    setInstinctsModalOpen(true);
    fetchVideoInstincts(video.id);
  };

  const fetchVideoInstincts = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/instincts`);
      setVideoInstincts(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video instincts:", err);
    }
  };

  // ------------------ Intuitions functionality ------------------
  const openIntuitionsModal = (video) => {
    setSelectedVideo(video);
    setIntuitionsModalOpen(true);
    fetchVideoIntuitions(video.id);
  };

  const fetchVideoIntuitions = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/intuitions`);
      setVideoIntuitions(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video intuitions:", err);
    }
  };

  // ------------------ Feelings functionality ------------------
  const openFeelingsModal = (video) => {
    setSelectedVideo(video);
    setFeelingsModalOpen(true);
    fetchVideoFeelings(video.id);
  };

  const fetchVideoFeelings = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/feelings`);
      setVideoFeelings(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video feelings:", err);
    }
  };

  // ------------------ Emotions functionality ------------------
  const openEmotionsModal = (video) => {
    setSelectedVideo(video);
    setEmotionsModalOpen(true);
    fetchVideoEmotions(video.id);
  };

  const fetchVideoEmotions = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/emotions`);
      setVideoEmotions(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video emotions:", err);
    }
  };

  // ------------------ Moods functionality ------------------
  const openMoodsModal = (video) => {
    setSelectedVideo(video);
    setMoodsModalOpen(true);
    fetchVideoMoods(video.id);
  };

  const fetchVideoMoods = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/moods`);
      setVideoMoods(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video moods:", err);
    }
  };

  // ------------------ Attitudes functionality ------------------
  const openAttitudesModal = (video) => {
    setSelectedVideo(video);
    setAttitudesModalOpen(true);
    fetchVideoAttitudes(video.id);
  };

  const fetchVideoAttitudes = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/attitudes`);
      setVideoAttitudes(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video attitudes:", err);
    }
  };

  // ------------------ Perspectives functionality ------------------
  const openPerspectivesModal = (video) => {
    setSelectedVideo(video);
    setPerspectivesModalOpen(true);
    fetchVideoPerspectives(video.id);
  };

  const fetchVideoPerspectives = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/perspectives`);
      setVideoPerspectives(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video perspectives:", err);
    }
  };

  // ------------------ Viewpoints functionality ------------------
  const openViewpointsModal = (video) => {
    setSelectedVideo(video);
    setViewpointsModalOpen(true);
    fetchVideoViewpoints(video.id);
  };

  const fetchVideoViewpoints = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/viewpoints`);
      setVideoViewpoints(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video viewpoints:", err);
    }
  };

  // ------------------ Opinions functionality ------------------
  const openOpinionsModal = (video) => {
    setSelectedVideo(video);
    setOpinionsModalOpen(true);
    fetchVideoOpinions(video.id);
  };

  const fetchVideoOpinions = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/opinions`);
      setVideoOpinions(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video opinions:", err);
    }
  };

  // ------------------ Beliefs functionality ------------------
  const openBeliefsModal = (video) => {
    setSelectedVideo(video);
    setBeliefsModalOpen(true);
    fetchVideoBeliefs(video.id);
  };

  const fetchVideoBeliefs = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/beliefs`);
      setVideoBeliefs(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video beliefs:", err);
    }
  };

  // ------------------ Values functionality ------------------
  const openValuesModal = (video) => {
    setSelectedVideo(video);
    setValuesModalOpen(true);
    fetchVideoValues(video.id);
  };

  const fetchVideoValues = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/values`);
      setVideoValues(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video values:", err);
    }
  };

  // ------------------ Principles functionality ------------------
  const openPrinciplesModal = (video) => {
    setSelectedVideo(video);
    setPrinciplesModalOpen(true);
    fetchVideoPrinciples(video.id);
  };

  const fetchVideoPrinciples = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/principles`);
      setVideoPrinciples(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video principles:", err);
    }
  };

  // ------------------ Ethics functionality ------------------
  const openEthicsModal = (video) => {
    setSelectedVideo(video);
    setEthicsModalOpen(true);
    fetchVideoEthics(video.id);
  };

  const fetchVideoEthics = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/ethics`);
      setVideoEthics(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video ethics:", err);
    }
  };

  // ------------------ Morals functionality ------------------
  const openMoralsModal = (video) => {
    setSelectedVideo(video);
    setMoralsModalOpen(true);
    fetchVideoMorals(video.id);
  };

  const fetchVideoMorals = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/morals`);
      setVideoMorals(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video morals:", err);
    }
  };

  // ------------------ Standards functionality ------------------
  const openStandardsModal = (video) => {
    setSelectedVideo(video);
    setStandardsModalOpen(true);
    fetchVideoStandards(video.id);
  };

  const fetchVideoStandards = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/standards`);
      setVideoStandards(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video standards:", err);
    }
  };

  // ------------------ Rules functionality ------------------
  const openRulesModal = (video) => {
    setSelectedVideo(video);
    setRulesModalOpen(true);
    fetchVideoRules(video.id);
  };

  const fetchVideoRules = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/rules`);
      setVideoRules(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video rules:", err);
    }
  };

  // ------------------ Regulations functionality ------------------
  const openRegulationsModal = (video) => {
    setSelectedVideo(video);
    setRegulationsModalOpen(true);
    fetchVideoRegulations(video.id);
  };

  const fetchVideoRegulations = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/regulations`);
      setVideoRegulations(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video regulations:", err);
    }
  };

  // ------------------ Laws functionality ------------------
  const openLawsModal = (video) => {
    setSelectedVideo(video);
    setLawsModalOpen(true);
    fetchVideoLaws(video.id);
  };

  const fetchVideoLaws = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/laws`);
      setVideoLaws(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video laws:", err);
    }
  };

  // ------------------ Policies functionality ------------------
  const openPoliciesModal = (video) => {
    setSelectedVideo(video);
    setPoliciesModalOpen(true);
    fetchVideoPolicies(video.id);
  };

  const fetchVideoPolicies = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/policies`);
      setVideoPolicies(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video policies:", err);
    }
  };

  // ------------------ Procedures functionality ------------------
  const openProceduresModal = (video) => {
    setSelectedVideo(video);
    setProceduresModalOpen(true);
    fetchVideoProcedures(video.id);
  };

  const fetchVideoProcedures = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/procedures`);
      setVideoProcedures(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video procedures:", err);
    }
  };

  // ------------------ Processes functionality ------------------
  const openProcessesModal = (video) => {
    setSelectedVideo(video);
    setProcessesModalOpen(true);
    fetchVideoProcesses(video.id);
  };

  const fetchVideoProcesses = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/processes`);
      setVideoProcesses(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video processes:", err);
    }
  };

  // ------------------ Methods functionality ------------------
  const openMethodsModal = (video) => {
    setSelectedVideo(video);
    setMethodsModalOpen(true);
    fetchVideoMethods(video.id);
  };

  const fetchVideoMethods = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/methods`);
      setVideoMethods(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video methods:", err);
    }
  };

  // ------------------ Techniques functionality ------------------
  const openTechniquesModal = (video) => {
    setSelectedVideo(video);
    setTechniquesModalOpen(true);
    fetchVideoTechniques(video.id);
  };

  const fetchVideoTechniques = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/techniques`);
      setVideoTechniques(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video techniques:", err);
    }
  };

  // ------------------ Skills functionality ------------------
  const openSkillsModal = (video) => {
    setSelectedVideo(video);
    setSkillsModalOpen(true);
    fetchVideoSkills(video.id);
  };

  const fetchVideoSkills = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/skills`);
      setVideoSkills(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video skills:", err);
    }
  };

  // ------------------ Abilities functionality ------------------
  const openAbilitiesModal = (video) => {
    setSelectedVideo(video);
    setAbilitiesModalOpen(true);
    fetchVideoAbilities(video.id);
  };

  const fetchVideoAbilities = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/abilities`);
      setVideoAbilities(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video abilities:", err);
    }
  };

  // ------------------ Talents functionality ------------------
  const openTalentsModal = (video) => {
    setSelectedVideo(video);
    setTalentsModalOpen(true);
    fetchVideoTalents(video.id);
  };

  const fetchVideoTalents = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/talents`);
      setVideoTalents(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video talents:", err);
    }
  };

  // ------------------ Gifts functionality ------------------
  const openGiftsModal = (video) => {
    setSelectedVideo(video);
    setGiftsModalOpen(true);
    fetchVideoGifts(video.id);
  };

  const fetchVideoGifts = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/gifts`);
      setVideoGifts(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video gifts:", err);
    }
  };

  // ------------------ Powers functionality ------------------
  const openPowersModal = (video) => {
    setSelectedVideo(video);
    setPowersModalOpen(true);
    fetchVideoPowers(video.id);
  };

  const fetchVideoPowers = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/powers`);
      setVideoPowers(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video powers:", err);
    }
  };

  // ------------------ Strengths functionality ------------------
  const openStrengthsModal = (video) => {
    setSelectedVideo(video);
    setStrengthsModalOpen(true);
    fetchVideoStrengths(video.id);
  };

  const fetchVideoStrengths = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/strengths`);
      setVideoStrengths(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video strengths:", err);
    }
  };

  // ------------------ Weaknesses functionality ------------------
  const openWeaknessesModal = (video) => {
    setSelectedVideo(video);
    setWeaknessesModalOpen(true);
    fetchVideoWeaknesses(video.id);
  };

  const fetchVideoWeaknesses = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/weaknesses`);
      setVideoWeaknesses(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video weaknesses:", err);
    }
  };

  // ------------------ Limitations functionality ------------------
  const openLimitationsModal = (video) => {
    setSelectedVideo(video);
    setLimitationsModalOpen(true);
    fetchVideoLimitations(video.id);
  };

  const fetchVideoLimitations = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/limitations`);
      setVideoLimitations(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video limitations:", err);
    }
  };

  // ------------------ Constraints functionality ------------------
  const openConstraintsModal = (video) => {
    setSelectedVideo(video);
    setConstraintsModalOpen(true);
    fetchVideoConstraints(video.id);
  };

  const fetchVideoConstraints = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/constraints`);
      setVideoConstraints(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video constraints:", err);
    }
  };

  // ------------------ Restrictions functionality ------------------
  const openRestrictionsModal = (video) => {
    setSelectedVideo(video);
    setRestrictionsModalOpen(true);
    fetchVideoRestrictions(video.id);
  };

  const fetchVideoRestrictions = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/restrictions`);
      setVideoRestrictions(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video restrictions:", err);
    }
  };

  // ------------------ Boundaries functionality ------------------
  const openBoundariesModal = (video) => {
    setSelectedVideo(video);
    setBoundariesModalOpen(true);
    fetchVideoBoundaries(video.id);
  };

  const fetchVideoBoundaries = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/boundaries`);
      setVideoBoundaries(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video boundaries:", err);
    }
  };

  // ------------------ Barriers functionality ------------------
  const openBarriersModal = (video) => {
    setSelectedVideo(video);
    setBarriersModalOpen(true);
    fetchVideoBarriers(video.id);
  };

  const fetchVideoBarriers = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/barriers`);
      setVideoBarriers(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video barriers:", err);
    }
  };

  // ------------------ Obstacles functionality ------------------
  const openObstaclesModal = (video) => {
    setSelectedVideo(video);
    setObstaclesModalOpen(true);
    fetchVideoObstacles(video.id);
  };

  const fetchVideoObstacles = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/obstacles`);
      setVideoObstacles(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video obstacles:", err);
    }
  };

  // ------------------ Challenges functionality ------------------
  const openChallengesModal = (video) => {
    setSelectedVideo(video);
    setChallengesModalOpen(true);
    fetchVideoChallenges(video.id);
  };

  const fetchVideoChallenges = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/challenges`);
      setVideoChallenges(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video challenges:", err);
    }
  };

  // ------------------ Difficulties functionality ------------------
  const openDifficultiesModal = (video) => {
    setSelectedVideo(video);
    setDifficultiesModalOpen(true);
    fetchVideoDifficulties(video.id);
  };

  const fetchVideoDifficulties = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/difficulties`);
      setVideoDifficulties(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video difficulties:", err);
    }
  };

  // ------------------ Problems functionality ------------------
  const openProblemsModal = (video) => {
    setSelectedVideo(video);
    setProblemsModalOpen(true);
    fetchVideoProblems(video.id);
  };

  const fetchVideoProblems = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/problems`);
      setVideoProblems(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video problems:", err);
    }
  };

  // ------------------ Issues functionality ------------------
  const openIssuesModal = (video) => {
    setSelectedVideo(video);
    setIssuesModalOpen(true);
    fetchVideoIssues(video.id);
  };

  const fetchVideoIssues = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/issues`);
      setVideoIssues(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video issues:", err);
    }
  };

  // ------------------ Concerns functionality ------------------
  const openConcernsModal = (video) => {
    setSelectedVideo(video);
    setConcernsModalOpen(true);
    fetchVideoConcerns(video.id);
  };

  const fetchVideoConcerns = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/concerns`);
      setVideoConcerns(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video concerns:", err);
    }
  };

  // ------------------ Worries functionality ------------------
  const openWorriesModal = (video) => {
    setSelectedVideo(video);
    setWorriesModalOpen(true);
    fetchVideoWorries(video.id);
  };

  const fetchVideoWorries = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/worries`);
      setVideoWorries(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video worries:", err);
    }
  };

  // ------------------ Anxieties functionality ------------------
  const openAnxietiesModal = (video) => {
    setSelectedVideo(video);
    setAnxietiesModalOpen(true);
    fetchVideoAnxieties(video.id);
  };

  const fetchVideoAnxieties = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/anxieties`);
      setVideoAnxieties(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video anxieties:", err);
    }
  };

  // ------------------ Fears functionality ------------------
  const openFearsModal = (video) => {
    setSelectedVideo(video);
    setFearsModalOpen(true);
    fetchVideoFears(video.id);
  };

  const fetchVideoFears = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/fears`);
      setVideoFears(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video fears:", err);
    }
  };

  // ------------------ Phobias functionality ------------------
  const openPhobiasModal = (video) => {
    setSelectedVideo(video);
    setPhobiasModalOpen(true);
    fetchVideoPhobias(video.id);
  };

  const fetchVideoPhobias = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/phobias`);
      setVideoPhobias(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video phobias:", err);
    }
  };

  // ------------------ Terrors functionality ------------------
  const openTerrorsModal = (video) => {
    setSelectedVideo(video);
    setTerrorsModalOpen(true);
    fetchVideoTerrors(video.id);
  };

  const fetchVideoTerrors = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/terrors`);
      setVideoTerrors(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video terrors:", err);
    }
  };

  // ------------------ Nightmares functionality ------------------
  const openNightmaresModal = (video) => {
    setSelectedVideo(video);
    setNightmaresModalOpen(true);
    fetchVideoNightmares(video.id);
  };

  const fetchVideoNightmares = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/nightmares`);
      setVideoNightmares(res.data || []);
    } catch (err) {
      console.error("Failed to fetch video nightmares:", err);
    }
  };

  // ------------------ Preload / IntersectionObserver for videos ------------------
  useEffect(() => {
    observerRef.current = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const idx = Number(entry.target.dataset.idx);
          const el = videoRefs.current[idx];
          if (el && el.preload !== "auto") el.preload = "auto";
        }
      });
    }, { root: null, rootMargin: "300px", threshold: 0.1 });

    return () => observerRef.current?.disconnect();
  }, []);

  useEffect(() => {
    videos.forEach((_, idx) => {
      const el = document.querySelector(`[data-idx="${idx}"]`);
      if (el && observerRef.current) observerRef.current.observe(el);
    });
  }, [videos]);

  // ------------------ Infinite load trigger ------------------
  useEffect(() => {
    if (!hasMore) return;
    if (videos.length - currentIndex <= 4) {
      fetchPage(page + 1);
    }
  }, [currentIndex, videos.length, hasMore, page, fetchPage]);

  // ------------------ Render user badge ------------------
  const renderUserBadge = (user) => {
    if (user.subscription === 'elite') {
      return <EliteBadge />;
    } else if (user.subscription === 'yearly') {
      return <YearlyPremiumBadge />;
    } else if (user.subscription === 'monthly') {
      return <MonthlyPremiumBadge />;
    } else if (user.role === 'musician') {
      return <MusicianBadge />;
    } else if (user.role === 'creator') {
      return <CreatorBadge />;
    }
    return null;
  };

  const VISIBLE_RADIUS = 1;
  const getLiveViewers = (videoId) => liveViewers[videoId] || 0;

  return (
    <div
      className="h-screen w-screen overflow-hidden bg-black relative"
      onTouchStart={handleTouchStart}
      onTouchMove={(e) => (touchEndY.current = e.touches[0].clientY)}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      style={{ fontFamily: "Inter, system-ui, Arial" }}
    >
      {/* VIDEO STACK */}
      {videos.map((video, idx) => {
        const offsetClass = idx === currentIndex ? "translate-y-0" : idx < currentIndex ? "-translate-y-full" : "translate-y-full";
        const shouldRenderVideo = Math.abs(idx - currentIndex) <= VISIBLE_RADIUS;
        const isActive = idx === currentIndex;
        
        return (
          <div
            key={video.id}
            className={`absolute inset-0 transition-transform duration-300 ${offsetClass}`}
            aria-hidden={idx !== currentIndex}
          >
            {shouldRenderVideo ? (
              <>
                <video
                  data-idx={idx}
                  ref={(el) => (videoRefs.current[idx] = el)}
                  src={video.videoUrl}
                  className="w-full h-full object-cover"
                  muted={isMuted}
                  playsInline
                  loop={videoLoop}
                  preload={idx === currentIndex ? "auto" : "metadata"}
                  onClick={(e) => handleDoubleTap(e, video, idx)}
                  onDoubleClick={(e) => handleDoubleTap(e, video, idx)}
                  onTimeUpdate={handleVideoTimeUpdate}
                />
                
                {isActive && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-4 pointer-events-auto"
                      onClick={togglePlayPause}
                    >
                      {isPaused ? <Play className="w-8 h-8 text-white" /> : <Pause className="w-8 h-8 text-white" />}
                    </button>
                  </div>
                )}
                
                {isActive && showProgressBar && (
                  <div 
                    className="absolute bottom-20 left-0 right-0 h-1 bg-gray-600 cursor-pointer"
                    onClick={handleVideoSeek}
                  >
                    <div 
                      className="h-full bg-red-500"
                      style={{ width: `${videoProgress}%` }}
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="w-full h-full bg-black" data-idx={idx}></div>
            )}

            {/* RIGHT SIDE ACTIONS */}
            <div className="absolute right-4 bottom-24 flex flex-col gap-6 text-white items-center">
              {/* Profile with story ring */}
              <div className="relative">
                {video.stories && video.stories.length > 0 && (
                  <div 
                    className="absolute -inset-1 bg-gradient-to-tr from-pink-500 to-yellow-500 rounded-full"
                    onClick={() => openStoryViewer(video)}
                  />
                )}
                <button
                  aria-label="Open Profile"
                  title={`Open @${video.username}`}
                  className="bg-white bg-opacity-10 w-12 h-12 rounded-full flex items-center justify-center relative"
                  onClick={() => openProfile(video.userId)}
                >
                  <img src={video.avatarUrl || "/avatar-placeholder.png"} alt="" className="w-10 h-10 rounded-full object-cover" />
                </button>
              </div>

              {/* Follow button */}
              {!followedUsers.includes(video.userId) && (
                <button
                  aria-label="Follow"
                  className="bg-red-500 w-12 h-12 rounded-full flex items-center justify-center text-white font-bold"
                  onClick={async () => {
                    try {
                      await axios.post(`${API_BASE}/users/${video.userId}/follow`);
                      setFollowedUsers(prev => [...prev, video.userId]);
                    } catch (err) { console.error(err); }
                  }}
                >
                  <UserPlus className="w-5 h-5" />
                </button>
              )}

              {/* Like with count */}
              <button aria-label="Like" className="flex flex-col items-center" onClick={() => likeVideo(video, idx)}>
                <Heart className={`w-8 h-8 ${video.liked ? "fill-red-500 text-red-500" : ""}`} />
                <span className="text-xs mt-1">{video.likes || 0}</span>
              </button>

              {/* Comments */}
              <button aria-label="Comments" className="flex flex-col items-center" onClick={() => openComments(video, idx)}>
                <MessageCircle className="w-8 h-8" />
                <span className="text-xs mt-1">{video.commentsCount || 0}</span>
              </button>

              {/* Video Reply */}
              <button 
                aria-label="Video Reply" 
                className="flex flex-col items-center" 
                onClick={() => openVideoReply(video)}
              >
                <Video className="w-8 h-8" />
                <span className="text-xs mt-1">Reply</span>
              </button>

              {/* Duet */}
              <button 
                aria-label="Duet" 
                className="flex flex-col items-center" 
                onClick={() => openDuetModal(video)}
              >
                <Split className="w-8 h-8" />
                <span className="text-xs mt-1">Duet</span>
              </button>

              {/* Stitch */}
              <button 
                aria-label="Stitch" 
                className="flex flex-col items-center" 
                onClick={() => openStitchModal(video)}
              >
                <Layers className="w-8 h-8" />
                <span className="text-xs mt-1">Stitch</span>
              </button>

              {/* Reaction */}
              <button 
                aria-label="Reaction" 
                className="flex flex-col items-center" 
                onClick={() => openReactionModal(video)}
              >
                <Smile className="w-8 h-8" />
                <span className="text-xs mt-1">React</span>
              </button>

              {/* Bookmark */}
              <button 
                aria-label="Bookmark" 
                className="flex flex-col items-center" 
                onClick={() => bookmarkVideo(video, idx)}
              >
                <Bookmark className={`w-8 h-8 ${bookmarkedVideos.includes(video.id) ? "fill-white" : ""}`} />
              </button>

              {/* Share */}
              <button aria-label="Share" className="flex flex-col items-center" onClick={() => shareVideo(video)}>
                <Share2 className="w-7 h-7" />
              </button>

              {/* Picture in Picture */}
              <button 
                aria-label="Picture in Picture" 
                className="flex flex-col items-center" 
                onClick={togglePipMode}
              >
                <PictureInPicture className="w-7 h-7" />
              </button>

              {/* More options */}
              <button 
                aria-label="More options" 
                className="flex flex-col items-center" 
                onClick={() => {
                  setSelectedVideo(video);
                  setOptionsModalOpen(true);
                }}
              >
                <MoreVertical className="w-7 h-7" />
              </button>
            </div>

            {/* BOTTOM INFO: username, caption, sound */}
            <div className="absolute bottom-6 left-4 text-white max-w-[60%]">
              <div className="flex items-center gap-2 mb-2">
                <p className="font-bold">@{video.username}</p>
                {renderUserBadge(video)}
                {video.verified && <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-xs">✓</div>}
              </div>
              
              <p className="text-sm opacity-90 mb-3">{video.caption}</p>

              {/* Hashtags */}
              {video.hashtags && video.hashtags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {video.hashtags.map(tag => (
                    <button 
                      key={tag}
                      className="text-blue-400 text-sm"
                      onClick={() => {/* Handle hashtag click */}}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}

              {/* Location */}
              {video.location && (
                <div className="flex items-center gap-2 mb-3">
                  <MapPin className="w-4 h-4" />
                  <span className="text-sm">{video.location.name}</span>
                </div>
              )}

              {/* Shopping tags */}
              {video.shoppingItems && video.shoppingItems.length > 0 && (
                <div className="flex items-center gap-2 mb-3">
                  <ShoppingBag className="w-4 h-4" />
                  <span className="text-sm">{video.shoppingItems.length} items</span>
                </div>
              )}

              {/* Poll */}
              {video.poll && (
                <div className="bg-black bg-opacity-50 rounded-lg p-3 mb-3">
                  <p className="text-sm font-bold mb-2">{video.poll.question}</p>
                  <div className="space-y-2">
                    {video.poll.options.map((option, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-700 rounded-full h-6 relative overflow-hidden">
                          <div 
                            className="absolute top-0 left-0 h-full bg-blue-500"
                            style={{ width: `${option.percentage || 0}%` }}
                          />
                          <span className="relative z-10 text-xs px-2">{option.text}</span>
                        </div>
                        <span className="text-xs">{option.percentage || 0}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <button
                  onClick={() => openSoundModal(video.soundName)}
                  className="flex items-center gap-2"
                  aria-label={`Open sound ${video.soundName}`}
                >
                  <Music className="w-5 h-5" />
                  <span className="text-sm">{video.soundName}</span>
                </button>

                <div className="ml-3 px-2 py-1 bg-black bg-opacity-50 rounded text-xs flex items-center gap-2">
                  <Eye className="w-4 h-4" />
                  <span>{getLiveViewers(video.id)}</span>
                </div>
              </div>
            </div>

            {/* Video controls overlay */}
            {isActive && (
              <div 
                className="absolute inset-0 flex flex-col justify-between p-4 pointer-events-none"
                onMouseEnter={() => setShowProgressBar(true)}
                onMouseLeave={() => setShowProgressBar(false)}
              >
                <div className="flex justify-between items-start pointer-events-auto">
                  <div className="flex items-center gap-2">
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
                    >
                      <ChevronLeft className="w-5 h-5 text-white" />
                    </button>
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={() => setCurrentIndex(Math.min(videos.length - 1, currentIndex + 1))}
                    >
                      <ChevronRight className="w-5 h-5 text-white" />
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={toggleMute}
                    >
                      {isMuted ? <VolumeX className="w-5 h-5 text-white" /> : <Volume2 className="w-5 h-5 text-white" />}
                    </button>
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={changePlaybackSpeed}
                    >
                      <span className="text-white text-xs">{playbackRate}x</span>
                    </button>
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={() => openQualityModal(video)}
                    >
                      <Settings className="w-5 h-5 text-white" />
                    </button>
                  </div>
                </div>
                
                <div className="flex justify-between items-end pointer-events-auto">
                  <div className="flex items-center gap-2">
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={() => openEffectsModal(video)}
                    >
                      <Sparkles className="w-5 h-5 text-white" />
                    </button>
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={() => openFiltersModal(video)}
                    >
                      <Filter className="w-5 h-5 text-white" />
                    </button>
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={() => openArEffectsModal(video)}
                    >
                      <Wand2 className="w-5 h-5 text-white" />
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={toggleVideoLoop}
                    >
                      <Repeat className={`w-5 h-5 text-white ${videoLoop ? "" : "opacity-50"}`} />
                    </button>
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={toggleVideoShuffle}
                    >
                      <Shuffle className={`w-5 h-5 text-white ${videoShuffle ? "" : "opacity-50"}`} />
                    </button>
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={() => openPlaylistModal(video)}
                    >
                      <ListMusic className="w-5 h-5 text-white" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Hearts overlay animations */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {hearts.map(h => (
          <div
            key={h.id}
            className="absolute text-white"
            style={{
              left: `${h.x * 100}%`,
              top: `${h.y * 100}%`,
              transform: `translate(-50%,-50%) rotate(${h.rotate}deg)`,
              width: h.size,
              height: h.size,
              opacity: 1,
              animation: "heartFloat 1.2s ease-out forwards",
            }}
          >
            <Heart className="w-full h-full fill-red-500" />
          </div>
        ))}
      </div>

      {/* Trending Hashtags Sidebar */}
      <div className="absolute left-4 top-20 bg-black bg-opacity-50 rounded-lg p-3 max-w-[200px]">
        <h3 className="text-white font-bold mb-2 flex items-center gap-2">
          <TrendingUp className="w-4 h-4" />
          Trending
        </h3>
        <div className="space-y-2">
          {trendingHashtags.slice(0, 5).map((tag, idx) => (
            <button 
              key={idx}
              className="text-blue-400 text-sm block w-full text-left"
              onClick={() => {/* Handle hashtag click */}}
            >
              #{tag.hashtag}
            </button>
          ))}
        </div>
      </div>

      {/* Recording Timer */}
      {timerActive && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-black bg-opacity-80 rounded-full w-24 h-24 flex items-center justify-center text-white text-4xl font-bold">
          {timerSeconds}
        </div>
      )}

      {/* Recording Indicator */}
      {isRecording && (
        <div className="absolute top-4 left-4 bg-red-500 rounded-full px-3 py-1 flex items-center gap-2">
          <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
          <span className="text-white text-sm">Recording</span>
        </div>
      )}

      {/* Screen Recording Indicator */}
      {screenRecording && (
        <div className="absolute top-4 left-4 bg-red-500 rounded-full px-3 py-1 flex items-center gap-2">
          <Monitor className="w-4 h-4 text-white" />
          <span className="text-white text-sm">Screen Recording</span>
        </div>
      )}

      {/* Voiceover Recording Indicator */}
      {voiceoverRecording && (
        <div className="absolute top-4 left-4 bg-red-500 rounded-full px-3 py-1 flex items-center gap-2">
          <Mic className="w-4 h-4 text-white" />
          <span className="text-white text-sm">Voiceover Recording</span>
        </div>
      )}

      {/* Live Streaming Indicator */}
      {liveStreaming && (
        <div className="absolute top-4 left-4 bg-red-500 rounded-full px-3 py-1 flex items-center gap-2">
          <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
          <span className="text-white text-sm">LIVE</span>
        </div>
      )}

      {/* Super Chat Indicator */}
      {superChatEnabled && (
        <div className="absolute top-4 left-4 bg-purple-500 rounded-full px-3 py-1 flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-white" />
          <span className="text-white text-sm">Super Chat</span>
        </div>
      )}

      {/* Gifts Indicator */}
      {giftsEnabled && (
        <div className="absolute top-4 left-4 bg-pink-500 rounded-full px-3 py-1 flex items-center gap-2">
          <Gift className="w-4 h-4 text-white" />
          <span className="text-white text-sm">Gifts</span>
        </div>
      )}

      {/* Cast Indicator */}
      {videoCast && (
        <div className="absolute top-4 left-4 bg-blue-500 rounded-full px-3 py-1 flex items-center gap-2">
          <Tv className="w-4 h-4 text-white" />
          <span className="text-white text-sm">Casting</span>
        </div>
      )}

      {/* Auto Captions Indicator */}
      {autoCaptions && (
        <div className="absolute bottom-20 left-4 bg-black bg-opacity-50 rounded-lg px-3 py-2">
          <div className="text-white text-sm">
            {captions.length > 0 && captions[0].text}
          </div>
        </div>
      )}

      {/* DUET MODAL */}
      {duetModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col items-center justify-center">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Duet with @{selectedVideo.username}</h3>
              <button onClick={() => setDuetModalOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Select video file</label>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setDuetVideo(e.target.files[0])}
                className="w-full bg-black text-white p-2 rounded"
              />
            </div>
            
            {duetVideo && (
              <div className="mb-4">
                <p className="text-sm mb-2">Preview:</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-xs mb-1">Original</p>
                    <video
                      src={selectedVideo.videoUrl}
                      className="w-full h-32 object-cover rounded"
                      muted
                      loop
                    />
                  </div>
                  <div>
                    <p className="text-xs mb-1">Your video</p>
                    <video
                      src={URL.createObjectURL(duetVideo)}
                      className="w-full h-32 object-cover rounded"
                      muted
                      loop
                    />
                  </div>
                </div>
              </div>
            )}
            
            <div className="flex gap-2">
              <button 
                onClick={() => setDuetModalOpen(false)}
                className="flex-1 bg-gray-700 p-2 rounded"
              >
                Cancel
              </button>
              <button 
                onClick={() => submitDuet(duetVideo)}
                className="flex-1 bg-blue-600 p-2 rounded"
                disabled={!duetVideo}
              >
                Post Duet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STITCH MODAL */}
      {stitchModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col items-center justify-center">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Stitch with @{selectedVideo.username}</h3>
              <button onClick={() => setStitchModalOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Select video file</label>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setStitchVideo(e.target.files[0])}
                className="w-full bg-black text-white p-2 rounded"
              />
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Select clip from original (seconds)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Start"
                  min="0"
                  className="flex-1 bg-black text-white p-2 rounded"
                  onChange={(e) => setStitchStartTime(e.target.value)}
                />
                <input
                  type="number"
                  placeholder="End"
                  min="0"
                  className="flex-1 bg-black text-white p-2 rounded"
                  onChange={(e) => setStitchEndTime(e.target.value)}
                />
              </div>
            </div>
            
            {stitchVideo && (
              <div className="mb-4">
                <p className="text-sm mb-2">Preview:</p>
                <video
                  src={URL.createObjectURL(stitchVideo)}
                  className="w-full h-32 object-cover rounded"
                  muted
                  loop
                />
              </div>
            )}
            
            <div className="flex gap-2">
              <button 
                onClick={() => setStitchModalOpen(false)}
                className="flex-1 bg-gray-700 p-2 rounded"
              >
                Cancel
              </button>
              <button 
                onClick={() => submitStitch(stitchVideo, stitchStartTime, stitchEndTime)}
                className="flex-1 bg-blue-600 p-2 rounded"
                disabled={!stitchVideo}
              >
                Post Stitch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POLL MODAL */}
      {pollModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col items-center justify-center">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Create Poll</h3>
              <button onClick={() => setPollModalOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Question</label>
              <input
                type="text"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="Ask a question..."
                className="w-full bg-black text-white p-2 rounded"
              />
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Options</label>
              {pollOptions.map((option, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => updatePollOption(index, e.target.value)}
                    placeholder={`Option ${index + 1}`}
                    className="flex-1 bg-black text-white p-2 rounded"
                  />
                  {pollOptions.length > 2 && (
                    <button
                      onClick={() => removePollOption(index)}
                      className="bg-red-500 p-2 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              {pollOptions.length < 4 && (
                <button
                  onClick={addPollOption}
                  className="bg-blue-500 p-2 rounded text-sm w-full"
                >
                  Add Option
                </button>
              )}
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setPollModalOpen(false)}
                className="flex-1 bg-gray-700 p-2 rounded"
              >
                Cancel
              </button>
              <button 
                onClick={submitPoll}
                className="flex-1 bg-blue-600 p-2 rounded"
                disabled={!pollQuestion || pollOptions.some(option => !option.trim())}
              >
                Create Poll
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHOPPING MODAL */}
      {shoppingModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Shopping Items</h3>
            <button onClick={() => setShoppingModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-4">
            {shoppingItems.length === 0 && <div className="text-sm opacity-70">No shopping items yet.</div>}
            {shoppingItems.map(item => (
              <div key={item.id} className="p-2 bg-black bg-opacity-40 rounded flex items-center gap-3">
                <img src={item.imageUrl || "/product-placeholder.png"} alt="" className="w-16 h-16 rounded object-cover" />
                <div className="flex-1">
                  <div className="font-bold text-sm">{item.name}</div>
                  <div className="text-sm opacity-70">${item.price}</div>
                </div>
                <button 
                  onClick={() => removeShoppingItem(item.id)}
                  className="bg-red-500 p-2 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button 
              onClick={() => {/* Open add shopping item form */}}
              className="flex-1 bg-blue-600 p-2 rounded"
            >
              Add Item
            </button>
          </div>
        </div>
      )}

      {/* EFFECTS MODAL */}
      {effectsModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Effects</h3>
            <button onClick={() => setEffectsModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-3 gap-3">
              {videoEffects.map(effect => (
                <div 
                  key={effect.id}
                  className={`bg-gray-800 rounded-lg p-3 cursor-pointer ${selectedEffect?.id === effect.id ? 'ring-2 ring-blue-500' : ''}`}
                  onClick={() => applyEffect(effect.id)}
                >
                  <img src={effect.thumbnailUrl || "/effect-placeholder.png"} alt={effect.name} className="w-full h-20 object-cover rounded mb-2" />
                  <p className="text-xs text-center">{effect.name}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LOCATION MODAL */}
      {locationModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col items-center justify-center">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Add Location</h3>
              <button onClick={() => setLocationModalOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Search for a location</label>
              <input
                type="text"
                placeholder="Enter location..."
                className="w-full bg-black text-white p-2 rounded"
                onChange={(e) => {/* Handle location search */}}
              />
            </div>
            
            <div className="mb-4">
              <p className="text-sm mb-2">Recent locations:</p>
              <div className="space-y-2">
                <div className="bg-black bg-opacity-50 p-2 rounded cursor-pointer hover:bg-opacity-70">
                  <p className="text-sm">New York, NY</p>
                </div>
                <div className="bg-black bg-opacity-50 p-2 rounded cursor-pointer hover:bg-opacity-70">
                  <p className="text-sm">Los Angeles, CA</p>
                </div>
                <div className="bg-black bg-opacity-50 p-2 rounded cursor-pointer hover:bg-opacity-70">
                  <p className="text-sm">Chicago, IL</p>
                </div>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setLocationModalOpen(false)}
                className="flex-1 bg-gray-700 p-2 rounded"
              >
                Cancel
              </button>
              <button 
                onClick={() => addLocation({ name: "Selected Location" })}
                className="flex-1 bg-blue-600 p-2 rounded"
              >
                Add Location
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COLLABORATION MODAL */}
      {collaborationModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Collaborators</h3>
            <button onClick={() => setCollaborationModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="mb-4">
            <input
              type="text"
              placeholder="Search for users to collaborate with..."
              className="w-full bg-black text-white p-2 rounded"
              onChange={(e) => {/* Handle user search */}}
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-4">
            {collaborators.length === 0 && <div className="text-sm opacity-70">No collaborators yet.</div>}
            {collaborators.map(user => (
              <div key={user.id} className="p-2 bg-black bg-opacity-40 rounded flex items-center gap-3">
                <img src={user.avatarUrl || "/avatar-placeholder.png"} alt="" className="w-10 h-10 rounded-full object-cover" />
                <div className="flex-1">
                  <div className="font-bold text-sm">@{user.username}</div>
                </div>
                <button 
                  onClick={() => removeCollaborator(user.id)}
                  className="bg-red-500 p-2 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button 
              onClick={() => {/* Open add collaborator form */}}
              className="flex-1 bg-blue-600 p-2 rounded"
            >
              Add Collaborator
            </button>
          </div>
        </div>
      )}

      {/* QUALITY MODAL */}
      {qualityModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col items-center justify-center">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Video Quality</h3>
              <button onClick={() => setQualityModalOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-2">
              <button 
                className={`w-full p-3 rounded flex justify-between items-center ${videoQuality === 'auto' ? 'bg-blue-600' : 'bg-black bg-opacity-50'}`}
                onClick={() => changeVideoQuality('auto')}
              >
                <span>Auto</span>
                {videoQuality === 'auto' && <CheckCircle className="w-5 h-5" />}
              </button>
              <button 
                className={`w-full p-3 rounded flex justify-between items-center ${videoQuality === '1080p' ? 'bg-blue-600' : 'bg-black bg-opacity-50'}`}
                onClick={() => changeVideoQuality('1080p')}
              >
                <span>1080p HD</span>
                {videoQuality === '1080p' && <CheckCircle className="w-5 h-5" />}
              </button>
              <button 
                className={`w-full p-3 rounded flex justify-between items-center ${videoQuality === '720p' ? 'bg-blue-600' : 'bg-black bg-opacity-50'}`}
                onClick={() => changeVideoQuality('720p')}
              >
                <span>720p</span>
                {videoQuality === '720p' && <CheckCircle className="w-5 h-5" />}
              </button>
              <button 
                className={`w-full p-3 rounded flex justify-between items-center ${videoQuality === '480p' ? 'bg-blue-600' : 'bg-black bg-opacity-50'}`}
                onClick={() => changeVideoQuality('480p')}
              >
                <span>480p</span>
                {videoQuality === '480p' && <CheckCircle className="w-5 h-5" />}
              </button>
              <button 
                className={`w-full p-3 rounded flex justify-between items-center ${videoQuality === '360p' ? 'bg-blue-600' : 'bg-black bg-opacity-50'}`}
                onClick={() => changeVideoQuality('360p')}
              >
                <span>360p</span>
                {videoQuality === '360p' && <CheckCircle className="w-5 h-5" />}
              </button>
              <button 
                className={`w-full p-3 rounded flex justify-between items-center ${videoQuality === '240p' ? 'bg-blue-600' : 'bg-black bg-opacity-50'}`}
                onClick={() => changeVideoQuality('240p')}
              >
                <span>240p</span>
                {videoQuality === '240p' && <CheckCircle className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHALLENGE MODAL */}
      {challengeModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Challenges</h3>
            <button onClick={() => setChallengeModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-2 gap-3">
              {challenges.map(challenge => (
                <div 
                  key={challenge.id}
                  className="bg-gray-800 rounded-lg p-3 cursor-pointer hover:bg-opacity-70"
                  onClick={() => joinChallenge(challenge.id)}
                >
                  <img src={challenge.thumbnailUrl || "/challenge-placeholder.png"} alt={challenge.name} className="w-full h-24 object-cover rounded mb-2" />
                  <p className="text-sm font-bold">{challenge.name}</p>
                  <p className="text-xs opacity-70">{challenge.participants} participants</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VOICE EFFECTS MODAL */}
      {voiceEffectsModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Voice Effects</h3>
            <button onClick={() => setVoiceEffectsModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-3 gap-3">
              {voiceEffects.map(effect => (
                <div 
                  key={effect.id}
                  className={`bg-gray-800 rounded-lg p-3 cursor-pointer ${selectedVoiceEffect?.id === effect.id ? 'ring-2 ring-blue-500' : ''}`}
                  onClick={() => applyVoiceEffect(effect.id)}
                >
                  <div className="w-full h-16 bg-gray-700 rounded mb-2 flex items-center justify-center">
                    <Mic className="w-6 h-6" />
                  </div>
                  <p className="text-xs text-center">{effect.name}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TEMPLATES MODAL */}
      {templatesModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Templates</h3>
            <button onClick={() => setTemplatesModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-2 gap-3">
              {templates.map(template => (
                <div 
                  key={template.id}
                  className={`bg-gray-800 rounded-lg p-3 cursor-pointer ${selectedTemplate?.id === template.id ? 'ring-2 ring-blue-500' : ''}`}
                  onClick={() => useTemplate(template.id)}
                >
                  <img src={template.thumbnailUrl || "/template-placeholder.png"} alt={template.name} className="w-full h-24 object-cover rounded mb-2" />
                  <p className="text-sm font-bold">{template.name}</p>
                  <p className="text-xs opacity-70">{template.category}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* REACTION MODAL */}
      {reactionModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col items-center justify-center">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">React to @{selectedVideo.username}</h3>
              <button onClick={() => setReactionModalOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Select video file</label>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setReactionVideo(e.target.files[0])}
                className="w-full bg-black text-white p-2 rounded"
              />
            </div>
            
            {reactionVideo && (
              <div className="mb-4">
                <p className="text-sm mb-2">Preview:</p>
                <video
                  src={URL.createObjectURL(reactionVideo)}
                  className="w-full h-32 object-cover rounded"
                  muted
                  loop
                />
              </div>
            )}
            
            <div className="flex gap-2">
              <button 
                onClick={() => setReactionModalOpen(false)}
                className="flex-1 bg-gray-700 p-2 rounded"
              >
                Cancel
              </button>
              <button 
                onClick={() => submitReaction(reactionVideo)}
                className="flex-1 bg-blue-600 p-2 rounded"
                disabled={!reactionVideo}
              >
                Post Reaction
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DONATION MODAL */}
      {donationModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col items-center justify-center">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Support @{selectedVideo.username}</h3>
              <button onClick={() => setDonationModalOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Donation Amount ($)</label>
              <input
                type="number"
                min="1"
                step="1"
                value={donationAmount}
                onChange={(e) => setDonationAmount(e.target.value)}
                className="w-full bg-black text-white p-2 rounded"
              />
            </div>
            
            <div className="mb-4">
              <div className="grid grid-cols-4 gap-2">
                <button 
                  className="bg-gray-700 p-2 rounded"
                  onClick={() => setDonationAmount(1)}
                >
                  $1
                </button>
                <button 
                  className="bg-gray-700 p-2 rounded"
                  onClick={() => setDonationAmount(5)}
                >
                  $5
                </button>
                <button 
                  className="bg-gray-700 p-2 rounded"
                  onClick={() => setDonationAmount(10)}
                >
                  $10
                </button>
                <button 
                  className="bg-gray-700 p-2 rounded"
                  onClick={() => setDonationAmount(25)}
                >
                  $25
                </button>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setDonationModalOpen(false)}
                className="flex-1 bg-gray-700 p-2 rounded"
              >
                Cancel
              </button>
              <button 
                onClick={sendDonation}
                className="flex-1 bg-blue-600 p-2 rounded"
                disabled={donationAmount <= 0}
              >
                Send Donation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AR EFFECTS MODAL */}
      {arEffectsModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">AR Effects</h3>
            <button onClick={() => setArEffectsModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-3 gap-3">
              {arEffects.map(effect => (
                <div 
                  key={effect.id}
                  className="bg-gray-800 rounded-lg p-3 cursor-pointer hover:bg-opacity-70"
                  onClick={() => applyArEffect(effect.id)}
                >
                  <img src={effect.thumbnailUrl || "/ar-effect-placeholder.png"} alt={effect.name} className="w-full h-20 object-cover rounded mb-2" />
                  <p className="text-xs text-center">{effect.name}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CHAPTERS MODAL */}
      {chaptersModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Video Chapters</h3>
            <button onClick={() => setChaptersModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-4">
            {videoChapters.length === 0 && <div className="text-sm opacity-70">No chapters yet.</div>}
            {videoChapters.map(chapter => (
              <div key={chapter.id} className="p-2 bg-black bg-opacity-40 rounded flex items-center gap-3">
                <div className="flex-1">
                  <div className="font-bold text-sm">{chapter.title}</div>
                  <div className="text-xs opacity-70">{chapter.startTime}s - {chapter.endTime}s</div>
                </div>
                <button 
                  onClick={() => removeChapter(chapter.id)}
                  className="bg-red-500 p-2 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button 
              onClick={() => {/* Open add chapter form */}}
              className="flex-1 bg-blue-600 p-2 rounded"
            >
              Add Chapter
            </button>
          </div>
        </div>
      )}

      {/* STORY VIEWER */}
      {showStoryViewer && stories.length > 0 && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
          {/* Progress Bars */}
          <div className="flex gap-1 p-4">
            {stories.map((_, index) => (
              <div
                key={index}
                className={`h-1 flex-1 rounded-full ${
                  index < currentStoryIndex 
                    ? "bg-white" 
                    : index === currentStoryIndex 
                      ? "bg-white animate-pulse" 
                      : "bg-gray-600"
                }`}
              />
            ))}
          </div>
          
          {/* Story Content */}
          <div className="flex-1 relative">
            <img
              src={stories[currentStoryIndex].media}
              alt="Story"
              className="w-full h-full object-contain"
            />
            
            {/* User Info */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <img
                src={stories[currentStoryIndex].userAvatar}
                alt={stories[currentStoryIndex].username}
                className="w-10 h-10 rounded-full border-2 border-white object-cover"
              />
              <div>
                <p className="font-semibold">{stories[currentStoryIndex].username}</p>
                <p className="text-xs text-gray-300">
                  {new Date(stories[currentStoryIndex].createdAt).toLocaleString()}
                </p>
              </div>
            </div>
            
            {/* Navigation */}
            <button
              onClick={() => setCurrentStoryIndex(Math.max(0, currentStoryIndex - 1))}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            
            <button
              onClick={() => setCurrentStoryIndex(Math.min(stories.length - 1, currentStoryIndex + 1))}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
            
            {/* Close Button */}
            <button
              onClick={() => setShowStoryViewer(false)}
              className="absolute top-4 right-4 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      {/* VIDEO REPLY MODAL */}
      {videoReplyModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col items-center justify-center">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Reply with Video</h3>
              <button onClick={() => setVideoReplyModalOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Select video file</label>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setReplyVideo(e.target.files[0])}
                className="w-full bg-black text-white p-2 rounded"
              />
            </div>
            
            {replyVideo && (
              <video
                src={URL.createObjectURL(replyVideo)}
                className="w-full h-48 object-cover rounded mb-4"
                controls
              />
            )}
            
            <div className="flex gap-2">
              <button 
                onClick={() => setVideoReplyModalOpen(false)}
                className="flex-1 bg-gray-700 p-2 rounded"
              >
                Cancel
              </button>
              <button 
                onClick={() => submitVideoReply(replyVideo)}
                className="flex-1 bg-blue-600 p-2 rounded"
                disabled={!replyVideo}
              >
                Post Reply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMMENT MODAL */}
      {commentModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Comments ({comments.length})</h3>
            <button onClick={() => {
              setCommentModalOpen(false);
              setReplyingTo(null);
              setNewComment("");
            }}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-4">
            {comments.length === 0 && <div className="text-sm opacity-70">No comments yet — be the first!</div>}
            {comments.map(c => (
              <div key={c.id} className="p-2 bg-black bg-opacity-40 rounded">
                <div className="flex items-start gap-2">
                  <img src={c.avatarUrl || "/avatar-placeholder.png"} alt="" className="w-8 h-8 rounded-full object-cover" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="font-bold text-sm">@{c.username}</div>
                      {renderUserBadge(c)}
                    </div>
                    
                    {c.parentId && (
                      <div className="text-xs opacity-60 mb-1">
                        Replying to @{c.replyToUsername}
                      </div>
                    )}
                    
                    <div className="text-sm">{c.text}</div>
                    <div className="flex items-center gap-3 mt-2 text-xs opacity-60">
                      <span>{new Date(c.createdAt || Date.now()).toLocaleString()}</span>
                      {c.likes > 0 && <span>{c.likes} likes</span>}
                      <button 
                        onClick={() => setReplyingTo(c)}
                        className="hover:text-white"
                      >
                        Reply
                      </button>
                      
                      {(c.userId === selectedVideo.userId || c.isOwner) && (
                        <button 
                          onClick={() => deleteComment(c.id)}
                          className="hover:text-red-400"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                    
                    {/* Nested replies */}
                    {c.replies && c.replies.length > 0 && (
                      <div className="ml-4 mt-2 space-y-2">
                        {c.replies.map(reply => (
                          <div key={reply.id} className="p-2 bg-black bg-opacity-30 rounded">
                            <div className="flex items-center gap-2 mb-1">
                              <img src={reply.avatarUrl || "/avatar-placeholder.png"} alt="" className="w-6 h-6 rounded-full object-cover" />
                              <div className="font-bold text-sm">@{reply.username}</div>
                              {renderUserBadge(reply)}
                            </div>
                            <div className="text-sm">{reply.text}</div>
                            <div className="flex items-center gap-3 mt-1 text-xs opacity-60">
                              <span>{new Date(reply.createdAt).toLocaleString()}</span>
                              {reply.likes > 0 && <span>{reply.likes} likes</span>}
                              {(reply.userId === selectedVideo.userId || reply.isOwner) && (
                                <button 
                                  onClick={() => deleteComment(reply.id)}
                                  className="hover:text-red-400"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Reply input */}
          {replyingTo && (
            <div className="bg-gray-800 p-2 rounded mb-2 flex items-center justify-between">
              <span className="text-sm">Replying to @{replyingTo.username}</span>
              <button onClick={() => setReplyingTo(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex gap-2 items-center">
            <button 
              onClick={() => setEmojiPickerOpen(!emojiPickerOpen)}
              className="p-2"
            >
              <Smile className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setGifPickerOpen(!gifPickerOpen)}
              className="p-2"
            >
              <Gift className="w-5 h-5" />
            </button>
            <input
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={replyingTo ? `Reply to @${replyingTo.username}...` : "Add a comment..."}
              className="flex-1 rounded px-3 py-2 bg-gray-800 text-white"
              onKeyDown={(e) => { if (e.key === "Enter") submitComment(); }}
            />
            <button onClick={submitComment} className="bg-blue-500 px-4 py-2 rounded">
              <Send className="w-5 h-5" />
            </button>
          </div>

          {/* Emoji Picker */}
          {emojiPickerOpen && (
            <div className="absolute bottom-16 left-4 bg-gray-800 rounded-lg p-2 grid grid-cols-5 gap-2">
              {emojis.map(emoji => (
                <button 
                  key={emoji}
                  onClick={() => addEmojiToComment(emoji)}
                  className="text-2xl p-1 hover:bg-gray-700 rounded"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {/* GIF Picker */}
          {gifPickerOpen && (
            <div className="absolute bottom-16 left-4 right-4 bg-gray-800 rounded-lg p-4">
              <input
                type="text"
                value={gifSearch}
                onChange={(e) => setGifSearch(e.target.value)}
                placeholder="Search GIFs..."
                className="w-full bg-black text-white p-2 rounded mb-3"
              />
              <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto">
                {gifResults.map(gif => (
                  <img
                    key={gif.id}
                    src={gif.url}
                    alt="GIF"
                    className="w-full h-24 object-cover rounded cursor-pointer hover:opacity-80"
                    onClick={() => {
                      setNewComment(prev => prev + ` ${gif.url} `);
                      setGifPickerOpen(false);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* OPTIONS MODAL */}
      {optionsModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Options</h3>
            <button onClick={() => setOptionsModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="space-y-2">
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openAnalyticsModal(selectedVideo);
                }}
              >
                <BarChart3 className="w-5 h-5" />
                <span>View Analytics</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openDownloadModal(selectedVideo);
                }}
              >
                <Download className="w-5 h-5" />
                <span>Download Video</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openQrCodeModal(selectedVideo);
                }}
              >
                <ScanQrCode className="w-5 h-5" />
                <span>Generate QR Code</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openCastModal();
                }}
              >
                <Tv className="w-5 h-5" />
                <span>Cast to TV</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openSubtitlesModal(selectedVideo);
                }}
              >
                <FileText className="w-5 h-5" />
                <span>Subtitles/CC</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openAccessibilityModal(selectedVideo);
                }}
              >
                <Settings className="w-5 h-5" />
                <span>Accessibility</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openTagsModal(selectedVideo);
                }}
              >
                <Hash className="w-5 h-5" />
                <span>Tags</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openCategoriesModal(selectedVideo);
                }}
              >
                <Grid3x3 className="w-5 h-5" />
                <span>Categories</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openAgeRestrictionModal(selectedVideo);
                }}
              >
                <Shield className="w-5 h-5" />
                <span>Age Restriction</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openMonetizationModal(selectedVideo);
                }}
              >
                <DollarSign className="w-5 h-5" />
                <span>Monetization</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openSponsorshipModal(selectedVideo);
                }}
              >
                <Award className="w-5 h-5" />
                <span>Sponsorship</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  openPromotionModal(selectedVideo);
                }}
              >
                <TrendingUp className="w-5 h-5" />
                <span>Promotion</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  reportVideo(selectedVideo);
                }}
              >
                <Flag className="w-5 h-5" />
                <span>Report</span>
              </button>
              
              <button 
                className="w-full p-3 bg-red-600 rounded flex items-center gap-3"
                onClick={() => {
                  setOptionsModalOpen(false);
                  // Handle delete video
                }}
              >
                <Trash2 className="w-5 h-5" />
                <span>Delete Video</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR CODE MODAL */}
      {qrCodeModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col items-center justify-center">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">QR Code</h3>
              <button onClick={() => setQrCodeModalOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="mb-4 flex justify-center">
              <div className="bg-white p-4 rounded">
                {/* In a real implementation, you would generate a QR code here */}
                <div className="w-48 h-48 bg-gray-300 flex items-center justify-center">
                  <ScanQrCode className="w-24 h-24 text-gray-600" />
                </div>
              </div>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Share Link</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={qrCodeValue}
                  readOnly
                  className="flex-1 bg-black text-white p-2 rounded"
                />
                <button 
                  className="bg-blue-500 p-2 rounded"
                  onClick={() => navigator.clipboard.writeText(qrCodeValue)}
                >
                  <Copy className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setQrCodeModalOpen(false)}
                className="flex-1 bg-gray-700 p-2 rounded"
              >
                Close
              </button>
              <button 
                onClick={() => {/* Handle download QR code */}}
                className="flex-1 bg-blue-600 p-2 rounded"
              >
                Download
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CAST MODAL */}
      {castModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Cast to Device</h3>
            <button onClick={() => setCastModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {castDevices.length === 0 && (
              <div className="text-center py-8">
                <WifiOff className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-sm opacity-70">No devices found</p>
                <p className="text-xs opacity-50 mt-2">Make sure your device is on the same Wi-Fi network</p>
              </div>
            )}
            
            <div className="space-y-2">
              {castDevices.map(device => (
                <button 
                  key={device.id}
                  className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                  onClick={() => connectToDevice(device.id)}
                >
                  <Tv className="w-5 h-5" />
                  <div className="flex-1 text-left">
                    <div className="font-bold">{device.name}</div>
                    <div className="text-xs opacity-70">{device.type}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
          
          {videoCast && selectedCastDevice && (
            <div className="mt-4 p-3 bg-blue-600 rounded flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wifi className="w-5 h-5" />
                <span>Connected to {selectedCastDevice.name}</span>
              </div>
              <button 
                onClick={disconnectFromDevice}
                className="bg-blue-700 p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUBTITLES MODAL */}
      {subtitlesModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Subtitles/CC</h3>
            <button onClick={() => setSubtitlesModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="mb-4">
              <button 
                className={`w-full p-3 rounded flex justify-between items-center ${!selectedSubtitle ? 'bg-blue-600' : 'bg-gray-800'}`}
                onClick={() => selectSubtitle(null)}
              >
                <span>Off</span>
                {!selectedSubtitle && <CheckCircle className="w-5 h-5" />}
              </button>
            </div>
            
            <div className="space-y-2">
              {videoSubtitles.map(subtitle => (
                <button 
                  key={subtitle.id}
                  className={`w-full p-3 bg-gray-800 rounded flex justify-between items-center ${selectedSubtitle === subtitle.id ? 'ring-2 ring-blue-500' : ''}`}
                  onClick={() => selectSubtitle(subtitle.id)}
                >
                  <div className="text-left">
                    <div className="font-bold">{subtitle.language}</div>
                    <div className="text-xs opacity-70">{subtitle.code}</div>
                  </div>
                  {selectedSubtitle === subtitle.id && <CheckCircle className="w-5 h-5" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ACCESSIBILITY MODAL */}
      {accessibilityModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Accessibility</h3>
            <button onClick={() => setAccessibilityModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="mb-4">
              <label className="block text-sm mb-2">Video Description</label>
              <textarea
                value={videoDescription}
                onChange={(e) => setVideoDescription(e.target.value)}
                placeholder="Describe what's happening in the video for visually impaired viewers..."
                className="w-full bg-black text-white p-2 rounded h-24"
              />
            </div>
            
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm">Auto-generated captions</span>
                <button 
                  className={`w-12 h-6 rounded-full ${autoCaptions ? 'bg-blue-600' : 'bg-gray-600'}`}
                  onClick={toggleAutoCaptions}
                >
                  <div className={`w-5 h-5 bg-white rounded-full transform transition-transform ${autoCaptions ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>
            
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm">High contrast mode</span>
                <button 
                  className={`w-12 h-6 rounded-full ${videoAccessibility ? 'bg-blue-600' : 'bg-gray-600'}`}
                  onClick={() => setVideoAccessibility(!videoAccessibility)}
                >
                  <div className={`w-5 h-5 bg-white rounded-full transform transition-transform ${videoAccessibility ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>
          </div>
          
          <div className="flex gap-2">
            <button 
              onClick={() => setAccessibilityModalOpen(false)}
              className="flex-1 bg-gray-700 p-2 rounded"
            >
              Cancel
            </button>
            <button 
              onClick={() => updateVideoDescription(videoDescription)}
              className="flex-1 bg-blue-600 p-2 rounded"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* DOWNLOAD MODAL */}
      {downloadModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col items-center justify-center">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Download Video</h3>
              <button onClick={() => setDownloadModalOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Select Quality</label>
              <div className="space-y-2">
                <button 
                  className="w-full p-3 bg-gray-700 rounded flex justify-between items-center"
                  onClick={() => downloadVideo('1080p')}
                >
                  <span>1080p HD</span>
                  <Download className="w-5 h-5" />
                </button>
                <button 
                  className="w-full p-3 bg-gray-700 rounded flex justify-between items-center"
                  onClick={() => downloadVideo('720p')}
                >
                  <span>720p</span>
                  <Download className="w-5 h-5" />
                </button>
                <button 
                  className="w-full p-3 bg-gray-700 rounded flex justify-between items-center"
                  onClick={() => downloadVideo('480p')}
                >
                  <span>480p</span>
                  <Download className="w-5 h-5" />
                </button>
                <button 
                  className="w-full p-3 bg-gray-700 rounded flex justify-between items-center"
                  onClick={() => downloadVideo('360p')}
                >
                  <span>360p</span>
                  <Download className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setDownloadModalOpen(false)}
                className="flex-1 bg-gray-700 p-2 rounded"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ANALYTICS MODAL */}
      {analyticsModalOpen && selectedVideo && videoAnalytics && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Video Analytics</h3>
            <button onClick={() => setAnalyticsModalOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-gray-800 rounded-lg p-3">
                <div className="text-xs opacity-70 mb-1">Views</div>
                <div className="text-2xl font-bold">{videoAnalytics.views || 0}</div>
              </div>
              <div className="bg-gray-800 rounded-lg p-3">
                <div className="text-xs opacity-70 mb-1">Likes</div>
                <div className="text-2xl font-bold">{videoAnalytics.likes || 0}</div>
              </div>
              <div className="bg-gray-800 rounded-lg p-3">
                <div className="text-xs opacity-70 mb-1">Comments</div>
                <div className="text-2xl font-bold">{videoAnalytics.comments || 0}</div>
              </div>
              <div className="bg-gray-800 rounded-lg p-3">
                <div className="text-xs opacity-70 mb-1">Shares</div>
                <div className="text-2xl font-bold">{videoAnalytics.shares || 0}</div>
              </div>
            </div>
            
            <div className="space-y-2">
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setAnalyticsModalOpen(false);
                  openDetailedAnalyticsModal(selectedVideo);
                }}
              >
                <BarChart3 className="w-5 h-5" />
                <span>Detailed Analytics</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setAnalyticsModalOpen(false);
                  openEngagementModal(selectedVideo);
                }}
              >
                <Activity className="w-5 h-5" />
                <span>Engagement</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setAnalyticsModalOpen(false);
                  openRetentionModal(selectedVideo);
                }}
              >
                <Clock className="w-5 h-5" />
                <span>Audience Retention</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setAnalyticsModalOpen(false);
                  openDemographicsModal(selectedVideo);
                }}
              >
                <Users className="w-5 h-5" />
                <span>Demographics</span>
              </button>
              
              <button 
                className="w-full p-3 bg-gray-800 rounded flex items-center gap-3"
                onClick={() => {
                  setAnalyticsModalOpen(false);
                  openGeographyModal(selectedVideo);
                }}
              >
                <MapPin className="w-5 h-5" />
                <span>Geography</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM NAV */}
      <div className="w-full h-16 bg-black bg-opacity-60 flex justify-around items-center fixed bottom-0 text-white z-30">
        <button aria-label="Home" className="flex flex-col items-center">
          <Home className="w-6 h-6" />
          <span className="text-xs">Home</span>
        </button>

        <button aria-label="Browse" className="flex flex-col items-center" onClick={() => console.log("browse")}>
          <Search className="w-6 h-6" />
          <span className="text-xs">Browse</span>
        </button>

        <button aria-label="Upload" className="flex items-center justify-center text-3xl -mt-4" onClick={() => console.log("upload")}>
          <Plus className="w-8 h-8" />
        </button>

        <button aria-label="Notifications" className="flex flex-col items-center">
          <Bell className="w-6 h-6" />
          <span className="text-xs">Alerts</span>
        </button>

        <button aria-label="Profile" className="flex flex-col items-center" onClick={() => openProfile("me")}>
          <User className="w-6 h-6" />
          <span className="text-xs">Profile</span>
        </button>
      </div>

      {/* Keyframe styles for hearts */}
      <style>{`
        @keyframes heartFloat {
          0% { transform: translate(-50%,-50%) scale(0.8); opacity: 1; }
          50% { transform: translate(-50%,-120%) scale(1.05); opacity: 0.95; }
          100% { transform: translate(-50%,-220%) scale(0.6); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
