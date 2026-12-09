import React, { createContext, useContext, useState, useEffect } from 'react';
import { BACKEND } from '../utils/api';

const PremiumContext = createContext();

export const usePremium = () => useContext(PremiumContext);

export const PremiumProvider = ({ children }) => {
  const [userTier, setUserTier] = useState('free'); // free, monthly, yearly, elite
  const [theme, setTheme] = useState(null);
  const BACKEND_URL = BACKEND;

  useEffect(() => {
    const fetchUserData = async () => {
      const token = localStorage.getItem('authToken');
      if (!token) return;

      try {
        const res = await fetch(`${BACKEND_URL}/api/user/settings`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        
        if (data.subscriptionTier) setUserTier(data.subscriptionTier);
        if (data.customTheme) applyTheme(data.customTheme);
      } catch (err) {
        console.error("Failed to fetch user settings", err);
      }
    };

    fetchUserData();
  }, []);

  // Feature: Apply Custom Themes
  const applyTheme = (themeColors) => {
    const root = document.documentElement;
    if (themeColors.primary) root.style.setProperty('--accent-color', themeColors.primary);
    if (themeColors.background) root.style.setProperty('--bg-primary', themeColors.background);
    // Update other vars as needed
    setTheme(themeColors);
  };

  const checkAccess = (requiredTier) => {
    const tierValue = { 'free': 0, 'monthly': 1, 'yearly': 2, 'elite': 3 };
    return tierValue[userTier] >= tierValue[requiredTier];
  };

  return (
    <PremiumContext.Provider value={{ userTier, checkAccess, applyTheme, theme }}>
      {children}
    </PremiumContext.Provider>
  );
};
