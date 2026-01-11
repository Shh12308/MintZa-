import React, { useState, useEffect } from "react";

export default function LoginPage() {
  const API_BASE = "https://your-backend-domain.com";

  const [status, setStatus] = useState("");
  const [vpnWarning, setVpnWarning] = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [showAppeal, setShowAppeal] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  const [otpCode, setOtpCode] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStatus, setForgotStatus] = useState("");

  const [appealEmail, setAppealEmail] = useState("");
  const [appealReason, setAppealReason] = useState("");
  const [appealStatus, setAppealStatus] = useState("");

  // -----------------------------
  // DEVICE ID
  // -----------------------------
  const getDeviceId = () => {
    let id = localStorage.getItem("device_id");
    if (!id) {
      id =
        "dev-" +
        crypto.randomUUID() +
        "-" +
        navigator.userAgent +
        "-" +
        screen.width +
        "x" +
        screen.height;
      localStorage.setItem("device_id", id);
    }
    return id;
  };

  // -----------------------------
  // VPN CHECK
  // -----------------------------
  useEffect(() => {
    fetch(`${API_BASE}/auth/check-vpn`, { method: "POST" })
      .then((r) => r.json())
      .then((d) => {
        if (d.vpn) {
          setVpnWarning(true);
          setStatus("⚠️ VPN detected. Login allowed but monitored.");
        }
      })
      .catch(() => {});
  }, []);

  // -----------------------------
  // LOGIN
  // -----------------------------
  const handleLogin = async (e) => {
    e.preventDefault();

    const identifier = e.target.identifier.value.trim();
    const password = e.target.password.value;
    const device_id = getDeviceId();

    setStatus("Checking account security...");

    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier,
          password,
          device_id,
          vpn: vpnWarning,
        }),
      });

      const data = await res.json();

      if (data.locked) {
        setStatus(`🔒 Account temporarily locked. Try again in ${data.retryAfter} minutes.`);
        return;
      }

      if (data.suspended) {
        setShowAppeal(true);
        setStatus("🚫 Account suspended due to suspicious activity.");
        return;
      }

      if (data.newDevice) {
        setShowVerify(true);
        setStatus("🔐 New device detected. Verification required.");
        return;
      }

      if (!res.ok) {
        setStatus("❌ " + (data.error || "Login failed"));
        return;
      }

      localStorage.setItem("activeAccount", JSON.stringify(data.user));
      window.location.href = "/";
    } catch {
      setStatus("❌ Network error");
    }
  };

  // -----------------------------
  // VERIFY DEVICE
  // -----------------------------
  const verifyOTP = async () => {
    setStatus("Verifying device...");

    const res = await fetch(`${API_BASE}/verify-device`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        device_id: getDeviceId(),
        otp: otpCode,
      }),
    });

    if (!res.ok) {
      setStatus("❌ Invalid verification code");
      return;
    }

    window.location.href = "/";
  };

  // -----------------------------
  // OAUTH
  // -----------------------------
  const loginWithProvider = (provider) => {
    window.location.href = `${API_BASE}/auth/${provider}?device_id=${getDeviceId()}`;
  };

  // -----------------------------
  // FORGOT PASSWORD
  // -----------------------------
  const submitForgot = async () => {
    setForgotStatus("Sending reset link...");
    const res = await fetch(`${API_BASE}/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: forgotEmail }),
    });
    const data = await res.json();
    setForgotStatus(res.ok ? "✅ Reset link sent" : "❌ " + data.error);
  };

  // -----------------------------
  // APPEAL
  // -----------------------------
  const submitAppeal = async () => {
    setAppealStatus("Submitting appeal...");
    const res = await fetch(`${API_BASE}/appeal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: appealEmail,
        reason: appealReason,
        device_id: getDeviceId(),
      }),
    });
    const data = await res.json();
    setAppealStatus(res.ok ? "✅ Appeal submitted" : "❌ " + data.error);
  };

  return (
    <div style={page}>
      <div style={box}>

        {/* SVG LOGO */}
        <svg width="160" viewBox="0 0 300 80" style={{ marginBottom: 20 }}>
          <circle cx="40" cy="40" r="30" fill="#facc15" />
          <path d="M28 42l8 8 16-18" fill="none" stroke="#111827" strokeWidth="6" />
          <text x="90" y="52" fontSize="42" fontWeight="800" fill="#facc15">
            MintZa
          </text>
        </svg>

        <p>{status}</p>

        {/* GOOGLE */}
        <button style={oauthBtn} onClick={() => loginWithProvider("google")}>
          <GoogleIcon /> Continue with Google
        </button>

        {/* GITHUB */}
        <button style={oauthBtn} onClick={() => loginWithProvider("github")}>
          <GitHubIcon /> Continue with GitHub
        </button>

        {/* DISCORD */}
        <button style={oauthBtn} onClick={() => loginWithProvider("discord")}>
          <DiscordIcon /> Continue with Discord
        </button>

        <div style={divider}>or</div>

        <form onSubmit={handleLogin}>
          <input name="identifier" placeholder="Email or Username" required style={input} />
          <input type="password" name="password" placeholder="Password" required style={input} />
          <button type="submit" style={submitBtn}>Log In</button>
        </form>

        <a href="#" onClick={(e) => { e.preventDefault(); setShowForgot(true); }} style={link}>
          Forgot password?
        </a>
      </div>

      {showVerify && (
        <Modal>
          <input value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="OTP Code" style={input} />
          <button onClick={verifyOTP} style={submitBtn}>Verify</button>
        </Modal>
      )}

      {showForgot && (
        <Modal>
          <input value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} style={input} />
          <button onClick={submitForgot} style={submitBtn}>Send</button>
          <p>{forgotStatus}</p>
        </Modal>
      )}

      {showAppeal && (
        <Modal>
          <input placeholder="Email" value={appealEmail} onChange={(e) => setAppealEmail(e.target.value)} style={input} />
          <textarea placeholder="Explain" value={appealReason} onChange={(e) => setAppealReason(e.target.value)} style={{ ...input, height: 80 }} />
          <button onClick={submitAppeal} style={submitBtn}>Submit Appeal</button>
          <p>{appealStatus}</p>
        </Modal>
      )}
    </div>
  );
}

