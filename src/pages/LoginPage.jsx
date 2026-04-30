import React, { useState, useEffect, useRef } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

const API_BASE = "https://quick-production-b60d.up.railway.app";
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
    const parsed = JSON.parse(decodeURIComponent(escape(atob(data))));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export default function LoginPage() {
  const [status, setStatus] = useState("");
  const [vpnWarning, setVpnWarning] = useState(false);
  const [activeTab, setActiveTab] = useState("email");

  const [savedAccounts, setSavedAccounts] = useState([]);
  const [captchaToken, setCaptchaToken] = useState(null);
  
  const turnstileRef = useRef(null);
  const holdTimer = useRef(null);

  /* =======================
     DEVICE ID (FIXED)
  ======================= */
  const getDeviceId = () => {
    let id = localStorage.getItem("device_id");
    if (!id) {
      try {
        // Safely check if randomUUID exists (fails in some older browsers/webviews)
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
          id = "dev-" + crypto.randomUUID();
        } else {
          // Fallback for unsupported browsers
          id = "dev-" + Date.now() + "-" + Math.random().toString(36).substring(2, 15);
        }
      } catch (err) {
        // Ultimate fallback if crypto context throws an error
        id = "dev-" + Date.now() + "-" + Math.random().toString(36).substring(2, 15);
      }
      localStorage.setItem("device_id", id);
    }
    return id;
  };

  /* =======================
     STORAGE
  ======================= */
  const getSavedAccounts = () => decrypt(localStorage.getItem(STORAGE_KEY) || "");

  const saveAccount = (user) => {
    const accounts = getSavedAccounts();
    if (!accounts.find((a) => a.id === user.id)) {
      accounts.push({
        id: user.id,
        username: user.username,
        email: user.email,
        profile: user.profile,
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
     LOGIN (FIXED ERROR LOGGING)
  ======================= */
  const handleLogin = async (e) => {
    e.preventDefault();

    if (!captchaToken) {
      setStatus("⚠️ Please verify you are human");
      return;
    }

    const identifier = e.target.identifier.value.trim();
    const password = e.target.password.value;

    if (!identifier || !password) {
      setStatus("⚠️ Please fill in all fields");
      return;
    }

    setStatus("🔐 Verifying credentials...");

    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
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
        if (data.code === "ACCOUNT_BANNED") return setStatus("🚫 " + data.error);
        if (data.code === "ACCOUNT_SUSPENDED") return setStatus("⏸️ " + data.error);
        if (data.code === "ACCOUNT_LOCKED") return setStatus("🔒 " + data.error);
        if (data.code === "OAUTH_ACCOUNT") return setStatus("🔗 " + data.error);
        
        setStatus("❌ " + (data.error || "Login failed"));
        turnstileRef.current?.reset();
        setCaptchaToken(null);
        return;
      }

      // Success!
      saveAccount(data.user);
      localStorage.setItem("mintza_token", data.token);
      localStorage.setItem("activeAccount", JSON.stringify(data.user));

      if (data.user.is_kid) {
        setStatus("👶 Redirecting to Kids section...");
        setTimeout(() => (window.location.href = "/kids"), 800);
      } else {
        setStatus("✅ Welcome back!");
        setTimeout(() => (window.location.href = "/"), 500);
      }
    } catch (err) {
      // IMPROVED ERROR LOGGING: Shows the actual error message instead of just "{}"
      console.error("Login error details:", err.message || err);
      setStatus("❌ Error: " + (err.message === "Failed to fetch" ? "Network error. Check connection." : "Something went wrong."));
      turnstileRef.current?.reset();
      setCaptchaToken(null);
    }
  };

  /* =======================
     OAUTH
  ======================= */
  const oauth = (p) => {
    window.location.href = `${API_BASE}/api/auth/${p}?device_id=${getDeviceId()}`;
  };

  /* =======================
     LONG PRESS DELETE
  ======================= */
  const startHold = (id) => {
    holdTimer.current = setTimeout(() => removeAccount(id), 700);
  };

  const cancelHold = () => clearTimeout(holdTimer.current);

  /* =======================
     RENDER UI
  ======================= */
  return (
    <div style={page}>
      <div style={box}>
        <h1 style={logoStyle}>MintZa</h1>

        {/* Saved Accounts */}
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
            <strong>
              {acc.username || acc.email} {acc.is_kid && "👶"}
            </strong>
          </div>
        ))}

        {/* TABS */}
        <div style={tabContainer}>
          <button
            style={activeTab === "email" ? tabBtnActive : tabBtn}
            onClick={() => setActiveTab("email")}
          >
            Email
          </button>
          <button
            style={activeTab === "social" ? tabBtnActive : tabBtn}
            onClick={() => setActiveTab("social")}
          >
            Social
          </button>
        </div>

        {/* TAB CONTENT: EMAIL */}
        {activeTab === "email" && (
          <form onSubmit={handleLogin} style={tabContent}>
            <input
              name="identifier"
              placeholder="Email or Username"
              autoComplete="username"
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

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '15px' }}>
              <a href="/forgot-password" style={{ color: '#facc15', fontSize: '13px', textDecoration: 'none' }}>
                Forgot password?
              </a>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
              <Turnstile
                ref={turnstileRef}
                siteKey="0x4AAAAAAC8mcwppYVkNORuA"
                onSuccess={(token) => setCaptchaToken(token)}
                onExpire={() => setCaptchaToken(null)}
                onError={() => {
                  setCaptchaToken(null);
                  setStatus("⚠️ Security check error. Refresh the page.");
                }}
                options={{ theme: "dark" }}
              />
            </div>

            <button 
              type="submit" 
              style={{
                ...submitBtn,
                opacity: captchaToken ? 1 : 0.5,
                cursor: captchaToken ? 'pointer' : 'not-allowed'
              }}
              disabled={!captchaToken}
            >
              Log In
            </button>
            
            <p style={{ marginTop: '15px', fontSize: '13px', color: '#9ca3af' }}>
              Don't have an account?{' '}
              <a href="/signup" style={{ color: '#facc15', textDecoration: 'none' }}>
                Sign up
              </a>
            </p>
          </form>
        )}

        {/* TAB CONTENT: SOCIAL */}
        {activeTab === "social" && (
          <div style={tabContent}>
            <button style={oauthBtn} onClick={() => oauth("google")}>
              Continue with Google
            </button>
            <button style={oauthBtn} onClick={() => oauth("github")}>
              Continue with GitHub
            </button>
            <button style={oauthBtn} onClick={() => oauth("discord")}>
              Continue with Discord
            </button>
          </div>
        )}

        <p style={statusStyle}>{status}</p>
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
  fontFamily: "sans-serif",
};

