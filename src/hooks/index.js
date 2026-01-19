// Stub implementations for hooks
export const useSearchHistory = () => ({
  history: [],
  addToHistory: () => {},
  clearHistory: () => {}
});

export const useAnalytics = () => ({
  trackEvent: () => {},
  trackPageView: () => {}
});

export const useAuth = () => ({
  user: null,
  login: () => {},
  logout: () => {}
});

export const useNotifications = () => ({
  notifications: [],
  addNotification: () => {},
  removeNotification: () => {}
});

export const useWatchHistory = () => ({
  history: [],
  addToHistory: () => {},
  clearHistory: () => {}
});

export const useWatchLater = () => [
  [],
  () => {},
  () => {}
];

export const useLikes = () => [
  [],
  () => {},
  () => {}
];

export const useTrending = () => [];

export const useRecommendations = () => [];

export const useKeyboardShortcuts = () => {};

export const useInfiniteScroll = () => ({});

// Add useCallback export
export { useCallback } from 'react';
