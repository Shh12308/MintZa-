import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { ThemeContext } from "../context/ThemeContext";
import {
  User,
  Lock,
  Bell,
  Shield,
  Palette,
  Image,
  Key,
  Trash2,
  Award,
  ChevronRight,
  Eye,
  EyeOff,
  Mail,
  Phone,
  Camera,
  Settings,
  HelpCircle,
  LogOut,
  Check,
  X,
  AlertCircle,
  UserPlus,
  Volume2,
  Globe,
  Moon,
  Sun,
  MessageSquare,
  Type
} from "lucide-react";

const PARTICLES_URL = "https://cdn.jsdelivr.net/npm/particles.js@2.0.0/particles.min.js";

export default function SettingsPage() {
  const navigate = useNavigate();
  const { theme, changeTheme } = useContext(ThemeContext);

  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [privateAcc, setPrivateAcc] = useState(false);
  const [role, setRole] = useState("normal");
  const [coverPhoto, setCoverPhoto] = useState(null);
  const [profilePic, setProfilePic] = useState(null);
  const [notifMessage, setNotifMessage] = useState("");
  const [activeSection, setActiveSection] = useState("account");
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [dataDownloadRequested, setDataDownloadRequested] = useState(false);
  const [activeSessions, setActiveSessions] = useState([]);
  const [whoCanComment, setWhoCanComment] = useState("everyone");
  const [whoCanMessage, setWhoCanMessage] = useState("everyone");
  const [whoCanTag, setWhoCanTag] = useState("everyone");
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [showActivityStatus, setShowActivityStatus] = useState(true);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [mutedWords, setMutedWords] = useState("");
  const [sensitiveContent, setSensitiveContent] = useState(false);
  const [autoplayVideos, setAutoplayVideos] = useState(true);
  const [dataSharing, setDataSharing] = useState(true);
  const [personalizedAds, setPersonalizedAds] = useState(true);
  const [typingIndicatorsEnabled, setTypingIndicatorsEnabled] = useState(true);
  const [readReceiptsEnabled, setReadReceiptsEnabled] = useState(true);
  const [messagePreviewsEnabled, setMessagePreviewsEnabled] = useState(true);

  const BACKEND = import.meta.env.VITE_BACKEND_URL;

  // Load particles.js
  useEffect(() => {
    const script = document.createElement("script");
    script.src = PARTICLES_URL;
    script.onload = () => {
      if (window.particlesJS) {
        window.particlesJS("particles-js", {
          particles: { number: { value: 50 }, color: { value: "#58a6ff" }, shape: { type: "circle" }, opacity: { value: 0.5 }, size: { value: 3 }, move: { enable: true, speed: 1 } },
          interactivity: { events: { onhover: { enable: true, mode: "repulse" } } }
        });
      }
    };
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem("token");
      if (!token) return navigate("/login");

      const res = await fetch(`${BACKEND}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!data.user) return navigate("/login");

      setUser(data.user);
      setUsername(data.user.username);
      setEmail(data.user.email);
      setPhone(data.user.phone || "");
      setPrivateAcc(data.user.private || false);
      setNotifEnabled(data.user.notifications || true);
      setRole(data.user.role || "normal");
      setCoverPhoto(data.user.coverPhoto || null);
      setProfilePic(data.user.profilePic || null);
      setTwoFactorEnabled(data.user.twoFactorEnabled || false);
      setWhoCanComment(data.user.whoCanComment || "everyone");
      setWhoCanMessage(data.user.whoCanMessage || "everyone");
      setWhoCanTag(data.user.whoCanTag || "everyone");
      setShowOnlineStatus(data.user.showOnlineStatus !== false);
      setShowActivityStatus(data.user.showActivityStatus !== false);
      setMutedWords(data.user.mutedWords || "");
      setSensitiveContent(data.user.sensitiveContent || false);
      setAutoplayVideos(data.user.autoplayVideos !== false);
      setDataSharing(data.user.dataSharing !== false);
      setPersonalizedAds(data.user.personalizedAds !== false);
      setTypingIndicatorsEnabled(data.user.typingIndicatorsEnabled !== false);
      setReadReceiptsEnabled(data.user.readReceiptsEnabled !== false);
      setMessagePreviewsEnabled(data.user.messagePreviewsEnabled !== false);
      
      // Mock active sessions
      setActiveSessions([
        { id: 1, device: "Chrome on Windows", location: "New York, USA", time: "Active now" },
        { id: 2, device: "Mobile App", location: "Los Angeles, USA", time: "2 hours ago" }
      ]);
      
      // Mock blocked users
      setBlockedUsers([
        { id: 1, username: "user123", name: "John Doe" },
        { id: 2, username: "spammer456", name: "Spam Account" }
      ]);
    };
    loadUser();
  }, [BACKEND, navigate]);

  const sendNotification = (msg, type = "info") => {
    setNotifMessage({ message: msg, type });
    setTimeout(() => setNotifMessage(""), 2500);
  };

  const saveSettings = async () => {
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("username", username);
    formData.append("email", email);
    formData.append("phone", phone);
    formData.append("private", privateAcc);
    formData.append("notifications", notifEnabled);
    formData.append("twoFactorEnabled", twoFactorEnabled);
    formData.append("whoCanComment", whoCanComment);
    formData.append("whoCanMessage", whoCanMessage);
    formData.append("whoCanTag", whoCanTag);
    formData.append("showOnlineStatus", showOnlineStatus);
    formData.append("showActivityStatus", showActivityStatus);
    formData.append("mutedWords", mutedWords);
    formData.append("sensitiveContent", sensitiveContent);
    formData.append("autoplayVideos", autoplayVideos);
    formData.append("dataSharing", dataSharing);
    formData.append("personalizedAds", personalizedAds);
    formData.append("typingIndicatorsEnabled", typingIndicatorsEnabled);
    formData.append("readReceiptsEnabled", readReceiptsEnabled);
    formData.append("messagePreviewsEnabled", messagePreviewsEnabled);
    if (coverPhoto) formData.append("coverPhoto", coverPhoto);
    if (profilePic) formData.append("profilePic", profilePic);

    const res = await fetch(`${BACKEND}/api/users/update`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    });

    if (res.ok) sendNotification("Settings saved!", "success");
    else sendNotification("Failed saving settings.", "error");
  };

  const changePassword = async () => {
    if (newPassword !== confirmPassword) {
      sendNotification("Passwords don't match!", "error");
      return;
    }
    
    const token = localStorage.getItem("token");
    const res = await fetch(`${BACKEND}/api/auth/change-password`, {
      method: "POST",
      headers: { 
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        currentPassword,
        newPassword
      })
    });

    if (res.ok) {
      sendNotification("Password changed successfully!", "success");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } else {
      sendNotification("Failed to change password. Please check your current password.", "error");
    }
  };

  const deleteAccount = () => {
    if (window.confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
      sendNotification("Account deletion request submitted. You will receive an email confirmation.", "info");
    }
  };

  const verifyCreator = () => navigate("/settings/verification");
  const verifyMusician = () => navigate("/settings/verification");

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (type === "cover") setCoverPhoto(file);
    else setProfilePic(file);
  };

  const requestDataDownload = () => {
    setDataDownloadRequested(true);
    sendNotification("Your data download request has been submitted. You will receive an email when it's ready.", "info");
  };

  const revokeSession = (sessionId) => {
    setActiveSessions(prev => prev.filter(session => session.id !== sessionId));
    sendNotification("Session revoked successfully.", "success");
  };

  const unblockUser = (userId) => {
    setBlockedUsers(prev => prev.filter(user => user.id !== userId));
    sendNotification("User unblocked successfully.", "success");
  };

  const menuItems = [
    { id: "account", label: "Account", icon: User },
    { id: "privacy", label: "Privacy", icon: Lock },
    { id: "security", label: "Security", icon: Shield },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "data", label: "Data & Storage", icon: Image },
    { id: "help", label: "Help & Support", icon: HelpCircle },
    { id: "about", label: "About", icon: Settings }
  ];

  const renderAccountSection = () => (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <User className="w-5 h-5" />
          Account Information
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Username</label>
            <input 
              className="w-full p-2 rounded bg-gray-700 text-white" 
              value={username} 
              onChange={e => setUsername(e.target.value)} 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Email</label>
            <input 
              className="w-full p-2 rounded bg-gray-700 text-white" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Phone Number</label>
            <input 
              className="w-full p-2 rounded bg-gray-700 text-white" 
              value={phone} 
              onChange={e => setPhone(e.target.value)} 
            />
          </div>
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Camera className="w-5 h-5" />
          Profile Pictures
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Profile Picture</label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gray-700 overflow-hidden">
                <img 
                  src={profilePic ? URL.createObjectURL(profilePic) : (user?.profilePic || "/default-avatar.png")} 
                  alt="Profile" 
                  className="w-full h-full object-cover" 
                />
              </div>
              <input 
                type="file" 
                accept="image/*" 
                onChange={(e) => handleFileChange(e, "profile")} 
                className="flex-1 text-sm text-gray-300" 
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Cover Photo</label>
            <div className="flex items-center gap-4">
              <div className="w-24 h-16 rounded bg-gray-700 overflow-hidden">
                <img 
                  src={coverPhoto ? URL.createObjectURL(coverPhoto) : (user?.coverPhoto || "/default-cover.jpg")} 
                  alt="Cover" 
                  className="w-full h-full object-cover" 
                />
              </div>
              <input 
                type="file" 
                accept="image/*" 
                onChange={(e) => handleFileChange(e, "cover")} 
                className="flex-1 text-sm text-gray-300" 
              />
            </div>
          </div>
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Award className="w-5 h-5" />
          Verification
        </h3>
        
        <div className="space-y-3">
          {role === "normal" && (
            <>
              <button 
                onClick={verifyCreator} 
                className="w-full bg-blue-600 hover:bg-blue-700 py-2 rounded text-white flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                Verify as Creator
              </button>
              <button 
                onClick={verifyMusician} 
                className="w-full bg-blue-600 hover:bg-blue-700 py-2 rounded text-white flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                Verify as Musician
              </button>
            </>
          )}
          {role === "creator" && (
            <button 
              onClick={() => navigate("/creator/dashboard")} 
              className="w-full bg-green-600 hover:bg-green-700 py-2 rounded text-white flex items-center justify-center gap-2"
            >
              <Award className="w-4 h-4" />
              Creator Dashboard
            </button>
          )}
          {role === "musician" && (
            <button 
              onClick={() => navigate("/musician/dashboard")} 
              className="w-full bg-green-600 hover:bg-green-700 py-2 rounded text-white flex items-center justify-center gap-2"
            >
              <Award className="w-4 h-4" />
              Musician Dashboard
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const renderPrivacySection = () => (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Lock className="w-5 h-5" />
          Account Privacy
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Private Account</p>
              <p className="text-sm text-gray-400">Only approved followers can see your content</p>
            </div>
            <button
              onClick={() => setPrivateAcc(!privateAcc)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                privateAcc ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  privateAcc ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Show Online Status</p>
              <p className="text-sm text-gray-400">Let others see when you're online</p>
            </div>
            <button
              onClick={() => setShowOnlineStatus(!showOnlineStatus)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                showOnlineStatus ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  showOnlineStatus ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Show Activity Status</p>
              <p className="text-sm text-gray-400">Let others see when you're active</p>
            </div>
            <button
              onClick={() => setShowActivityStatus(!showActivityStatus)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                showActivityStatus ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  showActivityStatus ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          Interaction Controls
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Who Can Comment</label>
            <select 
              className="w-full p-2 rounded bg-gray-700 text-white" 
              value={whoCanComment} 
              onChange={e => setWhoCanComment(e.target.value)}
            >
              <option value="everyone">Everyone</option>
              <option value="followers">Followers Only</option>
              <option value="following">People You Follow</option>
              <option value="none">No One</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Who Can Message You</label>
            <select 
              className="w-full p-2 rounded bg-gray-700 text-white" 
              value={whoCanMessage} 
              onChange={e => setWhoCanMessage(e.target.value)}
            >
              <option value="everyone">Everyone</option>
              <option value="followers">Followers Only</option>
              <option value="following">People You Follow</option>
              <option value="none">No One</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Who Can Tag You</label>
            <select 
              className="w-full p-2 rounded bg-gray-700 text-white" 
              value={whoCanTag} 
              onChange={e => setWhoCanTag(e.target.value)}
            >
              <option value="everyone">Everyone</option>
              <option value="followers">Followers Only</option>
              <option value="following">People You Follow</option>
              <option value="none">No One</option>
            </select>
          </div>
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <EyeOff className="w-5 h-5" />
          Content Filtering
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Sensitive Content</p>
              <p className="text-sm text-gray-400">Show potentially sensitive content</p>
            </div>
            <button
              onClick={() => setSensitiveContent(!sensitiveContent)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                sensitiveContent ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  sensitiveContent ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Muted Words</label>
            <textarea 
              className="w-full p-2 rounded bg-gray-700 text-white" 
              rows={3}
              value={mutedWords} 
              onChange={e => setMutedWords(e.target.value)}
              placeholder="Enter words to mute, separated by commas"
            />
            <p className="text-xs text-gray-400 mt-1">Posts containing these words will be hidden from your feed</p>
          </div>
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <X className="w-5 h-5" />
          Blocked Users
        </h3>
        
        <div className="space-y-3">
          {blockedUsers.length > 0 ? (
            blockedUsers.map(user => (
              <div key={user.id} className="flex items-center justify-between p-3 bg-gray-700 rounded">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-600 overflow-hidden">
                    <img src={`/default-avatar.png`} alt={user.name} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-gray-400">@{user.username}</p>
                  </div>
                </div>
                <button 
                  onClick={() => unblockUser(user.id)}
                  className="text-blue-400 hover:text-blue-300 text-sm"
                >
                  Unblock
                </button>
              </div>
            ))
          ) : (
            <p className="text-gray-400">No blocked users</p>
          )}
        </div>
      </div>
    </div>
  );

  const renderSecuritySection = () => (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Key className="w-5 h-5" />
          Password
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Current Password</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"}
                className="w-full p-2 rounded bg-gray-700 text-white pr-10" 
                value={currentPassword} 
                onChange={e => setCurrentPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">New Password</label>
            <div className="relative">
              <input 
                type={showNewPassword ? "text" : "password"}
                className="w-full p-2 rounded bg-gray-700 text-white pr-10" 
                value={newPassword} 
                onChange={e => setNewPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Confirm New Password</label>
            <div className="relative">
              <input 
                type={showConfirmPassword ? "text" : "password"}
                className="w-full p-2 rounded bg-gray-700 text-white pr-10" 
                value={confirmPassword} 
                onChange={e => setConfirmPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          
          <button 
            onClick={changePassword}
            className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded text-white"
          >
            Change Password
          </button>
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Shield className="w-5 h-5" />
          Two-Factor Authentication
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Enable Two-Factor Authentication</p>
              <p className="text-sm text-gray-400">Add an extra layer of security to your account</p>
            </div>
            <button
              onClick={() => setTwoFactorEnabled(!twoFactorEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                twoFactorEnabled ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  twoFactorEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          
          {twoFactorEnabled && (
            <div className="p-3 bg-blue-900 bg-opacity-30 rounded">
              <p className="text-sm text-blue-300">Two-factor authentication is enabled. You'll be asked to enter a code when you sign in from a new device.</p>
            </div>
          )}
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Globe className="w-5 h-5" />
          Active Sessions
        </h3>
        
        <div className="space-y-3">
          {activeSessions.map(session => (
            <div key={session.id} className="flex items-center justify-between p-3 bg-gray-700 rounded">
              <div>
                <p className="font-medium">{session.device}</p>
                <p className="text-sm text-gray-400">{session.location} • {session.time}</p>
              </div>
              <button 
                onClick={() => revokeSession(session.id)}
                className="text-red-400 hover:text-red-300 text-sm"
              >
                Revoke
              </button>
            </div>
          ))}
        </div>
        
        <button className="mt-4 text-blue-400 hover:text-blue-300 text-sm">
          Sign out of all other sessions
        </button>
      </div>
    </div>
  );

  const renderNotificationsSection = () => (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Bell className="w-5 h-5" />
          Notification Preferences
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Push Notifications</p>
              <p className="text-sm text-gray-400">Receive notifications on your device</p>
            </div>
            <button
              onClick={() => setNotifEnabled(!notifEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                notifEnabled ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  notifEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Email Notifications</p>
              <p className="text-sm text-gray-400">Receive notifications via email</p>
            </div>
            <button
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors bg-blue-600`}
            >
              <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6" />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Message Notifications</p>
              <p className="text-sm text-gray-400">Get notified when you receive a message</p>
            </div>
            <button
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors bg-blue-600`}
            >
              <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6" />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Follow Notifications</p>
              <p className="text-sm text-gray-400">Get notified when someone follows you</p>
            </div>
            <button
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors bg-blue-600`}
            >
              <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6" />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Comment Notifications</p>
              <p className="text-sm text-gray-400">Get notified when someone comments on your posts</p>
            </div>
            <button
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors bg-blue-600`}
            >
              <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6" />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Mention Notifications</p>
              <p className="text-sm text-gray-400">Get notified when someone mentions you</p>
            </div>
            <button
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors bg-blue-600`}
            >
              <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6" />
            </button>
          </div>
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          Message Settings
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium flex items-center gap-2">
                <Type className="w-4 h-4" />
                Typing Indicators
              </p>
              <p className="text-sm text-gray-400">Show when someone is typing a message</p>
            </div>
            <button
              onClick={() => setTypingIndicatorsEnabled(!typingIndicatorsEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                typingIndicatorsEnabled ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  typingIndicatorsEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium flex items-center gap-2">
                <Eye className="w-4 h-4" />
                Read Receipts
              </p>
              <p className="text-sm text-gray-400">Let others know when you've read their messages</p>
            </div>
            <button
              onClick={() => setReadReceiptsEnabled(!readReceiptsEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                readReceiptsEnabled ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  readReceiptsEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium flex items-center gap-2">
                <Bell className="w-4 h-4" />
                Message Previews
              </p>
              <p className="text-sm text-gray-400">Show message content in notifications</p>
            </div>
            <button
              onClick={() => setMessagePreviewsEnabled(!messagePreviewsEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                messagePreviewsEnabled ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  messagePreviewsEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          
          {typingIndicatorsEnabled && (
            <div className="p-3 bg-blue-900 bg-opacity-30 rounded">
              <p className="text-sm text-blue-300">
                When enabled, you'll see typing indicators (like "typing...") when someone is composing a message, and others will see when you're typing. This feature works similarly to Snapchat and other messaging apps.
              </p>
            </div>
          )}
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Volume2 className="w-5 h-5" />
          Sound Settings
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">In-App Sounds</p>
              <p className="text-sm text-gray-400">Play sounds for notifications and interactions</p>
            </div>
            <button
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors bg-blue-600`}
            >
              <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6" />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Video Sound</p>
              <p className="text-sm text-gray-400">Autoplay sound for videos</p>
            </div>
            <button
              onClick={() => setAutoplayVideos(!autoplayVideos)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                autoplayVideos ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  autoplayVideos ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderAppearanceSection = () => (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Palette className="w-5 h-5" />
          Theme
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Theme Selection</label>
            <select 
              className="w-full p-2 rounded bg-gray-700 text-white" 
              value={theme} 
              onChange={e => changeTheme(e.target.value)}
            >
              <option value="system">System Default</option>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="blue">Blue</option>
              <option value="green">Green</option>
              <option value="yellow">Yellow</option>
              <option value="red">Red</option>
              <option value="purple">Purple</option>
              <option value="black">Blackout</option>
            </select>
          </div>
          
          <div className="grid grid-cols-3 gap-3">
            <button 
              onClick={() => changeTheme("light")}
              className={`p-3 rounded border ${theme === "light" ? "border-blue-500 bg-gray-700" : "border-gray-600 bg-gray-800"} flex flex-col items-center gap-2`}
            >
              <Sun className="w-6 h-6" />
              <span className="text-sm">Light</span>
            </button>
            
            <button 
              onClick={() => changeTheme("dark")}
              className={`p-3 rounded border ${theme === "dark" ? "border-blue-500 bg-gray-700" : "border-gray-600 bg-gray-800"} flex flex-col items-center gap-2`}
            >
              <Moon className="w-6 h-6" />
              <span className="text-sm">Dark</span>
            </button>
            
            <button 
              onClick={() => changeTheme("system")}
              className={`p-3 rounded border ${theme === "system" ? "border-blue-500 bg-gray-700" : "border-gray-600 bg-gray-800"} flex flex-col items-center gap-2`}
            >
              <Settings className="w-6 h-6" />
              <span className="text-sm">System</span>
            </button>
          </div>
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Image className="w-5 h-5" />
          Display
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Font Size</label>
            <select className="w-full p-2 rounded bg-gray-700 text-white">
              <option>Small</option>
              <option selected>Medium</option>
              <option>Large</option>
              <option>Extra Large</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Content Density</label>
            <select className="w-full p-2 rounded bg-gray-700 text-white">
              <option>Compact</option>
              <option selected>Comfortable</option>
              <option>Spacious</option>
            </select>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Reduced Motion</p>
              <p className="text-sm text-gray-400">Minimize animations and transitions</p>
            </div>
            <button
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors bg-gray-600`}
            >
              <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-1" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderDataSection = () => (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Image className="w-5 h-5" />
          Data & Storage
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Data Sharing</p>
              <p className="text-sm text-gray-400">Share your data with third parties for analytics</p>
            </div>
            <button
              onClick={() => setDataSharing(!dataSharing)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                dataSharing ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  dataSharing ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Personalized Ads</p>
              <p className="text-sm text-gray-400">Show ads based on your interests</p>
            </div>
            <button
              onClick={() => setPersonalizedAds(!personalizedAds)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                personalizedAds ? "bg-blue-600" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  personalizedAds ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Storage Usage</p>
              <p className="text-sm text-gray-400">2.4 GB of 15 GB used</p>
            </div>
            <button className="text-blue-400 hover:text-blue-300 text-sm">
              Manage
            </button>
          </div>
          
          <button 
            onClick={requestDataDownload}
            disabled={dataDownloadRequested}
            className={`w-full py-2 rounded text-white ${
              dataDownloadRequested 
                ? "bg-gray-600 cursor-not-allowed" 
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {dataDownloadRequested ? "Download Requested" : "Request Data Download"}
          </button>
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Trash2 className="w-5 h-5" />
          Account Management
        </h3>
        
        <div className="space-y-4">
          <button 
            onClick={deleteAccount}
            className="w-full bg-red-600 hover:bg-red-700 py-2 rounded text-white flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Delete Account
          </button>
          
          <p className="text-sm text-gray-400 text-center">
            Deleting your account is permanent and cannot be undone.
          </p>
        </div>
      </div>
    </div>
  );

  const renderHelpSection = () => (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <HelpCircle className="w-5 h-5" />
          Help & Support
        </h3>
        
        <div className="space-y-4">
          <button className="w-full p-3 bg-gray-700 hover:bg-gray-600 rounded text-left flex items-center justify-between">
            <span>Help Center</span>
            <ChevronRight className="w-4 h-4" />
          </button>
          
          <button className="w-full p-3 bg-gray-700 hover:bg-gray-600 rounded text-left flex items-center justify-between">
            <span>Report a Problem</span>
            <ChevronRight className="w-4 h-4" />
          </button>
          
          <button className="w-full p-3 bg-gray-700 hover:bg-gray-600 rounded text-left flex items-center justify-between">
            <span>Terms of Service</span>
            <ChevronRight className="w-4 h-4" />
          </button>
          
          <button className="w-full p-3 bg-gray-700 hover:bg-gray-600 rounded text-left flex items-center justify-between">
            <span>Privacy Policy</span>
            <ChevronRight className="w-4 h-4" />
          </button>
          
          <button className="w-full p-3 bg-gray-700 hover:bg-gray-600 rounded text-left flex items-center justify-between">
            <span>Cookie Policy</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4">Contact Us</h3>
        
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-gray-400" />
            <span>support@mintza.com</span>
          </div>
          
          <div className="flex items-center gap-3">
            <Phone className="w-5 h-5 text-gray-400" />
            <span>1-800-MINTZA</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderAboutSection = () => (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4">About MintZa</h3>
        
        <div className="space-y-4">
          <div>
            <p className="font-medium mb-2">Version</p>
            <p className="text-gray-400">2.1.0</p>
          </div>
          
          <div>
            <p className="font-medium mb-2">Release Date</p>
            <p className="text-gray-400">June 15, 2023</p>
          </div>
          
          <div>
            <p className="font-medium mb-2">Description</p>
            <p className="text-gray-400">MintZa is a social media platform that connects creators, musicians, and their fans. Share your content, discover new artists, and build your community.</p>
          </div>
          
          <div className="flex gap-3 pt-2">
            <button className="text-blue-400 hover:text-blue-300">Website</button>
            <button className="text-blue-400 hover:text-blue-300">Blog</button>
            <button className="text-blue-400 hover:text-blue-300">Developers</button>
            <button className="text-blue-400 hover:text-blue-300">Careers</button>
          </div>
        </div>
      </div>
      
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold mb-4">Legal</h3>
        
        <div className="space-y-3">
          <button className="w-full p-3 bg-gray-700 hover:bg-gray-600 rounded text-left flex items-center justify-between">
            <span>Terms of Service</span>
            <ChevronRight className="w-4 h-4" />
          </button>
          
          <button className="w-full p-3 bg-gray-700 hover:bg-gray-600 rounded text-left flex items-center justify-between">
            <span>Privacy Policy</span>
            <ChevronRight className="w-4 h-4" />
          </button>
          
          <button className="w-full p-3 bg-gray-700 hover:bg-gray-600 rounded text-left flex items-center justify-between">
            <span>Cookie Policy</span>
            <ChevronRight className="w-4 h-4" />
          </button>
          
          <button className="w-full p-3 bg-gray-700 hover:bg-gray-600 rounded text-left flex items-center justify-between">
            <span>License</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const renderActiveSection = () => {
    switch (activeSection) {
      case "account":
        return renderAccountSection();
      case "privacy":
        return renderPrivacySection();
      case "security":
        return renderSecuritySection();
      case "notifications":
        return renderNotificationsSection();
      case "appearance":
        return renderAppearanceSection();
      case "data":
        return renderDataSection();
      case "help":
        return renderHelpSection();
      case "about":
        return renderAboutSection();
      default:
        return renderAccountSection();
    }
  };

  if (!user) return (
    <div className="flex justify-center items-center h-screen bg-black">
      <div className="text-white text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p>Loading...</p>
      </div>
    </div>
  );

  return (
    <>
      <div id="particles-js" className="fixed inset-0 -z-10"></div>

      {notifMessage && (
        <div className={`fixed bottom-5 right-5 px-4 py-2 rounded text-white shadow-lg ${
          notifMessage.type === "error" ? "bg-red-600" : 
          notifMessage.type === "success" ? "bg-green-600" : "bg-blue-600"
        }`}>
          {notifMessage.message}
        </div>
      )}

      <div className="flex h-screen">
        {/* Sidebar */}
        <div className="w-64 bg-gray-900 border-r border-gray-800">
          <div className="p-6">
            <h2 className="text-2xl font-bold mb-6">Settings</h2>
            
            <nav className="space-y-1">
              {menuItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                    activeSection === item.id 
                      ? "bg-gray-800 text-white" 
                      : "text-gray-400 hover:bg-gray-800 hover:text-white"
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span>{item.label}</span>
                  {activeSection === item.id && (
                    <ChevronRight className="w-4 h-4 ml-auto" />
                  )}
                </button>
              ))}
            </nav>
            
            <div className="mt-8 pt-8 border-t border-gray-800">
              <button 
                onClick={() => navigate("/")}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span>Back to Profile</span>
              </button>
            </div>
          </div>
        </div>
        
        {/* Main Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto p-6">
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-3xl font-bold capitalize">{activeSection}</h1>
              <button 
                onClick={saveSettings}
                className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded text-white flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                Save Changes
              </button>
            </div>
            
            {renderActiveSection()}
          </div>
        </div>
      </div>
    </>
  );
}
