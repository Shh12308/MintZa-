import { createContext, useContext } from "react";

export const CallContext = createContext();

export function useCall() {
  return useContext(CallContext);
}
