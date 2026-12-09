import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BACKEND } from "../utils/api";
import { useAuth } from "../context/AuthContext";

export default function AuthCallBack() {
  const navigate = useNavigate();
  const { setUser } = useAuth();

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const token = params.get("token");

        if (!token) {
          throw new Error("Authentication token was not provided.");
        }

        localStorage.setItem("mintza_token", token);

        const res = await fetch(`${BACKEND}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();

        if (!res.ok || !data.user) {
          throw new Error(
            data.error || "Could not verify your account."
          );
        }

        if (cancelled) return;

        localStorage.setItem("mintza_user", JSON.stringify(data.user));
        localStorage.setItem("activeAccount", JSON.stringify(data.user));

        setUser(data.user);

        navigate(
          data.user.is_kid || data.user.is_kids ? "/kids" : "/",
          { replace: true }
        );
      } catch (err) {
        console.error("OAuth callback error:", err);

        if (!cancelled) {
          navigate("/auth", { replace: true });
        }
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [navigate, setUser]);

  return <div style={{ color: "white" }}>Logging you in...</div>;
}
