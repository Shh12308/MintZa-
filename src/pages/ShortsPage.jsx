import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { 
  Heart, MessageCircle, Share2, Video, Music, X, Send, 
  Heart, MessageCircle, Share2, Music, X, Send, 
  Smile, UserPlus, Play, Pause, Volume2, VolumeX, 
  MoreVertical, ChevronLeft, Loader2
  MoreVertical, ChevronLeft, Loader2, Video
} from "lucide-react";


// --- CONFIGURATION ---
const API_BASE = process.env.REACT_APP_API_URL || "https://quick-production-b60d.up.railway.app";

// --- AUTH HELPER ---
const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// ============================================
// --- MOCK DATA ---
// ============================================

const MOCK_USERS = [
  {
    id: "user_001",
    username: "alex_creates",
    profile_url: "https://i.pravatar.cc/150?img=1",
    bio: "Digital artist & creator ✨",
    followers: 245000,
    following: 892,
    likes: 1200000,
    isFollowing: false,
  },
  {
    id: "user_002",
    username: "dance_queen_sarah",
    profile_url: "https://i.pravatar.cc/150?img=5",
    bio: "💃 Professional dancer | NYC",
    followers: 1800000,
    following: 234,
    likes: 45000000,
    isFollowing: true,
  },
  {
    id: "user_003",
    username: "chef_marco",
    profile_url: "https://i.pravatar.cc/150?img=11",
    bio: "Italian chef 🍝 Recipes that slap",
    followers: 950000,
    following: 445,
    likes: 8700000,
    isFollowing: false,
  },
  {
    id: "user_004",
    username: "comedy_jake",
    profile_url: "https://i.pravatar.cc/150?img=12",
    bio: "Making you laugh daily 😂",
    followers: 3200000,
    following: 156,
    likes: 89000000,
    isFollowing: true,
  },
  {
    id: "user_005",
    username: "nature_luna",
    profile_url: "https://i.pravatar.cc/150?img=9",
    bio: "🌿 Exploring the world one trail at a time",
    followers: 670000,
    following: 312,
    likes: 5600000,
    isFollowing: false,
  },
  {
    id: "user_006",
    username: "tech_maya",
    profile_url: "https://i.pravatar.cc/150?img=23",
    bio: "💻 Tech reviews & coding tips",
    followers: 1100000,
    following: 178,
    likes: 15000000,
    isFollowing: false,
  },
  {
    id: "user_007",
    username: "fitness_king",
    profile_url: "https://i.pravatar.cc/150?img=53",
    bio: "💪 Transform your body, transform your life",
    followers: 2100000,
    following: 99,
    likes: 32000000,
    isFollowing: true,
  },
  {
    id: "user_008",
    username: "artful_emma",
    profile_url: "https://i.pravatar.cc/150?img=25",
    bio: "🎨 Oil paintings & sketches",
    followers: 430000,
    following: 567,
    likes: 3200000,
    isFollowing: false,
  },
];

const MOCK_VIDEOS = [
  {
    id: "vid_001",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    thumbnail_url: "https://picsum.photos/seed/short1/400/700",
    user_id: "user_001",
    username: "alex_creates",
    profile_url: "https://i.pravatar.cc/150?img=1",
    description: "Wait for the ending... this took me 3 days to create! 🤯 #art #digital #satisfying",
    likes: 45200,
    comments_count: 892,
    shares: 1203,
    views: 1200000,
    duration: "0:15",
    userReaction: null,
    sound_name: "Original Sound - alex_creates",
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: "vid_002",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    thumbnail_url: "https://picsum.photos/seed/short2/400/700",
    user_id: "user_002",
    username: "dance_queen_sarah",
    profile_url: "https://i.pravatar.cc/150?img=5",
    description: "New choreography just dropped 💃🔥 Who can learn this in a day? #dance #challenge #trending",
    likes: 234000,
    comments_count: 4521,
    shares: 8932,
    views: 8500000,
    duration: "0:15",
    userReaction: "like",
    sound_name: "Espresso - Sabrina Carpenter",
    created_at: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: "vid_003",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    thumbnail_url: "https://picsum.photos/seed/short3/400/700",
    user_id: "user_003",
    username: "chef_marco",
    profile_url: "https://i.pravatar.cc/150?img=11",
    description: "The secret to perfect pasta that restaurants don't want you to know 🍝😂 #cooking #italian #recipe",
    likes: 89400,
    comments_count: 2341,
    shares: 5621,
    views: 3400000,
    duration: "0:60",
    userReaction: null,
    sound_name: "Original Sound - chef_marco",
    created_at: new Date(Date.now() - 14400000).toISOString(),
  },
  {
    id: "vid_004",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    thumbnail_url: "https://picsum.photos/seed/short4/400/700",
    user_id: "user_004",
    username: "comedy_jake",
    profile_url: "https://i.pravatar.cc/150?img=12",
    description: "POV: When your mom calls you by your full name 😂💀 #comedy #relatable #funny",
    likes: 567000,
    comments_count: 12400,
    shares: 23400,
    views: 15000000,
    duration: "0:30",
    userReaction: null,
    sound_name: "Oh No - Kreepa",
    created_at: new Date(Date.now() - 28800000).toISOString(),
  },
  {
    id: "vid_005",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    thumbnail_url: "https://picsum.photos/seed/short5/400/700",
    user_id: "user_005",
    username: "nature_luna",
    profile_url: "https://i.pravatar.cc/150?img=9",
    description: "Sunrise at 14,000ft 🌄 No filter needed. This is why I hike 🥾 #nature #hiking #beautiful #sunset",
    likes: 178000,
    comments_count: 3210,
    shares: 9870,
    views: 6700000,
    duration: "0:45",
    userReaction: "like",
    sound_name: "Aesthetic - Tollan Kim",
    created_at: new Date(Date.now() - 43200000).toISOString(),
  },
  {
    id: "vid_006",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    thumbnail_url: "https://picsum.photos/seed/short6/400/700",
    user_id: "user_006",
    username: "tech_maya",
    profile_url: "https://i.pravatar.cc/150?img=23",
    description: "This AI tool just changed my entire workflow 🤯🤖 Save this for later! #tech #AI #productivity #coding",
    likes: 345000,
    comments_count: 6780,
    shares: 15600,
    views: 9800000,
    duration: "0:60",
    userReaction: null,
    sound_name: "Original Sound - tech_maya",
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: "vid_007",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    thumbnail_url: "https://picsum.photos/seed/short7/400/700",
    user_id: "user_007",
    username: "fitness_king",
    profile_url: "https://i.pravatar.cc/150?img=53",
    description: "30 day transformation results 💪🔥 Workout linked in bio! #fitness #gym #transformation #motivation",
    likes: 890000,
    comments_count: 18900,
    shares: 34500,
    views: 25000000,
    duration: "0:45",
    userReaction: null,
    sound_name: "Eye of the Tiger - Survivor",
    created_at: new Date(Date.now() - 172800000).toISOString(),
  },
  {
    id: "vid_008",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    thumbnail_url: "https://picsum.photos/seed/short8/400/700",
    user_id: "user_008",
    username: "artful_emma",
    profile_url: "https://i.pravatar.cc/150?img=25",
    description: "Painting the ocean at midnight 🌊🎨 Time-lapse of 6 hours in 30 seconds #art #painting #satisfying",
    likes: 56700,
    comments_count: 1230,
    shares: 3450,
    views: 2100000,
    duration: "0:30",
    userReaction: null,
    sound_name: "Claire de Lune - Debussy",
    created_at: new Date(Date.now() - 259200000).toISOString(),
  },
  {
    id: "vid_009",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    thumbnail_url: "https://picsum.photos/seed/short9/400/700",
    user_id: "user_002",
    username: "dance_queen_sarah",
    profile_url: "https://i.pravatar.cc/150?img=5",
    description: "Teaching my grandma TikTok dances 😂 granny got moves! #family #dance #funny #grandma",
    likes: 1200000,
    comments_count: 45000,
    shares: 89000,
    views: 45000000,
    duration: "0:30",
    userReaction: "like",
    sound_name: "Put Your Records On - Corinne Bailey Rae",
    created_at: new Date(Date.now() - 345600000).toISOString(),
  },
  {
    id: "vid_010",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    thumbnail_url: "https://picsum.photos/seed/short10/400/700",
    user_id: "user_004",
    username: "comedy_jake",
    profile_url: "https://i.pravatar.cc/150?img=12",
    description: "Types of students during online class 💀 which one are you? #comedy #school #relatable #online",
    likes: 678000,
    comments_count: 23400,
    shares: 45600,
    views: 18000000,
    duration: "0:45",
    userReaction: null,
    sound_name: "Funny Background - Cocomelon",
    created_at: new Date(Date.now() - 432000000).toISOString(),
  },
  {
    id: "vid_011",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    thumbnail_url: "https://picsum.photos/seed/short11/400/700",
    user_id: "user_005",
    username: "nature_luna",
    profile_url: "https://i.pravatar.cc/150?img=9",
    description: "Found this hidden waterfall after 4 hours of hiking 🏞️ Worth every step! #waterfall #hiking #adventure",
    likes: 234000,
    comments_count: 4560,
    shares: 12300,
    views: 8900000,
    duration: "0:15",
    userReaction: null,
    sound_name: "Adventure - A Himitsu",
    created_at: new Date(Date.now() - 518400000).toISOString(),
  },
  {
    id: "vid_012",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    thumbnail_url: "https://picsum.photos/seed/short12/400/700",
    user_id: "user_003",
    username: "chef_marco",
    profile_url: "https://i.pravatar.cc/150?img=11",
    description: "Making Gordon Ramsay's beef wellington 🥩 The stress is REAL #cooking #masterchef #foodie",
    likes: 145000,
    comments_count: 3450,
    shares: 7800,
    views: 5600000,
    duration: "0:60",
    userReaction: null,
    sound_name: "Original Sound - chef_marco",
    created_at: new Date(Date.now() - 604800000).toISOString(),
  },
];

