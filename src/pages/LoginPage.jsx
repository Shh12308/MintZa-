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

  const [savedAccounts, setSavedAccounts] = useState([]);

  // -----------------------------
  // MULTI ACCOUNT STORAGE
  // -----------------------------
  const getSavedAccounts = () =>
    JSON.parse(localStorage.getItem("savedAccounts") || "[]");

  const saveAccount = (user) => {
    const accounts = getSavedAccounts();
    if (!accounts.find((a) => a.id === user.id)) {
      accounts.push(user);
      localStorage.setItem("savedAccounts", JSON.stringify(accounts));
    }
  };

  const removeAccount = (id) => {
    const accounts = getSavedAccounts().filter((a) => a.id !== id);
    localStorage.setItem("savedAccounts", JSON.stringify(accounts));
    setSavedAccounts(accounts);
  };

  const quickLogin = (account) => {
    localStorage.setItem("activeAccount", JSON.stringify(account));
    window.location.href = "/";
  };

  useEffect(() => {
    setSavedAccounts(getSavedAccounts());
  }, []);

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
        setStatus(`🔒 Locked. Try again in ${data.retryAfter} minutes.`);
        return;
      }

      if (data.suspended) {
        setShowAppeal(true);
        setStatus("🚫 Account suspended.");
        return;
      }

      if (data.newDevice) {
        setShowVerify(true);
        setStatus("🔐 New device detected.");
        return;
      }

      if (!res.ok) {
        setStatus("❌ " + (data.error || "Login failed"));
        return;
      }

      saveAccount(data.user);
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
      setStatus("❌ Invalid code");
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
    setForgotStatus("Sending...");
    const res = await fetch(`${API_BASE}/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: forgotEmail }),
    });
    const data = await res.json();
    setForgotStatus(res.ok ? "✅ Sent" : "❌ " + data.error);
  };

  // -----------------------------
  // APPEAL
  // -----------------------------
  const submitAppeal = async () => {
    setAppealStatus("Submitting...");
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
    setAppealStatus(res.ok ? "✅ Submitted" : "❌ " + data.error);
  };

  return (
    <div style={page}>
      <div style={box}>
        <h1>MintZa</h1>

        {savedAccounts.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <p style={{ opacity: 0.7 }}>Log in as</p>

            {savedAccounts.map((acc) => (
              <div key={acc.id} style={accountRow}>
                <div style={accountMain} onClick={() => quickLogin(acc)}>
                  <img
                    src={acc.avatar || "https://placehold.co/40"}
                    alt=""
                    style={avatar}
                  />
                  <strong>{acc.username || acc.email}</strong>
                </div>
                <button
                  onClick={() => removeAccount(acc.id)}
                  style={removeBtn}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        <p>{status}</p>

        <button style={oauthBtn} onClick={() => loginWithProvider("google")}>
          Continue with Google
        </button>
        <button style={oauthBtn} onClick={() => loginWithProvider("github")}>
          Continue with GitHub
        </button>
        <button style={oauthBtn} onClick={() => loginWithProvider("discord")}>
          Continue with Discord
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
          <input value={otpCode} onChange={(e) => setOtpCode(e.target.value)} style={input} />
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
          <input value={appealEmail} onChange={(e) => setAppealEmail(e.target.value)} style={input} />
          <textarea value={appealReason} onChange={(e) => setAppealReason(e.target.value)} style={{ ...input, height: 80 }} />
          <button onClick={submitAppeal} style={submitBtn}>Submit Appeal</button>
          <p>{appealStatus}</p>
        </Modal>
      )}
    </div>
  );
}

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

const accountRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  background: "#0f172a",
  padding: 10,
  borderRadius: 12,
  marginBottom: 8,
};

const accountMain = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  cursor: "pointer",
};

const avatar = {
  width: 40,
  height: 40,
  borderRadius: "50%",
};

const removeBtn = {
  background: "transparent",
  border: "none",
  color: "#f87171",
  fontSize: 18,
  cursor: "pointer",
};

const oauthBtn = {
  width: "100%",
  padding: 12,
  marginBottom: 10,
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
