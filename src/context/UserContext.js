import { createContext, useContext, useEffect, useState } from "react";

export const UserContext = createContext(null);

export const useUser = () => useContext(UserContext);

export const UserProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("currentUser");
      if (storedUser) setCurrentUser(JSON.parse(storedUser));
    } catch {
      localStorage.removeItem("currentUser");
    } finally {
      setLoading(false);
    }
  }, []);

  const switchUser = (user) => {
    setCurrentUser(user);
    localStorage.setItem("currentUser", JSON.stringify(user));
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem("currentUser");
  };

  return (
    <UserContext.Provider
      value={{
        currentUser,
        switchUser,
        logout,
        isLoggedIn: !!currentUser,
        loading,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};
