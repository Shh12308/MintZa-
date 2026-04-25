import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  User, Shield, Sun, Moon, Monitor, Palette, Check, X, ChevronRight,
  Lock, Bell, Download, Block, History, Eye, Trash, EyeOff,
  AlertTriangle, LifeBuoy, BookOpen, MessageCircle, FileText, Globe,
  ShieldAlert, Copyright, FolderOpen, Users, Zap, LogOut, Smartphone,
  Video, Mail, QrCode, Search as SearchIcon, Hash, Filter, Megaphone,
  Code, Briefcase, Newspaper, Package, Wrench,
  CheckCircle, Settings as SettingsIcon
} from 'lucide-react';

// Connect to backend
import { API_BASE } from '../utils/api';

const SettingsAndPrivacy = () => {
  // --- STATE ---
  const [activeTab, setActiveTab] = useState('account'); // 'account', 'privacy', 'preferences', 'support', 'about'
  const [activeSubTab, setActiveSubTab] = useState('overview'); // Used for Account tab sub-navigation
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Mock user state (fetched from backend)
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
    }
  });

  // --- THEME CONFIGURATION ---
  const themes = [
    { id: 'light', name: 'Light', icon: <Sun size={20} />, color: '#ffffff', textColor: '#000000' },
    { id: 'dark', name: 'Mint Dark', icon: <Moon size={20} />, color: '#09090b', textColor: '#ffffff' },
    { id: 'blue', name: 'Ocean Blue', icon: <Palette size={20} />, color: '#050b14', textColor: '#ffffff' },
  ];

  // Initialize Theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('mintza-theme') || 'dark';
    applyTheme(savedTheme);
    fetchSettings();
  }, []);

  // Apply theme to document root
  const applyTheme = (themeId) => {
    setActiveTab(themeId); // Reset main tab if theme changes (optional UX choice)
    setCurrentTheme(themeId);
    localStorage.setItem('mintza-theme', themeId);
    
    const root = document.documentElement;
    
    if (themeId === 'system') {
      root.removeAttribute('data-theme');
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        root.setAttribute('data-theme', 'light');
      } else {
        root.removeAttribute('data-theme'); 
      }
    } else {
      root.setAttribute('data-theme', themeId);
    }
  };

  const fetchSettings = async () => {
    try {
      // Use API_BASE
      const response = await axios.get(`${API_BASE}/api/me`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      if (response.data && response.data.user) {
        setUserSettings(response.data.user);
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      // Use API_BASE
      await axios.post(`${API_BASE}/api/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      localStorage.removeItem('mintza-theme');
      localStorage.removeItem('token');
      window.location.href = '/login';
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const getActiveThemeInfo = () => {
    return themes.find(t => t.id === currentTheme) || themes[1];
  };

  // --- DATA STRUCTURES ---

  // Main Tab Items
  const tabs = [
    { id: 'account', label: 'Account', icon: <User size={20} /> },
    { id: 'privacy', label: 'Privacy', icon: <Lock size={20} /> },
    { id: 'preferences', label: 'Preferences', icon: <SettingsIcon size={20} /> },
    { id: 'support', label: 'Support', icon: <LifeBuoy size={20} /> },
    { id: 'about', label: about: 'About MintZa', icon: <Globe size={20} /> }
  ];

  // Account Sub-Tabs (Navigation within the Account tab)
  const accountSubTabs = [
    { id: 'overview', label: 'Profile Overview', icon: <User size={18} /> },
    { id: 'manage', label: 'Manage Account', icon: <Briefcase size={18} /> },
    { id: 'security', label: 'Login Activity', icon: <Shield size={18} /> },
    { id: 'wallet', label: 'Balance & Payouts', icon: <Zap size={18} /> },
    { id: 'password', label: 'Change Password', icon: <Code size={18} /> },
    { id: 'subscription', label: 'Subscription', icon: <Newspaper size={18} /> }
  ];

  // Filter settings based on search query
  // Maps over both main tabs and sub-tabs to find relevant items
  const filteredItems = (section) => {
    if (!section || !section.items) return [];

    return section.items.filter(item => 
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (item.subLabel && item.subLabel.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  };

  // Filter sections based on search
  const filteredTabs = tabs.map(tab => {
    let tabItems = [];
    
    // If the active tab is 'account', use the specific account sub-tabs structure
    if (activeTab === 'account') {
        const accountSection = {
            title: 'Account Settings',
            items: accountSubTabs.map(sub => ({
                label: sub.label,
                subId: sub.id,
                icon: sub.icon,
                action: () => { setActiveSubTab(sub.id); },
            }))
        };
        
        // Filter sub-tabs if there is a search query
        if (searchQuery) {
            tabItems = [accountSection];
        } else {
            // If no search, return standard structure (which handles displaying the sub-tabs)
            tabItems = accountSection;
        }
    } 
    // If other tabs are active, map their flat items
    else {
      // Define standard sections for other tabs
      const standardSections = [
        { id: 'privacy', title: 'Privacy Settings', items: [
          { label: 'Privacy', subId: 'privacy', icon: <Lock size={18} />, action: () => { /* Toggle logic */ } },
          { label: 'Private Account', subId: 'private', icon: <ShieldAlert size={18} />, action: () => { /* Toggle logic */ }, toggle: userSettings.privacy?.privateAccount },
          { label: 'Profile Visibility', subId: 'visibility', icon: <Eye size={18} />, action: () => { /* Toggle logic */ } },
          { label: 'Comments', subId: 'comments', icon: <MessageCircle size={18} />, action: () => { /* Toggle logic */ } },
          { label: 'Mentions & Tags', subId: 'mentions', icon: <Hash size={18} />, action: () => { /* Toggle logic */ } },
          { label: 'Direct Messages', subId: 'dm', icon: <Mail size={18} />, action: () => { /* Toggle logic */ } },
          { label: 'Downloads', subId: 'downloads', icon: <Download size={18} />, action: () => { /* Toggle logic */ } },
          { label: 'Blocked Accounts', subId: 'blocked', icon: <Block size={18} />, action: () => { /* Toggle logic */ } },
          { label: 'Hidden Words', subId: 'hidden', icon: <Filter size={18} />, action: { /* Toggle logic */ } },
          { label: 'View History', subId: 'history', icon: <History size={18} />, action: () => { /* Toggle logic */ } },
          { label: 'Download Data', subId: 'data', icon: <Database size={18} />, action: () => {/* Toggle logic */ } },
        ]}
      ];

      // Support Section
      const supportSection = {
        title: 'Support',
        items: [
          { label: 'Report a problem', icon: <AlertTriangle size={18} />, action: () => {/* Logic */ } },
          { label: 'Help Center', icon: <BookOpen size={18} />, action: () => {/* Logic */ } },
          { label: 'Creator Portal Help', icon: <Users size={18} />, action: () => {/* Logic */ } },
          { label: 'Community Guidelines', icon: <ShieldAlert size={18} />, action: () => {/* Logic */ } },
          { label: 'Transparency Center', icon: <Eye size={18} />, action: () => {/* Logic */ } },
          { label: 'Contact Us', icon: <MessageCircle size={18} />, action: () => {/* Logic */ } },
          { label: 'Feedback', icon: <Send size={18} />, action: () => {/* Logic */ } } // Using Send icon for feedback
        ]
      };

      // About Section
      const aboutSection = {
        title: 'About MintZa',
        items: [
          { label: 'Terms of Service', icon: <FileText size={18} />, external: true, url: 'https://mintza.com/terms' },
          { label: 'Privacy Policy', icon: <Copyright size={18} />, external: true, url: 'https://mintza.com/privacy' },
          { label: 'Cookie Policy', icon: <Cookie size={18} />, external: true, url: 'https://mintza.com/cookies' },
          { label: 'Copyright Policy', icon: <ShieldAlert size={18} />, external: true, url: 'https://mintza.com/copyright' },
          { label: 'About MintZa', icon: <Globe size={18} />, external: true, url: 'https://about.mintza.com' },
          { label: 'Newsroom', icon: <Newspaper size={18} />, external: true, url: 'https://news.mintza.com' },
          { label: 'Careers', icon: <Briefcase size={18} />, external: true, url: "https://careers.mintza.com" },
          { label: 'Brand Resources', icon: <Package size={18} />, external: true, url: "https://brand.mintza.com" },
          { label: 'Advertisers', icon: <Megaphone size={18} />, external: true, url: "https://advertisers.mintza.com" },
          { label: 'Developers', icon: <Code size={18} />, external: true, url: "https://developers.mintza.com" },
          { label: 'Virtual Items', icon: <Package size={18} />, external: true, url: "https://virtual.mintza.com" },
          { label: 'Community Rules', icon: <Users size={18} />, external: true, url: "https://community.mintza.com" },
          { label: 'Blog', icon: <FileText size={18} />, external: true, url: "https://blog.mintza.com" } // Added Blog link
        ]
      };

      // Map tab ID to section
      const sectionMap = {
        privacy: standardSections,
        support: supportSection,
        about: aboutSection
      };

      // Get items for the current active tab
      if (sectionMap[activeTab]) {
        tabItems = [sectionMap[activeTab]];
      }
    }

    return {
      ...tab,
      items: tabItems
    };
  });

  // Filter the tabs themselves based on search query
  const filteredTabs = tabs.map(t => filteredItems(t)).filter(t => t.items && t.items.length > 0);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-mintza-dark text-mintza-text">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-mintza-accent"></div>
      </div>
    );
  }

  return (
    // Using min-h-screen and flex-col to ensure full page layout
    <div className="flex flex-col min-h-screen bg-mintza-dark text-mintza-text font-sans">
      
      {/* Header with MintZa Branding - Fixed */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-mintza-border sticky top-0 bg-mintza-card z-20">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-gradient-to-br from-mintza-primary to-mintza-accent shadow-lg">
            <span className="text-white font-bold text-lg">M</span>
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">Settings</span>
        </div>
        
        {/* Search Bar */}
        <div className="flex items-center gap-3 flex-1 justify-end">
          <div className="relative w-full max-w-md">
            <input
              type="text"
              placeholder="Search settings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-mintza-secondary text-mintza-text placeholder-mintza-muted border border-mintza-border rounded-full focus:outline-none focus:ring-2 focus:ring-mintza-accent"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-mintza-muted pointer-events-none">
              <SearchIcon size={20} />
            </span>
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')} 
                className="absolute right-4 top-1/2 -translate-y-1/2 text-mintza-muted hover:text-white bg-transparent border-none p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tab Navigation - Styled as full-width tabs */}
      <div className="flex justify-center px-4 overflow-x-auto pb-2 border-b border-mintza-border">
        {filteredTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setActiveSubTab('overview'); // Reset sub-tab when switching main tabs
            }}
            className={`flex-1 whitespace-nowrap py-3 px-4 text-sm font-medium transition-all duration-200 border-b-2 border-transparent hover:bg-mintza-secondary/50 hover:text-white ${
              activeTab === tab.id 
                ? "text-white border-mintza-accent" 
                : "text-mintza-muted"
            }`}
            style={{ border: "none", outline: "none", backgroundColor: "transparent" }}
          >
            <div className="flex flex-col items-center gap-2">
              {React.cloneElement(tab.icon, { size: 20 })}
              <span className="uppercase font-bold">{tab.label}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Scrollable Content Area */}
      {/* Padding top/bottom to keep header/footer visible if needed */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 scroll-smooth">
        <div className="max-w-4xl mx-auto space-y-8">
            
            {/* --- ACCOUNT TAB CONTENT --- */}
            {activeTab === 'account' && (
              <div className="animate-in">
                {/* Account Sub-Navigation */}
                <div className="flex flex-wrap justify-center gap-4 mb-8 pb-8 border-b border-mintza-border">
                  {accountSubTabs.map((sub) => (
                    <button
                      key={sub.id}
                      onClick={() => setActiveSubTab(sub.id)}
                      className={`flex flex-col items-center gap-2 px-4 py-3 rounded-xl transition-all duration-200 w-full sm:w-auto border border-mintza-border hover:bg-mintza-secondary/20 hover:border-mintza-accent ${
                        activeSubTab === sub.id ? "bg-mintza-accent/10 text-white" : "bg-mintza-secondary/5"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {React.cloneElement(sub.icon, { size: 24 })}
                        <span className="text-sm font-semibold">{sub.label}</span>
                      </div>
                      {activeSubTab === sub.id && <div className="h-0.5 w-full bg-mintza-accent rounded-full mt-1"></div>}
                    </button>
                  ))}
                </div>

                {/* Dynamic Content Area based on Sub-Tab */}
                <div className="bg-mintza-card rounded-2xl border border-mintza-border p-6 min-h-[400px]">
                  {/* Overview Sub-Tab */}
                  {activeSubTab === 'overview' && (
                    <div className="space-y-6">
                      <div className="flex items-center gap-4 p-4 bg-mintza-secondary/20 rounded-xl">
                        <img 
                          src={userSettings.profileImage || "https://via.placeholder.com/150"} 
                          alt="Profile" 
                          className="w-16 h-16 rounded-full object-cover ring-2 ring-mintza-accent"
                        />
                        <div>
                          <h3 className="text-xl font-bold">{userSettings.username || "Username"}</h3>
                          <p className="text-mintza-muted">{userSettings.email || "email@example.com"}</p>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="bg-mintza-secondary/30 p-4 rounded-xl text-center">
                          <div className="text-2xl font-bold text-mintza-primary">0</div>
                          <div className="text-xs text-mintza-muted">Posts</div>
                        </div>
                        <div className="bg-mintza-secondary/30 p-4 rounded-xl text-center">
                          <div className="text-2xl font-bold text-mintza-primary">0</div>
                          <div className="text-xs text-mintza-muted">Followers</div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-3">
                        <button className="flex-1 bg-mintza-accent hover:bg-mintza-accent/80 text-white font-medium py-3 rounded-xl shadow-md">
                          Edit Profile
                        </button>
                        <button className="flex-1 bg-mintza-secondary hover:bg-mintza-secondary border-mintza-border hover:border-mintza-accent text-white font-medium py-3 rounded-xl">
                          Settings
                        </button>
                      </div>
                    </div>
                  </>
                  )}

                  {/* Manage Account Sub-Tab (Example Placeholder) */}
                  {activeSubTab === 'manage' && (
                     <div className="text-center py-12">
                        <Briefcase className="mx-auto h-12 w-12 text-mintza-muted" />
                        <h2 className="text-xl font-semibold mb-2">Manage Account</h2>
                        <p className="text-mintza-muted max-w-md mx-auto">Manage account details, bank info, and creator tools.</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                          <button className="p-4 bg-mintza-secondary hover:bg-mintza-hover border-mintza-border rounded-xl">
                            Update Personal Info
                          </button>
                          <button className="p-4 bg-mintza-accent hover:bg-mintza-accent/80 text-white rounded-xl">
                            Update Creator Profile
                          </button>
                        </div>
                      </div>
                  </div>
                </div>
            )}

            {/* --- PRIVACY TAB CONTENT --- */}
            {activeTab === 'privacy' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold mb-6">Privacy Settings</h2>
                <div className="bg-mintza-card rounded-2xl border border-mintza-border p-6 space-y-4">
                  {/* Render items directly from the filtered items list */}
                  {filteredItems({ title: 'Privacy Settings', items: tabs.find(t => t.id === 'privacy').items }).map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-mintza-secondary/30 rounded-xl border border-mintza-border hover:bg-mintza-secondary/50">
                      <div className="flex items-center gap-4">
                        {item.icon && <div className="text-mintza-muted">{item.icon}</div>}
                        <span className="text-sm font-medium">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.action && (
                          <div className="relative w-10 h-6 bg-mintza-primary/20 rounded-full flex items-center justify-center">
                             <input
                                type="checkbox"
                                checked={item.subId ? userSettings.privacy?.[item.subId] : false}
                                onChange={(e) => { e.stopPropagation(); /* Update local state/DB */ }}
                                className="sr-only"
                              />
                             <div className={`w-full h-full rounded-full absolute left-0 top-0 transition-all duration-200 ${userSettings.privacy?.[item.subId] ? 'translate-x-3 bg-mintza-accent' : 'translate-x-0 bg-mintza-hover'}`}></div>
                        </div>
                        )}
                        <ChevronRight className="text-mintza-muted" size={20} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* --- PREFERENCES TAB CONTENT --- */}
            {activeTab === 'preferences' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold mb-6">Preferences</h2>
                <div className="bg-mintza-card rounded-2xl border border-mintza-border p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredItems({ title: 'Preferences', items: tabs.find(t => t.id === 'preferences').items }).map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-mintza-secondary/30 rounded-xl border border-mintza-border hover:bg-mintza-secondary/50">
                          <div className="flex items-center gap-4">
                            {React.cloneElement(item.icon, { size: 20 })}
                            <span className="text-sm font-medium">{item.label}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {item.action && (
                              <div className="relative w-10 h-6 bg-mintza-primary/20 rounded-full flex items-center justify-center">
                                  <input
                                    type="checkbox"
                                    checked={item.subId ? userSettings.preferences?.[item.subId] : false}
                                    onChange={(e) => { e.stopPropagation(); /* Update local state/DB */ }}
                                    className="sr-only"
                                  />
                                  <div className={`w-full h-full rounded-full absolute left-0 top-0 transition-all duration-200 ${userSettings.preferences?.[item.subId] ? 'translate-x-3 bg-mintza-accent' : 'translate-x-0 bg-mintza-hover'}`}></div>
                              </div>
                            )}
                            <ChevronRight className="text-mintza-muted" size={20} />
                          </div>
                        </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* --- SUPPORT TAB CONTENT --- */}
            {activeTab === 'support' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold mb-6">Support Center</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {filteredItems({ title: 'Support', items: tabs.find(t => t.id === 'support').items }).map((item, idx) => (
                    <button key={idx} className="p-6 bg-mintza-secondary/30 rounded-xl border border-mintza-border hover:bg-mintza-secondary/50 flex flex-col items-center justify-center gap-4 transition-colors group hover:text-mintza-accent">
                      {React.cloneElement(item.icon, { size: 32 })}
                      <span className="font-medium text-center">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* --- ABOUT TAB CONTENT --- */}
            {div className="space-y-6">
              <div className="flex flex-col items-start gap-4 mb-8">
                <Globe size={64} className="text-mintza-accent" />
                <div>
                  <h2 className="text-3xl font-bold mb-2">About MintZa</h2>
                  <div className="text-mintza-muted max-w-3xl">
                    MintZa is a next-generation social media platform. Connect with creators, share your own music, and discover content you love.
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-2 gap-4">
                <div className="bg-mintza-card rounded-2xl border border-mintza-border p-6">
                  {/* Render about items */}
                  {filteredItems({ title: 'About MintZa', items: tabs.find(t => t.id === 'about').items }).map((item, idx) => (
                    <button 
                      key={idx} 
                      onClick={item.external ? () => window.open(item.url, '_blank', 'noopener,noreferrer') : undefined}
                      className="w-full flex items-center justify-between p-4 bg-mintza-secondary/30 rounded-xl border border-mintza-border hover:bg-mintza-secondary/50 group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="text-mintza-muted">{React.cloneElement(item.icon, { size: 20 })}</div>
                        <div className="flex flex-col">
                          <span className="font-medium text-mintza-text">{item.label}</span>
                          {item.external && (
                            <span className="text-xs text-mintza-muted flex items-center gap-1">
                              <CheckCircle size={14} />
                              <span className="block">(External)</span>
                            </span>
                          )}
                        </div>
                      </div>
                      {!item.external && <ChevronRight className="text-mintza-muted" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* --- LOGOUT FOOTER (Always visible) --- */}
            <div className="sticky bottom-0 bg-mintza-card border-t border-mintza-border p-4 mt-auto z-30">
              <div className="flex items-center justify-center gap-4">
                <button 
                  onClick={handleLogout} 
                  className="flex items-center gap-2 text-red-400 hover:text-red-500 transition-colors p-2 rounded-lg hover:bg-red-900/20 group-hover:text-white"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Log Out</span>
                </button>
                <div className="text-xs text-mintza-muted">
                  MintZa Version 1.0.0 • {new Date().getFullYear()} &copy; MintZa Inc.
                </div>
              </div>
            </div>
        </div>

      {/* THEME SELECTION MODAL */}
      {showThemeModal && (
        <div className="fixed inset-0 bg-mintza-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-mintza-card rounded-2xl border border-mintza-border shadow-2xl p-6 w-full max-w-lg animate-in">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">Select Theme</h3>
              <button onClick={() => setShowThemeModal(false)} className="text-mintza-muted hover:text-mintza-text transition-colors p-2">
                <X size={24} />
              </button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {themes.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => {
                    applyTheme(theme.id);
                    setShowThemeModal(false);
                  }}
                  className={`relative p-4 rounded-xl border-2 transition-all duration-200 group ${
                    currentTheme === theme.id 
                      ? "bg-mintza-accent border-mintza-accent shadow-lg scale-100" 
                      : "bg-mintza-secondary/30 border-mintza-border hover:bg-mintza-secondary/50 hover:border-mintza-accent hover:scale-105"
                  }`}
                >
                  <div 
                    style={{ 
                      width: "48px", height: "48px", borderRadius: "50%", 
                      display: "flex", alignItems: "center", justifyContent: "center",
                      background: theme.color, // Use specific color for button bg
                      color: theme.textColor
                    }}
                  >
                    {React.cloneElement(theme.icon, { size: 24, color: theme.textColor })}
                  </div>
                  
                  {/* Theme Name */}
                  <span className="block mt-2 text-center font-semibold text-mintza-text"> {theme.name} </span>

                  {/* Checkmark for active */}
                  {currentTheme === theme.id && (
                    <div style={{ position: "absolute", top: "8px", right: "8px", color: theme.textColor }}>
                      <Check size={20} />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsAndPrivacy;
