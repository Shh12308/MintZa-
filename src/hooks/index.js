// src/hooks/index.js

// Import React hooks
export { useState, useEffect, useRef, useContext, useCallback, useMemo } from 'react';

// Stub implementations for custom hooks
export const useSearchHistory = () => ({
  history: [],
  addToHistory: () => {},
  clearHistory: () => {},
  removeFromHistory: () => {}
});

export const useAnalytics = () => ({
  trackEvent: () => {},
  trackPageView: () => {},
  trackConversion: () => {}
});

export const useAuth = () => ({
  user: null,
  login: () => {},
  logout: () => {},
  register: () => {},
  updateProfile: () => {}
});

export const useNotifications = () => ({
  notifications: [],
  addNotification: () => {},
  removeNotification: () => {},
  markAsRead: () => {}
});

export const useWatchHistory = () => ({
  history: [],
  addToHistory: () => {},
  clearHistory: () => {},
  removeFromHistory: () => {}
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

// Re-export existing hooks
export { default as useIntersectionObserver } from './useIntersectionObserver';
export { default as useLocalStorage } from './useLocalStorage';
export { default as useTheme } from './useTheme';
export { default as useOnlineStatus } from './useOnlineStatus';
