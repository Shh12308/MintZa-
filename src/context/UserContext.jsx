import React, { createContext, useContext, useEffect, useState } from "react";

/**
 * Global user context
 */
export const UserContext = createContext(null);

/**
 * Hook to access user state
 */
export const useUser = () => useContext(UserContext);

/**
 * Provider wrapper
 */
export const UserProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  /**
   * Load user from localStorage (client-side only)
   * Prevents Vercel / SSR crashes
   */
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const storedUser = localStorage.getItem("currentUser");
      if (storedUser) {
        setCurrentUser(JSON.parse(storedUser));
      }
    } catch (err) {
      localStorage.removeItem("currentUser");
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Login / switch user
   */
  const switchUser = (user) => {
    setCurrentUser(user);
    if (typeof window !== "undefined") {
      localStorage.setItem("currentUser", JSON.stringify(user));
    }
  };

  /**
   * Logout user
   */
  const logout = () => {
    setCurrentUser(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem("currentUser");
    }
  };

  return (
    <UserContext.Provider
      value={{
        currentUser,
        switchUser,
        logout,
        isLoggedIn: !!currentUser,
        loading
      }}
    >
      {children}
    </UserContext.Provider>
  );
};
