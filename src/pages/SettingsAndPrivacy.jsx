import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  User, Shield, Sun, Moon, Monitor, Palette, Check, X, ChevronRight,
  Lock, Bell, Download, Ban, History, Eye, Trash, EyeOff,
  AlertTriangle, LifeBuoy, BookOpen, MessageCircle, FileText, Globe,
  ShieldAlert, Database, Cookie, Send, Copyright, Package, Users, Zap, LogOut, Smartphone,
  Video, Mail, QrCode, Search as SearchIcon, Hash, Filter, Megaphone,
  Code, Briefcase, Newspaper, Package as Pkg,
  CheckCircle, Settings as SettingsIcon, ArrowLeft, ExternalLink, UserPlus, RefreshCw,
  Plus, MessageSquare, Flag, AtSign, Globe2, ShieldCheck, Info,
  LayoutDashboard, WifiOff, Sparkles
} from 'lucide-react';

import { BACKEND } from '../utils/api';

const api = (() => {
  const getToken = () => localStorage.getItem('token') || '';
  const getBase = () => {
    if (!BACKEND) return null;
    try { return BACKEND.replace(/\/+$/, ''); } catch { return null; }
  };
  const headers = () => ({
    headers: getToken() ? { Authorization: `Bearer ${getToken()}` } : {}
  });

  return {
    get: async (path) => {
      const base = getBase();
      if (!base) return null;
      try { return await axios.get(`${base}${path}`, headers()); }
      catch { return null; }
    },
    post: async (path, data) => {
      const base = getBase();
      if (!base) return { error: true };
      try { return await axios.post(`${base}${path}`, data, headers()); }
      catch (e) { return { error: true, msg: e.response?.data?.message }; }
    },
    patch: async (path, data) => {
      const base = getBase();
      if (!base) return { error: true };
      try { return await axios.patch(`${base}${path}`, data, headers()); }
      catch (e) { return { error: true, msg: e.response?.data?.message }; }
    },
    delete: async (path) => {
      const base = getBase();
      if (!base) return { error: true };
      try { return await axios.delete(`${base}${path}`, headers()); }
      catch { return { error: true }; }
    },
    getBlob: async (path) => {
      const base = getBase();
      if (!base) return null;
      try { return await axios.get(`${base}${path}`, { ...headers(), responseType: 'blob' }); }
      catch { return null; }
    },
    isReady: () => !!getBase(),
  };
})();

