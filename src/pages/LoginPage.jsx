import React, { useState, useEffect } from "react";

const API_BASE = "https://api.mintza.xyz";

export default function LoginPage() {
  const [status, setStatus] = useState("");
  const [activeTab, setActiveTab] = useState("email");
  const [captchaToken, setCaptchaToken] = useState("");

  const inputClass =
    "w-full h-12 bg-[#262626] text-sm text-white px-4 rounded-lg outline-none border border-transparent focus:border-[#facc15] transition-all placeholder-gray-500";

  const btnPrimary =
    "w-full h-11 bg-[#facc15] text-black text-sm font-semibold rounded-lg hover:bg-yellow-400 transition-all active:scale-[0.98]";

  const btnSecondary =
    "w-full h-11 bg-[#262626] text-white text-sm font-semibold rounded-lg border border-white/10 hover:bg-[#333] transition-colors";

  // ✅ Load Turnstile (if enabled)
  useEffect(() => {
    if (window.turnstile) {
      window.turnstile.render("#turnstile", {
        sitekey: "0x4AAAAAAC8mcwppYVkNORuA",
        callback: function (token) {
          setCaptchaToken(token);
        },
      });
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();

    const identifier = e.target.identifier.value.trim();
    const password = e.target.password.value;

    if (!identifier || !password) {
      return setStatus("⚠️ Fill all fields");
    }

    setStatus("🔐 Verifying...");

    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: identifier,
          password,
          captchaToken, // ✅ IMPORTANT for Cloudflare Turnstile
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        return setStatus("❌ " + (data.error || "Login failed"));
      }

      // ✅ IMPORTANT: match your backend key
      localStorage.setItem("mintza_token", data.token);
      localStorage.setItem("activeAccount", JSON.stringify(data.user));

      setStatus("✅ Welcome back!");

      setTimeout(() => {
        window.location.href = data.user?.is_kid ? "/kids" : "/";
      }, 500);
    } catch (err) {
      console.error(err);
      setStatus("❌ Network error");
    }
  };

  const oauth = (provider) => {
    window.location.href = `${API_BASE}/api/auth/${provider}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white">
      {/* Background glow */}
      <div className="fixed inset-0 z-[-1] opacity-20">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-[#facc15] rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-blue-600 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-[400px] bg-[#121212] border border-white/10 rounded-2xl p-8 shadow-2xl">
        <h1 className="text-2xl font-bold mb-2 text-center">
          Welcome Back
        </h1>
        <p className="text-gray-400 text-sm text-center mb-6">
          Log in to MintZa
        </p>

        {/* Tabs */}
        <div className="flex mb-6">
          <button
            onClick={() => setActiveTab("email")}
            className={`flex-1 py-2 text-sm ${
              activeTab === "email" ? "text-[#facc15]" : "text-gray-500"
            }`}
          >
            Email
          </button>

          <button
            onClick={() => setActiveTab("social")}
            className={`flex-1 py-2 text-sm ${
              activeTab === "social" ? "text-[#facc15]" : "text-gray-500"
            }`}
          >
            Social
          </button>
        </div>

        {/* EMAIL LOGIN */}
        {activeTab === "email" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              name="identifier"
              placeholder="Email or Username"
              className={inputClass}
              required
            />

            <input
              type="password"
              name="password"
              placeholder="Password"
              className={inputClass}
              required
            />

            {/* Cloudflare Turnstile */}
            <div id="turnstile" className="flex justify-center"></div>

            <button type="submit" className={btnPrimary}>
              Log In
            </button>
          </form>
        )}

        {/* SOCIAL LOGIN */}
        {activeTab === "social" && (
          <div className="space-y-3">
            <button onClick={() => oauth("google")} className={btnSecondary}>
              Continue with Google
            </button>

            <button onClick={() => oauth("github")} className={btnSecondary}>
              Continue with GitHub
            </button>

            <button onClick={() => oauth("discord")} className={btnSecondary}>
              Continue with Discord
            </button>
          </div>
        )}

        {status && (
          <p className="text-xs text-center mt-4 text-gray-400">
            {status}
          </p>
        )}
      </div>
    </div>
  );
}
