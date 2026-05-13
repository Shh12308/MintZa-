import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const BACKEND_URL =
    process.env.REACT_APP_BACKEND_URL || "https://api.mintza.xyz";

  useEffect(() => {
    const token = localStorage.getItem("mintza_token"); // ✅ FIXED KEY

    const fetchUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(${BACKEND_URL}/api/auth/me, {
          headers: {
            Authorization: Bearer ${token}, // ✅ CORRECT
          },
        });

        if (!res.ok) throw new Error("Unauthorized");

        const data = await res.json();
        setUser(data.user);
      } catch (err) {
        console.error("Auth error:", err);
        localStorage.removeItem("mintza_token"); // ✅ FIXED
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [BACKEND_URL]);

  const login = async (email, password) => {
    const res = await fetch(${BACKEND_URL}/api/auth/login, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(errorText || "Login failed");
    }

    const data = await res.json();

    localStorage.setItem("mintza_token", data.token); // ✅ FIXED
    setUser(data.user);

    return data;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("mintza_token"); // ✅ FIXED
  };

  if (loading) return null; // ⚠️ THIS causes black screen if broken

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext)