/* ---------------- SVG ICONS ---------------- */

const GoogleIcon = () => (
  <svg width="20" viewBox="0 0 533.5 544.3">
    <path d="M533.5 278.4H272v104.5h146.9c-6.3 34-25 62.8-53.2 82v68h86.1c50.5-46.5 81.7-115.2 81.7-199.3z"/>
  </svg>
);

const GitHubIcon = () => (
  <svg width="20" viewBox="0 0 24 24">
    <path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9v-2.2c-3.2.7-3.9-1.4-3.9-1.4-1-.7.1-.7.1-.7 1.1.1 1.7 1.1 1.7 1.1"/>
  </svg>
);

const DiscordIcon = () => (
  <svg width="20" viewBox="0 0 245 240">
    <path d="M104.4 104.8c-5.7 0-10.2 5-10.2 11.1s4.6 11.1 10.2 11.1z"/>
  </svg>
);

/* ---------------- STYLES ---------------- */

const Modal = ({ children }) => (
  <div style={modalOverlay}>
    <div style={modalBox}>{children}</div>
  </div>
);

const page = {
  minHeight: "100vh",
  background: "linear-gradient(135deg,#0d0f14,#1f2230)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  color: "#fff",
};

const box = {
  background: "#111827",
  padding: 40,
  borderRadius: 24,
  width: "100%",
  maxWidth: 400,
  textAlign: "center",
};

const oauthBtn = {
  width: "100%",
  padding: 12,
  marginBottom: 10,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
};

const divider = { margin: "15px 0", opacity: 0.6 };
const input = { width: "100%", padding: 14, marginBottom: 12, borderRadius: 12 };
const submitBtn = { width: "100%", padding: 14, background: "#facc15", fontWeight: 800 };
const link = { color: "#facc15", display: "block", marginTop: 10 };

const modalOverlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,.8)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
};

const modalBox = {
  background: "#111827",
  padding: 30,
  borderRadius: 16,
  width: "90%",
  maxWidth: 400,
};
