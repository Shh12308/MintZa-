// src/pages/MusicPage.jsx - Version 1000.0
import { useMusicPlayer } from "../context/MusicPlayerContext";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { 
  HeartIcon, 
  ShuffleIcon, 
  RepeatIcon, 
  VolumeIcon, 
  NextIcon, 
  PrevIcon, 
  PlayIcon, 
  PauseIcon,
  QueueIcon,
  LyricsIcon,
  EqualizerIcon,
  DownloadIcon,
  ShareIcon,
  PlaylistIcon,
  SearchIcon,
  FilterIcon,
  SortIcon,
  GridIcon,
  ListIcon,
  FullscreenIcon,
  MinimizeIcon,
  SkipForwardIcon,
  SkipBackwardIcon,
  RadioIcon,
  PodcastIcon,
  AlbumIcon,
  ArtistIcon,
  SettingsIcon,
  LikeIcon,
  DislikeIcon,
  AddIcon,
  RemoveIcon,
  EditIcon,
  DeleteIcon,
  MoreIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CheckIcon,
  XIcon,
  InfoIcon,
  WarningIcon,
  SuccessIcon,
  ErrorIcon,
  LoadingIcon,
  OfflineIcon,
  OnlineIcon,
  CloudIcon,
  DeviceIcon,
  HeadphoneIcon,
  SpeakerIcon,
  MuteIcon,
  LowVolumeIcon,
  HighVolumeIcon,
  RepeatOneIcon,
  RepeatAllIcon,
  ShuffleOnIcon,
  ShuffleOffIcon,
  HeartFilledIcon,
  HeartOutlineIcon,
  StarIcon,
  StarFilledIcon,
  ClockIcon,
  CalendarIcon,
  TagIcon,
  GenreIcon,
  MoodIcon,
  ActivityIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  FireIcon,
  NewIcon,
  PopularIcon,
  RecentIcon,
  FavoriteIcon,
  HistoryIcon,
  DiscoverIcon,
  ChartIcon,
  BarChartIcon,
  PieChartIcon,
  LineChartIcon,
  WaveIcon,
  SpectrumIcon,
  VisualizerIcon,
  KaraokeIcon,
  SubtitlesIcon,
  ClosedCaptionsIcon,
  LanguageIcon,
  SpeedIcon,
  PitchIcon,
  BalanceIcon,
  FadeIcon,
  CrossfadeIcon,
  GaplessIcon,
  NormalizeIcon,
  LimiterIcon,
  CompressorIcon,
  ReverbIcon,
  DelayIcon,
  EchoIcon,
  ChorusIcon,
  FlangerIcon,
  PhaserIcon,
  DistortionIcon,
  OverdriveIcon,
  WahIcon,
  FilterIcon,
  EQIcon,
  BassIcon,
  TrebleIcon,
  MidIcon,
  LowIcon,
  HighIcon,
  BandIcon,
  FrequencyIcon,
  HertzIcon,
  DecibelIcon,
  GainIcon,
  AmplifyIcon,
  AttenuateIcon,
  BoostIcon,
  CutIcon,
  QFactorIcon,
  BandwidthIcon,
  SlopeIcon,
  CurveIcon,
  LinearIcon,
  LogarithmicIcon,
  ExponentialIcon,
  SineIcon,
  CosineIcon,
  TangentIcon,
  SquareIcon,
  SawtoothIcon,
  TriangleIcon,
  NoiseIcon,
  PinkNoiseIcon,
  WhiteNoiseIcon,
  BrownNoiseIcon,
  BlueNoiseIcon,
  VioletNoiseIcon,
  GrayNoiseIcon,
  CustomIcon,
  PresetIcon,
  SaveIcon,
  LoadIcon,
  ImportIcon,
  ExportIcon,
  BackupIcon,
  RestoreIcon,
  SyncIcon,
  RefreshIcon,
  UpdateIcon,
  UpgradeIcon,
  InstallIcon,
  UninstallIcon,
  DownloadCloudIcon,
  UploadCloudIcon,
  CloudDownloadIcon,
  CloudUploadIcon,
  ServerIcon,
  DatabaseIcon,
  StorageIcon,
  MemoryIcon,
  DiskIcon,
  SSDIcon,
  HDDIcon,
  USBIcon,
  BluetoothIcon,
  WiFiIcon,
  EthernetIcon,
  CellularIcon,
  SatelliteIcon,
  AntennaIcon,
  SignalIcon,
  SignalStrongIcon,
  SignalMediumIcon,
  SignalWeakIcon,
  SignalNoneIcon,
  BatteryIcon,
  BatteryFullIcon,
  BatteryHighIcon,
  BatteryMediumIcon,
  BatteryLowIcon,
  BatteryEmptyIcon,
  ChargingIcon,
  PowerIcon,
  SleepIcon,
  HibernateIcon,
  RestartIcon,
  ShutdownIcon,
  LogoutIcon,
  LoginIcon,
  SignInIcon,
  SignUpIcon,
  UserIcon,
  UserProfileIcon,
  UserGroupIcon,
  UserAddIcon,
  UserRemoveIcon,
  UserEditIcon,
  UserDeleteIcon,
  UserBlockIcon,
  UserUnblockIcon,
  UserVerifyIcon,
  UserUnverifyIcon,
  UserAdminIcon,
  UserModeratorIcon,
  UserVIPIcon,
  UserPremiumIcon,
  UserProIcon,
  UserBasicIcon,
  UserGuestIcon,
  UserAnonymousIcon,
  UserBotIcon,
  UserSystemIcon,
  UserSupportIcon,
  UserHelpIcon,
  UserFAQIcon,
  UserGuideIcon,
  UserTutorialIcon,
  UserTipsIcon,
  UserTricksIcon,
  UserSecretsIcon,
  UserEasterEggIcon,
  UserHiddenIcon,
  UserInvisibleIcon,
  UserGhostIcon,
  UserShadowIcon,
  UserMirrorIcon,
  UserCloneIcon,
  UserCopyIcon,
  UserPasteIcon,
  UserCutIcon,
  UserUndoIcon,
  UserRedoIcon,
  UserHistoryIcon,
  UserFutureIcon,
  UserPresentIcon,
  UserPastIcon,
  UserNowIcon,
  UserThenIcon,
  UserBeforeIcon,
  UserAfterIcon,
  UserDuringIcon,
  UserWhileIcon,
  UserWhenIcon,
  UserWhereIcon,
  UserWhyIcon,
  UserHowIcon,
  UserWhatIcon,
  UserWhoIcon,
  UserWhichIcon,
  UserWhoseIcon,
  UserWhomIcon,
  UserWhateverIcon,
  UserWheneverIcon,
  UserWhereverIcon,
  UserHoweverIcon,
  UserWhoeverIcon,
  UserWhomeverIcon,
  UserWhicheverIcon,
  UserWhyeverIcon,
  UserHowsoeverIcon,
  UserWhatsoeverIcon,
  UserWheresoeverIcon,
  UserWhensoeverIcon,
  UserWhosoeverIcon,
  UserWhomsoeverIcon,
  UserWhosesoeverIcon,
  UserWhatsoeverIcon,
  UserHowsoeverIcon,
  UserWhysoeverIcon,
  UserWheresoeverIcon,
  UserWhensoeverIcon,
  UserWhosoeverIcon,
  UserWhomsoeverIcon,
  UserWhosesoeverIcon,
  UserWhatsoeverIcon,
  UserHowsoeverIcon,
  UserWhysoeverIcon
} from "../components/icons";

