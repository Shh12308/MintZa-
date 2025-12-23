import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function Callback() {
  const navigate = useNavigate();

  useEffect(() => {
    const run = async () => {
      try {
        const token = localStorage.getItem("token");

        const res = await fetch(
          "/api/user/access",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`
            },
            credentials: "include"
          }
        );

        if (!res.ok) {
          navigate("/login");
          return;
        }

        const {
          hasSubscription,
          hasProfiles
        } = await res.json();

        // ❌ No subscription → pricing
        if (!hasSubscription) {
          navigate("/subscribe");
          return;
        }

        // 🟡 Subscribed, no profiles yet
        if (!hasProfiles) {
          navigate("/profiles/create");
          return;
        }

        // 🟢 Subscribed + profiles
        navigate("/profiles");

      } catch (err) {
        console.error(err);
        navigate("/login");
      }
    };

    run();
  }, [navigate]);

  return (
    <div style={{ height: "100vh", display: "grid", placeItems: "center" }}>
      <h3>Loading your account…</h3>
    </div>
  );
}
