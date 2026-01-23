import React, { useState, useEffect, useRef } from "react";

const API_BASE = "https://your-backend-domain.com";
const STORAGE_KEY = "savedAccounts_v2";

/* =======================
   SAFE ENCRYPT / DECRYPT
======================= */

const encrypt = (data) => {
  try {
    return btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  } catch {
    return "";
  }
};

const decrypt = (data) => {
  try {
    const parsed = JSON.parse(
      decodeURIComponent(escape(atob(data)))
    );
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export default function LoginPage() {
  const [status, setStatus] = useState("");
  const [vpnWarning, setVpnWarning] = useState(false);

  const [showVerify, setShowVerify] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [showAppeal, setShowAppeal] = useState(false);

  const [otpCode, setOtpCode] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStatus, setForgotStatus] = useState("");

  const [appealEmail, setAppealEmail] = useState("");
  const [appealReason, setAppealReason] = useState("");
  const [appealStatus, setAppealStatus] = useState("");

  const [savedAccounts, setSavedAccounts] = useState([]);

  const holdTimer = useRef(null);

  /* =======================
     DEVICE ID
  ======================= */

  const getDeviceId = () => {
    let id = localStorage.getItem("device_id");
    if (!id) {
      id = "dev-" + crypto.randomUUID();
      localStorage.setItem("device_id", id);
    }
    return id;
  };

  /* =======================
     STORAGE
  ======================= */

  const getSavedAccounts = () => {
    return decrypt(localStorage.getItem(STORAGE_KEY) || "");
  };

  const saveAccount = (user) => {
    const accounts = getSavedAccounts();
    if (!accounts.find((a) => a.id === user.id)) {
      accounts.push({
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        device_id: getDeviceId(),
      });
      localStorage.setItem(STORAGE_KEY, encrypt(accounts));
    }
  };

  const removeAccount = (id) => {
    const updated = getSavedAccounts().filter((a) => a.id !== id);
    localStorage.setItem(STORAGE_KEY, encrypt(updated));
    setSavedAccounts(updated);
  };

  const quickLogin = (account) => {
    localStorage.setItem("activeAccount", JSON.stringify(account));
    window.location.href = "/";
  };

  /* =======================
     INIT + MIGRATION
  ======================= */

  useEffect(() => {
    const legacy = localStorage.getItem("savedAccounts");
    if (legacy) {
      try {
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed)) {
          localStorage.setItem(STORAGE_KEY, encrypt(parsed));
        }
      } catch {}
      localStorage.removeItem("savedAccounts");
    }

    setSavedAccounts(getSavedAccounts());
  }, []);

  /* =======================
     VPN CHECK
  ======================= */

  useEffect(() => {
    fetch(`${API_BASE}/auth/check-vpn`, { method: "POST" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.vpn) {
          setVpnWarning(true);
          setStatus("⚠️ VPN detected. Login allowed but monitored.");
        }
      })
      .catch(() => {});
  }, []);

  /* =======================
     LOGIN
  ======================= */

  const handleLogin = async (e) => {
    e.preventDefault();

    const identifier = e.target.identifier.value.trim();
    const password = e.target.password.value;

    setStatus("Checking security…");

    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier,
          password,
          device_id: getDeviceId(),
          vpn: vpnWarning,
        }),
      });

      const data = await res.json();

      if (data.locked) {
        setStatus(`🔒 Locked for ${data.retryAfter} minutes`);
        return;
      }

      if (data.suspended) {
        setShowAppeal(true);
        setStatus("🚫 Account suspended");
        return;
      }

      if (data.newDevice) {
        setShowVerify(true);
        setStatus("🔐 New device detected");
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

  /* =======================
     VERIFY DEVICE
  ======================= */

  const verifyOTP = async () => {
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

  /* =======================
     OAUTH
  ======================= */

  const oauth = (p) => {
    window.location.href = `${API_BASE}/auth/${p}?device_id=${getDeviceId()}`;
  };

  /* =======================
     FORGOT PASSWORD
  ======================= */

  const submitForgot = async () => {
    setForgotStatus("Sending…");
    const res = await fetch(`${API_BASE}/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: forgotEmail }),
    });
    const data = await res.json();
    setForgotStatus(res.ok ? "✅ Sent" : "❌ " + data.error);
  };

  /* =======================
     APPEAL
  ======================= */

  const submitAppeal = async () => {
    setAppealStatus("Submitting…");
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

  /* =======================
     LONG PRESS DELETE
  ======================= */

  const startHold = (id) => {
    holdTimer.current = setTimeout(() => removeAccount(id), 700);
  };

  const cancelHold = () => clearTimeout(holdTimer.current);

  /* =======================
     UI
  ======================= */

  return (
    <div style={page}>
      <div style={box}>
        <h1>MintZa</h1>

        {savedAccounts.length > 0 && (
          <div>
            <p style={{ opacity: 0.7 }}>Tap to login • Hold to remove</p>

            {savedAccounts.map((acc) => (
              <div
                key={acc.id}
                style={accountRow}
                onClick={() => quickLogin(acc)}
                onMouseDown={() => startHold(acc.id)}
                onMouseUp={cancelHold}
                onMouseLeave={cancelHold}
                onTouchStart={() => startHold(acc.id)}
                onTouchEnd={cancelHold}
              >
                <img
                  src={acc.avatar || "https://placehold.co/40"}
                  alt=""
                  style={avatar}
                />
                <strong>{acc.username || acc.email}</strong>
              </div>
            ))}
          </div>
        )}

        <p>{status}</p>

        <button style={oauthBtn} onClick={() => oauth("google")}>Google</button>
        <button style={oauthBtn} onClick={() => oauth("github")}>GitHub</button>
        <button style={oauthBtn} onClick={() => oauth("discord")}>Discord</button>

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

/* =======================
   COMPONENTS + STYLES
======================= */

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
  maxWidth: 400,
  width: "100%",
  textAlign: "center",
};

const accountRow = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  padding: 12,
  background: "#0f172a",
  borderRadius: 12,
  marginBottom: 8,
  cursor: "pointer",
};

const avatar = {
  width: 40,
  height: 40,
  borderRadius: "50%",
};

const oauthBtn = {
  width: "100%",
  padding: 12,
  marginBottom: 10,
};

const divider = { margin: "15px 0", opacity: 0.6 };
const input = { width: "100%", padding: 14, marginBottom: 12, borderRadius: 12 };
const submitBtn = { width: "100%", padding: 14, background: "#facc15", fontWeight: 800 };
const link = { color: "#facc15", marginTop: 10, display: "block" };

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
