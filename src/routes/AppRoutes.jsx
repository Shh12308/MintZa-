import { Routes, Route, useSearchParams } from "react-router-dom";
import { lazy, useEffect } from "react";

// --- Unified Search ---
import {
  UnifiedSearchProvider,
  SearchOverlay,
  useUnifiedSearch,
} from "../components/UnifiedSearch";

// ================================================================
// Lazy-loaded Pages
// ================================================================

const PetSittingArea = lazy(() => import("../components/PetSittingArea"));
const SoundPage = lazy(() => import("../components/SoundPage"));
const Home = lazy(() => import("../pages/MintZaHome"));
const NotFound = lazy(() => import("../pages/NotFound"));
const UploadShorts = lazy(() => import("../pages/UploadShorts"));
const CallBack = lazy(() => import("../pages/CallBack"));
const Faith = lazy(() => import("../pages/Faith"));
const FaithRead = lazy(() => import("../pages/FaithRead"));
const FaithSearch = lazy(() => import("../pages/FaithSearch"));
const FaithPrayers = lazy(() => import("../pages/FaithPrayers"));
const FaithBookmarks = lazy(() => import("../pages/FaithBookmarks"));
const FaithDevotional = lazy(() => import("../pages/FaithDevotional"));

const AuthCallBack = lazy(() => import("../pages/AuthCallBack"));
const Verification = lazy(() => import("../pages/Verification"));
const Library = lazy(() => import("../pages/Library"));
const StartStream = lazy(() => import("../pages/StartStream"));
const Notifications = lazy(() => import("../pages/NotificationsPage"));
const ForgotPassword = lazy(() => import("../components/ForgotPassword"));
const WatchStream = lazy(() => import("../pages/WatchStream"));
const Orders = lazy(() => import("../pages/Orders"));
const KidsBrowse = lazy(() => import("../pages/Kids"));
const Watch = lazy(() => import("../components/Watch"));
const VideoUploadPage = lazy(() => import("../pages/UploadVideo"));
const CreatorDashboard = lazy(() => import("../pages/CreatorDashboard"));
const MusicUploadPage = lazy(() => import("../pages/UploadMusicPage"));
const CreateProduct = lazy(() => import("../pages/CreateProduct"));
const ApplyPage = lazy(() => import("../pages/Apply"));
const ConnectionsList = lazy(() => import("../pages/ConnectionsList"));

const ExplorePage = lazy(() => import("../pages/ExplorePage"));
const Premium = lazy(() => import("../pages/Premium"));
const ViewProfilePage = lazy(() => import("../components/ViewProfilePage"));
const AuthPage = lazy(() => import("../pages/AuthPage"));
const Music = lazy(() => import("../pages/Music"));
const SettingsAndPrivacy = lazy(() => import("../pages/SettingsAndPrivacy"));
const ShopPage = lazy(() => import("../pages/BuyCoin"));
const ShortsPage = lazy(() => import("../pages/ShortsPage"));
const AdminDashboard = lazy(() => import("../pages/AdminDashboard"));
const MyProfilePage = lazy(() => import("../pages/Profile"));
const BrowsePage = lazy(() => import("../pages/BrowsePage"));
const Messages = lazy(() => import("../pages/Messages"));
const Livestreams = lazy(() => import("../pages/Livestreams"));

// ================================================================
// Lazy-loaded Games
// ================================================================

const GamesHub = lazy(() => import("../pages/Games"));
const CoinClicker = lazy(() => import("../pages/games/CoinClicker"));
const CoinCatcher = lazy(() => import("../pages/games/CoinCatcher"));
const MemoryMatch = lazy(() => import("../pages/games/MemoryMatch"));
const WordScramble = lazy(() => import("../pages/games/WordScramble"));

// ================================================================
// Lazy-loaded Components
// ================================================================

const ChatModule = lazy(() => import("../components/ChatModule"));
const MessageRequest = lazy(() => import("../components/MessageRequest"));

// ================================================================
// SEARCH ROUTE WRAPPER
// ================================================================

function SearchRoute() {
  const [params] = useSearchParams();

  const {
    openSearch,
    query,
    setQuery,
    isOpen,
  } = useUnifiedSearch();

  const q = params.get("q") || "";

  // Open search overlay when visiting /search?q=...
  useEffect(() => {
    if (!q) return;

    if (query !== q) {
      setQuery(q);
    }

    if (!isOpen) {
      const timer = setTimeout(() => {
        openSearch(q);
      }, 50);

      return () => clearTimeout(timer);
    }
  }, [q, isOpen, query, setQuery, openSearch]);

  // Keep URL synchronized with search query
  useEffect(() => {
    if (!isOpen) return;

    const encodedQuery = query
      ? `?q=${encodeURIComponent(query)}`
      : "";

    const newUrl = `/search${encodedQuery}`;
    const currentUrl =
      window.location.pathname + window.location.search;

    if (currentUrl !== newUrl) {
      window.history.replaceState(null, "", newUrl);
    }
  }, [query, isOpen]);

  // If search closes while on /search, return to previous page
  useEffect(() => {
    if (isOpen) return;

    if (window.location.pathname === "/search") {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.history.replaceState(null, "", "/");
      }
    }
  }, [isOpen]);

  return null;
}

