import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Sun, Moon, Monitor, Palette, Check, X, ChevronRight
} from 'lucide-react';

const SettingsAndPrivacy = () => {
  const navigate = useNavigate();
  
  // --- STATE ---
  
  // Robust initialization with default values to prevent "undefined" errors
  const [userSettings, setUserSettings] = useState({
    username: 'Guest',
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
      privateAccount: false,
      hideViewHistory: false,
    },
    notifications: {
      push: true,
      email: false,
    },
    content: {
      autoplay: true,
      highQuality: true,
      dataSaver: false,
    }
  });

  // --- THEME STATE ---
  const [currentTheme, setCurrentTheme] = useState('dark'); // 'dark' (Mint), 'blue', 'light'
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);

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

  const rowStyle = {
  display: "flex",
  alignItems: "center",
};

  // Apply theme to document root
  const applyTheme = (themeId) => {
    setCurrentTheme(themeId);
    localStorage.setItem('mintza-theme', themeId);
    
    const root = document.documentElement;
    
    // Set data attribute for CSS to override
    // If 'system', we remove attribute and let OS preference dictate default variables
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
      // Mocking API call to ensure app doesn't crash if endpoint doesn't exist
      // Uncomment this for real API integration
      /*
      const response = await axios.get('/api/settings', {
        withCredentials: true
      });
      setUserSettings(response.data);
      */
      setLoading(false);
    } catch (error) {
      console.error('Error fetching settings:', error);
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      // await axios.post('/api/auth/logout', {}, { withCredentials: true });
      // Clear local storage on logout
      localStorage.removeItem('mintza-theme');
      navigate('/login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  // Helper to get theme display info
  const getActiveThemeInfo = () => {
    return themes.find(t => t.id === currentTheme) || themes[1];
  };

  // --- FILTERED SETTINGS DATA ---
  // Using static list instead of complex object map to avoid key lookup errors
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
        { label: 'Private account', route: '/private-account', toggle: userSettings.privacy?.privateAccount },
        { label: 'Profile visibility', route: '/profile-visibility', icon: '👁️', value: userSettings.privacy?.profileVisibility },
        { label: 'Comments', route: '/comments', icon: '💬' },
        { label: 'Mentions & tags', route: '/mentions', icon: '@' },
        { label: 'Direct messages', route: '/direct-messages', icon: '✉️' },
        { label: 'Downloads', route: '/downloads', icon: '⬇️' },
        { label: 'Blocked accounts', route: '/blocked-accounts', icon: '🚫', badge: '12' },
        { label: 'Hidden words', route: '/hidden-words', icon: '🤐' },
        { label: 'View history', route: '/view-history', icon: '👀' },
        { label: 'Download your data', route: '/download-data', icon: '📦' }
      ]
    },
    // PREFERENCES SECTION
    {
      title: 'Preferences',
      items: [
        { label: 'Theme', action: () => setShowThemeModal(true), icon: '🎨', value: getActiveThemeInfo().name },
        { label: 'Push notifications', route: '/push-notifications', icon: '🔔', toggle: userSettings.notifications?.push },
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
    // DISPLAY & ACCESSIBILITY SECTION
    {
      title: 'Display & Accessibility',
      items: [
        { label: 'Text size', route: '/text-size', icon: '🔤', value: 'Medium' },
        { label: 'High contrast', route: '/high-contrast', icon: '◐', toggle: userSettings.accessibility?.highContrast },
        { label: 'Reduce motion', route: '/reduce-motion', icon: '🎬', toggle: userSettings.accessibility?.reduceMotion },
        { label: 'Screen reader', route: '/screen-reader', icon: '🔊', toggle: userSettings.accessibility?.screenReader },
        { label: 'Captions', route: '/captions', icon: 'CC', toggle: userSettings.accessibility?.subtitles },
        { label: 'Autoplay', route: '/autoplay', icon: '▶️', toggle: userSettings.content?.autoplay },
        { label: 'Data saver', route: '/data-saver', icon: '💾', toggle: userSettings.content?.dataSaver },
        { label: 'Video quality', route: '/video-quality', icon: '🎥', value: 'Auto' },
        { label: 'Clear cache', route: '/clear-cache', icon: '🗑️' },
        { label: 'Free up space', route: '/free-up-space', icon: '📱', value: '2.3 GB used' }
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
        { label: 'Privacy Policy', route: '/privacy-policy', icon: '🔒' },
        { label: 'Cookie Policy', route: '/cookie-policy', icon: '🍪' },
        { label: 'Copyright Policy', route: '/copyright', icon: '©️' },
        { label: 'Licenses', route: '/licenses', icon: '📜' },
        { label: 'About MintZa', route: '/about', icon: 'ℹ️' },
        { label: 'Careers', route: '/careers', icon: '💼' },
        { label: 'Newsroom', route: '/newsroom', icon: '📰' },
        { label: 'Brand Resources', route: '/brand-resources', icon: '🎯' },
        { label: 'Advertisers', route: '/advertisers', icon: '📊' },
        { label: 'Developers', route: '/developers', icon: '👨‍💻' },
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
      <div className="flex justify-center items-center h-screen" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2" style={{ borderColor: 'var(--accent-color)', borderTopColor: 'transparent' }}></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', maxWidth: '500px', margin: '0 auto', width: '100%' }}>
      
      {/* Header with MintZa Branding */}
      <div className="flex items-center justify-between px-4 py-4" style={{ borderBottom: '1px solid var(--border-color)', height: 'var(--header-height)' }}>
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-gradient)' }}>
            <span className="text-white font-bold text-lg">M</span>
          </div>
          <span className="text-lg font-semibold">Settings</span>
        </div>
        <div className="flex items-center space-x-3">
          <button onClick={() => navigate('/qr-code')} style={{ background: 'none', border: 'none', fontSize: '20px', color: 'var(--text-secondary)', cursor: 'pointer' }}>📲</button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-4 py-3" style={{ borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            placeholder="Search settings"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%', 
              padding: '12px 12px 12px 40px',
              backgroundColor: 'var(--bg-element)', 
              color: 'var(--text-primary)', 
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-full)',
              outline: 'none',
              fontSize: '16px'
            }}
          />
          <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>🔍</span>
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>✕</button>
          )}
        </div>
      </div>

      {/* User Profile Summary */}
      <div className="px-4 py-3 flex items-center space-x-3" style={{ borderBottom: '1px solid var(--border-color)' }}>
        <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: 'var(--accent-gradient)' }}>
          {userSettings.profileImage ? (
            <img src={userSettings.profileImage} alt="Profile" className="w-full h-full rounded-full object-cover" />
          ) : (
            <span className="text-xl font-bold" style={{ color: 'var(--bg-primary)' }}>
              {userSettings.username ? userSettings.username[0].toUpperCase() : 'U'}
            </span>
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center space-x-2">
            <span className="font-semibold">{userSettings.username || 'Username'}</span>
            {userSettings.verified && <span className="text-primary" style={{ color: 'var(--accent-color)', fontSize: '12px' }}>✓</span>}
          </div>
          <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{userSettings.email || 'email@example.com'}</span>
        </div>
        <button onClick={() => navigate('/manage-account')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>›</button>
      </div>

      {/* Scrollable Content */}
      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: '80px' }}>
        {filteredSections.map((section, sectionIndex) => (
          <div key={sectionIndex}>
            <div className="text-xs font-bold" style={{ padding: '12px 16px 8px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{section.title}</div>
            {section.items.map((item, itemIndex) => (
              <div
                key={itemIndex}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '16px',
                  borderBottom: '1px solid var(--border-color)',
                  cursor: 'pointer',
                  transition: 'background var(--transition-fast)'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-hover)'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                onClick={() => item.route ? navigate(item.route) : item.action && item.action()}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                  <span style={{ fontSize: '20px' }}>{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {item.badge && (
                    <span className="text-sm" style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-tertiary)', padding: '2px 8px', borderRadius: '4px' }}>
                      {item.badge}
                    </span>
                  )}
                  {item.value && (
                    <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                      {item.value}
                    </span>
                  )}
                  {item.toggle !== undefined && (
                    <div style={{ position: 'relative', width: '40px', height: '22px' }}>
                       <input
                        type="checkbox"
                        checked={item.toggle}
                        className="sr-only"
                        onChange={(e) => { e.stopPropagation(); /* Handle toggle logic here */ }}
                      />
                      <div style={{
                        width: '100%', height: '100%',
                        backgroundColor: item.toggle ? 'var(--accent-color)' : 'var(--bg-hover)',
                        borderRadius: '9999px',
                        position: 'relative',
                        transition: 'background-color 0.2s'
                      }}>
                        <div style={{
                          width: '16px', height: '16px', backgroundColor: 'white',
                          borderRadius: '50%', position: 'absolute', top: '3px',
                          transform: item.toggle ? 'translateX(18px)' : 'translateX(3px)',
                          transition: 'transform 0.2s'
                        }}></div>
                      </div>
                    </div>
                  )}
                  {item.route && !item.toggle && <ChevronRight size={18} style={{ color: 'var(--text-muted)' }} />}
                </div>
              </div>
            ))}
          </div>
        ))}

        {/* LOGOUT SECTION */}
        <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', padding: '0 16px' }}>
          <div onClick={handleLogout} style={{ ...rowStyle, color: 'var(--danger-color)', marginBottom: '12px' }}>
            <span>Log out</span>
          </div>
          <div onClick={() => navigate('/deactivate')} style={{ ...rowStyle, color: 'var(--text-secondary)' }}>
            <span>Deactivate or delete account</span>
          </div>
        </div>

        {/* App Version */}
        <div className="text-center py-6 text-sm" style={{ padding: '24px 16px', color: 'var(--text-muted)' }}>
          <div>MintZa Version 1.0.0</div>
          <div>© 2024 MintZa Inc.</div>
          <div className="mt-2 text-xs">🌿 Fresh content, fresh vibes</div>
        </div>
      </div>

      {/* THEME SELECTION MODAL */}
      {showThemeModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div style={{ backgroundColor: 'var(--bg-tertiary)', width: '100%', maxWidth: '400px', borderRadius: 'var(--radius-2xl)', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 className="text-xl font-bold">Select Theme</h3>
              <button onClick={() => setShowThemeModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '8px' }}>
                <X size={24} />
              </button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              {themes.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => {
                    applyTheme(theme.id);
                    setShowThemeModal(false);
                  }}
                  style={{
                    position: 'relative', padding: '16px', borderRadius: 'var(--radius-xl)',
                    border: `2px solid ${currentTheme === theme.id ? 'var(--accent-color)' : 'transparent'}`,
                    background: 'var(--bg-element)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px',
                    transition: 'all 0.2s',
                    cursor: 'pointer'
                  }}
                >
                  {/* Color Preview */}
                  <div 
                    style={{ 
                      width: '40px', height: '40px', borderRadius: '50%', 
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: theme.color.includes('gradient') ? theme.color : theme.color,
                      color: theme.textColor
                    }}
                  >
                    {theme.icon}
                  </div>
                  
                  {/* Theme Name */}
                  <span style={{ fontSize: '14px', fontWeight: '500' }}>{theme.name}</span>

                  {/* Checkmark for active */}
                  {currentTheme === theme.id && (
                    <div style={{ position: 'absolute', top: '8px', right: '8px', color: 'var(--accent-color)' }}>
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
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div style={{ backgroundColor: 'var(--bg-tertiary)', width: '100%', maxWidth: '400px', borderRadius: 'var(--radius-2xl)', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 className="text-lg font-semibold">Switch account</h3>
              <button onClick={() => setShowAccountSwitcher(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)' }}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-lg)' }}>
                <div style={{ width: '40px', height: '40px', background: 'var(--accent-gradient)', borderRadius: '50%' }}></div>
                <div>
                  <div style={{ fontWeight: '600' }}>secondary_user</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>secondary@example.com</div>
                </div>
              </div>
              <button style={{ width: '100%', padding: '12px', border: '1px solid var(--accent-color)', borderRadius: 'var(--radius-lg)', color: 'var(--accent-color)', background: 'transparent', fontSize: '15px', fontWeight: '600', cursor: 'pointer' }}>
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
