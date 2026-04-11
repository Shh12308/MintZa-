import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function Callback() {
  const navigate = useNavigate();

  // 🔗 BACKEND BASE URL
  const API_BASE = "https://your-backend-domain.com";

  useEffect(() => {
  const run = async () => {
    try {
      const token = localStorage.getItem("token");

      const res = await fetch(`${API_BASE}/api/user/access`, {
        method: "GET",
        credentials: "include",
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : undefined,
      });

      if (res.status === 401) {
        navigate("/login", { replace: true });
        return;
      }

      const data = await res.json();

      // 🔒 Security checks (unchanged)
      if (data.locked) {
        navigate("/locked", {
          replace: true,
          state: { retryAfter: data.retryAfter },
        });
        return;
      }

      if (data.suspended) {
        navigate("/appeal", { replace: true });
        return;
      }

      if (data.verifyDevice) {
        navigate("/verify-device", { replace: true });
        return;
      }

      // ✅ NEW: AGE CHECK
      const age = data.age;

      if (age !== undefined && age <= 12) {
        navigate("/kids", { replace: true });
        return;
      }

      // ✅ Continue normal flow for 13+
      const { hasSubscription, hasProfiles } = data;

      if (!hasSubscription) {
        navigate("/subscribe", { replace: true });
        return;
      }

      if (!hasProfiles) {
        navigate("/profiles/create", { replace: true });
        return;
      }

      // 🔥 FINAL DESTINATION (13+ users)
      navigate("/", { replace: true });

    } catch (err) {
      console.error("Callback error:", err);
      navigate("/login", { replace: true });
    }
  };

  run();
}, [navigate]);
  
  return (
    <div style={container}>
      <svg width="64" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r="45"
          stroke="#facc15"
          strokeWidth="8"
          fill="none"
        />
      </svg>
      <h3>Loading your account…</h3>
    </div>
  );
}

const container = {
  height: "100vh",
  display: "grid",
  placeItems: "center",
  background: "#0d0f14",
  color: "#facc15",
};
