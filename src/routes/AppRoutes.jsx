import { Routes, Route } from "react-router-dom";
import { lazy } from "react";

// Lazy-loaded Pages
const Home = lazy(() => import("../pages/MintZaHome"));
const NotFound = lazy(() => import("../pages/NotFound"));
const UploadShorts = lazy(() => import("../pages/UploadShorts"));
const CallBack = lazy(() => import("../pages/CallBack"));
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
const ExplorePage = lazy(() => import("../pages/ExplorePage"));
const Premium = lazy(() => import("../pages/Premium"));
const ViewProfilePage = lazy(() => import("../components/ViewProfilePage"));
const AuthPage = lazy(() => import("../pages/AuthPage"));
const Music = lazy(() => import("../pages/Music"));
const SettingsAndPrivacy = lazy(() => import("../pages/SettingsAndPrivacy"));
const ShopPage = lazy(() => import("../pages/BuyCoin"));
const ShortsPage = lazy(() => import("../pages/ShortsPage"));
const AdminDashboard = lazy(() => import("../pages/AdminDashboard"));
const ProfilePage = lazy(() => import("../pages/Profile"));
const BrowsePage = lazy(() => import("../pages/BrowsePage"));
const Messages = lazy(() => import("../pages/Messages"));
const Livestreams = lazy(() => import("../pages/Livestreams"));

// Lazy-loaded Components
const ChatModule = lazy(() => import("../components/ChatModule"));
const MessageRequest = lazy(() => import("../components/MessageRequest"));

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      
      <Route path="/verify" element={<Verification />} />
      <Route path="/watchs" element={<WatchStream />} />
      <Route path="/orders" element={<Orders />} />
      <Route path="/start" element={<StartStream />} />
      <Route path="/uploadm" element={<MusicUploadPage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/uploads" element={<UploadShorts />} />
      <Route path="/library" element={<Library />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/kids" element={<KidsBrowse />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/shorts" element={<ShortsPage />} />
      <Route path="/dashboard" element={<CreatorDashboard />} />
      <Route path="/lives" element={<Livestreams />} />
      <Route path="/coin" element={<ShopPage />} />
      <Route path="/notifications" element={<Notifications />} />
      <Route path="/uploadv" element={<VideoUploadPage />} />
      <Route path="/watch" element={<Watch />} />
      <Route path="/createproduct" element={<CreateProduct />} />
      <Route path="/prem" element={<Premium />} />
      <Route path="/auth/callback" element={<AuthCallBack />} />
      <Route path="/callback" element={<CallBack />} />
      <Route path="/apply" element={<ApplyPage />} />
      <Route path="/viewprofile/:username" element={<ViewProfilePage />} />
      <Route path="/settings" element={<SettingsAndPrivacy />} />

      {/* No AuthRoute */}
      <Route path="/explore" element={<ExplorePage />} />
      <Route path="/chat" element={<ChatModule />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/messages" element={<Messages />} />

      <Route path="/music" element={<Music />} />
      <Route path="/shop" element={<BrowsePage />} />

      <Route path="/messagerequest" element={<MessageRequest />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRoutes;
