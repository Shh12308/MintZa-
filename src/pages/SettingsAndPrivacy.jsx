import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  User, Shield, Sun, Moon, Monitor, Palette, Check, X, ChevronRight,
  Lock, Bell, Download, Ban, History, Eye, Trash, EyeOff,
  AlertTriangle, LifeBuoy, BookOpen, MessageCircle, FileText, Globe,
  ShieldAlert, Database, Cookie, Send, Copyright, FolderOpen, Users, Zap, LogOut, Smartphone,
  Video, Mail, QrCode, Search as SearchIcon, Hash, Filter, Megaphone,
  Code, Briefcase, Newspaper, Package, Wrench,
  CheckCircle, Settings as SettingsIcon, ArrowLeft, ExternalLink, UserPlus, RefreshCw,
  Plus, UserMinus, MessageSquare, Flag, Phone, AtSign, Globe2, ShieldCheck, Info,
  ChevronDown, Image, LayoutDashboard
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
    loginActivity: []
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '', newPassword: '', confirmPassword: ''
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
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchSettings = async () => {
    try {
      const res = await axios.get(`${BACKEND}/api/settings`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.data) setUserSettings(prev => ({ ...prev, ...res.data }));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const updatePrivacy = async (key, value) => {
    try {
      await axios.patch(`${BACKEND}/api/settings/privacy`, { [key]: value }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserSettings(prev => ({ ...prev, privacy: { ...prev.privacy, [key]: value } }));
      showToast('Updated');
    } catch { showToast('Failed to update', 'error'); }
  };

  const updatePreferences = async (key, value) => {
    try {
      await axios.patch(`${BACKEND}/api/settings/preferences`, { [key]: value }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserSettings(prev => ({ ...prev, preferences: { ...prev.preferences, [key]: value } }));
      showToast('Updated');
    } catch { showToast('Failed to update', 'error'); }
  };

  const updateProfile = async (data) => {
    try {
      await axios.patch(`${BACKEND}/api/settings/profile`, data, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserSettings(prev => ({ ...prev, ...data }));
      showToast('Profile saved');
    } catch { showToast('Failed to save', 'error'); }
  };

  const changePassword = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { showToast('Passwords don\'t match', 'error'); return; }
    if (passwordForm.newPassword.length < 8) { showToast('Min 8 characters', 'error'); return; }
    try {
      await axios.post(`${BACKEND}/api/settings/change-password`, {
        currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      showToast('Password changed');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (e) { showToast(e.response?.data?.message || 'Failed', 'error'); }
  };

  const downloadData = async () => {
    try {
      showToast('Preparing data...');
      const res = await axios.get(`${BACKEND}/api/settings/download-data`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url; a.download = 'mintza-data.zip';
      document.body.appendChild(a); a.click(); a.remove();
      showToast('Download started');
    } catch { showToast('Failed to download', 'error'); }
  };

  const fetchLoginActivity = async () => {
    try {
      const res = await axios.get(`${BACKEND}/api/settings/login-activity`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserSettings(prev => ({ ...prev, loginActivity: res.data.sessions || [] }));
    } catch (e) { console.error(e); }
  };

  const revokeSession = async (id) => {
    try {
      await axios.delete(`${BACKEND}/api/settings/login-activity/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUserSettings(prev => ({ ...prev, loginActivity: prev.loginActivity.filter(s => s._id !== id) }));
      showToast('Session revoked');
    } catch { showToast('Failed', 'error'); }
  };

  const fetchBlockedUsers = async () => {
    try {
      const res = await axios.get(`${BACKEND}/api/settings/blocked`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setBlockedUsers(res.data.users || []);
    } catch (e) { console.error(e); }
  };

  const unblockUser = async (id) => {
    try {
      await axios.delete(`${BACKEND}/api/settings/blocked/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setBlockedUsers(prev => prev.filter(u => u._id !== id));
      showToast('Unblocked');
    } catch { showToast('Failed', 'error'); }
  };

  const fetchHiddenWords = async () => {
    try {
      const res = await axios.get(`${BACKEND}/api/settings/hidden-words`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setHiddenWords(res.data.words || []);
    } catch (e) { console.error(e); }
  };

  const addHiddenWord = async () => {
    if (!newHiddenWord.trim()) return;
    try {
      await axios.post(`${BACKEND}/api/settings/hidden-words`, { word: newHiddenWord.trim() }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setHiddenWords(prev => [...prev, newHiddenWord.trim()]);
      setNewHiddenWord('');
      showToast('Added');
    } catch { showToast('Failed', 'error'); }
  };

  const removeHiddenWord = async (word) => {
    try {
      await axios.delete(`${BACKEND}/api/settings/hidden-words/${encodeURIComponent(word)}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setHiddenWords(prev => prev.filter(w => w !== word));
      showToast('Removed');
    } catch { showToast('Failed', 'error'); }
  };

  const submitFeedback = async () => {
    if (!feedbackForm.subject || !feedbackForm.message) { showToast('Fill all fields', 'error'); return; }
    try {
      await axios.post(`${BACKEND}/api/support/feedback`, feedbackForm, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast('Sent');
      setFeedbackForm({ subject: '', message: '' });
    } catch { showToast('Failed', 'error'); }
  };

  const submitReport = async () => {
    if (!reportForm.category || !reportForm.description) { showToast('Fill required fields', 'error'); return; }
    try {
      await axios.post(`${BACKEND}/api/support/report`, reportForm, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast('Reported');
      setReportForm({ category: '', description: '', email: '' });
    } catch { showToast('Failed', 'error'); }
  };

  const submitContact = async () => {
    if (!contactForm.name || !contactForm.email || !contactForm.message) { showToast('Fill required fields', 'error'); return; }
    try {
      await axios.post(`${BACKEND}/api/support/contact`, contactForm, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast('Sent');
      setContactForm({ name: '', email: '', subject: '', message: '' });
    } catch { showToast('Failed', 'error'); }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${BACKEND}/api/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
    } catch (e) { console.error(e); }
    localStorage.removeItem('mintza-theme');
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  const deleteAccount = async () => {
    if (!window.confirm('Are you sure? This is permanent.')) return;
    if (!window.confirm('FINAL WARNING: All data will be deleted.')) return;
    try {
      await axios.delete(`${BACKEND}/api/settings/account`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      localStorage.clear();
      window.location.href = '/login';
    } catch { showToast('Failed', 'error'); }
  };

  const goBack = () => {
    if (activeSubTab) { setActiveSubTab(null); }
    else if (activeTab) { setActiveTab(null); }
    else { window.history.back(); }
    setSearchQuery('');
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
    else if (item.type === 'subtab') { setActiveTab(item.tab); setActiveSubTab(item.sub); }
    else if (item.action === 'theme') setShowThemeModal(true);
    else { setActiveTab(item.tab); setActiveSubTab(null); }
  };

  // ─── INSTAGRAM/SNAPCHAT-STYLE UI COMPONENTS ───

  const Toggle = ({ value, onChange }) => (
    <button onClick={() => onChange(!value)} className="relative w-[51px] h-[31px] rounded-full transition-colors duration-200 flex-shrink-0 focus:outline-none" style={{ background: value ? '#34C759' : '#393939' }}>
      <div className="absolute top-[2px] w-[27px] h-[27px] bg-white rounded-full shadow-sm transition-transform duration-200" style={{ transform: `translateX(${value ? '22px' : '2px'})` }} />
    </button>
  );

  /* Grouped card container — items stacked with thin dividers, no individual borders */
  const CardGroup = ({ children, className = '' }) => (
    <div className={`rounded-2xl overflow-hidden ${className}`} style={{ background: 'rgba(255,255,255,0.04)' }}>
      {children}
    </div>
  );

  /* Single row inside a CardGroup. Last child has no bottom divider. */
  const Row = ({ icon, label, subLabel, children, onClick, danger, external, noChevron }) => (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between px-4 py-[13px] transition-colors duration-150 group ${
        danger ? '' : 'active:bg-white/[0.04]'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className={`flex-shrink-0 ${danger ? 'text-red-500' : 'text-[#8E8E93]'}`}>{icon}</div>
        <div className="flex flex-col items-start min-w-0">
          <span className={`text-[15px] leading-tight ${danger ? 'text-red-500' : 'text-white'}`}>{label}</span>
          {subLabel && <span className="text-[13px] text-[#8E8E93] leading-tight mt-0.5">{subLabel}</span>}
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0 ml-2">
        {children}
        {external && <ExternalLink size={14} className="text-[#48484A]" />}
        {!children && !external && !noChevron && <ChevronRight size={18} className="text-[#48484A] group-active:text-white/40" />}
      </div>
    </button>
  );

  const Divider = () => <div className="mx-4 h-[0.5px]" style={{ background: 'rgba(255,255,255,0.08)' }} />;

  const SectionLabel = ({ children }) => (
    <h3 className="text-[13px] font-medium text-[#8E8E93] uppercase tracking-wider px-1 mb-1.5">{children}</h3>
  );

  const InputField = ({ label, type = 'text', value, onChange, placeholder, rows, select, options }) => {
    const cls = "w-full rounded-xl px-3.5 py-2.5 text-[15px] text-white placeholder-[#48484A] focus:outline-none focus:ring-1 transition-shadow";
    const bg = "bg-[#1C1C1E]";
    return (
      <div>
        {label && <label className="text-[13px] text-[#8E8E93] block mb-1.5 font-medium">{label}</label>}
        {select ? (
          <select value={value} onChange={onChange} className={`${cls} ${bg} appearance-none`}>
            {options}
          </select>
        ) : rows ? (
          <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows} className={`${cls} ${bg} resize-none`} />
        ) : (
          <input type={type} value={value} onChange={onChange} placeholder={placeholder} className={`${cls} ${bg}`} />
        )}
      </div>
    );
  };

  const Btn = ({ children, onClick, variant = 'primary', disabled, className = '' }) => {
    const base = "w-full py-2.5 rounded-xl font-semibold text-[15px] transition-all duration-200";
    const v = {
      primary: "bg-[#0A84FF] text-white active:opacity-80",
      danger: "bg-red-500 text-white active:opacity-80",
      ghost: "bg-transparent text-[#0A84FF] active:bg-[#0A84FF]/10",
    };
    return <button onClick={onClick} disabled={disabled} className={`${base} ${v[variant]} disabled:opacity-30 disabled:cursor-not-allowed ${className}`}>{children}</button>;
  };

  // ─── SUB-TAB RENDERERS ───

  const renderOverview = () => (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center gap-5 pb-5" style={{ borderBottom: '0.5px solid rgba(255,255,255,0.08)' }}>
        <div className="w-[88px] h-[88px] rounded-full bg-gradient-to-br from-[#0A84FF] to-[#5E5CE6] flex items-center justify-center text-white text-3xl font-bold flex-shrink-0 overflow-hidden">
          {userSettings.profileImage ? <img src={userSettings.profileImage} alt="" className="w-full h-full object-cover" /> : (userSettings.username?.[0]?.toUpperCase() || 'G')}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xl font-bold text-white">{userSettings.username}</span>
          {userSettings.verified && <CheckCircle size={18} className="text-[#0A84FF]" />}
        </div>
      </div>
      <div className="space-y-3.5">
        <InputField value={userSettings.username} onChange={e => setUserSettings(p => ({ ...p, username: e.target.value }))} placeholder="Username" />
        <InputField type="email" value={userSettings.email} onChange={e => setUserSettings(p => ({ ...p, email: e.target.value }))} placeholder="Email" />
        <InputField value={userSettings.bio} onChange={e => setUserSettings(p => ({ ...p, bio: e.target.value }))} placeholder="Bio" rows={3} />
      </div>
      <Btn onClick={() => updateProfile({ username: userSettings.username, email: userSettings.email, bio: userSettings.bio })}>Save Changes</Btn>
    </div>
  );

  const renderManage = () => (
    <div className="space-y-5 animate-fadeIn">
      <CardGroup>
        <div className="px-4 py-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#0A84FF] to-[#5E5CE6] flex items-center justify-center text-white font-bold flex-shrink-0">
            {userSettings.username?.[0]?.toUpperCase() || 'G'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[15px] font-semibold text-white">{userSettings.username}</div>
            <div className="text-[13px] text-[#8E8E93]">{userSettings.email || 'No email'}</div>
          </div>
          <span className="text-[12px] font-medium px-2.5 py-1 rounded-full bg-[#34C759]/15 text-[#34C759]">Active</span>
        </div>
      </CardGroup>
      <CardGroup>
        <button onClick={() => { localStorage.removeItem('token'); window.location.href = '/login'; }} className="w-full px-4 py-[13px] flex items-center gap-3 active:bg-white/[0.04] transition-colors">
          <UserPlus size={20} className="text-[#8E8E93]" />
          <span className="text-[15px] text-white">Log in to Another Account</span>
        </button>
      </CardGroup>
      {userSettings.isCreator && (
        <CardGroup>
          <button onClick={() => window.location.href = '/creatordashboard'} className="w-full px-4 py-[13px] flex items-center gap-3 active:bg-white/[0.04] transition-colors">
            <LayoutDashboard size={20} className="text-[#8E8E93]" />
            <div className="flex-1 text-left">
              <div className="text-[15px] text-white">Creator Dashboard</div>
              <div className="text-[13px] text-[#8E8E93]">View analytics, payouts & more</div>
            </div>
            <ChevronRight size={18} className="text-[#48484A]" />
          </button>
        </CardGroup>
      )}
    </div>
  );

  const renderSecurity = () => (
    <div className="space-y-4 animate-fadeIn">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[13px] text-[#8E8E93]">Active sessions</span>
        <button onClick={fetchLoginActivity} className="text-[13px] text-[#0A84FF] font-medium">Refresh</button>
      </div>
      {userSettings.loginActivity.length === 0 ? (
        <div className="text-center py-16">
          <Shield size={44} className="mx-auto mb-3 text-[#48484A]" />
          <p className="text-[15px] text-[#8E8E93]">Tap refresh to load sessions</p>
        </div>
      ) : (
        <CardGroup>
          {userSettings.loginActivity.map((s, i) => (
            <React.Fragment key={s._id}>
              <div className="px-4 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <Smartphone size={18} className="text-[#8E8E93] flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[14px] text-white truncate">{s.device || 'Unknown'}</div>
                    <div className="text-[12px] text-[#8E8E93]">{s.ip} · {new Date(s.createdAt).toLocaleString()}</div>
                  </div>
                </div>
                {s.current ? (
                  <span className="text-[12px] font-medium px-2.5 py-1 rounded-full bg-[#34C759]/15 text-[#34C759] flex-shrink-0">This device</span>
                ) : (
                  <button onClick={() => revokeSession(s._id)} className="text-[13px] text-red-500 font-medium flex-shrink-0 active:opacity-60">Revoke</button>
                )}
              </div>
              {i < userSettings.loginActivity.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </CardGroup>
      )}
      <div className="flex items-start gap-3 p-4 rounded-2xl" style={{ background: 'rgba(255,149,0,0.08)' }}>
        <AlertTriangle size={18} className="text-[#FF9500] flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-[13px] text-[#FF9500] font-semibold">Suspicious activity?</p>
          <p className="text-[13px] text-[#8E8E93] mt-0.5">Revoke unknown sessions and <button onClick={() => setActiveSubTab('password')} className="text-[#0A84FF] font-medium">change your password</button>.</p>
        </div>
      </div>
    </div>
  );

  const renderPassword = () => (
    <div className="space-y-5 animate-fadeIn">
      <div className="space-y-3.5">
        <InputField label="Current Password" type="password" value={passwordForm.currentPassword} onChange={e => setPasswordForm(p => ({ ...p, currentPassword: e.target.value }))} placeholder="Current password" />
        <InputField label="New Password" type="password" value={passwordForm.newPassword} onChange={e => setPasswordForm(p => ({ ...p, newPassword: e.target.value }))} placeholder="New password" />
        <InputField label="Confirm" type="password" value={passwordForm.confirmPassword} onChange={e => setPasswordForm(p => ({ ...p, confirmPassword: e.target.value }))} placeholder="Confirm new password" />
      </div>
      <div className="space-y-2">
        {[
          { l: '8+ characters', m: passwordForm.newPassword.length >= 8 },
          { l: 'Contains a number', m: /\d/.test(passwordForm.newPassword) },
          { l: 'Uppercase letter', m: /[A-Z]/.test(passwordForm.newPassword) },
          { l: 'Passwords match', m: passwordForm.newPassword.length > 0 && passwordForm.newPassword === passwordForm.confirmPassword },
        ].map((r, i) => (
          <div key={i} className="flex items-center gap-2 text-[13px]">
            {r.m ? <Check size={14} className="text-[#34C759]" /> : <div className="w-[14px] h-[14px] rounded-full border border-[#48484A]" />}
            <span className={r.m ? 'text-[#34C759]' : 'text-[#48484A]'}>{r.l}</span>
          </div>
        ))}
      </div>
      <Btn onClick={changePassword}>Update Password</Btn>
    </div>
  );

  const renderSubscription = () => (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex items-center gap-4 p-5 rounded-2xl" style={{ background: 'rgba(255,255,255,0.04)' }}>
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0A84FF] to-[#5E5CE6] flex items-center justify-center flex-shrink-0">
          <Zap size={24} className="text-white" />
        </div>
        <div className="flex-1">
          <div className="text-lg font-bold text-white">{userSettings.subscription.plan} Plan</div>
          {userSettings.subscription.renewalDate && <div className="text-[13px] text-[#8E8E93]">Renews {new Date(userSettings.subscription.renewalDate).toLocaleDateString()}</div>}
        </div>
        <span className={`text-[12px] font-semibold px-3 py-1 rounded-full ${userSettings.subscription.plan === 'Free' ? 'bg-[#1C1C1E] text-[#8E8E93]' : 'bg-[#0A84FF]/15 text-[#0A84FF]'}`}>
          {userSettings.subscription.plan}
        </span>
      </div>
      <Btn onClick={() => window.location.href = '/prem'} className="!bg-gradient-to-r !from-[#0A84FF] !to-[#5E5CE6]">
        {userSettings.subscription.plan === 'Free' ? 'Upgrade to Premium' : 'Manage Subscription'}
      </Btn>
      <div className="grid grid-cols-1 gap-3">
        {[
          { plan: 'Free', price: '$0', f: ['Standard quality', 'Basic profile', 'Ads included'] },
          { plan: 'Pro', price: '$9.99/mo', f: ['HD uploads', 'No ads', 'Advanced analytics', 'Priority support'] },
          { plan: 'Business', price: '$29.99/mo', f: ['4K uploads', 'No ads', 'API access', 'Dedicated support', 'Custom branding'] },
        ].map((p, i) => (
          <div key={i} className={`p-4 rounded-2xl transition-colors ${p.plan === userSettings.subscription.plan ? 'ring-1 ring-[#0A84FF]' : ''}`} style={{ background: 'rgba(255,255,255,0.04)' }}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-white">{p.plan}</span>
              <span className="font-bold text-[#0A84FF]">{p.price}</span>
            </div>
            <div className="space-y-1">
              {p.f.map((f, j) => (
                <div key={j} className="flex items-center gap-2 text-[13px] text-[#8E8E93]">
                  <Check size={12} className="text-[#34C759]" />{f}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderDelete = () => (
    <div className="space-y-5 animate-fadeIn">
      <div className="p-5 rounded-2xl" style={{ background: 'rgba(255,59,48,0.08)' }}>
        <div className="flex items-center gap-2.5 mb-3">
          <AlertTriangle size={22} className="text-red-500" />
          <h3 className="text-lg font-bold text-red-500">Danger Zone</h3>
        </div>
        <p className="text-[14px] text-[#8E8E93] mb-4">This is permanent and cannot be undone.</p>
        <ul className="space-y-2 mb-5">
          {['All videos, comments, and likes removed', 'Followers and following deleted', 'Username released', 'Cannot re-sign up for 30 days'].map((t, i) => (
            <li key={i} className="flex items-start gap-2 text-[13px] text-[#8E8E93]"><X size={14} className="text-red-500 mt-0.5 flex-shrink-0" />{t}</li>
          ))}
        </ul>
        <Btn variant="danger" onClick={deleteAccount}>Delete My Account</Btn>
      </div>
      <CardGroup>
        <Row icon={<EyeOff size={20} />} label="Deactivate instead" subLabel="Temporarily hide your account" onClick={() => setActiveSubTab(null)} />
        <Divider />
        <Row icon={<Download size={20} />} label="Download your data" subLabel="Get a copy first" onClick={() => setActiveSubTab('data')} />
        <Divider />
        <Row icon={<MessageCircle size={20} />} label="Contact support" onClick={() => { setActiveTab('support'); setActiveSubTab('contact'); }} />
      </CardGroup>
    </div>
  );

  const renderBlocked = () => (
    <div className="space-y-4 animate-fadeIn">
      <p className="text-[13px] text-[#8E8E93] px-1">Blocked users can't view your profile or contact you.</p>
      {blockedUsers.length === 0 ? (
        <div className="text-center py-16">
          <Ban size={44} className="mx-auto mb-3 text-[#48484A]" />
          <p className="text-[15px] text-[#8E8E93]">No blocked accounts</p>
        </div>
      ) : (
        <CardGroup>
          {blockedUsers.map((u, i) => (
            <React.Fragment key={u._id}>
              <div className="px-4 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#1C1C1E] flex items-center justify-center text-[#8E8E93] font-bold text-sm flex-shrink-0">{u.username?.[0]?.toUpperCase() || '?'}</div>
                  <div className="min-w-0">
                    <div className="text-[14px] text-white truncate">{u.username}</div>
                    <div className="text-[12px] text-[#8E8E93]">{new Date(u.blockedAt).toLocaleDateString()}</div>
                  </div>
                </div>
                <button onClick={() => unblockUser(u._id)} className="text-[13px] text-[#0A84FF] font-semibold flex-shrink-0 active:opacity-60">Unblock</button>
              </div>
              {i < blockedUsers.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </CardGroup>
      )}
    </div>
  );

  const renderHidden = () => (
    <div className="space-y-5 animate-fadeIn">
      <p className="text-[13px] text-[#8E8E93] px-1">Comments containing these words will be filtered.</p>
      <div className="flex gap-2.5">
        <input type="text" value={newHiddenWord} onChange={e => setNewHiddenWord(e.target.value)} onKeyDown={e => e.key === 'Enter' && addHiddenWord()}
          placeholder="Add a word..." className="flex-1 rounded-xl px-3.5 py-2.5 text-[15px] text-white placeholder-[#48484A] bg-[#1C1C1E] focus:outline-none focus:ring-1 focus:ring-[#0A84FF]" />
        <button onClick={addHiddenWord} className="w-10 h-10 rounded-xl bg-[#0A84FF] flex items-center justify-center text-white active:opacity-80 flex-shrink-0"><Plus size={20} /></button>
      </div>
      {hiddenWords.length === 0 ? (
        <div className="text-center py-16">
          <Filter size={44} className="mx-auto mb-3 text-[#48484A]" />
          <p className="text-[15px] text-[#8E8E93]">No hidden words yet</p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between px-1">
            <span className="text-[13px] text-[#8E8E93]">{hiddenWords.length} word{hiddenWords.length !== 1 ? 's' : ''}</span>
            <button onClick={() => { if (window.confirm('Clear all?')) { setHiddenWords([]); showToast('Cleared'); } }} className="text-[13px] text-red-500 font-medium">Clear All</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {hiddenWords.map((w, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] text-white" style={{ background: 'rgba(255,255,255,0.08)' }}>
                {w}<button onClick={() => removeHiddenWord(w)} className="text-[#8E8E93] hover:text-red-500 transition-colors"><X size={14} /></button>
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );

  const renderData = () => (
    <div className="space-y-5 animate-fadeIn">
      <div className="p-5 rounded-2xl" style={{ background: 'rgba(255,255,255,0.04)' }}>
        <div className="flex items-center gap-3 mb-4">
          <Database size={22} className="text-[#0A84FF]" />
          <div>
            <h3 className="text-[17px] font-bold text-white">Download Your Data</h3>
            <p className="text-[13px] text-[#8E8E93]">Get a copy of everything on MintZa</p>
          </div>
        </div>
        <ul className="space-y-2 mb-5">
          {['Profile & settings', 'Videos & thumbnails', 'Comments & likes', 'Messages', 'Login history'].map((t, i) => (
            <li key={i} className="flex items-center gap-2 text-[13px] text-[#8E8E93]"><Check size={13} className="text-[#34C759]" />{t}</li>
          ))}
        </ul>
        <Btn onClick={downloadData} className="!bg-gradient-to-r !from-[#0A84FF] !to-[#5E5CE6]">Request Download</Btn>
      </div>
      <div className="flex items-start gap-3 p-4 rounded-2xl" style={{ background: 'rgba(255,255,255,0.04)' }}>
        <Info size={18} className="text-[#8E8E93] flex-shrink-0 mt-0.5" />
        <p className="text-[13px] text-[#8E8E93]">May take up to 24 hours. You'll be notified when ready.</p>
      </div>
    </div>
  );

  const renderReport = () => (
    <div className="space-y-4 animate-fadeIn">
      <InputField label="Category *" select value={reportForm.category} onChange={e => setReportForm(p => ({ ...p, category: e.target.value }))} options={
        <>
          <option value="">Select category</option>
          <option value="bug">Bug / Technical</option>
          <option value="account">Account</option>
          <option value="content">Content</option>
          <option value="harassment">Harassment</option>
          <option value="copyright">Copyright</option>
          <option value="other">Other</option>
        </>
      } />
      <InputField label="Description *" value={reportForm.description} onChange={e => setReportForm(p => ({ ...p, description: e.target.value }))} placeholder="Describe the issue..." rows={5} />
      <InputField label="Email (optional)" type="email" value={reportForm.email} onChange={e => setReportForm(p => ({ ...p, email: e.target.value }))} placeholder="For follow-up" />
      <Btn onClick={submitReport}>Submit Report</Btn>
    </div>
  );

  const renderContact = () => (
    <div className="space-y-4 animate-fadeIn">
      <InputField label="Name *" value={contactForm.name} onChange={e => setContactForm(p => ({ ...p, name: e.target.value }))} placeholder="Your name" />
      <InputField label="Email *" type="email" value={contactForm.email} onChange={e => setContactForm(p => ({ ...p, email: e.target.value }))} placeholder="you@email.com" />
      <InputField label="Subject" value={contactForm.subject} onChange={e => setContactForm(p => ({ ...p, subject: e.target.value }))} placeholder="What's this about?" />
      <InputField label="Message *" value={contactForm.message} onChange={e => setContactForm(p => ({ ...p, message: e.target.value }))} placeholder="Tell us more..." rows={5} />
      <Btn onClick={submitContact}>Send Message</Btn>
      <CardGroup className="mt-2">
        {[
          { icon: <Mail size={16} />, l: 'Email', v: 'support@mintza.com' },
          { icon: <AtSign size={16} />, l: 'X / Twitter', v: '@MintZaHelp' },
        ].map((c, i) => (
          <React.Fragment key={i}>
            <div className="px-4 py-3 flex items-center gap-3">
              <span className="text-[#8E8E93]">{c.icon}</span>
              <div><div className="text-[11px] text-[#48484A]">{c.l}</div><div className="text-[14px] text-white">{c.v}</div></div>
            </div>
            {i < 1 && <Divider />}
          </React.Fragment>
        ))}
      </CardGroup>
    </div>
  );

  const renderFeedback = () => (
    <div className="space-y-4 animate-fadeIn">
      <InputField label="Subject *" value={feedbackForm.subject} onChange={e => setFeedbackForm(p => ({ ...p, subject: e.target.value }))} placeholder="What's your feedback about?" />
      <InputField label="Message *" value={feedbackForm.message} onChange={e => setFeedbackForm(p => ({ ...p, message: e.target.value }))} placeholder="Tell us what you think..." rows={5} />
      <Btn onClick={submitFeedback}>Submit Feedback</Btn>
    </div>
  );

  const renderSubTabContent = () => {
    switch (activeSubTab) {
      case 'overview': return renderOverview();
      case 'manage': return renderManage();
      case 'security': return renderSecurity();
      case 'password': return renderPassword();
      case 'subscription': return renderSubscription();
      case 'delete': return renderDelete();
      case 'blocked': return renderBlocked();
      case 'hidden': return renderHidden();
      case 'data': return renderData();
      case 'report': return renderReport();
      case 'contact': return renderContact();
      case 'feedback': return renderFeedback();
      default: return null;
    }
  };

  // ─── TAB VIEWS (lists with CardGroups) ───

  const renderAccountTab = () => (
    <div className="space-y-5 animate-fadeIn">
      <SectionLabel>Account</SectionLabel>
      <CardGroup>
        <Row icon={<User size={20} />} label="Profile" subLabel="Name, email, bio" onClick={() => setActiveSubTab('overview')} />
        <Divider />
        <Row icon={<Briefcase size={20} />} label="Manage Accounts" subLabel="Switch or add accounts" onClick={() => setActiveSubTab('manage')} />
      </CardGroup>

      <SectionLabel>Security</SectionLabel>
      <CardGroup>
        <Row icon={<Shield size={20} />} label="Login Activity" subLabel="Active sessions" onClick={() => setActiveSubTab('security')} />
        <Divider />
        <Row icon={<Lock size={20} />} label="Password" subLabel="Change your password" onClick={() => setActiveSubTab('password')} />
      </CardGroup>

      <SectionLabel>Subscription</SectionLabel>
      <CardGroup>
        <Row icon={<Newspaper size={20} />} label="Premium Plan" subLabel={userSettings.subscription.plan === 'Free' ? 'Upgrade for more features' : `${userSettings.subscription.plan} plan active`} onClick={() => setActiveSubTab('subscription')} />
      </CardGroup>

      <SectionLabel className="text-red-500/50">Danger</SectionLabel>
      <CardGroup>
        <Row icon={<Trash size={20} />} label="Delete Account" subLabel="Permanently delete" danger onClick={() => setActiveSubTab('delete')} />
      </CardGroup>
    </div>
  );

  const renderPrivacyTab = () => (
    <div className="space-y-5 animate-fadeIn">
      <SectionLabel>Visibility</SectionLabel>
      <CardGroup>
        <Row icon={<ShieldAlert size={20} />} label="Private Account" subLabel="Only followers see content">
          <Toggle value={userSettings.privacy.privateAccount} onChange={v => updatePrivacy('privateAccount', v)} />
        </Row>
        <Divider />
        <Row icon={<Eye size={20} />} label="Profile Visibility" subLabel={userSettings.privacy.profileVisibility} onClick={() => {
          const n = userSettings.privacy.profileVisibility === 'public' ? 'followers' : userSettings.privacy.profileVisibility === 'followers' ? 'private' : 'public';
          updatePrivacy('profileVisibility', n);
        }} />
      </CardGroup>

      <SectionLabel>Interactions</SectionLabel>
      <CardGroup>
        <Row icon={<MessageCircle size={20} />} label="Comments" subLabel="Allow comments on your videos">
          <Toggle value={userSettings.privacy.allowComments} onChange={v => updatePrivacy('allowComments', v)} />
        </Row>
        <Divider />
        <Row icon={<Hash size={20} />} label="Mentions & Tags" subLabel="Let others mention you">
          <Toggle value={true} onChange={() => {}} />
        </Row>
        <Divider />
        <Row icon={<Mail size={20} />} label="Direct Messages" subLabel="Allow DMs">
          <Toggle value={userSettings.privacy.allowDirectMessages} onChange={v => updatePrivacy('allowDirectMessages', v)} />
        </Row>
        <Divider />
        <Row icon={<Download size={20} />} label="Downloads" subLabel="Let others download">
          <Toggle value={userSettings.privacy.allowDownloads} onChange={v => updatePrivacy('allowDownloads', v)} />
        </Row>
      </CardGroup>

      <SectionLabel>Content & Data</SectionLabel>
      <CardGroup>
        <Row icon={<Ban size={20} />} label="Blocked Accounts" subLabel={`${blockedUsers.length} blocked`} onClick={() => setActiveSubTab('blocked')} />
        <Divider />
        <Row icon={<Filter size={20} />} label="Hidden Words" subLabel={`${hiddenWords.length} filtered`} onClick={() => setActiveSubTab('hidden')} />
        <Divider />
        <Row icon={<History size={20} />} label="View History" subLabel="Track watched videos">
          <Toggle value={!userSettings.privacy.hideViewHistory} onChange={v => updatePrivacy('hideViewHistory', !v)} />
        </Row>
        <Divider />
        <Row icon={<Database size={20} />} label="Download Your Data" subLabel="Get a copy of everything" onClick={() => setActiveSubTab('data')} />
      </CardGroup>
    </div>
  );

  const renderPreferencesTab = () => (
    <div className="space-y-5 animate-fadeIn">
      <SectionLabel>Appearance</SectionLabel>
      <CardGroup>
        <Row icon={<Palette size={20} />} label="Theme" subLabel={themes.find(t => t.id === currentTheme)?.name || 'Dark'} onClick={() => setShowThemeModal(true)} />
      </CardGroup>

      <SectionLabel>Playback</SectionLabel>
      <CardGroup>
        <Row icon={<Video size={20} />} label="Autoplay" subLabel="Play videos while scrolling">
          <Toggle value={userSettings.preferences.autoplay} onChange={v => updatePreferences('autoplay', v)} />
        </Row>
        <Divider />
        <Row icon={<Monitor size={20} />} label="High Quality Upload" subLabel="Upload in highest quality">
          <Toggle value={userSettings.preferences.highQuality} onChange={v => updatePreferences('highQuality', v)} />
        </Row>
        <Divider />
        <Row icon={<Smartphone size={20} />} label="Data Saver" subLabel="Lower quality, less data">
          <Toggle value={userSettings.preferences.dataSaver} onChange={v => updatePreferences('dataSaver', v)} />
        </Row>
      </CardGroup>

      <SectionLabel>Notifications</SectionLabel>
      <CardGroup>
        <Row icon={<Bell size={20} />} label="Push Notifications" subLabel="Likes, comments, follows">
          <Toggle value={userSettings.preferences.notifications} onChange={v => updatePreferences('notifications', v)} />
        </Row>
      </CardGroup>
    </div>
  );

  const renderSupportTab = () => (
    <div className="space-y-5 animate-fadeIn">
      <SectionLabel>Help</SectionLabel>
      <CardGroup>
        <Row icon={<AlertTriangle size={20} />} label="Report a Problem" subLabel="Something not working?" onClick={() => setActiveSubTab('report')} />
        <Divider />
        <Row icon={<BookOpen size={20} />} label="Help Center" subLabel="FAQs and guides" onClick={() => window.open('https://help.mintza.com', '_blank', 'noopener,noreferrer')} external />
        {userSettings.isCreator && (
          <>
            <Divider />
            <Row icon={<LayoutDashboard size={20} />} label="Creator Dashboard" subLabel="Analytics, earnings & tools" onClick={() => window.location.href = '/creatordashboard'} />
          </>
        )}
      </CardGroup>

      <SectionLabel>Policies</SectionLabel>
      <CardGroup>
        <Row icon={<ShieldAlert size={20} />} label="Community Guidelines" onClick={() => window.open('https://mintza.com/guidelines', '_blank', 'noopener,noreferrer')} external />
        <Divider />
        <Row icon={<Eye size={20} />} label="Transparency Center" onClick={() => window.open('https://mintza.com/transparency', '_blank', 'noopener,noreferrer')} external />
      </CardGroup>

      <SectionLabel>Contact & Feedback</SectionLabel>
      <CardGroup>
        <Row icon={<MessageCircle size={20} />} label="Contact Us" subLabel="Talk to our team" onClick={() => setActiveSubTab('contact')} />
        <Divider />
        <Row icon={<Send size={20} />} label="Send Feedback" subLabel="Share your thoughts" onClick={() => setActiveSubTab('feedback')} />
      </CardGroup>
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
        { label: 'Brand Resources', icon: <Package size={20} />, url: 'https://brand.mintza.com' },
        { label: 'Advertisers', icon: <Megaphone size={20} />, url: 'https://advertisers.mintza.com' },
        { label: 'Developers', icon: <Code size={20} />, url: 'https://developers.mintza.com' },
      ]},
      { title: 'Community', links: [
        { label: 'Community Rules', icon: <Users size={20} />, url: 'https://community.mintza.com' },
        { label: 'Blog', icon: <FileText size={20} />, url: 'https://blog.mintza.com' },
      ]},
    ];
    return (
      <div className="space-y-5 animate-fadeIn">
        {sections.map((s, i) => (
          <div key={i}>
            <SectionLabel>{s.title}</SectionLabel>
            <CardGroup>
              {s.links.map((l, j) => (
                <React.Fragment key={j}>
                  <Row icon={l.icon} label={l.label} onClick={() => window.open(l.url, '_blank', 'noopener,noreferrer')} external />
                  {j < s.links.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </CardGroup>
          </div>
        ))}
        <div className="text-center pt-4 pb-2">
          <p className="text-[13px] text-[#48484A]">MintZa v1.0.0 · © {new Date().getFullYear()} MintZa Inc.</p>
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

  // ─── SEARCH RESULTS ───
  const renderSearchResults = () => (
    <div className="space-y-4 animate-fadeIn">
      <span className="text-[13px] text-[#8E8E93] px-1">{searchResults.length} result{searchResults.length !== 1 ? 's' : ''}</span>
      {searchResults.length === 0 ? (
        <div className="text-center py-16">
          <SearchIcon size={44} className="mx-auto mb-3 text-[#48484A]" />
          <p className="text-[15px] text-[#8E8E93]">No results for "{searchQuery}"</p>
        </div>
      ) : (
        <CardGroup>
          {searchResults.map((item, idx) => (
            <React.Fragment key={idx}>
              <Row icon={item.icon} label={item.label} onClick={() => handleSearchClick(item)} external={item.type === 'external'} />
              {idx < searchResults.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </CardGroup>
      )}
    </div>
  );

  // ─── SHARED HEADER ───
  const renderHeader = (left) => (
    <header className="flex items-center gap-3 px-4 py-3 sticky top-0 z-30" style={{ background: 'rgba(9,9,11,0.85)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderBottom: '0.5px solid rgba(255,255,255,0.06)' }}>
      {left}
      <div className="flex-1" />
      {activeTab && (
        <div className="relative w-full max-w-[200px]">
          <input type="text" placeholder="Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            className="w-full rounded-full px-3.5 py-1.5 text-[13px] text-white placeholder-[#48484A] focus:outline-none focus:ring-1 focus:ring-[#0A84FF]"
            style={{ background: 'rgba(255,255,255,0.06)' }} />
          {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#48484A]"><X size={14} /></button>}
        </div>
      )}
    </header>
  );

  // ─── SHARED FOOTER ───
  const renderFooter = () => (
    <footer className="sticky bottom-0 z-30" style={{ background: 'rgba(9,9,11,0.85)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderTop: '0.5px solid rgba(255,255,255,0.06)' }}>
      <div className="max-w-3xl mx-auto flex items-center justify-between px-4 py-3">
        <button onClick={handleLogout} className="flex items-center gap-2 text-red-500 active:opacity-60 transition-opacity py-1 px-2 rounded-lg active:bg-red-500/10">
          <LogOut size={18} /><span className="text-[14px] font-medium">Log Out</span>
        </button>
        <span className="text-[11px] text-[#48484A]">v1.0.0</span>
      </div>
    </footer>
  );

  // ─── THEME MODAL ───
  const renderThemeModal = () => showThemeModal && (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }} onClick={() => setShowThemeModal(false)}>
      <div className="w-full sm:max-w-sm sm:rounded-2xl rounded-t-2xl p-6 animate-slideUp" style={{ background: '#1C1C1E' }} onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-[17px] font-bold text-white">Theme</h3>
          <button onClick={() => setShowThemeModal(false)} className="text-[#8E8E93] p-1"><X size={22} /></button>
        </div>
        <div className="space-y-2">
          {themes.map(theme => (
            <button key={theme.id} onClick={() => { applyTheme(theme.id); setShowThemeModal(false); }}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-colors ${currentTheme === theme.id ? 'bg-[#0A84FF]/10' : 'active:bg-white/[0.04]'}`}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: theme.color, color: theme.textColor, boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.1)' }}>
                {React.cloneElement(theme.icon, { size: 20 })}
              </div>
              <span className="text-[15px] text-white flex-1 text-left">{theme.name}</span>
              {currentTheme === theme.id && <Check size={20} className="text-[#0A84FF]" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderToast = () => toast && (
    <div className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full shadow-xl text-[14px] font-medium animate-fadeIn ${toast.type === 'error' ? 'bg-red-500 text-white' : 'bg-[#1C1C1E] text-white'}`}
      style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
      {toast.message}
    </div>
  );

  // ─── LOADING ───
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ background: '#09090b' }}>
        <div className="animate-spin w-7 h-7 border-2 border-[#0A84FF] border-t-transparent rounded-full" />
      </div>
    );
  }

  // ─── LEVEL 3: SUB-TAB ───
  if (activeSubTab) {
    const meta = subTabMeta[activeSubTab] || {};
    const parent = mainTabs.find(t => t.id === activeTab);
    return (
      <div className="flex flex-col min-h-screen" style={{ background: '#09090b', color: '#fff' }}>
        {renderHeader(
          <>
            <button onClick={goBack} className="p-2 -ml-2 rounded-xl active:bg-white/[0.06] transition-colors"><ArrowLeft size={22} className="text-white" /></button>
            <div className="flex items-center gap-1.5 min-w-0">
              {parent && <span className="text-[13px] text-[#8E8E93] hidden sm:inline">{parent.label}</span>}
              {parent && <ChevronRight size={14} className="text-[#48484A] hidden sm:inline" />}
              <span className="text-[16px] font-semibold text-white truncate">{meta.label || activeSubTab}</span>
            </div>
          </>
        )}
        <main className="flex-1 overflow-y-auto scroll-smooth p-4 pb-4">
          <div className="max-w-xl mx-auto">
            {searchQuery ? renderSearchResults() : renderSubTabContent()}
          </div>
        </main>
        {renderFooter()}
        {renderThemeModal()}
        {renderToast()}
      </div>
    );
  }

  // ─── LEVEL 2: TAB ───
  if (activeTab) {
    const tab = mainTabs.find(t => t.id === activeTab);
    return (
      <div className="flex flex-col min-h-screen" style={{ background: '#09090b', color: '#fff' }}>
        {renderHeader(
          <>
            <button onClick={goBack} className="p-2 -ml-2 rounded-xl active:bg-white/[0.06] transition-colors"><ArrowLeft size={22} className="text-white" /></button>
            <span className="text-[18px] font-bold text-white">{tab.label}</span>
          </>
        )}
        <main className="flex-1 overflow-y-auto scroll-smooth p-4 pb-4">
          <div className="max-w-xl mx-auto">
            {searchQuery ? renderSearchResults() : renderTabContent()}
          </div>
        </main>
        {renderFooter()}
        {renderThemeModal()}
        {renderToast()}
      </div>
    );
  }

  // ─── LEVEL 1: MAIN ───
  return (
    <div className="flex flex-col min-h-screen" style={{ background: '#09090b', color: '#fff' }}>
      <header className="flex items-center justify-between px-4 py-3 sticky top-0 z-30" style={{ background: 'rgba(9,9,11,0.85)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderBottom: '0.5px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-3">
          <button onClick={goBack} className="p-2 -ml-2 rounded-xl active:bg-white/[0.06] transition-colors">
            <ArrowLeft size={22} className="text-white" />
          </button>
          {/* Logo placeholder */}
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg, #0A84FF, #5E5CE6)' }}>
            <span className="text-white font-black text-base">M</span>
          </div>
          <span className="text-[20px] font-bold tracking-tight">Settings</span>
        </div>
        <div className="relative w-full max-w-[220px] ml-4">
          <input type="text" placeholder="Search settings..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            className="w-full rounded-full px-4 py-2 text-[14px] text-white placeholder-[#48484A] focus:outline-none focus:ring-1 focus:ring-[#0A84FF]"
            style={{ background: 'rgba(255,255,255,0.06)' }} />
          <SearchIcon size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#48484A] pointer-events-none" />
          {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#48484A]"><X size={16} /></button>}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto scroll-smooth p-4 pb-4">
        <div className="max-w-xl mx-auto">
          {searchQuery ? renderSearchResults() : (
            <>
              {/* Creator Dashboard shortcut */}
              {userSettings.isCreator && (
                <CardGroup className="mb-5">
                  <button onClick={() => window.location.href = '/creatordashboard'} className="w-full px-4 py-3.5 flex items-center gap-3 active:bg-white/[0.04] transition-colors">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF9500] to-[#FF2D55] flex items-center justify-center flex-shrink-0">
                      <LayoutDashboard size={18} className="text-white" />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-[15px] font-semibold text-white">Creator Dashboard</div>
                      <div className="text-[13px] text-[#8E8E93]">Analytics, payouts & tools</div>
                    </div>
                    <ChevronRight size={18} className="text-[#48484A]" />
                  </button>
                </CardGroup>
              )}

              {/* Main tab grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                {mainTabs.map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className="flex items-center gap-3.5 p-4 rounded-2xl active:scale-[0.98] transition-all duration-150"
                    style={{ background: 'rgba(255,255,255,0.04)' }}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(10,132,255,0.12)' }}>
                      {React.cloneElement(tab.icon, { size: 20, className: 'text-[#0A84FF]' })}
                    </div>
                    <span className="text-[15px] font-semibold text-white">{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Quick actions */}
              <SectionLabel>Quick Actions</SectionLabel>
              <CardGroup>
                <Row icon={<Palette size={20} />} label="Theme" subLabel={themes.find(t => t.id === currentTheme)?.name || 'Dark'} onClick={() => setShowThemeModal(true)} />
                <Divider />
                <Row icon={<Lock size={20} />} label="Password" subLabel="Keep your account secure" onClick={() => { setActiveTab('account'); setActiveSubTab('password'); }} />
                {userSettings.subscription.plan === 'Free' && (
                  <>
                    <Divider />
                    <Row icon={<Zap size={20} />} label="Upgrade to Premium" subLabel="Unlock all features" onClick={() => window.location.href = '/prem'} />
                  </>
                )}
              </CardGroup>
            </>
          )}
        </div>
      </main>

      <footer className="sticky bottom-0 z-30" style={{ background: 'rgba(9,9,11,0.85)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderTop: '0.5px solid rgba(255,255,255,0.06)' }}>
        <div className="max-w-xl mx-auto flex items-center justify-between px-4 py-3">
          <button onClick={handleLogout} className="flex items-center gap-2 text-red-500 active:opacity-60 transition-opacity py-1 px-2 rounded-lg active:bg-red-500/10">
            <LogOut size={18} /><span className="text-[14px] font-medium">Log Out</span>
          </button>
          <span className="text-[11px] text-[#48484A]">v1.0.0 · © {new Date().getFullYear()} MintZa</span>
        </div>
      </footer>

      {renderThemeModal()}
      {renderToast()}

      <style>{`
        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
        .animate-slideUp { animation: slideUp 0.25s cubic-bezier(0.32, 0.72, 0, 1); }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: translateY(0); } }
        ::-webkit-scrollbar { width: 0; }
        * { scrollbar-width: none; }
        select { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='%238E8E93' viewBox='0 0 16 16'%3E%3Cpath d='M8 11L3 6h10z'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 12px center; padding-right: 32px; }
      `}</style>
    </div>
  );
};

export default SettingsAndPrivacy;
