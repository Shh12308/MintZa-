// ──────────────────────────────────────────────
// Relative timestamp helpers (always fresh)
// ──────────────────────────────────────────────
const now = Date.now();
const min = (m) => new Date(now - m * 60000).toISOString();
const hr  = (h) => new Date(now - h * 3600000).toISOString();
const day = (d) => new Date(now - d * 86400000).toISOString();

// ──────────────────────────────────────────────
// Current user (returned by GET /api/users/me)
// ──────────────────────────────────────────────
export const MOCK_CURRENT_USER = {
  id: "user-me-001",
  username: "jordan_parker",
  name: "Jordan Parker",
  avatar:
    "https://ui-avatars.com/api/?name=Jordan+Parker&background=3b82f6&color=fff&size=200",
  status: "active",
  dob: "1998-05-15",
};

// ──────────────────────────────────────────────
// Restrictions
// ──────────────────────────────────────────────
export const MOCK_RESTRICTIONS = {
  isBanned: false,
  suspendUntil: null,
  warningCount: 0,
};

export const MOCK_CHAT_RESTRICTIONS = {
  suspendedUntil: null,
  warningCount: 0,
  canSendMedia: true,
};

// ──────────────────────────────────────────────
// Chat list (returned by GET /api/chats)
// ──────────────────────────────────────────────
export const MOCK_CHATS = [
  {
    id: "chat-sarah-001",
    name: "Sarah Chen",
    avatar: "https://i.pravatar.cc/150?img=1",
    type: "private",
    otherUserId: "user-sarah-001",
    pinned: true,
    muted: false,
    archived: false,
    favourite: false,
    unread: true,
    lastMessage: {
      text: "We should do a night photography session next 📸",
      timestamp: min(1),
    },
  },
  {
    id: "chat-devteam-001",
    name: "Dev Team",
    avatar:
      "https://ui-avatars.com/api/?name=Dev+Team&background=8b5cf6&color=fff&size=200",
    type: "group",
    otherUserId: null,
    pinned: true,
    muted: false,
    archived: false,
    favourite: false,
    unread: false,
    lastMessage: {
      text: "Alex: PR merged ✅",
      timestamp: min(12),
    },
  },
  {
    id: "chat-alex-001",
    name: "Alex Rivera",
    avatar: "https://i.pravatar.cc/150?img=3",
    type: "private",
    otherUserId: "user-alex-001",
    pinned: false,
    muted: false,
    archived: false,
    favourite: false,
    unread: true,
    lastMessage: {
      text: "GoPro Hero 12 — absolutely worth it",
      timestamp: min(40),
    },
  },
  {
    id: "chat-maya-001",
    name: "Maya Johnson",
    avatar: "https://i.pravatar.cc/150?img=5",
    type: "private",
    otherUserId: "user-maya-001",
    pinned: false,
    muted: true,
    archived: false,
    favourite: true,
    unread: false,
    lastMessage: {
      text: "Thanks for the help with the project!",
      timestamp: hr(3),
    },
  },
  {
    id: "chat-emma-001",
    name: "Emma Davis",
    avatar: "https://i.pravatar.cc/150?img=9",
    type: "private",
    otherUserId: "user-emma-001",
    pinned: false,
    muted: false,
    archived: false,
    favourite: false,
    unread: true,
    lastMessage: {
      text: "It starts at 8pm, bring snacks! 🍕",
      timestamp: hr(1),
    },
  },
  {
    id: "chat-photo-001",
    name: "Photography Club",
    avatar:
      "https://ui-avatars.com/api/?name=Photo+Club&background=f59e0b&color=fff&size=200",
    type: "group",
    otherUserId: null,
    pinned: false,
    muted: false,
    archived: false,
    favourite: false,
    unread: false,
    lastMessage: {
      text: "Maya: New lens arrived today!",
      timestamp: hr(5),
    },
  },
  {
    id: "chat-jake-001",
    name: "Jake Wilson",
    avatar: "https://i.pravatar.cc/150?img=8",
    type: "private",
    otherUserId: "user-jake-001",
    pinned: false,
    muted: false,
    archived: true,
    favourite: false,
    unread: false,
    lastMessage: {
      text: "See you tomorrow morning!",
      timestamp: day(2),
    },
  },
  {
    id: "chat-blocked-001",
    name: "Account Not Found",
    avatar: null,
    type: "private",
    otherUserId: "user-blocked-001",
    pinned: false,
    muted: false,
    archived: false,
    favourite: false,
    unread: false,
    accountUnavailable: true,
    lastMessage: null,
  },
];

