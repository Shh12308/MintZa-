import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Sun, Moon, Monitor, Palette, ChevronRight, Check, X 
} from 'lucide-react'; // Assuming lucide-react is installed for icons

const SettingsAndPrivacy = () => {
  const navigate = useNavigate();
  const [userSettings, setUserSettings] = useState({
    username: '',
    email: '',
    phone: '',
    bio: '',
    profileImage: '',
    verified: false,
    accountType: 'personal',
    privacy: {
      profileVisibility: 'public',
      allowComments: true,
      allowDirectMessages: true,
      allowDownloads: true,
      allowDuets: true,
      allowStitch: true,
      privateAccount: false,
      hideViewHistory: false,
      blockSpam: true
    },
    notifications: {
      push: true,
      email: false,
      sms: false,
      mentions: true,
      comments: true,
      newFollowers: true,
      directMessages: true,
      videoUpdates: true,
      liveNotifications: true,
      trending: false,
      recommendations: true
    },
    content: {
      autoplay: true,
      highQuality: true,
      dataSaver: false,
      playInHD: true,
      adaptivePlayback: true,
      showCaptions: false,
      autoplayPreviews: true
    },
    digitalWellbeing: {
      screenTime: true,
      dailyTimeLimit: 60,
      reminderBreaks: true,
      breakInterval: 30,
      sleepReminders: true,
      bedtime: '22:00',
      wakeTime: '07:00',
      restrictedMode: false
    },
    monetization: {
      creatorFund: false,
      mintzaMarketplace: false,
      liveGifts: true,
      brandCollaborations: false
    },
    accessibility: {
      highContrast: false,
      largeText: false,
      reduceMotion: false,
      screenReader: false,
      subtitles: true
    }
  });

  // --- THEME STATE ---
  const [currentTheme, setCurrentTheme] = useState('dark');
  const [showThemeModal, setShowThemeModal] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);

  // --- THEME CONFIGURATION ---
  const themes = [
    { id: 'light', name: 'Light', icon: <Sun size={20} />, color: '#ffffff', textColor: '#000000' },
    { id: 'dark', name: 'Dark', icon: <Moon size={20} />, color: '#09090b', textColor: '#ffffff' },
    { id: 'system', name: 'System', icon: <Monitor size={20} />, color: 'linear-gradient(135deg, #fff 50%, #000 50%)', textColor: '#ffffff' },
    { id: 'gold', name: 'Gold', icon: <Palette size={20} />, color: '#fbbf24', textColor: '#000000' },
    { id: 'ocean', name: 'Ocean', icon: <Palette size={20} />, color: '#0ea5e9', textColor: '#ffffff' },
    { id: 'green', name: 'Forest', icon: <Palette size={20} />, color: '#10b981', textColor: '#ffffff' },
    { id: 'red', name: 'Neon Red', icon: <Palette size={20} />, color: '#f43f5e', textColor: '#ffffff' },
    { id: 'premium', name: 'Premium', icon: <Palette size={20} />, color: '#e879f9', textColor: '#ffffff' },
  ];

  // Initialize Theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('mintza-theme') || 'dark';
    applyTheme(savedTheme);
    fetchSettings();
  }, []);

  // Apply theme to document root
  const applyTheme = (theme) => {
    setCurrentTheme(theme);
    localStorage.setItem('mintza-theme', theme);
    
    const root = document.documentElement;
    
    if (theme === 'system') {
      root.removeAttribute('data-theme');
      // System preference handling is done via CSS media query usually, 
      // but we can set a specific class if needed.
      // For this implementation, we rely on default CSS variables being dark/light via media queries in CSS
      // Or simply remove attribute and let OS preference dictate default variables if CSS is set up for it.
      // To strictly follow the CSS provided (which has :root as dark), we check matchMedia here:
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        root.setAttribute('data-theme', 'light');
      } else {
        root.removeAttribute('data-theme'); // falls back to :root (Dark)
      }
    } else {
      root.setAttribute('data-theme', theme);
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await axios.get('/api/settings', {
        withCredentials: true
      });
      setUserSettings(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching settings:', error);
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post('/api/auth/logout', {}, { withCredentials: true });
      navigate('/login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  // Helper to get theme display info
  const getActiveThemeInfo = () => {
    return themes.find(t => t.id === currentTheme) || themes[1];
  };

  const filteredSettings = [
    // ACCOUNT SECTION
    {
      title: 'Account',
      items: [
        { label: 'Manage account', route: '/manage-account', icon: '👤' },
        { label: 'Switch account', action: () => setShowAccountSwitcher(true), icon: '🔄' },
        { label: 'Add account', route: '/add-account', icon: '➕' },
        { label: 'Password', route: '/password', icon: '🔒' },
        { label: 'Two-factor authentication', route: '/2fa', icon: '🔐' },
        { label: 'Security & permissions', route: '/security-permissions', icon: '🛡️' },
        { label: 'Login activity', route: '/login-activity', icon: '📊' },
        { label: 'Balance', route: '/balance', icon: '💰', badge: userSettings.accountType === 'creator' ? '$0.00' : null },
        { label: 'Language', route: '/language', icon: '🌐', value: 'English' },
        { label: 'Region', route: '/region', icon: '📍', value: 'United States' }
      ]
    },
    // PRIVACY SECTION
    {
      title: 'Privacy',
      items: [
        { label: 'Privacy', route: '/privacy', icon: '🔏' },
        { label: 'Private account', route: '/private-account', icon: '🔒', toggle: userSettings.privacy.privateAccount },
        { label: 'Profile visibility', route: '/profile-visibility', icon: '👁️', value: userSettings.privacy.profileVisibility },
        { label: 'Comments', route: '/comments', icon: '💬' },
        { label: 'Mentions & tags', route: '/mentions', icon: '@' },
        { label: 'Direct messages', route: '/direct-messages', icon: '✉️' },
        { label: 'Downloads', route: '/downloads', icon: '⬇️' },
        { label: 'Collabs', route: '/collabs', icon: '🤝', toggle: userSettings.privacy.allowDuets },
        { label: 'Remix', route: '/remix', icon: '🎭', toggle: userSettings.privacy.allowStitch },
        { label: 'Blocked accounts', route: '/blocked-accounts', icon: '🚫', badge: '12' },
        { label: 'Hidden words', route: '/hidden-words', icon: '🤐' },
        { label: 'View history', route: '/view-history', icon: '👀' },
        { label: 'Download your data', route: '/download-data', icon: '📦' }
      ]
    },
    // CONTENT & ACTIVITY SECTION
    {
      title: 'Content & Activity',
      items: [
        { label: 'Notifications', route: '/notifications', icon: '🔔', badge: '3' },
        { label: 'Push notifications', route: '/push-notifications', icon: '📱', toggle: userSettings.notifications.push },
        { label: 'Content preferences', route: '/content-preferences', icon: '🎯' },
        { label: 'Watch history', route: '/watch-history', icon: '⏱️' },
        { label: 'Liked posts', route: '/liked-posts', icon: '❤️', badge: '234' },
        { label: 'Hidden posts', route: '/hidden-posts', icon: '🙈' },
        { label: 'Your posts', route: '/your-posts', icon: '🎬', badge: '42' },
        { label: 'Drafts', route: '/drafts', icon: '📝', badge: '5' },
        { label: 'Scheduled', route: '/scheduled', icon: '📅' },
        { label: 'Live', route: '/live', icon: '🔴' },
        { label: 'QR code', route: '/qr-code', icon: '📲' },
        { label: 'Share profile', route: '/share-profile', icon: '🔗' }
      ]
    },
    // CREATOR TOOLS SECTION
    {
      title: 'Creator Tools',
      items: [
        { label: 'Creator Portal', route: '/creator-portal', icon: '🎨', badge: userSettings.verified ? '✓' : null },
        { label: 'Analytics', route: '/analytics', icon: '📈' },
        { label: 'Promote', route: '/promote', icon: '📢' },
        { label: 'MintZa Marketplace', route: '/mintza-marketplace', icon: '🛍️', toggle: userSettings.monetization.mintzaMarketplace },
        { label: 'Creator Fund', route: '/creator-fund', icon: '💵', toggle: userSettings.monetization.creatorFund },
        { label: 'Live Gifts', route: '/live-gifts', icon: '🎁', toggle: userSettings.monetization.liveGifts },
        { label: 'Brand Collabs', route: '/brand-collabs', icon: '🤝', toggle: userSettings.monetization.brandCollaborations },
        { label: 'Post Templates', route: '/post-templates', icon: '📋' },
        { label: 'Creative Center', route: '/creative-center', icon: '💡' }
      ]
    },
    // DISPLAY & ACCESSIBILITY SECTION (UPDATED WITH THEME)
    {
      title: 'Display & Accessibility',
      items: [
        { 
          label: 'Theme', 
          action: () => setShowThemeModal(true), 
          icon: '🎨', 
          value: getActiveThemeInfo().name 
        },
        { label: 'Text size', route: '/text-size', icon: '🔤', value: 'Medium' },
        { label: 'High contrast', route: '/high-contrast', icon: '◐', toggle: userSettings.accessibility.highContrast },
        { label: 'Reduce motion', route: '/reduce-motion', icon: '🎬', toggle: userSettings.accessibility.reduceMotion },
        { label: 'Screen reader', route: '/screen-reader', icon: '🔊', toggle: userSettings.accessibility.screenReader },
        { label: 'Captions', route: '/captions', icon: 'CC', toggle: userSettings.accessibility.subtitles },
        { label: 'Autoplay', route: '/autoplay', icon: '▶️', toggle: userSettings.content.autoplay },
        { label: 'Data saver', route: '/data-saver', icon: '💾', toggle: userSettings.content.dataSaver },
        { label: 'Video quality', route: '/video-quality', icon: '🎥', value: 'Auto' },
        { label: 'Clear cache', route: '/clear-cache', icon: '🗑️' },
        { label: 'Free up space', route: '/free-up-space', icon: '📱', value: '2.3 GB used' }
      ]
    },
    // DIGITAL WELLBEING SECTION
    {
      title: 'Digital Wellbeing',
      items: [
        { label: 'Screen time', route: '/screen-time', icon: '⏰', value: '2h 34m today' },
        { label: 'Daily time limit', route: '/time-limit', icon: '⏳', value: `${userSettings.digitalWellbeing.dailyTimeLimit} min` },
        { label: 'Sleep reminders', route: '/sleep-reminders', icon: '😴', toggle: userSettings.digitalWellbeing.sleepReminders },
        { label: 'Take a break', route: '/take-a-break', icon: '☕', toggle: userSettings.digitalWellbeing.reminderBreaks },
        { label: 'Restricted mode', route: '/restricted-mode', icon: '🔞', toggle: userSettings.digitalWellbeing.restrictedMode },
        { label: 'Family Pairing', route: '/family-pairing', icon: '👨‍👩‍👧‍👦' }
      ]
    },
    // SUPPORT SECTION
    {
      title: 'Support',
      items: [
        { label: 'Report a problem', route: '/report-problem', icon: '⚠️' },
        { label: 'Help Center', route: '/help-center', icon: '❓' },
        { label: 'Safety Center', route: '/safety-center', icon: '🛡️' },
        { label: 'Creator Portal Help', route: '/creator-help', icon: '🎨' },
        { label: 'Community Guidelines', route: '/community-guidelines', icon: '📜' },
        { label: 'Transparency Center', route: '/transparency', icon: '🔍' },
        { label: 'Contact us', route: '/contact', icon: '📧' },
        { label: 'Feedback', route: '/feedback', icon: '💭' }
      ]
    },
    // ABOUT SECTION
    {
      title: 'About',
      items: [
        { label: 'Terms of Service', route: '/terms-of-service', icon: '📄' },
        { label: 'Privacy Policy', route: '/privacy-policy', icon: '🔐' },
        { label: 'Cookie Policy', route: '/cookie-policy', icon: '🍪' },
        { label: 'Copyright Policy', route: '/copyright', icon: '©️' },
        { label: 'Licenses', route: '/licenses', icon: '📜' },
        { label: 'About MintZa', route: '/about', icon: 'ℹ️' },
        { label: 'Careers', route: '/careers', icon: '💼' },
        { label: 'Newsroom', route: '/newsroom', icon: '📰' },
        { label: 'Brand Resources', route: '/brand-resources', icon: '🎯' },
        { label: 'Advertisers', route: '/advertisers', icon: '📊' },
        { label: 'Developers', route: '/developers', icon: '💻' },
        { label: 'Virtual Items', route: '/virtual-items', icon: '🎮' },
        { label: 'Community Rules', route: '/community-rules', icon: '📋' }
      ]
    }
  ];

  // Filter sections based on search query
  const filteredSections = filteredSettings.map(section => ({
    ...section,
    items: section.items.filter(item => 
      item.label.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(section => section.items.length > 0);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-mint-dark text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-mint-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-mint-dark text-white max-w-md mx-auto">
      {/* Header with MintZa Branding */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-mint-border">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-br from-mint-primary to-mint-secondary rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">M</span>
          </div>
          <span className="text-lg font-semibold">Settings and privacy</span>
        </div>
        <div className="flex items-center space-x-3">
          <button 
            onClick={() => navigate('/qr-code')}
            className="text-xl hover:text-mint-primary transition-colors"
          >
            📲
          </button>
          <button className="text-xl hover:text-mint-primary transition-colors">
            ⋯
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-4 py-3 border-b border-mint-border">
        <div className="relative">
          <input
            type="text"
            placeholder="Search settings"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-10 py-2 bg-mint-card rounded-full text-white placeholder-mint-muted focus:outline-none focus:ring-2 focus:ring-mint-primary"
          />
          <span className="absolute left-3 top-2.5 text-mint-muted">🔍</span>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 text-mint-muted hover:text-white"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* User Profile Summary */}
      <div className="px-4 py-3 border-b border-mint-border flex items-center space-x-3">
        <div className="w-12 h-12 bg-gradient-to-br from-mint-primary to-mint-secondary rounded-full flex items-center justify-center">
          {userSettings.profileImage ? (
            <img src={userSettings.profileImage} alt="Profile" className="w-full h-full rounded-full object-cover" />
          ) : (
            <span className="text-xl font-bold">
              {userSettings.username ? userSettings.username[0].toUpperCase() : 'U'}
            </span>
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center space-x-2">
            <span className="font-semibold">{userSettings.username || 'Username'}</span>
            {userSettings.verified && <span className="text-mint-primary">✓</span>}
          </div>
          <span className="text-sm text-mint-muted">{userSettings.email || 'email@example.com'}</span>
        </div>
        <button
          onClick={() => navigate('/manage-account')}
          className="text-mint-muted hover:text-white transition-colors"
        >
          ›
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto">
        {filteredSections.map((section, sectionIndex) => (
          <div key={sectionIndex}>
            <div className="section-title">{section.title}</div>
            {section.items.map((item, itemIndex) => (
              <div
                key={itemIndex}
                className="row"
                onClick={() => item.route ? navigate(item.route) : item.action && item.action()}
              >
                <div className="flex items-center space-x-3 flex-1">
                  <span className="text-xl">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                <div className="flex items-center space-x-2">
                  {item.badge && (
                    <span className="text-sm text-mint-muted bg-mint-card px-2 py-1 rounded">
                      {item.badge}
                    </span>
                  )}
                  {item.value && (
                    <span className="text-sm text-mint-muted">
                      {item.value}
                    </span>
                  )}
                  {item.toggle !== undefined && (
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={item.toggle}
                        className="sr-only"
                        onChange={(e) => {
                          e.stopPropagation();
                          // Handle toggle change logic here if needed locally
                        }}
                      />
                      <div className={`w-10 h-6 rounded-full transition-colors ${
                        item.toggle ? 'bg-mint-primary' : 'bg-mint-toggle'
                      }`}>
                        <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                          item.toggle ? 'translate-x-5' : 'translate-x-1'
                        }`}></div>
                      </div>
                    </div>
                  )}
                  {item.route && !item.toggle && <span className="chevron">›</span>}
                </div>
              </div>
            ))}
          </div>
        ))}

        {/* LOGOUT SECTION */}
        <div className="mt-6 border-t border-mint-border">
          <div className="row text-mint-error" onClick={handleLogout}>
            <span>Log out</span>
          </div>
          <div className="row text-mint-muted" onClick={() => navigate('/deactivate')}>
            <span>Deactivate or delete account</span>
          </div>
        </div>

        {/* App Version */}
        <div className="text-center py-6 text-mint-muted text-sm">
          <div>MintZa Version 1.0.0</div>
          <div>© 2024 MintZa Inc.</div>
          <div className="mt-2 text-xs">🌿 Fresh content, fresh vibes</div>
        </div>
      </div>

      {/* THEME SELECTION MODAL */}
      {showThemeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-center z-50">
          <div className="bg-mint-card w-full max-w-md rounded-t-2xl p-6 animate-slide-up">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">Theme</h3>
              <button
                onClick={() => setShowThemeModal(false)}
                className="text-mint-muted hover:text-white p-1"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              {themes.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => {
                    applyTheme(theme.id);
                    setShowThemeModal(false);
                  }}
                  className={`relative p-4 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${
                    currentTheme === theme.id 
                      ? 'border-mint-primary bg-mint-primary bg-opacity-10' 
                      : 'border-mint-border hover:border-mint-muted'
                  }`}
                >
                  {/* Color Preview */}
                  <div 
                    className="w-12 h-12 rounded-full shadow-lg flex items-center justify-center"
                    style={{ 
                      background: theme.color.includes('gradient') ? theme.color : theme.color,
                      color: theme.textColor
                    }}
                  >
                    {theme.icon}
                  </div>
                  
                  {/* Theme Name */}
                  <span className="font-medium">{theme.name}</span>

                  {/* Checkmark for active */}
                  {currentTheme === theme.id && (
                    <div className="absolute top-2 right-2 text-mint-primary">
                      <Check size={16} />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Account Switcher Modal */}
      {showAccountSwitcher && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-center z-50">
          <div className="bg-mint-card w-full max-w-md rounded-t-2xl p-4 animate-slide-up">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Switch account</h3>
              <button
                onClick={() => setShowAccountSwitcher(false)}
                className="text-mint-muted hover:text-white"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <div className="flex items-center space-x-3 p-3 bg-mint-dark rounded-lg">
                <div className="w-10 h-10 bg-gradient-to-br from-mint-primary to-mint-secondary rounded-full"></div>
                <div>
                  <div className="font-semibold">secondary_user</div>
                  <div className="text-sm text-mint-muted">secondary@example.com</div>
                </div>
              </div>
              <button className="w-full py-3 border border-mint-border rounded-lg text-mint-primary hover:bg-mint-hover transition-colors">
                + Add account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsAndPrivacy;
