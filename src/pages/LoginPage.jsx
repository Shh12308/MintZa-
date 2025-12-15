import React, { useState } from "react";

export default function LoginPage() {
  const API_BASE = "https://your-backend-domain.com"; // change this

  const [status, setStatus] = useState("");
  const [showAppeal, setShowAppeal] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  const [appealEmail, setAppealEmail] = useState("");
  const [appealPhone, setAppealPhone] = useState("");
  const [appealReason, setAppealReason] = useState("");
  const [appealStatus, setAppealStatus] = useState("");

  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStatus, setForgotStatus] = useState("");

  // GET DEVICE ID (local fingerprint fallback)
  const getDeviceId = () => {
    let id = localStorage.getItem("device_id");
    if (!id) {
      id = "dev-" + Math.random().toString(36).substring(2) + Date.now();
      localStorage.setItem("device_id", id);
    }
    return id;
  };

  // -----------------------------
  // Login
  // -----------------------------
  const handleLogin = async (e) => {
    e.preventDefault();

    const identifier = e.target.identifier.value.trim();
    const password = e.target.password.value;
    const device_id = getDeviceId();

    setStatus("Checking account status...");

    // 🚫 Check if suspended/ banned
    const resCheck = await fetch(
      `${API_BASE}/check-ban?identifier=${identifier}&device_id=${device_id}`
    );
    const banData = await resCheck.json();

    if (banData.banned || banData.suspended) {
      setShowAppeal(true);
      setStatus("❌ Your account is suspended/banned.");
      return;
    }

    // Continue login
    setStatus("Logging in...");

    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, device_id }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("❌ " + (data.error || "Login failed"));
        return;
      }

      saveAccount(data.user);

      // Admin detection
      if (identifier.endsWith("@mintza.xyz")) {
        setStatus("Admin detected — redirecting...");
        window.location.href = "/admin-dashboard";
        return;
      }

      // Normal user login
      setStatus("Login successful!");
      window.location.href = "/";
    } catch (err) {
      setStatus("❌ Network error");
    }
  };

  // -----------------------------
  // OAuth Login
  // -----------------------------
  const loginWithProvider = (provider) => {
    const device_id = getDeviceId();
    setStatus(`Redirecting to ${provider}...`);
    window.location.href = `${API_BASE}/auth/${provider}?deviceID=${device_id}`;
  };

  const saveAccount = (user) => {
    localStorage.setItem("activeAccount", JSON.stringify(user));
  };

  // -----------------------------
  // Ban Appeal
  // -----------------------------
  const submitAppeal = async () => {
    setAppealStatus("Submitting appeal...");

    const response = await fetch(`${API_BASE}/appeal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: appealEmail,
        phone: appealPhone,
        reason: appealReason,
        device_id: getDeviceId(),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      setAppealStatus("❌ " + data.error);
    } else {
      setAppealStatus("✅ Appeal submitted — allow 1–5 days for review.");
    }
  };

  // -----------------------------
  // Forgot Password
  // -----------------------------
  const submitForgotPassword = async () => {
    if (!forgotEmail) return setForgotStatus("❌ Please enter your email");

    setForgotStatus("Sending reset link...");

    try {
      const res = await fetch(`${API_BASE}/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });

      const data = await res.json();

      if (!res.ok) {
        setForgotStatus("❌ " + (data.error || "Failed to send"));
      } else {
        setForgotStatus("✅ Reset link sent! Check your email.");
      }
    } catch (err) {
      setForgotStatus("❌ Network error");
    }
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
          width: "100%",
          maxWidth: "400px",
          textAlign: "center",
        }}
      >
        <h2 style={{ fontSize: "2.5rem", fontWeight: "800", color: "#facc15" }}>
          MintZa Login
        </h2>

        <p style={{ marginBottom: "20px" }}>{status}</p>

        {/* OAuth Buttons */}
        <button onClick={() => loginWithProvider("google")} style={oauthBtn}>
          Continue with Google
        </button>
        <button onClick={() => loginWithProvider("github")} style={oauthBtn}>
          Continue with GitHub
        </button>
        <button onClick={() => loginWithProvider("discord")} style={oauthBtn}>
          Continue with Discord
        </button>

        <div style={divider}>or</div>

        <form onSubmit={handleLogin}>
          <input required name="identifier" placeholder="Email or Username" style={input} />
          <input required type="password" name="password" placeholder="Password" style={input} />
          <button type="submit" style={submitBtn}>Log In</button>
        </form>

        {/* Forgot Password Link */}
        <p style={{ marginTop: "10px" }}>
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); setShowForgot(true); }}
            style={{ color: "#facc15" }}
          >
            Forgot Password?
          </a>
        </p>
      </div>

      {/* 🚨 Appeal Modal */}
      {showAppeal && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <h2 style={{ color: "#facc15" }}>Appeal Suspension / Ban</h2>
            <input placeholder="Account Email" value={appealEmail} onChange={(e) => setAppealEmail(e.target.value)} style={input} />
            <input placeholder="Phone Number" value={appealPhone} onChange={(e) => setAppealPhone(e.target.value)} style={input} />
            <textarea placeholder="Explain what happened" value={appealReason} onChange={(e) => setAppealReason(e.target.value)} style={{ ...input, height: "80px" }} />
            <button onClick={submitAppeal} style={submitBtn}>Submit Appeal</button>
            <p style={{ marginTop: "10px" }}>{appealStatus}</p>
            <button onClick={() => setShowAppeal(false)} style={{ ...submitBtn, marginTop: "10px", background: "#555" }}>Close</button>
          </div>
        </div>
      )}

      {/* 🔑 Forgot Password Modal */}
      {showForgot && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <h2 style={{ color: "#facc15" }}>Reset Password</h2>
            <input
              placeholder="Enter your account email"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              style={input}
            />
            <button onClick={submitForgotPassword} style={submitBtn}>Send Reset Link</button>
            <p style={{ marginTop: "10px" }}>{forgotStatus}</p>
            <button onClick={() => setShowForgot(false)} style={{ ...submitBtn, marginTop: "10px", background: "#555" }}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

// -----------------------------
// Styles
// -----------------------------
const oauthBtn = {
  width: "100%",
  padding: "12px",
  borderRadius: "12px",
  marginBottom: "10px",
};

const divider = {
  margin: "15px 0",
  opacity: 0.6,
};

const input = {
  width: "100%",
  padding: "14px",
  marginBottom: "12px",
  borderRadius: "12px",
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.2)",
  color: "#fff",
};

const submitBtn = {
  width: "100%",
  padding: "14px",
  borderRadius: "12px",
  background: "#facc15",
  color: "#111",
  fontWeight: "800",
};

const modalOverlay = {
  position: "fixed",
  top: 0, left: 0, width: "100%", height: "100%",
  background: "rgba(0,0,0,0.75)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
};

const modalBox = {
  background: "#111827",
  padding: "30px",
  width: "90%",
  maxWidth: "400px",
  borderRadius: "16px",
  textAlign: "center",
};
