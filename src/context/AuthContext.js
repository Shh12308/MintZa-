import { createContext, useContext, useState, useEffect } from "react";
import { BACKEND } from "../utils/api";

const AuthContext = createContext(undefined);

const getTokenEntry = () => {
  const keys = [
    "mintza_token",
    "token",
    "accessToken",
    "access_token",
    "authToken",
  ];

  for (const key of keys) {
    const token = localStorage.getItem(key);
    if (token) return { key, token };
  }

  return null;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    
const fetchUser = async () => {
  const tokenEntry = getTokenEntry();

  if (!tokenEntry) {
    if (!cancelled) setLoading(false);
    return;
  }

  const { key: tokenKey, token } = tokenEntry;

  try {
    const res = await fetch(`${BACKEND}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    // Only delete the token if the server explicitly rejects it.
    if (res.status === 401 || res.status === 403) {
      if (!cancelled) {
        setUser(null);
        localStorage.removeItem(tokenKey);
      }
      return;
    }

    // Network/server errors should NOT delete the token.
    if (!res.ok) {
      throw new Error(`Session validation failed (${res.status})`);
    }

    const data = await res.json();

    if (!cancelled) {
      setUser(data.user || null);
    }
  } catch (err) {
    console.error("Failed to restore authenticated session:", err);

    // Keep the token. A temporary connection problem isn't a logout.
    if (!cancelled) {
      setUser(null);
    }
  } finally {
    if (!cancelled) setLoading(false);
  }
};

    fetchUser();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (email, password) => {
  const res = await fetch(`${BACKEND}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();

  console.log("LOGIN DEBUG:", {
  status: res.status,
  error: data.error || data.message || null,
  hasToken: Boolean(data.token),
  hasUser: Boolean(data.user),
  responseKeys: Object.keys(data),
});

  if (!res.ok) {
    throw new Error(data.error || data.message || "Login failed");
  }

  if (!data.token || !data.user) {
    throw new Error("Backend did not return the authentication token.");
  }

  localStorage.setItem("mintza_token", data.token);
  localStorage.setItem("activeAccount", JSON.stringify(data.user));

  console.log(
    "TOKEN SAVED:",
    Boolean(localStorage.getItem("mintza_token"))
  );

  setUser(data.user);

  return data;
};

  const logout = () => {
    localStorage.removeItem("mintza_token");
    localStorage.removeItem("token");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("access_token");
    localStorage.removeItem("authToken");
    localStorage.removeItem("activeAccount");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        login,
        logout,
        loading,
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }

  return context;
};
