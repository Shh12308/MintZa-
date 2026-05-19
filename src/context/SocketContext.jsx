import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { io } from "socket.io-client";

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  const BACKEND =
    process.env.REACT_APP_BACKEND_URL || "https://api.mintza.xyz";

  useEffect(() => {
    const token = localStorage.getItem("mintza_token");
    if (!token) return;

    const serverUrl = BACKEND.replace("/api", "");

    socketRef.current = io(serverUrl, {
      auth: { token },
      transports: ["websocket"],
    });

    const handleConnect = () => {
      setConnected(true);
      console.log("Socket Connected");
    };

    socketRef.current.on("connect", handleConnect);

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider
      value={{ socket: socketRef.current, connected }}
    >
      {children}
    </SocketContext.Provider>
  );
}
