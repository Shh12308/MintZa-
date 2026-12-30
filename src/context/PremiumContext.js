
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from 'react';

import { BACKEND } from '../utils/api';

const PremiumContext = createContext();

export const usePremium = () => useContext(PremiumContext);

export const PremiumProvider = ({ children }) => {
  const [userTier, setUserTier] = useState('free');
  const [theme, setTheme] = useState(null);

  // Convert membership names into consistent access levels.
  const normaliseTier = (tier) => {
    const value = String(tier || 'free').toLowerCase();

    if (['monthly', 'yearly', 'plus', 'premium'].includes(value)) {
      return 'plus';
    }

    if (value === 'elite') {
      return 'elite';
    }

    return 'free';
  };

  // Apply supported custom theme colours.
  const applyTheme = (themeColors) => {
    if (!themeColors || typeof themeColors !== 'object') return;

    const root = document.documentElement;

    if (themeColors.primary) {
      root.style.setProperty('--accent-color', themeColors.primary);
    }

    if (themeColors.background) {
      root.style.setProperty('--bg-primary', themeColors.background);
    }

    setTheme(themeColors);
  };

  // Check whether the current membership includes a feature.
  const checkAccess = (requiredTier = 'free') => {
    const tierLevels = {
      free: 0,
      plus: 1,
      premium: 1,
      monthly: 1,
      yearly: 1,
      elite: 2,
    };

    const currentLevel = tierLevels[userTier] ?? 0;
    const requiredLevel = tierLevels[normaliseTier(requiredTier)] ?? 0;

    return currentLevel >= requiredLevel;
  };

  useEffect(() => {
    const fetchUserData = async () => {
      const token = localStorage.getItem('mintza_token');

      if (!token) {
        setUserTier('free');
        return;
      }

      try {
        const res = await fetch(`${BACKEND}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) return;

        const response = await res.json();
        const userData = response.user || response;

        const membership = normaliseTier(
          userData.subscription_plan ||
          userData.subscriptionTier ||
          userData.subscription_tier ||
          userData.role
        );

        setUserTier(membership);

        if (userData.customTheme) {
          applyTheme(userData.customTheme);
        }
      } catch (err) {
        console.error('Failed to load membership details:', err);
      }
    };

    fetchUserData();
  }, []);

  return (
    <PremiumContext.Provider
      value={{
        userTier,
        checkAccess,
        applyTheme,
        theme,
        isPlus: userTier === 'plus' || userTier === 'elite',
        isElite: userTier === 'elite',
      }}
    >
      {children}
    </PremiumContext.Provider>
  );
};
