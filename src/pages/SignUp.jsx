import React, { useState } from "react";

export default function SignupPage() {
  const API_BASE = "https://quick-r4k5.onrender.com"; // Change if needed
  const [status, setStatus] = useState("");

  const handleSignup = async (e) => {
    e.preventDefault();

    const username = e.target.username.value.trim();
    const email = e.target.email.value.trim().toLowerCase();
    const password = e.target.password.value;

    // ❌ BLOCK admin domain emails for sign-up
    if (email.endsWith("@mintza.xyz")) {
      return setStatus("❌ This email domain is reserved for MintZa staff only.");
    }

    setStatus("Checking username and email...");

    // Check duplicates
    const resCheck = await fetch(
      `${API_BASE}/check-user?username=${username}&email=${email}`
    );
    const checkData = await resCheck.json();

    if (checkData.usernameExists)
      return setStatus("❌ Username already taken");

    if (checkData.emailExists)
      return setStatus("❌ Email already registered");

    setStatus("Creating account...");

    // Create the user
    const res = await fetch(`${API_BASE}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      return setStatus("❌ " + (data.error || "Signup failed"));
    }

    setStatus("✅ Account created! Redirecting to login...");
    setTimeout(() => {
      window.location.href = "/login";
    }, 1200);
  };

  const oauthLogin = (provider) => {
    window.location.href = `${API_BASE}/auth/${provider}`;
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
        }}
      >
        <h2
          style={{
            fontSize: "2.5rem",
            fontWeight: "800",
            color: "#facc15",
          }}
        >
          Create Your MintZa Account
        </h2>

        <p style={{ color: "#9ca3af", marginBottom: "20px" }}>
          {status || "Choose a sign-up method"}
        </p>

        {/* OAuth Buttons */}
        <div className="space-y-3 mb-6">
          <button
            onClick={() => oauthLogin("google")}
            style={{
              background: "#ef4444",
              width: "100%",
              padding: "12px",
              borderRadius: "12px",
            }}
          >
            Continue with Google
          </button>

          <button
            onClick={() => oauthLogin("github")}
            style={{
              background: "#1f2937",
              width: "100%",
              padding: "12px",
              borderRadius: "12px",
            }}
          >
            Continue with GitHub
          </button>

          <button
            onClick={() => oauthLogin("discord")}
            style={{
              background: "#6366f1",
              width: "100%",
              padding: "12px",
              borderRadius: "12px",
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
          <span style={{ flex: 1, borderBottom: "1px solid #666" }} />
          <span style={{ margin: "0 10px" }}>or</span>
          <span style={{ flex: 1, borderBottom: "1px solid #666" }} />
        </div>

        {/* Manual Sign-Up */}
        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Username</label>
            <input
              name="username"
              required
              placeholder="Your username"
              style={inputStyle}
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Email</label>
            <input
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              style={inputStyle}
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Password</label>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              placeholder="********"
              style={inputStyle}
            />
          </div>

          <button
            type="submit"
            style={{
              background: "#facc15",
              color: "#111827",
              width: "100%",
              padding: "14px",
              borderRadius: "12px",
              fontWeight: "600",
            }}
          >
            Sign Up
          </button>
        </form>

        <div style={{ marginTop: "15px" }}>
          <a href="/login" style={{ color: "#facc15" }}>
            Already have an account?
          </a>
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width: "100%",
  padding: "14px",
  borderRadius: "12px",
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.2)",
  color: "#f1f1f1",
};
