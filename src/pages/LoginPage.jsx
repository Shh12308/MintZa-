import React, { useState } from "react";

export default function LoginPage() {
  const API_BASE = "https://your-backend-domain.com"; // change this

  const [status, setStatus] = useState("");
  const [showAppeal, setShowAppeal] = useState(false);

  const [appealEmail, setAppealEmail] = useState("");
  const [appealPhone, setAppealPhone] = useState("");
  const [appealReason, setAppealReason] = useState("");
  const [appealStatus, setAppealStatus] = useState("");

  // GET DEVICE ID (local fingerprint fallback)
  const getDeviceId = () => {
    let id = localStorage.getItem("device_id");
    if (!id) {
      id = "dev-" + Math.random().toString(36).substring(2) + Date.now();
      localStorage.setItem("device_id", id);
    }
    return id;
  };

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

  const loginWithProvider = (provider) => {
    const device_id = getDeviceId();
    setStatus(`Redirecting to ${provider}...`);
    window.location.href = `${API_BASE}/auth/${provider}?deviceID=${device_id}`;
  };

  const saveAccount = (user) => {
    localStorage.setItem("activeAccount", JSON.stringify(user));
  };

  // 📩 Submit ban appeal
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
          </div>
        </div>
      )}
    </div>
  );
}

// Styles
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
