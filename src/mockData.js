// src/mockData.js

export const mockVideos = [
  {
    id: '1',
    title: 'Exploring the React Hooks Ecosystem',
    thumbnail: 'https://picsum.photos/seed/video1/400/225',
    channelName: 'Code with Shh',
    channelId: 'ch1',
    views: 123456,
    createdAt: new Date('2023-10-01'),
    likes: 9876,
    dislikes: 123,
    liked: false,
    disliked: false,
    qualitySources: {
      vp9: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
    },
    isPremium: false
  },
  {
    id: '2',
    title: 'Building a Scalable API with Node.js',
    thumbnail: 'https://picsum.photos/seed/video2/400/225',
    channelName: 'Backend Basics',
    channelId: 'ch2',
    views: 78901,
    createdAt: new Date('2023-10-15'),
    likes: 5432,
    dislikes: 98,
    liked: true,
    disliked: false,
    qualitySources: {
      mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
    },
    isPremium: true
  },
  {
    id: '3',
    title: 'The Future of Web Development: WebAssembly',
    thumbnail: 'https://picsum.photos/seed/video3/400/225',
    channelName: 'Tech Forward',
    channelId: 'ch3',
    views: 234567,
    createdAt: new Date('2023-11-01'),
    likes: 11234,
    dislikes: 55,
    liked: false,
    disliked: false,
    qualitySources: {
      vp9: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4'
    },
    isPremium: false
  }
];

export const mockLivestreams = [
  {
    id: 'live1',
    title: 'Live Coding: Building a React Component',
    thumbnail: 'https://picsum.photos/seed/live1/400/225',
    channelName: 'Code with Shh',
    channelId: 'ch1',
    createdAt: new Date(),
    isLive: true
  }
];

export const mockSubscriptions = [
  { id: 'ch1', name: 'Code with Shh', avatar: 'https://picsum.photos/seed/ch1/24/24', isLive: true },
  { id: 'ch2', name: 'Backend Basics', avatar: 'https://picsum.photos/seed/ch2/24/24', isLive: false },
  { id: 'ch3', name: 'Tech Forward', avatar: 'https://picsum.photos/seed/ch3/24/24', isLive: false },
];
