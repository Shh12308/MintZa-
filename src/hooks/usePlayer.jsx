/* ---------------- usePlayer Hook ---------------- */
import { useContext } from "react";
import { UnifiedVideoContext } from "./UnifiedVideoContext";

export const usePlayer = () => {
  const context = useContext(UnifiedVideoContext);
  if (!context) {
    throw new Error("usePlayer must be used inside UnifiedVideoProvider");
  }
  return context;
};
