import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  User, Shield, Sun, Moon, Monitor, Palette, Check, X, ChevronRight,
  Lock, Bell, Download, Block, History, Eye, Trash, EyeOff,
  AlertTriangle, LifeBuoy, BookOpen, MessageCircle, FileText, Globe,
  ShieldAlert, Database, Cookie, Send, Copyright, FolderOpen, Users, Zap, LogOut, Smartphone,
  Video, Mail, QrCode, Search as SearchIcon, Hash, Filter, Megaphone,
  Code, Briefcase, Newspaper, Package, Wrench,
  CheckCircle, Settings as SettingsIcon, ArrowLeft, ExternalLink, ToggleLeft, ToggleRight, UserPlus, RefreshCw
} from 'lucide-react';

import { BACKEND } from '../utils/api';

const SettingsAndPrivacy = () => {
  const [activeTab, setActiveTab] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentTheme, setCurrentTheme] = useState('dark');
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [toast, setToast] = useState(null);

  const [userSettings, setUserSettings] = useState({
    username: 'Guest',
    email: '',
    bio: '',
    profileImage: '',
    verified: false,
    isCreator: false,
    privacy: {
      profileVisibility: 'public',
      allowComments: true,
      allowDirectMessages: true,
      allowDownloads: true,
      privateAccount: false,
      hideViewHistory: false,
    },
    preferences: {
      autoplay: true,
      highQuality: true,
      dataSaver: false,
      notifications: true,
      language: 'en',
    },
    subscription: {
      plan: 'Free',
      renewalDate: null,
      features: []
    },
    wallet: {
      balance: 0,
      totalEarnings: 0,
      pendingPayout: 0,
    },
    loginActivity: []
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [feedbackForm, setFeedbackForm] = useState({
    subject: '',
    message: ''
  });

  const themes = [
    { id: 'light', name: 'Light', icon: <Sun size={20} />, color: '#ffffff', textColor: '#000000' },
    { id: 'dark', name: 'Mint Dark', icon: <Moon size={20} />, color: '#09090b', textColor: '#ffffff' },
    { id: 'blue', name: 'Ocean Blue', icon: <Palette size={20} />, color: '#050b14', textColor: '#ffffff' },
  ];

  useEffect(() => {
    const savedTheme = localStorage.getItem('mintza-theme') || 'dark';
    applyTheme(savedTheme);
    fetchSettings();
  }, []);

  const applyTheme = (themeId) => {
    setCurrentTheme(themeId);
    localStorage.setItem('mintza-theme', themeId);
    const root = document.documentElement;
    if (themeId === 'system') {
      root.removeAttribute('data-theme');
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        root.setAttribute('data-theme', 'light');
      }
    } else {
      root.setAttribute('data-theme', themeId);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${BACKEND}/api/settings`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (response.data) {
        setUserSettings(prev => ({ ...prev, ...response.data }));
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const updatePrivacy = async (key, value) => {
    try {
      await axios.patch(`${BACKEND}/api/settings/privacy`, { [key]: value }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserSettings(prev => ({
        ...prev,
        privacy: { ...prev.privacy, [key]: value }
      }));
      showToast(`${key} updated`);
    } catch (error) {
      showToast('Failed to update setting', 'error');
    }
  };

  const updatePreferences = async (key, value) => {
    try {
      await axios.patch(`${BACKEND}/api/settings/preferences`, { [key]: value }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserSettings(prev => ({
        ...prev,
        preferences: { ...prev.preferences, [key]: value }
      }));
      showToast(`${key} updated`);
    } catch (error) {
      showToast('Failed to update preference', 'error');
    }
  };

  const updateProfile = async (data) => {
    try {
      await axios.patch(`${BACKEND}/api/settings/profile`, data, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserSettings(prev => ({ ...prev, ...data }));
      showToast('Profile updated');
    } catch (error) {
      showToast('Failed to update profile', 'error');
    }
  };

  const changePassword = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      showToast('Password must be at least 8 characters', 'error');
      return;
    }
    try {
      await axios.post(`${BACKEND}/api/settings/change-password`, {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast('Password changed successfully');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to change password', 'error');
    }
  };

  const downloadData = async () => {
    try {
      showToast('Preparing your data...');
      const response = await axios.get(`${BACKEND}/api/settings/download-data`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'mintza-data.zip');
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast('Download started');
    } catch (error) {
      showToast('Failed to download data', 'error');
    }
  };

  const fetchLoginActivity = async () => {
    try {
      const response = await axios.get(`${BACKEND}/api/settings/login-activity`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserSettings(prev => ({ ...prev, loginActivity: response.data.sessions || [] }));
    } catch (error) {
      console.error("Error fetching login activity:", error);
    }
  };

  const revokeSession = async (sessionId) => {
    try {
      await axios.delete(`${BACKEND}/api/settings/login-activity/${sessionId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserSettings(prev => ({
        ...prev,
        loginActivity: prev.loginActivity.filter(s => s._id !== sessionId)
      }));
      showToast('Session revoked');
    } catch (error) {
      showToast('Failed to revoke session', 'error');
    }
  };

  const submitFeedback = async () => {
    if (!feedbackForm.subject || !feedbackForm.message) {
      showToast('Please fill in all fields', 'error');
      return;
    }
    try {
      await axios.post(`${BACKEND}/api/support/feedback`, feedbackForm, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast('Feedback submitted');
      setFeedbackForm({ subject: '', message: '' });
    } catch (error) {
      showToast('Failed to submit feedback', 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${BACKEND}/api/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
    } catch (error) {
      console.error("Error logging out:", error);
    }
    localStorage.removeItem('mintza-theme');
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  const deleteAccount = async () => {
    if (!window.confirm('Are you sure? This action is permanent and cannot be undone.')) return;
    if (!window.confirm('FINAL WARNING: All your data, videos, and followers will be permanently deleted.')) return;
    try {
      await axios.delete(`${BACKEND}/api/settings/account`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      localStorage.clear();
      window.location.href = '/login';
    } catch (error) {
      showToast('Failed to delete account', 'error');
    }
  };

  const requestPayout = async () => {
    try {
      await axios.post(`${BACKEND}/api/wallet/payout`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast('Payout requested');
      fetchSettings();
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to request payout', 'error');
    }
  };

  // --- MAIN TABS ---
  const mainTabs = [
    { id: 'account', label: 'Account', icon: <User size={22} /> },
    { id: 'privacy', label: 'Privacy', icon: <Lock size={22} /> },
    { id: 'preferences', label: 'Preferences', icon: <SettingsIcon size={22} /> },
    { id: 'support', label: 'Support', icon: <LifeBuoy size={22} /> },
    { id: 'about', label: 'About', icon: <Globe size={22} /> },
  ];

  // --- SEARCH FILTER ---
  const getAllSearchableItems = () => {
    const items = [];
    // Account items
    items.push({ label: 'Profile Overview', tab: 'account', sub: 'overview', icon: <User size={18} /> });
    items.push({ label: 'Manage, Switch & Add Accounts', tab: 'account', sub: 'manage', icon: <Briefcase size={18} /> });
    items.push({ label: 'Login Activity & Security', tab: 'account', sub: 'security', icon: <Shield size={18} /> });
    items.push({ label: 'Balance & Payouts', tab: 'account', sub: 'wallet', icon: <Zap size={18} /> });
    items.push({ label: 'Change Password', tab: 'account', sub: 'password', icon: <Code size={18} /> });
    items.push({ label: 'Subscription', tab: 'account', sub: 'subscription', icon: <Newspaper size={18} /> });
    items.push({ label: 'Delete Account', tab: 'account', sub: 'delete', icon: <Trash size={18} /> });
    // Privacy items
    items.push({ label: 'Private Account', tab: 'privacy', sub: 'private', icon: <ShieldAlert size={18} /> });
    items.push({ label: 'Profile Visibility', tab: 'privacy', sub: 'visibility', icon: <Eye size={18} /> });
    items.push({ label: 'Allow Comments', tab: 'privacy', sub: 'comments', icon: <MessageCircle size={18} /> });
    items.push({ label: 'Direct Messages', tab: 'privacy', sub: 'dm', icon: <Mail size={18} /> });
    items.push({ label: 'Allow Downloads', tab: 'privacy', sub: 'downloads', icon: <Download size={18} /> });
    items.push({ label: 'Blocked Accounts', tab: 'privacy', sub: 'blocked', icon: <Block size={18} /> });
    items.push({ label: 'Hidden Words & Filters', tab: 'privacy', sub: 'hidden', icon: <Filter size={18} /> });
    items.push({ label: 'View History', tab: 'privacy', sub: 'history', icon: <History size={18} /> });
    items.push({ label: 'Download Your Data', tab: 'privacy', sub: 'data', icon: <Database size={18} /> });
    // Preferences items
    items.push({ label: 'Theme', tab: 'preferences', sub: 'theme', icon: <Palette size={18} /> });
    items.push({ label: 'Autoplay', tab: 'preferences', sub: 'autoplay', icon: <Video size={18} /> });
    items.push({ label: 'High Quality Upload', tab: 'preferences', sub: 'quality', icon: <Monitor size={18} /> });
    items.push({ label: 'Data Saver', tab: 'preferences', sub: 'datasaver', icon: <Smartphone size={18} /> });
    items.push({ label: 'Notifications', tab: 'preferences', sub: 'notifications', icon: <Bell size={18} /> });
    // Support items
    items.push({ label: 'Report a Problem', tab: 'support', sub: 'report', icon: <AlertTriangle size={18} /> });
    items.push({ label: 'Help Center', tab: 'support', sub: 'help', icon: <BookOpen size={18} /> });
    items.push({ label: 'Creator Portal', tab: 'support', sub: 'creator', icon: <Users size={18} /> });
    items.push({ label: 'Community Guidelines', tab: 'support', sub: 'guidelines', icon: <ShieldAlert size={18} /> });
    items.push({ label: 'Contact Us', tab: 'support', sub: 'contact', icon: <MessageCircle size={18} /> });
    items.push({ label: 'Send Feedback', tab: 'support', sub: 'feedback', icon: <Send size={18} /> });
    // About items
    items.push({ label: 'Terms of Service', tab: 'about', sub: 'terms', icon: <FileText size={18} /> });
    items.push({ label: 'Privacy Policy', tab: 'about', sub: 'privacypolicy', icon: <Copyright size={18} /> });
    items.push({ label: 'Cookie Policy', tab: 'about', sub: 'cookie', icon: <Cookie size={18} /> });
    items.push({ label: 'Copyright Policy', tab: 'about', sub: 'copyright', icon: <ShieldAlert size={18} /> });
    items.push({ label: 'About MintZa', tab: 'about', sub: 'aboutmintza', icon: <Globe size={18} /> });
    items.push({ label: 'Careers', tab: 'about', sub: 'careers', icon: <Briefcase size={18} /> });
    items.push({ label: 'Developers', tab: 'about', sub: 'developers', icon: <Code size={18} /> });

    if (!searchQuery) return [];
    return items.filter(item => item.label.toLowerCase().includes(searchQuery.toLowerCase()));
  };

  const searchResults = getAllSearchableItems();

  // --- TOGGLE COMPONENT ---
  const Toggle = ({ value, onChange }) => (
    <button onClick={() => onChange(!value)} className="flex-shrink-0 transition-all duration-200">
      {value ? (
        <ToggleRight size={36} className="text-mintza-accent" />
      ) : (
        <ToggleLeft size={36} className="text-mintza-muted" />
      )}
    </button>
  );

  // --- SETTINGS ROW ---
  const SettingsRow = ({ icon, label, subLabel, children, onClick, danger, external }) => (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-200 group ${
        danger 
          ? 'border-red-900/50 hover:bg-red-900/20' 
          : 'border-mintza-border hover:bg-mintza-secondary/50 bg-mintza-secondary/20'
      }`}
    >
      <div className="flex items-center gap-4 min-w-0">
        <div className={`flex-shrink-0 ${danger ? 'text-red-400' : 'text-mintza-muted'}`}>
          {icon}
        </div>
        <div className="flex flex-col items-start min-w-0">
          <span className={`font-medium ${danger ? 'text-red-400' : 'text-mintza-text'}`}>{label}</span>
          {subLabel && <span className="text-sm text-mintza-muted truncate">{subLabel}</span>}
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {children}
        {external && <ExternalLink size={14} className="text-mintza-muted" />}
        {!children && !external && <ChevronRight size={18} className="text-mintza-muted group-hover:text-white transition-colors" />}
      </div>
    </button>
  );

  // --- ACCOUNT TAB (FULL SCREEN) ---
  const renderAccountTab = () => (
    <div className="space-y-6 animate-fadeIn">
      {/* Profile Overview */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-mintza-accent flex items-center gap-2">
          <User size={20} /> Profile Overview
        </h3>
        <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6">
          <div className="flex items-start gap-6">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-mintza-primary to-mintza-accent flex items-center justify-center text-white text-2xl font-bold flex-shrink-0 overflow-hidden">
              {userSettings.profileImage ? (
                <img src={userSettings.profileImage} alt="" className="w-full h-full object-cover" />
              ) : (
                userSettings.username?.[0]?.toUpperCase() || 'G'
              )}
            </div>
            <div className="flex-1 space-y-3 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-white truncate">{userSettings.username}</span>
                {userSettings.verified && <CheckCircle size={18} className="text-mintza-accent flex-shrink-0" />}
                {userSettings.isCreator && (
                  <span className="text-xs bg-mintza-accent/20 text-mintza-accent px-2 py-0.5 rounded-full flex-shrink-0">Creator</span>
                )}
              </div>
              <input
                type="text"
                value={userSettings.username}
                onChange={(e) => setUserSettings(prev => ({ ...prev, username: e.target.value }))}
                className="w-full bg-mintza-dark/50 border border-mintza-border rounded-lg px-3 py-2 text-mintza-text focus:outline-none focus:ring-2 focus:ring-mintza-accent"
                placeholder="Username"
              />
              <input
                type="email"
                value={userSettings.email}
                onChange={(e) => setUserSettings(prev => ({ ...prev, email: e.target.value }))}
                className="w-full bg-mintza-dark/50 border border-mintza-border rounded-lg px-3 py-2 text-mintza-text focus:outline-none focus:ring-2 focus:ring-mintza-accent"
                placeholder="Email"
              />
              <textarea
                value={userSettings.bio}
                onChange={(e) => setUserSettings(prev => ({ ...prev, bio: e.target.value }))}
                className="w-full bg-mintza-dark/50 border border-mintza-border rounded-lg px-3 py-2 text-mintza-text focus:outline-none focus:ring-2 focus:ring-mintza-accent resize-none"
                rows={2}
                placeholder="Bio"
              />
              <button
                onClick={() => updateProfile({
                  username: userSettings.username,
                  email: userSettings.email,
                  bio: userSettings.bio
                })}
                className="bg-mintza-accent hover:bg-mintza-accent/80 text-white px-6 py-2 rounded-lg font-medium transition-colors"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Manage / Switch / Add Accounts — COMBINED LINK */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-mintza-accent flex items-center gap-2">
          <Briefcase size={20} /> Account Management
        </h3>
        <SettingsRow
          icon={<RefreshCw size={20} />}
          label="Manage, Switch & Add Accounts"
          subLabel="Manage your account settings, switch between accounts, or add a new account"
          onClick={() => {
            // Could navigate to a dedicated page or open a modal
            window.location.href = '/settings/accounts';
          }}
        />
      </section>

      {/* Login Activity */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-mintza-accent flex items-center gap-2">
          <Shield size={20} /> Login Activity & Security
        </h3>
        <div className="space-y-2">
          <button
            onClick={fetchLoginActivity}
            className="text-sm text-mintza-accent hover:underline flex items-center gap-1"
          >
            <RefreshCw size={14} /> Refresh sessions
          </button>
          {userSettings.loginActivity.length === 0 ? (
            <div className="bg-mintza-secondary/20 border border-mintza-border rounded-xl p-4 text-mintza-muted text-sm">
              Click refresh to load your active sessions
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {userSettings.loginActivity.map((session) => (
                <div key={session._id} className="flex items-center justify-between bg-mintza-secondary/20 border border-mintza-border rounded-xl p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <Smartphone size={18} className="text-mintza-muted flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-mintza-text truncate">{session.device || 'Unknown Device'}</div>
                      <div className="text-xs text-mintza-muted">{session.ip} • {new Date(session.createdAt).toLocaleString()}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {session.current && (
                      <span className="text-xs bg-green-900/30 text-green-400 px-2 py-0.5 rounded-full">Current</span>
                    )}
                    {!session.current && (
                      <button
                        onClick={() => revokeSession(session._id)}
                        className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded-lg hover:bg-red-900/20 transition-colors"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Balance & Payouts */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-mintza-accent flex items-center gap-2">
          <Zap size={20} /> Balance & Payouts
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-mintza-secondary/20 border border-mintza-border rounded-xl p-5 text-center">
            <div className="text-sm text-mintza-muted mb-1">Current Balance</div>
            <div className="text-2xl font-bold text-white">${userSettings.wallet.balance.toFixed(2)}</div>
          </div>
          <div className="bg-mintza-secondary/20 border border-mintza-border rounded-xl p-5 text-center">
            <div className="text-sm text-mintza-muted mb-1">Total Earnings</div>
            <div className="text-2xl font-bold text-green-400">${userSettings.wallet.totalEarnings.toFixed(2)}</div>
          </div>
          <div className="bg-mintza-secondary/20 border border-mintza-border rounded-xl p-5 text-center">
            <div className="text-sm text-mintza-muted mb-1">Pending Payout</div>
            <div className="text-2xl font-bold text-yellow-400">${userSettings.wallet.pendingPayout.toFixed(2)}</div>
          </div>
        </div>
        <button
          onClick={requestPayout}
          disabled={userSettings.wallet.balance < 10}
          className="bg-mintza-accent hover:bg-mintza-accent/80 disabled:opacity-40 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg font-medium transition-colors"
        >
          Request Payout (Min $10)
        </button>
      </section>

      {/* Change Password */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-mintza-accent flex items-center gap-2">
          <Code size={20} /> Change Password
        </h3>
        <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-4">
          <div>
            <label className="text-sm text-mintza-muted block mb-1">Current Password</label>
            <input
              type="password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
              className="w-full bg-mintza-dark/50 border border-mintza-border rounded-lg px-3 py-2 text-mintza-text focus:outline-none focus:ring-2 focus:ring-mintza-accent"
            />
          </div>
          <div>
            <label className="text-sm text-mintza-muted block mb-1">New Password</label>
            <input
              type="password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
              className="w-full bg-mintza-dark/50 border border-mintza-border rounded-lg px-3 py-2 text-mintza-text focus:outline-none focus:ring-2 focus:ring-mintza-accent"
            />
          </div>
          <div>
            <label className="text-sm text-mintza-muted block mb-1">Confirm New Password</label>
            <input
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
              className="w-full bg-mintza-dark/50 border border-mintza-border rounded-lg px-3 py-2 text-mintza-text focus:outline-none focus:ring-2 focus:ring-mintza-accent"
            />
          </div>
          <button
            onClick={changePassword}
            className="bg-mintza-accent hover:bg-mintza-accent/80 text-white px-6 py-2 rounded-lg font-medium transition-colors"
          >
            Update Password
          </button>
        </div>
      </section>

      {/* Subscription */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-mintza-accent flex items-center gap-2">
          <Newspaper size={20} /> Subscription
        </h3>
        <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-xl font-bold text-white">Current Plan: {userSettings.subscription.plan}</div>
              {userSettings.subscription.renewalDate && (
                <div className="text-sm text-mintza-muted">Renews {new Date(userSettings.subscription.renewalDate).toLocaleDateString()}</div>
              )}
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              userSettings.subscription.plan === 'Free' 
                ? 'bg-mintza-muted/20 text-mintza-muted' 
                : 'bg-mintza-accent/20 text-mintza-accent'
            }`}>
              {userSettings.subscription.plan}
            </span>
          </div>
          <button
            onClick={() => window.location.href = '/subscribe'}
            className="bg-gradient-to-r from-mintza-primary to-mintza-accent text-white px-6 py-2 rounded-lg font-medium transition-all hover:shadow-lg hover:shadow-mintza-accent/20"
          >
            {userSettings.subscription.plan === 'Free' ? 'Upgrade Plan' : 'Manage Subscription'}
          </button>
        </div>
      </section>

      {/* Delete Account */}
      <section className="space-y-4 pt-4 border-t border-red-900/30">
        <SettingsRow
          icon={<Trash size={20} />}
          label="Delete Account"
          subLabel="Permanently delete your account and all associated data"
          danger
          onClick={deleteAccount}
        />
      </section>
    </div>
  );

  // --- PRIVACY TAB (FULL SCREEN) ---
  const renderPrivacyTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center gap-3 mb-2">
        <Lock size={32} className="text-mintza-accent" />
        <div>
          <h2 className="text-2xl font-bold text-white">Privacy & Safety</h2>
          <p className="text-mintza-muted text-sm">Control who sees your content and how others interact with you</p>
        </div>
      </div>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Visibility</h3>
        <SettingsRow
          icon={<ShieldAlert size={20} />}
          label="Private Account"
          subLabel="Only approved followers can see your content"
        >
          <Toggle value={userSettings.privacy.privateAccount} onChange={(v) => updatePrivacy('privateAccount', v)} />
        </SettingsRow>
        <SettingsRow
          icon={<Eye size={20} />}
          label="Profile Visibility"
          subLabel={`Currently: ${userSettings.privacy.profileVisibility}`}
          onClick={() => {
            const next = userSettings.privacy.profileVisibility === 'public' ? 'followers' : userSettings.privacy.profileVisibility === 'followers' ? 'private' : 'public';
            updatePrivacy('profileVisibility', next);
          }}
        />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Interactions</h3>
        <SettingsRow
          icon={<MessageCircle size={20} />}
          label="Allow Comments"
          subLabel="Let others comment on your videos"
        >
          <Toggle value={userSettings.privacy.allowComments} onChange={(v) => updatePrivacy('allowComments', v)} />
        </SettingsRow>
        <SettingsRow
          icon={<Hash size={20} />}
          label="Mentions & Tags"
          subLabel="Allow others to mention or tag you"
        >
          <Toggle value={true} onChange={() => {}} />
        </SettingsRow>
        <SettingsRow
          icon={<Mail size={20} />}
          label="Direct Messages"
          subLabel="Allow people to send you direct messages"
        >
          <Toggle value={userSettings.privacy.allowDirectMessages} onChange={(v) => updatePrivacy('allowDirectMessages', v)} />
        </SettingsRow>
        <SettingsRow
          icon={<Download size={20} />}
          label="Allow Downloads"
          subLabel="Let others download your videos"
        >
          <Toggle value={userSettings.privacy.allowDownloads} onChange={(v) => updatePrivacy('allowDownloads', v)} />
        </SettingsRow>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Content & Data</h3>
        <SettingsRow
          icon={<Block size={20} />}
          label="Blocked Accounts"
          subLabel="Manage users you've blocked"
          onClick={() => window.location.href = '/settings/blocked'}
        />
        <SettingsRow
          icon={<Filter size={20} />}
          label="Hidden Words & Filters"
          subLabel="Filter out comments or content containing specific words"
          onClick={() => window.location.href = '/settings/hidden-words'}
        />
        <SettingsRow
          icon={<History size={20} />}
          label="View History"
          subLabel="Keep track of videos you've watched"
        >
          <Toggle value={!userSettings.privacy.hideViewHistory} onChange={(v) => updatePrivacy('hideViewHistory', !v)} />
        </SettingsRow>
        <SettingsRow
          icon={<Database size={20} />}
          label="Download Your Data"
          subLabel="Get a copy of all your data from MintZa"
          onClick={downloadData}
        />
      </section>
    </div>
  );

  // --- PREFERENCES TAB (FULL SCREEN) ---
  const renderPreferencesTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center gap-3 mb-2">
        <SettingsIcon size={32} className="text-mintza-accent" />
        <div>
          <h2 className="text-2xl font-bold text-white">Preferences</h2>
          <p className="text-mintza-muted text-sm">Customize your MintZa experience</p>
        </div>
      </div>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Appearance</h3>
        <SettingsRow
          icon={<Palette size={20} />}
          label="Theme"
          subLabel={`Current: ${themes.find(t => t.id === currentTheme)?.name || 'Dark'}`}
          onClick={() => setShowThemeModal(true)}
        />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Playback</h3>
        <SettingsRow
          icon={<Video size={20} />}
          label="Autoplay"
          subLabel="Automatically play videos when scrolling"
        >
          <Toggle value={userSettings.preferences.autoplay} onChange={(v) => updatePreferences('autoplay', v)} />
        </SettingsRow>
        <SettingsRow
          icon={<Monitor size={20} />}
          label="High Quality Upload"
          subLabel="Upload videos in the highest possible quality"
        >
          <Toggle value={userSettings.preferences.highQuality} onChange={(v) => updatePreferences('highQuality', v)} />
        </SettingsRow>
        <SettingsRow
          icon={<Smartphone size={20} />}
          label="Data Saver"
          subLabel="Reduce data usage by lowering video quality"
        >
          <Toggle value={userSettings.preferences.dataSaver} onChange={(v) => updatePreferences('dataSaver', v)} />
        </SettingsRow>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Notifications</h3>
        <SettingsRow
          icon={<Bell size={20} />}
          label="Push Notifications"
          subLabel="Receive push notifications for likes, comments, and follows"
        >
          <Toggle value={userSettings.preferences.notifications} onChange={(v) => updatePreferences('notifications', v)} />
        </SettingsRow>
      </section>
    </div>
  );

  // --- SUPPORT TAB (FULL SCREEN) ---
  const renderSupportTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center gap-3 mb-2">
        <LifeBuoy size={32} className="text-mintza-accent" />
        <div>
          <h2 className="text-2xl font-bold text-white">Support</h2>
          <p className="text-mintza-muted text-sm">Get help, report issues, and share feedback</p>
        </div>
      </div>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Get Help</h3>
        <SettingsRow
          icon={<AlertTriangle size={20} />}
          label="Report a Problem"
          subLabel="Let us know if something isn't working"
          onClick={() => window.location.href = '/support/report'}
        />
        <SettingsRow
          icon={<BookOpen size={20} />}
          label="Help Center"
          subLabel="Browse frequently asked questions and guides"
          onClick={() => window.open('https://help.mintza.com', '_blank', 'noopener,noreferrer')}
          external
        />
        <SettingsRow
          icon={<Users size={20} />}
          label="Creator Portal"
          subLabel="Resources and tools for creators"
          onClick={() => window.open('https://creators.mintza.com', '_blank', 'noopener,noreferrer')}
          external
        />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Policies</h3>
        <SettingsRow
          icon={<ShieldAlert size={20} />}
          label="Community Guidelines"
          subLabel="Rules to keep MintZa safe and welcoming"
          onClick={() => window.open('https://mintza.com/guidelines', '_blank', 'noopener,noreferrer')}
          external
        />
        <SettingsRow
          icon={<Eye size={20} />}
          label="Transparency Center"
          subLabel="Learn how we moderate content and enforce policies"
          onClick={() => window.open('https://mintza.com/transparency', '_blank', 'noopener,noreferrer')}
          external
        />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Contact & Feedback</h3>
        <SettingsRow
          icon={<MessageCircle size={20} />}
          label="Contact Us"
          subLabel="Get in touch with our support team"
          onClick={() => window.location.href = '/support/contact'}
        />
      </section>

      {/* Feedback Form */}
      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-mintza-accent flex items-center gap-2">
          <Send size={20} /> Send Feedback
        </h3>
        <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-4">
          <input
            type="text"
            value={feedbackForm.subject}
            onChange={(e) => setFeedbackForm(prev => ({ ...prev, subject: e.target.value }))}
            placeholder="Subject"
            className="w-full bg-mintza-dark/50 border border-mintza-border rounded-lg px-3 py-2 text-mintza-text placeholder-mintza-muted focus:outline-none focus:ring-2 focus:ring-mintza-accent"
          />
          <textarea
            value={feedbackForm.message}
            onChange={(e) => setFeedbackForm(prev => ({ ...prev, message: e.target.value }))}
            placeholder="Tell us what you think..."
            rows={4}
            className="w-full bg-mintza-dark/50 border border-mintza-border rounded-lg px-3 py-2 text-mintza-text placeholder-mintza-muted focus:outline-none focus:ring-2 focus:ring-mintza-accent resize-none"
          />
          <button
            onClick={submitFeedback}
            className="bg-mintza-accent hover:bg-mintza-accent/80 text-white px-6 py-2 rounded-lg font-medium transition-colors"
          >
            Submit Feedback
          </button>
        </div>
      </section>
    </div>
  );

  // --- ABOUT TAB (FULL SCREEN) ---
  const renderAboutTab = () => {
    const aboutLinks = [
      { label: 'Terms of Service', icon: <FileText size={20} />, url: 'https://mintza.com/terms' },
      { label: 'Privacy Policy', icon: <Copyright size={20} />, url: 'https://mintza.com/privacy' },
      { label: 'Cookie Policy', icon: <Cookie size={20} />, url: 'https://mintza.com/cookies' },
      { label: 'Copyright Policy', icon: <ShieldAlert size={20} />, url: 'https://mintza.com/copyright' },
      { label: 'About MintZa', icon: <Globe size={20} />, url: 'https://about.mintza.com' },
      { label: 'Newsroom', icon: <Newspaper size={20} />, url: 'https://news.mintza.com' },
      { label: 'Careers', icon: <Briefcase size={20} />, url: 'https://careers.mintza.com' },
      { label: 'Brand Resources', icon: <Package size={20} />, url: 'https://brand.mintza.com' },
      { label: 'Advertisers', icon: <Megaphone size={20} />, url: 'https://advertisers.mintza.com' },
      { label: 'Developers', icon: <Code size={20} />, url: 'https://developers.mintza.com' },
      { label: 'Virtual Items', icon: <Package size={20} />, url: 'https://virtual.mintza.com' },
      { label: 'Community Rules', icon: <Users size={20} />, url: 'https://community.mintza.com' },
      { label: 'Blog', icon: <FileText size={20} />, url: 'https://blog.mintza.com' },
    ];

    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="flex items-center gap-3 mb-2">
          <Globe size={32} className="text-mintza-accent" />
          <div>
            <h2 className="text-2xl font-bold text-white">About MintZa</h2>
            <p className="text-mintza-muted text-sm">MintZa is a next-generation social media platform for creators and music lovers</p>
          </div>
        </div>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Legal & Policies</h3>
          {aboutLinks.slice(0, 4).map((link, idx) => (
            <SettingsRow
              key={idx}
              icon={link.icon}
              label={link.label}
              onClick={() => window.open(link.url, '_blank', 'noopener,noreferrer')}
              external
            />
          ))}
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Company</h3>
          {aboutLinks.slice(4, 7).map((link, idx) => (
            <SettingsRow
              key={idx}
              icon={link.icon}
              label={link.label}
              onClick={() => window.open(link.url, '_blank', 'noopener,noreferrer')}
              external
            />
          ))}
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">For Business</h3>
          {aboutLinks.slice(7, 10).map((link, idx) => (
            <SettingsRow
              key={idx}
              icon={link.icon}
              label={link.label}
              onClick={() => window.open(link.url, '_blank', 'noopener,noreferrer')}
              external
            />
          ))}
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Community</h3>
          {aboutLinks.slice(10).map((link, idx) => (
            <SettingsRow
              key={idx}
              icon={link.icon}
              label={link.label}
              onClick={() => window.open(link.url, '_blank', 'noopener,noreferrer')}
              external
            />
          ))}
        </section>

        <div className="text-center py-6 text-mintza-muted text-sm">
          MintZa Version 1.0.0 • &copy; {new Date().getFullYear()} MintZa Inc. All rights reserved.
        </div>
      </div>
    );
  };

  // --- RENDER ACTIVE TAB CONTENT ---
  const renderTabContent = () => {
    switch (activeTab) {
      case 'account': return renderAccountTab();
      case 'privacy': return renderPrivacyTab();
      case 'preferences': return renderPreferencesTab();
      case 'support': return renderSupportTab();
      case 'about': return renderAboutTab();
      default: return null;
    }
  };

  // --- MAIN RENDER ---
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-mintza-dark">
        <div className="animate-spin w-8 h-8 border-2 border-mintza-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  // If a tab is active, render full-screen tab
  if (activeTab) {
    return (
      <div className="flex flex-col min-h-screen bg-mintza-dark text-mintza-text font-sans">
        {/* Tab Header */}
        <div className="flex items-center gap-4 px-6 py-4 border-b border-mintza-border sticky top-0 bg-mintza-card z-20">
          <button
            onClick={() => setActiveTab(null)}
            className="text-mintza-muted hover:text-white transition-colors p-2 rounded-lg hover:bg-mintza-secondary/50"
          >
            <ArrowLeft size={24} />
          </button>
          <div className="flex items-center gap-2">
            {React.cloneElement(mainTabs.find(t => t.id === activeTab).icon, { size: 24, className: 'text-mintza-accent' })}
            <span className="text-xl font-bold text-white">{mainTabs.find(t => t.id === activeTab).label}</span>
          </div>
          {/* Search in tab */}
          <div className="flex-1" />
          <div className="relative w-full max-w-xs">
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-mintza-secondary text-mintza-text placeholder-mintza-muted border border-mintza-border rounded-full px-4 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-mintza-accent"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-mintza-muted hover:text-white">
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Full Screen Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-3xl mx-auto">
            {renderTabContent()}
          </div>
        </div>

        {/* Sticky Logout Footer */}
        <div className="sticky bottom-0 bg-mintza-card border-t border-mintza-border px-6 py-3 z-30">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-red-400 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-900/20"
            >
              <LogOut size={18} />
              <span className="text-sm font-medium">Log Out</span>
            </button>
            <span className="text-xs text-mintza-muted">MintZa v1.0.0</span>
          </div>
        </div>

        {/* Theme Modal */}
        {showThemeModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-mintza-card rounded-2xl border border-mintza-border shadow-2xl p-6 w-full max-w-lg animate-fadeIn">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-white">Select Theme</h3>
                <button onClick={() => setShowThemeModal(false)} className="text-mintza-muted hover:text-white transition-colors p-2">
                  <X size={24} />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {themes.map((theme) => (
                  <button
                    key={theme.id}
                    onClick={() => { applyTheme(theme.id); setShowThemeModal(false); }}
                    className={`relative p-4 rounded-xl border-2 transition-all duration-200 ${
                      currentTheme === theme.id
                        ? 'bg-mintza-accent/20 border-mintza-accent scale-100'
                        : 'bg-mintza-secondary/30 border-mintza-border hover:bg-mintza-secondary/50 hover:border-mintza-accent/50 hover:scale-105'
                    }`}
                  >
                    <div
                      className="w-12 h-12 rounded-full mx-auto flex items-center justify-center"
                      style={{ background: theme.color, color: theme.textColor }}
                    >
                      {React.cloneElement(theme.icon, { size: 24 })}
                    </div>
                    <span className="block mt-2 text-center text-sm font-semibold text-mintza-text">{theme.name}</span>
                    {currentTheme === theme.id && (
                      <div className="absolute top-2 right-2 text-mintza-accent">
                        <Check size={18} />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl shadow-lg font-medium text-sm animate-fadeIn ${
            toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-mintza-accent text-white'
          }`}>
            {toast.message}
          </div>
        )}
      </div>
    );
  }

  // DEFAULT: Tab Selection View (like a home grid)
  return (
    <div className="flex flex-col min-h-screen bg-mintza-dark text-mintza-text font-sans">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-mintza-border sticky top-0 bg-mintza-card z-20">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br from-mintza-primary to-mintza-accent shadow-lg">
            <span className="text-white font-bold text-xl">M</span>
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">Settings & Privacy</span>
        </div>
        <div className="relative w-full max-w-sm ml-6">
          <input
            type="text"
            placeholder="Search settings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-mintza-secondary text-mintza-text placeholder-mintza-muted border border-mintza-border rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-mintza-accent"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-mintza-muted pointer-events-none">
            <SearchIcon size={18} />
          </span>
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-mintza-muted hover:text-white">
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto">
          {/* Search Results */}
          {searchQuery ? (
            <div className="space-y-2 animate-fadeIn">
              <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider mb-4">
                Search Results ({searchResults.length})
              </h3>
              {searchResults.length === 0 ? (
                <div className="text-center py-12 text-mintza-muted">
                  <SearchIcon size={48} className="mx-auto mb-4 opacity-30" />
                  <p>No results found for "{searchQuery}"</p>
                </div>
              ) : (
                searchResults.map((item, idx) => (
                  <SettingsRow
                    key={idx}
                    icon={item.icon}
                    label={item.label}
                    onClick={() => { setActiveTab(item.tab); setSearchQuery(''); }}
                  />
                ))
              )}
            </div>
          ) : (
            <>
              {/* Tab Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                {mainTabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="flex flex-col items-center gap-4 p-8 rounded-2xl border border-mintza-border bg-mintza-secondary/20 hover:bg-mintza-secondary/50 hover:border-mintza-accent/50 transition-all duration-200 group hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-mintza-accent/10 flex items-center justify-center text-mintza-accent group-hover:bg-mintza-accent/20 transition-colors">
                      {React.cloneElement(tab.icon, { size: 28 })}
                    </div>
                    <span className="text-lg font-semibold text-mintza-text group-hover:text-white transition-colors">{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">Quick Actions</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <SettingsRow
                    icon={<RefreshCw size={20} />}
                    label="Manage, Switch & Add Accounts"
                    subLabel="Account management"
                    onClick={() => { setActiveTab('account'); }}
                  />
                  <SettingsRow
                    icon={<Palette size={20} />}
                    label="Change Theme"
                    subLabel={`Current: ${themes.find(t => t.id === currentTheme)?.name}`}
                    onClick={() => setShowThemeModal(true)}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Sticky Logout Footer */}
      <div className="sticky bottom-0 bg-mintza-card border-t border-mintza-border px-6 py-3 z-30">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-red-400 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-900/20"
          >
            <LogOut size={18} />
            <span className="text-sm font-medium">Log Out</span>
          </button>
          <span className="text-xs text-mintza-muted">MintZa v1.0.0 • &copy; {new Date().getFullYear()} MintZa Inc.</span>
        </div>
      </div>

      {/* Theme Modal */}
      {showThemeModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-mintza-card rounded-2xl border border-mintza-border shadow-2xl p-6 w-full max-w-lg animate-fadeIn">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">Select Theme</h3>
              <button onClick={() => setShowThemeModal(false)} className="text-mintza-muted hover:text-white transition-colors p-2">
                <X size={24} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {themes.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => { applyTheme(theme.id); setShowThemeModal(false); }}
                  className={`relative p-4 rounded-xl border-2 transition-all duration-200 ${
                    currentTheme === theme.id
                      ? 'bg-mintza-accent/20 border-mintza-accent scale-100'
                      : 'bg-mintza-secondary/30 border-mintza-border hover:bg-mintza-secondary/50 hover:border-mintza-accent/50 hover:scale-105'
                  }`}
                >
                  <div
                    className="w-12 h-12 rounded-full mx-auto flex items-center justify-center"
                    style={{ background: theme.color, color: theme.textColor }}
                  >
                    {React.cloneElement(theme.icon, { size: 24 })}
                  </div>
                  <span className="block mt-2 text-center text-sm font-semibold text-mintza-text">{theme.name}</span>
                  {currentTheme === theme.id && (
                    <div className="absolute top-2 right-2 text-mintza-accent">
                      <Check size={18} />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl shadow-lg font-medium text-sm animate-fadeIn ${
          toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-mintza-accent text-white'
        }`}>
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default SettingsAndPrivacy;
