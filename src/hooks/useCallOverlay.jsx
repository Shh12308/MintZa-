import { useState, useEffect, useCallback } from 'react';

/**
 * useCallOverlay hook
 * Manages the visibility and state of a call overlay in a React app.
 *
 * @param {Object} options - Optional initial configuration
 * @param {boolean} options.initialVisible - initial visibility state
 * @param {Object} options.initialCall - optional initial call data
 *
 * @returns {Object} overlay state and control functions
 */
export function useCallOverlay({ initialVisible = false, initialCall = null } = {}) {
  const [isVisible, setIsVisible] = useState(initialVisible);
  const [currentCall, setCurrentCall] = useState(initialCall);

  // Show overlay
  const showOverlay = useCallback((callData) => {
    if (callData) setCurrentCall(callData);
    setIsVisible(true);
  }, []);

  // Hide overlay
  const hideOverlay = useCallback(() => {
    setIsVisible(false);
    setCurrentCall(null);
  }, []);

  // Toggle overlay
  const toggleOverlay = useCallback(() => {
    setIsVisible((prev) => !prev);
  }, []);

  // Optional: auto-hide overlay after a certain time
  const autoHide = useCallback((ms = 5000) => {
    if (!isVisible) return;
    const timer = setTimeout(() => {
      hideOverlay();
    }, ms);
    return () => clearTimeout(timer);
  }, [isVisible, hideOverlay]);

  return {
    isVisible,
    currentCall,
    showOverlay,
    hideOverlay,
    toggleOverlay,
    autoHide,
    setCurrentCall,
  };
}
