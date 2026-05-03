// AuthCallback.jsx
import { useEffect } from "react";

export default function AuthCallBack() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (token) {
      localStorage.setItem("mintza_token", token);
      window.location.href = "/";
    } else {
      window.location.href = "/login";
    }
  }, []);

  return <div style={{ color: "white" }}>Logging you in...</div>;
}
