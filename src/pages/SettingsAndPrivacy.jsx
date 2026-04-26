import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  User, Shield, Sun, Moon, Monitor, Palette, Check, X, ChevronRight,
  Lock, Bell, Download, Ban, History, Eye, Trash, EyeOff,
  AlertTriangle, LifeBuoy, BookOpen, MessageCircle, FileText, Globe,
  ShieldAlert, Database, Cookie, Send, Copyright, FolderOpen, Users, Zap, LogOut, Smartphone,
  Video, Mail, QrCode, Search as SearchIcon, Hash, Filter, Megaphone,
  Code, Briefcase, Newspaper, Package, Wrench,
  CheckCircle, Settings as SettingsIcon, ArrowLeft, ExternalLink, ToggleLeft, ToggleRight, UserPlus, RefreshCw,
  Plus, UserMinus, MessageSquare, Flag, Phone, AtSign, Globe2, ShieldCheck, Info
} from 'lucide-react';

import { BACKEND } from '../utils/api';

const SettingsAndPrivacy = () => {
  const [activeTab, setActiveTab] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState(null);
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

  const [feedbackForm, setFeedbackForm] = useState({ subject: '', message: '' });
  const [reportForm, setReportForm] = useState({ category: '', description: '', email: '' });
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [hiddenWords, setHiddenWords] = useState([]);
  const [newHiddenWord, setNewHiddenWord] = useState('');

  const themes = [
    { id: 'light', name: 'Light', icon: <Sun size={20} />, color: '#ffffff', textColor: '#000000' },
    { id: 'dark', name: 'Mint Dark', icon: <Moon size={20} />, color: '#09090b', textColor: '#ffffff' },
    { id: 'blue', name: 'Ocean Blue', icon: <Palette size={20} />, color: '#050b14', textColor: '#ffffff' },
  ];

  const mainTabs = [
    { id: 'account', label: 'Account', icon: <User size={22} /> },
    { id: 'privacy', label: 'Privacy', icon: <Lock size={22} /> },
    { id: 'preferences', label: 'Preferences', icon: <SettingsIcon size={22} /> },
    { id: 'support', label: 'Support', icon: <LifeBuoy size={22} /> },
    { id: 'about', label: 'About', icon: <Globe size={22} /> },
  ];

  const subTabMeta = {
    overview: { label: 'Profile Overview', icon: <User size={20} />, parent: 'account' },
    manage: { label: 'Manage Accounts', icon: <Briefcase size={20} />, parent: 'account' },
    security: { label: 'Login Activity & Security', icon: <Shield size={20} />, parent: 'account' },
    wallet: { label: 'Balance & Payouts', icon: <Zap size={20} />, parent: 'account' },
    password: { label: 'Change Password', icon: <Lock size={20} />, parent: 'account' },
    subscription: { label: 'Subscription', icon: <Newspaper size={20} />, parent: 'account' },
    delete: { label: 'Delete Account', icon: <Trash size={20} />, parent: 'account' },
    blocked: { label: 'Blocked Accounts', icon: <Ban size={20} />, parent: 'privacy' },
    hidden: { label: 'Hidden Words & Filters', icon: <Filter size={20} />, parent: 'privacy' },
    data: { label: 'Download Your Data', icon: <Database size={20} />, parent: 'privacy' },
    report: { label: 'Report a Problem', icon: <AlertTriangle size={20} />, parent: 'support' },
    contact: { label: 'Contact Us', icon: <MessageCircle size={20} />, parent: 'support' },
    feedback: { label: 'Send Feedback', icon: <Send size={20} />, parent: 'support' },
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem('mintza-theme') || 'dark';
    applyTheme(savedTheme);
    fetchSettings();
  }, []);

  useEffect(() => {
    if (activeSubTab === 'security') fetchLoginActivity();
    if (activeSubTab === 'blocked') fetchBlockedUsers();
    if (activeSubTab === 'hidden') fetchHiddenWords();
  }, [activeSubTab]);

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
      if (response.data) setUserSettings(prev => ({ ...prev, ...response.data }));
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
      setUserSettings(prev => ({ ...prev, privacy: { ...prev.privacy, [key]: value } }));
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
      setUserSettings(prev => ({ ...prev, preferences: { ...prev.preferences, [key]: value } }));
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
      showToast('Passwords do not match', 'error'); return;
    }
    if (passwordForm.newPassword.length < 8) {
      showToast('Password must be at least 8 characters', 'error'); return;
    }
    try {
      await axios.post(`${BACKEND}/api/settings/change-password`, {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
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
      setUserSettings(prev => ({ ...prev, loginActivity: prev.loginActivity.filter(s => s._id !== sessionId) }));
      showToast('Session revoked');
    } catch (error) {
      showToast('Failed to revoke session', 'error');
    }
  };

  const fetchBlockedUsers = async () => {
    try {
      const response = await axios.get(`${BACKEND}/api/settings/blocked`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setBlockedUsers(response.data.users || []);
    } catch (error) {
      console.error("Error fetching blocked users:", error);
    }
  };

  const unblockUser = async (userId) => {
    try {
      await axios.delete(`${BACKEND}/api/settings/blocked/${userId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setBlockedUsers(prev => prev.filter(u => u._id !== userId));
      showToast('User unblocked');
    } catch (error) {
      showToast('Failed to unblock user', 'error');
    }
  };

  const fetchHiddenWords = async () => {
    try {
      const response = await axios.get(`${BACKEND}/api/settings/hidden-words`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setHiddenWords(response.data.words || []);
    } catch (error) {
      console.error("Error fetching hidden words:", error);
    }
  };

  const addHiddenWord = async () => {
    if (!newHiddenWord.trim()) return;
    try {
      await axios.post(`${BACKEND}/api/settings/hidden-words`, { word: newHiddenWord.trim() }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setHiddenWords(prev => [...prev, newHiddenWord.trim()]);
      setNewHiddenWord('');
      showToast('Word added');
    } catch (error) {
      showToast('Failed to add word', 'error');
    }
  };

  const removeHiddenWord = async (word) => {
    try {
      await axios.delete(`${BACKEND}/api/settings/hidden-words/${encodeURIComponent(word)}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setHiddenWords(prev => prev.filter(w => w !== word));
      showToast('Word removed');
    } catch (error) {
      showToast('Failed to remove word', 'error');
    }
  };

  const submitFeedback = async () => {
    if (!feedbackForm.subject || !feedbackForm.message) {
      showToast('Please fill in all fields', 'error'); return;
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

  const submitReport = async () => {
    if (!reportForm.category || !reportForm.description) {
      showToast('Please fill in all required fields', 'error'); return;
    }
    try {
      await axios.post(`${BACKEND}/api/support/report`, reportForm, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast('Report submitted successfully');
      setReportForm({ category: '', description: '', email: '' });
    } catch (error) {
      showToast('Failed to submit report', 'error');
    }
  };

  const submitContact = async () => {
    if (!contactForm.name || !contactForm.email || !contactForm.message) {
      showToast('Please fill in all required fields', 'error'); return;
    }
    try {
      await axios.post(`${BACKEND}/api/support/contact`, contactForm, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast('Message sent successfully');
      setContactForm({ name: '', email: '', subject: '', message: '' });
    } catch (error) {
      showToast('Failed to send message', 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${BACKEND}/api/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
    } catch (error) { console.error("Error logging out:", error); }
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

  const goBack = () => {
    if (activeSubTab) {
      setActiveSubTab(null);
    } else if (activeTab) {
      setActiveTab(null);
    }
    setSearchQuery('');
  };

  // ─── SEARCH ───
  const getAllSearchableItems = () => {
    const items = [
      { label: 'Profile Overview', tab: 'account', sub: 'overview', icon: <User size={18} />, type: 'subtab' },
      { label: 'Manage, Switch & Add Accounts', tab: 'account', sub: 'manage', icon: <Briefcase size={18} />, type: 'subtab' },
      { label: 'Login Activity & Security', tab: 'account', sub: 'security', icon: <Shield size={18} />, type: 'subtab' },
      { label: 'Balance & Payouts', tab: 'account', sub: 'wallet', icon: <Zap size={18} />, type: 'subtab' },
      { label: 'Change Password', tab: 'account', sub: 'password', icon: <Lock size={18} />, type: 'subtab' },
      { label: 'Subscription', tab: 'account', sub: 'subscription', icon: <Newspaper size={18} />, type: 'subtab' },
      { label: 'Delete Account', tab: 'account', sub: 'delete', icon: <Trash size={18} />, type: 'subtab' },
      { label: 'Private Account', tab: 'privacy', sub: null, icon: <ShieldAlert size={18} />, type: 'toggle' },
      { label: 'Profile Visibility', tab: 'privacy', sub: null, icon: <Eye size={18} />, type: 'toggle' },
      { label: 'Allow Comments', tab: 'privacy', sub: null, icon: <MessageCircle size={18} />, type: 'toggle' },
      { label: 'Direct Messages', tab: 'privacy', sub: null, icon: <Mail size={18} />, type: 'toggle' },
      { label: 'Allow Downloads', tab: 'privacy', sub: null, icon: <Download size={18} />, type: 'toggle' },
      { label: 'Blocked Accounts', tab: 'privacy', sub: 'blocked', icon: <Ban size={18} />, type: 'subtab' },
      { label: 'Hidden Words & Filters', tab: 'privacy', sub: 'hidden', icon: <Filter size={18} />, type: 'subtab' },
      { label: 'View History', tab: 'privacy', sub: null, icon: <History size={18} />, type: 'toggle' },
      { label: 'Download Your Data', tab: 'privacy', sub: 'data', icon: <Database size={18} />, type: 'subtab' },
      { label: 'Theme', tab: 'preferences', sub: null, icon: <Palette size={18} />, type: 'action', action: 'theme' },
      { label: 'Autoplay', tab: 'preferences', sub: null, icon: <Video size={18} />, type: 'toggle' },
      { label: 'High Quality Upload', tab: 'preferences', sub: null, icon: <Monitor size={18} />, type: 'toggle' },
      { label: 'Data Saver', tab: 'preferences', sub: null, icon: <Smartphone size={18} />, type: 'toggle' },
      { label: 'Notifications', tab: 'preferences', sub: null, icon: <Bell size={18} />, type: 'toggle' },
      { label: 'Report a Problem', tab: 'support', sub: 'report', icon: <AlertTriangle size={18} />, type: 'subtab' },
      { label: 'Help Center', tab: 'support', sub: null, icon: <BookOpen size={18} />, type: 'external', url: 'https://help.mintza.com' },
      { label: 'Creator Portal', tab: 'support', sub: null, icon: <Users size={18} />, type: 'external', url: 'https://creators.mintza.com' },
      { label: 'Community Guidelines', tab: 'support', sub: null, icon: <ShieldAlert size={18} />, type: 'external', url: 'https://mintza.com/guidelines' },
      { label: 'Contact Us', tab: 'support', sub: 'contact', icon: <MessageCircle size={18} />, type: 'subtab' },
      { label: 'Send Feedback', tab: 'support', sub: 'feedback', icon: <Send size={18} />, type: 'subtab' },
      { label: 'Terms of Service', tab: 'about', sub: null, icon: <FileText size={18} />, type: 'external', url: 'https://mintza.com/terms' },
      { label: 'Privacy Policy', tab: 'about', sub: null, icon: <Copyright size={18} />, type: 'external', url: 'https://mintza.com/privacy' },
      { label: 'Cookie Policy', tab: 'about', sub: null, icon: <Cookie size={18} />, type: 'external', url: 'https://mintza.com/cookies' },
      { label: 'Copyright Policy', tab: 'about', sub: null, icon: <ShieldAlert size={18} />, type: 'external', url: 'https://mintza.com/copyright' },
      { label: 'About MintZa', tab: 'about', sub: null, icon: <Globe size={18} />, type: 'external', url: 'https://about.mintza.com' },
      { label: 'Careers', tab: 'about', sub: null, icon: <Briefcase size={18} />, type: 'external', url: 'https://careers.mintza.com' },
      { label: 'Developers', tab: 'about', sub: null, icon: <Code size={18} />, type: 'external', url: 'https://developers.mintza.com' },
    ];
    if (!searchQuery) return [];
    return items.filter(item => item.label.toLowerCase().includes(searchQuery.toLowerCase()));
  };

  const searchResults = getAllSearchableItems();

  const handleSearchClick = (item) => {
    setSearchQuery('');
    if (item.type === 'external') {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    } else if (item.type === 'subtab') {
      setActiveTab(item.tab);
      setActiveSubTab(item.sub);
    } else if (item.type === 'action' && item.action === 'theme') {
      setShowThemeModal(true);
    } else {
      setActiveTab(item.tab);
      setActiveSubTab(null);
    }
  };

  // ─── UI COMPONENTS ───
  const Toggle = ({ value, onChange }) => (
    <button onClick={() => onChange(!value)} className="flex-shrink-0 transition-all duration-200">
      {value ? <ToggleRight size={36} className="text-mintza-accent" /> : <ToggleLeft size={36} className="text-mintza-muted" />}
    </button>
  );

  const SettingsRow = ({ icon, label, subLabel, children, onClick, danger, external }) => (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-200 group ${
        danger ? 'border-red-900/50 hover:bg-red-900/20' : 'border-mintza-border hover:bg-mintza-secondary/50 bg-mintza-secondary/20'
      }`}
    >
      <div className="flex items-center gap-4 min-w-0">
        <div className={`flex-shrink-0 ${danger ? 'text-red-400' : 'text-mintza-muted'}`}>{icon}</div>
        <div className="flex flex-col items-start min-w-0">
          <span className={`font-medium text-left ${danger ? 'text-red-400' : 'text-mintza-text'}`}>{label}</span>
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

  const SectionHeader = ({ children }) => (
    <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider">{children}</h3>
  );

  const InputField = ({ label, type = 'text', value, onChange, placeholder, rows }) => {
    const cls = "w-full bg-mintza-dark/50 border border-mintza-border rounded-lg px-3 py-2 text-mintza-text placeholder-mintza-muted focus:outline-none focus:ring-2 focus:ring-mintza-accent";
    return (
      <div>
        {label && <label className="text-sm text-mintza-muted block mb-1">{label}</label>}
        {rows ? (
          <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows} className={`${cls} resize-none`} />
        ) : (
          <input type={type} value={value} onChange={onChange} placeholder={placeholder} className={cls} />
        )}
      </div>
    );
  };

  const ActionButton = ({ children, onClick, variant = 'primary', disabled, className = '' }) => {
    const base = "px-6 py-2 rounded-lg font-medium transition-colors text-white";
    const variants = {
      primary: "bg-mintza-accent hover:bg-mintza-accent/80",
      danger: "bg-red-600 hover:bg-red-700",
      gradient: "bg-gradient-to-r from-mintza-primary to-mintza-accent hover:shadow-lg hover:shadow-mintza-accent/20",
    };
    return (
      <button onClick={onClick} disabled={disabled}
        className={`${base} ${variants[variant]} disabled:opacity-40 disabled:cursor-not-allowed ${className}`}>
        {children}
      </button>
    );
  };

  // ─── SUB-TAB RENDERERS ───

  const renderOverviewSubTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6">
        <div className="flex items-start gap-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-mintza-primary to-mintza-accent flex items-center justify-center text-white text-2xl font-bold flex-shrink-0 overflow-hidden">
            {userSettings.profileImage ? (
              <img src={userSettings.profileImage} alt="" className="w-full h-full object-cover" />
            ) : (userSettings.username?.[0]?.toUpperCase() || 'G')}
          </div>
          <div className="flex-1 space-y-3 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xl font-bold text-white">{userSettings.username}</span>
              {userSettings.verified && <CheckCircle size={18} className="text-mintza-accent flex-shrink-0" />}
              {userSettings.isCreator && <span className="text-xs bg-mintza-accent/20 text-mintza-accent px-2 py-0.5 rounded-full">Creator</span>}
            </div>
            <InputField value={userSettings.username} onChange={e => setUserSettings(p => ({ ...p, username: e.target.value }))} placeholder="Username" />
            <InputField type="email" value={userSettings.email} onChange={e => setUserSettings(p => ({ ...p, email: e.target.value }))} placeholder="Email" />
            <InputField value={userSettings.bio} onChange={e => setUserSettings(p => ({ ...p, bio: e.target.value }))} placeholder="Bio" rows={2} />
            <ActionButton onClick={() => updateProfile({ username: userSettings.username, email: userSettings.email, bio: userSettings.bio })}>
              Save Changes
            </ActionButton>
          </div>
        </div>
      </div>
    </div>
  );

  const renderManageSubTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2"><User size={20} className="text-mintza-accent" /> Current Account</h3>
        <div className="flex items-center gap-4 p-4 bg-mintza-dark/30 rounded-xl border border-mintza-accent/30">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-mintza-primary to-mintza-accent flex items-center justify-center text-white font-bold">
            {userSettings.username?.[0]?.toUpperCase() || 'G'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-medium text-white truncate">{userSettings.username}</div>
            <div className="text-sm text-mintza-muted truncate">{userSettings.email || 'No email set'}</div>
          </div>
          <span className="text-xs bg-green-900/30 text-green-400 px-2 py-0.5 rounded-full">Active</span>
        </div>
      </div>

      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2"><UserPlus size={20} className="text-mintza-accent" /> Add Account</h3>
        <p className="text-sm text-mintza-muted">Add another account to quickly switch between them without logging out.</p>
        <ActionButton onClick={() => { localStorage.removeItem('token'); window.location.href = '/login'; }} variant="primary">
          <span className="flex items-center gap-2"><UserPlus size={18} /> Log in to Another Account</span>
        </ActionButton>
      </div>

      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2"><QrCode size={20} className="text-mintza-accent" /> QR Code Login</h3>
        <p className="text-sm text-mintza-muted">Use the MintZa app on your phone to scan this QR code and log in instantly.</p>
        <div className="flex justify-center py-4">
          <div className="w-40 h-40 bg-white rounded-xl flex items-center justify-center">
            <QrCode size={120} className="text-mintza-dark" />
          </div>
        </div>
      </div>
    </div>
  );

  const renderSecuritySubTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <p className="text-sm text-mintza-muted">Manage your active sessions and login activity</p>
        <button onClick={fetchLoginActivity} className="text-sm text-mintza-accent hover:underline flex items-center gap-1">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>
      {userSettings.loginActivity.length === 0 ? (
        <div className="bg-mintza-secondary/20 border border-mintza-border rounded-xl p-8 text-center">
          <Shield size={48} className="mx-auto mb-3 text-mintza-muted opacity-30" />
          <p className="text-mintza-muted">Click refresh to load your active sessions</p>
        </div>
      ) : (
        <div className="space-y-3">
          {userSettings.loginActivity.map(session => (
            <div key={session._id} className="flex items-center justify-between bg-mintza-secondary/20 border border-mintza-border rounded-xl p-4">
              <div className="flex items-center gap-3 min-w-0">
                <Smartphone size={18} className="text-mintza-muted flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-mintza-text truncate">{session.device || 'Unknown Device'}</div>
                  <div className="text-xs text-mintza-muted">{session.ip} • {new Date(session.createdAt).toLocaleString()}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {session.current ? (
                  <span className="text-xs bg-green-900/30 text-green-400 px-2 py-0.5 rounded-full">Current</span>
                ) : (
                  <button onClick={() => revokeSession(session._id)} className="text-xs text-red-400 hover:text-red-300 px-2 py-1 rounded-lg hover:bg-red-900/20 transition-colors">Revoke</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="bg-yellow-900/20 border border-yellow-900/40 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle size={18} className="text-yellow-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-yellow-300 font-medium">Suspicious activity?</p>
          <p className="text-sm text-mintza-muted">If you don't recognize a session, revoke it immediately and change your password.</p>
          <button onClick={() => setActiveSubTab('password')} className="text-sm text-mintza-accent hover:underline mt-1">Change Password →</button>
        </div>
      </div>
    </div>
  );

  const renderWalletSubTab = () => (
    <div className="space-y-6 animate-fadeIn">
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
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-white">Request Payout</h3>
        <p className="text-sm text-mintza-muted">Minimum payout amount is $10. Payouts are processed within 3-5 business days.</p>
        <ActionButton onClick={requestPayout} disabled={userSettings.wallet.balance < 10}>
          Request Payout (Min $10)
        </ActionButton>
        {userSettings.wallet.balance < 10 && (
          <p className="text-xs text-mintza-muted">You need ${(10 - userSettings.wallet.balance).toFixed(2)} more to request a payout</p>
        )}
      </div>
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-3">
        <h3 className="text-lg font-semibold text-white">Earning Tips</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { icon: <Video size={18} />, title: 'Post consistently', desc: 'Regular uploads boost your visibility' },
            { icon: <Users size={18} />, title: 'Grow your audience', desc: 'More followers means more earning potential' },
            { icon: <MessageCircle size={18} />, title: 'Engage with fans', desc: 'Comments and likes increase algorithm ranking' },
            { icon: <Zap size={18} />, title: 'Go live', desc: 'Live streams earn tips and gifts in real-time' },
          ].map((tip, i) => (
            <div key={i} className="flex items-start gap-3 p-3 bg-mintza-dark/20 rounded-lg">
              <div className="text-mintza-accent flex-shrink-0 mt-0.5">{tip.icon}</div>
              <div>
                <div className="text-sm font-medium text-white">{tip.title}</div>
                <div className="text-xs text-mintza-muted">{tip.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderPasswordSubTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-4 max-w-lg">
        <div className="flex items-center gap-3 mb-2">
          <ShieldCheck size={24} className="text-mintza-accent" />
          <div>
            <h3 className="text-lg font-semibold text-white">Update Password</h3>
            <p className="text-sm text-mintza-muted">Use a strong, unique password you don't use elsewhere</p>
          </div>
        </div>
        <InputField label="Current Password" type="password" value={passwordForm.currentPassword} onChange={e => setPasswordForm(p => ({ ...p, currentPassword: e.target.value }))} placeholder="Enter current password" />
        <InputField label="New Password" type="password" value={passwordForm.newPassword} onChange={e => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))} placeholder="Enter new password" />
        <InputField label="Confirm New Password" type="password" value={passwordForm.confirmPassword} onChange={e => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))} placeholder="Confirm new password" />
        <ActionButton onClick={changePassword}>Update Password</ActionButton>
      </div>
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 max-w-lg">
        <h3 className="text-lg font-semibold text-white mb-3">Password Requirements</h3>
        <div className="space-y-2">
          {[
            { label: 'At least 8 characters', met: passwordForm.newPassword.length >= 8 },
            { label: 'Contains a number', met: /\d/.test(passwordForm.newPassword) },
            { label: 'Contains uppercase letter', met: /[A-Z]/.test(passwordForm.newPassword) },
            { label: 'Passwords match', met: passwordForm.newPassword.length > 0 && passwordForm.newPassword === passwordForm.confirmPassword },
          ].map((req, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              {req.met ? <Check size={16} className="text-green-400" /> : <X size={16} className="text-mintza-muted" />}
              <span className={req.met ? 'text-green-400' : 'text-mintza-muted'}>{req.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderSubscriptionSubTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-xl font-bold text-white">Current Plan: {userSettings.subscription.plan}</div>
            {userSettings.subscription.renewalDate && <div className="text-sm text-mintza-muted">Renews {new Date(userSettings.subscription.renewalDate).toLocaleDateString()}</div>}
          </div>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${userSettings.subscription.plan === 'Free' ? 'bg-mintza-muted/20 text-mintza-muted' : 'bg-mintza-accent/20 text-mintza-accent'}`}>
            {userSettings.subscription.plan}
          </span>
        </div>
        <ActionButton variant="gradient" onClick={() => window.location.href = '/subscribe'}>
          {userSettings.subscription.plan === 'Free' ? 'Upgrade Plan' : 'Manage Subscription'}
        </ActionButton>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { plan: 'Free', price: '$0', features: ['Basic profile', 'Standard quality', 'Limited analytics'] },
          { plan: 'Pro', price: '$9.99/mo', features: ['HD uploads', 'Advanced analytics', 'No ads', 'Priority support'] },
          { plan: 'Business', price: '$29.99/mo', features: ['4K uploads', 'Full analytics', 'No ads', 'API access', 'Dedicated support'] },
        ].map((p, i) => (
          <div key={i} className={`rounded-2xl border p-5 ${p.plan === userSettings.subscription.plan ? 'border-mintza-accent bg-mintza-accent/5' : 'border-mintza-border bg-mintza-secondary/20'}`}>
            <div className="text-lg font-bold text-white">{p.plan}</div>
            <div className="text-2xl font-bold text-mintza-accent mb-3">{p.price}</div>
            <ul className="space-y-1">
              {p.features.map((f, j) => (
                <li key={j} className="text-sm text-mintza-muted flex items-center gap-2"><Check size={14} className="text-green-400" />{f}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );

  const renderDeleteSubTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-red-900/20 border border-red-900/40 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <AlertTriangle size={28} className="text-red-400" />
          <h3 className="text-xl font-bold text-red-400">Danger Zone</h3>
        </div>
        <p className="text-mintza-muted mb-4">This action is <strong className="text-red-400">permanent and irreversible</strong>. Once your account is deleted:</p>
        <ul className="space-y-2 mb-6">
          {[
            'All your videos, comments, and likes will be permanently removed',
            'Your followers and following lists will be deleted',
            'Any remaining wallet balance will be forfeited',
            'Your username will be released and may be taken by others',
            'You will not be able to sign up with the same email for 30 days',
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-mintza-muted">
              <X size={16} className="text-red-400 flex-shrink-0 mt-0.5" />{item}
            </li>
          ))}
        </ul>
        <ActionButton variant="danger" onClick={deleteAccount}>Permanently Delete My Account</ActionButton>
      </div>
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-2">Before you go...</h3>
        <p className="text-sm text-mintza-muted mb-4">Consider these alternatives:</p>
        <div className="space-y-3">
          <SettingsRow icon={<EyeOff size={20} />} label="Deactivate instead" subLabel="Temporarily hide your account" onClick={() => setActiveSubTab(null)} />
          <SettingsRow icon={<Download size={20} />} label="Download your data" subLabel="Get a copy of everything first" onClick={() => setActiveSubTab('data')} />
          <SettingsRow icon={<MessageCircle size={20} />} label="Contact support" subLabel="We may be able to help" onClick={() => { setActiveTab('support'); setActiveSubTab('contact'); }} />
        </div>
      </div>
    </div>
  );

  const renderBlockedSubTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <p className="text-sm text-mintza-muted">Blocked users cannot view your profile, videos, or send you messages. You can unblock them at any time.</p>
      {blockedUsers.length === 0 ? (
        <div className="bg-mintza-secondary/20 border border-mintza-border rounded-xl p-8 text-center">
          <Ban size={48} className="mx-auto mb-3 text-mintza-muted opacity-30" />
          <p className="text-mintza-muted mb-1">No blocked accounts</p>
          <p className="text-sm text-mintza-muted">When you block someone, they'll appear here</p>
        </div>
      ) : (
        <div className="space-y-3">
          {blockedUsers.map(user => (
            <div key={user._id} className="flex items-center justify-between bg-mintza-secondary/20 border border-mintza-border rounded-xl p-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-mintza-accent/20 flex items-center justify-center text-mintza-accent font-bold flex-shrink-0">
                  {user.username?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-mintza-text truncate">{user.username}</div>
                  <div className="text-xs text-mintza-muted">Blocked on {new Date(user.blockedAt).toLocaleDateString()}</div>
                </div>
              </div>
              <button onClick={() => unblockUser(user._id)} className="text-sm text-mintza-accent hover:underline px-3 py-1 rounded-lg hover:bg-mintza-accent/10 transition-colors">
                Unblock
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderHiddenSubTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <p className="text-sm text-mintza-muted">Comments and captions containing these words will be automatically filtered from your experience.</p>
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-white">Add Hidden Words</h3>
        <div className="flex gap-3">
          <input
            type="text" value={newHiddenWord} onChange={e => setNewHiddenWord(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addHiddenWord()}
            placeholder="Enter a word or phrase" className="flex-1 bg-mintza-dark/50 border border-mintza-border rounded-lg px-3 py-2 text-mintza-text placeholder-mintza-muted focus:outline-none focus:ring-2 focus:ring-mintza-accent"
          />
          <ActionButton onClick={addHiddenWord}><Plus size={18} /></ActionButton>
        </div>
      </div>
      {hiddenWords.length === 0 ? (
        <div className="bg-mintza-secondary/20 border border-mintza-border rounded-xl p-8 text-center">
          <Filter size={48} className="mx-auto mb-3 text-mintza-muted opacity-30" />
          <p className="text-mintza-muted mb-1">No hidden words</p>
          <p className="text-sm text-mintza-muted">Add words above to filter them from comments and captions</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-mintza-muted">{hiddenWords.length} hidden word{hiddenWords.length !== 1 ? 's' : ''}</span>
            <button onClick={async () => {
              if (!window.confirm('Remove all hidden words?')) return;
              setHiddenWords([]);
              showToast('All hidden words removed');
            }} className="text-sm text-red-400 hover:underline">Clear All</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {hiddenWords.map((word, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 bg-mintza-secondary/50 border border-mintza-border rounded-full px-3 py-1.5 text-sm text-mintza-text">
                {word}
                <button onClick={() => removeHiddenWord(word)} className="text-mintza-muted hover:text-red-400 transition-colors"><X size={14} /></button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderDataSubTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <Database size={24} className="text-mintza-accent" />
          <div>
            <h3 className="text-lg font-semibold text-white">Download Your Data</h3>
            <p className="text-sm text-mintza-muted">Get a copy of everything you've shared on MintZa</p>
          </div>
        </div>
        <p className="text-sm text-mintza-muted mb-4">Your data package will include:</p>
        <ul className="space-y-2 mb-6">
          {[
            'Profile information and settings',
            'All uploaded videos and thumbnails',
            'Comments and likes history',
            'Direct messages',
            'Login history',
            'Wallet and transaction history',
            'Blocked accounts list',
          ].map((item, i) => (
            <li key={i} className="flex items-center gap-2 text-sm text-mintza-muted">
              <Check size={14} className="text-green-400 flex-shrink-0" />{item}
            </li>
          ))}
        </ul>
        <ActionButton onClick={downloadData} variant="gradient">
          <span className="flex items-center gap-2"><Download size={18} /> Request Data Download</span>
        </ActionButton>
      </div>
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6">
        <div className="flex items-center gap-3">
          <Info size={20} className="text-mintza-muted" />
          <p className="text-sm text-mintza-muted">It may take up to 24 hours to prepare your data package. You'll receive a notification when it's ready to download.</p>
        </div>
      </div>
    </div>
  );

  const renderReportSubTab = () => (
    <div className="space-y-6 animate-fadeIn max-w-lg">
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <Flag size={24} className="text-mintza-accent" />
          <div>
            <h3 className="text-lg font-semibold text-white">Report a Problem</h3>
            <p className="text-sm text-mintza-muted">Let us know what's going wrong</p>
          </div>
        </div>
        <div>
          <label className="text-sm text-mintza-muted block mb-1">Category *</label>
          <select
            value={reportForm.category} onChange={e => setReportForm(p => ({ ...p, category: e.target.value }))}
            className="w-full bg-mintza-dark/50 border border-mintza-border rounded-lg px-3 py-2 text-mintza-text focus:outline-none focus:ring-2 focus:ring-mintza-accent"
          >
            <option value="">Select a category</option>
            <option value="bug">Bug / Technical Issue</option>
            <option value="account">Account Problem</option>
            <option value="content">Inappropriate Content</option>
            <option value="harassment">Harassment or Bullying</option>
            <option value="copyright">Copyright Violation</option>
            <option value="other">Other</option>
          </select>
        </div>
        <InputField label="Description *" value={reportForm.description} onChange={e => setReportForm(p => ({ ...p, description: e.target.value }))} placeholder="Describe the issue in detail..." rows={5} />
        <InputField label="Contact Email" type="email" value={reportForm.email} onChange={e => setReportForm(p => ({ ...p, email: e.target.value }))} placeholder="Optional — for follow-up" />
        <ActionButton onClick={submitReport}>Submit Report</ActionButton>
      </div>
    </div>
  );

  const renderContactSubTab = () => (
    <div className="space-y-6 animate-fadeIn max-w-lg">
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <MessageCircle size={24} className="text-mintza-accent" />
          <div>
            <h3 className="text-lg font-semibold text-white">Get in Touch</h3>
            <p className="text-sm text-mintza-muted">We'll get back to you as soon as possible</p>
          </div>
        </div>
        <InputField label="Name *" value={contactForm.name} onChange={e => setContactForm(p => ({ ...p, name: e.target.value }))} placeholder="Your name" />
        <InputField label="Email *" type="email" value={contactForm.email} onChange={e => setContactForm(p => ({ ...p, email: e.target.value }))} placeholder="your@email.com" />
        <InputField label="Subject" value={contactForm.subject} onChange={e => setContactForm(p => ({ ...p, subject: e.target.value }))} placeholder="What's this about?" />
        <InputField label="Message *" value={contactForm.message} onChange={e => setContactForm(p => ({ ...p, message: e.target.value }))} placeholder="Tell us more..." rows={5} />
        <ActionButton onClick={submitContact}>Send Message</ActionButton>
      </div>
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-3">
        <h3 className="text-lg font-semibold text-white">Other Ways to Reach Us</h3>
        <div className="space-y-2">
          {[
            { icon: <Mail size={18} />, label: 'Email', value: 'support@mintza.com' },
            { icon: <AtSign size={18} />, label: 'Twitter / X', value: '@MintZaHelp' },
            { icon: <Globe2 size={18} />, label: 'Help Center', value: 'help.mintza.com' },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 p-3 bg-mintza-dark/20 rounded-lg">
              <div className="text-mintza-accent">{item.icon}</div>
              <div>
                <div className="text-xs text-mintza-muted">{item.label}</div>
                <div className="text-sm text-white">{item.value}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderFeedbackSubTab = () => (
    <div className="space-y-6 animate-fadeIn max-w-lg">
      <div className="bg-mintza-secondary/20 border border-mintza-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3 mb-2">
          <Send size={24} className="text-mintza-accent" />
          <div>
            <h3 className="text-lg font-semibold text-white">Share Your Feedback</h3>
            <p className="text-sm text-mintza-muted">Help us make MintZa better for everyone</p>
          </div>
        </div>
        <InputField label="Subject *" value={feedbackForm.subject} onChange={e => setFeedbackForm(p => ({ ...p, subject: e.target.value }))} placeholder="What's your feedback about?" />
        <InputField label="Message *" value={feedbackForm.message} onChange={e => setFeedbackForm(p => ({ ...p, message: e.target.value }))} placeholder="Tell us what you think..." rows={5} />
        <ActionButton onClick={submitFeedback}>Submit Feedback</ActionButton>
      </div>
    </div>
  );

  const renderSubTabContent = () => {
    switch (activeSubTab) {
      case 'overview': return renderOverviewSubTab();
      case 'manage': return renderManageSubTab();
      case 'security': return renderSecuritySubTab();
      case 'wallet': return renderWalletSubTab();
      case 'password': return renderPasswordSubTab();
      case 'subscription': return renderSubscriptionSubTab();
      case 'delete': return renderDeleteSubTab();
      case 'blocked': return renderBlockedSubTab();
      case 'hidden': return renderHiddenSubTab();
      case 'data': return renderDataSubTab();
      case 'report': return renderReportSubTab();
      case 'contact': return renderContactSubTab();
      case 'feedback': return renderFeedbackSubTab();
      default: return null;
    }
  };

  // ─── TAB RENDERERS (lists of sub-items) ───

  const renderAccountTab = () => (
    <div className="space-y-6 animate-fadeIn">
      <section className="space-y-3">
        <SectionHeader>Account</SectionHeader>
        <SettingsRow icon={<User size={20} />} label="Profile Overview" subLabel="Edit your name, email, bio, and profile picture" onClick={() => setActiveSubTab('overview')} />
        <SettingsRow icon={<Briefcase size={20} />} label="Manage, Switch & Add Accounts" subLabel="Manage multiple accounts and quick-switch between them" onClick={() => setActiveSubTab('manage')} />
      </section>
      <section className="space-y-3">
        <SectionHeader>Security</SectionHeader>
        <SettingsRow icon={<Shield size={20} />} label="Login Activity & Security" subLabel="View active sessions and revoke unauthorized access" onClick={() => setActiveSubTab('security')} />
        <SettingsRow icon={<Lock size={20} />} label="Change Password" subLabel="Update your password to keep your account secure" onClick={() => setActiveSubTab('password')} />
      </section>
      <section className="space-y-3">
        <SectionHeader>Financial</SectionHeader>
        <SettingsRow icon={<Zap size={20} />} label="Balance & Payouts" subLabel={`Current balance: $${userSettings.wallet.balance.toFixed(2)}`} onClick={() => setActiveSubTab('wallet')} />
        <SettingsRow icon={<Newspaper size={20} />} label="Subscription" subLabel={`Current plan: ${userSettings.subscription.plan}`} onClick={() => setActiveSubTab('subscription')} />
      </section>
      <section className="space-y-3 pt-4 border-t border-red-900/30">
        <SectionHeader className="text-red-400/60">Danger Zone</SectionHeader>
        <SettingsRow icon={<Trash size={20} />} label="Delete Account" subLabel="Permanently delete your account and all associated data" danger onClick={() => setActiveSubTab('delete')} />
      </section>
    </div>
  );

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
        <SectionHeader>Visibility</SectionHeader>
        <SettingsRow icon={<ShieldAlert size={20} />} label="Private Account" subLabel="Only approved followers can see your content">
          <Toggle value={userSettings.privacy.privateAccount} onChange={v => updatePrivacy('privateAccount', v)} />
        </SettingsRow>
        <SettingsRow icon={<Eye size={20} />} label="Profile Visibility" subLabel={`Currently: ${userSettings.privacy.profileVisibility}`} onClick={() => {
          const next = userSettings.privacy.profileVisibility === 'public' ? 'followers' : userSettings.privacy.profileVisibility === 'followers' ? 'private' : 'public';
          updatePrivacy('profileVisibility', next);
        }} />
      </section>
      <section className="space-y-3">
        <SectionHeader>Interactions</SectionHeader>
        <SettingsRow icon={<MessageCircle size={20} />} label="Allow Comments" subLabel="Let others comment on your videos">
          <Toggle value={userSettings.privacy.allowComments} onChange={v => updatePrivacy('allowComments', v)} />
        </SettingsRow>
        <SettingsRow icon={<Hash size={20} />} label="Mentions & Tags" subLabel="Allow others to mention or tag you">
          <Toggle value={true} onChange={() => {}} />
        </SettingsRow>
        <SettingsRow icon={<Mail size={20} />} label="Direct Messages" subLabel="Allow people to send you direct messages">
          <Toggle value={userSettings.privacy.allowDirectMessages} onChange={v => updatePrivacy('allowDirectMessages', v)} />
        </SettingsRow>
        <SettingsRow icon={<Download size={20} />} label="Allow Downloads" subLabel="Let others download your videos">
          <Toggle value={userSettings.privacy.allowDownloads} onChange={v => updatePrivacy('allowDownloads', v)} />
        </SettingsRow>
      </section>
      <section className="space-y-3">
        <SectionHeader>Content & Data</SectionHeader>
        <SettingsRow icon={<Ban size={20} />} label="Blocked Accounts" subLabel="Manage users you've blocked" onClick={() => setActiveSubTab('blocked')} />
        <SettingsRow icon={<Filter size={20} />} label="Hidden Words & Filters" subLabel="Filter out comments or content containing specific words" onClick={() => setActiveSubTab('hidden')} />
        <SettingsRow icon={<History size={20} />} label="View History" subLabel="Keep track of videos you've watched">
          <Toggle value={!userSettings.privacy.hideViewHistory} onChange={v => updatePrivacy('hideViewHistory', !v)} />
        </SettingsRow>
        <SettingsRow icon={<Database size={20} />} label="Download Your Data" subLabel="Get a copy of all your data from MintZa" onClick={() => setActiveSubTab('data')} />
      </section>
    </div>
  );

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
        <SectionHeader>Appearance</SectionHeader>
        <SettingsRow icon={<Palette size={20} />} label="Theme" subLabel={`Current: ${themes.find(t => t.id === currentTheme)?.name || 'Dark'}`} onClick={() => setShowThemeModal(true)} />
      </section>
      <section className="space-y-3">
        <SectionHeader>Playback</SectionHeader>
        <SettingsRow icon={<Video size={20} />} label="Autoplay" subLabel="Automatically play videos when scrolling">
          <Toggle value={userSettings.preferences.autoplay} onChange={v => updatePreferences('autoplay', v)} />
        </SettingsRow>
        <SettingsRow icon={<Monitor size={20} />} label="High Quality Upload" subLabel="Upload videos in the highest possible quality">
          <Toggle value={userSettings.preferences.highQuality} onChange={v => updatePreferences('highQuality', v)} />
        </SettingsRow>
        <SettingsRow icon={<Smartphone size={20} />} label="Data Saver" subLabel="Reduce data usage by lowering video quality">
          <Toggle value={userSettings.preferences.dataSaver} onChange={v => updatePreferences('dataSaver', v)} />
        </SettingsRow>
      </section>
      <section className="space-y-3">
        <SectionHeader>Notifications</SectionHeader>
        <SettingsRow icon={<Bell size={20} />} label="Push Notifications" subLabel="Receive push notifications for likes, comments, and follows">
          <Toggle value={userSettings.preferences.notifications} onChange={v => updatePreferences('notifications', v)} />
        </SettingsRow>
      </section>
    </div>
  );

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
        <SectionHeader>Get Help</SectionHeader>
        <SettingsRow icon={<AlertTriangle size={20} />} label="Report a Problem" subLabel="Let us know if something isn't working" onClick={() => setActiveSubTab('report')} />
        <SettingsRow icon={<BookOpen size={20} />} label="Help Center" subLabel="Browse frequently asked questions and guides" onClick={() => window.open('https://help.mintza.com', '_blank', 'noopener,noreferrer')} external />
        <SettingsRow icon={<Users size={20} />} label="Creator Portal" subLabel="Resources and tools for creators" onClick={() => window.open('https://creators.mintza.com', '_blank', 'noopener,noreferrer')} external />
      </section>
      <section className="space-y-3">
        <SectionHeader>Policies</SectionHeader>
        <SettingsRow icon={<ShieldAlert size={20} />} label="Community Guidelines" subLabel="Rules to keep MintZa safe and welcoming" onClick={() => window.open('https://mintza.com/guidelines', '_blank', 'noopener,noreferrer')} external />
        <SettingsRow icon={<Eye size={20} />} label="Transparency Center" subLabel="Learn how we moderate content and enforce policies" onClick={() => window.open('https://mintza.com/transparency', '_blank', 'noopener,noreferrer')} external />
      </section>
      <section className="space-y-3">
        <SectionHeader>Contact & Feedback</SectionHeader>
        <SettingsRow icon={<MessageCircle size={20} />} label="Contact Us" subLabel="Get in touch with our support team" onClick={() => setActiveSubTab('contact')} />
        <SettingsRow icon={<Send size={20} />} label="Send Feedback" subLabel="Share your thoughts and suggestions" onClick={() => setActiveSubTab('feedback')} />
      </section>
    </div>
  );

  const renderAboutTab = () => {
    const aboutSections = [
      { title: 'Legal & Policies', links: [
        { label: 'Terms of Service', icon: <FileText size={20} />, url: 'https://mintza.com/terms' },
        { label: 'Privacy Policy', icon: <Copyright size={20} />, url: 'https://mintza.com/privacy' },
        { label: 'Cookie Policy', icon: <Cookie size={20} />, url: 'https://mintza.com/cookies' },
        { label: 'Copyright Policy', icon: <ShieldAlert size={20} />, url: 'https://mintza.com/copyright' },
      ]},
      { title: 'Company', links: [
        { label: 'About MintZa', icon: <Globe size={20} />, url: 'https://about.mintza.com' },
        { label: 'Newsroom', icon: <Newspaper size={20} />, url: 'https://news.mintza.com' },
        { label: 'Careers', icon: <Briefcase size={20} />, url: 'https://careers.mintza.com' },
      ]},
      { title: 'For Business', links: [
        { label: 'Brand Resources', icon: <Package size={20} />, url: 'https://brand.mintza.com' },
        { label: 'Advertisers', icon: <Megaphone size={20} />, url: 'https://advertisers.mintza.com' },
        { label: 'Developers', icon: <Code size={20} />, url: 'https://developers.mintza.com' },
      ]},
      { title: 'Community', links: [
        { label: 'Virtual Items', icon: <Package size={20} />, url: 'https://virtual.mintza.com' },
        { label: 'Community Rules', icon: <Users size={20} />, url: 'https://community.mintza.com' },
        { label: 'Blog', icon: <FileText size={20} />, url: 'https://blog.mintza.com' },
      ]},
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
        {aboutSections.map((section, i) => (
          <section key={i} className="space-y-3">
            <SectionHeader>{section.title}</SectionHeader>
            {section.links.map((link, j) => (
              <SettingsRow key={j} icon={link.icon} label={link.label} onClick={() => window.open(link.url, '_blank', 'noopener,noreferrer')} external />
            ))}
          </section>
        ))}
        <div className="text-center py-6 text-mintza-muted text-sm">
          MintZa Version 1.0.0 • &copy; {new Date().getFullYear()} MintZa Inc. All rights reserved.
        </div>
      </div>
    );
  };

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

  // ─── SEARCH RESULTS VIEW ───
  const renderSearchResults = () => (
    <div className="space-y-2 animate-fadeIn">
      <h3 className="text-sm font-semibold text-mintza-muted uppercase tracking-wider mb-4">Search Results ({searchResults.length})</h3>
      {searchResults.length === 0 ? (
        <div className="text-center py-12 text-mintza-muted">
          <SearchIcon size={48} className="mx-auto mb-4 opacity-30" />
          <p>No results found for "{searchQuery}"</p>
        </div>
      ) : (
        searchResults.map((item, idx) => (
          <SettingsRow key={idx} icon={item.icon} label={item.label} onClick={() => handleSearchClick(item)} external={item.type === 'external'} />
        ))
      )}
    </div>
  );

  // ─── SHARED HEADER ───
  const renderHeader = (leftContent) => (
    <div className="flex items-center gap-4 px-6 py-4 border-b border-mintza-border sticky top-0 bg-mintza-card z-20">
      {leftContent}
      <div className="flex-1" />
      <div className="relative w-full max-w-xs">
        <input
          type="text" placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
          className="w-full bg-mintza-secondary text-mintza-text placeholder-mintza-muted border border-mintza-border rounded-full px-4 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-mintza-accent"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-mintza-muted hover:text-white"><X size={16} /></button>
        )}
      </div>
    </div>
  );

  // ─── SHARED FOOTER ───
  const renderFooter = () => (
    <div className="sticky bottom-0 bg-mintza-card border-t border-mintza-border px-6 py-3 z-30">
      <div className="max-w-3xl mx-auto flex items-center justify-between">
        <button onClick={handleLogout} className="flex items-center gap-2 text-red-400 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-900/20">
          <LogOut size={18} /><span className="text-sm font-medium">Log Out</span>
        </button>
        <span className="text-xs text-mintza-muted">MintZa v1.0.0</span>
      </div>
    </div>
  );

  // ─── THEME MODAL ───
  const renderThemeModal = () => (
    showThemeModal && (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-mintza-card rounded-2xl border border-mintza-border shadow-2xl p-6 w-full max-w-lg animate-fadeIn">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-white">Select Theme</h3>
            <button onClick={() => setShowThemeModal(false)} className="text-mintza-muted hover:text-white transition-colors p-2"><X size={24} /></button>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {themes.map(theme => (
              <button key={theme.id} onClick={() => { applyTheme(theme.id); setShowThemeModal(false); }}
                className={`relative p-4 rounded-xl border-2 transition-all duration-200 ${
                  currentTheme === theme.id ? 'bg-mintza-accent/20 border-mintza-accent' : 'bg-mintza-secondary/30 border-mintza-border hover:bg-mintza-secondary/50 hover:border-mintza-accent/50 hover:scale-105'
                }`}>
                <div className="w-12 h-12 rounded-full mx-auto flex items-center justify-center" style={{ background: theme.color, color: theme.textColor }}>
                  {React.cloneElement(theme.icon, { size: 24 })}
                </div>
                <span className="block mt-2 text-center text-sm font-semibold text-mintza-text">{theme.name}</span>
                {currentTheme === theme.id && <div className="absolute top-2 right-2 text-mintza-accent"><Check size={18} /></div>}
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  );

  // ─── TOAST ───
  const renderToast = () => (
    toast && (
      <div className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl shadow-lg font-medium text-sm animate-fadeIn ${
        toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-mintza-accent text-white'
      }`}>{toast.message}</div>
    )
  );

  // ─── MAIN RENDER ───

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-mintza-dark">
        <div className="animate-spin w-8 h-8 border-2 border-mintza-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  // Level 3: Sub-tab (full screen)
  if (activeSubTab) {
    const meta = subTabMeta[activeSubTab] || {};
    const parentTab = mainTabs.find(t => t.id === activeTab);
    return (
      <div className="flex flex-col min-h-screen bg-mintza-dark text-mintza-text font-sans">
        {renderHeader(
          <>
            <button onClick={goBack} className="text-mintza-muted hover:text-white transition-colors p-2 rounded-lg hover:bg-mintza-secondary/50">
              <ArrowLeft size={24} />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              {parentTab && React.cloneElement(parentTab.icon, { size: 20, className: 'text-mintza-muted flex-shrink-0' })}
              <span className="text-sm text-mintza-muted hidden sm:inline">{parentTab?.label}</span>
              <ChevronRight size={16} className="text-mintza-muted hidden sm:inline" />
              <span className="text-lg font-bold text-white truncate">{meta.label || activeSubTab}</span>
            </div>
          </>
        )}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-3xl mx-auto">
            {searchQuery ? renderSearchResults() : renderSubTabContent()}
          </div>
        </div>
        {renderFooter()}
        {renderThemeModal()}
        {renderToast()}
      </div>
    );
  }

  // Level 2: Tab (full screen)
  if (activeTab) {
    const currentTab = mainTabs.find(t => t.id === activeTab);
    return (
      <div className="flex flex-col min-h-screen bg-mintza-dark text-mintza-text font-sans">
        {renderHeader(
          <>
            <button onClick={goBack} className="text-mintza-muted hover:text-white transition-colors p-2 rounded-lg hover:bg-mintza-secondary/50">
              <ArrowLeft size={24} />
            </button>
            <div className="flex items-center gap-2">
              {React.cloneElement(currentTab.icon, { size: 24, className: 'text-mintza-accent' })}
              <span className="text-xl font-bold text-white">{currentTab.label}</span>
            </div>
          </>
        )}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-3xl mx-auto">
            {searchQuery ? renderSearchResults() : renderTabContent()}
          </div>
        </div>
        {renderFooter()}
        {renderThemeModal()}
        {renderToast()}
      </div>
    );
  }

  // Level 1: Main view
  return (
    <div className="flex flex-col min-h-screen bg-mintza-dark text-mintza-text font-sans">
      <div className="flex items-center justify-between px-6 py-4 border-b border-mintza-border sticky top-0 bg-mintza-card z-20">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br from-mintza-primary to-mintza-accent shadow-lg">
            <span className="text-white font-bold text-xl">M</span>
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">Settings & Privacy</span>
        </div>
        <div className="relative w-full max-w-sm ml-6">
          <input
            type="text" placeholder="Search settings..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-mintza-secondary text-mintza-text placeholder-mintza-muted border border-mintza-border rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-mintza-accent"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-mintza-muted pointer-events-none"><SearchIcon size={18} /></span>
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-mintza-muted hover:text-white"><X size={18} /></button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto">
          {searchQuery ? renderSearchResults() : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                {mainTabs.map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className="flex flex-col items-center gap-4 p-8 rounded-2xl border border-mintza-border bg-mintza-secondary/20 hover:bg-mintza-secondary/50 hover:border-mintza-accent/50 transition-all duration-200 group hover:scale-[1.02] active:scale-[0.98]">
                    <div className="w-16 h-16 rounded-2xl bg-mintza-accent/10 flex items-center justify-center text-mintza-accent group-hover:bg-mintza-accent/20 transition-colors">
                      {React.cloneElement(tab.icon, { size: 28 })}
                    </div>
                    <span className="text-lg font-semibold text-mintza-text group-hover:text-white transition-colors">{tab.label}</span>
                  </button>
                ))}
              </div>
              <div className="space-y-4">
                <SectionHeader>Quick Actions</SectionHeader>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <SettingsRow icon={<Palette size={20} />} label="Change Theme" subLabel={`Current: ${themes.find(t => t.id === currentTheme)?.name}`} onClick={() => setShowThemeModal(true)} />
                  <SettingsRow icon={<Lock size={20} />} label="Change Password" subLabel="Keep your account secure" onClick={() => { setActiveTab('account'); setActiveSubTab('password'); }} />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 bg-mintza-card border-t border-mintza-border px-6 py-3 z-30">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button onClick={handleLogout} className="flex items-center gap-2 text-red-400 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-900/20">
            <LogOut size={18} /><span className="text-sm font-medium">Log Out</span>
          </button>
          <span className="text-xs text-mintza-muted">MintZa v1.0.0 • &copy; {new Date().getFullYear()} MintZa Inc.</span>
        </div>
      </div>

      {renderThemeModal()}
      {renderToast()}
    </div>
  );
};

export default SettingsAndPrivacy;