const MOCK_COMMENTS = {
  vid_001: [
    {
      id: "cmt_001",
      video_id: "vid_001",
      user_id: "user_005",
      username: "nature_luna",
      profile_url: "https://i.pravatar.cc/150?img=9",
      content: "This is absolutely incredible!! The detail is insane 🤯",
      likes: 342,
      created_at: new Date(Date.now() - 1800000).toISOString(),
      replies: [
        {
          id: "rep_001",
          comment_id: "cmt_001",
          user_id: "user_001",
          username: "alex_creates",
          profile_url: "https://i.pravatar.cc/150?img=1",
          content: "Thank you so much! Took forever but worth it 💙",
          likes: 89,
          created_at: new Date(Date.now() - 1500000).toISOString(),
        },
        {
          id: "rep_002",
          comment_id: "cmt_001",
          user_id: "user_006",
          username: "tech_maya",
          profile_url: "https://i.pravatar.cc/150?img=23",
          content: "What software do you use?? Need to know!",
          likes: 23,
          created_at: new Date(Date.now() - 1200000).toISOString(),
        },
      ],
    },
    {
      id: "cmt_002",
      video_id: "vid_001",
      user_id: "user_007",
      username: "fitness_king",
      profile_url: "https://i.pravatar.cc/150?img=53",
      content: "The patience you must have 😩 I can't even sit still for 5 minutes",
      likes: 156,
      created_at: new Date(Date.now() - 2400000).toISOString(),
      replies: [],
    },
    {
      id: "cmt_003",
      video_id: "vid_001",
      user_id: "user_004",
      username: "comedy_jake",
      profile_url: "https://i.pravatar.cc/150?img=12",
      content: "Bro I tried this and it looks like a toddler drew it 😂",
      likes: 567,
      created_at: new Date(Date.now() - 3000000).toISOString(),
      replies: [
        {
          id: "rep_003",
          comment_id: "cmt_003",
          user_id: "user_001",
          username: "alex_creates",
          profile_url: "https://i.pravatar.cc/150?img=1",
          content: "lmaooo practice makes perfect! 🤣",
          likes: 234,
          created_at: new Date(Date.now() - 2700000).toISOString(),
        },
      ],
    },
    {
      id: "cmt_004",
      video_id: "vid_001",
      user_id: "user_002",
      username: "dance_queen_sarah",
      profile_url: "https://i.pravatar.cc/150?img=5",
      content: "Can you do a tutorial please!! 🙏🙏",
      likes: 890,
      created_at: new Date(Date.now() - 3600000).toISOString(),
      replies: [
        {
          id: "rep_004",
          comment_id: "cmt_004",
          user_id: "user_001",
          username: "alex_creates",
          profile_url: "https://i.pravatar.cc/150?img=1",
          content: "Working on it! Should be up next week ✨",
          likes: 445,
          created_at: new Date(Date.now() - 3300000).toISOString(),
        },
        {
          id: "rep_005",
          comment_id: "cmt_004",
          user_id: "user_008",
          username: "artful_emma",
          profile_url: "https://i.pravatar.cc/150?img=25",
          content: "Yes!! We need this!!",
          likes: 67,
          created_at: new Date(Date.now() - 3000000).toISOString(),
        },
      ],
    },
    {
      id: "cmt_005",
      video_id: "vid_001",
      user_id: "user_003",
      username: "chef_marco",
      profile_url: "https://i.pravatar.cc/150?img=11",
      content: "I wish I had this talent 😩 beautiful work",
      likes: 45,
      created_at: new Date(Date.now() - 4200000).toISOString(),
      replies: [],
    },
    {
      id: "cmt_006",
      video_id: "vid_001",
      user_id: "user_008",
      username: "artful_emma",
      profile_url: "https://i.pravatar.cc/150?img=25",
      content: "Fellow artist here 👋 the layering technique you used at 0:08 is genius!",
      likes: 234,
      created_at: new Date(Date.now() - 4800000).toISOString(),
      replies: [
        {
          id: "rep_006",
          comment_id: "cmt_006",
          user_id: "user_001",
          username: "alex_creates",
          profile_url: "https://i.pravatar.cc/150?img=1",
          content: "Thanks! I learned it from watching your videos actually 🙌",
          likes: 178,
          created_at: new Date(Date.now() - 4500000).toISOString(),
        },
      ],
    },
  ],
  vid_002: [
    {
      id: "cmt_101",
      video_id: "vid_002",
      user_id: "user_001",
      username: "alex_creates",
      profile_url: "https://i.pravatar.cc/150?img=1",
      content: "Okay this is FIRE 🔥🔥🔥",
      likes: 1234,
      created_at: new Date(Date.now() - 3600000).toISOString(),
      replies: [
        {
          id: "rep_101",
          comment_id: "cmt_101",
          user_id: "user_002",
          username: "dance_queen_sarah",
          profile_url: "https://i.pravatar.cc/150?img=5",
          content: "Thank you!! Took me 200 takes 😅",
          likes: 567,
          created_at: new Date(Date.now() - 3000000).toISOString(),
        },
      ],
    },
    {
      id: "cmt_102",
      video_id: "vid_002",
      user_id: "user_004",
      username: "comedy_jake",
      profile_url: "https://i.pravatar.cc/150?img=12",
      content: "I tried this and pulled every muscle in my body 💀",
      likes: 3456,
      created_at: new Date(Date.now() - 5400000).toISOString(),
      replies: [
        {
          id: "rep_102",
          comment_id: "cmt_102",
          user_id: "user_002",
          username: "dance_queen_sarah",
          profile_url: "https://i.pravatar.cc/150?img=5",
          content: "lmaooo please don't hurt yourself 😂😂",
          likes: 890,
          created_at: new Date(Date.now() - 4800000).toISOString(),
        },
        {
          id: "rep_103",
          comment_id: "cmt_102",
          user_id: "user_007",
          username: "fitness_king",
          profile_url: "https://i.pravatar.cc/150?img=53",
          content: "Stretch first people!! 🙏",
          likes: 234,
          created_at: new Date(Date.now() - 4200000).toISOString(),
        },
      ],
    },
    {
      id: "cmt_103",
      video_id: "vid_002",
      user_id: "user_006",
      username: "tech_maya",
      profile_url: "https://i.pravatar.cc/150?img=23",
      content: "The transitions are so smooth! How do you do it?",
      likes: 567,
      created_at: new Date(Date.now() - 7200000).toISOString(),
      replies: [],
    },
    {
      id: "cmt_104",
      video_id: "vid_002",
      user_id: "user_005",
      username: "nature_luna",
      profile_url: "https://i.pravatar.cc/150?img=9",
      content: "Learned this in one day!! Well... kind of 😂",
      likes: 890,
      created_at: new Date(Date.now() - 9000000).toISOString(),
      replies: [],
    },
    {
      id: "cmt_105",
      video_id: "vid_002",
      user_id: "user_003",
      username: "chef_marco",
      profile_url: "https://i.pravatar.cc/150?img=11",
      content: "My daughter won't stop replaying this help 😩",
      likes: 456,
      created_at: new Date(Date.now() - 10800000).toISOString(),
      replies: [
        {
          id: "rep_104",
          comment_id: "cmt_105",
          user_id: "user_002",
          username: "dance_queen_sarah",
          profile_url: "https://i.pravatar.cc/150?img=5",
          content: "That's the best compliment! Tell her she's amazing 💕",
          likes: 123,
          created_at: new Date(Date.now() - 10200000).toISOString(),
        },
      ],
    },
  ],
  vid_003: [
    {
      id: "cmt_201",
      video_id: "vid_003",
      user_id: "user_002",
      username: "dance_queen_sarah",
      profile_url: "https://i.pravatar.cc/150?img=5",
      content: "MAKING THIS TONIGHT 🍝",
      likes: 2345,
      created_at: new Date(Date.now() - 7200000).toISOString(),
      replies: [],
    },
    {
      id: "cmt_202",
      video_id: "vid_003",
      user_id: "user_007",
      username: "fitness_king",
      profile_url: "https://i.pravatar.cc/150?img=53",
      content: "Is this macro friendly? 🤔",
      likes: 567,
      created_at: new Date(Date.now() - 9000000).toISOString(),
      replies: [
        {
          id: "rep_201",
          comment_id: "cmt_202",
          user_id: "user_003",
          username: "chef_marco",
          profile_url: "https://i.pravatar.cc/150?img=11",
          content: "Use whole wheat pasta and less oil! Still tastes amazing 💪",
          likes: 345,
          created_at: new Date(Date.now() - 8400000).toISOString(),
        },
      ],
    },
    {
      id: "cmt_203",
      video_id: "vid_003",
      user_id: "user_001",
      username: "alex_creates",
      profile_url: "https://i.pravatar.cc/150?img=1",
      content: "Italian nonna approved? 👀",
      likes: 890,
      created_at: new Date(Date.now() - 10800000).toISOString(),
      replies: [
        {
          id: "rep_202",
          comment_id: "cmt_203",
          user_id: "user_003",
          username: "chef_marco",
          profile_url: "https://i.pravatar.cc/150?img=11",
          content: "My nonna would disown me for sharing this 😂🤫",
          likes: 1234,
          created_at: new Date(Date.now() - 10200000).toISOString(),
        },
      ],
    },
  ],
  vid_004: [
    {
      id: "cmt_301",
      video_id: "vid_004",
      user_id: "user_001",
      username: "alex_creates",
      profile_url: "https://i.pravatar.cc/150?img=1",
      content: "THIS IS TOO ACCURATE 💀💀💀",
      likes: 5678,
      created_at: new Date(Date.now() - 14400000).toISOString(),
      replies: [],
    },
    {
      id: "cmt_302",
      video_id: "vid_004",
      user_id: "user_005",
      username: "nature_luna",
      profile_url: "https://i.pravatar.cc/150?img=9",
      content: "My name is Jonathan and I felt that 😂",
      likes: 3456,
      created_at: new Date(Date.now() - 18000000).toISOString(),
      replies: [
        {
          id: "rep_301",
          comment_id: "cmt_302",
          user_id: "user_004",
          username: "comedy_jake",
          profile_url: "https://i.pravatar.cc/150?img=12",
          content: "Jonathan I'm so sorry for the trauma 😂",
          likes: 2345,
          created_at: new Date(Date.now() - 17400000).toISOString(),
        },
      ],
    },
    {
      id: "cmt_303",
      video_id: "vid_004",
      user_id: "user_006",
      username: "tech_maya",
      profile_url: "https://i.pravatar.cc/150?img=23",
      content: "I literally screamed when the mom voice came in 😭",
      likes: 2345,
      created_at: new Date(Date.now() - 21600000).toISOString(),
      replies: [],
    },
  ],
  vid_005: [
    {
      id: "cmt_401",
      video_id: "vid_005",
      user_id: "user_001",
      username: "alex_creates",
      profile_url: "https://i.pravatar.cc/150?img=1",
      content: "Where is this?! Need to add to my bucket list 🗺️",
      likes: 1234,
      created_at: new Date(Date.now() - 28800000).toISOString(),
      replies: [
        {
          id: "rep_401",
          comment_id: "cmt_401",
          user_id: "user_005",
          username: "nature_luna",
          profile_url: "https://i.pravatar.cc/150?img=9",
          content: "Rocky Mountain National Park! Best sunrise spot ever 🌄",
          likes: 567,
          created_at: new Date(Date.now() - 28200000).toISOString(),
        },
      ],
    },
    {
      id: "cmt_402",
      video_id: "vid_005",
      user_id: "user_008",
      username: "artful_emma",
      profile_url: "https://i.pravatar.cc/150?img=25",
      content: "I want to paint this!! Do you mind if I use this as reference?",
      likes: 345,
      created_at: new Date(Date.now() - 32400000).toISOString(),
      replies: [
        {
          id: "rep_402",
          comment_id: "cmt_402",
          user_id: "user_005",
          username: "nature_luna",
          profile_url: "https://i.pravatar.cc/150?img=9",
          content: "Of course! Would love to see the result! 🎨",
          likes: 123,
          created_at: new Date(Date.now() - 31800000).toISOString(),
        },
      ],
    },
  ],
};

