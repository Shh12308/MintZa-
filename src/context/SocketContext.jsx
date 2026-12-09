import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { io } from "socket.io-client";
import { BACKEND } from "../utils/api";

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);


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