// ──────────────────────────────────────────────
// Messages per chat
// ──────────────────────────────────────────────
export const MOCK_MESSAGES = {
  // ═══════════════════════════════════════════
  // SARAH CHEN — rich conversation with everything
  // ═══════════════════════════════════════════
  "chat-sarah-001": [
    {
      id: "s-01",
      content: "Hey! Have you been to that new coffee shop on 5th?",
      timestamp: day(2),
      sender_id: "user-sarah-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-02",
      content: "Not yet! Is it good?",
      timestamp: day(2).replace(/T/, "T") || min(2880),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-03",
      content: "Amazing latte art ☕",
      timestamp: day(1),
      sender_id: "user-sarah-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-04",
      content:
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=300&fit=crop",
      timestamp: day(1),
      sender_id: "user-sarah-001",
      type: "image",
      reactions: { "🔥": 1 },
    },
    {
      id: "s-05",
      content: "Ok that looks incredible",
      timestamp: day(1),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-06",
      content: "We should go this weekend",
      timestamp: day(1),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-07",
      content: "Yes! Saturday morning?",
      timestamp: day(1),
      sender_id: "user-sarah-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-08",
      content: "Perfect 👍",
      timestamp: day(1),
      sender_id: "user-me-001",
      type: "text",
      reactions: { "👍": 1 },
    },
    {
      id: "s-09",
      content: "Saturday 10am at Brew & Co ☕ Don't forget!",
      timestamp: hr(20),
      sender_id: "user-sarah-001",
      type: "text",
      reactions: { "❤️": 1, "👍": 1 },
      isPinned: true,
    },
    {
      id: "s-10",
      content: "Also, I went hiking yesterday",
      timestamp: hr(4),
      sender_id: "user-sarah-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-11",
      content: "Oh nice! How was it?",
      timestamp: hr(3.5),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-12",
      content:
        "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop",
      timestamp: hr(3),
      sender_id: "user-sarah-001",
      type: "image",
      reactions: { "😮": 2, "🔥": 1 },
    },
    {
      id: "s-13",
      content: "The views were unreal 🏔️",
      timestamp: hr(3),
      sender_id: "user-sarah-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-14",
      content: "That's breathtaking! What trail?",
      timestamp: hr(2),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
      replyTo: {
        content: "The views were unreal 🏔️",
        fromSelf: false,
      },
    },
    {
      id: "s-15",
      content: "Eagle Peak trail, about 6 miles round trip",
      timestamp: hr(1),
      sender_id: "user-sarah-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-16",
      content: "mock://voice-sarah-story.webm",
      timestamp: min(30),
      sender_id: "user-sarah-001",
      type: "voice",
      reactions: { "😂": 2 },
    },
    {
      id: "s-17",
      content: "Hahaha that story about the squirrel 😂😂",
      timestamp: min(15),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-18",
      content: "I know right 😂",
      timestamp: min(10),
      sender_id: "user-sarah-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-19",
      content:
        "https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?w=400&h=300&fit=crop",
      timestamp: min(5),
      sender_id: "user-sarah-001",
      type: "image",
      reactions: {},
    },
    {
      id: "s-20",
      content: "That sunset photo is amazing! 🌅",
      timestamp: min(2),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-21",
      content: "Thanks! I used the new lens",
      timestamp: min(1),
      sender_id: "user-sarah-001",
      type: "text",
      reactions: {},
    },
    {
      id: "s-22",
      content: "We should do a night photography session next 📸",
      timestamp: min(0.5),
      sender_id: "user-sarah-001",
      type: "text",
      reactions: {},
    },
  ],

  // ═══════════════════════════════════════════
  // DEV TEAM — group chat with poll + pinned
  // ═══════════════════════════════════════════
  "chat-devteam-001": [
    {
      id: "dt-01",
      content: "I pushed the new auth module to feature/auth-v2",
      timestamp: day(1),
      sender_id: "user-alex-001",
      type: "text",
      reactions: {},
    },
    {
      id: "dt-02",
      content: "Nice, I'll review it today",
      timestamp: day(1),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
    },
    {
      id: "dt-03",
      content: "Don't forget the unit tests 😄",
      timestamp: day(1),
      sender_id: "user-maya-001",
      type: "text",
      reactions: { "😂": 2 },
    },
    {
      id: "dt-04",
      content: "Already covered! 95% coverage",
      timestamp: day(1),
      sender_id: "user-alex-001",
      type: "text",
      reactions: { "💪": 1, "🔥": 1 },
    },
    {
      id: "dt-05",
      content: "Found a small issue in the token refresh logic",
      timestamp: hr(2),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
    },
    {
      id: "dt-06",
      content: "Fixed! Can you re-review?",
      timestamp: hr(1.5),
      sender_id: "user-alex-001",
      type: "text",
      reactions: {},
    },
    {
      id: "dt-07",
      content: "Sprint review tomorrow at 2pm. Everyone prepare your updates 📋",
      timestamp: hr(1),
      sender_id: "user-maya-001",
      type: "text",
      reactions: { "👍": 3 },
      isPinned: true,
    },
    {
      id: "dt-08",
      content: "What should we order for lunch tomorrow?",
      timestamp: min(45),
      sender_id: "user-alex-001",
      type: "text",
      reactions: {},
    },
    {
      id: "dt-09",
      content: "New Poll",
      timestamp: min(40),
      sender_id: "user-alex-001",
      type: "poll",
      poll: {
        question: "Lunch tomorrow?",
        options: ["Pizza 🍕", "Sushi 🍣", "Tacos 🌮", "Salads 🥗"],
        duration: "24h",
        voters: {
          "user-alex-001": 0,
          "user-maya-001": 1,
          "user-me-001": 0,
        },
        totalVotes: 3,
      },
      reactions: {},
    },
    {
      id: "dt-10",
      content: "LGTM, approved the PR",
      timestamp: min(30),
      sender_id: "user-me-001",
      type: "text",
      reactions: { "🎉": 1 },
    },
    {
      id: "dt-11",
      content: "PR merged ✅",
      timestamp: min(12),
      sender_id: "user-alex-001",
      type: "text",
      reactions: { "🔥": 2, "💯": 1 },
    },
  ],

  // ═══════════════════════════════════════════
  // ALEX RIVERA — video message
  // ═══════════════════════════════════════════
  "chat-alex-001": [
    {
      id: "ax-01",
      content: "Dude you need to see this",
      timestamp: hr(3),
      sender_id: "user-alex-001",
      type: "text",
      reactions: {},
    },
    {
      id: "ax-02",
      content: "mock://video-alex-skate.mp4",
      timestamp: hr(2),
      sender_id: "user-alex-001",
      type: "video",
      media_url: "mock://video-alex-skate.mp4",
      reactions: { "🔥": 1 },
    },
    {
      id: "ax-03",
      content: "That's awesome! What camera?",
      timestamp: hr(1),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
      replyTo: {
        content: "mock://video-alex-skate.mp4",
        fromSelf: false,
      },
    },
    {
      id: "ax-04",
      content: "GoPro Hero 12 — absolutely worth it",
      timestamp: min(40),
      sender_id: "user-alex-001",
      type: "text",
      reactions: {},
    },
  ],

  // ═══════════════════════════════════════════
  // MAYA JOHNSON — muted, favourite, edited msg
  // ═══════════════════════════════════════════
  "chat-maya-001": [
    {
      id: "my-01",
      content: "Can you review the Figma file when you get a chance?",
      timestamp: hr(6),
      sender_id: "user-maya-001",
      type: "text",
      reactions: {},
    },
    {
      id: "my-02",
      content: "Here's the revised design file",
      timestamp: hr(5),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
    },
    {
      id: "my-03",
      content: "This looks perfect!",
      timestamp: hr(4),
      sender_id: "user-maya-001",
      type: "text",
      reactions: {},
    },
    {
      id: "my-04",
      content: "Thanks for the help with the project!",
      timestamp: hr(3),
      sender_id: "user-maya-001",
      type: "text",
      reactions: { "❤️": 1 },
      edited: true,
    },
  ],

  // ═══════════════════════════════════════════
  // EMMA DAVIS — unread messages, GIF
  // ═══════════════════════════════════════════
  "chat-emma-001": [
    {
      id: "em-01",
      content: "Hey! Big party at Mike's place this Saturday 🎉",
      timestamp: hr(2),
      sender_id: "user-emma-001",
      type: "text",
      reactions: {},
    },
    {
      id: "em-02",
      content: "Everyone from the group is going",
      timestamp: hr(1.5),
      sender_id: "user-emma-001",
      type: "text",
      reactions: {},
    },
    {
      id: "em-03",
      content:
        "https://images.unsplash.com/photo-1545127398-14699f92334b?w=200&h=200&fit=crop",
      timestamp: hr(1.2),
      sender_id: "user-emma-001",
      type: "gif",
      reactions: { "😂": 1 },
    },
    {
      id: "em-04",
      content: "Are you coming to the party Saturday?",
      timestamp: hr(1),
      sender_id: "user-emma-001",
      type: "text",
      reactions: {},
    },
    {
      id: "em-05",
      content: "It starts at 8pm, bring snacks! 🍕",
      timestamp: min(60),
      sender_id: "user-emma-001",
      type: "text",
      reactions: {},
    },
  ],

  // ═══════════════════════════════════════════
  // PHOTOGRAPHY CLUB — group with images
  // ═══════════════════════════════════════════
  "chat-photo-001": [
    {
      id: "pc-01",
      content: "Anyone tried the new Sony A7R V?",
      timestamp: hr(8),
      sender_id: "user-jake-001",
      type: "text",
      reactions: {},
    },
    {
      id: "pc-02",
      content: "Not yet, heard the autofocus is insane though",
      timestamp: hr(7),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
    },
    {
      id: "pc-03",
      content: "I tested it last week — absolutely incredible for wildlife",
      timestamp: hr(6),
      sender_id: "user-sarah-001",
      type: "text",
      reactions: { "👍": 2 },
    },
    {
      id: "pc-04",
      content: "New lens arrived today! 24-70mm f/2.8 GM II",
      timestamp: hr(5),
      sender_id: "user-maya-001",
      type: "text",
      reactions: { "😍": 3, "🔥": 1 },
    },
    {
      id: "pc-05",
      content:
        "https://images.unsplash.com/photo-1617005082133-548c4dd27f35?w=400&h=300&fit=crop",
      timestamp: hr(5),
      sender_id: "user-maya-001",
      type: "image",
      reactions: { "❤️": 2 },
    },
  ],

  // ═══════════════════════════════════════════
  // JAKE WILSON — archived, short
  // ═══════════════════════════════════════════
  "chat-jake-001": [
    {
      id: "jk-01",
      content: "Want to hit the gym tomorrow?",
      timestamp: day(3),
      sender_id: "user-jake-001",
      type: "text",
      reactions: {},
    },
    {
      id: "jk-02",
      content: "Sure, 6am?",
      timestamp: day(2),
      sender_id: "user-me-001",
      type: "text",
      reactions: {},
    },
    {
      id: "jk-03",
      content: "See you tomorrow morning!",
      timestamp: day(2),
      sender_id: "user-jake-001",
      type: "text",
      reactions: { "💪": 1 },
    },
  ],
};

// ──────────────────────────────────────────────
// lastRead timestamps for unread divider demo
// Called by mockApi when messages are fetched
// ──────────────────────────────────────────────
export const MOCK_LAST_READ = {
  "chat-sarah-001": min(8),   // divider before the sunset photo
  "chat-alex-001": hr(1.5),   // divider before "GoPro" message
  "chat-emma-001": hr(1.2),   // divider before "Are you coming..."
};