const MOCK_TRENDING_MUSIC = [
  {
    id: "music_001",
    title: "Espresso",
    artist: "Sabrina Carpenter",
    cover_url: "https://picsum.photos/seed/music1/150/266",
    uses: 2400000,
  },
  {
    id: "music_002",
    title: "Not Like Us",
    artist: "Kendrick Lamar",
    cover_url: "https://picsum.photos/seed/music2/150/266",
    uses: 1800000,
  },
  {
    id: "music_003",
    title: "Beautiful Things",
    artist: "Benson Boone",
    cover_url: "https://picsum.photos/seed/music3/150/266",
    uses: 1500000,
  },
  {
    id: "music_004",
    title: "Lunch",
    artist: "Billie Eilish",
    cover_url: "https://picsum.photos/seed/music4/150/266",
    uses: 1200000,
  },
  {
    id: "music_005",
    title: "Snooze",
    artist: "SZA",
    cover_url: "https://picsum.photos/seed/music5/150/266",
    uses: 980000,
  },
  {
    id: "music_006",
    title: "Paint The Town Red",
    artist: "Doja Cat",
    cover_url: "https://picsum.photos/seed/music6/150/266",
    uses: 870000,
  },
  {
    id: "music_007",
    title: "Greedy",
    artist: "Tate McRae",
    cover_url: "https://picsum.photos/seed/music7/150/266",
    uses: 750000,
  },
  {
    id: "music_008",
    title: "Carnival",
    artist: "Kanye West",
    cover_url: "https://picsum.photos/seed/music8/150/266",
    uses: 680000,
  },
];

