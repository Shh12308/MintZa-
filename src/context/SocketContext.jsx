import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { BACKEND } from "../utils/api"; // Using the correct Vite env var

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // 1. Initialize Socket
    const token = localStorage.getItem("mintza_token");
    // Note: We remove the '/api' from BACKEND for the WebSocket connection if necessary
    const serverUrl = BACKEND.replace("/api", ""); 
    
    socketRef.current = io(serverUrl, {
      auth: { token },
      transports: ["websocket"],
    });

    // 2. Handle Connection
    const handleConnect = () => {
      setConnected(true);
      console.log("Socket Connected");
      
      // ✅ SAFE: Emit admin_register here, only when connected
      // You might want to check if the user is an admin first via AuthContext
      socketRef.current.emit("admin_register");
    };

    const handleDisconnect = () => {
      setConnected(false);
      console.log("Socket Disconnected");
    };

    socketRef.current.on("connect", handleConnect);
    socketRef.current.on("disconnect", handleDisconnect);

    // 3. Cleanup
    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected }}>
      {children}
    </SocketContext.Provider>
  );
}
