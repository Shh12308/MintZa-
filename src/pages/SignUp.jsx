import React, { useState, useEffect, useRef } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

export default function SignupPage() {
  const API_BASE = "https://quick-r4k5.onrender.com";

  const [status, setStatus] = useState("");
  const [vpnBlocked, setVpnBlocked] = useState(false);
  const [needsCaptcha, setNeedsCaptcha] = useState(false);

  // Turnstile
  const [captchaToken, setCaptchaToken] = useState(null);
  const turnstileRef = useRef(null);

  // Age check
  const [showAgeStep, setShowAgeStep] = useState(false);
  const [age, setAge] = useState("");

  // Profile setup
  const [showProfileStep, setShowProfileStep] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [profileUrl, setProfileUrl] = useState("");

  // Signup data temporarily stored
  const [signupData, setSignupData] = useState(null);

  // Appeal Modal
  const [showAppeal, setShowAppeal] = useState(false);
  const [appealSuccess, setAppealSuccess] = useState("");
  const [appealSending, setAppealSending] = useState(false);
  const [suspendedData, setSuspendedData] = useState(null);
  const [appealEmail, setAppealEmail] = useState("");
  const [appealPhone, setAppealPhone] = useState("");
  const [appealReason, setAppealReason] = useState("");

  // Initial checks: VPN → Device ban → Suspension → Suspicious flag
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
          setNeedsCaptcha(true); // Require captcha for suspicious activity
          setStatus("🚫 VPN or Proxy detected. Turnstile verification required.");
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

        // Optional: flag captcha for multiple signup attempts
        if (data.suspicious) setNeedsCaptcha(true);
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
    if (!res.ok) return setAppealSuccess("❌ Appeal failed, try again");
    setAppealSuccess("✅ Appeal submitted — We’ll review it soon");
    setTimeout(() => setShowAppeal(false), 1500);
  };

  // Step 1: Signup
  const handleSignup = async (e) => {
    e.preventDefault();

    if (vpnBlocked) return setStatus("🚫 Disable VPN to sign up.");
    if (needsCaptcha && !captchaToken)
      return setStatus("❌ Please verify Turnstile captcha.");

    const username = e.target.username.value.trim();
    const email = e.target.email.value.trim().toLowerCase();
    const password = e.target.password.value;

    if (email.endsWith("@mintza.xyz"))
      return setStatus("❌ This email domain is reserved for staff only.");

    setStatus("Checking username & email...");
    const resCheck = await fetch(
      `${API_BASE}/check-user?username=${username}&email=${email}`
    );
    const checkData = await resCheck.json();
    if (checkData.usernameExists) return setStatus("❌ Username taken");
    if (checkData.emailExists) return setStatus("❌ Email registered");

    // Store signup data and go to age step
    setSignupData({ username, email, password, captchaToken });
    setShowAgeStep(true);
    setStatus("");
  };

  // Step 2: Age
  const handleAgeSubmit = async () => {
    const numericAge = parseInt(age);
    if (isNaN(numericAge) || numericAge < 1)
      return setStatus("❌ Enter a valid age");

    if (numericAge < 13) {
      // Mark as kid, redirect
      await fetch(`${API_BASE}/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...signupData, is_kid: true, age: numericAge }),
      });
      setStatus("✅ Redirecting to Kids section...");
      setTimeout(() => (window.location.href = "/kids"), 1000);
    } else {
      setShowProfileStep(true);
    }
  };

  // Step 3: Profile or skip
  const handleProfileSubmit = async () => {
    await fetch(`${API_BASE}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...signupData,
        is_kid: false,
        age: parseInt(age),
        display_name: displayName || signupData.username,
        profile: profileUrl || "",
      }),
    });
    setStatus("✅ Account ready! Redirecting...");
    setTimeout(() => (window.location.href = "/browse"), 1000);
  };

  // OAuth login
  const oauthLogin = (provider) => {
    if (vpnBlocked) {
      setStatus("🚫 VPN detected. OAuth blocked.");
      return;
    }
    window.location.href = `${API_BASE}/auth/${provider}`;
  };

  return (
    <div style={page}>
      <div style={box}>
        <h2 style={title}>Create Your MintZa Account</h2>
        <p style={subtitle}>{status || "Follow the steps to sign up"}</p>

        {/* OAuth */}
        <button style={oauthBtn} onClick={() => oauthLogin("google")}>
          Continue with Google
        </button>
        <button style={oauthBtn} onClick={() => oauthLogin("github")}>
          Continue with GitHub
        </button>
        <button style={oauthBtn} onClick={() => oauthLogin("discord")}>
          Continue with Discord
        </button>

        <div style={divider}>or</div>

        {/* Step 1: Signup */}
        {!showAgeStep && !showProfileStep && (
          <form onSubmit={handleSignup}>
            <input name="username" required placeholder="Username" style={inputStyle} />
            <input name="email" type="email" required placeholder="Email" style={inputStyle} />
            <input
              name="password"
              type="password"
              required
              minLength={8}
              placeholder="Password"
              style={inputStyle}
            />

            {needsCaptcha && (
              <div style={{ margin: "15px 0" }}>
                <Turnstile
                  ref={turnstileRef}
                  siteKey="YOUR_TURNSTILE_SITE_KEY"
                  onSuccess={(token) => setCaptchaToken(token)}
                  onExpire={() => setCaptchaToken(null)}
                  options={{ theme: "dark" }}
                />
              </div>
            )}

            <button type="submit" style={submitBtn}>
              Sign Up
            </button>
          </form>
        )}

        {/* Step 2: Age */}
        {showAgeStep && !showProfileStep && (
          <div>
            <input
              type="number"
              placeholder="Enter your age"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              style={inputStyle}
            />
            <button onClick={handleAgeSubmit} style={submitBtn}>
              Continue
            </button>
          </div>
        )}

        {/* Step 3: Optional profile */}
        {showProfileStep && (
          <div>
            <input
              placeholder="Display Name (optional)"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              style={inputStyle}
            />
            <input
              placeholder="Profile Image URL (optional)"
              value={profileUrl}
              onChange={(e) => setProfileUrl(e.target.value)}
              style={inputStyle}
            />
            <button onClick={handleProfileSubmit} style={submitBtn}>
              Finish Setup
            </button>
            <button
              onClick={handleProfileSubmit}
              style={{ ...submitBtn, background: "#555", marginTop: "10px" }}
            >
              Skip
            </button>
          </div>
        )}

        <a href="/login" style={loginLink}>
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

// Styles
const page = {
  minHeight: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  background: "linear-gradient(135deg,#0d0f14,#1f2230)",
  color: "#f1f1f1",
};
const box = {
  background: "rgba(18,28,45,0.95)",
  padding: "40px",
  borderRadius: "2rem",
  width: "100%",
  maxWidth: "400px",
  textAlign: "center",
  boxShadow: "0 20px 60px rgba(0,170,255,0.4)",
};
const title = { fontSize: "2.5rem", fontWeight: "800", color: "#facc15" };
const subtitle = { color: "#9ca3af", marginBottom: "20px" };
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
const submitBtn = {
  background: "#facc15",
  width: "100%",
  padding: "14px",
  borderRadius: "12px",
  color: "#111",
  fontWeight: "600",
  marginTop: "10px",
};
const divider = { margin: "20px 0", color: "#9ca3af" };
const loginLink = { marginTop: "20px", display: "block", color: "#facc15" };
