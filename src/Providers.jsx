import React from "react";
import { AuthProvider } from "./context/AuthContext";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

// Create one shared QueryClient for the application
const queryClient = new QueryClient();

export default function Providers({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {children}
      </AuthProvider>
    </QueryClientProvider>
  );
}
