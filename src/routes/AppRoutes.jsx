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
const ChatModule = lazy(() => import("../components/ChatModule"));
const VideoUploadPage = lazy(() => import("../pages/UploadVideo"));
const CreatorDashboard = lazy(() => import("../pages/CreatorDashboard"));
const MusicUploadPage = lazy(() => import("../pages/UploadMusicPage"));
const CreateProduct = lazy(() => import("../pages/CreateProduct"));
const ApplyPage = lazy(() => import("../pages/Apply"));
const Premium = lazy(() => import("../pages/Premium"));
const ViewProfilePage = lazy(() => import("../components/ViewProfilePage"));
const LoginPage = lazy(() => import("../pages/LoginPage"));
const SignUp = lazy(() => import("../components/SignUp"));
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
const Watch = lazy(() => import("../components/Watch"));
const MessageRequest = lazy(() => import("../components/MessageRequest"));

// Guards
import AuthRoute from "../guards/AuthRoute";

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/verify" element={<Verification />} />
      <Route path="/watchs" element={<WatchStream />} />
      <Route path="/orders" element={<Orders />} />
      <Route path="/start" element={<StartStream />} />
      <Route path="/uploadm" element={<MusicUploadPage />} />
      <Route path="/signup" element={<SignUp />} />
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
      <Route path="/chat" element={<ChatModule />} />
      <Route path="/createproduct" element={<CreateProduct />} />
      <Route path="/prem" element={<Premium />} />
      <Route path="/auth/callback" element={<AuthCallBack />} />
      <Route path="/callback" element={<CallBack />} />
      <Route path="/apply" element={<ApplyPage />} />
      <Route path="/viewprofile" element={<ViewProfilePage />} />
      <Route path="/settings" element={<SettingsAndPrivacy />} />

      {/* Protected */}
      <Route
        path="/profile"
        element={
          <AuthRoute>
            <ProfilePage />
          </AuthRoute>
        }
      />

      <Route
        path="/messages"
        element={
          <AuthRoute>
            <Messages />
          </AuthRoute>
        }
      />

      {/* Content */}
      <Route path="/music" element={<Music />} />
      <Route path="/shop" element={<BrowsePage />} />

      {/* Components routes */}
      <Route path="/watch" element={<Watch />} />
      <Route path="/messagerequest" element={<MessageRequest />} />

      {/* fallback */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRoutes;
