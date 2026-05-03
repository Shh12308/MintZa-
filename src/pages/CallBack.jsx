import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BACKEND } from "../utils/api";

export default function Callback() {
  const navigate = useNavigate();

  useEffect(() => {
    const run = async () => {
      try {
        const token = localStorage.getItem("token");

        const res = await fetch(`${BACKEND}/api/user/access`, {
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

        // ✅ ONLY CHECK THIS
        if (data.is_kid) {
          navigate("/kids", { replace: true });
        } else {
          navigate("/", { replace: true });
        }

      } catch (err) {
        console.error("Callback error:", err);
        navigate("/login", { replace: true });
      }
    };

    run();
  }, [navigate]);

  return (
    <div style={container}>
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
