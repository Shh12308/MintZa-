import { createContext, useContext, useState } from "react";

export const CallContext = createContext();

export function CallOverlayProvider({ children }) {
  const [callState, setCallState] = useState(null);

  return (
    <CallContext.Provider value={{ callState, setCallState }}>
      {children}
    </CallContext.Provider>
  );
}

export function useCall() {
  return useContext(CallContext);
}
