import React, { useState } from "react";

export default function LoginPage() {
  const API_BASE = "https://your-backend-domain.com"; // change this
  const [status, setStatus] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    const identifier = e.target.identifier.value.trim();
    const password = e.target.password.value;

    setStatus("Logging in...");

    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("❌ " + (data.error || "Login failed"));
        return;
      }

      saveAccount(data.user);

      // ADMIN DETECTION AND ROLE-BASED REDIRECTION
      if (identifier.endsWith("@mintza.xyz")) {
        setStatus("✅ Admin detected — redirecting...");

        // Role can come from backend as `data.user.role` (admin, cs, finance, etc.)
        const role = data.user.role || "admin";

        switch (role.toLowerCase()) {
          case "admin":
            window.location.href = "/admin-dashboard";
            break;
          case "cs":
            window.location.href = "/cs-dashboard";
            break;
          case "finance":
            window.location.href = "/finance-dashboard";
            break;
          default:
            window.location.href = "/admin-dashboard"; // fallback
        }
        return;
      }

      // Normal user login
      setStatus("✅ Login successful!");
      window.location.href = "/";

    } catch (err) {
      setStatus("❌ Network error");
    }
  };

  const loginWithProvider = (provider) => {
    setStatus(`Redirecting to ${provider}...`);
    window.location.href = `${API_BASE}/auth/${provider}?redirectTo=${window.location.origin}/`;
  };

  const saveAccount = (user) => {
    let accounts = JSON.parse(localStorage.getItem("accounts")) || [];

    const newAcc = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role || "user", // save role too
    };

    if (!accounts.some((acc) => acc.id === newAcc.id)) {
      accounts.unshift(newAcc);
    }

    if (accounts.length > 5) accounts = accounts.slice(0, 5);

    localStorage.setItem("accounts", JSON.stringify(accounts));
    localStorage.setItem("activeAccount", JSON.stringify(newAcc));
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(135deg,#0d0f14,#1f2230)",
        color: "#f1f1f1",
        padding: "20px",
      }}
    >
      <div
        className="login-container"
        style={{
          background: "rgba(18,28,45,0.95)",
          padding: "40px",
          borderRadius: "2rem",
          boxShadow: "0 20px 60px rgba(0,170,255,0.4)",
          width: "100%",
          maxWidth: "400px",
          textAlign: "center",
          border: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <h2 style={{ fontSize: "2.5rem", fontWeight: "800", color: "#facc15" }}>
          MintZa Login
        </h2>

        <p style={{ color: "#9ca3af", marginBottom: "20px" }}>
          {status || "Choose a login method"}
        </p>

        {/* OAuth Buttons */}
        <div className="space-y-3 mb-6">
          <button
            onClick={() => loginWithProvider("google")}
            className="oauth-btn"
            style={{
              background: "#ef4444",
              color: "white",
              padding: "12px",
              borderRadius: "12px",
              width: "100%",
              cursor: "pointer",
            }}
          >
            Continue with Google
          </button>
          <button
            onClick={() => loginWithProvider("github")}
            className="oauth-btn"
            style={{
              background: "#1f2937",
              color: "white",
              padding: "12px",
              borderRadius: "12px",
              width: "100%",
              cursor: "pointer",
            }}
          >
            Continue with GitHub
          </button>
          <button
            onClick={() => loginWithProvider("discord")}
            className="oauth-btn"
            style={{
              background: "#6366f1",
              color: "white",
              padding: "12px",
              borderRadius: "12px",
              width: "100%",
              cursor: "pointer",
            }}
          >
            Continue with Discord
          </button>
        </div>

        <div
          className="divider"
          style={{
            display: "flex",
            alignItems: "center",
            margin: "20px 0",
            color: "#9ca3af",
          }}
        >
          <span style={{ flex: 1, borderBottom: "1px solid rgba(156,163,175,0.5)" }} />
          <span style={{ margin: "0 10px" }}>or</span>
          <span style={{ flex: 1, borderBottom: "1px solid rgba(156,163,175,0.5)" }} />
        </div>

        {/* Email + Password Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Email or Username</label>
            <input
              name="identifier"
              required
              placeholder="Enter email or username"
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: "12px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.2)",
                color: "#f1f1f1",
              }}
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Password</label>
            <input
              type="password"
              name="password"
              required
              placeholder="********"
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: "12px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.2)",
                color: "#f1f1f1",
              }}
            />
          </div>

          <button
            type="submit"
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: "12px",
              background: "#facc15",
              color: "#111827",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            Log In
          </button>
        </form>

        <div
          className="flex justify-between text-sm mt-4 text-gray-400"
          style={{ display: "flex", justifyContent: "space-between", marginTop: "10px" }}
        >
          <a href="#" style={{ color: "#facc15" }}>
            Forgot password?
          </a>
          <a href="/signup" style={{ color: "#facc15" }}>
            Create account
          </a>
        </div>
      </div>
    </div>
  );
}
