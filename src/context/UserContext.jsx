// src/context/UserContext.jsx
import React, { createContext, useContext, useEffect, useState } from "react";
import { BACKEND } from "../utils/api";

const UserContext = createContext(null);
export const useUser = () => useContext(UserContext);

export function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  useEffect(() => {
    (async () => {
      try {
        const me = await api("/auth/me", { method: "GET" });
        if (me && !me.error) setUser(me);
      } catch (err) {
        setUser(null);
      }
    })();
  }, []);
  return <UserContext.Provider value={{ user, setUser }}>{children}</UserContext.Provider>;
}
