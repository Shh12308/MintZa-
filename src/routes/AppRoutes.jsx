import { Routes, Route } from "react-router-dom";

// Pages
import Home from "../pages/MintZaHome";
import NotFound from "../pages/NotFound";
import UploadShorts from "../pages/UploadShorts";
import CallBack from "../pages/CallBack";
import AuthCallBack from "../pages/AuthCallBack";
import Verification from "../pages/Verification";
import Library from "../pages/Library";
import StartStream from "../pages/StartStream";
import Notifications from "../pages/NotificationsPage";
import ForgotPassword from "../components/ForgotPassword";
import WatchStream from "../pages/WatchStream";
import Orders from "../pages/Orders";
import KidsBrowse from "../pages/Kids";
import ChatModule from "../components/ChatModule";
import VideoUploadPage from "../pages/UploadVideo";
import CreatorDashboard from "../pages/CreatorDashboard";
import MusicUploadPage from "../pages/UploadMusicPage";
import CreateProduct from "../pages/CreateProduct";
import ApplyPage from "../pages/Apply";
import Premium from "../pages/Premium";
import ViewProfilePage from "../components/ViewProfilePage";
import LoginPage from "../pages/LoginPage";
import SignUp from "../components/SignUp";
import Music from "../pages/Music";
import SettingsAndPrivacy from "../pages/SettingsAndPrivacy";
import ShopPage from "../pages/BuyCoin";
import ShortsPage from "../pages/ShortsPage";
import AdminDashboard from "../pages/AdminDashboard";
import ProfilePage from "../pages/Profile";
import BrowsePage from "../pages/BrowsePage";
import Messages from "../pages/Messages";
import Livestreams from "../pages/Livestreams";

// Components
import Watch from "../components/Watch";
import MessageRequest from "../components/MessageRequest";
import "../styles/global.css";
// Guards
import AuthRoute from "../guards/AuthRoute";

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<LoginPage />} />
      <Route payh="/verify" element={<Verification />} />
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

      {/* Components routes (optional) */}
      <Route path="/watch" element={<Watch />} />
      <Route path="/messagerequest" element={<MessageRequest />} />

      {/* fallback */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRoutes;
