import { Routes, Route, useSearchParams } from "react-router-dom";
import { lazy, useEffect } from "react";

// --- Unified Search ---
import {
  UnifiedSearchProvider,
  SearchOverlay,
  useUnifiedSearch,
} from "../components/UnifiedSearch";

// --- MintZa Navigation ---
import MintZaNav from "../components/navigation/MintZaNav";

// ================================================================
// Lazy-loaded Pages
// ================================================================

const CreateStory = lazy(() => import("../pages/CreateStory"));
const StoriesPage = lazy(() => import("../pages/StoriesPage"));
const StoryViewerPage = lazy(
  () => import("../components/stories/StoryViewer")
);

const PetSittingArea = lazy(
  () => import("../components/PetSittingArea")
);

const SoundPage = lazy(
  () => import("../components/SoundPage")
);

const Home = lazy(
  () => import("../pages/MintZaHome")
);

const PrivacyPolicy = lazy(
  () => import("../pages/Privacy")
);

const TermsPage = lazy(
  () => import("../pages/Terms")
);

const NotFound = lazy(
  () => import("../pages/NotFound")
);

const UploadShorts = lazy(
  () => import("../pages/UploadShorts")
);

const CallBack = lazy(
  () => import("../pages/CallBack")
);

const Faith = lazy(
  () => import("../pages/Faith")
);

const FaithRead = lazy(
  () => import("../pages/FaithRead")
);

const FaithSearch = lazy(
  () => import("../pages/FaithSearch")
);

const FaithPrayers = lazy(
  () => import("../pages/FaithPrayers")
);

const FaithBookmarks = lazy(
  () => import("../pages/FaithBookmarks")
);

const FaithDevotional = lazy(
  () => import("../pages/FaithDevotional")
);

const Verification = lazy(
  () => import("../pages/Verification")
);

const Library = lazy(
  () => import("../pages/Library")
);

const StartStream = lazy(
  () => import("../pages/StartStream")
);

const Notifications = lazy(
  () => import("../pages/NotificationsPage")
);

const ForgotPassword = lazy(
  () => import("../components/ForgotPassword")
);

const WatchStream = lazy(
  () => import("../pages/WatchStream")
);

const Orders = lazy(
  () => import("../pages/Orders")
);

const KidsBrowse = lazy(
  () => import("../pages/Kids")
);

const KidsWatch = lazy(
  () => import("../components/KidsWatch")
);

const Watch = lazy(
  () => import("../components/Watch")
);

const VideoUploadPage = lazy(
  () => import("../pages/UploadVideo")
);

const CreatorDashboard = lazy(
  () => import("../pages/CreatorDashboard")
);

const CartPage = lazy(
  () => import("../pages/CartPage")
);

const MusicUploadPage = lazy(
  () => import("../pages/UploadMusicPage")
);

const CreateProduct = lazy(
  () => import("../pages/CreateProduct")
);

const ApplyPage = lazy(
  () => import("../pages/Apply")
);

const ConnectionsList = lazy(
  () => import("../pages/ConnectionsList")
);

const ExplorePage = lazy(
  () => import("../pages/ExplorePage")
);

const Premium = lazy(
  () => import("../pages/Premium")
);

const ViewProfilePage = lazy(
  () => import("../components/ViewProfilePage")
);

const AuthPage = lazy(
  () => import("../pages/AuthPage")
);

const Music = lazy(
  () => import("../pages/Music")
);

const SettingsAndPrivacy = lazy(
  () => import("../pages/SettingsAndPrivacy")
);

const ShopPage = lazy(
  () => import("../pages/BuyCoin")
);

const ShortsPage = lazy(
  () => import("../pages/ShortsPage")
);

const AdminDashboard = lazy(
  () => import("../pages/AdminDashboard")
);

const MyProfilePage = lazy(
  () => import("../pages/Profile")
);

const BrowsePage = lazy(
  () => import("../pages/BrowsePage")
);

const Messages = lazy(
  () => import("../pages/Messages")
);

