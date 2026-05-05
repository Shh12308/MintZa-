import React, { useState, useEffect, useRef } from "react";

const API_BASE = "https://api.mintza.xyz";
const STORAGE_KEY = "MintZaSaveUser";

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

  const holdTimer = useRef(null);

  /* =======================
     DEVICE ID
  ======================= */
  const getDeviceId = () => {
    let id = localStorage.getItem("device_id");
    if (!id) {
      try {
        if (typeof crypto !== "undefined" && crypto.randomUUID) {
          id = "dev-" + crypto.randomUUID();
        } else {
          id =
            "dev-" +
            Date.now() +
            "-" +
            Math.random().toString(36).substring(2, 15);
        }
      } catch {
        id =
          "dev-" +
          Date.now() +
          "-" +
          Math.random().toString(36).substring(2, 15);
      }
      localStorage.setItem("device_id", id);
    }
    return id;
  };

  /* =======================
     STORAGE
  ======================= */
  const getSavedAccounts = () =>
    decrypt(localStorage.getItem(STORAGE_KEY) || "");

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
     LOGIN
  ======================= */
  const handleLogin = async (e) => {
    e.preventDefault();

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
          email: identifier,
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.code === "ACCOUNT_BANNED")
          return setStatus("🚫 " + data.error);
        if (data.code === "ACCOUNT_SUSPENDED")
          return setStatus("⏸️ " + data.error);
        if (data.code === "ACCOUNT_LOCKED")
          return setStatus("🔒 " + data.error);
        if (data.code === "OAUTH_ACCOUNT")
          return setStatus("🔗 " + data.error);

        setStatus("❌ " + (data.error || "Login failed"));
        return;
      }

      // SUCCESS
      saveAccount(data.user);
      localStorage.setItem("mintza_token", data.token);
      localStorage.setItem("activeAccount", JSON.stringify(data.user));

      if (data.user.is_kid) {
        setStatus("👶 Redirecting...");
        setTimeout(() => (window.location.href = "/kids"), 800);
      } else {
        setStatus("✅ Welcome back!");
        setTimeout(() => (window.location.href = "/"), 500);
      }
    } catch (err) {
      console.error("Login error:", err);
      setStatus(
        "❌ " +
          (err.message === "Failed to fetch"
            ? "Network error"
            : "Something went wrong")
      );
    }
  };

  /* =======================
     OAUTH
  ======================= */
  const oauth = (p) => {
    window.location.href = `${API_BASE}/api/auth/${p}?device_id=${getDeviceId()}`;
  };

  /* =======================
     HOLD DELETE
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
        <h1 style={logoStyle}>MintZa</h1>

        {/* SAVED ACCOUNTS */}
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
              style={profileStyle}
              alt=""
            />
            <strong>{acc.username || acc.email}</strong>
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

        {/* EMAIL LOGIN */}
        {activeTab === "email" && (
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

            <button type="submit" style={submitBtn}>
              Log In
            </button>
          </form>
        )}

        {/* SOCIAL */}
        {activeTab === "social" && (
          <div>
            <button style={oauthBtn} onClick={() => oauth("google")}>
              Google
            </button>
            <button style={oauthBtn} onClick={() => oauth("github")}>
              GitHub
            </button>
            <button style={oauthBtn} onClick={() => oauth("discord")}>
              Discord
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
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "linear-gradient(135deg,#0d0f14,#1f2230)",
  color: "#fff",
  fontFamily: "sans-serif",
};

const box = {
  background: "#111827",
  padding: 40,
  borderRadius: 24,
  width: 400,
  textAlign: "center",
};

const logoStyle = {
  fontSize: 40,
  fontWeight: "bold",
  marginBottom: 20,
  color: "#facc15",
};

const accountRow = {
  display: "flex",
  gap: 10,
  padding: 10,
  background: "#1f2937",
  marginBottom: 8,
  borderRadius: 10,
  cursor: "pointer",
};

const profileStyle = {
  width: 40,
  height: 40,
  borderRadius: "50%",
};

const tabContainer = {
  display: "flex",
  margin: "20px 0",
};

const tabBtn = {
  flex: 1,
  padding: 10,
  background: "#374151",
  color: "#aaa",
  border: "none",
};

const tabBtnActive = {
  ...tabBtn,
  color: "#facc15",
};

const input = {
  width: "100%",
  padding: 12,
  marginBottom: 10,
  borderRadius: 10,
};

const submitBtn = {
  width: "100%",
  padding: 12,
  background: "#facc15",
  border: "none",
  fontWeight: "bold",
  cursor: "pointer",
};

const oauthBtn = {
  width: "100%",
  padding: 10,
  marginBottom: 10,
};

const statusStyle = {
  marginTop: 10,
  fontSize: 13,
  color: "#aaa",
};
