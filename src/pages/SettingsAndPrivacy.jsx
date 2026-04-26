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

// ─── Safe API helper ───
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
    { id: 'light', name: 'Light', icon: <Sun size={20} />, color: '#ffffff', textColor: '#000000', gradient: 'from-amber-100 to-white' },
    { id: 'dark', name: 'Midnight', icon: <Moon size={20} />, color: '#09090b', textColor: '#ffffff', gradient: 'from-violet-950 to-black' },
    { id: 'blue', name: 'Ocean', icon: <Palette size={20} />, color: '#050b14', textColor: '#ffffff', gradient: 'from-blue-950 to-slate-950' },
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
    if (themeId === 'system') {
      root.removeAttribute('data-theme');
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) root.setAttribute('data-theme', 'light');
    } else {
      root.setAttribute('data-theme', themeId);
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

  // ─── SEARCH ───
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

  // ─── SMOOTH UI COMPONENTS ───

  const Toggle = ({ value, onChange }) => (
    <button 
      onClick={() => onChange(!value)} 
      className="relative w-[52px] h-[32px] rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex-shrink-0 focus:outline-none active:scale-95"
      style={{ 
        background: value 
          ? 'linear-gradient(135deg, #10b981 0%, #34d399 100%)' 
          : 'rgba(255,255,255,0.08)',
        boxShadow: value ? '0 0 20px rgba(16, 185, 129, 0.3)' : 'none'
      }}
    >
      <div 
        className="absolute top-[3px] w-[26px] h-[26px] bg-white rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
        style={{ 
          transform: `translateX(${value ? '23px' : '3px'})`,
          boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
        }} 
      />
    </button>
  );

  const GlassCard = ({ children, className = '', hover = true, glow = false }) => (
    <div 
      className={`rounded-3xl overflow-hidden transition-all duration-300 ease-out ${hover ? 'hover:scale-[1.01] active:scale-[0.99]' : ''} ${className}`}
      style={{ 
        background: 'rgba(255,255,255,0.03)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.06)',
        boxShadow: glow ? '0 0 40px rgba(16, 185, 129, 0.08)' : '0 4px 24px rgba(0,0,0,0.1)'
      }}
    >
      {children}
    </div>
  );

  const Row = ({ icon, label, subLabel, children, onClick, danger, external }) => (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between px-5 py-4 transition-all duration-200 group ${danger ? '' : 'hover:bg-white/[0.03] active:bg-white/[0.05]'}`}
    >
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
          danger 
            ? 'bg-red-500/10 text-red-400 group-hover:bg-red-500/15' 
            : 'bg-white/[0.06] text-[#8E8E93] group-hover:bg-white/[0.08]'
        }`}>
          {icon}
        </div>
        <div className="flex flex-col items-start min-w-0">
          <span className={`text-[15px] leading-tight font-medium ${danger ? 'text-red-400' : 'text-white'}`}>{label}</span>
          {subLabel && <span className="text-[13px] text-[#636366] leading-tight mt-0.5">{subLabel}</span>}
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0 ml-3">
        {children}
        {external && <ExternalLink size={14} className="text-[#48484A]" />}
        {!children && !external && <ChevronRight size={18} className="text-[#48484A] group-hover:text-white/30 transition-colors" />}
      </div>
    </button>
  );

  const Divider = () => <div className="mx-5 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />;

  const SectionLabel = ({ children, className = '' }) => (
    <h3 className={`text-[11px] font-semibold text-[#48484A] uppercase tracking-[0.1em] px-2 mb-2 ${className}`}>{children}</h3>
  );

  const InputField = ({ label, type = 'text', value, onChange, placeholder, rows, select, options }) => {
    return (
      <div className="space-y-2">
        {label && <label className="text-[13px] text-[#8E8E93] block font-medium">{label}</label>}
        {select ? (
          <select value={value} onChange={onChange} className="setting-input appearance-none">{options}</select>
        ) : rows ? (
          <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows} className="setting-input resize-none" />
        ) : (
          <input type={type} value={value} onChange={onChange} placeholder={placeholder} className="setting-input" />
        )}
      </div>
    );
  };

  const Btn = ({ children, onClick, variant = 'primary', disabled, className = '', icon: Icon }) => {
    const variants = {
      primary: "bg-gradient-to-r from-[#10b981] to-[#34d399] text-white shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 active:scale-[0.98]",
      danger: "bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-lg shadow-red-500/20 hover:shadow-red-500/30 active:scale-[0.98]",
      ghost: "bg-white/[0.05] text-[#10b981] hover:bg-white/[0.08] active:scale-[0.98] border border-white/[0.06]",
      premium: "bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 text-black shadow-lg shadow-amber-500/25 hover:shadow-amber-500/35 active:scale-[0.98]",
    };
    return (
      <button 
        onClick={onClick} 
        disabled={disabled} 
        className={`w-full py-3.5 rounded-2xl font-semibold text-[15px] transition-all duration-200 ease-out disabled:opacity-30 disabled:cursor-not-allowed disabled:active:scale-100 flex items-center justify-center gap-2 ${variants[variant]} ${className}`}
      >
        {Icon && <Icon size={18} />}
        {children}
      </button>
    );
  };

  const OfflineBanner = () => (
    <div className="flex items-center gap-3 p-4 rounded-2xl mb-5" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.1) 0%, rgba(245,158,11,0.05) 100%)', border: '1px solid rgba(245,158,11,0.15)' }}>
      <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
        <WifiOff size={18} className="text-amber-400" />
      </div>
      <div>
        <p className="text-[13px] text-amber-300 font-semibold">Offline mode</p>
        <p className="text-[12px] text-[#8E8E93]">Settings saved locally. Syncs when connected.</p>
      </div>
    </div>
  );

  const EmptyState = ({ icon: Icon, title, subtitle }) => (
    <div className="flex flex-col items-center justify-center py-20 px-6">
      <div className="w-20 h-20 rounded-3xl bg-white/[0.03] flex items-center justify-center mb-5">
        <Icon size={36} className="text-[#48484A]" />
      </div>
      <p className="text-[16px] text-[#8E8E93] font-medium mb-1">{title}</p>
      {subtitle && <p className="text-[13px] text-[#48484A]">{subtitle}</p>}
    </div>
  );

  // ─── SUB-TAB RENDERERS ───

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-4 pb-6">
        <div className="relative group">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#10b981] to-[#8b5cf6] p-[3px] transition-transform duration-300 group-hover:scale-105">
            <div className="w-full h-full rounded-full overflow-hidden bg-[#1C1C1E] flex items-center justify-center">
              {userSettings.profileImage ? (
                <img src={userSettings.profileImage} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-bold text-white/80">{userSettings.username?.[0]?.toUpperCase() || 'G'}</span>
              )}
            </div>
          </div>
          <button className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#10b981] flex items-center justify-center shadow-lg shadow-emerald-500/30 active:scale-90 transition-transform">
            <Sparkles size={14} className="text-white" />
          </button>
        </div>
        <div className="text-center">
          <div className="flex items-center gap-2 justify-center">
            <span className="text-xl font-bold text-white">{userSettings.username}</span>
            {userSettings.verified && <CheckCircle size={18} className="text-[#10b981]" />}
          </div>
          <p className="text-[13px] text-[#636366] mt-0.5">{userSettings.email || 'Add your email'}</p>
        </div>
      </div>
      
      <div className="space-y-4">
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
    <div className="space-y-5">
      <GlassCard hover={false} glow>
        <div className="p-5 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#10b981] to-[#8b5cf6] flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
            {userSettings.username?.[0]?.toUpperCase() || 'G'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[16px] font-semibold text-white">{userSettings.username}</div>
            <div className="text-[13px] text-[#636366]">{userSettings.email || 'No email'}</div>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <span className="text-[12px] font-semibold text-emerald-400">Active</span>
          </div>
        </div>
      </GlassCard>
      
      <GlassCard>
        <button onClick={() => { localStorage.removeItem('token'); window.location.href = '/login'; }} className="w-full px-5 py-4 flex items-center gap-4 hover:bg-white/[0.03] active:bg-white/[0.05] transition-colors">
          <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
            <UserPlus size={18} />
          </div>
          <span className="text-[15px] text-white font-medium">Log in to Another Account</span>
        </button>
      </GlassCard>
      
      {userSettings.isCreator && (
        <GlassCard>
          <button onClick={() => window.location.href = '/creatordashboard'} className="w-full px-5 py-4 flex items-center gap-4 hover:bg-white/[0.03] transition-colors">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
              <LayoutDashboard size={18} />
            </div>
            <div className="flex-1 text-left">
              <div className="text-[15px] text-white font-medium">Creator Dashboard</div>
              <div className="text-[13px] text-[#636366]">Analytics, payouts & more</div>
            </div>
            <ChevronRight size={18} className="text-[#48484A]" />
          </button>
        </GlassCard>
      )}
    </div>
  );

  const renderSecurity = () => (
    <div className="space-y-5">
      <div className="flex items-center justify-between px-1">
        <span className="text-[13px] text-[#636366]">Active sessions</span>
        <button onClick={fetchLoginActivity} className="text-[13px] text-[#10b981] font-medium flex items-center gap-1.5 active:opacity-60">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>
      
      {userSettings.loginActivity.length === 0 ? (
        <EmptyState icon={Shield} title="No sessions loaded" subtitle="Tap refresh to load active sessions" />
      ) : (
        <GlassCard>
          {userSettings.loginActivity.map((s, i) => (
            <React.Fragment key={s._id || i}>
              <div className="px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/[0.05] flex items-center justify-center flex-shrink-0">
                    <Smartphone size={18} className="text-[#8E8E93]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] text-white font-medium truncate">{s.device || 'Unknown'}</div>
                    <div className="text-[12px] text-[#636366]">{s.ip} · {new Date(s.createdAt).toLocaleString()}</div>
                  </div>
                </div>
                {s.current ? (
                  <span className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex-shrink-0">This device</span>
                ) : (
                  <button onClick={() => revokeSession(s._id)} className="text-[13px] text-red-400 font-semibold flex-shrink-0 active:opacity-60 px-3 py-1.5 rounded-full hover:bg-red-500/10 transition-colors">Revoke</button>
                )}
              </div>
              {i < userSettings.loginActivity.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </GlassCard>
      )}
      
      <div className="flex items-start gap-3 p-4 rounded-2xl" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.08) 0%, rgba(245,158,11,0.03) 100%)', border: '1px solid rgba(245,158,11,0.1)' }}>
        <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
          <AlertTriangle size={16} className="text-amber-400" />
        </div>
        <div>
          <p className="text-[13px] text-amber-300 font-semibold">Suspicious activity?</p>
          <p className="text-[13px] text-[#8E8E93] mt-1">Revoke unknown sessions and <button onClick={() => navigateTo('account', 'password')} className="text-[#10b981] font-medium">change your password</button>.</p>
        </div>
      </div>
    </div>
  );

  const renderPassword = () => (
    <div className="space-y-6">
      <div className="space-y-4">
        <InputField label="Current Password" type="password" value={passwordForm.currentPassword} onChange={e => setPasswordForm(p => ({ ...p, currentPassword: e.target.value }))} placeholder="Current password" />
        <InputField label="New Password" type="password" value={passwordForm.newPassword} onChange={e => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))} placeholder="New password" />
        <InputField label="Confirm" type="password" value={passwordForm.confirmPassword} onChange={e => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))} placeholder="Confirm new password" />
      </div>
      
      <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04] space-y-3">
        {[
          { l: '8+ characters', m: passwordForm.newPassword.length >= 8 },
          { l: 'Contains a number', m: /\d/.test(passwordForm.newPassword) },
          { l: 'Uppercase letter', m: /[A-Z]/.test(passwordForm.newPassword) },
          { l: 'Passwords match', m: passwordForm.newPassword.length > 0 && passwordForm.newPassword === passwordForm.confirmPassword },
        ].map((r, i) => (
          <div key={i} className="flex items-center gap-3 text-[13px]">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300 ${r.m ? 'bg-emerald-500/20 scale-100' : 'bg-white/[0.05] scale-95'}`}>
              {r.m && <Check size={12} className="text-emerald-400" />}
            </div>
            <span className={`transition-colors duration-200 ${r.m ? 'text-emerald-400' : 'text-[#48484A]'}`}>{r.l}</span>
          </div>
        ))}
      </div>
      
      <Btn onClick={changePassword} icon={<Shield size={18} />}>Update Password</Btn>
    </div>
  );

  const renderSubscription = () => (
    <div className="space-y-5">
      <GlassCard hover={false} glow>
        <div className="p-6 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 via-yellow-400 to-orange-400 flex items-center justify-center flex-shrink-0 shadow-lg shadow-amber-500/20">
            <Zap size={28} className="text-black" />
          </div>
          <div className="flex-1">
            <div className="text-lg font-bold text-white">{userSettings.subscription.plan} Plan</div>
            {userSettings.subscription.renewalDate && <div className="text-[13px] text-[#636366]">Renews {new Date(userSettings.subscription.renewalDate).toLocaleDateString()}</div>}
          </div>
          <span className={`text-[12px] font-bold px-4 py-2 rounded-full ${userSettings.subscription.plan === 'Free' ? 'bg-white/[0.06] text-[#8E8E93]' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
            {userSettings.subscription.plan}
          </span>
        </div>
      </GlassCard>
      
      <Btn variant="premium" onClick={() => window.location.href = '/prem'} icon={<Zap size={18} />}>
        {userSettings.subscription.plan === 'Free' ? 'Upgrade to Premium' : 'Manage Subscription'}
      </Btn>
      
      <div className="grid grid-cols-1 gap-3">
        {[
          { plan: 'Free', price: '$0', f: ['Standard quality', 'Basic profile', 'Ads included'], active: false },
          { plan: 'Pro', price: '$9.99/mo', f: ['HD uploads', 'No ads', 'Advanced analytics', 'Priority support'], active: false, popular: true },
          { plan: 'Business', price: '$29.99/mo', f: ['4K uploads', 'No ads', 'API access', 'Dedicated support', 'Custom branding'], active: false },
        ].map((p, i) => (
          <div key={i} className={`p-5 rounded-2xl transition-all duration-300 hover:scale-[1.01] ${p.popular ? 'ring-1 ring-amber-400/30 bg-amber-400/[0.03]' : ''}`} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-white">{p.plan}</span>
              <div className="flex items-center gap-2">
                {p.popular && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 uppercase">Popular</span>}
                <span className="font-bold text-amber-400">{p.price}</span>
              </div>
            </div>
            <div className="space-y-2">
              {p.f.map((f, j) => (
                <div key={j} className="flex items-center gap-2.5 text-[13px] text-[#8E8E93]">
                  <div className="w-4 h-4 rounded-full bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                    <Check size={10} className="text-emerald-400" />
                  </div>
                  {f}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderDelete = () => (
    <div className="space-y-5">
      <div className="p-6 rounded-2xl" style={{ background: 'linear-gradient(135deg, rgba(239,68,68,0.08) 0%, rgba(239,68,68,0.03) 100%)', border: '1px solid rgba(239,68,68,0.15)' }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
            <AlertTriangle size={20} className="text-red-400" />
          </div>
          <h3 className="text-lg font-bold text-red-400">Danger Zone</h3>
        </div>
        <p className="text-[14px] text-[#8E8E93] mb-5">This is permanent and cannot be undone.</p>
        <ul className="space-y-3 mb-6">
          {['All videos, comments, and likes removed', 'Followers and following deleted', 'Username released', 'Cannot re-sign up for 30 days'].map((t, i) => (
            <li key={i} className="flex items-start gap-3 text-[13px] text-[#636366]">
              <div className="w-4 h-4 rounded-full bg-red-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <X size={10} className="text-red-400" />
              </div>
              {t}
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
    <div className="space-y-5">
      <p className="text-[13px] text-[#636366] px-1">Blocked users can't view your profile or contact you.</p>
      {blockedUsers.length === 0 ? (
        <EmptyState icon={Ban} title="No blocked accounts" subtitle="Users you block will appear here" />
      ) : (
        <GlassCard>
          {blockedUsers.map((u, i) => (
            <React.Fragment key={u._id || i}>
              <div className="px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">{u.username?.[0]?.toUpperCase() || '?'}</div>
                  <div className="min-w-0">
                    <div className="text-[14px] text-white font-medium truncate">{u.username}</div>
                    <div className="text-[12px] text-[#636366]">{new Date(u.blockedAt).toLocaleDateString()}</div>
                  </div>
                </div>
                <button onClick={() => unblockUser(u._id)} className="text-[13px] text-[#10b981] font-semibold flex-shrink-0 px-4 py-2 rounded-full hover:bg-emerald-500/10 active:scale-95 transition-all">Unblock</button>
              </div>
              {i < blockedUsers.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </GlassCard>
      )}
    </div>
  );

  const renderHidden = () => (
    <div className="space-y-5">
      <p className="text-[13px] text-[#636366] px-1">Comments containing these words will be filtered.</p>
      <div className="flex gap-3">
        <input 
          type="text" 
          value={newHiddenWord} 
          onChange={e => setNewHiddenWord(e.target.value)} 
          onKeyDown={e => e.key === 'Enter' && addHiddenWord()}
          placeholder="Add a word..."
          className="setting-input flex-1"
        />
        <button onClick={addHiddenWord} className="w-12 h-12 rounded-2xl bg-gradient-to-r from-[#10b981] to-[#34d399] flex items-center justify-center text-white active:scale-90 transition-transform shadow-lg shadow-emerald-500/20 flex-shrink-0">
          <Plus size={20} />
        </button>
      </div>
      {hiddenWords.length === 0 ? (
        <EmptyState icon={Filter} title="No hidden words yet" subtitle="Add words to filter from comments" />
      ) : (
        <>
          <div className="flex items-center justify-between px-1">
            <span className="text-[13px] text-[#636366]">{hiddenWords.length} word{hiddenWords.length !== 1 ? 's' : ''}</span>
            <button onClick={() => { if (window.confirm('Clear all?')) { setHiddenWords([]); showToast('Cleared'); } }} className="text-[13px] text-red-400 font-medium">Clear All</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {hiddenWords.map((w, i) => (
              <span key={i} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] text-white/80 transition-all duration-200 hover:scale-105" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.06)' }}>
                {w}
                <button onClick={() => removeHiddenWord(w)} className="text-[#636366] hover:text-red-400 transition-colors active:scale-90">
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
    <div className="space-y-5">
      <GlassCard hover={false} glow>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
              <Database size={22} className="text-emerald-400" />
            </div>
            <div>
              <h3 className="text-[17px] font-bold text-white">Download Your Data</h3>
              <p className="text-[13px] text-[#636366]">Get a copy of everything on MintZa</p>
            </div>
          </div>
          <ul className="space-y-3 mb-6">
            {['Profile & settings', 'Videos & thumbnails', 'Comments & likes', 'Messages', 'Login history'].map((t, i) => (
              <li key={i} className="flex items-center gap-3 text-[13px] text-[#8E8E93]">
                <div className="w-4 h-4 rounded-full bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                  <Check size={10} className="text-emerald-400" />
                </div>
                {t}
              </li>
            ))}
          </ul>
          <Btn onClick={downloadData} icon={<Download size={18} />}>Request Download</Btn>
        </div>
      </GlassCard>
      
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
        <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Info size={14} className="text-blue-400" />
        </div>
        <p className="text-[13px] text-[#636366]">May take up to 24 hours. You'll be notified when ready.</p>
      </div>
    </div>
  );

  const renderReport = () => (
    <div className="space-y-5">
      <InputField label="Category *" select value={reportForm.category} onChange={e => setReportForm(p => ({ ...p, category: e.target.value }))} options={
        <><option value="">Select category</option><option value="bug">Bug / Technical</option><option value="account">Account</option><option value="content">Content</option><option value="harassment">Harassment</option><option value="copyright">Copyright</option><option value="other">Other</option></>
      } />
      <InputField label="Description *" value={reportForm.description} onChange={e => setReportForm(p => ({ ...p, description: e.target.value }))} placeholder="Describe the issue..." rows={5} />
      <InputField label="Email (optional)" type="email" value={reportForm.email} onChange={e => setReportForm(p => ({ ...p, email: e.target.value }))} placeholder="For follow-up" />
      <Btn onClick={submitReport} icon={<Flag size={18} />}>Submit Report</Btn>
    </div>
  );

  const renderContact = () => (
    <div className="space-y-5">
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
            <div className="px-5 py-4 flex items-center gap-4">
              <div className="w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center text-[#636366]">{c.icon}</div>
              <div><div className="text-[11px] text-[#48484A] uppercase tracking-wider">{c.l}</div><div className="text-[14px] text-white font-medium">{c.v}</div></div>
            </div>
            {i < 1 && <Divider />}
          </React.Fragment>
        ))}
      </GlassCard>
    </div>
  );

  const renderFeedback = () => (
    <div className="space-y-5">
      <InputField label="Subject *" value={feedbackForm.subject} onChange={e => setFeedbackForm(p => ({ ...p, subject: e.target.value }))} placeholder="What's your feedback about?" />
      <InputField label="Message *" value={feedbackForm.message} onChange={e => setFeedbackForm(p => ({ ...p, message: e.target.value }))} placeholder="Tell us what you think..." rows={5} />
      <Btn onClick={submitFeedback} icon={<Send size={18} />}>Submit Feedback</Btn>
    </div>
  );

  const renderSubTabContent = () => {
    const map = { overview: renderOverview, manage: renderManage, security: renderSecurity, password: renderPassword, subscription: renderSubscription, delete: renderDelete, blocked: renderBlocked, hidden: renderHidden, data: renderData, report: renderReport, contact: renderContact, feedback: renderFeedback };
    return map[activeSubTab]?.() || null;
  };

  // ─── TAB VIEWS ───

  const renderAccountTab = () => (
    <div className="space-y-6">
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
      
      <SectionLabel className="text-red-500/40">Danger</SectionLabel>
      <GlassCard>
        <Row icon={<Trash size={20} />} label="Delete Account" subLabel="Permanently delete" danger onClick={() => navigateTo('account', 'delete')} />
      </GlassCard>
    </div>
  );

  const renderPrivacyTab = () => (
    <div className="space-y-6">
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
    <div className="space-y-6">
      <SectionLabel>Appearance</SectionLabel>
      <GlassCard>
        <Row icon={<Palette size={20} />} label="Theme" subLabel={themes.find(t => t.id === currentTheme)?.name || 'Dark'} onClick={() => setShowThemeModal(true)} />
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
    <div className="space-y-6">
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
      <div className="space-y-6">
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
        <div className="text-center pt-6 pb-4">
          <p className="text-[12px] text-[#48484A]">MintZa v1.0.0 · © {new Date().getFullYear()} MintZa Inc.</p>
        </div>
      </div>
    );
  };

  const renderTabContent = () => {
    const map = { account: renderAccountTab, privacy: renderPrivacyTab, preferences: renderPreferencesTab, support: renderSupportTab, about: renderAboutTab };
    return map[activeTab]?.() || null;
  };

  // ─── SEARCH RESULTS ───
  const renderSearchResults = () => (
    <div className="space-y-4">
      <span className="text-[12px] text-[#636366] px-2 font-medium">{searchResults.length} result{searchResults.length !== 1 ? 's' : ''}</span>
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

  // ─── SHARED LAYOUT ───
  const getTransitionClass = () => {
    switch (pageTransition) {
      case 'exit': return 'animate-slide-out-right';
      case 'enter': return 'animate-slide-in-right';
      case 'exit-reverse': return 'animate-slide-out-left';
      case 'enter-reverse': return 'animate-slide-in-left';
      default: return '';
    }
  };

  const renderHeader = (left) => (
    <header className="sticky top-0 z-30 px-4 py-3" style={{ background: 'rgba(9,9,11,0.8)', backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <div className="flex items-center gap-3">
        {left}
        <div className="flex-1" />
        {activeTab && (
          <div className="relative w-full max-w-[200px] ml-2">
            <input type="text" placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl px-4 py-2 text-[13px] text-white placeholder-[#48484A] focus:outline-none transition-all duration-200"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.06)' }} />
            {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#636366] active:scale-90 transition-transform"><X size={14} /></button>}
          </div>
        )}
      </div>
    </header>
  );

  const renderFooter = () => (
    <footer className="sticky bottom-0 z-30 mt-4" style={{ background: 'rgba(9,9,11,0.8)', backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
      <div className="max-w-xl mx-auto flex items-center justify-between px-5 py-4">
        <button onClick={handleLogout} className="flex items-center gap-2.5 text-red-400 active:opacity-60 transition-all duration-200 py-2 px-4 rounded-2xl hover:bg-red-500/10">
          <LogOut size={18} /><span className="text-[14px] font-medium">Log Out</span>
        </button>
        <span className="text-[11px] text-[#48484A] font-medium">v1.0.0</span>
      </div>
    </footer>
  );

  const renderThemeModal = () => showThemeModal && (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)' }} onClick={() => setShowThemeModal(false)}>
      <div className="w-full sm:max-w-sm sm:rounded-3xl rounded-t-3xl p-6 animate-slide-up-modal" style={{ background: 'rgba(28,28,30,0.95)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.08)' }} onClick={e => e.stopPropagation()}>
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-6 sm:hidden" />
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-[18px] font-bold text-white">Theme</h3>
          <button onClick={() => setShowThemeModal(false)} className="w-8 h-8 rounded-full bg-white/[0.06] flex items-center justify-center text-[#8E8E93] active:scale-90 transition-transform">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3">
          {themes.map(theme => (
            <button key={theme.id} onClick={() => { applyTheme(theme.id); setShowThemeModal(false); }}
              className={`w-full flex items-center gap-4 px-4 py-4 rounded-2xl transition-all duration-200 active:scale-[0.98] ${currentTheme === theme.id ? 'bg-emerald-500/10 ring-1 ring-emerald-500/20' : 'hover:bg-white/[0.04]'}`}
              style={{ background: currentTheme === theme.id ? undefined : 'rgba(255,255,255,0.02)', border: currentTheme === theme.id ? undefined : '1px solid rgba(255,255,255,0.04)' }}>
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: theme.color, color: theme.textColor, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)' }}>
                {React.cloneElement(theme.icon, { size: 22 })}
              </div>
              <span className="text-[15px] text-white flex-1 text-left font-medium">{theme.name}</span>
              {currentTheme === theme.id && (
                <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center">
                  <Check size={14} className="text-white" />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderToast = () => toast && (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 animate-toast-in">
      <div className={`px-6 py-3 rounded-2xl text-[14px] font-medium flex items-center gap-2 ${toast.type === 'error' ? 'bg-red-500 text-white' : 'bg-white/[0.1] text-white border border-white/[0.1]'}`}
        style={{ backdropFilter: 'blur(20px)', boxShadow: '0 12px 40px rgba(0,0,0,0.4)' }}>
        {toast.type !== 'error' && <Check size={16} className="text-emerald-400" />}
        {toast.message}
      </div>
    </div>
  );

  // ─── LOADING ───
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ background: '#09090b' }}>
        <div className="w-8 h-8 border-2 border-[#10b981] border-t-transparent rounded-full animate-spin" style={{ boxShadow: '0 0 20px rgba(16,185,129,0.3)' }} />
      </div>
    );
  }

  // ─── LEVEL 3: SUB-TAB ───
  if (activeSubTab) {
    const meta = subTabMeta[activeSubTab] || {};
    const parent = mainTabs.find(t => t.id === activeTab);
    return (
      <div className={`flex flex-col min-h-screen ${getTransitionClass()}`} style={{ background: '#09090b', color: '#fff' }}>
        {renderHeader(
          <>
            <button onClick={goBack} className="w-10 h-10 rounded-xl bg-white/[0.05] flex items-center justify-center active:scale-90 transition-transform">
              <ArrowLeft size={20} className="text-white" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              {parent && <span className="text-[12px] text-[#48484A] hidden sm:inline font-medium">{parent.label}</span>}
              {parent && <ChevronRight size={12} className="text-[#48484A] hidden sm:inline" />}
              <span className="text-[16px] font-semibold text-white truncate">{meta.label || activeSubTab}</span>
            </div>
          </>
        )}
        <main className="flex-1 overflow-y-auto px-4 pb-4">
          <div className="max-w-xl mx-auto">
            {!apiReady && <OfflineBanner />}
            {searchQuery ? renderSearchResults() : renderSubTabContent()}
          </div>
        </main>
        {renderFooter()}
        {renderThemeModal()}{renderToast()}
      </div>
    );
  }

  // ─── LEVEL 2: TAB ───
  if (activeTab) {
    const tab = mainTabs.find(t => t.id === activeTab);
    return (
      <div className={`flex flex-col min-h-screen ${getTransitionClass()}`} style={{ background: '#09090b', color: '#fff' }}>
        {renderHeader(
          <>
            <button onClick={goBack} className="w-10 h-10 rounded-xl bg-white/[0.05] flex items-center justify-center active:scale-90 transition-transform">
              <ArrowLeft size={20} className="text-white" />
            </button>
            <span className="text-[18px] font-bold text-white">{tab.label}</span>
          </>
        )}
        <main className="flex-1 overflow-y-auto px-4 pb-4">
          <div className="max-w-xl mx-auto">
            {!apiReady && <OfflineBanner />}
            {searchQuery ? renderSearchResults() : renderTabContent()}
          </div>
        </main>
        {renderFooter()}
        {renderThemeModal()}{renderToast()}
      </div>
    );
  }

  // ─── LEVEL 1: MAIN ───
  return (
    <div className={`flex flex-col min-h-screen ${getTransitionClass()}`} style={{ background: '#09090b', color: '#fff' }}>
      <header className="sticky top-0 z-30 px-4 py-4" style={{ background: 'rgba(9,9,11,0.8)', backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <div className="flex items-center justify-between max-w-xl mx-auto">
          <div className="flex items-center gap-3">
            <button onClick={goBack} className="w-10 h-10 rounded-xl bg-white/[0.05] flex items-center justify-center active:scale-90 transition-transform">
              <ArrowLeft size={20} className="text-white" />
            </button>
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#10b981] to-[#8b5cf6] flex items-center justify-center flex-shrink-0 shadow-lg shadow-emerald-500/20">
              <span className="text-white font-black text-lg">M</span>
            </div>
            <span className="text-[20px] font-bold tracking-tight">Settings</span>
          </div>
          <div className="relative w-full max-w-[200px] ml-4">
            <input type="text" placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl px-4 py-2.5 text-[13px] text-white placeholder-[#48484A] focus:outline-none transition-all duration-200"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.06)' }} />
            <SearchIcon size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#48484A] pointer-events-none" />
            {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#48484A] active:scale-90 transition-transform"><X size={16} /></button>}
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 pb-4">
        <div className="max-w-xl mx-auto">
          {searchQuery ? renderSearchResults() : (
            <>
              {!apiReady && <OfflineBanner />}
              
              {userSettings.isCreator && (
                <GlassCard className="mb-6" glow>
                  <button onClick={() => window.location.href = '/creatordashboard'} className="w-full px-5 py-4 flex items-center gap-4 hover:bg-white/[0.03] active:bg-white/[0.05] transition-colors">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-amber-500/20">
                      <LayoutDashboard size={20} className="text-white" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-[15px] font-semibold text-white">Creator Dashboard</div>
                      <div className="text-[13px] text-[#636366]">Analytics, payouts & tools</div>
                    </div>
                    <ChevronRight size={18} className="text-[#48484A]" />
                  </button>
                </GlassCard>
              )}
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                {mainTabs.map((tab, i) => (
                  <button key={tab.id} onClick={() => navigateTo(tab.id)}
                    className="flex flex-col items-center gap-3 p-5 rounded-3xl active:scale-[0.96] transition-all duration-200 group"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${tab.gradient} flex items-center justify-center flex-shrink-0 shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
                      {React.cloneElement(tab.icon, { size: 22, className: 'text-white' })}
                    </div>
                    <span className="text-[13px] font-semibold text-white/80 group-hover:text-white transition-colors">{tab.label}</span>
                  </button>
                ))}
              </div>
              
              <SectionLabel>Quick Actions</SectionLabel>
              <GlassCard>
                <Row icon={<Palette size={20} />} label="Theme" subLabel={themes.find(t => t.id === currentTheme)?.name || 'Dark'} onClick={() => setShowThemeModal(true)} />
                <Divider />
                <Row icon={<Lock size={20} />} label="Password" subLabel="Keep your account secure" onClick={() => navigateTo('account', 'password')} />
                {userSettings.subscription.plan === 'Free' && (<><Divider /><Row icon={<Zap size={20} />} label="Upgrade to Premium" subLabel="Unlock all features" onClick={() => window.location.href = '/prem'} /></>)}
              </GlassCard>
            </>
          )}
        </div>
      </main>

      <footer className="sticky bottom-0 z-30 mt-4" style={{ background: 'rgba(9,9,11,0.8)', backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
        <div className="max-w-xl mx-auto flex items-center justify-between px-5 py-4">
          <button onClick={handleLogout} className="flex items-center gap-2.5 text-red-400 active:opacity-60 transition-all duration-200 py-2 px-4 rounded-2xl hover:bg-red-500/10">
            <LogOut size={18} /><span className="text-[14px] font-medium">Log Out</span>
          </button>
          <span className="text-[11px] text-[#48484A] font-medium">v1.0.0 · © {new Date().getFullYear()}</span>
        </div>
      </footer>

      {renderThemeModal()}{renderToast()}

      <style>{`
        .setting-input {
          width: 100%;
          border-radius: 16px;
          padding: 14px 18px;
          font-size: 15px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.06);
          color: white;
          transition: all 0.2s ease;
          outline: none;
        }
        .setting-input:focus {
          border-color: rgba(16, 185, 129, 0.4);
          box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.08);
          background: rgba(255,255,255,0.04);
        }
        .setting-input::placeholder { color: #48484A; }
        
        select.setting-input {
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='%2348484A' viewBox='0 0 16 16'%3E%3Cpath d='M8 11L3 6h10z'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 14px center;
          padding-right: 40px;
        }
        
        @keyframes slide-up-modal {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-up-modal {
          animation: slide-up-modal 0.35s cubic-bezier(0.32, 0.72, 0, 1) forwards;
        }
        
        @keyframes toast-in {
          from { transform: translate(-50%, 20px); opacity: 0; }
          to { transform: translate(-50%, 0); opacity: 1; }
        }
        .animate-toast-in {
          animation: toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        
        @keyframes slide-out-right {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(30px); opacity: 0; }
        }
        .animate-slide-out-right {
          animation: slide-out-right 0.15s ease-in forwards;
        }
        
        @keyframes slide-in-right {
          from { transform: translateX(30px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.25s cubic-bezier(0.32, 0.72, 0, 1) forwards;
        }
        
        @keyframes slide-out-left {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(-30px); opacity: 0; }
        }
        .animate-slide-out-left {
          animation: slide-out-left 0.15s ease-in forwards;
        }
        
        @keyframes slide-in-left {
          from { transform: translateX(-30px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slide-in-left {
          animation: slide-in-left 0.25s cubic-bezier(0.32, 0.72, 0, 1) forwards;
        }
        
        ::-webkit-scrollbar { width: 0; height: 0; }
        * { scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default SettingsAndPrivacy;
