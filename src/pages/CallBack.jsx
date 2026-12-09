import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BACKEND } from "../utils/api";
import { useAuth } from "../context/AuthContext";

export default function Callback() {
  const navigate = useNavigate();
  const { setUser } = useAuth();

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const token =
          localStorage.getItem("mintza_token") ||
          localStorage.getItem("token");

        if (!token) {
          throw new Error("Registration token was not found.");
        }

        const res = await fetch(`${BACKEND}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();

        if (!res.ok || !data.user) {
          throw new Error(
            data.error || "Could not verify the new account."
          );
        }

        if (cancelled) return;

        localStorage.setItem("mintza_token", token);
        localStorage.setItem("mintza_user", JSON.stringify(data.user));
        localStorage.setItem("activeAccount", JSON.stringify(data.user));

        setUser(data.user);

        navigate(
          data.user.is_kid || data.user.is_kids ? "/kids" : "/",
          { replace: true }
        );
      } catch (err) {
        console.error("Registration callback error:", err);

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

  return (
    <div style={container}>
      <h3>Setting up your account…</h3>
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