const box = {
  background: "#111827",
  padding: 40,
  borderRadius: 24,
  maxWidth: 400,
  width: "100%",
  textAlign: "center",
  boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)",
};

const logoStyle = {
  fontSize: "2.5rem",
  fontWeight: "800",
  marginBottom: "20px",
  background: "linear-gradient(to right, #facc15, #fbbf24)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
};

const accountRow = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  padding: 12,
  background: "#1f2937",
  borderRadius: 12,
  marginBottom: 8,
  cursor: "pointer",
  border: "1px solid #374151",
  transition: "transform 0.1s",
};

const profileStyle = {
  width: 40,
  height: 40,
  borderRadius: "50%",
  objectFit: "cover",
  border: "2px solid #374151",
};

const tabContainer = {
  display: "flex",
  borderBottom: "2px solid #374151",
  marginBottom: "20px",
};

const tabBtn = {
  flex: 1,
  padding: "12px",
  background: "transparent",
  border: "none",
  color: "#9ca3af",
  cursor: "pointer",
  fontSize: "16px",
  fontWeight: "600",
  borderBottom: "2px solid transparent",
  transition: "all 0.2s ease",
  marginBottom: "-2px",
};

const tabBtnActive = {
  ...tabBtn,
  color: "#facc15",
  borderBottom: "2px solid #facc15",
};

const tabContent = {
  animation: "fadeIn 0.3s ease-in-out",
};

const oauthBtn = {
  width: "100%",
  padding: 12,
  marginBottom: 10,
  background: "#374151",
  color: "white",
  border: "none",
  borderRadius: 12,
  fontWeight: "600",
  cursor: "pointer",
  transition: "background 0.2s",
};

const input = {
  width: "100%",
  padding: 14,
  marginBottom: 12,
  borderRadius: 12,
  background: "#1f2937",
  border: "1px solid #374151",
  color: "#fff",
  outline: "none",
  boxSizing: "border-box",
};

const submitBtn = {
  width: "100%",
  padding: 14,
  background: "#facc15",
  color: "#000",
  fontWeight: 800,
  border: "none",
  borderRadius: 12,
  cursor: "pointer",
  fontSize: "16px",
};

const statusStyle = {
  minHeight: "20px",
  fontSize: "14px",
  marginTop: "15px",
  color: "#9ca3af",
};
