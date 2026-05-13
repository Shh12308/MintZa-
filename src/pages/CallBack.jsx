import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BACKEND } from "../utils/api";

export default function Callback() {
  const navigate = useNavigate();

  useEffect(() => {
    const run = async () => {
      try {
        const token = localStorage.getItem("token");

        let res = await fetch(`${BACKEND}/api/user/access`, {
          method: "GET",
          credentials: "include",
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : undefined,
        });

        // ✅ IF USER DOESN’T EXIST → CREATE THEM
        if (res.status === 401) {
          console.log("User not found, creating account...");

          const createRes = await fetch(`${BACKEND}/api/auth/create`, {
            method: "POST",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          });

          if (!createRes.ok) {
            throw new Error("Account creation failed");
          }

          // retry access after creating account
          res = await fetch(`${BACKEND}/api/user/access`, {
            method: "GET",
            credentials: "include",
            headers: token
              ? { Authorization: `Bearer ${token}` }
              : undefined,
          });
        }

        const data = await res.json();

        // ✅ STORE USER (optional but recommended)
        localStorage.setItem("activeAccount", JSON.stringify(data));

        // ✅ ROUTE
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