// ================================================================
// ROUTES
// ================================================================

function AppRoutes() {
  return (
    <UnifiedSearchProvider>
      {/* Global search overlay */}
      <SearchOverlay />

      <Routes>

        {/* ======================================================
            HOME
        ====================================================== */}
        <Route path="/" element={<Home />} />

        {/* ======================================================
            SEARCH
            IMPORTANT: Use SearchRoute, NOT another provider
        ====================================================== */}
        <Route path="/search" element={<SearchRoute />} />

        {/* ======================================================
            AUTH & VERIFICATION
        ====================================================== */}
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/auth/callback" element={<AuthCallBack />} />
        <Route path="/callback" element={<CallBack />} />
        <Route path="/verify" element={<Verification />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* ======================================================
            SOUND
        ====================================================== */}
        <Route path="/sound/:soundId" element={<SoundPage />} />

        {/* ======================================================
            VIDEO WATCH
        ====================================================== */}
        <Route path="/watch/:id" element={<Watch />} />
        <Route path="/watch" element={<Watch />} />

        {/* ======================================================
            LIVESTREAMS
        ====================================================== */}
        <Route path="/watchs/:id" element={<WatchStream />} />
        <Route path="/start" element={<StartStream />} />
        <Route path="/lives" element={<Livestreams />} />

        {/* ======================================================
            UPLOAD
        ====================================================== */}
        <Route path="/uploadv" element={<VideoUploadPage />} />
        <Route path="/uploads" element={<UploadShorts />} />
        <Route path="/uploadm" element={<MusicUploadPage />} />

        {/* ======================================================
            BROWSE & DISCOVER
        ====================================================== */}
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/shorts/:id" element={<ShortsPage />} />
        <Route path="/shorts" element={<ShortsPage />} />
        <Route path="/music" element={<Music />} />
        <Route path="/kids" element={<KidsBrowse />} />
        <Route path="/library" element={<Library />} />

  {/* ======================================================
    PROFILES
====================================================== */}

<Route
  path="/myprofile"
  element={<MyProfilePage />}
/>


<Route
  path="/viewprofile/:username"
  element={<ViewProfilePage />}
/>

        {/* ======================================================
            CREATOR & ADMIN
        ====================================================== */}
        <Route path="/dashboard" element={<CreatorDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/apply" element={<ApplyPage />} />

        {/* ======================================================
            SHOPPING & PREMIUM
        ====================================================== */}
        <Route path="/coin" element={<ShopPage />} />
        <Route path="/shop" element={<BrowsePage />} />
        <Route path="/createproduct" element={<CreateProduct />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/premium" element={<Premium />} />

        <Route
  path="/pet"
  element={<PetSittingArea />}
/>
        
        {/* ======================================================
            SOCIAL & MESSAGING
        ====================================================== */}

        {/* Direct chat by ID */}
        <Route path="/chat/:id" element={<ChatModule />} />

        {/* IMPORTANT:
            MessageButton navigates to /chat with state.
            This route allows that navigation to work.
        */}
        <Route path="/chat" element={<ChatModule />} />

        <Route path="/messages" element={<Messages />} />
        <Route path="/messagerequest" element={<MessageRequest />} />
        <Route path="/notifications" element={<Notifications />} />

        {/* ======================================================
            CONNECTIONS
        ====================================================== */}
        <Route
          path="/followers/:userId"
          element={<ConnectionsList />}
        />

        <Route
          path="/following/:userId"
          element={<ConnectionsList />}
        />

        {/* ======================================================
            FAITH
        ====================================================== */}
        <Route path="/faith" element={<Faith />} />
        <Route path="/faith/read" element={<FaithRead />} />
        <Route
          path="/faith/read/:book/:chapter"
          element={<FaithRead />}
        />
        <Route path="/faith/search" element={<FaithSearch />} />
        <Route path="/faith/prayers" element={<FaithPrayers />} />
        <Route path="/faith/bookmarks" element={<FaithBookmarks />} />
        <Route
          path="/faith/devotional"
          element={<FaithDevotional />}
        />

        {/* ======================================================
            SETTINGS
        ====================================================== */}
        <Route
          path="/settings"
          element={<SettingsAndPrivacy />}
        />

        {/* ======================================================
            GAMES
        ====================================================== */}
        <Route path="/games" element={<GamesHub />} />
        <Route path="/games/clicker" element={<CoinClicker />} />
        <Route path="/games/catcher" element={<CoinCatcher />} />
        <Route path="/games/memory" element={<MemoryMatch />} />
        <Route
          path="/games/wordscramble"
          element={<WordScramble />}
        />

        {/* ======================================================
            404
        ====================================================== */}
        <Route path="*" element={<NotFound />} />

      </Routes>
    </UnifiedSearchProvider>
  );
}

export default AppRoutes;
