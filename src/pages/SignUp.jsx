import React, { useState, useEffect, useRef } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

export default function SignupPage() {
  const API_BASE = "https://quick-r4k5.onrender.com";

  const [status, setStatus] = useState("");
  const [vpnBlocked, setVpnBlocked] = useState(false);
  const [needsCaptcha, setNeedsCaptcha] = useState(false);

  const [captchaToken, setCaptchaToken] = useState(null);
  const turnstileRef = useRef(null);

  // Appeal
  const [showAppeal, setShowAppeal] = useState(false);
  const [appealSuccess, setAppealSuccess] = useState("");
  const [appealSending, setAppealSending] = useState(false);
  const [suspendedData, setSuspendedData] = useState(null);
  const [appealEmail, setAppealEmail] = useState("");
  const [appealPhone, setAppealPhone] = useState("");
  const [appealReason, setAppealReason] = useState("");

  useEffect(() => {
    const checkAll = async () => {
      try {
        const deviceId =
          localStorage.getItem("deviceId") ||
          (() => {
            const id = crypto.randomUUID();
            localStorage.setItem("deviceId", id);
            return id;
          })();

        // VPN
        const vpnRes = await fetch(`${API_BASE}/auth/check-vpn`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });
        const vpnData = await vpnRes.json();
        if (vpnData.vpn) {
          setVpnBlocked(true);
          setNeedsCaptcha(true);
          setStatus("🚫 VPN detected.");
        }

        // Device
        const res = await fetch(`${API_BASE}/auth/check-device`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deviceId }),
        });
        const data = await res.json();

        if (data.banned) return setStatus(`⛔ Device banned`);
        if (data.suspended) {
          setSuspendedData(data);
          setShowAppeal(true);
          return setStatus("❌ Account suspended");
        }

        if (data.suspicious) setNeedsCaptcha(true);
      } catch {
        setStatus("⚠️ Network error");
      }
    };

    checkAll();
  }, []);

  const handleSignup = async (e) => {
    e.preventDefault();

    if (vpnBlocked) return setStatus("🚫 Disable VPN");

    if (needsCaptcha && !captchaToken) {
      turnstileRef.current?.execute();
      return setStatus("🔒 Verifying...");
    }

    const displayName = e.target.displayName.value.trim();
    const username = e.target.username.value.trim();
    const email = e.target.email.value.trim().toLowerCase();
    const password = e.target.password.value;
    const age = parseInt(e.target.age.value);

    if (!displayName || !username || !email || !password)
      return setStatus("❌ Fill all fields");

    if (isNaN(age) || age < 1)
      return setStatus("❌ Invalid age");

    setStatus("Checking...");

    const check = await fetch(
      `${API_BASE}/check-user?username=${username}&email=${email}`
    );
    const checkData = await check.json();

    if (checkData.usernameExists) return setStatus("❌ Username taken");
    if (checkData.emailExists) return setStatus("❌ Email used");

    setStatus("Creating account...");

    const res = await fetch(`${API_BASE}/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        display_name: displayName,
        username,
        email,
        password,
        age,
        is_kid: age < 13,
        captchaToken,
      }),
    });

    if (!res.ok) return setStatus("❌ Failed");

    if (age < 13) {
      setStatus("✅ Redirecting to Kids...");
      setTimeout(() => (window.location.href = "/kids"), 1000);
    } else {
      setStatus("✅ Success!");
      setTimeout(() => (window.location.href = "/"), 1000);
    }
  };

  const oauthLogin = (provider) => {
    if (vpnBlocked) return setStatus("🚫 VPN blocked");
    window.location.href = `${API_BASE}/auth/${provider}`;
  };

  const submitAppeal = async () => {
    setAppealSending(true);

    const res = await fetch(`${API_BASE}/appeal`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: appealEmail,
        phone: appealPhone,
        reason: appealReason,
        deviceId: localStorage.getItem("deviceId"),
      }),
    });

    setAppealSending(false);

    if (!res.ok) return setAppealSuccess("❌ Failed");

    setAppealSuccess("✅ Appeal sent");
    setTimeout(() => setShowAppeal(false), 1500);
  };

  return (
    <div style={page}>
      <div style={box}>
        <h2 style={title}>Create Account</h2>
        <p style={subtitle}>{status}</p>

        {/* OAuth */}
        <button style={oauthBtn} onClick={() => oauthLogin("google")}>
          Google
        </button>
        <button style={oauthBtn} onClick={() => oauthLogin("github")}>
          GitHub
        </button>
        <button style={oauthBtn} onClick={() => oauthLogin("discord")}>
          Discord
        </button>

        <div style={divider}>or</div>

        {/* Form */}
        <form onSubmit={handleSignup}>
          <input name="displayName" placeholder="Display Name" style={inputStyle} />
          <input name="username" placeholder="Username" style={inputStyle} />
          <input name="email" type="email" placeholder="Email" style={inputStyle} />
          <input name="password" type="password" placeholder="Password" style={inputStyle} />
          <input name="age" type="number" placeholder="Age" style={inputStyle} />

          {needsCaptcha && (
            <Turnstile
              ref={turnstileRef}
              siteKey="YOUR_TURNSTILE_SITE_KEY"
              onSuccess={(t) => setCaptchaToken(t)}
              options={{ invisible: true }}
            />
          )}

          <button type="submit" style={submitBtn}>
            Sign Up
          </button>
        </form>

        <a href="/login" style={loginLink}>
          Already have an account?
        </a>
      </div>

      {/* Appeal Modal */}
      {showAppeal && (
        <div className="fixed inset-0 bg-black flex items-center justify-center">
          <div className="bg-gray-900 p-6 rounded-xl w-96">
            <h2>Appeal</h2>

            <input
              placeholder="Email"
              value={appealEmail}
              onChange={(e) => setAppealEmail(e.target.value)}
            />
            <input
              placeholder="Phone"
              value={appealPhone}
              onChange={(e) => setAppealPhone(e.target.value)}
            />
            <textarea
              placeholder="Reason"
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
            />

            <p>{appealSuccess}</p>

            <button onClick={submitAppeal}>
              {appealSending ? "Sending..." : "Submit"}
            </button>
            <button onClick={() => setShowAppeal(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

// styles
const page = { minHeight: "100vh", display: "flex", justifyContent: "center", alignItems: "center", background: "#0d0f14", color: "#fff" };
const box = { padding: 30, borderRadius: 20, width: 350, background: "#1f2230" };
const title = { fontSize: 24 };
const subtitle = { marginBottom: 10 };
const oauthBtn = { width: "100%", marginBottom: 5 };
const inputStyle = { width: "100%", marginBottom: 10, padding: 10 };
const submitBtn = { width: "100%", padding: 10, background: "yellow" };
const divider = { margin: 10 };
const loginLink = { marginTop: 10, display: "block" };