// ============================================
// --- MAIN COMPONENT ---
// ============================================

export default function ShortsPage() {
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [selectedVideoId, setSelectedVideoId] = useState(null);
  const [viewingProfile, setViewingProfile] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const [heartPosition, setHeartPosition] = useState({ x: 0, y: 0 });
  const [translateY, setTranslateY] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState(null);

  const videoRefs = useRef([]);
  const containerRef = useRef(null);
  const touchStartRef = useRef(null);
  const touchCurrentRef = useRef(null);
  const lastTapRef = useRef(0);
  const wheelTimerRef = useRef(null);

  // --- DATA FETCHING (with mock fallback) ---
  const fetchVideos = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/videos/recommended`, { 
        headers: getAuthHeaders(),
        timeout: 5000,
      });
      
      if (res.data && res.data.videos && res.data.videos.length > 0) {
        setVideos(res.data.videos);
      } else {
        setVideos(MOCK_VIDEOS);
      }
    } catch (err) {
      console.log("Using mock videos data");
      setVideos(MOCK_VIDEOS);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchComments = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/api/videos/${videoId}/comments`, {
        headers: getAuthHeaders(),
        params: { limit: 20, sort: 'newest' },
        timeout: 5000,
      });
      
      if (res.data && res.data.comments && res.data.comments.length > 0) {
        setComments(res.data.comments);
      } else {
        setComments(MOCK_COMMENTS[videoId] || []);
      }
    } catch (err) {
      setComments(MOCK_COMMENTS[videoId] || []);
    }
  };

  const fetchUserProfile = async (userId) => {
    try {
      const res = await axios.get(`${API_BASE}/api/users/${userId}`, {
        headers: getAuthHeaders(),
        timeout: 5000,
      });
      if (res.data) {
        setViewingProfile(res.data);
        return;
      }
    } catch (err) {
      // Fall through to mock
    }
    
    const mockUser = MOCK_USERS.find(u => u.id === userId);
    if (mockUser) {
      setViewingProfile(mockUser);
    } else {
      const videoUser = videos.find(v => v.user_id === userId);
      if (videoUser) {
        setViewingProfile({
          id: videoUser.user_id,
          username: videoUser.username,
          profile_url: videoUser.profile_url,
          followers: Math.floor(Math.random() * 1000000),
          following: Math.floor(Math.random() * 500),
          likes: Math.floor(Math.random() * 10000000),
          isFollowing: false,
        });
      }
    }
  };

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  // --- VIDEO PLAYBACK ---
  const playVideoAtIndex = useCallback((index) => {
    videoRefs.current.forEach((video, i) => {
      if (video) {
        if (i !== index) {
          video.pause();
          video.currentTime = 0;
        }
      }
    });
    
    const targetVideo = videoRefs.current[index];
    if (targetVideo) {
      targetVideo.play().catch(() => {});
      setIsPaused(false);
    }
  }, []);

  useEffect(() => {
    if (videos.length > 0 && !loading) {
      playVideoAtIndex(currentIndex);
    }
  }, [currentIndex, videos, loading, playVideoAtIndex]);

  // --- SWIPE LOGIC ---
  const handleTouchStart = useCallback((e) => {
    if (activeModal || isAnimating) return;
    const touch = e.touches[0];
    touchStartRef.current = { y: touch.clientY, time: Date.now() };
    touchCurrentRef.current = { y: touch.clientY };
    setSwipeDirection(null);
  }, [activeModal, isAnimating]);

  const handleTouchMove = useCallback((e) => {
    if (!touchStartRef.current || activeModal || isAnimating) return;
    const touch = e.touches[0];
    const diff = touch.clientY - touchStartRef.current.y;
    touchCurrentRef.current = { y: touch.clientY };

    if (Math.abs(diff) > 10) {
      setSwipeDirection(diff > 0 ? 'down' : 'up');
    }

    let adjustedDiff = diff;
    if (currentIndex === 0 && diff > 0) adjustedDiff = diff * 0.3;
    else if (currentIndex === videos.length - 1 && diff < 0) adjustedDiff = diff * 0.3;
    setTranslateY(adjustedDiff);
  }, [currentIndex, videos.length, activeModal, isAnimating]);

  const handleTouchEnd = useCallback(() => {
    if (!touchStartRef.current || activeModal || isAnimating) return;
    const diff = (touchCurrentRef.current?.y || touchStartRef.current.y) - touchStartRef.current.y;
    const timeDiff = Date.now() - touchStartRef.current.time;
    const velocity = Math.abs(diff) / timeDiff;
    const shouldSwipe = Math.abs(diff) > window.innerHeight * 0.15 || velocity > 0.5;
    
    if (shouldSwipe) {
      if (diff < 0 && currentIndex < videos.length - 1) animateToSlide(currentIndex + 1);
      else if (diff > 0 && currentIndex > 0) animateToSlide(currentIndex - 1);
      else snapBack();
    } else {
      snapBack();
    }
    touchStartRef.current = null;
    touchCurrentRef.current = null;
  }, [currentIndex, videos.length, activeModal, isAnimating]);

  const animateToSlide = useCallback((newIndex) => {
    setIsAnimating(true);
    const direction = newIndex > currentIndex ? -1 : 1;
    setTranslateY(direction * window.innerHeight);
    setTimeout(() => {
      setCurrentIndex(newIndex);
      setTranslateY(0);
      setIsAnimating(false);
      setSwipeDirection(null);
    }, 250);
  }, [currentIndex]);

  const snapBack = useCallback(() => {
    setIsAnimating(true);
    setTranslateY(0);
    setTimeout(() => { setIsAnimating(false); setSwipeDirection(null); }, 250);
  }, []);

  // --- MOUSE WHEEL ---
  const handleWheel = useCallback((e) => {
    if (activeModal || isAnimating) return;
    e.preventDefault();
    if (wheelTimerRef.current) return;
    if (Math.abs(e.deltaY) > 50) {
      wheelTimerRef.current = setTimeout(() => {
        wheelTimerRef.current = null;
        if (e.deltaY > 0 && currentIndex < videos.length - 1) animateToSlide(currentIndex + 1);
        else if (e.deltaY < 0 && currentIndex > 0) animateToSlide(currentIndex - 1);
      }, 150);
    }
  }, [currentIndex, videos.length, activeModal, isAnimating, animateToSlide]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => { el.removeEventListener('wheel', handleWheel); if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current); };
  }, [handleWheel]);

  // --- KEYBOARD ---
  useEffect(() => {
    const handle = (e) => {
      if (activeModal) return;
      if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); if (currentIndex < videos.length - 1) animateToSlide(currentIndex + 1); }
      else if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); if (currentIndex > 0) animateToSlide(currentIndex - 1); }
      else if (e.key === ' ') { e.preventDefault(); togglePlayPause(); }
      else if (e.key === 'm') setIsMuted(p => !p);
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [currentIndex, videos.length, activeModal, animateToSlide]);

  // --- DOUBLE TAP ---
  const handleVideoTap = useCallback((e, video) => {
    e.preventDefault();
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      const rect = e.currentTarget.getBoundingClientRect();
      setHeartPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      setShowHeart(true);
      handleLike(null, video);
      setTimeout(() => setShowHeart(false), 800);
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
      setTimeout(() => { if (lastTapRef.current !== 0 && Date.now() - lastTapRef.current >= 280) togglePlayPause(); }, 300);
    }
  }, []);

  const togglePlayPause = useCallback(() => {
    const v = videoRefs.current[currentIndex];
    if (!v) return;
    if (v.paused) { v.play(); setIsPaused(false); } else { v.pause(); setIsPaused(true); }
  }, [currentIndex]);

  const handleLike = async (e, video) => {
    e?.stopPropagation();
    const isLiked = video.userReaction === 'like';
    setVideos(prev => prev.map(v => v.id === video.id ? { ...v, likes: isLiked ? v.likes - 1 : v.likes + 1, userReaction: isLiked ? null : 'like' } : v));
    try {
      await axios.post(`${API_BASE}/api/videos/${video.id}/react`, { reaction: isLiked ? 'none' : 'like' }, { headers: getAuthHeaders() });
    } catch (err) { /* mock */ }
  };

  const postComment = async () => {
    if (!commentText.trim()) return;
    const newComment = {
      id: `cmt_${Date.now()}`,
      video_id: selectedVideoId,
      user_id: "current_user",
      username: "You",
      profile_url: "https://i.pravatar.cc/150?img=68",
      content: commentText,
      likes: 0,
      created_at: new Date().toISOString(),
      replies: [],
    };
    setComments(prev => [newComment, ...prev]);
    setCommentText("");
    setReplyingTo(null);
    setShowGifPicker(false);
    try {
      await axios.post(`${API_BASE}/api/videos/${selectedVideoId}/comments`, { content: commentText, ...(replyingTo && { parentId: replyingTo.id }) }, { headers: getAuthHeaders() });
    } catch (err) { /* mock */ }
  };

  const openComments = async (id) => { setSelectedVideoId(id); setActiveModal('comments'); await fetchComments(id); };
  const openProfile = async (userId) => { await fetchUserProfile(userId); setActiveModal('profile'); };

  const currentVideo = videos.find(v => v.id === selectedVideoId) || videos[currentIndex];

  // --- PROGRESS BAR UPDATE ---
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let raf;
    const update = () => {
      const v = videoRefs.current[currentIndex];
      if (v && v.duration) setProgress((v.currentTime / v.duration) * 100);
      raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [currentIndex]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-white">
        <Loader2 className="animate-spin w-10 h-10 text-pink-500" />
      </div>
    );
  }

  return (
    <div className="shorts-container">
      <div ref={containerRef} className="shorts-viewport" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
        <div className="shorts-track" style={{ transform: `translateY(calc(-${currentIndex * 100}dvh + ${translateY}px))`, transition: isAnimating ? 'transform 0.25s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none' }}>
          {videos.map((video, idx) => (
            <div key={video.id} className="shorts-slide">
              <video ref={(el) => (videoRefs.current[idx] = el)} src={video.video_url} loop playsInline muted={isMuted} preload={Math.abs(idx - currentIndex) <= 1 ? "auto" : "metadata"} className="shorts-video" onClick={(e) => handleVideoTap(e, video)} />
              
              {showHeart && idx === currentIndex && (
                <div className="heart-animation" style={{ left: heartPosition.x, top: heartPosition.y }}>
                  <Heart size={80} fill="white" className="text-white" />
                </div>
              )}
              
              {isPaused && idx === currentIndex && (
                <div className="play-indicator"><Play size={64} fill="white" className="text-white drop-shadow-2xl" /></div>
              )}
              
              {idx === currentIndex && (
                <div className="progress-container"><div className="progress-bar" style={{ width: `${progress}%` }} /></div>
              )}
              
              {swipeDirection && idx === currentIndex && Math.abs(translateY) > 50 && (
                <div className={`swipe-indicator ${swipeDirection}`}>{swipeDirection === 'up' ? '↓' : '↑'}</div>
              )}

              <div className="shorts-sidebar">
                <div className="sidebar-action profile-action">
                  <div className="profile-avatar-wrapper">
                    <img src={video.profile_url} className="profile-avatar" onClick={() => openProfile(video.user_id)} />
                    <button className="follow-badge"><UserPlus size={12} /></button>
                  </div>
                </div>
                <button className="sidebar-action" onClick={(e) => handleLike(e, video)}>
                  <Heart className={`action-icon ${video.userReaction === 'like' ? 'liked' : ''}`} fill={video.userReaction === 'like' ? 'currentColor' : 'none'} />
                  <span className="action-label">{formatCount(video.likes)}</span>
                </button>
                <button className="sidebar-action" onClick={() => openComments(video.id)}>
                  <MessageCircle className="action-icon" />
                  <span className="action-label">{formatCount(video.comments_count)}</span>
                </button>
                <button className="sidebar-action">
                  <Share2 className="action-icon" onClick={() => { setSelectedVideoId(video.id); setActiveModal('share'); }} />
                  <span className="action-label">{formatCount(video.shares)}</span>
                </button>
                <button className="sidebar-action sound-action" onClick={() => { setSelectedVideoId(video.id); setActiveModal('sound'); }}>
                  <div className="sound-disc">
                    <img src={video.profile_url} className="sound-disc-img" />
                    <Music size={16} className="sound-disc-icon" />
                  </div>
                </button>
              </div>

              <div className="shorts-info">
                <h3 className="info-username" onClick={() => openProfile(video.user_id)}>@{video.username}</h3>
                <p className="info-description">{video.description}</p>
                <div className="info-sound" onClick={() => { setSelectedVideoId(video.id); setActiveModal('sound'); }}>
                  <Music size={14} />
                  <div className="sound-marquee"><span>{video.sound_name || `Original Sound - ${video.username}`}</span></div>
                </div>
              </div>

              <button className="mute-toggle" onClick={() => setIsMuted(!isMuted)}>
                {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>

              <div className="video-counter">{currentIndex + 1} / {videos.length}</div>
            </div>
          ))}
        </div>
      </div>

      {/* COMMENTS MODAL */}
      {activeModal === 'comments' && (
        <div className="modal-overlay modal-slide-up" onClick={() => setActiveModal(null)}>
          <div className="comments-modal" onClick={e => e.stopPropagation()}>
            <div className="comments-header">
              <span className="comments-title">{currentVideo?.comments_count} comments</span>
              <button className="close-btn" onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <div className="comments-list">
              {comments.length === 0 && (
                <div className="empty-comments"><MessageCircle size={40} className="text-gray-600 mb-3" /><p>No comments yet</p><p className="text-sm text-gray-500">Be the first to comment!</p></div>
              )}
              {comments.map(comment => (
                <div key={comment.id} className="comment-item">
                  <img src={comment.profile_url || "https://via.placeholder.com/50"} className="comment-avatar" />
                  <div className="comment-content">
                    <span className="comment-username">@{comment.username}</span>
                    <p className="comment-text">{comment.content}</p>
                    <div className="comment-actions">
                      <span className="comment-time">{formatTimeAgo(comment.created_at)}</span>
                      <button className="comment-like-btn">❤️ {comment.likes || 0}</button>
                      <button className="comment-reply-btn" onClick={() => setReplyingTo({ id: comment.id, user: comment.username })}>Reply</button>
                    </div>
                    {comment.replies && comment.replies.length > 0 && (
                      <div className="comment-replies">
                        {comment.replies.map(reply => (
                          <div key={reply.id} className="reply-item">
                            <div className="reply-avatar" style={{ backgroundImage: `url(${reply.profile_url})`, backgroundSize: 'cover' }} />
                            <div>
                              <span className="reply-username">@{reply.username}</span>
                              <p className="reply-text">{reply.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="comment-input-area">
              {replyingTo && (
                <div className="reply-indicator">
                  <span>Replying to @{replyingTo.user}</span>
                  <button onClick={() => setReplyingTo(null)}><X size={14} /></button>
                </div>
              )}
              <div className="comment-input-wrapper">
                <button className="emoji-btn" onClick={() => setShowGifPicker(!showGifPicker)}><Smile size={20} /></button>
                <input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder={replyingTo ? `Reply to @${replyingTo.user}...` : "Add comment..."} className="comment-input" onKeyDown={(e) => { if (e.key === "Enter") postComment(); }} autoFocus />
                <button onClick={postComment} className={`send-btn ${commentText.trim() ? 'active' : ''}`} disabled={!commentText.trim()}><Send size={18} /></button>
              </div>
              {showGifPicker && (
                <div className="emoji-picker">
                  {['😀','😂','😍','🔥','👀','💀','❤️','👍','🎉','😭','🤣','✨','😢','🥺','😤','🤔','🙌','💯','🫶','🤩','😭','😈','🥰','👋'].map((emoji, i) => (
                    <button key={i} className="emoji-item" onClick={() => { setCommentText(prev => prev + emoji); setShowGifPicker(false); }}>{emoji}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SOUND MODAL */}
      {activeModal === 'sound' && (
        <div className="modal-overlay modal-fade" onClick={() => setActiveModal(null)}>
          <div className="sound-modal" onClick={e => e.stopPropagation()}>
            <div className="sound-header">
              <button className="back-btn" onClick={() => setActiveModal(null)}><ChevronLeft size={24} /></button>
              <div className="sound-title-wrapper">
                <div className="sound-title-disc"><Music size={16} /></div>
                <span className="sound-title-text">{currentVideo?.sound_name || `Original Sound - ${currentVideo?.username}`}</span>
              </div>
            </div>
            <div className="sound-content">
              <h3 className="sound-section-title">Trending</h3>
              <div className="sound-grid">
                {MOCK_TRENDING_MUSIC.map(track => (
                  <div key={track.id} className="sound-grid-item">
                    <img src={track.cover_url} className="sound-grid-img" />
                    <div className="sound-grid-info">
                      <span className="sound-grid-title">{track.title}</span>
                      <span className="sound-grid-artist">{track.artist} · {formatCount(track.uses)} videos</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SHARE MODAL */}
      {activeModal === 'share' && (
        <div className="modal-overlay modal-slide-up" onClick={() => setActiveModal(null)}>
          <div className="share-modal" onClick={e => e.stopPropagation()}>
            <div className="share-header">
              <h3 className="share-title">Share to</h3>
              <button className="close-btn" onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <div className="share-grid">
              {[
                { name: 'WhatsApp', icon: '💬', color: '#25D366' },
                { name: 'Instagram', icon: '📸', color: '#E1306C' },
                { name: 'Facebook', icon: '👤', color: '#1877F2' },
                { name: 'Twitter', icon: '🐦', color: '#1DA1F2' },
                { name: 'Telegram', icon: '✈️', color: '#0088cc' },
                { name: 'Copy Link', icon: '🔗', color: '#444' },
              ].map((app, i) => (
                <button key={i} className="share-item" onClick={() => { if (app.name === 'Copy Link') navigator.clipboard?.writeText(window.location.href); setActiveModal(null); }}>
                  <div className="share-icon" style={{ backgroundColor: app.color }}><span>{app.icon}</span></div>
                  <span className="share-label">{app.name}</span>
                </button>
              ))}
            </div>
            <button className="share-cancel" onClick={() => setActiveModal(null)}>Cancel</button>
          </div>
        </div>
      )}

      {/* PROFILE MODAL */}
      {activeModal === 'profile' && viewingProfile && (
        <div className="profile-modal">
          <div className="profile-header">
            <button className="back-btn" onClick={() => setActiveModal(null)}><ChevronLeft size={24} /></button>
            <span className="profile-header-name">@{viewingProfile.username}</span>
            <MoreVertical size={20} />
          </div>
          <div className="profile-info">
            <img src={viewingProfile.profile_url} className="profile-main-avatar" />
            <h2 className="profile-name">@{viewingProfile.username}</h2>
            {viewingProfile.bio && <p className="profile-bio">{viewingProfile.bio}</p>}
            <div className="profile-stats">
              <div className="stat-item"><span className="stat-value">{formatCount(viewingProfile.following)}</span><span className="stat-label">Following</span></div>
              <div className="stat-item"><span className="stat-value">{formatCount(viewingProfile.followers)}</span><span className="stat-label">Followers</span></div>
              <div className="stat-item"><span className="stat-value">{formatCount(viewingProfile.likes)}</span><span className="stat-label">Likes</span></div>
            </div>
            <div className="profile-actions">
              <button className="follow-btn" onClick={() => setViewingProfile(p => ({ ...p, isFollowing: !p.isFollowing }))}>
                {viewingProfile.isFollowing ? 'Following' : 'Follow'}
              </button>
              <button className="message-btn">Message</button>
            </div>
          </div>
          <div className="profile-tabs">
            <button className="profile-tab active"><div className="tab-grid-icon" /></button>
            <button className="profile-tab"><Heart size={20} /></button>
          </div>
          <div className="profile-videos-grid">
            {videos.filter(v => v.username === viewingProfile.username).map((v, i) => (
              <div key={i} className="profile-video-item">
                <video src={v.video_url} className="profile-video-thumb" muted />
                <div className="profile-video-views"><Play size={12} /> {formatCount(v.likes)}</div>
              </div>
            ))}
            {videos.filter(v => v.username === viewingProfile.username).length === 0 && (
              <div className="profile-empty"><Video size={40} className="text-gray-600 mb-3" /><p>No videos yet</p></div>
            )}
          </div>
        </div>
      )}

      <style>{shortsStyles}</style>
    </div>
  );
}

// --- HELPERS ---
const formatCount = (num) => {
  if (!num) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

const formatTimeAgo = (dateString) => {
  if (!dateString) return '';
  const s = Math.floor((new Date() - new Date(dateString)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(dateString).toLocaleDateString();
};

// --- STYLES ---
const shortsStyles = `
  .shorts-container { position: fixed; inset: 0; background: #000; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: white; user-select: none; -webkit-user-select: none; touch-action: none; }
  .shorts-viewport { position: absolute; inset: 0; overflow: hidden; z-index: 1; }
  .shorts-track { will-change: transform; }
  .shorts-slide { position: relative; width: 100%; height: 100dvh; background: #111; overflow: hidden; }
  .shorts-video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .heart-animation { position: absolute; transform: translate(-50%, -50%) scale(0); animation: heartBurst 0.8s ease-out forwards; pointer-events: none; z-index: 50; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.5)); }
  @keyframes heartBurst { 0% { transform: translate(-50%, -50%) scale(0); opacity: 1; } 15% { transform: translate(-50%, -50%) scale(1.3); opacity: 1; } 30% { transform: translate(-50%, -50%) scale(1); opacity: 1; } 80% { transform: translate(-50%, -50%) scale(1); opacity: 1; } 100% { transform: translate(-50%, -50%) scale(1.2); opacity: 0; } }
  .play-indicator { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 30; }
  .play-indicator svg { animation: playPulse 0.3s ease-out; filter: drop-shadow(0 4px 12px rgba(0,0,0,0.6)); }
  @keyframes playPulse { 0% { transform: scale(0.5); opacity: 0; } 50% { transform: scale(1.1); opacity: 1; } 100% { transform: scale(1); opacity: 0.8; } }
  .progress-container { position: absolute; bottom: 0; left: 0; right: 0; height: 2px; background: rgba(255,255,255,0.2); z-index: 40; }
  .progress-bar { height: 100%; background: white; transition: width 0.1s linear; }
  .swipe-indicator { position: absolute; left: 50%; transform: translateX(-50%); font-size: 24px; opacity: 0.3; pointer-events: none; z-index: 30; }
  .swipe-indicator.up { bottom: 100px; animation: swipeHintUp 0.5s ease-in-out infinite alternate; }
  .swipe-indicator.down { top: 100px; animation: swipeHintDown 0.5s ease-in-out infinite alternate; }
  @keyframes swipeHintUp { from { transform: translateX(-50%) translateY(0); } to { transform: translateX(-50%) translateY(-10px); } }
  @keyframes swipeHintDown { from { transform: translateX(-50%) translateY(0); } to { transform: translateX(-50%) translateY(10px); } }
  .shorts-sidebar { position: absolute; right: 12px; bottom: 160px; display: flex; flex-direction: column; align-items: center; gap: 20px; z-index: 20; }
  .sidebar-action { display: flex; flex-direction: column; align-items: center; gap: 4px; background: none; border: none; color: white; cursor: pointer; transition: transform 0.15s ease; }
  .sidebar-action:active { transform: scale(0.9); }
  .action-icon { width: 32px; height: 32px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5)); transition: all 0.2s ease; }
  .action-icon.liked { color: #FE2C55; animation: likeScale 0.3s ease; }
  @keyframes likeScale { 0% { transform: scale(1); } 50% { transform: scale(1.3); } 100% { transform: scale(1); } }
  .action-label { font-size: 11px; font-weight: 600; text-shadow: 0 1px 3px rgba(0,0,0,0.8); }
  .profile-action { margin-bottom: 8px; }
  .profile-avatar-wrapper { position: relative; }
  .profile-avatar { width: 48px; height: 48px; border-radius: 50%; border: 2px solid white; object-fit: cover; cursor: pointer; }
  .follow-badge { position: absolute; bottom: -6px; left: 50%; transform: translateX(-50%); width: 20px; height: 20px; border-radius: 50%; background: #FE2C55; display: flex; align-items: center; justify-content: center; color: white; border: 2px solid #000; cursor: pointer; }
  .sound-action { margin-top: 4px; }
  .sound-disc { width: 36px; height: 36px; border-radius: 50%; background: #333; overflow: hidden; position: relative; animation: spin 3s linear infinite; border: 8px solid #1a1a1a; }
  .sound-disc-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .sound-disc-icon { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: white; z-index: 2; }
  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  .shorts-info { position: absolute; bottom: 80px; left: 12px; right: 72px; z-index: 20; }
  .info-username { font-size: 16px; font-weight: 700; margin-bottom: 6px; cursor: pointer; text-shadow: 0 1px 4px rgba(0,0,0,0.8); }
  .info-description { font-size: 13px; line-height: 1.4; margin-bottom: 10px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-shadow: 0 1px 3px rgba(0,0,0,0.8); }
  .info-sound { display: flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; text-shadow: 0 1px 3px rgba(0,0,0,0.8); }
  .sound-marquee { overflow: hidden; max-width: 200px; }
  .sound-marquee span { display: inline-block; white-space: nowrap; animation: marquee 6s linear infinite; }
  @keyframes marquee { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }
  .mute-toggle { position: absolute; top: 50px; right: 12px; width: 36px; height: 36px; border-radius: 50%; background: rgba(0,0,0,0.4); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; color: white; border: none; cursor: pointer; z-index: 20; }
  .video-counter { position: absolute; top: 50px; left: 12px; font-size: 12px; background: rgba(0,0,0,0.5); padding: 4px 10px; border-radius: 12px; backdrop-filter: blur(8px); z-index: 20; }
  .modal-overlay { position: fixed; inset: 0; z-index: 100; }
  .modal-fade { background: rgba(0,0,0,0.9); animation: fadeIn 0.2s ease; }
  .modal-slide-up { background: rgba(0,0,0,0.6); display: flex; align-items: flex-end; justify-content: center; animation: fadeIn 0.2s ease; }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  .comments-modal { width: 100%; max-width: 500px; max-height: 75vh; background: #1f1f1f; border-radius: 16px 16px 0 0; display: flex; flex-direction: column; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
  @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
  .comments-header { padding: 16px; border-bottom: 1px solid #333; display: flex; justify-content: space-between; align-items: center; }
  .comments-title { font-weight: 700; font-size: 15px; }
  .close-btn { background: none; border: none; color: white; cursor: pointer; padding: 4px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
  .close-btn:hover { background: rgba(255,255,255,0.1); }
  .comments-list { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 16px; }
  .comments-list::-webkit-scrollbar { width: 4px; }
  .comments-list::-webkit-scrollbar-thumb { background: #444; border-radius: 2px; }
  .empty-comments { text-align: center; padding: 40px 20px; color: #888; }
  .comment-item { display: flex; gap: 12px; }
  .comment-avatar { width: 32px; height: 32px; border-radius: 50%; object-fit: cover; flex-shrink: 0; background: #444; }
  .comment-content { flex: 1; }
  .comment-username { font-size: 13px; font-weight: 600; color: #aaa; margin-right: 8px; }
  .comment-text { font-size: 14px; margin-top: 4px; line-height: 1.4; }
  .comment-actions { display: flex; gap: 16px; margin-top: 8px; font-size: 12px; color: #888; }
  .comment-like-btn, .comment-reply-btn { background: none; border: none; color: #888; cursor: pointer; font-size: 12px; padding: 0; }
  .comment-like-btn:hover, .comment-reply-btn:hover { color: white; }
  .comment-time { color: #666; }
  .comment-replies { margin-top: 12px; margin-left: 8px; padding-left: 12px; border-left: 2px solid #333; display: flex; flex-direction: column; gap: 12px; }
  .reply-item { display: flex; gap: 8px; }
  .reply-avatar { width: 24px; height: 24px; border-radius: 50%; background: #555; flex-shrink: 0; }
  .reply-username { font-size: 12px; font-weight: 600; color: #888; margin-right: 6px; }
  .reply-text { font-size: 13px; color: #ddd; }
  .comment-input-area { border-top: 1px solid #333; position: relative; }
  .reply-indicator { display: flex; align-items: center; justify-content: space-between; padding: 8px 16px; background: #333; font-size: 12px; color: #aaa; }
  .reply-indicator button { background: none; border: none; color: #888; cursor: pointer; }
  .comment-input-wrapper { display: flex; align-items: center; gap: 8px; padding: 12px 16px; }
  .emoji-btn { background: none; border: none; color: #888; cursor: pointer; padding: 4px; flex-shrink: 0; }
  .comment-input { flex: 1; background: #333; border: none; border-radius: 20px; padding: 10px 16px; color: white; font-size: 14px; outline: none; }
  .comment-input::placeholder { color: #666; }
  .send-btn { width: 36px; height: 36px; border-radius: 50%; background: #444; border: none; color: #888; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.2s; }
  .send-btn.active { background: #FE2C55; color: white; }
  .emoji-picker { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; padding: 12px 16px; background: #1f1f1f; border-top: 1px solid #333; }
  .emoji-item { aspect-ratio: 1; font-size: 24px; background: #333; border: none; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; }
  .emoji-item:active { transform: scale(0.9); }
  .sound-modal { position: absolute; inset: 0; background: #000; display: flex; flex-direction: column; animation: slideFromRight 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
  @keyframes slideFromRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
  .sound-header { padding: 16px; border-bottom: 1px solid #222; display: flex; align-items: center; gap: 16px; }
  .back-btn { background: none; border: none; color: white; cursor: pointer; padding: 8px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
  .sound-title-wrapper { display: flex; align-items: center; gap: 12px; }
  .sound-title-disc { width: 32px; height: 32px; border-radius: 50%; background: #333; border: 6px solid #1a1a1a; display: flex; align-items: center; justify-content: center; animation: spin 3s linear infinite; }
  .sound-title-text { font-weight: 600; font-size: 15px; }
  .sound-content { flex: 1; overflow-y: auto; padding: 16px; }
  .sound-section-title { font-size: 14px; color: #888; margin-bottom: 16px; font-weight: 600; }
  .sound-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
  .sound-grid-item { position: relative; aspect-ratio: 9/16; border-radius: 8px; overflow: hidden; cursor: pointer; background: #222; }
  .sound-grid-img { width: 100%; height: 100%; object-fit: cover; opacity: 0.8; }
  .sound-grid-item:hover .sound-grid-img { opacity: 1; }
  .sound-grid-info { position: absolute; bottom: 0; left: 0; right: 0; padding: 8px; background: linear-gradient(transparent, rgba(0,0,0,0.8)); }
  .sound-grid-title { font-size: 12px; font-weight: 600; display: block; }
  .sound-grid-artist { font-size: 11px; color: #aaa; }
  .share-modal { width: 100%; max-width: 500px; background: #1f1f1f; border-radius: 16px 16px 0 0; padding: 20px; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
  .share-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
  .share-title { font-weight: 700; font-size: 16px; }
  .share-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
  .share-item { display: flex; flex-direction: column; align-items: center; gap: 8px; background: none; border: none; color: white; cursor: pointer; }
  .share-icon { width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 24px; }
  .share-item:active .share-icon { transform: scale(0.9); }
  .share-label { font-size: 12px; }
  .share-cancel { width: 100%; padding: 16px; margin-top: 20px; background: none; border: none; border-top: 1px solid #333; color: #888; font-size: 14px; cursor: pointer; }
  .profile-modal { position: fixed; inset: 0; background: #000; z-index: 100; overflow-y: auto; animation: slideFromRight 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
  .profile-header { position: sticky; top: 0; background: rgba(0,0,0,0.8); backdrop-filter: blur(12px); padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; z-index: 10; }
  .profile-header-name { font-weight: 700; font-size: 16px; }
  .profile-info { display: flex; flex-direction: column; align-items: center; padding: 32px 16px 24px; border-bottom: 1px solid #222; }
  .profile-main-avatar { width: 96px; height: 96px; border-radius: 50%; border: 2px solid #FE2C55; object-fit: cover; margin-bottom: 16px; }
  .profile-name { font-size: 18px; font-weight: 700; margin-bottom: 8px; }
  .profile-bio { font-size: 14px; color: #aaa; text-align: center; margin-bottom: 20px; max-width: 280px; }
  .profile-stats { display: flex; gap: 32px; margin-bottom: 20px; }
  .stat-item { display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .stat-value { font-weight: 700; font-size: 17px; }
  .stat-label { font-size: 12px; color: #888; }
  .profile-actions { display: flex; gap: 8px; }
  .follow-btn { padding: 8px 32px; background: #FE2C55; color: white; border: none; border-radius: 4px; font-weight: 600; font-size: 14px; cursor: pointer; }
  .follow-btn:hover { background: #e0244a; }
  .message-btn { padding: 8px 24px; background: #333; color: white; border: none; border-radius: 4px; font-weight: 600; font-size: 14px; cursor: pointer; }
  .profile-tabs { display: flex; border-bottom: 1px solid #222; }
  .profile-tab { flex: 1; padding: 12px; background: none; border: none; color: #666; cursor: pointer; display: flex; align-items: center; justify-content: center; border-bottom: 2px solid transparent; }
  .profile-tab.active { color: white; border-bottom-color: white; }
  .tab-grid-icon { width: 20px; height: 20px; background: linear-gradient(to right, white 2px, transparent 2px) 0 0 / 7px 7px, linear-gradient(to right, white 2px, transparent 2px) 0 100% / 7px 7px, linear-gradient(to right, white 2px, transparent 2px) 100% 0 / 7px 7px, linear-gradient(to right, white 2px, transparent 2px) 100% 100% / 7px 7px; background-repeat: no-repeat; }
  .profile-videos-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; background: #111; }
  .profile-video-item { position: relative; aspect-ratio: 9/16; background: #222; overflow: hidden; }
  .profile-video-thumb { width: 100%; height: 100%; object-fit: cover; }
  .profile-video-views { position: absolute; bottom: 8px; left: 8px; font-size: 12px; font-weight: 600; display: flex; align-items: center; gap: 4px; text-shadow: 0 1px 3px rgba(0,0,0,0.8); }
  .profile-empty { grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: #666; }
`;
