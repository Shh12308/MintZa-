import React, { useState, useEffect } from "react";

export default function LoginPage() {
  const API_BASE = "https://your-backend-domain.com";

  const [status, setStatus] = useState("");
  const [vpnWarning, setVpnWarning] = useState(false);
  const [riskLimited, setRiskLimited] = useState(false);

  const [showAppeal, setShowAppeal] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [showVerify, setShowVerify] = useState(false);

  const [appealEmail, setAppealEmail] = useState("");
  const [appealPhone, setAppealPhone] = useState("");
  const [appealReason, setAppealReason] = useState("");
  const [appealStatus, setAppealStatus] = useState("");

  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStatus, setForgotStatus] = useState("");

  const [otpCode, setOtpCode] = useState("");

  // -----------------------------
  // DEVICE FINGERPRINT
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
  // VPN CHECK ON LOAD
  // -----------------------------
  useEffect(() => {
    const checkVPN = async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/check-vpn`, {
          method: "POST",
        });

        const data = await res.json();

        if (data.vpn) {
          setVpnWarning(true);
          setStatus("⚠️ VPN detected. Login allowed, activity monitored.");
        }
      } catch {
        // silent fail
      }
    };

    checkVPN();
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

    // 🔐 Ban / suspension / rate limit check
    const resCheck = await fetch(
      `${API_BASE}/check-ban?identifier=${identifier}&device_id=${device_id}`
    );

    const banData = await resCheck.json();

    if (banData.locked) {
      setStatus(`🚫 Too many attempts. Try again in ${banData.retryAfter} minutes.`);
      return;
    }

    if (banData.banned || banData.suspended) {
      setShowAppeal(true);
      setStatus("❌ Account suspended or banned.");
      return;
    }

    // 🔒 Admin VPN hard block
    if (identifier.endsWith("@mintza.xyz") && vpnWarning) {
      setStatus("🚫 Admin login blocked while VPN is enabled.");
      return;
    }

    setStatus("Logging in...");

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

      if (!res.ok) {
        setStatus("❌ " + (data.error || "Login failed"));
        return;
      }

      // 🚨 Risk-limited account
      if (data.limited) {
        setRiskLimited(true);
        setStatus("⚠️ Account access limited pending review.");
      }

      // 🔐 New device → OTP verification
      if (data.newDevice) {
        setShowVerify(true);
        setStatus("🔐 New device detected. Verification required.");
        return;
      }

      saveAccount(data.user);

      // Admin redirect
      if (identifier.endsWith("@mintza.xyz")) {
        window.location.href = "/admin-dashboard";
        return;
      }

      setStatus("✅ Login successful!");
      window.location.href = "/";
    } catch {
      setStatus("❌ Network error");
    }
  };

  // -----------------------------
  // OTP VERIFY (NEW DEVICE / RISK)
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

    const data = await res.json();

    if (!res.ok) {
      setStatus("❌ Invalid verification code");
      return;
    }

    saveAccount(data.user);
    window.location.href = "/";
  };

  // -----------------------------
  // OAUTH
  // -----------------------------
  const loginWithProvider = (provider) => {
    const device_id = getDeviceId();

    if (vpnWarning) {
      setStatus("⚠️ VPN detected. OAuth activity logged.");
    }

    window.location.href = `${API_BASE}/auth/${provider}?device_id=${device_id}`;
  };

  const saveAccount = (user) => {
    localStorage.setItem("activeAccount", JSON.stringify(user));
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
        phone: appealPhone,
        reason: appealReason,
        device_id: getDeviceId(),
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setAppealStatus("❌ " + data.error);
    } else {
      setAppealStatus("✅ Appeal submitted — review may take 1–5 days.");
    }
  };

  // -----------------------------
  // FORGOT PASSWORD
  // -----------------------------
  const submitForgotPassword = async () => {
    if (!forgotEmail) return setForgotStatus("❌ Enter your email");

    setForgotStatus("Sending reset link...");

    try {
      const res = await fetch(`${API_BASE}/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });

      const data = await res.json();

      if (!res.ok) {
        setForgotStatus("❌ " + (data.error || "Failed"));
      } else {
        setForgotStatus("✅ Reset link sent!");
      }
    } catch {
      setForgotStatus("❌ Network error");
    }
  };

  return (
    <div style={page}>
      <div style={box}>
        <h2 style={title}>MintZa Login</h2>
        <p>{status}</p>

        <button onClick={() => loginWithProvider("google")} style={oauthBtn}>Google</button>
        <button onClick={() => loginWithProvider("github")} style={oauthBtn}>GitHub</button>
        <button onClick={() => loginWithProvider("discord")} style={oauthBtn}>Discord</button>

        <div style={divider}>or</div>

        <form onSubmit={handleLogin}>
          <input name="identifier" required placeholder="Email or Username" style={input} />
          <input type="password" name="password" required placeholder="Password" style={input} />
          <button type="submit" style={submitBtn}>Log In</button>
        </form>

        <a href="#" onClick={(e) => { e.preventDefault(); setShowForgot(true); }} style={link}>
          Forgot Password?
        </a>
      </div>

      {/* OTP VERIFY */}
      {showVerify && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <h3>Verify New Device</h3>
            <input placeholder="Enter OTP code" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} style={input} />
            <button onClick={verifyOTP} style={submitBtn}>Verify</button>
          </div>
        </div>
      )}

      {/* APPEAL */}
      {showAppeal && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <h3>Appeal Suspension</h3>
            <input placeholder="Email" value={appealEmail} onChange={(e) => setAppealEmail(e.target.value)} style={input} />
            <input placeholder="Phone" value={appealPhone} onChange={(e) => setAppealPhone(e.target.value)} style={input} />
            <textarea placeholder="Explain" value={appealReason} onChange={(e) => setAppealReason(e.target.value)} style={{ ...input, height: 80 }} />
            <button onClick={submitAppeal} style={submitBtn}>Submit</button>
            <p>{appealStatus}</p>
            <button onClick={() => setShowAppeal(false)} style={secondaryBtn}>Close</button>
          </div>
        </div>
      )}

      {/* FORGOT */}
      {showForgot && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <h3>Reset Password</h3>
            <input value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} style={input} />
            <button onClick={submitForgotPassword} style={submitBtn}>Send</button>
            <p>{forgotStatus}</p>
            <button onClick={() => setShowForgot(false)} style={secondaryBtn}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- STYLES ---------------- */

const page = {
  minHeight: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "linear-gradient(135deg,#0d0f14,#1f2230)",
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

const title = { fontSize: "2.5rem", fontWeight: 800, color: "#facc15" };
const oauthBtn = { width: "100%", padding: 12, marginBottom: 10 };
const divider = { margin: "15px 0", opacity: 0.6 };
const input = { width: "100%", padding: 14, marginBottom: 12, borderRadius: 12 };
const submitBtn = { width: "100%", padding: 14, background: "#facc15", fontWeight: 800 };
const secondaryBtn = { ...submitBtn, background: "#444" };
const link = { color: "#facc15", display: "block", marginTop: 10 };

const modalOverlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,.8)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const modalBox = {
  background: "#111827",
  padding: 30,
  borderRadius: 16,
  width: "90%",
  maxWidth: 400,
};
