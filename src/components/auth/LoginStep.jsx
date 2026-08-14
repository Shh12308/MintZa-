import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { BACKEND } from "../../utils/api";
import { BASE_INPUT_CLASS, BTN_PRIMARY, BTN_SECONDARY } from "../../utils";
import { GoogleIcon, GitHubIcon, DiscordIcon } from "../icons";

const LoginStep = React.memo(function LoginStep({
  loginForm,
  setLoginForm,
  onGoToSignup,
}) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("email");
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // ── Local handler — no parent re-render on keystroke ──
  const handleChange = useCallback(
    (e) => {
      const { name, value } = e.target;
      setLoginForm((p) => ({ ...p, [name]: value }));
    },
    [setLoginForm]
  );

  const handleLogin = useCallback(
    async (e) => {
      e.preventDefault();
      setStatus("");

      const identifier = loginForm.identifier.trim();
      const password = loginForm.password;
      if (!identifier || !password) return setStatus("⚠️ Fill all fields");

      setIsLoading(true);
      setStatus("🔐 Verifying...");

      try {
        const res = await fetch(`${BACKEND}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: identifier, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Login failed");

        localStorage.setItem("mintza_token", data.token);
        localStorage.setItem("mintza_user", JSON.stringify(data.user));
        localStorage.setItem("activeAccount", JSON.stringify(data.user));

        setStatus("✅ Welcome back!");
        setTimeout(() => navigate(data.user?.is_kid ? "/kids" : "/"), 500);
      } catch (err) {
        setStatus("❌ " + err.message);
        setIsLoading(false);
      }
    },
    [loginForm, navigate]
  );

  const oauthLogin = useCallback((provider) => {
    // External redirect — must use window.location
    window.location.href = `${BACKEND}/api/auth/${provider}`;
  }, []);

  return (
    <div className="animate-slide-up">
      <h1 className="text-2xl font-bold mb-2 text-center">Welcome Back</h1>
      <p className="text-gray-400 text-sm text-center mb-6">Log in to MintZa</p>

      {/* Tabs */}
      <div className="flex mb-6 border-b border-white/10">
        {["email", "social"].map((tab) => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setStatus(""); }}
            className={`flex-1 pb-2 text-sm font-medium transition-colors border-b-2 capitalize ${
              activeTab === tab
                ? "text-[#facc15] border-[#facc15]"
                : "text-gray-500 border-transparent hover:text-gray-300"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "email" && (
        <form onSubmit={handleLogin} className="space-y-4 mb-6">
          <input
            name="identifier"
            placeholder="Email or Username"
            className={BASE_INPUT_CLASS}
            value={loginForm.identifier}
            onChange={handleChange}
            required
          />
          <input
            type="password"
            name="password"
            placeholder="Password"
            className={BASE_INPUT_CLASS}
            value={loginForm.password}
            onChange={handleChange}
            required
          />
          <button
            type="submit"
            disabled={isLoading}
            className={`${BTN_PRIMARY} disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isLoading ? "Logging in..." : "Log In"}
          </button>
        </form>
      )}

      {activeTab === "social" && (
        <div className="space-y-3 mb-6">
          {[
            { key: "google", Icon: GoogleIcon, label: "Continue with Google" },
            { key: "github", Icon: GitHubIcon, label: "Continue with GitHub" },
            { key: "discord", Icon: DiscordIcon, label: "Continue with Discord" },
          ].map(({ key, Icon, label }) => (
            <button
              key={key}
              onClick={() => oauthLogin(key)}
              className={`${BTN_SECONDARY} flex items-center justify-center gap-3`}
            >
              <Icon /> {label}
            </button>
          ))}
        </div>
      )}

      {status && (
        <p
          className={`text-xs text-center mt-4 mb-2 ${
            status.startsWith("❌") ? "text-red-400" : "text-gray-400"
          }`}
        >
          {status}
        </p>
      )}

      <p className="text-center text-gray-500 text-xs mt-4">
        Don't have an account?{" "}
        <button
          onClick={onGoToSignup}
          className="text-[#facc15] hover:underline font-semibold"
        >
          Sign up
        </button>
      </p>
    </div>
  );
});

export default LoginStep;
