import { useEffect, useRef } from 'react';
import { socket } from '../utils/socket';

/**
 * Custom hook to listen to Socket.io events with automatic cleanup.
 * 
 * @param {string} eventName - The event name to listen for (e.g., 'gift-received')
 * @param {function} callback - The function to run when the event fires
 * @param {Array} dependencies - Optional: Re-run effect if these variables change
 */
export const useSocketEvent = (eventName, callback, dependencies = []) => {
  const savedCallback = useRef();

  // Keep callback ref up to date without re-running the effect
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    // Define the listener
    const listener = (...args) => {
      if (savedCallback.current) {
        savedCallback.current(...args);
      }
    };

    // Subscribe
    socket.on(eventName, listener);

    // Cleanup function (Unsubscribe when component unmounts)
    return () => {
      socket.off(eventName, listener);
    };
  }, [eventName, ...dependencies]);
  
  // Optional: Return the socket instance if you need to emit inside the component
  return socket;
};