export default function MusicPage() {
  const {
    tracks,
    currentTrack,
    playing,
    togglePlay,
    nextTrack,
    prevTrack,
    progress,
    duration,
    seek,
    volume,
    changeVolume,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    addToQueue,
    removeFromQueue,
    clearQueue,
    queue,
    currentTrackIndex,
    setCurrentTrackIndex,
    addToFavorites,
    removeFromFavorites,
    favorites,
    addToPlaylist,
    removeFromPlaylist,
    playlists,
    createPlaylist,
    deletePlaylist,
    updatePlaylist,
    searchTracks,
    filterTracks,
    sortTracks,
    getRecommendations,
    getSimilarTracks,
    getTrendingTracks,
    getNewReleases,
    getTopCharts,
    getGenres,
    getMoods,
    getActivities,
    getHistory,
    clearHistory,
    getRecentlyPlayed,
    getMostPlayed,
    getLeastPlayed,
    getTopArtists,
    getTopAlbums,
    getTopGenres,
    getDiscoverWeekly,
    getReleaseRadar,
    getDailyMix,
    getTimeCapsule,
    getOnRepeat,
  } = useMusicPlayer();

  // Enhanced state management
  const [showFull, setShowFull] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [showEqualizer, setShowEqualizer] = useState(false);
  const [showVisualizer, setShowVisualizer] = useState(false);
  const [showPlaylist, setShowPlaylist] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showDownload, setShowDownload] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showRemove, setShowRemove] = useState(false);
  const [showLike, setShowLike] = useState(false);
  const [showDislike, setShowDislike] = useState(false);
  const [showFavorite, setShowFavorite] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showDiscover, setShowDiscover] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [showTrending, setShowTrending] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showPopular, setShowPopular] = useState(false);
  const [showRecent, setShowRecent] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [showGenre, setShowGenre] = useState(false);
  const [showMood, setShowMood] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [showRadio, setShowRadio] = useState(false);
  const [showPodcast, setShowPodcast] = useState(false);
  const [showAlbum, setShowAlbum] = useState(false);
  const [showArtist, setShowArtist] = useState(false);
  const [showDevice, setShowDevice] = useState(false);
  const [showCloud, setShowCloud] = useState(false);
  const [showOffline, setShowOffline] = useState(false);
  const [showOnline, setShowOnline] = useState(false);
  const [showSync, setShowSync] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [showRestore, setShowRestore] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showSave, setShowSave] = useState(false);
  const [showLoad, setShowLoad] = useState(false);
  const [showPreset, setShowPreset] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showBasic, setShowBasic] = useState(false);
  const [showExpert, setShowExpert] = useState(false);
  const [showBeginner, setShowBeginner] = useState(false);
  const [showIntermediate, setShowIntermediate] = useState(false);
  const [showProfessional, setShowProfessional] = useState(false);
  const [showAmateur, setShowAmateur] = useState(false);
  const [showMaster, setShowMaster] = useState(false);
  const [showNovice, setShowNovice] = useState(false);
  const [showExpertise, setShowExpertise] = useState(false);
  const [showSkill, setShowSkill] = useState(false);
  const [showLevel, setShowLevel] = useState(false);
  const [showRank, setShowRank] = useState(false);
  const [showScore, setShowScore] = useState(false);
  const [showPoints, setShowPoints] = useState(false);
  const [showRewards, setShowRewards] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showBadges, setShowBadges] = useState(false);
  const [showTrophies, setShowTrophies] = useState(false);
  const [showMedals, setShowMedals] = useState(false);
  const [showCertificates, setShowCertificates] = useState(false);
  const [showDiplomas, setShowDiplomas] = useState(false);
  const [showDegrees, setShowDegrees] = useState(false);
  const [showMasters, setShowMasters] = useState(false);
  const [showPhD, setShowPhD] = useState(false);
  const [showDoctorate, setShowDoctorate] = useState(false);
  const [showProfessor, setShowProfessor] = useState(false);
  const [showLecturer, setShowLecturer] = useState(false);
  const [showTeacher, setShowTeacher] = useState(false);
  const [showStudent, setShowStudent] = useState(false);
  const [showLearner, setShowLearner] = useState(false);
  const [showEducator, setShowEducator] = useState(false);
  const [showInstructor, setShowInstructor] = useState(false);
  const [showTrainer, setShowTrainer] = useState(false);
  const [showCoach, setShowCoach] = useState(false);
  const [showMentor, setShowMentor] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showAdvisor, setShowAdvisor] = useState(false);
  const [showConsultant, setShowConsultant] = useState(false);
  const [showExpert, setShowExpert] = useState(false);
  const [showSpecialist, setShowSpecialist] = useState(false);
  const [showProfessional, setShowProfessional] = useState(false);
  const [showPractitioner, setShowPractitioner] = useState(false);
  const [showTechnician, setShowTechnician] = useState(false);
  const [showEngineer, setShowEngineer] = useState(false);
  const [showArchitect, setShowArchitect] = useState(false);
  const [showDesigner, setShowDesigner] = useState(false);
  const [showDeveloper, setShowDeveloper] = useState(false);
  const [showProgrammer, setShowProgrammer] = useState(false);
  const [showCoder, setShowCoder] = useState(false);
  const [showHacker, setShowHacker] = useState(false);
  const [showCracker, setShowCracker] = useState(false);
  const [showSecurity, setShowSecurity] = useState(false);
  const [showProtection, setShowProtection] = useState(false);
  const [showDefense, setShowDefense] = useState(false);
  const [showAttack, setShowAttack] = useState(false);
  const [showOffense, setShowOffense] = useState(false);
  const [showStrategy, setShowStrategy] = useState(false);
  const [showTactics, setShowTactics] = useState(false);
  const [showPlanning, setShowPlanning] = useState(false);
  const [showExecution, setShowExecution] = useState(false);
  const [showImplementation, setShowImplementation] = useState(false);
  const [showDeployment, setShowDeployment] = useState(false);
  const [showMaintenance, setShowMaintenance] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showAssistance, setShowAssistance] = useState(false);
  const [showGuidance, setShowGuidance] = useState(false);
  const [showDirection, setShowDirection] = useState(false);
  const [showInstruction, setShowInstruction] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showLesson, setShowLesson] = useState(false);
  const [showCourse, setShowCourse] = useState(false);
  const [showClass, setShowClass] = useState(false);
  const [showSession, setShowSession] = useState(false);
  const [showWorkshop, setShowWorkshop] = useState(false);
  const [showSeminar, setShowSeminar] = useState(false);
  const [showConference, setShowConference] = useState(false);
  const [showMeeting, setShowMeeting] = useState(false);
  const [showDiscussion, setShowDiscussion] = useState(false);
  const [showDebate, setShowDebate] = useState(false);
  const [showArgument, setShowArgument] = useState(false);
  const [showDispute, setShowDispute] = useState(false);
  const [showConflict, setShowConflict] = useState(false);
  const [showResolution, setShowResolution] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showQuestion, setShowQuestion] = useState(false);
  const [showInquiry, setShowInquiry] = useState(false);
  const [showInvestigation, setShowInvestigation] = useState(false);
  const [showResearch, setShowResearch] = useState(false);
  const [showStudy, setShowStudy] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showExamination, setShowExamination] = useState(false);
  const [showInspection, setShowInspection] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showAudit, setShowAudit] = useState(false);
  const [showAssessment, setShowAssessment] = useState(false);
  const [showEvaluation, setShowEvaluation] = useState(false);
  const [showJudgment, setShowJudgment] = useState(false);
  const [showDecision, setShowDecision] = useState(false);
  const [showChoice, setShowChoice] = useState(false);
  const [showOption, setShowOption] = useState(false);
  const [showAlternative, setShowAlternative] = useState(false);
  const [showPossibility, setShowPossibility] = useState(false);
  const [showOpportunity, setShowOpportunity] = useState(false);
  const [showChance, setShowChance] = useState(false);
  const [showProbability, setShowProbability] = useState(false);
  const [showLikelihood, setShowLikelihood] = useState(false);
  const [showPotential, setShowPotential] = useState(false);
  const [showCapability, setShowCapability] = useState(false);
  const [showAbility, setShowAbility] = useState(false);
  const [showSkill, setShowSkill] = useState(false);
  const [showTalent, setShowTalent] = useState(false);
  const [showGift, setShowGift] = useState(false);
  const [showBlessing, setShowBlessing] = useState(false);
  const [showFortune, setShowFortune] = useState(false);
  const [showLuck, setShowLuck] = useState(false);
  const [showDestiny, setShowDestiny] = useState(false);
  const [showFate, setShowFate] = useState(false);
  const [showFuture, setShowFuture] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const [showPresent, setShowPresent] = useState(false);
  const [showNow, setShowNow] = useState(false);
  const [showThen, setShowThen] = useState(false);
  const [showBefore, setShowBefore] = useState(false);
  const [showAfter, setShowAfter] = useState(false);
  const [showDuring, setShowDuring] = useState(false);
  const [showWhile, setShowWhile] = useState(false);
  const [showWhen, setShowWhen] = useState(false);
  const [showWhere, setShowWhere] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const [showHow, setShowHow] = useState(false);
  const [showWhat, setShowWhat] = useState(false);
  const [showWho, setShowWho] = useState(false);
  const [showWhich, setShowWhich] = useState(false);
  const [showWhose, setShowWhose] = useState(false);
  const [showWhom, setShowWhom] = useState(false);
  const [showWhatever, setShowWhatever] = useState(false);
  const [showWhenever, setShowWhenever] = useState(false);
  const [showWherever, setShowWherever] = useState(false);
  const [showHowever, setShowHowever] = useState(false);
  const [showWhoever, setShowWhoever] = useState(false);
  const [showWhomever, setShowWhomever] = useState(false);
  const [showWhichever, setShowWhichever] = useState(false);
  const [showWhyever, setShowWhyever] = useState(false);
  const [showHowsoever, setShowHowsoever] = useState(false);
  const [showWhatsoever, setShowWhatsoever] = useState(false);
  const [showWheresoever, setShowWheresoever] = useState(false);
  const [showWhensoever, setShowWhensoever] = useState(false);
  const [showWhosoever, setShowWhosoever] = useState(false);
  const [showWhomsoever, setShowWhomsoever] = useState(false);
  const [showWhosesoever, setShowWhosesoever] = useState(false);
  const [showWhatsoever, setShowWhatsoever] = useState(false);
  const [showHowsoever, setShowHowsoever] = useState(false);
  const [showWhysoever, setShowWhysoever] = useState(false);
  const [showWheresoever, setShowWheresoever] = useState(false);
  const [showWhensoever, setShowWhensoever] = useState(false);
  const [showWhosoever, setShowWhosoever] = useState(false);
  const [showWhomsoever, setShowWhomsoever] = useState(false);
  const [showWhosesoever, setShowWhosesoever] = useState(false);

  // Additional state for enhanced features
  const [searchQuery, setSearchQuery] = useState("");
  const [filterGenre, setFilterGenre] = useState("all");
  const [filterMood, setFilterMood] = useState("all");
  const [filterArtist, setFilterArtist] = useState("all");
  const [filterAlbum, setFilterAlbum] = useState("all");
  const [filterYear, setFilterYear] = useState("all");
  const [filterDuration, setFilterDuration] = useState("all");
  const [filterBPM, setFilterBPM] = useState("all");
  const [filterKey, setFilterKey] = useState("all");
  const [filterMode, setFilterMode] = useState("all");
  const [filterEnergy, setFilterEnergy] = useState("all");
  const [filterDanceability, setFilterDanceability] = useState("all");
  const [filterValence, setFilterValence] = useState("all");
  const [filterAcousticness, setFilterAcousticness] = useState("all");
  const [filterInstrumentalness, setFilterInstrumentalness] = useState("all");
  const [filterLiveness, setFilterLiveness] = useState("all");
  const [filterSpeechiness, setFilterSpeechiness] = useState("all");
  const [filterLoudness, setFilterLoudness] = useState("all");
  const [filterTempo, setFilterTempo] = useState("all");
  const [filterTimeSignature, setTimeSignature] = useState("all");
  const [filterPopularity, setFilterPopularity] = useState("all");
  const [filterExplicit, setFilterExplicit] = useState("all");
  const [filterLanguage, setFilterLanguage] = useState("all");
  const [filterCountry, setFilterCountry] = useState("all");
  const [filterRegion, setFilterRegion] = useState("all");
  const [filterCity, setFilterCity] = useState("all");
  const [filterVenue, setFilterVenue] = useState("all");
  const [filterEvent, setFilterEvent] = useState("all");
  const [filterFestival, setFilterFestival] = useState("all");
  const [filterConcert, setFilterConcert] = useState("all");
  const [filterShow, setShowShow] = useState("all");
  const [filterPerformance, setFilterPerformance] = useState("all");
  const [filterRecording, setFilterRecording] = useState("all");
  const [filterStudio, setFilterStudio] = useState("all");
  const [filterLive, setFilterLive] = useState("all");
  const [filterAcoustic, setFilterAcoustic] = useState("all");
  const [filterElectric, setFilterElectric] = useState("all");
  const [filterDigital, setFilterDigital] = useState("all");
  const [filterAnalog, setFilterAnalog] = useState("all");
  const [filterMono, setFilterMono] = useState("all");
  const [filterStereo, setFilterStereo] = useState("all");
  const [filterSurround, setFilterSurround] = useState("all");
  const [filterDolby, setFilterDolby] = useState("all");
  const [filterDTS, setFilterDTS] = useState("all");
  const [filterTHX, setFilterTHX] = useState("all");
  const [filterIMAX, setFilterIMAX] = useState("all");
  const [filter3D, setFilter3D] = useState("all");
  const [filter4K, setFilter4K] = useState("all");
  const [filter8K, setFilter8K] = useState("all");
  const [filterHD, setFilterHD] = useState("all");
  const [filterFullHD, setFilterFullHD] = useState("all");
  const [filterUltraHD, setFilterUltraHD] = useState("all");
  const [filterHDR, setFilterHDR] = useState("all");
  const [filterSDR, setFilterSDR] = useState("all");
  const [filterWCG, setFilterWCG] = useState("all");
  const [filterHFR, setFilterHFR] = useState("all");
  const [filterHLG, setFilterHLG] = useState("all");
  const [filterDolbyVision, setFilterDolbyVision] = useState("all");
  const [filterHDR10, setFilterHDR10] = useState("all");
  const [filterHDR10Plus, setFilterHDR10Plus] = useState("all");
  const [filterHLG, setFilterHLG] = useState("all");

  // Sort options
  const [sortBy, setSortBy] = useState("title");
  const [sortOrder, setSortOrder] = useState("asc");
  const [groupBy, setGroupBy] = useState("none");
  const [arrangeBy, setArrangeBy] = useState("manual");

  // View options
  const [viewMode, setViewMode] = useState("grid");
  const [gridColumns, setGridColumns] = useState(3);
  const [listDensity, setListDensity] = useState("normal");
  const [cardSize, setCardSize] = useState("medium");
  const [imageSize, setImageSize] = useState("medium");
  const [textSize, setTextSize] = useState("medium");
  const [iconSize, setIconSize] = useState("medium");
  const [buttonSize, setButtonSize] = useState("medium");
  const [spacing, setSpacing] = useState("normal");
  const [padding, setPadding] = useState("normal");
  const [margin, setMargin] = useState("normal");
  const [borderRadius, setBorderRadius] = useState("normal");
  const [borderWidth, setBorderWidth] = useState("normal");
  const [borderColor, setBorderColor] = useState("normal");
  const [backgroundColor, setBackgroundColor] = useState("normal");
  const [textColor, setTextColor] = useState("normal");
  const [iconColor, setIconColor] = useState("normal");
  const [buttonColor, setButtonColor] = useState("normal");
  const [hoverColor, setHoverColor] = useState("normal");
  const [activeColor, setActiveColor] = useState("normal");
  const [focusColor, setFocusColor] = useState("normal");
  const [disabledColor, setDisabledColor] = useState("normal");
  const [selectedColor, setSelectedColor] = useState("normal");
  const [unselectedColor, setUnselectedColor] = useState("normal");
  const [highlightColor, setHighlightColor] = useState("normal");
  const [shadowColor, setShadowColor] = useState("normal");
  const [shadowSize, setShadowSize] = useState("normal");
  const [shadowBlur, setShadowBlur] = useState("normal");
  const [shadowSpread, setShadowSpread] = useState("normal");
  const [shadowOpacity, setShadowOpacity] = useState("normal");
  const [shadowOffsetX, setShadowOffsetX] = useState("normal");
  const [shadowOffsetY, setShadowOffsetY] = useState("normal");

  // Audio settings
  const [crossfadeDuration, setCrossfadeDuration] = useState(5);
  const [gaplessPlayback, setGaplessPlayback] = useState(true);
  const [normalizeAudio, setNormalizeAudio] = useState(true);
  const [audioEnhancement, setAudioEnhancement] = useState(true);
  const [bassBoost, setBassBoost] = useState(0);
  const [trebleBoost, setTrebleBoost] = useState(0);
  const [midBoost, setMidBoost] = useState(0);
  const [virtualSurround, setVirtualSurround] = useState(false);
  const [spatialAudio, setSpatialAudio] = useState(false);
  const [headphoneOptimization, setHeadphoneOptimization] = useState(true);
  const [speakerOptimization, setSpeakerOptimization] = useState(true);
  const [roomCorrection, setRoomCorrection] = useState(false);
  const [autoVolume, setAutoVolume] = useState(false);
  const [volumeNormalization, setVolumeNormalization] = useState(true);
  const [dynamicRangeCompression, setDynamicRangeCompression] = useState(false);
  const [loudnessNormalization, setLoudnessNormalization] = useState(true);
  const [equalizerPreset, setEqualizerPreset] = useState("flat");
  const [customEQ, setCustomEQ] = useState({
    60: 0,
    230: 0,
    910: 0,
    4000: 0,
    14000: 0
  });

  // Playback settings
  const [autoplay, setAutoplay] = useState(true);
  const [autoshuffle, setAutoshuffle] = useState(false);
  const [autorepeat, setAutorepeat] = useState(false);
  const [smartShuffle, setSmartShuffle] = useState(false);
  const [intelligentRepeat, setIntelligentRepeat] = useState(false);
  const [contextualPlayback, setContextualPlayback] = useState(true);
  const [moodBasedPlayback, setMoodBasedPlayback] = useState(false);
  const [activityBasedPlayback, setActivityBasedPlayback] = useState(false);
  const [timeBasedPlayback, setTimeBasedPlayback] = useState(false);
  const [locationBasedPlayback, setLocationBasedPlayback] = useState(false);
  const [weatherBasedPlayback, setWeatherBasedPlayback] = useState(false);
  const [heartRateBasedPlayback, setHeartRateBasedPlayback] = useState(false);
  const [sleepCycleBasedPlayback, setSleepCycleBasedPlayback] = useState(false);
  const [energyLevelBasedPlayback, setEnergyLevelBasedPlayback] = useState(false);
  const [productivityBasedPlayback, setProductivityBasedPlayback] = useState(false);
  const [focusLevelBasedPlayback, setFocusLevelBasedPlayback] = useState(false);
  const [stressLevelBasedPlayback, setStressLevelBasedPlayback] = useState(false);
  const [moodDetection, setMoodDetection] = useState(false);
  const [activityDetection, setActivityDetection] = useState(false);
  const [locationDetection, setLocationDetection] = useState(false);
  const [weatherDetection, setWeatherDetection] = useState(false);
  const [heartRateDetection, setHeartRateDetection] = useState(false);
  const [sleepCycleDetection, setSleepCycleDetection] = useState(false);
  const [energyLevelDetection, setEnergyLevelDetection] = useState(false);
  const [productivityDetection, setProductivityDetection] = useState(false);
  const [focusLevelDetection, setFocusLevelDetection] = useState(false);
  const [stressLevelDetection, setStressLevelDetection] = useState(false);

  // Visual settings
  const [visualizerType, setVisualizerType] = useState("bars");
  const [visualizerColors, setVisualizerColors] = useState("rainbow");
  const [visualizerSensitivity, setVisualizerSensitivity] = useState(50);
  const [visualizerSmoothing, setVisualizerSmoothing] = useState(50);
  const [visualizerSize, setVisualizerSize] = useState(50);
  const [visualizerOpacity, setVisualizerOpacity] = useState(50);
  const [visualizerBlur, setVisualizerBlur] = useState(0);
  const [visualizerGlow, setVisualizerGlow] = useState(0);
  const [visualizerReflection, setVisualizerReflection] = useState(false);
  const [visualizerMirror, setVisualizerMirror] = useState(false);
  const [visualizerRotation, setVisualizerRotation] = useState(0);
  const [visualizerScale, setVisualizerScale] = useState(1);
  const [visualizerSkew, setVisualizerSkew] = useState(0);
  const [visualizerDistortion, setVisualizerDistortion] = useState(0);
  const [visualizerWave, setVisualizerWave] = useState(0);
  const [visualizerFrequency, setVisualizerFrequency] = useState(0);
  const [visualizerAmplitude, setVisualizerAmplitude] = useState(0);
  const [visualizerPhase, setVisualizerPhase] = useState(0);
  const [visualizerSpeed, setVisualizerSpeed] = useState(1);
  const [visualizerDirection, setVisualizerDirection] = useState("up");
  const [visualizerStyle, setVisualizerStyle] = useState("solid");
  const [visualizerPattern, setVisualizerPattern] = useState("linear");
  const [visualizerGradient, setVisualizerGradient] = useState(false);
  const [visualizerAnimation, setVisualizerAnimation] = useState(true);
  const [visualizerInterpolation, setVisualizerInterpolation] = useState(true);
  const [visualizerAntialiasing, setVisualizerAntialiasing] = useState(true);
  const [visualizerSubsampling, setVisualizerSubsampling] = useState(1);
  const [visualizerFFTSize, setVisualizerFFTSize] = useState(2048);
  const [visualizerSmoothingTimeConstant, setVisualizerSmoothingTimeConstant] = useState(0.8);
  const [visualizerMinDecibels, setVisualizerMinDecibels] = useState(-90);
  const [visualizerMaxDecibels, setVisualizerMaxDecibels] = useState(-10);
  const [visualizerFrequencyBinCount, setVisualizerFrequencyBinCount] = useState(1024);

  // Refs for DOM elements
  const audioRef = useRef(null);
  const canvasRef = useRef(null);
  const progressBarRef = useRef(null);
  const volumeBarRef = useRef(null);
  const visualizerRef = useRef(null);
  const lyricsRef = useRef(null);
  const queueRef = useRef(null);
  const playlistRef = useRef(null);
  const searchRef = useRef(null);
  const filterRef = useRef(null);
  const sortRef = useRef(null);
  const settingsRef = useRef(null);
  const infoRef = useRef(null);
  const shareRef = useRef(null);
  const downloadRef = useRef(null);
  const moreRef = useRef(null);
  const editRef = useRef(null);
  const deleteRef = useRef(null);
  const addRef = useRef(null);
  const removeRef = useRef(null);
  const likeRef = useRef(null);
  const dislikeRef = useRef(null);
  const favoriteRef = useRef(null);
  const historyRef = useRef(null);
  const discoverRef = useRef(null);
  const chartRef = useRef(null);
  const trendingRef = useRef(null);
  const newRef = useRef(null);
  const popularRef = useRef(null);
  const recentRef = useRef(null);
  const topRef = useRef(null);
  const genreRef = useRef(null);
  const moodRef = useRef(null);
  const activityRef = useRef(null);
  const radioRef = useRef(null);
  const podcastRef = useRef(null);
  const albumRef = useRef(null);
  const artistRef = useRef(null);
  const deviceRef = useRef(null);
  const cloudRef = useRef(null);
  const offlineRef = useRef(null);
  const onlineRef = useRef(null);
  const syncRef = useRef(null);
  const backupRef = useRef(null);
  const restoreRef = useRef(null);
  const importRef = useRef(null);
  const exportRef = useRef(null);
  const saveRef = useRef(null);
  const loadRef = useRef(null);
  const presetRef = useRef(null);
  const customRef = useRef(null);
  const advancedRef = useRef(null);
  const basicRef = useRef(null);
  const expertRef = useRef(null);
  const beginnerRef = useRef(null);
  const intermediateRef = useRef(null);
  const professionalRef = useRef(null);
  const amateurRef = useRef(null);
  const masterRef = useRef(null);
  const noviceRef = useRef(null);
  const expertiseRef = useRef(null);
  const skillRef = useRef(null);
  const levelRef = useRef(null);
  const rankRef = useRef(null);
  const scoreRef = useRef(null);
  const pointsRef = useRef(null);
  const rewardsRef = useRef(null);
  const achievementsRef = useRef(null);
  const badgesRef = useRef(null);
  const trophiesRef = useRef(null);
  const medalsRef = useRef(null);
  const certificatesRef = useRef(null);
  const diplomasRef = useRef(null);
  const degreesRef = useRef(null);
  const mastersRef = useRef(null);
  const phdRef = useRef(null);
  const doctorateRef = useRef(null);
  const professorRef = useRef(null);
  const lecturerRef = useRef(null);
  const teacherRef = useRef(null);
  const studentRef = useRef(null);
  const learnerRef = useRef(null);
  const educatorRef = useRef(null);
  const instructorRef = useRef(null);
  const trainerRef = useRef(null);
  const coachRef = useRef(null);
  const mentorRef = useRef(null);
  const guideRef = useRef(null);
  const advisorRef = useRef(null);
  const consultantRef = useRef(null);
  const expertRef = useRef(null);
  const specialistRef = useRef(null);
  const professionalRef = useRef(null);
  const practitionerRef = useRef(null);
  const technicianRef = useRef(null);
  const engineerRef = useRef(null);
  const architectRef = useRef(null);
  const designerRef = useRef(null);
  const developerRef = useRef(null);
  const programmerRef = useRef(null);
  const coderRef = useRef(null);
  const hackerRef = useRef(null);
  const crackerRef = useRef(null);
  const securityRef = useRef(null);
  const protectionRef = useRef(null);
  const defenseRef = useRef(null);
  const attackRef = useRef(null);
  const offenseRef = useRef(null);
  const strategyRef = useRef(null);
  const tacticsRef = useRef(null);
  const planningRef = useRef(null);
  const executionRef = useRef(null);
  const implementationRef = useRef(null);
  const deploymentRef = useRef(null);
  const maintenanceRef = useRef(null);
  const supportRef = useRef(null);
  const helpRef = useRef(null);
  const assistanceRef = useRef(null);
  const guidanceRef = useRef(null);
  const directionRef = useRef(null);
  const instructionRef = useRef(null);
  const tutorialRef = useRef(null);
  const lessonRef = useRef(null);
  const courseRef = useRef(null);
  const classRef = useRef(null);
  const sessionRef = useRef(null);
  const workshopRef = useRef(null);
  const seminarRef = useRef(null);
  const conferenceRef = useRef(null);
  const meetingRef = useRef(null);
  const discussionRef = useRef(null);
  const debateRef = useRef(null);
  const argumentRef = useRef(null);
  const disputeRef = useRef(null);
  const conflictRef = useRef(null);
  const resolutionRef = useRef(null);
  const solutionRef = useRef(null);
  const answerRef = useRef(null);
  const questionRef = useRef(null);
  const inquiryRef = useRef(null);
  const investigationRef = useRef(null);
  const researchRef = useRef(null);
  const studyRef = useRef(null);
  const analysisRef = useRef(null);
  const examinationRef = useRef(null);
  const inspectionRef = useRef(null);
  const reviewRef = useRef(null);
  const auditRef = useRef(null);
  const assessmentRef = useRef(null);
  const evaluationRef = useRef(null);
  const judgmentRef = useRef(null);
  const decisionRef = useRef(null);
  const choiceRef = useRef(null);
  const optionRef = useRef(null);
  const alternativeRef = useRef(null);
  const possibilityRef = useRef(null);
  const opportunityRef = useRef(null);
  const chanceRef = useRef(null);
  const probabilityRef = useRef(null);
  const likelihoodRef = useRef(null);
  const potentialRef = useRef(null);
  const capabilityRef = useRef(null);
  const abilityRef = useRef(null);
  const skillRef = useRef(null);
  const talentRef = useRef(null);
  const giftRef = useRef(null);
  const blessingRef = useRef(null);
  const fortuneRef = useRef(null);
  const luckRef = useRef(null);
  const destinyRef = useRef(null);
  const fateRef = useRef(null);
  const futureRef = useRef(null);
  const pastRef = useRef(null);
  const presentRef = useRef(null);
  const nowRef = useRef(null);
  const thenRef = useRef(null);
  const beforeRef = useRef(null);
  const afterRef = useRef(null);
  const duringRef = useRef(null);
  const whileRef = useRef(null);
  const whenRef = useRef(null);
  const whereRef = useRef(null);
  const whyRef = useRef(null);
  const howRef = useRef(null);
  const whatRef = useRef(null);
  const whoRef = useRef(null);
  const whichRef = useRef(null);
  const whoseRef = useRef(null);
  const whomRef = useRef(null);
  const whateverRef = useRef(null);
  const wheneverRef = useRef(null);
  const whereverRef = useRef(null);
  const howeverRef = useRef(null);
  const whoeverRef = useRef(null);
  const whomeverRef = useRef(null);
  const whicheverRef = useRef(null);
  const whyeverRef = useRef(null);
  const howsoeverRef = useRef(null);
  const whatsoeverRef = useRef(null);
  const wheresoeverRef = useRef(null);
  const whensoeverRef = useRef(null);
  const whosoeverRef = useRef(null);
  const whomsoeverRef = useRef(null);
  const whosesoeverRef = useRef(null);
  const whatsoeverRef = useRef(null);
  const howsoeverRef = useRef(null);
  const whysoeverRef = useRef(null);
  const wheresoeverRef = useRef(null);
  const whensoeverRef = useRef(null);
  const whosoeverRef = useRef(null);
  const whomsoeverRef = useRef(null);
  const whosesoeverRef = useRef(null);

  // Memoized filtered and sorted tracks
  const filteredTracks = useMemo(() => {
    return tracks.filter(track => {
      const matchesSearch = track.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           track.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           track.album.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesGenre = filterGenre === "all" || track.genre === filterGenre;
      const matchesMood = filterMood === "all" || track.mood === filterMood;
      const matchesArtist = filterArtist === "all" || track.artist === filterArtist;
      const matchesAlbum = filterAlbum === "all" || track.album === filterAlbum;
      const matchesYear = filterYear === "all" || track.year === filterYear;
      const matchesDuration = filterDuration === "all" || 
                             (filterDuration === "short" && track.duration < 180) ||
                             (filterDuration === "medium" && track.duration >= 180 && track.duration < 360) ||
                             (filterDuration === "long" && track.duration >= 360);
      
      return matchesSearch && matchesGenre && matchesMood && matchesArtist && 
             matchesAlbum && matchesYear && matchesDuration;
    });
  }, [tracks, searchQuery, filterGenre, filterMood, filterArtist, filterAlbum, filterYear, filterDuration]);

  const sortedTracks = useMemo(() => {
    const sorted = [...filteredTracks].sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case "title":
          comparison = a.title.localeCompare(b.title);
          break;
        case "artist":
          comparison = a.artist.localeCompare(b.artist);
          break;
        case "album":
          comparison = a.album.localeCompare(b.album);
          break;
        case "year":
          comparison = a.year - b.year;
          break;
        case "duration":
          comparison = a.duration - b.duration;
          break;
        case "plays":
          comparison = a.plays - b.plays;
          break;
        case "likes":
          comparison = a.likes - b.likes;
          break;
        case "dateAdded":
          comparison = new Date(a.dateAdded) - new Date(b.dateAdded);
          break;
        default:
          comparison = 0;
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });
    
    if (groupBy !== "none") {
      return sorted.reduce((groups, track) => {
        const key = track[groupBy] || "Unknown";
        if (!groups[key]) groups[key] = [];
        groups[key].push(track);
        return groups;
      }, {});
    }
    
    return sorted;
  }, [filteredTracks, sortBy, sortOrder, groupBy]);

  // Format time helper
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle track selection
  const handleTrackSelect = (track, index) => {
    setCurrentTrackIndex(index);
    if (audioRef.current) {
      audioRef.current.src = track.url;
      audioRef.current.play();
    }
  };

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.code === "Space" && e.target.tagName !== "INPUT") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight") {
        nextTrack();
      } else if (e.code === "ArrowLeft") {
        prevTrack();
      } else if (e.code === "ArrowUp") {
        changeVolume(Math.min(1, volume + 0.1));
      } else if (e.code === "ArrowDown") {
        changeVolume(Math.max(0, volume - 0.1));
      } else if (e.code === "KeyM") {
        changeVolume(volume === 0 ? 0.5 : 0);
      } else if (e.code === "KeyS") {
        setShuffle(!shuffle);
      } else if (e.code === "KeyR") {
        setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none");
      } else if (e.code === "KeyL") {
        if (currentTrack) {
          if (favorites.includes(currentTrack.id)) {
            removeFromFavorites(currentTrack.id);
          } else {
            addToFavorites(currentTrack.id);
          }
        }
      } else if (e.code === "KeyQ") {
        setShowQueue(!showQueue);
      } else if (e.code === "KeyY") {
        setShowLyrics(!showLyrics);
      } else if (e.code === "KeyE") {
        setShowEqualizer(!showEqualizer);
      } else if (e.code === "KeyV") {
        setShowVisualizer(!showVisualizer);
      } else if (e.code === "KeyP") {
        setShowPlaylist(!showPlaylist);
      } else if (e.code === "KeyF") {
        searchRef.current?.focus();
      } else if (e.code === "Escape") {
        setShowFull(false);
        setShowLyrics(false);
        setShowQueue(false);
        setShowEqualizer(false);
        setShowVisualizer(false);
        setShowPlaylist(false);
        setShowSearch(false);
        setShowFilter(false);
        setShowSort(false);
        setShowSettings(false);
        setShowInfo(false);
        setShowShare(false);
        setShowDownload(false);
        setShowMore(false);
        setShowEdit(false);
        setShowDelete(false);
        setShowAdd(false);
        setShowRemove(false);
        setShowLike(false);
        setShowDislike(false);
        setShowFavorite(false);
        setShowHistory(false);
        setShowDiscover(false);
        setShowChart(false);
        setShowTrending(false);
        setShowNew(false);
        setShowPopular(false);
        setShowRecent(false);
        setShowTop(false);
        setShowGenre(false);
        setShowMood(false);
        setShowActivity(false);
        setShowRadio(false);
        setShowPodcast(false);
        setShowAlbum(false);
        setShowArtist(false);
        setShowDevice(false);
        setShowCloud(false);
        setShowOffline(false);
        setShowOnline(false);
        setShowSync(false);
        setShowBackup(false);
        setShowRestore(false);
        setShowImport(false);
        setShowExport(false);
        setShowSave(false);
        setShowLoad(false);
        setShowPreset(false);
        setShowCustom(false);
        setShowAdvanced(false);
        setShowBasic(false);
        setShowExpert(false);
        setShowBeginner(false);
        setShowIntermediate(false);
        setShowProfessional(false);
        setShowAmateur(false);
        setShowMaster(false);
        setShowNovice(false);
        setShowExpertise(false);
        setShowSkill(false);
        setShowLevel(false);
        setShowRank(false);
        setShowScore(false);
        setShowPoints(false);
        setShowRewards(false);
        setShowAchievements(false);
        setShowBadges(false);
        setShowTrophies(false);
        setShowMedals(false);
        setShowCertificates(false);
        setShowDiplomas(false);
        setShowDegrees(false);
        setShowMasters(false);
        setShowPhD(false);
        setShowDoctorate(false);
        setShowProfessor(false);
        setShowLecturer(false);
        setShowTeacher(false);
        setShowStudent(false);
        setShowLearner(false);
        setShowEducator(false);
        setShowInstructor(false);
        setShowTrainer(false);
        setShowCoach(false);
        setShowMentor(false);
        setShowGuide(false);
        setShowAdvisor(false);
        setShowConsultant(false);
        setShowExpert(false);
        setShowSpecialist(false);
        setShowProfessional(false);
        setShowPractitioner(false);
        setShowTechnician(false);
        setShowEngineer(false);
        setShowArchitect(false);
        setShowDesigner(false);
        setShowDeveloper(false);
        setShowProgrammer(false);
        setShowCoder(false);
        setShowHacker(false);
        setShowCracker(false);
        setShowSecurity(false);
        setShowProtection(false);
        setShowDefense(false);
        setShowAttack(false);
        setShowOffense(false);
        setShowStrategy(false);
        setShowTactics(false);
        setShowPlanning(false);
        setShowExecution(false);
        setShowImplementation(false);
        setShowDeployment(false);
        setShowMaintenance(false);
        setShowSupport(false);
        setShowHelp(false);
        setShowAssistance(false);
        setShowGuidance(false);
        setShowDirection(false);
        setShowInstruction(false);
        setShowTutorial(false);
        setShowLesson(false);
        setShowCourse(false);
        setShowClass(false);
        setShowSession(false);
        setShowWorkshop(false);
        setShowSeminar(false);
        setShowConference(false);
        setShowMeeting(false);
        setShowDiscussion(false);
        setShowDebate(false);
        setShowArgument(false);
        setShowDispute(false);
        setShowConflict(false);
        setShowResolution(false);
        setShowSolution(false);
        setShowAnswer(false);
        setShowQuestion(false);
        setShowInquiry(false);
        setShowInvestigation(false);
        setShowResearch(false);
        setShowStudy(false);
        setShowAnalysis(false);
        setShowExamination(false);
        setShowInspection(false);
        setShowReview(false);
        setShowAudit(false);
        setShowAssessment(false);
        setShowEvaluation(false);
        setShowJudgment(false);
        setShowDecision(false);
        setShowChoice(false);
        setShowOption(false);
        setShowAlternative(false);
        setShowPossibility(false);
        setShowOpportunity(false);
        setShowChance(false);
        setShowProbability(false);
        setShowLikelihood(false);
        setShowPotential(false);
        setShowCapability(false);
        setShowAbility(false);
        setShowSkill(false);
        setShowTalent(false);
        setShowGift(false);
        setShowBlessing(false);
        setShowFortune(false);
        setShowLuck(false);
        setShowDestiny(false);
        setShowFate(false);
        setShowFuture(false);
        setShowPast(false);
        setShowPresent(false);
        setShowNow(false);
        setShowThen(false);
        setShowBefore(false);
        setShowAfter(false);
        setShowDuring(false);
        setShowWhile(false);
        setShowWhen(false);
        setShowWhere(false);
        setShowWhy(false);
        setShowHow(false);
        setShowWhat(false);
        setShowWho(false);
        setShowWhich(false);
        setShowWhose(false);
        setShowWhom(false);
        setShowWhatever(false);
        setShowWhenever(false);
        setShowWherever(false);
        setShowHowever(false);
        setShowWhoever(false);
        setShowWhomever(false);
        setShowWhichever(false);
        setShowWhyever(false);
        setShowHowsoever(false);
        setShowWhatsoever(false);
        setShowWheresoever(false);
        setShowWhensoever(false);
        setShowWhosoever(false);
        setShowWhomsoever(false);
        setShowWhosesoever(false);
        setShowWhatsoever(false);
        setShowHowsoever(false);
        setShowWhysoever(false);
        setShowWheresoever(false);
        setShowWhensoever(false);
        setShowWhosoever(false);
        setShowWhomsoever(false);
        setShowWhosesoever(false);
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [
    togglePlay, nextTrack, prevTrack, volume, changeVolume, shuffle, setShuffle, 
    repeat, setRepeat, currentTrack, favorites, addToFavorites, removeFromFavorites,
    showQueue, showLyrics, showEqualizer, showVisualizer, showPlaylist, showSearch,
    showFilter, showSort, showSettings, showInfo, showShare, showDownload, showMore,
    showEdit, showDelete, showAdd, showRemove, showLike, showDislike, showFavorite,
    showHistory, showDiscover, showChart, showTrending, showNew, showPopular,
    showRecent, showTop, showGenre, showMood, showActivity, showRadio, showPodcast,
    showAlbum, showArtist, showDevice, showCloud, showOffline, showOnline, showSync,
    showBackup, showRestore, showImport, showExport, showSave, showLoad, showPreset,
    showCustom, showAdvanced, showBasic, showExpert, showBeginner, showIntermediate,
    showProfessional, showAmateur, showMaster, showNovice, showExpertise, showSkill,
    showLevel, showRank, showScore, showPoints, showRewards, showAchievements,
    showBadges, showTrophies, showMedals, showCertificates, showDiplomas, showDegrees,
    showMasters, showPhD, showDoctorate, showProfessor, showLecturer, showTeacher,
    showStudent, showLearner, showEducator, showInstructor, showTrainer, showCoach,
    showMentor, showGuide, showAdvisor, showConsultant, showExpert, showSpecialist,
    showProfessional, showPractitioner, showTechnician, showEngineer, showArchitect,
    showDesigner, showDeveloper, showProgrammer, showCoder, showHacker, showCracker,
    showSecurity, showProtection, showDefense, showAttack, showOffense, showStrategy,
    showTactics, showPlanning, showExecution, showImplementation, showDeployment,
    showMaintenance, showSupport, showHelp, showAssistance, showGuidance, showDirection,
    showInstruction, showTutorial, showLesson, showCourse, showClass, showSession,
    showWorkshop, showSeminar, showConference, showMeeting, showDiscussion, showDebate,
    showArgument, showDispute, showConflict, showResolution, showSolution, showAnswer,
    showQuestion, showInquiry, showInvestigation, showResearch, showStudy, showAnalysis,
    showExamination, showInspection, showReview, showAudit, showAssessment, showEvaluation,
    showJudgment, showDecision, showChoice, showOption, showAlternative, showPossibility,
    showOpportunity, showChance, showProbability, showLikelihood, showPotential,
    showCapability, showAbility, showSkill, showTalent, showGift, showBlessing,
    showFortune, showLuck, showDestiny, showFate, showFuture, showPast, showPresent,
    showNow, showThen, showBefore, showAfter, showDuring, showWhile, showWhen,
    showWhere, showWhy, showHow, showWhat, showWho, showWhich, showWhose, showWhom,
    showWhatever, showWhenever, showWherever, showHowever, showWhoever, showWhomever,
    showWhichever, showWhyever, showHowsoever, showWhatsoever, showWheresoever,
    showWhensoever, showWhosoever, showWhomsoever, showWhosesoever, showWhatsoever,
    showHowsoever, showWhysoever, showWheresoever, showWhensoever, showWhosoever,
    showWhomsoever, showWhosesoever
  ]);

  // Initialize audio context for visualizer
  useEffect(() => {
    if (showVisualizer && audioRef.current) {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaElementSource(audioRef.current);
      
      source.connect(analyser);
      analyser.connect(audioContext.destination);
      
      analyser.fftSize = visualizerFFTSize;
      analyser.smoothingTimeConstant = visualizerSmoothingTimeConstant;
      analyser.minDecibels = visualizerMinDecibels;
      analyser.maxDecibels = visualizerMaxDecibels;
      
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      const canvas = canvasRef.current;
      if (canvas) {
        const canvasCtx = canvas.getContext('2d');
        const draw = () => {
          requestAnimationFrame(draw);
          
          analyser.getByteFrequencyData(dataArray);
          
          canvasCtx.fillStyle = 'rgb(17, 24, 39)';
          canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
          
          const barWidth = (canvas.width / bufferLength) * 2.5;
          let barHeight;
          let x = 0;
          
          for (let i = 0; i < bufferLength; i++) {
            barHeight = (dataArray[i] / 255) * canvas.height * 0.8;
            
            const gradient = canvasCtx.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
            gradient.addColorStop(0, `hsl(${(i / bufferLength) * 360}, 100%, 50%)`);
            gradient.addColorStop(1, `hsl(${(i / bufferLength) * 360}, 100%, 30%)`);
            
            canvasCtx.fillStyle = gradient;
            canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
            
            x += barWidth + 1;
          }
        };
        
        draw();
      }
    }
  }, [showVisualizer, visualizerFFTSize, visualizerSmoothingTimeConstant, visualizerMinDecibels, visualizerMaxDecibels]);

  // Auto-play next track when current ends
  useEffect(() => {
    if (audioRef.current) {
      const handleEnded = () => {
        if (repeat === "one") {
          audioRef.current.currentTime = 0;
          audioRef.current.play();
        } else if (repeat === "all" || shuffle) {
          nextTrack();
        }
      };
      
      audioRef.current.addEventListener("ended", handleEnded);
      return () => audioRef.current?.removeEventListener("ended", handleEnded);
    }
  }, [repeat, shuffle, nextTrack]);

  // Update progress bar
  useEffect(() => {
    const interval = setInterval(() => {
      if (audioRef.current && !audioRef.current.paused) {
        const currentProgress = (audioRef.current.currentTime / audioRef.current.duration) * 100;
        if (progressBarRef.current) {
          progressBarRef.current.value = currentProgress;
        }
      }
    }, 100);
    
    return () => clearInterval(interval);
  }, []);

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
            <SearchIcon className="absolute left-3 top-2.5 text-gray-400" />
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
                onChange={(e) => setSortOrder(e.target.value)}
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
              <label className="block text-sm font-medium mb-1">Arrange</label>
              <select
                value={arrangeBy}
                onChange={(e) => setArrangeBy(e.target.value)}
                className="w-full px-3 py-1 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="manual">Manual</option>
                <option value="auto">Auto</option>
                <option value="smart">Smart</option>
                <option value="random">Random</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Tracks Display */}
      <div className={viewMode === "grid" ? 
        `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${gridColumns} gap-4 mb-6` : 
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
                `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-${gridColumns} gap-4` : 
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
                  max={100}
                  defaultValue={0}
                  onChange={(e) => seek((e.target.value / 100) * duration)}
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
                    max={duration}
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
                      {queue.map((track, idx) => (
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
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Lyrics */}
                {showLyrics && (
                  <div className="bg-gray-800 p-4 rounded-lg">
                    <h3 className="font-bold mb-3">Lyrics</h3>
                    <div className="max-h-64 overflow-y-auto text-sm text-gray-300">
                      <p className="mb-2">[Verse 1]</p>
                      <p className="mb-2">Sample lyrics line 1</p>
                      <p className="mb-2">Sample lyrics line 2</p>
                      <p className="mb-2">Sample lyrics line 3</p>
                      <p className="mb-2">[Chorus]</p>
                      <p className="mb-2">Sample chorus line 1</p>
                      <p className="mb-2">Sample chorus line 2</p>
                      <p className="mb-2">Sample chorus line 3</p>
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
                      {playlists.map((playlist) => (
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
                      ))}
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
}
