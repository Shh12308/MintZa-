import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Play,
  Grid,
  Music,
  LogOut,
  Verified,
  Search,
  Settings,
  MapPin,
  Calendar,
  Users,
  Eye,
  ExternalLink,
  Globe,
  Twitter,
  Github,
  Instagram,
  Youtube,
  Mail,
} from "lucide-react";

// ==========================================
// SUB-COMPONENT: Edit Profile Modal
// ==========================================
const EditProfile = ({ isOpen, onClose, profile, onSave }) => {
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [social_twitter, setSocialTwitter] = useState("");
  const [social_github, setSocialGithub] = useState("");
  const [social_instagram, setSocialInstagram] = useState("");

  useEffect(() => {
    if (isOpen && profile) {
      setBio(profile.bio || "");
      setLocation(profile.location || "");
      setWebsite(profile.website || "");
      setSocialTwitter(profile.social_links?.twitter || "");
      setSocialGithub(profile.social_links?.github || "");
      setSocialInstagram(profile.social_links?.instagram || "");
    }
  }, [isOpen, profile]);

  const handleSave = () => {
    onSave({
      bio,
      location,
      website,
      social_links: {
        twitter: social_twitter,
        github: social_github,
        instagram: social_instagram,
      },
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-md text-white shadow-2xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-6 text-white">Edit Profile</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Bio</label>
            <textarea
              className="w-full bg-gray-800 text-white rounded-lg p-3 border border-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition resize-none h-24"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us about yourself..."
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Location</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3 text-gray-500 w-4 h-4" />
              <input
                className="w-full bg-gray-800 text-white rounded-lg pl-10 p-3 border border-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="London, UK"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Website</label>
            <div className="relative">
              <Globe className="absolute left-3 top-3 text-gray-500 w-4 h-4" />
              <input
                className="w-full bg-gray-800 text-white rounded-lg pl-10 p-3 border border-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://yoursite.com"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-gray-800">
            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-3">Social Links</p>
            
            <div className="space-y-3">
              <div className="relative">
                <Twitter className="absolute left-3 top-3 text-gray-500 w-4 h-4" />
                <input
                  className="w-full bg-gray-800 text-white rounded-lg pl-10 p-3 border border-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                  value={social_twitter}
                  onChange={(e) => setSocialTwitter(e.target.value)}
                  placeholder="https://twitter.com/username"
                />
              </div>

              <div className="relative">
                <Github className="absolute left-3 top-3 text-gray-500 w-4 h-4" />
                <input
                  className="w-full bg-gray-800 text-white rounded-lg pl-10 p-3 border border-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                  value={social_github}
                  onChange={(e) => setSocialGithub(e.target.value)}
                  placeholder="https://github.com/username"
                />
              </div>

              <div className="relative">
                <Instagram className="absolute left-3 top-3 text-gray-500 w-4 h-4" />
                <input
                  className="w-full bg-gray-800 text-white rounded-lg pl-10 p-3 border border-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                  value={social_instagram}
                  onChange={(e) => setSocialInstagram(e.target.value)}
                  placeholder="https://instagram.com/username"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-end mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg font-medium transition-all transform active:scale-95"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// SUB-COMPONENT: Stats Bar
// ==========================================
const StatsBar = ({ subscribers, totalViews, videoCount }) => {
  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    return num.toString();
  };

  return (
    <div className="flex items-center gap-6 mt-4">
      <div className="flex items-center gap-2 text-sm">
        <Users size={16} className="text-gray-500" />
        <span className="text-white font-semibold">{formatNumber(subscribers)}</span>
        <span className="text-gray-500">subscribers</span>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <Eye size={16} className="text-gray-500" />
        <span className="text-white font-semibold">{formatNumber(totalViews)}</span>
        <span className="text-gray-500">total views</span>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <Play size={16} className="text-gray-500" />
        <span className="text-white font-semibold">{videoCount}</span>
        <span className="text-gray-500">videos</span>
      </div>
    </div>
  );
};

// ==========================================
// SUB-COMPONENT: Social Links
// ==========================================
const SocialLinks = ({ links }) => {
  if (!links) return null;

  const items = [
    { key: "website", icon: Globe, label: "Website" },
    { key: "twitter", icon: Twitter, label: "Twitter" },
    { key: "github", icon: Github, label: "GitHub" },
    { key: "instagram", icon: Instagram, label: "Instagram" },
    { key: "youtube", icon: Youtube, label: "YouTube" },
    { key: "email", icon: Mail, label: "Email" },
  ];

  const activeLinks = items.filter((item) => links[item.key]);

  if (activeLinks.length === 0) return null;

  return (
    <div className="flex items-center gap-3 mt-3">
      {activeLinks.map((item) => {
        const Icon = item.icon;
        const href = item.key === "email" ? `mailto:${links[item.key]}` : links[item.key];
        return (
          <a
            key={item.key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-blue-400 transition-colors bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-full"
          >
            <Icon size={13} />
            <span className="hidden sm:inline">{item.label}</span>
            <ExternalLink size={10} className="hidden sm:inline" />
          </a>
        );
      })}
    </div>
  );
};

// ==========================================
// SUB-COMPONENT: About Tab
// ==========================================
const AboutTab = ({ profile }) => {
  if (!profile) return null;

  return (
    <div className="max-w-2xl py-8 space-y-8">
      {/* Description */}
      <div>
        <h3 className="text-white font-semibold text-lg mb-2">Description</h3>
        <p className="text-gray-300 leading-relaxed whitespace-pre-line">
          {profile.bio || "No bio yet."}
        </p>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-gray-900/50 border border-white/5 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
            <MapPin size={14} /> Location
          </div>
          <p className="text-white font-medium">{profile.location || "Not set"}</p>
        </div>

        <div className="bg-gray-900/50 border border-white/5 rounded-xl p-4">
          <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
            <Calendar size={14} /> Joined
          </div>
          <p className="text-white font-medium">{profile.joined_date}</p>
        </div>

        {profile.website && (
          <div className="bg-gray-900/50 border border-white/5 rounded-xl p-4">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
              <Globe size={14} /> Website
            </div>
            <a
              href={profile.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 text-sm"
            >
              {profile.website.replace(/^https?:\/\//, "")}
              <ExternalLink size={12} />
            </a>
          </div>
        )}

        {profile.email && (
          <div className="bg-gray-900/50 border border-white/5 rounded-xl p-4">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
              <Mail size={14} /> Contact Email
            </div>
            <a
              href={`mailto:${profile.email}`}
              className="text-blue-400 hover:text-blue-300 font-medium text-sm"
            >
              {profile.email}
            </a>
          </div>
        )}
      </div>

      {/* Social Links */}
      {profile.social_links && Object.values(profile.social_links).some(Boolean) && (
        <div>
          <h3 className="text-white font-semibold text-lg mb-3">Links</h3>
          <div className="flex flex-wrap gap-2">
            <SocialLinks links={profile.social_links} />
          </div>
        </div>
      )}

      {/* Stats Summary */}
      <div className="bg-gradient-to-r from-blue-600/10 to-purple-600/10 border border-blue-500/20 rounded-xl p-6">
        <h3 className="text-white font-semibold text-lg mb-4">Channel Stats</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-white">
              {profile.stats?.subscribers?.toLocaleString() || "0"}
            </p>
            <p className="text-xs text-gray-400 mt-1">Subscribers</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">
              {profile.stats?.totalViews?.toLocaleString() || "0"}
            </p>
            <p className="text-xs text-gray-400 mt-1">Total Views</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">
              {profile.stats?.videoCount || "0"}
            </p>
            <p className="text-xs text-gray-400 mt-1">Videos</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// MOCK DATA: User Profiles Database
// ==========================================
const MOCK_USERS = {
  johndoe: {
    id: 1,
    username: "johndoe",
    displayName: "John Doe",
    bio: "Frontend developer by day, content creator by night. I make videos about web development, React, and JavaScript. New videos every week! 🚀\n\nCurrently building cool stuff at Acme Corp.",
    location: "San Francisco, CA",
    email: "john@johndoe.dev",
    is_verified: true,
    profile_url:
      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    cover_url:
      "https://images.unsplash.com/photo-1574169208501-425992763952?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
    joined_date: "Jan 2022",
    website: "https://johndoe.dev",
    social_links: {
      twitter: "https://twitter.com/johndoe",
      github: "https://github.com/johndoe",
      instagram: "https://instagram.com/johndoe",
      youtube: "https://youtube.com/@johndoe",
    },
    stats: {
      subscribers: 48200,
      totalViews: 1250430,
      videoCount: 87,
    },
  },
  sarahcodes: {
    id: 2,
    username: "sarahcodes",
    displayName: "Sarah Chen",
    bio: "Full-stack engineer 🌸 Open source contributor. I talk about TypeScript, Node.js, and cloud architecture. Let's build something amazing together.",
    location: "New York, NY",
    email: "hello@sarahcodes.io",
    is_verified: true,
    profile_url:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    cover_url:
      "https://images.unsplash.com/photo-1557682250-33bd709cbe85?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
    joined_date: "Mar 2021",
    website: "https://sarahcodes.io",
    social_links: {
      twitter: "https://twitter.com/sarahcodes",
      github: "https://github.com/sarahcodes",
    },
    stats: {
      subscribers: 124500,
      totalViews: 3890000,
      videoCount: 156,
    },
  },
  beatsmaster: {
    id: 3,
    username: "beatsmaster",
    displayName: "Beats Master",
    bio: "🎵 Lo-fi & chill beats producer. Perfect music for coding, studying, and relaxing. Drop a follow if you enjoy the vibes! 🎧",
    location: "Tokyo, Japan",
    is_verified: false,
    profile_url:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    cover_url:
      "https://images.unsplash.com/photo-1511379938547-c1f69419868d?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
    joined_date: "Aug 2023",
    website: "",
    social_links: {
      instagram: "https://instagram.com/beatsmaster",
      youtube: "https://youtube.com/@beatsmaster",
    },
    stats: {
      subscribers: 8900,
      totalViews: 342000,
      videoCount: 42,
    },
  },
  techwithtim: {
    id: 4,
    username: "techwithtim",
    displayName: "Tim Richards",
    bio: "Making tech accessible for everyone. Python tutorials, AI explainers, and career advice for aspiring developers. 5+ years of teaching online.",
    location: "Austin, TX",
    email: "tim@techwithtim.com",
    is_verified: true,
    profile_url:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    cover_url:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
    joined_date: "Nov 2019",
    website: "https://techwithtim.com",
    social_links: {
      twitter: "https://twitter.com/techwithtim",
      github: "https://github.com/techwithtim",
      youtube: "https://youtube.com/@techwithtim",
      email: "tim@techwithtim.com",
    },
    stats: {
      subscribers: 520000,
      totalViews: 28400000,
      videoCount: 410,
    },
  },
};

// ==========================================
// MOCK DATA: Content Per User
// ==========================================
const MOCK_CONTENT = {
  johndoe: {
    videos: [
      {
        id: 101,
        title: "Building a MintZa Clone in React",
        thumbnail_url:
          "https://images.unsplash.com/photo-1633356122102-3fe601e05bd2?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "12:05",
        views: 12543,
        created_at: "2023-10-15",
      },
      {
        id: 102,
        title: "JavaScript Performance Tips",
        thumbnail_url:
          "https://images.unsplash.com/photo-1626785774573-4b799315345d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "08:30",
        views: 8902,
        created_at: "2023-10-10",
      },
      {
        id: 103,
        title: "My Coding Setup Tour 2023",
        thumbnail_url:
          "https://images.unsplash.com/photo-159364263282-4961d6fe7570?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "15:20",
        views: 4500,
        created_at: "2023-09-28",
      },
      {
        id: 104,
        title: "React Server Components Explained",
        thumbnail_url:
          "https://images.unsplash.com/photo-1555066931-4365d14bab8c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "18:42",
        views: 22100,
        created_at: "2023-11-01",
      },
    ],
    shorts: [
      {
        id: 201,
        title: "React Hooks in 60 Seconds",
        thumbnail_url:
          "https://images.unsplash.com/photo-1633356122544-d9b27198c9d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "0:59",
        views: 54000,
        created_at: "2023-10-20",
      },
      {
        id: 202,
        title: "Why you should learn TypeScript",
        thumbnail_url:
          "https://images.unsplash.com/photo-1516117182878-43f2bb91a6aa?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "0:45",
        views: 21000,
        created_at: "2023-10-18",
      },
    ],
    music: [],
  },
  sarahcodes: {
    videos: [
      {
        id: 301,
        title: "TypeScript Generics Deep Dive",
        thumbnail_url:
          "https://images.unsplash.com/photo-1516116216624-53e697fedbea?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "22:10",
        views: 45200,
        created_at: "2023-11-05",
      },
      {
        id: 302,
        title: "Deploying Node.js to AWS Lambda",
        thumbnail_url:
          "https://images.unsplash.com/photo-1451187580459-43490279c0fa?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "16:40",
        views: 31800,
        created_at: "2023-10-25",
      },
      {
        id: 303,
        title: "Building a Real-Time Chat with WebSockets",
        thumbnail_url:
          "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "28:15",
        views: 67500,
        created_at: "2023-09-15",
      },
    ],
    shorts: [
      {
        id: 401,
        title: "VS Code shortcut you didn't know",
        thumbnail_url:
          "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "0:30",
        views: 120000,
        created_at: "2023-11-08",
      },
    ],
    music: [],
  },
  beatsmaster: {
    videos: [],
    shorts: [],
    music: [
      {
        id: 501,
        title: "Lo-Fi Beats to Code To – Vol. 1",
        thumbnail_url:
          "https://images.unsplash.com/photo-1511379938547-c1f69419868d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "3:45:00",
        views: 8900,
        created_at: "2023-10-01",
      },
      {
        id: 502,
        title: "Rainy Day Chill Mix",
        thumbnail_url:
          "https://images.unsplash.com/photo-1507400492013-162706c8c05e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "2:30:00",
        views: 5400,
        created_at: "2023-10-15",
      },
      {
        id: 503,
        title: "Midnight Study Session",
        thumbnail_url:
          "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "4:10:00",
        views: 12300,
        created_at: "2023-11-02",
      },
    ],
  },
  techwithtim: {
    videos: [
      {
        id: 601,
        title: "Python for Beginners – Full Course",
        thumbnail_url:
          "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "4:12:30",
        views: 2400000,
        created_at: "2023-01-15",
      },
      {
        id: 602,
        title: "How I Landed My First Dev Job",
        thumbnail_url:
          "https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "14:55",
        views: 890000,
        created_at: "2023-06-20",
      },
      {
        id: 603,
        title: "AI/ML in 2024 – What You Need to Know",
        thumbnail_url:
          "https://images.unsplash.com/photo-1677442136019-21780ecad995?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "19:30",
        views: 1250000,
        created_at: "2023-11-10",
      },
      {
        id: 604,
        title: "Django REST Framework Tutorial",
        thumbnail_url:
          "https://images.unsplash.com/photo-1629654297299-c8506221ca97?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "45:00",
        views: 560000,
        created_at: "2023-08-05",
      },
    ],
    shorts: [
      {
        id: 701,
        title: "Python one-liners that will blow your mind",
        thumbnail_url:
          "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "0:58",
        views: 890000,
        created_at: "2023-10-30",
      },
      {
        id: 702,
        title: "Stop using print() for debugging",
        thumbnail_url:
          "https://images.unsplash.com/photo-1555099962-4199c345e5dd?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
        duration: "0:45",
        views: 430000,
        created_at: "2023-11-05",
      },
    ],
    music: [],
  },
};

// ==========================================
// MAIN COMPONENT
// ==========================================
export default function ProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();

  // Simulating UserContext locally
  const [currentUser, setCurrentUser] = useState({
    id: 1,
    username: "johndoe",
    token: "mock-token",
  });

  const [profile, setProfile] = useState(null);
  const [videos, setVideos] = useState([]);
  const [shorts, setShorts] = useState([]);
  const [music, setMusic] = useState([]);
  const [activeTab, setActiveTab] = useState("videos");
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // ---------------------------------------------------------
  // LOGIC: Fetch Profile & Content
  // ---------------------------------------------------------
  useEffect(() => {
    const loadData = async () => {
      if (!username) {
        setError("User not found");
        setIsLoading(false);
        return;
      }

      try {
        await new Promise((resolve) => setTimeout(resolve, 600));

        const userProfile = MOCK_USERS[username.toLowerCase()];

        if (!userProfile) {
          setError(`User "@${username}" not found.`);
          setIsLoading(false);
          return;
        }

        setProfile(userProfile);

        const userContent = MOCK_CONTENT[username.toLowerCase()] || {
          videos: [],
          shorts: [],
          music: [],
        };

        setVideos(userContent.videos || []);
        setShorts(userContent.shorts || []);
        setMusic(userContent.music || []);

        // Auto-select first non-empty tab
        if (userContent.videos?.length > 0) setActiveTab("videos");
        else if (userContent.shorts?.length > 0) setActiveTab("shorts");
        else if (userContent.music?.length > 0) setActiveTab("music");
        else setActiveTab("about");

        setIsLoading(false);
      } catch (err) {
        console.error("Failed to load profile:", err);
        setError("Failed to load profile data.");
        setIsLoading(false);
      }
    };

    loadData();
  }, [username]);

  // ---------------------------------------------------------
  // HANDLERS
  // ---------------------------------------------------------
  const handleLogout = () => {
    setCurrentUser(null);
    navigate("/login");
  };

  const handleSaveProfile = (data) => {
    console.log("Updating profile:", data);
    setProfile((prev) => ({ ...prev, ...data }));
  };

  const isOwner = currentUser?.id === profile?.id;
  const activeContent =
    activeTab === "videos"
      ? videos
      : activeTab === "shorts"
      ? shorts
      : activeTab === "music"
      ? music
      : [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
        <p className="text-gray-400 animate-pulse">Loading Profile...</p>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center">
        <div className="text-6xl mb-6">😕</div>
        <p className="text-red-400 text-xl font-bold mb-2">{error}</p>
        <p className="text-gray-500 text-sm mb-6">
          Try one of these profiles:{" "}
          <span className="text-blue-400">
            johndoe, sarahcodes, beatsmaster, techwithtim
          </span>
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => navigate("/")}
            className="px-4 py-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors"
          >
            Go Home
          </button>
          <Link
            to="/profile/johndoe"
            className="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
          >
            View Sample Profile
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      {/* ==========================================
           NAVIGATION HEADER
      ========================================== */}
      <header className="sticky top-0 z-30 bg-[#18181b]/90 backdrop-blur-md border-b border-white/5">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center max-w-7xl">
          <Link
            to="/"
            className="flex items-center gap-2 text-blue-500 font-bold text-xl hover:text-blue-400 transition"
          >
            <span className="text-2xl">🟣</span> MintZa
          </Link>

          <div className="flex items-center gap-4">
            <div className="relative hidden sm:block">
              <input
                type="text"
                placeholder="Search..."
                className="bg-[#27272a] text-white placeholder-white/40 rounded-full pl-4 pr-10 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-64 border border-white/10"
              />
              <Search className="absolute right-3 top-2.5 text-white/40 w-4 h-4" />
            </div>

            {isOwner ? (
              <Link
                to="/studio"
                className="hidden sm:flex items-center gap-2 bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded-full font-medium text-sm transition-colors"
              >
                <Settings size={16} /> Creator Dashboard
              </Link>
            ) : null}

            {currentUser ? (
              <div className="flex items-center gap-2">
                <Link
                  to={`/profile/${currentUser.username}`}
                  className="w-8 h-8 rounded-full overflow-hidden border-2 border-white/20 hover:border-blue-500 transition-colors"
                >
                  <img
                    src={MOCK_USERS[currentUser.username]?.profile_url}
                    alt="You"
                    className="w-full h-full object-cover"
                  />
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/10 transition"
                  title="Logout"
                >
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="text-sm font-medium text-white/80 hover:text-white"
              >
                Log In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ==========================================
           COVER IMAGE & PROFILE INFO
      ========================================== */}
      <div className="relative">
        {/* Cover Image */}
        <div className="h-48 md:h-80 w-full bg-gradient-to-r from-gray-800 to-black overflow-hidden">
          <img
            src={profile.cover_url}
            alt="Cover"
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
        </div>

        <div className="container mx-auto px-4 pb-6">
          <div className="flex flex-col md:flex-row gap-6 items-end md:items-center -mt-16 md:-mt-12 relative z-10">
            {/* Avatar */}
            <div className="w-32 h-32 md:w-40 md:h-40 rounded-full p-1 bg-black border-4 border-[#18181b] shadow-2xl flex-shrink-0">
              <img
                src={profile.profile_url}
                alt={profile.displayName}
                className="w-full h-full rounded-full object-cover"
              />
            </div>

            {/* Info Section */}
            <div className="flex-1 mb-4 md:mb-0 text-center md:text-left mt-4 md:mt-0">
              <h1 className="text-2xl md:text-4xl font-bold text-white flex items-center justify-center md:justify-start gap-3">
                {profile.displayName || profile.username}
                {profile.is_verified && (
                  <Verified
                    className="w-6 h-6 md:w-8 md:h-8 text-blue-400"
                    fill="currentColor"
                  />
                )}
              </h1>

              <div className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-2 md:gap-6 text-sm text-gray-400 mt-1">
                <span className="flex items-center gap-1 text-white">
                  @<span className="text-gray-300">{profile.username}</span>
                </span>
                <span className="hidden md:inline text-gray-600">•</span>
                {profile.location && (
                  <>
                    <span className="flex items-center gap-1">
                      <MapPin size={14} /> {profile.location}
                    </span>
                    <span className="hidden md:inline text-gray-600">•</span>
                  </>
                )}
                <span className="flex items-center gap-1">
                  <Calendar size={14} /> Joined {profile.joined_date}
                </span>
              </div>

              {/* Stats Bar */}
              {profile.stats && (
                <div className="flex justify-center md:justify-start">
                  <StatsBar
                    subscribers={profile.stats.subscribers}
                    totalViews={profile.stats.totalViews}
                    videoCount={profile.stats.videoCount}
                  />
                </div>
              )}

              {profile.bio && (
                <p className="mt-3 text-gray-300 max-w-lg text-center md:text-left leading-relaxed">
                  {profile.bio.split("\n")[0]}
                  {profile.bio.split("\n").length > 1 && (
                    <span className="text-gray-500"> ...</span>
                  )}
                </p>
              )}

              {/* Social Links Inline */}
              <div className="flex justify-center md:justify-start">
                <SocialLinks
                  links={{ ...profile.social_links, website: profile.website }}
                />
              </div>

              <div className="flex items-center justify-center md:justify-start gap-4 mt-5">
                <button className="px-6 py-2 bg-gray-800 hover:bg-gray-700 border border-white/10 rounded-full font-medium transition text-white">
                  Subscribe
                </button>
                {isOwner && (
                  <button
                    onClick={() => setShowEditProfile(true)}
                    className="px-4 py-2 bg-white text-black hover:bg-gray-200 rounded-full font-medium transition flex items-center gap-2"
                  >
                    <Settings size={16} /> Edit Profile
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==========================================
           CONTENT TABS
      ========================================== */}
      <div className="container mx-auto px-4 mt-2">
        <div className="flex gap-6 border-b border-gray-800 overflow-x-auto">
          {["videos", "shorts", "music", "about"].map((tab) => {
            const tabContent =
              tab === "videos"
                ? videos
                : tab === "shorts"
                ? shorts
                : tab === "music"
                ? music
                : [];
            const showBadge = tabContent.length > 0 && tab !== "about";

            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-2 pb-3 px-2 border-b-2 transition-all capitalize text-sm font-medium tracking-wide whitespace-nowrap ${
                  activeTab === tab
                    ? "border-white text-white"
                    : "border-transparent text-gray-500 hover:text-gray-300"
                }`}
              >
                {tab === "videos" && (
                  <Grid
                    size={18}
                    className={activeTab === "videos" ? "text-white" : ""}
                  />
                )}
                {tab === "shorts" && (
                  <Play
                    size={18}
                    className={activeTab === "shorts" ? "text-white" : ""}
                  />
                )}
                {tab === "music" && (
                  <Music
                    size={18}
                    className={activeTab === "music" ? "text-white" : ""}
                  />
                )}
                {tab}
                {showBadge && (
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded-full ${
                      activeTab === tab
                        ? "bg-white/20 text-white"
                        : "bg-white/5 text-gray-500"
                    }`}
                  >
                    {tabContent.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ==========================================
           CONTENT AREA
      ========================================== */}
      <div className="container mx-auto px-4 py-8 pb-20">
        {activeTab === "about" ? (
          <AboutTab profile={profile} />
        ) : activeContent.length === 0 ? (
          <div className="text-center py-20 bg-gray-900/50 rounded-2xl border border-white/5 border-dashed">
            <p className="text-gray-500 text-4xl mb-4">
              {activeTab === "videos" && "🎬"}
              {activeTab === "shorts" && "📱"}
              {activeTab === "music" && "🎵"}
            </p>
            <p className="text-gray-400 text-lg">
              No {activeTab} found yet.
            </p>
            {isOwner && (
              <button className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-full text-sm font-medium transition-colors">
                Upload {activeTab.slice(0, -1)}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
            {activeContent.map((item) => (
              <div
                key={item.id}
                className="group cursor-pointer"
                onClick={() => navigate(`/watch/${item.id}`)}
              >
                {/* Thumbnail Container */}
                <div className="relative aspect-video bg-gray-800 rounded-xl overflow-hidden border border-white/5 group-hover:border-blue-500/50 transition-all duration-300">
                  <img
                    src={item.thumbnail_url}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  {/* Hover Overlay */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Play
                        className="text-white ml-1"
                        size={24}
                        fill="currentColor"
                      />
                    </div>
                  </div>

                  {/* Duration Badge */}
                  <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-sm text-white text-xs font-medium px-1.5 py-0.5 rounded">
                    {item.duration}
                  </div>

                  {/* Views Badge */}
                  <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-xs font-bold px-1.5 py-0.5 rounded">
                    {item.views.toLocaleString()} views
                  </div>
                </div>

                {/* Metadata */}
                <div className="mt-3">
                  <h3 className="text-white font-medium text-base leading-snug line-clamp-2 group-hover:text-blue-400 transition-colors">
                    {item.title}
                  </h3>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-gray-500">
                      {new Date(item.created_at).toLocaleDateString(
                        undefined,
                        { month: "short", day: "numeric" }
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ==========================================
           MODALS
      ========================================== */}
      <EditProfile
        isOpen={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        profile={profile}
        onSave={handleSaveProfile}
      />
    </div>
  );
}
