
import { BACKEND } from "../utils/api";
import "./Settings.css";

import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";

import {
  User, Shield, SlidersHorizontal, Bell, HelpCircle,
  Info, Music, Video, Eye, Lock, Trash2, Download,
  LogOut, ChevronRight, Moon, Palette, Volume2,
  Repeat, Headphones, MessageCircle, Heart, Users,
  Mail, Smartphone, Clock, ShieldCheck, Sparkles,
  Camera, KeyRound, AlertTriangle, Check, ExternalLink,
  Upload, Play, Globe, Accessibility, FileText, X,
  RefreshCw
} from "lucide-react";

// ============================================
// API CONFIGURATION - CREATE REACT APP
// ============================================

const api = axios.create({
  baseURL: BACKEND,
  headers: {
    "Content-Type": "application/json"
  }
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem("mintza_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// ============================================
// DEFAULT SETTINGS
// ============================================

const DEFAULT_SETTINGS = {
  theme: "dark",
  language: "English",
  isCreator: false,

  preferences: {
    musicAutoplay: true,
    audioQuality: "high",
    crossfade: false,
    normalizeAudio: true,
    repeatMode: "off",

    videoAutoplay: true,
    videoQuality: "auto",
    captions: true,
    highQualityUpload: true,
    dataSaver: false,

    pushNotifications: true,
    emailNotifications: true,
    pushLikes: true,
    pushComments: true,
    pushFollows: true,
    pushMessages: true,

    reducedMotion: false,
    screenTimeReminders: false,
    quietMode: false
  }
};

// ============================================
// TABS
// ============================================

const TABS = [
  { id: "account", label: "Account", icon: User },
  { id: "privacy", label: "Privacy", icon: Shield },
  { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "support", label: "Support", icon: HelpCircle },
  { id: "about", label: "About MintZa", icon: Info }
];

// ============================================
// REUSABLE COMPONENTS
// ============================================

function GlassCard({ children, className = "" }) {
  return (
    <section className={`settings-card ${className}`}>
      {children}
    </section>
  );
}

function SectionTitle({ children }) {
  return (
    <h3 className="settings-section-title">
      {children}
    </h3>
  );
}

function SettingRow({
  icon: Icon,
  title,
  description,
  children,
  danger = false
}) {
  return (
    <div className={`settings-row ${danger ? "settings-danger" : ""}`}>
      <div className="settings-row-left">
        {Icon && (
          <div className="settings-row-icon">
            <Icon size={19} />
          </div>
        )}

        <div className="settings-row-text">
          <span className="settings-row-label">{title}</span>

          {description && (
            <span className="settings-row-sublabel">
              {description}
            </span>
          )}
        </div>
      </div>

      <div className="settings-row-control">
        {children}
      </div>
    </div>
  );
}

function Toggle({ checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`settings-toggle ${checked ? "active" : ""}`}
    >
      <span />
    </button>
  );
}

function SelectControl({ value, onChange, options }) {
  return (
    <select
      className="settings-select"
      value={value}
      onChange={e => onChange(e.target.value)}
    >
      {options.map(option => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function ActionButton({
  children,
  onClick,
  variant = "primary",
  icon: Icon,
  disabled = false
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`settings-btn settings-btn-${variant}`}
    >
      {Icon && <Icon size={17} />}
      {children}
    </button>
  );
}

// ============================================
// MAIN SETTINGS COMPONENT
// ============================================

export default function SettingsAndPrivacy() {
  const [activeTab, setActiveTab] = useState("account");

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [profile, setProfile] = useState({});

  const [hiddenWords, setHiddenWords] = useState([]);
  const [blockedUsers, setBlockedUsers] = useState([]);

  const [newWord, setNewWord] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [toast, setToast] = useState("");
  const [toastError, setToastError] = useState(false);

  // ============================================
  // TOAST
  // ============================================

  const showToast = useCallback((message, error = false) => {
    setToast(message);
    setToastError(error);

    window.setTimeout(() => {
      setToast("");
    }, 3000);
  }, []);

  // ============================================
  // FETCH SETTINGS AND PROFILE
  // ============================================

  const fetchSettings = useCallback(async () => {
    setLoading(true);

    try {
      const [settingsRes, profileRes] = await Promise.all([
        api.get("/api/settings"),
        api.get("/api/users/me")
      ]);

      const serverSettings =
        settingsRes.data?.settings || settingsRes.data || {};

      const serverProfile =
        profileRes.data?.user || profileRes.data || {};

      setSettings({
        ...DEFAULT_SETTINGS,
        ...serverSettings,

        preferences: {
          ...DEFAULT_SETTINGS.preferences,
          ...(serverSettings.preferences || {})
        }
      });

      setProfile(serverProfile);

    } catch (error) {
      console.error("Settings loading error:", error);

      showToast(
        "Could not load all settings. Showing defaults.",
        true
      );

    } finally {
      setLoading(false);
    }
  }, [showToast]);

  // ============================================
  // FETCH PRIVACY LISTS
  // ============================================

  const fetchPrivacyLists = useCallback(async () => {
    try {
      const [wordsRes, blockedRes] = await Promise.all([
        api.get("/api/settings/hidden-words"),
        api.get("/api/settings/blocked-users")
      ]);

      setHiddenWords(
        wordsRes.data?.words ||
        wordsRes.data?.hiddenWords ||
        []
      );

      setBlockedUsers(
        blockedRes.data?.users ||
        blockedRes.data?.blockedUsers ||
        []
      );

    } catch (error) {
      console.error("Privacy lists error:", error);
    }
  }, []);

  // ============================================
  // INITIAL LOAD
  // ============================================

  useEffect(() => {
    fetchSettings();
    fetchPrivacyLists();
  }, [fetchSettings, fetchPrivacyLists]);

  // ============================================
  // UPDATE PREFERENCES
  // ============================================

  const updatePreference = async (key, value) => {
    const previous = settings.preferences[key];

    setSettings(current => ({
      ...current,

      preferences: {
        ...current.preferences,
        [key]: value
      }
    }));

    setSaving(true);

    try {
      await api.patch("/api/settings/preferences", {
        [key]: value
      });

    } catch (error) {
      setSettings(current => ({
        ...current,

        preferences: {
          ...current.preferences,
          [key]: previous
        }
      }));

      showToast("Could not save preference.", true);

    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // UPDATE THEME
  // ============================================

  const updateTheme = async theme => {
    const previous = settings.theme;

    setSettings(current => ({
      ...current,
      theme
    }));

    try {
      await api.patch("/api/settings", { theme });

      document.documentElement.dataset.theme = theme;

      showToast("Theme updated");

    } catch (error) {
      setSettings(current => ({
        ...current,
        theme: previous
      }));

      showToast("Could not save theme.", true);
    }
  };

  // ============================================
  // PRIVACY SETTINGS
  // ============================================

  const updatePrivacySetting = async (key, value) => {
    const previous = settings[key];

    setSettings(current => ({
      ...current,
      [key]: value
    }));

    try {
      await api.patch("/api/settings", {
        [key]: value
      });

    } catch (error) {
      setSettings(current => ({
        ...current,
        [key]: previous
      }));

      showToast("Could not save privacy setting.", true);
    }
  };

  // ============================================
  // HIDDEN WORDS
  // ============================================

  const addHiddenWord = async () => {
    const word = newWord.trim();

    if (!word) return;

    try {
      await api.post("/api/settings/hidden-words", {
        word
      });

      setHiddenWords(current => [...current, word]);
      setNewWord("");

      showToast("Hidden word added");

    } catch (error) {
      showToast("Could not add hidden word.", true);
    }
  };

  const removeHiddenWord = async word => {
    try {
      await api.delete(
        `/api/settings/hidden-words/${encodeURIComponent(word)}`
      );

      setHiddenWords(current =>
        current.filter(item => item !== word)
      );

      showToast("Hidden word removed");

    } catch (error) {
      showToast("Could not remove hidden word.", true);
    }
  };

  const clearHiddenWords = async () => {
    if (!window.confirm("Remove all hidden words?")) return;

    try {
      await Promise.all(
        hiddenWords.map(word =>
          api.delete(
            `/api/settings/hidden-words/${encodeURIComponent(word)}`
          )
        )
      );

      setHiddenWords([]);

      showToast("All hidden words removed");

    } catch (error) {
      showToast("Some words could not be removed.", true);
      fetchPrivacyLists();
    }
  };

  // ============================================
  // BLOCKED USERS
  // ============================================

  const unblockUser = async user => {
    const id = user._id || user.id;

    if (!id) return;

    try {
      await api.delete(
        `/api/settings/blocked-users/${id}`
      );

      setBlockedUsers(current =>
        current.filter(item =>
          (item._id || item.id) !== id
        )
      );

      showToast("User unblocked");

    } catch (error) {
      showToast("Could not unblock user.", true);
    }
  };

  // ============================================
  // DOWNLOAD ACCOUNT DATA
  // ============================================

  const downloadData = async () => {
    try {
      const response = await api.get(
        "/api/settings/download-data",
        {
          responseType: "blob"
        }
      );

      const url = window.URL.createObjectURL(response.data);

      const link = document.createElement("a");

      link.href = url;
      link.download = "mintza-account-data.json";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      showToast("Your data download has started");

    } catch (error) {
      showToast("Could not download account data.", true);
    }
  };

  // ============================================
  // LOGOUT
  // ============================================

  const logout = () => {
    if (!window.confirm("Are you sure you want to log out?")) {
      return;
    }

    localStorage.removeItem("mintza_token");

    window.location.href = "/login";
  };

  // ============================================
  // CREATOR APPLICATION
  // ============================================

  const apply = type => {
    window.location.href = `/verify?type=${type}`;
  };

  const pref = settings.preferences;

  // ============================================
  // ACCOUNT TAB
  // ============================================

  const renderAccount = () => (
    <>
      <SectionTitle>Account information</SectionTitle>

      <GlassCard>
        <SettingRow
          icon={User}
          title="Username"
          description={profile.username || "Your MintZa username"}
        >
          <span>{profile.username || "—"}</span>
        </SettingRow>

        <SettingRow
          icon={Mail}
          title="Email address"
          description="Your registered email"
        >
          <span>{profile.email || "—"}</span>
        </SettingRow>

        <SettingRow icon={Camera} title="Profile">
          <ActionButton
            onClick={() => window.location.href = "/edit-profile"}
            icon={ExternalLink}
          >
            Edit profile
          </ActionButton>
        </SettingRow>
      </GlassCard>

      <SectionTitle>Security</SectionTitle>

      <GlassCard>
        <SettingRow
          icon={KeyRound}
          title="Password"
          description="Keep your account secure"
        >
          <ActionButton
            onClick={() => window.location.href = "/change-password"}
            variant="secondary"
          >
            Change
          </ActionButton>
        </SettingRow>

        <SettingRow
          icon={ShieldCheck}
          title="Login activity"
          description="Review your account sessions"
        >
          <ActionButton
            onClick={() => window.location.href = "/login-activity"}
            variant="secondary"
          >
            View
          </ActionButton>
        </SettingRow>
      </GlassCard>

      <SectionTitle>Creator community</SectionTitle>

      <GlassCard>
        <div className="settings-feature-intro">
          <Sparkles size={25} />

          <div>
            <strong>Join the MintZa Creator Community</strong>
            <p>
              Grow your audience and share your creativity with MintZa.
            </p>
          </div>
        </div>

        <div className="settings-application-buttons">
          <ActionButton
            onClick={() => apply("creator")}
            icon={Video}
          >
            Apply as a Content Creator
          </ActionButton>

          <ActionButton
            onClick={() => apply("musician")}
            icon={Music}
            variant="secondary"
          >
            Apply as a Musician
          </ActionButton>
        </div>

        {settings.isCreator && (
          <ActionButton
            onClick={() => window.location.href = "/creator-dashboard"}
            icon={ExternalLink}
          >
            Open Creator Dashboard
          </ActionButton>
        )}
      </GlassCard>

      <SectionTitle>Account actions</SectionTitle>

      <GlassCard>
        <SettingRow
          icon={Download}
          title="Download your data"
          description="Get a copy of your MintZa data"
        >
          <ActionButton
            onClick={downloadData}
            variant="secondary"
          >
            Download
          </ActionButton>
        </SettingRow>

        <SettingRow
          icon={LogOut}
          title="Log out"
          description="Sign out of this device"
        >
          <ActionButton
            onClick={logout}
            variant="danger"
            icon={LogOut}
          >
            Log out
          </ActionButton>
        </SettingRow>
      </GlassCard>
    </>
  );

  // ============================================
  // PRIVACY TAB
  // ============================================

  const renderPrivacy = () => (
    <>
      <SectionTitle>Privacy controls</SectionTitle>

      <GlassCard>
        <SettingRow
          icon={Lock}
          title="Private account"
          description="Only approved followers can see your private content"
        >
          <Toggle
            checked={!!settings.privateAccount}
            onChange={value =>
              updatePrivacySetting("privateAccount", value)
            }
          />
        </SettingRow>

        <SettingRow
          icon={Eye}
          title="Activity status"
          description="Allow others to see when you are active"
        >
          <Toggle
            checked={settings.showActivity !== false}
            onChange={value =>
              updatePrivacySetting("showActivity", value)
            }
          />
        </SettingRow>

        <SettingRow
          icon={MessageCircle}
          title="Allow message requests"
          description="Let people send you message requests"
        >
          <Toggle
            checked={settings.allowMessageRequests !== false}
            onChange={value =>
              updatePrivacySetting("allowMessageRequests", value)
            }
          />
        </SettingRow>
      </GlassCard>

      <SectionTitle>Blocked accounts</SectionTitle>

      <GlassCard>
        {blockedUsers.length === 0 ? (
          <p className="settings-empty">
            You haven't blocked anyone.
          </p>
        ) : (
          blockedUsers.map(user => (
            <SettingRow
              key={user._id || user.id}
              icon={User}
              title={user.username || user.name || "User"}
            >
              <ActionButton
                variant="secondary"
                onClick={() => unblockUser(user)}
              >
                Unblock
              </ActionButton>
            </SettingRow>
          ))
        )}
      </GlassCard>

      <SectionTitle>Hidden words</SectionTitle>

      <GlassCard>
        <p className="settings-help">
          Hide posts and comments containing words you choose.
        </p>

        <div className="settings-input-row">
          <input
            value={newWord}
            onChange={e => setNewWord(e.target.value)}
            onKeyDown={e =>
              e.key === "Enter" && addHiddenWord()
            }
            placeholder="Enter a word or phrase"
          />

          <ActionButton onClick={addHiddenWord}>
            Add
          </ActionButton>
        </div>

        {hiddenWords.length === 0 ? (
          <p className="settings-empty">
            No hidden words yet.
          </p>
        ) : (
          <div className="settings-chip-list">
            {hiddenWords.map(word => (
              <span className="settings-chip" key={word}>
                {word}

                <button
                  type="button"
                  onClick={() => removeHiddenWord(word)}
                  aria-label={`Remove ${word}`}
                >
                  <X size={14} />
                </button>
              </span>
            ))}
          </div>
        )}

        {hiddenWords.length > 0 && (
          <ActionButton
            onClick={clearHiddenWords}
            variant="danger"
            icon={Trash2}
          >
            Clear all hidden words
          </ActionButton>
        )}
      </GlassCard>

      <SectionTitle>Data and privacy</SectionTitle>

      <GlassCard>
        <SettingRow
          icon={Download}
          title="Download your information"
          description="Request a copy of your account data"
        >
          <ActionButton
            onClick={downloadData}
            variant="secondary"
          >
            Download
          </ActionButton>
        </SettingRow>

        <SettingRow
          icon={Trash2}
          title="Delete account"
          description="Permanently request account deletion"
          danger
        >
          <ActionButton
            variant="danger"
            onClick={() => {
              if (window.confirm("Continue to account deletion?")) {
                window.location.href = "/delete-account";
              }
            }}
          >
            Continue
          </ActionButton>
        </SettingRow>
      </GlassCard>
    </>
  );

  // ============================================
  // PREFERENCES TAB
  // ============================================

  const renderPreferences = () => (
    <>
      <SectionTitle>Appearance and accessibility</SectionTitle>

      <GlassCard>
        <SettingRow
          icon={Palette}
          title="App theme"
          description="Choose your MintZa appearance"
        >
          <SelectControl
            value={settings.theme || "dark"}
            onChange={updateTheme}
            options={[
              { value: "dark", label: "Dark" },
              { value: "light", label: "Light" },
              { value: "ocean", label: "Ocean" },
              { value: "purple", label: "Purple" },
              { value: "sunset", label: "Sunset" },
              { value: "system", label: "System" }
            ]}
          />
        </SettingRow>

        <SettingRow icon={Globe} title="Language">
          <SelectControl
            value={pref.language || settings.language || "English"}
            onChange={value => updatePreference("language", value)}
            options={[
              { value: "English", label: "English" },
              { value: "Spanish", label: "Spanish" },
              { value: "French", label: "French" },
              { value: "German", label: "German" },
              { value: "Portuguese", label: "Portuguese" }
            ]}
          />
        </SettingRow>

        <SettingRow
          icon={Accessibility}
          title="Reduce motion"
          description="Reduce animations and movement"
        >
          <Toggle
            checked={!!pref.reducedMotion}
            onChange={v => updatePreference("reducedMotion", v)}
          />
        </SettingRow>
      </GlassCard>

      <SectionTitle>Music and audio</SectionTitle>

      <GlassCard>
        <SettingRow
          icon={Play}
          title="Music autoplay"
          description="Automatically play the next track"
        >
          <Toggle
            checked={!!pref.musicAutoplay}
            onChange={v => updatePreference("musicAutoplay", v)}
          />
        </SettingRow>

        <SettingRow icon={Headphones} title="Audio quality">
          <SelectControl
            value={pref.audioQuality || "high"}
            onChange={v => updatePreference("audioQuality", v)}
            options={[
              { value: "low", label: "Low" },
              { value: "normal", label: "Normal" },
              { value: "high", label: "High" },
              { value: "lossless", label: "Lossless" }
            ]}
          />
        </SettingRow>

        <SettingRow
          icon={Volume2}
          title="Crossfade"
          description="Blend the end of one track into the next"
        >
          <Toggle
            checked={!!pref.crossfade}
            onChange={v => updatePreference("crossfade", v)}
          />
        </SettingRow>

        <SettingRow
          icon={Volume2}
          title="Volume normalisation"
          description="Keep volume levels consistent"
        >
          <Toggle
            checked={!!pref.normalizeAudio}
            onChange={v => updatePreference("normalizeAudio", v)}
          />
        </SettingRow>

        <SettingRow icon={Repeat} title="Repeat mode">
          <SelectControl
            value={pref.repeatMode || "off"}
            onChange={v => updatePreference("repeatMode", v)}
            options={[
              { value: "off", label: "Off" },
              { value: "all", label: "Repeat all" },
              { value: "one", label: "Repeat one" }
            ]}
          />
        </SettingRow>
      </GlassCard>

      <SectionTitle>Video preferences</SectionTitle>

      <GlassCard>
        <SettingRow
          icon={Video}
          title="Video autoplay"
          description="Automatically play videos in your feed"
        >
          <Toggle
            checked={!!pref.videoAutoplay}
            onChange={v => updatePreference("videoAutoplay", v)}
          />
        </SettingRow>

        <SettingRow icon={Video} title="Video quality">
          <SelectControl
            value={pref.videoQuality || "auto"}
            onChange={v => updatePreference("videoQuality", v)}
            options={[
              { value: "auto", label: "Automatic" },
              { value: "480p", label: "480p" },
              { value: "720p", label: "720p HD" },
              { value: "1080p", label: "1080p Full HD" }
            ]}
          />
        </SettingRow>

        <SettingRow
          icon={FileText}
          title="Captions"
          description="Show captions when available"
        >
          <Toggle
            checked={!!pref.captions}
            onChange={v => updatePreference("captions", v)}
          />
        </SettingRow>

        <SettingRow
          icon={Upload}
          title="High-quality uploads"
          description="Upload media at higher quality"
        >
          <Toggle
            checked={!!pref.highQualityUpload}
            onChange={v => updatePreference("highQualityUpload", v)}
          />
        </SettingRow>

        <SettingRow
          icon={Smartphone}
          title="Data saver"
          description="Reduce mobile data usage"
        >
          <Toggle
            checked={!!pref.dataSaver}
            onChange={v => updatePreference("dataSaver", v)}
          />
        </SettingRow>
      </GlassCard>

      <SectionTitle>Wellbeing</SectionTitle>

      <GlassCard>
        <SettingRow
          icon={Clock}
          title="Screen-time reminders"
          description="Enable reminders to take a break"
        >
          <Toggle
            checked={!!pref.screenTimeReminders}
            onChange={v => updatePreference("screenTimeReminders", v)}
          />
        </SettingRow>

        <SettingRow
          icon={Moon}
          title="Quiet mode"
          description="Reduce interruptions during your downtime"
        >
          <Toggle
            checked={!!pref.quietMode}
            onChange={v => updatePreference("quietMode", v)}
          />
        </SettingRow>
      </GlassCard>
    </>
  );

  // ============================================
  // NOTIFICATIONS TAB
  // ============================================

  const renderNotifications = () => (
    <>
      <SectionTitle>Notification settings</SectionTitle>

      <GlassCard>
        <SettingRow
          icon={Bell}
          title="Push notifications"
          description="Master control for push notifications"
        >
          <Toggle
            checked={!!pref.pushNotifications}
            onChange={v => updatePreference("pushNotifications", v)}
          />
        </SettingRow>

        <SettingRow
          icon={Heart}
          title="Likes"
          description="When someone likes your content"
        >
          <Toggle
            disabled={!pref.pushNotifications}
            checked={!!pref.pushLikes}
            onChange={v => updatePreference("pushLikes", v)}
          />
        </SettingRow>

        <SettingRow
          icon={MessageCircle}
          title="Comments"
          description="When someone comments on your content"
        >
          <Toggle
            disabled={!pref.pushNotifications}
            checked={!!pref.pushComments}
            onChange={v => updatePreference("pushComments", v)}
          />
        </SettingRow>

        <SettingRow
          icon={Users}
          title="New followers"
          description="When someone follows you"
        >
          <Toggle
            disabled={!pref.pushNotifications}
            checked={!!pref.pushFollows}
            onChange={v => updatePreference("pushFollows", v)}
          />
        </SettingRow>

        <SettingRow
          icon={Mail}
          title="Messages"
          description="When you receive a new message"
        >
          <Toggle
            disabled={!pref.pushNotifications}
            checked={!!pref.pushMessages}
            onChange={v => updatePreference("pushMessages", v)}
          />
        </SettingRow>

        <SettingRow
          icon={Mail}
          title="Email notifications"
          description="Receive updates by email"
        >
          <Toggle
            checked={!!pref.emailNotifications}
            onChange={v => updatePreference("emailNotifications", v)}
          />
        </SettingRow>
      </GlassCard>
    </>
  );

  // ============================================
  // SUPPORT TAB
  // ============================================

  const renderSupport = () => (
    <>
      <SectionTitle>Help and support</SectionTitle>

      <GlassCard>
        <SettingRow
          icon={HelpCircle}
          title="Help centre"
          description="Find answers to common questions"
        >
          <ActionButton
            onClick={() => window.location.href = "/help"}
            icon={ExternalLink}
            variant="secondary"
          >
            Open
          </ActionButton>
        </SettingRow>

        <SettingRow
          icon={MessageCircle}
          title="Contact support"
          description="Get help from the MintZa team"
        >
          <ActionButton
            onClick={() => window.location.href = "/contact"}
            variant="secondary"
          >
            Contact
          </ActionButton>
        </SettingRow>

        <SettingRow
          icon={AlertTriangle}
          title="Report a problem"
          description="Tell us about a bug or issue"
        >
          <ActionButton
            onClick={() => window.location.href = "/report"}
            variant="secondary"
          >
            Report
          </ActionButton>
        </SettingRow>

        <SettingRow
          icon={FileText}
          title="Send feedback"
          description="Help us improve MintZa"
        >
          <ActionButton
            onClick={() => window.location.href = "/feedback"}
            variant="secondary"
          >
            Feedback
          </ActionButton>
        </SettingRow>
      </GlassCard>
    </>
  );

  // ============================================
  // ABOUT TAB
  // ============================================

  const renderAbout = () => (
    <>
      <SectionTitle>About MintZa</SectionTitle>

      <GlassCard>
        <div className="settings-about">
          <div className="settings-logo">M</div>

          <h2>MintZa</h2>

          <p>Music. Creativity. Community.</p>

          <span>Version 1.0.0</span>
        </div>

        <SettingRow icon={FileText} title="Terms of service">
          <ActionButton
            onClick={() => window.location.href = "/terms"}
            variant="secondary"
          >
            View
          </ActionButton>
        </SettingRow>

        <SettingRow icon={Shield} title="Privacy policy">
          <ActionButton
            onClick={() => window.location.href = "/privacy-policy"}
            variant="secondary"
          >
            View
          </ActionButton>
        </SettingRow>

        <SettingRow
          icon={Info}
          title="Licences and acknowledgements"
        >
          <ActionButton
            onClick={() => window.location.href = "/licenses"}
            variant="secondary"
          >
            View
          </ActionButton>
        </SettingRow>
      </GlassCard>
    </>
  );

  // ============================================
  // TAB ROUTER
  // ============================================

  const renderTab = () => {
    switch (activeTab) {
      case "account":
        return renderAccount();

      case "privacy":
        return renderPrivacy();

      case "preferences":
        return renderPreferences();

      case "notifications":
        return renderNotifications();

      case "support":
        return renderSupport();

      case "about":
        return renderAbout();

      default:
        return renderAccount();
    }
  };

  // ============================================
  // LOADING SCREEN
  // ============================================

  if (loading) {
    return (
      <div className="settings-loading">
        <RefreshCw
          className="settings-spinner"
          size={28}
        />

        <p>Loading your settings...</p>
      </div>
    );
  }

  // ============================================
  // MAIN RENDER
  // ============================================

  return (
    <div className="settings-page">

      <header className="settings-header">
        <div>
          <h1>Settings & Privacy</h1>

          <p>
            Manage your MintZa account and experience.
          </p>
        </div>

        <button
          type="button"
          className="settings-refresh"
          onClick={() => {
            fetchSettings();
            fetchPrivacyLists();
          }}
          aria-label="Refresh settings"
        >
          <RefreshCw size={18} />
        </button>
      </header>

      <div className="settings-layout">

        {/* SIDEBAR */}

        <nav
          className="settings-sidebar"
          aria-label="Settings sections"
        >
          {TABS.map(tab => {
            const Icon = tab.icon;

            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`settings-tab ${
                  activeTab === tab.id ? "active" : ""
                }`}
              >
                <Icon size={19} />

                <span>{tab.label}</span>

                <ChevronRight size={16} />
              </button>
            );
          })}
        </nav>

        {/* MAIN CONTENT */}

        <main className="settings-main">

          {renderTab()}

          {saving && (
            <p className="settings-saving">
              <RefreshCw size={14} />
              Saving...
            </p>
          )}

        </main>
      </div>

      {/* TOAST NOTIFICATIONS */}

      {toast && (
        <div
          className={`settings-toast ${
            toastError ? "error" : ""
          }`}
        >
          {!toastError && <Check size={17} />}

          {toastError && <AlertTriangle size={17} />}

          {toast}
        </div>
      )}

    </div>
  );
}
