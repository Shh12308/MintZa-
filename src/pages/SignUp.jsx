import React, { useState, useEffect, useRef } from "react";
import ReCAPTCHA from "react-google-recaptcha";

export default function SignupPage() {
  const API_BASE = "https://quick-r4k5.onrender.com";

  const [status, setStatus] = useState("");
  const [vpnBlocked, setVpnBlocked] = useState(false);

  // Captcha
  const [captchaToken, setCaptchaToken] = useState(null);
  const recaptchaRef = useRef(null);

  // Appeal Modal States
  const [showAppeal, setShowAppeal] = useState(false);
  const [appealSuccess, setAppealSuccess] = useState("");
  const [appealSending, setAppealSending] = useState(false);
  const [suspendedData, setSuspendedData] = useState(null);

  const [appealEmail, setAppealEmail] = useState("");
  const [appealPhone, setAppealPhone] = useState("");
  const [appealReason, setAppealReason] = useState("");

  // Initial checks: VPN → Device ban → Suspension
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

        // VPN CHECK
        const vpnRes = await fetch(`${API_BASE}/auth/check-vpn`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });

        const vpnData = await vpnRes.json();

        if (vpnData.vpn) {
          setVpnBlocked(true);
          setStatus("🚫 VPN or Proxy detected. Disable it to continue.");
          return;
        }

        // Device check
        const res = await fetch(`${API_BASE}/auth/check-device`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deviceId }),
        });

        const data = await res.json();

        if (data.banned) {
          setStatus(`⛔ Device Banned: ${data.reason}`);
          return;
        }

        if (data.suspended) {
          setSuspendedData(data);
          setStatus("❌ Account Suspended");
          setShowAppeal(true);
        }
      } catch {
        setStatus("⚠️ Network error. Try again later.");
      }
    };

    checkAll();
  }, []);

  // Appeal submission
  const submitAppeal = async () => {
    setAppealSending(true);

    const res = await fetch(`${API_BASE}/appeal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: appealEmail,
        phone: appealPhone,
        reason: appealReason,
        deviceId: localStorage.getItem("deviceId"),
      }),
    });

    const data = await res.json();
    setAppealSending(false);

    if (!res.ok) {
      setAppealSuccess("❌ Appeal failed, try again");
      return;
    }

    setAppealSuccess("✅ Appeal submitted — We’ll review it soon");
    setTimeout(() => setShowAppeal(false), 1500);
  };

  // Signup
  const handleSignup = async (e) => {
    e.preventDefault();

    if (vpnBlocked) {
      return setStatus("🚫 Disable VPN or Proxy to create an account.");
    }

    if (!captchaToken) {
      return setStatus("❌ Please verify you are not a robot.");
    }

    const username = e.target.username.value.trim();
    const email = e.target.email.value.trim().toLowerCase();
    const password = e.target.password.value;

    if (email.endsWith("@mintza.xyz")) {
      return setStatus("❌ This email domain is reserved for MintZa staff only.");
    }

    setStatus("Checking username & email...");

    const resCheck = await fetch(
      `${API_BASE}/check-user?username=${username}&email=${email}`
    );

    const checkData = await resCheck.json();

    if (checkData.usernameExists) {
      return setStatus("❌ Username already taken");
    }

    if (checkData.emailExists) {
      return setStatus("❌ Email already registered");
    }

    setStatus("Creating account...");

    const res = await fetch(`${API_BASE}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        email,
        password,
        captchaToken, // send to backend
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      recaptchaRef.current.reset();
      setCaptchaToken(null);
      return setStatus("❌ " + (data.error || "Signup failed"));
    }

    setStatus("✅ Account created! Redirecting...");
    setTimeout(() => (window.location.href = "/login"), 1200);
  };

  // OAuth
  const oauthLogin = (provider) => {
    if (vpnBlocked) {
      setStatus("🚫 VPN or Proxy detected. OAuth login blocked.");
      return;
    }

    window.location.href = `${API_BASE}/auth/${provider}`;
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
      }}
    >
      <div
        style={{
          background: "rgba(18,28,45,0.95)",
          padding: "40px",
          borderRadius: "2rem",
          width: "100%",
          maxWidth: "400px",
          textAlign: "center",
          boxShadow: "0 20px 60px rgba(0,170,255,0.4)",
        }}
      >
        <h2 style={{ fontSize: "2.5rem", fontWeight: "800", color: "#facc15" }}>
          Create Your MintZa Account
        </h2>

        <p style={{ color: "#9ca3af", marginBottom: "20px" }}>
          {status || "Choose a sign-up method"}
        </p>

        <button style={oauthBtn} onClick={() => oauthLogin("google")}>
          Continue with Google
        </button>
        <button style={oauthBtn} onClick={() => oauthLogin("github")}>
          Continue with GitHub
        </button>
        <button style={oauthBtn} onClick={() => oauthLogin("discord")}>
          Continue with Discord
        </button>

        <div style={{ margin: "20px 0", color: "#9ca3af" }}>or</div>

        <form onSubmit={handleSignup}>
          <input name="username" required placeholder="Username" style={inputStyle} />
          <input
            name="email"
            type="email"
            required
            placeholder="you@example.com"
            style={inputStyle}
          />
          <input
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="********"
            style={inputStyle}
          />

          <div style={{ margin: "15px 0" }}>
            <ReCAPTCHA
              ref={recaptchaRef}
              sitekey="YOUR_GOOGLE_RECAPTCHA_SITE_KEY"
              onChange={(token) => setCaptchaToken(token)}
              theme="dark"
            />
          </div>

          <button
            type="submit"
            style={{
              background: "#facc15",
              width: "100%",
              padding: "14px",
              borderRadius: "12px",
              color: "#111",
              fontWeight: "600",
              marginTop: "10px",
            }}
          >
            Sign Up
          </button>
        </form>

        <a
          href="/login"
          style={{ marginTop: "20px", display: "block", color: "#facc15" }}
        >
          Already have an account?
        </a>
      </div>

      {/* Appeal Modal unchanged */}
      {showAppeal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-gray-900 p-6 rounded-2xl w-96 border border-gray-700">
            <h2 className="text-xl font-bold mb-3">Appeal Suspension</h2>

            <p className="text-sm text-gray-400 mb-2">
              {suspendedData?.reason || "Violation of rules"}
            </p>

            <p className="text-xs text-gray-500 mb-4">
              Suspended until:{" "}
              <span className="text-yellow-400">
                {new Date(suspendedData?.ends).toLocaleString()}
              </span>
            </p>

            <input
              placeholder="Account email"
              className="w-full mb-3 p-2 rounded bg-gray-800"
              value={appealEmail}
              onChange={(e) => setAppealEmail(e.target.value)}
            />

            <input
              placeholder="Phone number"
              className="w-full mb-3 p-2 rounded bg-gray-800"
              value={appealPhone}
              onChange={(e) => setAppealPhone(e.target.value)}
            />

            <textarea
              placeholder="Explain why we should unban you"
              className="w-full mb-3 p-2 rounded bg-gray-800 h-28 resize-none"
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
            />

            {appealSuccess && (
              <p className="text-green-400 text-sm mb-3">{appealSuccess}</p>
            )}

            <button
              onClick={submitAppeal}
              className="bg-yellow-500 text-black w-full py-2 rounded font-bold"
            >
              {appealSending ? "Sending..." : "Submit Appeal"}
            </button>

            <button
              onClick={() => setShowAppeal(false)}
              className="w-full mt-3 text-gray-400 text-sm hover:text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const oauthBtn = {
  width: "100%",
  padding: "12px",
  borderRadius: "12px",
  marginBottom: "10px",
  background: "rgba(255,255,255,0.1)",
};

const inputStyle = {
  width: "100%",
  padding: "14px",
  borderRadius: "12px",
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.2)",
  color: "#f1f1f1",
  marginBottom: "10px",
};
