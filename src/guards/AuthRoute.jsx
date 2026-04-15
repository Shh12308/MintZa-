import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AuthRoute({ children }) {
  export default function AuthRoute({ children }) {
  const auth = useAuth();

  if (!auth) {
    return null; // or <div>Loading...</div>
  }

  return auth.isAuthenticated ? children : <Navigate to="/login" />;
}
