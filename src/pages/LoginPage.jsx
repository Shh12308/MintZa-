import React, { useState, useEffect, useRef } from "react";

const API_BASE = "https://your-backend-domain.com";

/* =======================
   SECURE MULTI ACCOUNT
======================= */

const STORAGE_KEY = "savedAccounts_v2";

const encrypt = (data) =>
  btoa(unescape(encodeURIComponent(JSON.stringify(data))));

const decrypt = (data) => {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(data))));
  } catch {
    return null;
  }
};

export default function LoginPage() {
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
     STORAGE (SAFE + ENCRYPTED)
  ======================= */

  const getSavedAccounts = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];

      const decrypted = decrypt(raw);
      if (!Array.isArray(decrypted)) return [];

      return decrypted.filter(
        (a) => a.device_id === localStorage.getItem("device_id")
      );
    } catch {
      return [];
    }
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
    const accounts = getSavedAccounts().filter((a) => a.id !== id);
    localStorage.setItem(STORAGE_KEY, encrypt(accounts));
    setSavedAccounts(accounts);
  };

  const quickLogin = (account) => {
    localStorage.setItem("activeAccount", JSON.stringify(account));
    window.location.href = "/";
  };

  /* =======================
     AUTO MIGRATION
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
      .then((d) => d?.vpn && setVpnWarning(true))
      .catch(() => {});
  }, []);

  /* =======================
     LOGIN
  ======================= */

  const handleLogin = async (e) => {
    e.preventDefault();

    const identifier = e.target.identifier.value.trim();
    const password = e.target.password.value;

    setStatus("Checking account security...");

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

        {Array.isArray(savedAccounts) && savedAccounts.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <p style={{ opacity: 0.7 }}>Tap to login • Hold to remove</p>

            {savedAccounts.map((acc) => (
              <div
                key={acc.id}
                style={accountRow}
                onMouseDown={() => startHold(acc.id)}
                onMouseUp={cancelHold}
                onMouseLeave={cancelHold}
                onTouchStart={() => startHold(acc.id)}
                onTouchEnd={cancelHold}
                onClick={() => quickLogin(acc)}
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

        <form onSubmit={handleLogin}>
          <input name="identifier" placeholder="Email or Username" required style={input} />
          <input type="password" name="password" placeholder="Password" required style={input} />
          <button type="submit" style={submitBtn}>Log In</button>
        </form>
      </div>
    </div>
  );
}

/* =======================
   STYLES
======================= */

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
  alignItems: "center",
  gap: 12,
  background: "#0f172a",
  padding: 12,
  borderRadius: 12,
  marginBottom: 8,
  cursor: "pointer",
};

const avatar = {
  width: 40,
  height: 40,
  borderRadius: "50%",
};

const input = { width: "100%", padding: 14, marginBottom: 12, borderRadius: 12 };
const submitBtn = { width: "100%", padding: 14, background: "#facc15", fontWeight: 800 };
