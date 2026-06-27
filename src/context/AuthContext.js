import { createContext, useContext, useState, useEffect } from "react";
import { BACKEND } from "../utils/api"; // Connected to your central API

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("authToken"); // FIXED: Was "mintza_token"

    const fetchUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const data = await api.get("/api/auth/me"); // FIXED: Using api.js
        setUser(data.user);
      } catch (err) {
        localStorage.removeItem("authToken"); // FIXED: Was "mintza_token"
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  const login = async (email, password) => {
    // Login usually needs raw fetch because we don't have the token yet
    const BACKEND_URL =
      process.env.REACT_APP_BACKEND_URL || "https://api.mintza.xyz";
      
    const res = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) throw new Error(await res.text());

    const data = await res.json();
    localStorage.setItem("authToken", data.token); // FIXED: Was "mintza_token"
    setUser(data.user);

    return data;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("authToken"); // FIXED: Was "mintza_token"
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