const Livestreams = lazy(
  () => import("../pages/Livestreams")
);

// ================================================================
// Games
// ================================================================

const GamesHub = lazy(
  () => import("../pages/Games")
);

const CoinClicker = lazy(
  () => import("../pages/games/CoinClicker")
);

const CoinCatcher = lazy(
  () => import("../pages/games/CoinCatcher")
);

const MemoryMatch = lazy(
  () => import("../pages/games/MemoryMatch")
);

const WordScramble = lazy(
  () => import("../pages/games/WordScramble")
);

// ================================================================
// Lazy-loaded Components
// ================================================================

const ChatModule = lazy(
  () => import("../components/ChatModule")
);

const MessageRequest = lazy(
  () => import("../components/MessageRequest")
);

// ================================================================
// SOCIAL LAYOUT
// ================================================================

function SocialLayout({ children }) {
  return (
    <>
      <MintZaNav />

      <main
        className="
          min-h-screen
          pb-20
          md:ml-[82px]
          md:pb-0
          lg:ml-[230px]
        "
      >
        {children}
      </main>
    </>
  );
}

// ================================================================
// SEARCH ROUTE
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
  }, [
    q,
    isOpen,
    query,
    setQuery,
    openSearch,
  ]);

  useEffect(() => {
    if (!isOpen) return;

    const encodedQuery = query
      ? `?q=${encodeURIComponent(query)}`
      : "";

    const newUrl = `/search${encodedQuery}`;

    const currentUrl =
      window.location.pathname +
      window.location.search;

    if (currentUrl !== newUrl) {
      window.history.replaceState(
        null,
        "",
        newUrl
      );
    }
  }, [query, isOpen]);

  useEffect(() => {
    if (isOpen) return;

    if (window.location.pathname === "/search") {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.history.replaceState(
          null,
          "",
          "/"
        );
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
      <SearchOverlay />

      <Routes>

        {/* ======================================================
            MAIN SOCIAL PAGES
        ====================================================== */}

        <Route
          path="/"
          element={
            <SocialLayout>
              <Home />
            </SocialLayout>
          }
        />

        <Route
          path="/explore"
          element={
            <SocialLayout>
              <ExplorePage />
            </SocialLayout>
          }
        />

        <Route
          path="/music"
          element={
            <SocialLayout>
              <Music />
            </SocialLayout>
          }
        />

        <Route
          path="/lives"
          element={
            <SocialLayout>
              <Livestreams />
            </SocialLayout>
          }
        />

        <Route
          path="/messages"
          element={
            <SocialLayout>
              <Messages />
            </SocialLayout>
          }
        />

        <Route
          path="/myprofile"
          element={
            <SocialLayout>
              <MyProfilePage />
            </SocialLayout>
          }
        />

        {/* ======================================================
            STORIES
        ====================================================== */}

        {/* Stories friends grid */}

        <Route
          path="/stories"
          element={
            <SocialLayout>
              <StoriesPage />
            </SocialLayout>
          }
        />

        {/* Individual user's stories */}

        <Route
          path="/stories/:userId"
          element={
            <StoryViewerPage />
          }
        />

        {/* ======================================================
            SEARCH
        ====================================================== */}

        <Route
          path="/search"
          element={<SearchRoute />}
        />

        {/* ======================================================
            AUTH
        ====================================================== */}

        <Route
          path="/auth"
          element={<AuthPage />}
        />

        <Route
          path="/callback"
          element={<CallBack />}
        />

        <Route
          path="/verify"
          element={<Verification />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        {/* ======================================================
            SOUND
        ====================================================== */}

        <Route
          path="/sound/:soundId"
          element={<SoundPage />}
        />

        {/* ======================================================
    LEGAL PAGES
====================================================== */}

<Route
  path="/privacy"
  element={<PrivacyPolicy />}
/>

<Route
  path="/terms"
  element={<TermsPage />}
/>

        {/* ======================================================
            WATCH
        ====================================================== */}

        <Route
          path="/watch/:id"
          element={<Watch />}
        />

        <Route
          path="/watch"
          element={<Watch />}
        />

        {/* ======================================================
            LIVESTREAM
        ====================================================== */}

        <Route
          path="/watchs/:id"
          element={<WatchStream />}
        />

        <Route
          path="/start"
          element={<StartStream />}
        />

        {/* ======================================================
            UPLOAD
        ====================================================== */}

        <Route
          path="/uploadv"
          element={<VideoUploadPage />}
        />

        <Route
          path="/uploads"
          element={<UploadShorts />}
        />

        <Route
          path="/uploadm"
          element={<MusicUploadPage />}
        />

        {/* ======================================================
            BROWSE
        ====================================================== */}

        <Route
          path="/shorts/:id"
          element={<ShortsPage />}
        />

        <Route
          path="/shorts"
          element={<ShortsPage />}
        />

        <Route
          path="/kids"
          element={<KidsBrowse />}
        />

        <Route
          path="/kids/watch/:id"
          element={<KidsWatch />}
        />

        <Route
          path="/library"
          element={<Library />}
        />

        {/* ======================================================
            PROFILES
        ====================================================== */}

        <Route
          path="/viewprofile/:username"
          element={<ViewProfilePage />}
        />

        <Route
  path="/stories/create"
  element={
    <SocialLayout>
      <CreateStory />
    </SocialLayout>
  }
/>

<Route
  path="/stories"
  element={
    <SocialLayout>
      <StoriesPage />
    </SocialLayout>
  }
/>

        {/* ======================================================
            CREATOR / ADMIN
        ====================================================== */}

        <Route
          path="/dashboard"
          element={<CreatorDashboard />}
        />

        <Route
          path="/admin"
          element={<AdminDashboard />}
        />

        <Route
          path="/apply"
          element={<ApplyPage />}
        />

        {/* ======================================================
            SHOP / PREMIUM
        ====================================================== */}

        <Route
          path="/coin"
          element={<ShopPage />}
        />

        <Route
          path="/shop"
          element={<BrowsePage />}
        />

        <Route
          path="/createproduct"
          element={<CreateProduct />}
        />

        <Route
          path="/orders"
          element={<Orders />}
        />

        <Route
          path="/premium"
          element={<Premium />}
        />

        {/* ======================================================
            PET
        ====================================================== */}

        <Route
          path="/pet"
          element={<PetSittingArea />}
        />

        {/* ======================================================
            CHAT
        ====================================================== */}

        <Route
          path="/chat/:id"
          element={<ChatModule />}
        />

        <Route
          path="/chat"
          element={<ChatModule />}
        />

        <Route
          path="/messagerequest"
          element={<MessageRequest />}
        />

        <Route
          path="/notifications"
          element={<Notifications />}
        />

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

        <Route
          path="/faith"
          element={<Faith />}
        />

        <Route
          path="/faith/read"
          element={<FaithRead />}
        />

        <Route
          path="/faith/read/:book/:chapter"
          element={<FaithRead />}
        />

        <Route
          path="/faith/search"
          element={<FaithSearch />}
        />

        <Route
          path="/faith/prayers"
          element={<FaithPrayers />}
        />

        <Route
          path="/faith/bookmarks"
          element={<FaithBookmarks />}
        />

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

        <Route
          path="/games"
          element={<GamesHub />}
        />

        <Route
  path="/cart"
  element={<CartPage />}
/>

        <Route
          path="/games/clicker"
          element={<CoinClicker />}
        />

        <Route
          path="/games/catcher"
          element={<CoinCatcher />}
        />

        <Route
          path="/games/memory"
          element={<MemoryMatch />}
        />

        <Route
          path="/games/wordscramble"
          element={<WordScramble />}
        />

        {/* ======================================================
            404
        ====================================================== */}

        <Route
          path="*"
          element={<NotFound />}
        />

      </Routes>
    </UnifiedSearchProvider>
  );
}

export default AppRoutes;