const SettingsAndPrivacy = () => {
  const [activeTab, setActiveTab] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentTheme, setCurrentTheme] = useState('dark');
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [apiReady, setApiReady] = useState(true);
  const [pageTransition, setPageTransition] = useState('idle');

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
    loginActivity: []
  });

  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [feedbackForm, setFeedbackForm] = useState({ subject: '', message: '' });
  const [reportForm, setReportForm] = useState({ category: '', description: '', email: '' });
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [hiddenWords, setHiddenWords] = useState([]);
  const [newHiddenWord, setNewHiddenWord] = useState('');

  const themes = [
  {
    id: "system",
    name: "System",
    icon: <Monitor size={20} />,
  },
  {
    id: "dark",
    name: "Midnight",
    icon: <Moon size={20} />,
    preview: { bg: "#0a0a0f", accent: "#10b981", text: "#ffffff" },
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    icon: <Palette size={20} />,
    preview: { bg: "#0a1628", accent: "#3b82f6", text: "#e2e8f0" },
  },
  {
    id: "purple",
    name: "Galaxy",
    icon: <Sparkles size={20} />,
    preview: { bg: "#0f0520", accent: "#a855f7", text: "#f3e8ff" },
  },
  {
    id: "sunset",
    name: "Sunset",
    icon: <Sun size={20} />,
    preview: { bg: "#1a0a0a", accent: "#f97316", text: "#fef3c7" },
  },
  {
    id: "light",
    name: "Daylight",
    icon: <Sun size={20} />,
    preview: { bg: "#f8fafc", accent: "#0ea5e9", text: "#0f172a" },
  },
];

  const mainTabs = [
    { id: 'account', label: 'Account', icon: <User size={22} />, gradient: 'from-blue-500 to-cyan-400' },
    { id: 'privacy', label: 'Privacy', icon: <Lock size={22} />, gradient: 'from-purple-500 to-pink-400' },
    { id: 'preferences', label: 'Preferences', icon: <SettingsIcon size={22} />, gradient: 'from-orange-500 to-amber-400' },
    { id: 'support', label: 'Support', icon: <LifeBuoy size={22} />, gradient: 'from-green-500 to-emerald-400' },
    { id: 'about', label: 'About', icon: <Globe size={22} />, gradient: 'from-rose-500 to-red-400' },
  ];

  const subTabMeta = {
    overview: { label: 'Profile', icon: <User size={20} />, parent: 'account' },
    manage: { label: 'Manage Accounts', icon: <Briefcase size={20} />, parent: 'account' },
    security: { label: 'Login Activity', icon: <Shield size={20} />, parent: 'account' },
    password: { label: 'Password', icon: <Lock size={20} />, parent: 'account' },
    subscription: { label: 'Subscription', icon: <Newspaper size={20} />, parent: 'account' },
    delete: { label: 'Delete Account', icon: <Trash size={20} />, parent: 'account' },
    blocked: { label: 'Blocked Accounts', icon: <Ban size={20} />, parent: 'privacy' },
    hidden: { label: 'Hidden Words', icon: <Filter size={20} />, parent: 'privacy' },
    data: { label: 'Download Data', icon: <Database size={20} />, parent: 'privacy' },
    report: { label: 'Report a Problem', icon: <AlertTriangle size={20} />, parent: 'support' },
    contact: { label: 'Contact Us', icon: <MessageCircle size={20} />, parent: 'support' },
    feedback: { label: 'Feedback', icon: <Send size={20} />, parent: 'support' },
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem('mintza-theme') || 'dark';
    applyTheme(savedTheme);
    if (!api.isReady()) {
      setApiReady(false);
      setLoading(false);
      return;
    }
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
    root.removeAttribute('data-theme');
    if (themeId !== 'system') {
      root.setAttribute('data-theme', themeId);
    } else {
      if (window.matchMedia?.('(prefers-color-scheme: light)').matches) {
        root.setAttribute('data-theme', 'light');
      } else {
        root.setAttribute('data-theme', 'dark');
      }
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast(null), 3000);
  };

  const navigateTo = (tab, sub = null) => {
    setPageTransition('exit');
    setTimeout(() => {
      setActiveTab(tab);
      setActiveSubTab(sub);
      setPageTransition('enter');
      setTimeout(() => setPageTransition('idle'), 300);
    }, 150);
  };

  const goBack = () => {
    setPageTransition('exit-reverse');
    setTimeout(() => {
      if (activeSubTab) { setActiveSubTab(null); }
      else if (activeTab) { setActiveTab(null); }
      else { window.history.back(); }
      setSearchQuery('');
      setPageTransition('enter-reverse');
      setTimeout(() => setPageTransition('idle'), 300);
    }, 150);
  };

  const fetchSettings = async () => {
    const res = await api.get('/api/settings');
    if (res?.data) {
      setUserSettings(prev => ({ ...prev, ...res.data }));
      setApiReady(true);
    } else {
      setApiReady(false);
    }
    setLoading(false);
  };

  const updatePrivacy = async (key, value) => {
    const res = await api.patch('/api/settings/privacy', { [key]: value });
    if (!res?.error) {
      setUserSettings(prev => ({ ...prev, privacy: { ...prev.privacy, [key]: value } }));
      showToast('Updated');
    } else showToast('Failed to update', 'error');
  };

  const updatePreferences = async (key, value) => {
    const res = await api.patch('/api/settings/preferences', { [key]: value });
    if (!res?.error) {
      setUserSettings(prev => ({ ...prev, preferences: { ...prev.preferences, [key]: value } }));
      showToast('Updated');
    } else showToast('Failed to update', 'error');
  };

  const updateProfile = async (data) => {
    const res = await api.patch('/api/settings/profile', data);
    if (!res?.error) {
      setUserSettings(prev => ({ ...prev, ...data }));
      showToast('Profile saved');
    } else showToast('Failed to save', 'error');
  };

  const changePassword = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { showToast("Passwords don't match", 'error'); return; }
    if (passwordForm.newPassword.length < 8) { showToast('Min 8 characters', 'error'); return; }
    const res = await api.post('/api/settings/change-password', {
      currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword
    });
    if (!res?.error) {
      showToast('Password changed');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } else showToast(res?.msg || 'Failed', 'error');
  };

  const downloadData = async () => {
    showToast('Preparing data...');
    const res = await api.getBlob('/api/settings/download-data');
    if (res) {
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url; a.download = 'mintza-data.zip';
      document.body.appendChild(a); a.click(); a.remove();
      showToast('Download started');
    } else showToast('Failed to download', 'error');
  };

  const fetchLoginActivity = async () => {
    const res = await api.get('/api/settings/login-activity');
    if (res?.data) setUserSettings(prev => ({ ...prev, loginActivity: res.data.sessions || [] }));
  };

  const revokeSession = async (id) => {
    const res = await api.delete(`/api/settings/login-activity/${id}`);
    if (!res?.error) {
      setUserSettings(prev => ({ ...prev, loginActivity: prev.loginActivity.filter(s => s._id !== id) }));
      showToast('Revoked');
    } else showToast('Failed', 'error');
  };

  const fetchBlockedUsers = async () => {
    const res = await api.get('/api/settings/blocked');
    if (res?.data) setBlockedUsers(res.data.users || []);
  };

  const unblockUser = async (id) => {
    const res = await api.delete(`/api/settings/blocked/${id}`);
    if (!res?.error) {
      setBlockedUsers(prev => prev.filter(u => u._id !== id));
      showToast('Unblocked');
    } else showToast('Failed', 'error');
  };

  const fetchHiddenWords = async () => {
    const res = await api.get('/api/settings/hidden-words');
    if (res?.data) setHiddenWords(res.data.words || []);
  };

  const addHiddenWord = async () => {
    if (!newHiddenWord.trim()) return;
    const res = await api.post('/api/settings/hidden-words', { word: newHiddenWord.trim() });
    if (!res?.error) {
      setHiddenWords(prev => [...prev, newHiddenWord.trim()]);
      setNewHiddenWord('');
      showToast('Added');
    } else showToast('Failed', 'error');
  };

  const removeHiddenWord = async (word) => {
    const res = await api.delete(`/api/settings/hidden-words/${encodeURIComponent(word)}`);
    if (!res?.error) {
      setHiddenWords(prev => prev.filter(w => w !== word));
      showToast('Removed');
    } else showToast('Failed', 'error');
  };

  const submitFeedback = async () => {
    if (!feedbackForm.subject || !feedbackForm.message) { showToast('Fill all fields', 'error'); return; }
    const res = await api.post('/api/support/feedback', feedbackForm);
    if (!res?.error) { showToast('Sent'); setFeedbackForm({ subject: '', message: '' }); }
    else showToast('Failed', 'error');
  };

  const submitReport = async () => {
    if (!reportForm.category || !reportForm.description) { showToast('Fill required fields', 'error'); return; }
    const res = await api.post('/api/support/report', reportForm);
    if (!res?.error) { showToast('Reported'); setReportForm({ category: '', description: '', email: '' }); }
    else showToast('Failed', 'error');
  };

  const submitContact = async () => {
    if (!contactForm.name || !contactForm.email || !contactForm.message) { showToast('Fill required fields', 'error'); return; }
    const res = await api.post('/api/support/contact', contactForm);
    if (!res?.error) { showToast('Sent'); setContactForm({ name: '', email: '', subject: '', message: '' }); }
    else showToast('Failed', 'error');
  };

  const handleLogout = async () => {
    await api.post('/api/auth/logout', {});
    localStorage.removeItem('mintza-theme');
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  const deleteAccount = async () => {
    if (!window.confirm('Are you sure? This is permanent.')) return;
    if (!window.confirm('FINAL WARNING: All data will be deleted.')) return;
    const res = await api.delete('/api/settings/account');
    if (!res?.error) { localStorage.clear(); window.location.href = '/login'; }
    else showToast('Failed', 'error');
  };

  const getAllSearchableItems = () => {
    const items = [
      { label: 'Profile', tab: 'account', sub: 'overview', icon: <User size={16} />, type: 'subtab' },
      { label: 'Manage Accounts', tab: 'account', sub: 'manage', icon: <Briefcase size={16} />, type: 'subtab' },
      { label: 'Login Activity', tab: 'account', sub: 'security', icon: <Shield size={16} />, type: 'subtab' },
      { label: 'Change Password', tab: 'account', sub: 'password', icon: <Lock size={16} />, type: 'subtab' },
      { label: 'Subscription', tab: 'account', sub: 'subscription', icon: <Newspaper size={16} />, type: 'subtab' },
      { label: 'Delete Account', tab: 'account', sub: 'delete', icon: <Trash size={16} />, type: 'subtab' },
      { label: 'Private Account', tab: 'privacy', sub: null, icon: <ShieldAlert size={16} />, type: 'toggle' },
      { label: 'Profile Visibility', tab: 'privacy', sub: null, icon: <Eye size={16} />, type: 'toggle' },
      { label: 'Allow Comments', tab: 'privacy', sub: null, icon: <MessageCircle size={16} />, type: 'toggle' },
      { label: 'Direct Messages', tab: 'privacy', sub: null, icon: <Mail size={16} />, type: 'toggle' },
      { label: 'Allow Downloads', tab: 'privacy', sub: null, icon: <Download size={16} />, type: 'toggle' },
      { label: 'Blocked Accounts', tab: 'privacy', sub: 'blocked', icon: <Ban size={16} />, type: 'subtab' },
      { label: 'Hidden Words', tab: 'privacy', sub: 'hidden', icon: <Filter size={16} />, type: 'subtab' },
      { label: 'View History', tab: 'privacy', sub: null, icon: <History size={16} />, type: 'toggle' },
      { label: 'Download Your Data', tab: 'privacy', sub: 'data', icon: <Database size={16} />, type: 'subtab' },
      { label: 'Theme', tab: 'preferences', sub: null, icon: <Palette size={16} />, type: 'action', action: 'theme' },
      { label: 'Autoplay', tab: 'preferences', sub: null, icon: <Video size={16} />, type: 'toggle' },
      { label: 'High Quality Upload', tab: 'preferences', sub: null, icon: <Monitor size={16} />, type: 'toggle' },
      { label: 'Data Saver', tab: 'preferences', sub: null, icon: <Smartphone size={16} />, type: 'toggle' },
      { label: 'Notifications', tab: 'preferences', sub: null, icon: <Bell size={16} />, type: 'toggle' },
      { label: 'Report a Problem', tab: 'support', sub: 'report', icon: <AlertTriangle size={16} />, type: 'subtab' },
      { label: 'Help Center', tab: 'support', sub: null, icon: <BookOpen size={16} />, type: 'external', url: 'https://help.mintza.com' },
      { label: 'Community Guidelines', tab: 'support', sub: null, icon: <ShieldAlert size={16} />, type: 'external', url: 'https://mintza.com/guidelines' },
      { label: 'Contact Us', tab: 'support', sub: 'contact', icon: <MessageCircle size={16} />, type: 'subtab' },
      { label: 'Send Feedback', tab: 'support', sub: 'feedback', icon: <Send size={16} />, type: 'subtab' },
      { label: 'Terms of Service', tab: 'about', sub: null, icon: <FileText size={16} />, type: 'external', url: 'https://mintza.com/terms' },
      { label: 'Privacy Policy', tab: 'about', sub: null, icon: <Copyright size={16} />, type: 'external', url: 'https://mintza.com/privacy' },
      { label: 'Cookie Policy', tab: 'about', sub: null, icon: <Cookie size={16} />, type: 'external', url: 'https://mintza.com/cookies' },
      { label: 'Copyright Policy', tab: 'about', sub: null, icon: <ShieldAlert size={16} />, type: 'external', url: 'https://mintza.com/copyright' },
      { label: 'About MintZa', tab: 'about', sub: null, icon: <Globe size={16} />, type: 'external', url: 'https://about.mintza.com' },
      { label: 'Careers', tab: 'about', sub: null, icon: <Briefcase size={16} />, type: 'external', url: 'https://careers.mintza.com' },
      { label: 'Developers', tab: 'about', sub: null, icon: <Code size={16} />, type: 'external', url: 'https://developers.mintza.com' },
    ];
    if (!searchQuery) return [];
    return items.filter(i => i.label.toLowerCase().includes(searchQuery.toLowerCase()));
  };

  const searchResults = getAllSearchableItems();

  const handleSearchClick = (item) => {
    setSearchQuery('');
    if (item.type === 'external') window.open(item.url, '_blank', 'noopener,noreferrer');
    else if (item.type === 'subtab') navigateTo(item.tab, item.sub);
    else if (item.action === 'theme') setShowThemeModal(true);
    else navigateTo(item.tab);
  };

  const Toggle = ({ value, onChange }) => (
    <button
      onClick={() => onChange(!value)}
      className="toggle-switch"
      data-active={value}
      aria-label="Toggle"
    >
      <div className="toggle-knob" />
    </button>
  );

  const GlassCard = ({ children, className = '', hover = true, glow = false }) => (
    <div
      className={`glass-card ${hover ? 'glass-card-hover' : ''} ${glow ? 'glass-card-glow' : ''} ${className}`}
    >
      {children}
    </div>
  );

  const Row = ({ icon, label, subLabel, children, onClick, danger, external }) => (
    <button
      onClick={onClick}
      className={`settings-row ${danger ? 'settings-row-danger' : ''}`}
    >
      <div className="settings-row-left">
        <div className={`settings-row-icon ${danger ? 'settings-row-icon-danger' : ''}`}>
          {icon}
        </div>
        <div className="settings-row-text">
          <span className={`settings-row-label ${danger ? 'settings-row-label-danger' : ''}`}>{label}</span>
          {subLabel && <span className="settings-row-sublabel">{subLabel}</span>}
        </div>
      </div>
      <div className="settings-row-right">
        {children}
        {external && <ExternalLink size={14} className="text-[var(--text-dim)]" />}
        {!children && !external && <ChevronRight size={18} className="settings-row-chevron" />}
      </div>
    </button>
  );

  const Divider = () => <div className="settings-divider" />;

  const SectionLabel = ({ children, className = '' }) => (
    <h3 className={`settings-section-label ${className}`}>{children}</h3>
  );

  const InputField = ({ label, type = 'text', value, onChange, placeholder, rows, select, children }) => {
    return (
      <div className="settings-field">
        {label && <label className="settings-field-label">{label}</label>}
        {select ? (
          <select value={value} onChange={onChange} className="settings-input settings-select">
            {children}
          </select>
        ) : rows ? (
          <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows} className="settings-input settings-textarea" />
        ) : (
          <input type={type} value={value} onChange={onChange} placeholder={placeholder} className="settings-input" />
        )}
      </div>
    );
  };

  const Btn = ({ children, onClick, variant = 'primary', disabled, className = '', icon: Icon }) => {
    return (
      <button
        onClick={onClick}
        disabled={disabled}
        className={`settings-btn settings-btn-${variant} ${className}`}
      >
        {Icon && <Icon size={18} className="settings-btn-icon" />}
        <span>{children}</span>
      </button>
    );
  };

  const OfflineBanner = () => (
    <div className="offline-banner">
      <div className="offline-banner-icon">
        <WifiOff size={18} />
      </div>
      <div className="offline-banner-text">
        <p className="offline-banner-title">Offline mode</p>
        <p className="offline-banner-subtitle">Settings saved locally. Syncs when connected.</p>
      </div>
    </div>
  );

  const EmptyState = ({ icon: Icon, title, subtitle }) => (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon size={36} />
      </div>
      <p className="empty-state-title">{title}</p>
      {subtitle && <p className="empty-state-subtitle">{subtitle}</p>}
    </div>
  );

  const renderThemeModal = () => showThemeModal && (
    <div className="modal-overlay" onClick={() => setShowThemeModal(false)}>
      <div className="modal-sheet" onClick={e => e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="modal-header">
          <h3 className="modal-title">Theme</h3>
          <button onClick={() => setShowThemeModal(false)} className="modal-close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          {themes.map(theme => (
            <button key={theme.id} onClick={() => { applyTheme(theme.id); setShowThemeModal(false); }}
              className={`theme-option ${currentTheme === theme.id ? 'theme-option-active' : ''}`}
            >
              {theme.preview ? (
                <div className="theme-preview" style={{ background: theme.preview.bg, borderColor: theme.preview.accent }}>
                  <div className="theme-preview-accent" style={{ background: theme.preview.accent }} />
                  <div className="theme-preview-line" style={{ background: theme.preview.text, opacity: 0.3 }} />
                  <div className="theme-preview-line theme-preview-line-short" style={{ background: theme.preview.text, opacity: 0.2 }} />
                </div>
              ) : (
                <div className="theme-preview" style={{ background: 'var(--bg-tertiary)', borderColor: 'var(--border)' }}>
                  <div className="theme-preview-accent" style={{ background: 'var(--accent)' }} />
                  <div className="theme-preview-line" style={{ background: 'var(--text-primary)', opacity: 0.3 }} />
                  <div className="theme-preview-line theme-preview-line-short" style={{ background: 'var(--text-primary)', opacity: 0.2 }} />
                </div>
              )}
              <div className="theme-option-content">
                <span className="theme-option-name">{theme.name}</span>
                <span className="theme-option-id">{theme.id}</span>
              </div>
              {currentTheme === theme.id && (
                <div className="theme-option-check">
                  <Check size={14} />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderOverview = () => (
    <div className="settings-content-spacing">
      <div className="profile-header">
        <div className="profile-avatar-wrapper">
          <div className="profile-avatar">
            {userSettings.profileImage ? (
              <img src={userSettings.profileImage} alt="" className="profile-avatar-img" />
            ) : (
              <span className="profile-avatar-text">{userSettings.username?.[0]?.toUpperCase() || 'G'}</span>
            )}
          </div>
          <button className="profile-avatar-edit">
            <Sparkles size={14} />
          </button>
        </div>
        <div className="profile-info">
          <div className="profile-name-row">
            <span className="profile-name">{userSettings.username}</span>
            {userSettings.verified && <CheckCircle size={18} className="profile-verified" />}
          </div>
          <p className="profile-email">{userSettings.email || 'Add your email'}</p>
        </div>
      </div>

      <div className="settings-fields-stack">
        <InputField value={userSettings.username} onChange={e => setUserSettings(p => ({ ...p, username: e.target.value }))} placeholder="Username" />
        <InputField type="email" value={userSettings.email} onChange={e => setUserSettings(p => ({ ...p, email: e.target.value }))} placeholder="Email" />
        <InputField value={userSettings.bio} onChange={e => setUserSettings(p => ({ ...p, bio: e.target.value }))} placeholder="Tell us about yourself..." rows={3} />
      </div>

      <Btn onClick={() => updateProfile({ username: userSettings.username, email: userSettings.email, bio: userSettings.bio })}>
        {apiReady ? 'Save Changes' : 'Save Locally'}
      </Btn>
    </div>
  );

  const renderManage = () => (
    <div className="settings-content-spacing">
      <GlassCard hover={false} glow>
        <div className="manage-account-card">
          <div className="manage-account-avatar">
            {userSettings.username?.[0]?.toUpperCase() || 'G'}
          </div>
          <div className="manage-account-info">
            <div className="manage-account-name">{userSettings.username}</div>
            <div className="manage-account-email">{userSettings.email || 'No email'}</div>
          </div>
          <span className="manage-account-badge">Active</span>
        </div>
      </GlassCard>

      <GlassCard>
        <button onClick={() => { localStorage.removeItem('token'); window.location.href = '/login'; }} className="settings-full-btn">
          <div className="settings-row-icon"><UserPlus size={18} /></div>
          <span className="settings-full-btn-text">Log in to Another Account</span>
        </button>
      </GlassCard>

      {userSettings.isCreator && (
        <GlassCard>
          <button onClick={() => window.location.href = '/creatordashboard'} className="settings-full-btn">
            <div className="settings-row-icon"><LayoutDashboard size={18} /></div>
            <div className="settings-full-btn-content">
              <span className="settings-full-btn-text">Creator Dashboard</span>
              <span className="settings-full-btn-sub">Analytics, payouts & more</span>
            </div>
            <ChevronRight size={18} className="settings-row-chevron" />
          </button>
        </GlassCard>
      )}
    </div>
  );

  const renderSecurity = () => (
    <div className="settings-content-spacing">
      <div className="settings-row-between">
        <span className="settings-subtext">Active sessions</span>
        <button onClick={fetchLoginActivity} className="settings-link-btn">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {userSettings.loginActivity.length === 0 ? (
        <EmptyState icon={Shield} title="No sessions loaded" subtitle="Tap refresh to load active sessions" />
      ) : (
        <GlassCard>
          {userSettings.loginActivity.map((s, i) => (
            <React.Fragment key={s._id || i}>
              <div className="session-item">
                <div className="session-left">
                  <div className="session-icon"><Smartphone size={18} /></div>
                  <div className="session-info">
                    <div className="session-name">{s.device || 'Unknown'}</div>
                    <div className="session-meta">{s.ip} · {new Date(s.createdAt).toLocaleString()}</div>
                  </div>
                </div>
                {s.current ? (
                  <span className="session-badge">This device</span>
                ) : (
                  <button onClick={() => revokeSession(s._id)} className="session-revoke-btn">Revoke</button>
                )}
              </div>
              {i < userSettings.loginActivity.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </GlassCard>
      )}

      <div className="warning-banner">
        <div className="warning-banner-icon"><AlertTriangle size={16} /></div>
        <div className="warning-banner-text">
          <p className="warning-banner-title">Suspicious activity?</p>
          <p className="warning-banner-sub">Revoke unknown sessions and <button onClick={() => navigateTo('account', 'password')} className="settings-inline-link">change your password</button>.</p>
        </div>
      </div>
    </div>
  );

  const renderPassword = () => (
    <div className="settings-content-spacing">
      <div className="settings-fields-stack">
        <InputField label="Current Password" type="password" value={passwordForm.currentPassword} onChange={e => setPasswordForm(p => ({ ...p, currentPassword: e.target.value }))} placeholder="Current password" />
        <InputField label="New Password" type="password" value={passwordForm.newPassword} onChange={e => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))} placeholder="New password" />
        <InputField label="Confirm" type="password" value={passwordForm.confirmPassword} onChange={e => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))} placeholder="Confirm new password" />
      </div>

      <div className="password-requirements">
        {[
          { l: '8+ characters', m: passwordForm.newPassword.length >= 8 },
          { l: 'Contains a number', m: /\d/.test(passwordForm.newPassword) },
          { l: 'Uppercase letter', m: /[A-Z]/.test(passwordForm.newPassword) },
          { l: 'Passwords match', m: passwordForm.newPassword.length > 0 && passwordForm.newPassword === passwordForm.confirmPassword },
        ].map((r, i) => (
          <div key={i} className={`password-req ${r.m ? 'password-req-met' : ''}`}>
            <div className="password-req-dot">{r.m && <Check size={10} />}</div>
            <span>{r.l}</span>
          </div>
        ))}
      </div>

      <Btn onClick={changePassword} icon={<Shield size={18} />}>Update Password</Btn>
    </div>
  );

  const renderSubscription = () => (
    <div className="settings-content-spacing">
      <GlassCard hover={false} glow>
        <div className="subscription-hero">
          <div className="subscription-hero-icon">
            <Zap size={28} />
          </div>
          <div className="subscription-hero-info">
            <div className="subscription-hero-title">{userSettings.subscription.plan} Plan</div>
            {userSettings.subscription.renewalDate && <div className="subscription-hero-date">Renews {new Date(userSettings.subscription.renewalDate).toLocaleDateString()}</div>}
          </div>
          <span className="subscription-hero-badge">{userSettings.subscription.plan}</span>
        </div>
      </GlassCard>

      <Btn variant="premium" onClick={() => window.location.href = '/prem'} icon={<Zap size={18} />}>
        {userSettings.subscription.plan === 'Free' ? 'Upgrade to Premium' : 'Manage Subscription'}
      </Btn>

      <div className="plans-grid">
        {[
          { plan: 'Free', price: '$0', f: ['Standard quality', 'Basic profile', 'Ads included'], popular: false },
          { plan: 'Pro', price: '$9.99/mo', f: ['HD uploads', 'No ads', 'Advanced analytics', 'Priority support'], popular: true },
          { plan: 'Business', price: '$29.99/mo', f: ['4K uploads', 'No ads', 'API access', 'Dedicated support', 'Custom branding'], popular: false },
        ].map((p, i) => (
          <div key={i} className={`plan-card ${p.popular ? 'plan-card-popular' : ''}`}>
            <div className="plan-header">
              <span className="plan-name">{p.plan}</span>
              <div className="plan-price-row">
                {p.popular && <span className="plan-popular-badge">Popular</span>}
                <span className="plan-price">{p.price}</span>
              </div>
            </div>
            <div className="plan-features">
              {p.f.map((f, j) => (
                <div key={j} className="plan-feature">
                  <Check size={12} className="plan-feature-check" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderDelete = () => (
    <div className="settings-content-spacing">
      <div className="danger-zone">
        <div className="danger-zone-header">
          <div className="danger-zone-icon"><AlertTriangle size={20} /></div>
          <h3 className="danger-zone-title">Danger Zone</h3>
        </div>
        <p className="danger-zone-desc">This is permanent and cannot be undone.</p>
        <ul className="danger-zone-list">
          {['All videos, comments, and likes removed', 'Followers and following deleted', 'Username released', 'Cannot re-sign up for 30 days'].map((t, i) => (
            <li key={i} className="danger-zone-item">
              <X size={10} className="danger-zone-item-icon" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <Btn variant="danger" onClick={deleteAccount} icon={<Trash size={18} />}>Delete My Account</Btn>
      </div>

      <GlassCard>
        <Row icon={<EyeOff size={20} />} label="Deactivate instead" subLabel="Temporarily hide your account" onClick={() => setActiveSubTab(null)} />
        <Divider />
        <Row icon={<Download size={20} />} label="Download your data" subLabel="Get a copy first" onClick={() => navigateTo('privacy', 'data')} />
        <Divider />
        <Row icon={<MessageCircle size={20} />} label="Contact support" onClick={() => navigateTo('support', 'contact')} />
      </GlassCard>
    </div>
  );

  const renderBlocked = () => (
    <div className="settings-content-spacing">
      <p className="settings-subtext">Blocked users can't view your profile or contact you.</p>
      {blockedUsers.length === 0 ? (
        <EmptyState icon={Ban} title="No blocked accounts" subtitle="Users you block will appear here" />
      ) : (
        <GlassCard>
          {blockedUsers.map((u, i) => (
            <React.Fragment key={u._id || i}>
              <div className="blocked-item">
                <div className="blocked-left">
                  <div className="blocked-avatar">{u.username?.[0]?.toUpperCase() || '?'}</div>
                  <div className="blocked-info">
                    <div className="blocked-name">{u.username}</div>
                    <div className="blocked-date">{new Date(u.blockedAt).toLocaleDateString()}</div>
                  </div>
                </div>
                <button onClick={() => unblockUser(u._id)} className="settings-action-btn">Unblock</button>
              </div>
              {i < blockedUsers.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </GlassCard>
      )}
    </div>
  );

  const renderHidden = () => (
    <div className="settings-content-spacing">
      <p className="settings-subtext">Comments containing these words will be filtered.</p>
      <div className="hidden-word-input-row">
        <input
          type="text"
          value={newHiddenWord}
          onChange={e => setNewHiddenWord(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addHiddenWord()}
          placeholder="Add a word..."
          className="settings-input settings-input-flex"
        />
        <button onClick={addHiddenWord} className="settings-icon-btn settings-icon-btn-accent">
          <Plus size={20} />
        </button>
      </div>
      {hiddenWords.length === 0 ? (
        <EmptyState icon={Filter} title="No hidden words yet" subtitle="Add words to filter from comments" />
      ) : (
        <>
          <div className="settings-row-between">
            <span className="settings-subtext">{hiddenWords.length} word{hiddenWords.length !== 1 ? 's' : ''}</span>
            <button onClick={() => { if (window.confirm('Clear all?')) { setHiddenWords([]); showToast('Cleared'); } }} className="settings-danger-link">Clear All</button>
          </div>
          <div className="hidden-words-grid">
            {hiddenWords.map((w, i) => (
              <span key={i} className="hidden-word-chip">
                {w}
                <button onClick={() => removeHiddenWord(w)} className="hidden-word-chip-remove">
                  <X size={14} />
                </button>
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );

  const renderData = () => (
    <div className="settings-content-spacing">
      <GlassCard hover={false} glow>
        <div className="data-download-card">
          <div className="data-download-header">
            <div className="data-download-icon"><Database size={22} /></div>
            <div>
              <h3 className="data-download-title">Download Your Data</h3>
              <p className="data-download-subtitle">Get a copy of everything on MintZa</p>
            </div>
          </div>
          <ul className="data-download-list">
            {['Profile & settings', 'Videos & thumbnails', 'Comments & likes', 'Messages', 'Login history'].map((t, i) => (
              <li key={i} className="data-download-item">
                <Check size={12} className="data-download-check" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <Btn onClick={downloadData} icon={<Download size={18} />}>Request Download</Btn>
        </div>
      </GlassCard>

      <div className="info-banner">
        <div className="info-banner-icon"><Info size={14} /></div>
        <p className="info-banner-text">May take up to 24 hours. You'll be notified when ready.</p>
      </div>
    </div>
  );

  const renderReport = () => (
    <div className="settings-content-spacing">
      <InputField label="Category *" select value={reportForm.category} onChange={e => setReportForm(p => ({ ...p, category: e.target.value }))}>
        <option value="">Select category</option>
        <option value="bug">Bug / Technical</option>
        <option value="account">Account</option>
        <option value="content">Content</option>
        <option value="harassment">Harassment</option>
        <option value="copyright">Copyright</option>
        <option value="other">Other</option>
      </InputField>
      <InputField label="Description *" value={reportForm.description} onChange={e => setReportForm(p => ({ ...p, description: e.target.value }))} placeholder="Describe the issue..." rows={5} />
      <InputField label="Email (optional)" type="email" value={reportForm.email} onChange={e => setReportForm(p => ({ ...p, email: e.target.value }))} placeholder="For follow-up" />
      <Btn onClick={submitReport} icon={<Flag size={18} />}>Submit Report</Btn>
    </div>
  );

  const renderContact = () => (
    <div className="settings-content-spacing">
      <InputField label="Name *" value={contactForm.name} onChange={e => setContactForm(p => ({ ...p, name: e.target.value }))} placeholder="Your name" />
      <InputField label="Email *" type="email" value={contactForm.email} onChange={e => setContactForm(p => ({ ...p, email: e.target.value }))} placeholder="you@email.com" />
      <InputField label="Subject" value={contactForm.subject} onChange={e => setContactForm(p => ({ ...p, subject: e.target.value }))} placeholder="What's this about?" />
      <InputField label="Message *" value={contactForm.message} onChange={e => setContactForm(p => ({ ...p, message: e.target.value }))} placeholder="Tell us more..." rows={5} />
      <Btn onClick={submitContact} icon={<Send size={18} />}>Send Message</Btn>

      <GlassCard hover={false}>
        {[
          { icon: <Mail size={16} />, l: 'Email', v: 'support@mintza.com' },
          { icon: <AtSign size={16} />, l: 'X / Twitter', v: '@MintZaHelp' },
        ].map((c, i) => (
          <React.Fragment key={i}>
            <div className="contact-info-item">
              <div className="contact-info-icon">{c.icon}</div>
              <div>
                <div className="contact-info-label">{c.l}</div>
                <div className="contact-info-value">{c.v}</div>
              </div>
            </div>
            {i < 1 && <Divider />}
          </React.Fragment>
        ))}
      </GlassCard>
    </div>
  );

  const renderFeedback = () => (
    <div className="settings-content-spacing">
      <InputField label="Subject *" value={feedbackForm.subject} onChange={e => setFeedbackForm(p => ({ ...p, subject: e.target.value }))} placeholder="What's your feedback about?" />
      <InputField label="Message *" value={feedbackForm.message} onChange={e => setFeedbackForm(p => ({ ...p, message: e.target.value }))} placeholder="Tell us what you think..." rows={5} />
      <Btn onClick={submitFeedback} icon={<Send size={18} />}>Submit Feedback</Btn>
    </div>
  );

  const renderSubTabContent = () => {
    const map = { overview: renderOverview, manage: renderManage, security: renderSecurity, password: renderPassword, subscription: renderSubscription, delete: renderDelete, blocked: renderBlocked, hidden: renderHidden, data: renderData, report: renderReport, contact: renderContact, feedback: renderFeedback };
    return map[activeSubTab]?.() || null;
  };

  const renderAccountTab = () => (
    <div className="settings-content-spacing">
      <SectionLabel>Account</SectionLabel>
      <GlassCard>
        <Row icon={<User size={20} />} label="Profile" subLabel="Name, email, bio" onClick={() => navigateTo('account', 'overview')} />
        <Divider />
        <Row icon={<Briefcase size={20} />} label="Manage Accounts" subLabel="Switch or add accounts" onClick={() => navigateTo('account', 'manage')} />
      </GlassCard>

      <SectionLabel>Security</SectionLabel>
      <GlassCard>
        <Row icon={<Shield size={20} />} label="Login Activity" subLabel="Active sessions" onClick={() => navigateTo('account', 'security')} />
        <Divider />
        <Row icon={<Lock size={20} />} label="Password" subLabel="Change your password" onClick={() => navigateTo('account', 'password')} />
      </GlassCard>

      <SectionLabel>Subscription</SectionLabel>
      <GlassCard>
        <Row icon={<Newspaper size={20} />} label="Premium Plan" subLabel={userSettings.subscription.plan === 'Free' ? 'Upgrade for more features' : `${userSettings.subscription.plan} plan active`} onClick={() => navigateTo('account', 'subscription')} />
      </GlassCard>

      <SectionLabel className="section-label-danger">Danger</SectionLabel>
      <GlassCard>
        <Row icon={<Trash size={20} />} label="Delete Account" subLabel="Permanently delete" danger onClick={() => navigateTo('account', 'delete')} />
      </GlassCard>
    </div>
  );

  const renderPrivacyTab = () => (
    <div className="settings-content-spacing">
      <SectionLabel>Visibility</SectionLabel>
      <GlassCard>
        <Row icon={<ShieldAlert size={20} />} label="Private Account" subLabel="Only followers see content">
          <Toggle value={userSettings.privacy.privateAccount} onChange={v => updatePrivacy('privateAccount', v)} />
        </Row>
        <Divider />
        <Row icon={<Eye size={20} />} label="Profile Visibility" subLabel={userSettings.privacy.profileVisibility} onClick={() => {
          const n = userSettings.privacy.profileVisibility === 'public' ? 'followers' : userSettings.privacy.profileVisibility === 'followers' ? 'private' : 'public';
          updatePrivacy('profileVisibility', n);
        }} />
      </GlassCard>

      <SectionLabel>Interactions</SectionLabel>
      <GlassCard>
        <Row icon={<MessageCircle size={20} />} label="Comments" subLabel="Allow comments on your videos">
          <Toggle value={userSettings.privacy.allowComments} onChange={v => updatePrivacy('allowComments', v)} />
        </Row>
        <Divider />
        <Row icon={<Hash size={20} />} label="Mentions & Tags" subLabel="Let others mention you"><Toggle value={true} onChange={() => {}} /></Row>
        <Divider />
        <Row icon={<Mail size={20} />} label="Direct Messages" subLabel="Allow DMs">
          <Toggle value={userSettings.privacy.allowDirectMessages} onChange={v => updatePrivacy('allowDirectMessages', v)} />
        </Row>
        <Divider />
        <Row icon={<Download size={20} />} label="Downloads" subLabel="Let others download">
          <Toggle value={userSettings.privacy.allowDownloads} onChange={v => updatePrivacy('allowDownloads', v)} />
        </Row>
      </GlassCard>

      <SectionLabel>Content & Data</SectionLabel>
      <GlassCard>
        <Row icon={<Ban size={20} />} label="Blocked Accounts" subLabel={`${blockedUsers.length} blocked`} onClick={() => navigateTo('privacy', 'blocked')} />
        <Divider />
        <Row icon={<Filter size={20} />} label="Hidden Words" subLabel={`${hiddenWords.length} filtered`} onClick={() => navigateTo('privacy', 'hidden')} />
        <Divider />
        <Row icon={<History size={20} />} label="View History" subLabel="Track watched videos">
          <Toggle value={!userSettings.privacy.hideViewHistory} onChange={v => updatePrivacy('hideViewHistory', !v)} />
        </Row>
        <Divider />
        <Row icon={<Database size={20} />} label="Download Your Data" subLabel="Get a copy of everything" onClick={() => navigateTo('privacy', 'data')} />
      </GlassCard>
    </div>
  );

  const renderPreferencesTab = () => (
    <div className="settings-content-spacing">
      <SectionLabel>Appearance</SectionLabel>
      <GlassCard>
        <Row icon={<Palette size={20} />} label="Theme" subLabel={themes.find(t => t.id === currentTheme)?.name || 'Midnight'} onClick={() => setShowThemeModal(true)} />
      </GlassCard>

      <SectionLabel>Playback</SectionLabel>
      <GlassCard>
        <Row icon={<Video size={20} />} label="Autoplay" subLabel="Play videos while scrolling"><Toggle value={userSettings.preferences.autoplay} onChange={v => updatePreferences('autoplay', v)} /></Row>
        <Divider />
        <Row icon={<Monitor size={20} />} label="High Quality Upload" subLabel="Upload in highest quality"><Toggle value={userSettings.preferences.highQuality} onChange={v => updatePreferences('highQuality', v)} /></Row>
        <Divider />
        <Row icon={<Smartphone size={20} />} label="Data Saver" subLabel="Lower quality, less data"><Toggle value={userSettings.preferences.dataSaver} onChange={v => updatePreferences('dataSaver', v)} /></Row>
      </GlassCard>

      <SectionLabel>Notifications</SectionLabel>
      <GlassCard>
        <Row icon={<Bell size={20} />} label="Push Notifications" subLabel="Likes, comments, follows"><Toggle value={userSettings.preferences.notifications} onChange={v => updatePreferences('notifications', v)} /></Row>
      </GlassCard>
    </div>
  );

  const renderSupportTab = () => (
    <div className="settings-content-spacing">
      <SectionLabel>Help</SectionLabel>
      <GlassCard>
        <Row icon={<AlertTriangle size={20} />} label="Report a Problem" subLabel="Something not working?" onClick={() => navigateTo('support', 'report')} />
        <Divider />
        <Row icon={<BookOpen size={20} />} label="Help Center" subLabel="FAQs and guides" onClick={() => window.open('https://help.mintza.com', '_blank', 'noopener,noreferrer')} external />
        {userSettings.isCreator && (<><Divider /><Row icon={<LayoutDashboard size={20} />} label="Creator Dashboard" subLabel="Analytics, earnings & tools" onClick={() => window.location.href = '/creatordashboard'} /></>)}
      </GlassCard>

      <SectionLabel>Policies</SectionLabel>
      <GlassCard>
        <Row icon={<ShieldAlert size={20} />} label="Community Guidelines" onClick={() => window.open('https://mintza.com/guidelines', '_blank', 'noopener,noreferrer')} external />
        <Divider />
        <Row icon={<Eye size={20} />} label="Transparency Center" onClick={() => window.open('https://mintza.com/transparency', '_blank', 'noopener,noreferrer')} external />
      </GlassCard>

      <SectionLabel>Contact & Feedback</SectionLabel>
      <GlassCard>
        <Row icon={<MessageCircle size={20} />} label="Contact Us" subLabel="Talk to our team" onClick={() => navigateTo('support', 'contact')} />
        <Divider />
        <Row icon={<Send size={20} />} label="Send Feedback" subLabel="Share your thoughts" onClick={() => navigateTo('support', 'feedback')} />
      </GlassCard>
    </div>
  );

  const renderAboutTab = () => {
    const sections = [
      { title: 'Legal', links: [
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
      { title: 'Business', links: [
        { label: 'Brand Resources', icon: <Pkg size={20} />, url: 'https://brand.mintza.com' },
        { label: 'Advertisers', icon: <Megaphone size={20} />, url: 'https://advertisers.mintza.com' },
        { label: 'Developers', icon: <Code size={20} />, url: 'https://developers.mintza.com' },
      ]},
      { title: 'Community', links: [
        { label: 'Community Rules', icon: <Users size={20} />, url: 'https://community.mintza.com' },
        { label: 'Blog', icon: <FileText size={20} />, url: 'https://blog.mintza.com' },
      ]},
    ];
    return (
      <div className="settings-content-spacing">
        {sections.map((s, i) => (
          <div key={i}>
            <SectionLabel>{s.title}</SectionLabel>
            <GlassCard>
              {s.links.map((l, j) => (
                <React.Fragment key={j}>
                  <Row icon={l.icon} label={l.label} onClick={() => window.open(l.url, '_blank', 'noopener,noreferrer')} external />
                  {j < s.links.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </GlassCard>
          </div>
        ))}
        <div className="settings-footer-text">
          <p>MintZa v1.0.0 · © {new Date().getFullYear()} MintZa Inc.</p>
        </div>
      </div>
    );
  };

  const renderTabContent = () => {
    const map = { account: renderAccountTab, privacy: renderPrivacyTab, preferences: renderPreferencesTab, support: renderSupportTab, about: renderAboutTab };
    return map[activeTab]?.() || null;
  };

  const renderSearchResults = () => (
    <div className="settings-content-spacing">
      <span className="settings-result-count">{searchResults.length} result{searchResults.length !== 1 ? 's' : ''}</span>
      {searchResults.length === 0 ? (
        <EmptyState icon={SearchIcon} title={`No results for "${searchQuery}"`} subtitle="Try a different search term" />
      ) : (
        <GlassCard>
          {searchResults.map((item, idx) => (
            <React.Fragment key={idx}>
              <Row icon={item.icon} label={item.label} onClick={() => handleSearchClick(item)} external={item.type === 'external'} />
              {idx < searchResults.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </GlassCard>
      )}
    </div>
  );

  const getTransitionClass = () => {
    switch (pageTransition) {
      case 'exit': return 'page-exit-right';
      case 'enter': return 'page-enter-right';
      case 'exit-reverse': return 'page-exit-left';
      case 'enter-reverse': return 'page-enter-left';
      default: return '';
    }
  };

  const renderHeader = (left) => (
    <header className="settings-header">
      <div className="settings-header-inner">
        {left}
        <div className="flex-1" />
        {activeTab && (
          <div className="settings-header-search">
            <input type="text" placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="settings-search-input" />
            {searchQuery && <button onClick={() => setSearchQuery('')} className="settings-search-clear"><X size={14} /></button>}
          </div>
        )}
      </div>
    </header>
  );

  const renderFooter = () => (
    <footer className="settings-footer">
      <div className="settings-footer-inner">
        <button onClick={handleLogout} className="settings-logout-btn">
          <LogOut size={18} />
          <span>Log Out</span>
        </button>
        <span className="settings-version">v1.0.0</span>
      </div>
    </footer>
  );

  const renderThemeModal = () => showThemeModal && (
    <div className="modal-overlay" onClick={() => setShowThemeModal(false)}>
      <div className="modal-sheet" onClick={e => e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="modal-header">
          <h3 className="modal-title">Theme</h3>
          <button onClick={() => setShowThemeModal(false)} className="modal-close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          {themes.map(theme => (
            <button key={theme.id} onClick={() => { applyTheme(theme.id); setShowThemeModal(false); }}
              className={`theme-option ${currentTheme === theme.id ? 'theme-option-active' : ''}`}
            >
              <div className="theme-preview" style={{ background: theme.preview.bg, borderColor: theme.preview.accent }}>
                <div className="theme-preview-accent" style={{ background: theme.preview.accent }} />
                <div className="theme-preview-line" style={{ background: theme.preview.text, opacity: 0.3 }} />
                <div className="theme-preview-line theme-preview-line-short" style={{ background: theme.preview.text, opacity: 0.2 }} />
              </div>
              <div className="theme-option-content">
                <span className="theme-option-name">{theme.name}</span>
                <span className="theme-option-id">{theme.id}</span>
              </div>
              {currentTheme === theme.id && (
                <div className="theme-option-check">
                  <Check size={14} />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderToast = () => toast && (
    <div className="toast-container">
      <div className={`toast toast-${toast.type}`}>
        {toast.type !== 'error' && <Check size={16} className="toast-icon" />}
        <span>{toast.message}</span>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (activeSubTab) {
    const meta = subTabMeta[activeSubTab] || {};
    const parent = mainTabs.find(t => t.id === activeTab);
    return (
      <div className={`settings-page ${getTransitionClass()}`}>
        {renderHeader(
          <>
            <button onClick={goBack} className="settings-back-btn">
              <ArrowLeft size={20} />
            </button>
            <div className="settings-breadcrumb">
              {parent && <span className="settings-breadcrumb-parent">{parent.label}</span>}
              {parent && <ChevronRight size={12} className="settings-breadcrumb-sep" />}
              <span className="settings-breadcrumb-current">{meta.label || activeSubTab}</span>
            </div>
          </>
        )}
        <main className="settings-main">
          <div className="settings-container">
            {!apiReady && <OfflineBanner />}
            {searchQuery ? renderSearchResults() : renderSubTabContent()}
          </div>
        </main>
        {renderFooter()}
        {renderThemeModal()}{renderToast()}
      </div>
    );
  }

  if (activeTab) {
    const tab = mainTabs.find(t => t.id === activeTab);
    return (
      <div className={`settings-page ${getTransitionClass()}`}>
        {renderHeader(
          <>
            <button onClick={goBack} className="settings-back-btn">
              <ArrowLeft size={20} />
            </button>
            <span className="settings-page-title">{tab.label}</span>
          </>
        )}
        <main className="settings-main">
          <div className="settings-container">
            {!apiReady && <OfflineBanner />}
            {searchQuery ? renderSearchResults() : renderTabContent()}
          </div>
        </main>
        {renderFooter()}
        {renderThemeModal()}{renderToast()}
      </div>
    );
  }

  return (
    <div className={`settings-page ${getTransitionClass()}`}>
      <header className="settings-header">
        <div className="settings-header-inner settings-header-main">
          <div className="settings-header-left">
            <button onClick={goBack} className="settings-back-btn">
              <ArrowLeft size={20} />
            </button>
            <div className="settings-logo">
              <div className="settings-logo-icon">
                <span>M</span>
              </div>
              <span className="settings-logo-text">Settings</span>
            </div>
          </div>
          <div className="settings-header-search">
            <input type="text" placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="settings-search-input" />
            <SearchIcon size={16} className="settings-search-icon" />
            {searchQuery && <button onClick={() => setSearchQuery('')} className="settings-search-clear"><X size={16} /></button>}
          </div>
        </div>
      </header>

      <main className="settings-main">
        <div className="settings-container">
          {searchQuery ? renderSearchResults() : (
            <>
              {!apiReady && <OfflineBanner />}

              {userSettings.isCreator && (
                <GlassCard className="mb-6" glow>
                  <button onClick={() => window.location.href = '/creatordashboard'} className="settings-full-btn settings-full-btn-featured">
                    <div className="settings-row-icon settings-row-icon-featured"><LayoutDashboard size={20} /></div>
                    <div className="settings-full-btn-content">
                      <span className="settings-full-btn-text">Creator Dashboard</span>
                      <span className="settings-full-btn-sub">Analytics, payouts & tools</span>
                    </div>
                    <ChevronRight size={18} className="settings-row-chevron" />
                  </button>
                </GlassCard>
              )}

              <div className="settings-tabs-grid">
                {mainTabs.map((tab) => (
                  <button key={tab.id} onClick={() => navigateTo(tab.id)} className="settings-tab-card">
                    <div className={`settings-tab-icon bg-gradient-to-br ${tab.gradient}`}>
                      {React.cloneElement(tab.icon, { size: 22, className: 'text-white' })}
                    </div>
                    <span className="settings-tab-label">{tab.label}</span>
                  </button>
                ))}
              </div>

              <SectionLabel>Quick Actions</SectionLabel>
              <GlassCard>
                <Row icon={<Palette size={20} />} label="Theme" subLabel={themes.find(t => t.id === currentTheme)?.name || 'Midnight'} onClick={() => setShowThemeModal(true)} />
                <Divider />
                <Row icon={<Lock size={20} />} label="Password" subLabel="Keep your account secure" onClick={() => navigateTo('account', 'password')} />
                {userSettings.subscription.plan === 'Free' && (<><Divider /><Row icon={<Zap size={20} />} label="Upgrade to Premium" subLabel="Unlock all features" onClick={() => window.location.href = '/prem'} /></>)}
              </GlassCard>
            </>
          )}
        </div>
      </main>

      <footer className="settings-footer">
        <div className="settings-footer-inner">
          <button onClick={handleLogout} className="settings-logout-btn">
            <LogOut size={18} />
            <span>Log Out</span>
          </button>
          <span className="settings-version">v1.0.0 · © {new Date().getFullYear()}</span>
        </div>
      </footer>

      {renderThemeModal()}{renderToast()}

      <style>{`
:root,
[data-theme="dark"] {
  --bg-primary: #0a0a0f;
  --bg-secondary: #12121a;
  --bg-tertiary: #1a1a25;
  --bg-hover: #222230;
  --bg-element: #16161f;
  --bg-glass: rgba(18, 18, 26, 0.8);
  --text-primary: #f0f0f5;
  --text-secondary: #9898a8;
  --text-muted: #68687a;
  --text-dim: #48485a;
  --accent: #10b981;
  --accent-hover: #059669;
  --accent-light: #34d399;
  --accent-glow: rgba(16, 185, 129, 0.2);
  --accent-gradient: linear-gradient(135deg, #10b981 0%, #34d399 100%);
  --danger: #ef4444;
  --danger-bg: rgba(239, 68, 68, 0.08);
  --danger-border: rgba(239, 68, 68, 0.15);
  --warning: #f59e0b;
  --warning-bg: rgba(245, 158, 11, 0.08);
  --warning-border: rgba(245, 158, 11, 0.12);
  --success: #22c55e;
  --info: #3b82f6;
  --border: rgba(255, 255, 255, 0.06);
  --border-hover: rgba(255, 255, 255, 0.1);
  --border-focus: rgba(16, 185, 129, 0.4);
  --premium-from: #f59e0b;
  --premium-to: #f97316;
  --premium-glow: rgba(245, 158, 11, 0.2);
}

[data-theme="ocean"] {
  --bg-primary: #0a1628;
  --bg-secondary: #0f1f38;
  --bg-tertiary: #162a48;
  --bg-hover: #1e3558;
  --bg-element: #12203a;
  --bg-glass: rgba(15, 31, 56, 0.8);
  --text-primary: #e2e8f0;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --text-dim: #475569;
  --accent: #3b82f6;
  --accent-hover: #2563eb;
  --accent-light: #60a5fa;
  --accent-glow: rgba(59, 130, 246, 0.2);
  --accent-gradient: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
  --border: rgba(59, 130, 246, 0.1);
  --border-hover: rgba(59, 130, 246, 0.15);
  --border-focus: rgba(59, 130, 246, 0.5);
}

[data-theme="purple"] {
  --bg-primary: #0f0520;
  --bg-secondary: #180a30;
  --bg-tertiary: #221040;
  --bg-hover: #2c1555;
  --bg-element: #1a0c35;
  --bg-glass: rgba(24, 10, 48, 0.8);
  --text-primary: #f3e8ff;
  --text-secondary: #c4b5fd;
  --text-muted: #8b5cf6;
  --text-dim: #6d28d9;
  --accent: #a855f7;
  --accent-hover: #9333ea;
  --accent-light: #c084fc;
  --accent-glow: rgba(168, 85, 247, 0.2);
  --accent-gradient: linear-gradient(135deg, #a855f7 0%, #ec4899 100%);
  --border: rgba(168, 85, 247, 0.1);
  --border-hover: rgba(168, 85, 247, 0.15);
  --border-focus: rgba(168, 85, 247, 0.5);
}

[data-theme="sunset"] {
  --bg-primary: #1a0a0a;
  --bg-secondary: #251212;
  --bg-tertiary: #301a1a;
  --bg-hover: #3d2222;
  --bg-element: #221414;
  --bg-glass: rgba(37, 18, 18, 0.8);
  --text-primary: #fef3c7;
  --text-secondary: #fdba74;
  --text-muted: #c2410c;
  --text-dim: #9a3412;
  --accent: #f97316;
  --accent-hover: #ea580c;
  --accent-light: #fb923c;
  --accent-glow: rgba(249, 115, 22, 0.2);
  --accent-gradient: linear-gradient(135deg, #f97316 0%, #ef4444 100%);
  --border: rgba(249, 115, 22, 0.1);
  --border-hover: rgba(249, 115, 22, 0.15);
  --border-focus: rgba(249, 115, 22, 0.5);
}

[data-theme="light"] {
  --bg-primary: #f8fafc;
  --bg-secondary: #ffffff;
  --bg-tertiary: #f1f5f9;
  --bg-hover: #e2e8f0;
  --bg-element: #ffffff;
  --bg-glass: rgba(255, 255, 255, 0.85);
  --text-primary: #0f172a;
  --text-secondary: #475569;
  --text-muted: #94a3b8;
  --text-dim: #cbd5e1;
  --accent: #0ea5e9;
  --accent-hover: #0284c7;
  --accent-light: #38bdf8;
  --accent-glow: rgba(14, 165, 233, 0.15);
  --accent-gradient: linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%);
  --danger: #dc2626;
  --danger-bg: rgba(220, 38, 38, 0.06);
  --danger-border: rgba(220, 38, 38, 0.15);
  --warning: #d97706;
  --warning-bg: rgba(217, 119, 6, 0.06);
  --warning-border: rgba(217, 119, 6, 0.12);
  --border: rgba(0, 0, 0, 0.08);
  --border-hover: rgba(0, 0, 0, 0.12);
  --border-focus: rgba(14, 165, 233, 0.4);
  --premium-from: #d97706;
  --premium-to: #ea580c;
  --premium-glow: rgba(217, 119, 6, 0.15);
}

.settings-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--bg-primary);
  color: var(--text-primary);
}

.settings-header {
  position: sticky;
  top: 0;
  z-index: 50;
  padding: 12px 16px;
  background: var(--bg-glass);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border-bottom: 1px solid var(--border);
}

.settings-header-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: 640px;
  margin: 0 auto;
}

.settings-header-main {
  justify-content: space-between;
}

.settings-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.settings-logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.settings-logo-icon {
  width: 40px;
  height: 40px;
  border-radius: 14px;
  background: var(--accent-gradient);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px var(--accent-glow);
}

.settings-logo-icon span {
  color: white;
  font-weight: 900;
  font-size: 18px;
}

.settings-logo-text {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.settings-header-search {
  position: relative;
  width: 100%;
  max-width: 220px;
}

.settings-search-input {
  width: 100%;
  padding: 10px 40px 10px 16px;
  border-radius: 14px;
  font-size: 14px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  color: var(--text-primary);
  outline: none;
  transition: all 0.2s;
}

.settings-search-input:focus {
  border-color: var(--border-focus);
  box-shadow: 0 0 0 3px var(--accent-glow);
}

.settings-search-input::placeholder {
  color: var(--text-dim);
}

.settings-search-icon {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-dim);
  pointer-events: none;
}

.settings-search-clear {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  padding: 2px;
  border-radius: 50%;
  display: flex;
  transition: all 0.15s;
}

.settings-search-clear:active {
  transform: translateY(-50%) scale(0.9);
}

.settings-back-btn {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-primary);
  flex-shrink: 0;
  transition: all 0.15s;
}

.settings-back-btn:active {
  transform: scale(0.92);
}

.settings-breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.settings-breadcrumb-parent {
  font-size: 12px;
  color: var(--text-muted);
  display: none;
}

@media (min-width: 640px) {
  .settings-breadcrumb-parent {
    display: inline;
  }
}

.settings-breadcrumb-sep {
  color: var(--text-dim);
  display: none;
}

@media (min-width: 640px) {
  .settings-breadcrumb-sep {
    display: inline;
  }
}

.settings-breadcrumb-current {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.settings-page-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
}

.settings-main {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  padding-bottom: 100px;
}

.settings-container {
  max-width: 640px;
  margin: 0 auto;
}

.settings-content-spacing {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.settings-footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 50;
  background: var(--bg-glass);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border-top: 1px solid var(--border);
}

.settings-footer-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  max-width: 640px;
  margin: 0 auto;
}

.settings-logout-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  border-radius: 14px;
  color: var(--danger);
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s;
}

.settings-logout-btn:hover {
  background: var(--danger-bg);
}

.settings-logout-btn:active {
  transform: scale(0.96);
}

.settings-version {
  font-size: 11px;
  color: var(--text-dim);
  font-weight: 500;
}

.settings-footer-text {
  text-align: center;
  padding: 24px 0 8px;
}

.settings-footer-text p {
  font-size: 12px;
  color: var(--text-dim);
}

.glass-card {
  border-radius: 20px;
  overflow: hidden;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  transition: all 0.25s;
}

.glass-card-hover:hover {
  border-color: var(--border-hover);
}

.glass-card-hover:active {
  transform: scale(0.995);
}

.glass-card-glow {
  box-shadow: 0 4px 30px var(--accent-glow), 0 0 0 1px var(--border);
}

.settings-row {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  transition: background 0.15s;
  text-align: left;
}

.settings-row:hover {
  background: var(--bg-hover);
}

.settings-row:active {
  background: var(--bg-tertiary);
}

.settings-row-danger:hover {
  background: var(--danger-bg);
}

.settings-row-left {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
  flex: 1;
}

.settings-row-icon {
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: var(--bg-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--text-muted);
  transition: all 0.15s;
}

.settings-row-icon-danger {
  background: var(--danger-bg);
  color: var(--danger);
}

.settings-row-icon-featured {
  background: linear-gradient(135deg, var(--premium-from), var(--premium-to));
  color: black;
}

.settings-row-text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}

.settings-row-label {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.3;
}

.settings-row-label-danger {
  color: var(--danger);
}

.settings-row-sublabel {
  font-size: 13px;
  color: var(--text-muted);
  line-height: 1.3;
  margin-top: 2px;
}

.settings-row-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  margin-left: 12px;
}

.settings-row-chevron {
  color: var(--text-dim);
  transition: transform 0.15s;
}

.settings-row:hover .settings-row-chevron {
  transform: translateX(2px);
}

.settings-divider {
  height: 1px;
  margin: 0 20px;
  background: linear-gradient(to right, transparent, var(--border), transparent);
}

.settings-section-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding-left: 4px;
  margin-bottom: 8px;
}

.section-label-danger {
  color: var(--danger);
  opacity: 0.5;
}

.toggle-switch {
  position: relative;
  width: 52px;
  height: 32px;
  border-radius: 16px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  flex-shrink: 0;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  cursor: pointer;
}

.toggle-switch[data-active="true"] {
  background: var(--accent-gradient);
  border-color: transparent;
  box-shadow: 0 0 20px var(--accent-glow);
}

.toggle-knob {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.toggle-switch[data-active="true"] .toggle-knob {
  transform: translateX(20px);
}

.toggle-switch:active {
  transform: scale(0.95);
}

.settings-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.settings-field-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.settings-input {
  width: 100%;
  padding: 14px 18px;
  border-radius: 16px;
  font-size: 15px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  color: var(--text-primary);
  outline: none;
  transition: all 0.2s;
}

.settings-input:focus {
  border-color: var(--border-focus);
  box-shadow: 0 0 0 4px var(--accent-glow);
  background: var(--bg-hover);
}

.settings-input::placeholder {
  color: var(--text-dim);
}

.settings-input-flex {
  flex: 1;
}

.settings-select {
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='%2368687a' viewBox='0 0 16 16'%3E%3Cpath d='M8 11L3 6h10z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 14px center;
  padding-right: 40px;
  cursor: pointer;
}

.settings-textarea {
  resize: none;
  min-height: 100px;
}

.settings-fields-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.settings-btn {
  width: 100%;
  padding: 16px 24px;
  border-radius: 16px;
  font-size: 15px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  transition: all 0.2s;
  cursor: pointer;
  border: none;
  outline: none;
}

.settings-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.settings-btn:disabled:active {
  transform: none;
}

.settings-btn-icon {
  flex-shrink: 0;
}

.settings-btn-primary {
  background: var(--accent-gradient);
  color: white;
  box-shadow: 0 8px 24px var(--accent-glow);
}

.settings-btn-primary:hover {
  box-shadow: 0 12px 32px var(--accent-glow);
  filter: brightness(1.05);
}

.settings-btn-primary:active {
  transform: scale(0.98);
}

.settings-btn-danger {
  background: linear-gradient(135deg, var(--danger), #f97171);
  color: white;
  box-shadow: 0 8px 24px rgba(239, 68, 68, 0.2);
}

.settings-btn-danger:active {
  transform: scale(0.98);
}

.settings-btn-ghost {
  background: var(--bg-tertiary);
  color: var(--accent);
  border: 1px solid var(--border);
}

.settings-btn-ghost:hover {
  background: var(--bg-hover);
  border-color: var(--border-hover);
}

.settings-btn-ghost:active {
  transform: scale(0.98);
}

.settings-btn-premium {
  background: linear-gradient(135deg, var(--premium-from), var(--premium-to));
  color: black;
  font-weight: 700;
  box-shadow: 0 8px 24px var(--premium-glow);
}

.settings-btn-premium:hover {
  filter: brightness(1.1);
  box-shadow: 0 12px 32px var(--premium-glow);
}

.settings-btn-premium:active {
  transform: scale(0.98);
}

.settings-full-btn {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  transition: background 0.15s;
  text-align: left;
}

.settings-full-btn:hover {
  background: var(--bg-hover);
}

.settings-full-btn:active {
  background: var(--bg-tertiary);
}

.settings-full-btn-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.settings-full-btn-text {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
}

.settings-full-btn-sub {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 2px;
}

.settings-icon-btn {
  width: 48px;
  height: 48px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.15s;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  color: var(--text-secondary);
}

.settings-icon-btn:active {
  transform: scale(0.92);
}

.settings-icon-btn-accent {
  background: var(--accent-gradient);
  border: none;
  color: white;
  box-shadow: 0 4px 16px var(--accent-glow);
}

.settings-action-btn {
  padding: 8px 18px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--accent);
  background: var(--accent-glow);
  transition: all 0.15s;
  white-space: nowrap;
}

.settings-action-btn:active {
  transform: scale(0.95);
}

.settings-link-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 500;
  color: var(--accent);
  transition: opacity 0.15s;
}

.settings-link-btn:active {
  opacity: 0.6;
}

.settings-inline-link {
  color: var(--accent);
  font-weight: 500;
}

.settings-danger-link {
  font-size: 13px;
  font-weight: 500;
  color: var(--danger);
  transition: opacity 0.15s;
}

.settings-danger-link:active {
  opacity: 0.6;
}

.settings-subtext {
  font-size: 13px;
  color: var(--text-muted);
  padding-left: 4px;
}

.settings-result-count {
  font-size: 12px;
  color: var(--text-muted);
  padding-left: 4px;
  font-weight: 500;
}

.settings-row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.profile-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border);
}

.profile-avatar-wrapper {
  position: relative;
}

.profile-avatar {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: var(--accent-gradient);
  padding: 3px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.profile-avatar-img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid var(--bg-primary);
}

.profile-avatar-text {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: var(--bg-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: 700;
  color: var(--text-primary);
}

.profile-avatar-edit {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: 0 4px 12px var(--accent-glow);
  transition: transform 0.15s;
}

.profile-avatar-edit:active {
  transform: scale(0.9);
}

.profile-info {
  text-align: center;
}

.profile-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: center;
}

.profile-name {
  font-size: 20px;
  font-weight: 700;
}

.profile-verified {
  color: var(--accent);
}

.profile-email {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 4px;
}

.manage-account-card {
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.manage-account-avatar {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  background: var(--accent-gradient);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 20px;
  color: white;
  flex-shrink: 0;
}

.manage-account-info {
  flex: 1;
  min-width: 0;
}

.manage-account-name {
  font-size: 16px;
  font-weight: 600;
}

.manage-account-email {
  font-size: 13px;
  color: var(--text-muted);
}

.manage-account-badge {
  font-size: 12px;
  font-weight: 600;
  padding: 6px 14px;
  border-radius: 10px;
  background: var(--accent-glow);
  color: var(--accent);
  white-space: nowrap;
}

.session-item {
  padding: 16px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.session-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.session-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--bg-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--text-muted);
}

.session-info {
  min-width: 0;
}

.session-name {
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.session-meta {
  font-size: 12px;
  color: var(--text-muted);
}

.session-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 6px 14px;
  border-radius: 10px;
  background: var(--accent-glow);
  color: var(--accent);
  white-space: nowrap;
}

.session-revoke-btn {
  font-size: 13px;
  font-weight: 600;
  color: var(--danger);
  padding: 8px 16px;
  border-radius: 12px;
  background: var(--danger-bg);
  transition: all 0.15s;
  white-space: nowrap;
}

.session-revoke-btn:active {
  transform: scale(0.95);
  opacity: 0.8;
}

.password-requirements {
  padding: 18px;
  border-radius: 18px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.password-req {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: var(--text-dim);
  transition: color 0.2s;
}

.password-req-met {
  color: var(--accent);
}

.password-req-dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--bg-hover);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  flex-shrink: 0;
}

.password-req-met .password-req-dot {
  background: var(--accent-glow);
}

.subscription-hero {
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.subscription-hero-icon {
  width: 60px;
  height: 60px;
  border-radius: 20px;
  background: linear-gradient(135deg, var(--premium-from), var(--premium-to));
  display: flex;
  align-items: center;
  justify-content: center;
  color: black;
  flex-shrink: 0;
  box-shadow: 0 8px 24px var(--premium-glow);
}

.subscription-hero-info {
  flex: 1;
}

.subscription-hero-title {
  font-size: 18px;
  font-weight: 700;
}

.subscription-hero-date {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 2px;
}

.subscription-hero-badge {
  font-size: 12px;
  font-weight: 700;
  padding: 8px 16px;
  border-radius: 12px;
  background: var(--bg-tertiary);
  color: var(--text-muted);
  white-space: nowrap;
}

.plans-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.plan-card {
  padding: 20px;
  border-radius: 18px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  transition: all 0.2s;
}

.plan-card:hover {
  border-color: var(--border-hover);
}

.plan-card-popular {
  border-color: var(--premium-from);
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.05), rgba(249, 115, 22, 0.02));
}

.plan-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.plan-name {
  font-weight: 700;
  font-size: 16px;
}

.plan-price-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.plan-popular-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 8px;
  background: linear-gradient(135deg, var(--premium-from), var(--premium-to));
  color: black;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.plan-price {
  font-weight: 700;
  color: var(--premium-from);
}

.plan-features {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.plan-feature {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: var(--text-secondary);
}

.plan-feature-check {
  color: var(--accent);
  flex-shrink: 0;
}

.danger-zone {
  padding: 28px;
  border-radius: 22px;
  background: var(--danger-bg);
  border: 1px solid var(--danger-border);
}

.danger-zone-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.danger-zone-icon {
  width: 42px;
  height: 42px;
  border-radius: 14px;
  background: var(--danger-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--danger);
}

.danger-zone-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--danger);
}

.danger-zone-desc {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 20px;
}

.danger-zone-list {
  list-style: none;
  margin-bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.danger-zone-item {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: var(--text-muted);
}

.danger-zone-item-icon {
  color: var(--danger);
  flex-shrink: 0;
}

.blocked-item {
  padding: 16px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.blocked-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.blocked-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #a855f7, #ec4899);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
  color: white;
  flex-shrink: 0;
}

.blocked-info {
  min-width: 0;
}

.blocked-name {
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.blocked-date {
  font-size: 12px;
  color: var(--text-muted);
}

.hidden-word-input-row {
  display: flex;
  gap: 12px;
}

.hidden-words-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.hidden-word-chip {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-radius: 14px;
  font-size: 13px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  transition: all 0.15s;
}

.hidden-word-chip:hover {
  border-color: var(--border-hover);
}

.hidden-word-chip-remove {
  color: var(--text-muted);
  padding: 2px;
  border-radius: 50%;
  display: flex;
  transition: all 0.15s;
}

.hidden-word-chip-remove:hover {
  color: var(--danger);
}

.hidden-word-chip-remove:active {
  transform: scale(0.9);
}

.data-download-card {
  padding: 24px;
}

.data-download-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.data-download-icon {
  width: 48px;
  height: 48px;
  border-radius: 16px;
  background: var(--accent-glow);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent);
}

.data-download-title {
  font-size: 17px;
  font-weight: 700;
}

.data-download-subtitle {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 2px;
}

.data-download-list {
  list-style: none;
  margin-bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.data-download-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: var(--text-secondary);
}

.data-download-check {
  color: var(--accent);
  flex-shrink: 0;
}

.contact-info-item {
  padding: 16px 20px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.contact-info-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: var(--bg-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
}

.contact-info-label {
  font-size: 11px;
  color: var(--text-dim);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.contact-info-value {
  font-size: 14px;
  font-weight: 500;
}

.offline-banner {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  border-radius: 18px;
  background: var(--warning-bg);
  border: 1px solid var(--warning-border);
}

.offline-banner-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: rgba(245, 158, 11, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--warning);
  flex-shrink: 0;
}

.offline-banner-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--warning);
}

.offline-banner-subtitle {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 2px;
}

.warning-banner {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px;
  border-radius: 18px;
  background: var(--warning-bg);
  border: 1px solid var(--warning-border);
}

.warning-banner-icon {
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: rgba(245, 158, 11, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--warning);
  flex-shrink: 0;
  margin-top: 2px;
}

.warning-banner-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--warning);
}

.warning-banner-sub {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 4px;
}

.info-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border-radius: 18px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
}

.info-banner-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: rgba(59, 130, 246, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--info);
  flex-shrink: 0;
  margin-top: 2px;
}

.info-banner-text {
  font-size: 13px;
  color: var(--text-muted);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 24px;
}

.empty-state-icon {
  width: 80px;
  height: 80px;
  border-radius: 24px;
  background: var(--bg-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-dim);
  margin-bottom: 20px;
}

.empty-state-title {
  font-size: 16px;
  font-weight: 500;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

.empty-state-subtitle {
  font-size: 13px;
  color: var(--text-dim);
}

.settings-tabs-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 24px;
}

@media (min-width: 640px) {
  .settings-tabs-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.settings-tab-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 24px 16px;
  border-radius: 22px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border);
  transition: all 0.2s;
}

.settings-tab-card:hover {
  border-color: var(--border-hover);
  transform: translateY(-2px);
}

.settings-tab-card:active {
  transform: scale(0.96);
}

.settings-tab-icon {
  width: 50px;
  height: 50px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
  transition: transform 0.2s;
}

.settings-tab-card:hover .settings-tab-icon {
  transform: scale(1.1) rotate(3deg);
}

.settings-tab-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
}

.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

@media (min-width: 640px) {
  .modal-overlay {
    align-items: center;
  }
}

.modal-sheet {
  width: 100%;
  max-width: 420px;
  max-height: 85vh;
  border-radius: 28px 28px 0 0;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  overflow-y: auto;
  animation: modal-slide-up 0.35s cubic-bezier(0.32, 0.72, 0, 1);
}

@media (min-width: 640px) {
  .modal-sheet {
    border-radius: 28px;
  }
}

.modal-handle {
  width: 36px;
  height: 4px;
  border-radius: 4px;
  background: var(--text-dim);
  margin: 12px auto;
}

@media (min-width: 640px) {
  .modal-handle {
    display: none;
  }
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 24px 20px;
}

.modal-title {
  font-size: 18px;
  font-weight: 700;
}

.modal-close {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--bg-tertiary);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  transition: all 0.15s;
}

.modal-close:active {
  transform: scale(0.9);
}

.modal-body {
  padding: 0 20px 28px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.theme-option {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 16px;
  border-radius: 18px;
  background: var(--bg-tertiary);
  border: 2px solid transparent;
  transition: all 0.2s;
}

.theme-option:hover {
  background: var(--bg-hover);
}

.theme-option:active {
  transform: scale(0.98);
}

.theme-option-active {
  border-color: var(--accent);
  background: var(--accent-glow);
}

.theme-preview {
  width: 52px;
  height: 40px;
  border-radius: 10px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex-shrink: 0;
  border-width: 2px;
  border-style: solid;
}

.theme-preview-accent {
  width: 16px;
  height: 4px;
  border-radius: 2px;
}

.theme-preview-line {
  height: 3px;
  border-radius: 2px;
  flex: 1;
}

.theme-preview-line-short {
  width: 60%;
}

.theme-option-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.theme-option-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.theme-option-id {
  font-size: 11px;
  color: var(--text-muted);
  text-transform: capitalize;
}

.theme-option-check {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.toast-container {
  position: fixed;
  bottom: 100px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 200;
  animation: toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.toast {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 24px;
  border-radius: 16px;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  backdrop-filter: blur(20px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
}

.toast-success {
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border);
}

.toast-icon {
  color: var(--accent);
}

.toast-error {
  background: var(--danger);
  color: white;
}

.loading-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: var(--bg-primary);
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--bg-tertiary);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.page-exit-right { animation: page-exit-right 0.15s ease-in forwards; }
.page-enter-right { animation: page-enter-right 0.25s cubic-bezier(0.32, 0.72, 0, 1) forwards; }
.page-exit-left { animation: page-exit-left 0.15s ease-in forwards; }
.page-enter-left { animation: page-enter-left 0.25s cubic-bezier(0.32, 0.72, 0, 1) forwards; }

@keyframes spin { to { transform: rotate(360deg); } }
@keyframes modal-slide-up {
  from { transform: translateY(100%); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
@keyframes toast-in {
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
@keyframes page-exit-right {
  from { transform: translateX(0); opacity: 1; }
  to { transform: translateX(30px); opacity: 0; }
}
@keyframes page-enter-right {
  from { transform: translateX(30px); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}
@keyframes page-exit-left {
  from { transform: translateX(0); opacity: 1; }
  to { transform: translateX(-30px); opacity: 0; }
}
@keyframes page-enter-left {
  from { transform: translateX(-30px); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}

.settings-main::-webkit-scrollbar { width: 0; height: 0; }
.settings-main { scrollbar-width: none; }
.modal-sheet::-webkit-scrollbar { width: 0; height: 0; }
.modal-sheet { scrollbar-width: none; }

@media (max-width: 768px) {
  .settings-footer-inner {
    padding-bottom: max(16px, env(safe-area-inset-bottom));
  }
}
      `}</style>
    </div>
  );
};

export default SettingsAndPrivacy;
