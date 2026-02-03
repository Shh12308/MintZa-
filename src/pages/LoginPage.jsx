import React, { useState, useEffect, useRef } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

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

  const [savedAccounts, setSavedAccounts] = useState([]);

  const [captchaToken, setCaptchaToken] = useState(null);
  const turnstileRef = useRef(null);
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
        profile: user.profile, // changed from avatar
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
     INIT
  ======================= */

  useEffect(() => {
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
          setStatus("⚠️ VPN detected. Login monitored.");
        }
      })
      .catch(() => {});
  }, []);

  /* =======================
     LOGIN
  ======================= */

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!captchaToken) {
      setStatus("⚠️ Please verify you are human");
      return;
    }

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
          captcha: captchaToken,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("❌ " + (data.error || "Login failed"));
        turnstileRef.current?.reset();
        setCaptchaToken(null);
        return;
      }

      saveAccount(data.user);
      localStorage.setItem("activeAccount", JSON.stringify(data.user));
      window.location.href = "/";
    } catch {
      setStatus("❌ Network error");
      turnstileRef.current?.reset();
      setCaptchaToken(null);
    }
  };

  /* =======================
     OAUTH
  ======================= */

  const oauth = (p) => {
    window.location.href = `${API_BASE}/auth/${p}?device_id=${getDeviceId()}`;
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
                  src={acc.profile || "https://placehold.co/40"}
                  alt=""
                  style={profileStyle}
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
          <input
            name="identifier"
            placeholder="Email or Username"
            required
            style={input}
          />
          <input
            type="password"
            name="password"
            placeholder="Password"
            required
            style={input}
          />

          <Turnstile
            ref={turnstileRef}
            siteKey="YOUR_TURNSTILE_SITE_KEY"
            onSuccess={(token) => setCaptchaToken(token)}
            onExpire={() => setCaptchaToken(null)}
            options={{ theme: "dark" }}
          />

          <button type="submit" style={submitBtn}>
            Log In
          </button>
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

const profileStyle = {
  width: 40,
  height: 40,
  borderRadius: "50%",
  objectFit: "cover",
};

const oauthBtn = {
  width: "100%",
  padding: 12,
  marginBottom: 10,
};

const divider = { margin: "15px 0", opacity: 0.6 };
const input = { width: "100%", padding: 14, marginBottom: 12, borderRadius: 12 };
const submitBtn = { width: "100%", padding: 14, background: "#facc15", fontWeight: 800 };
