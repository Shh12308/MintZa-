import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { BASE_INPUT_CLASS, BTN_PRIMARY } from "../../utils";

const LoginStep = React.memo(function LoginStep({
  loginForm,
  setLoginForm,
  onGoToSignup,
  onGoToKidsAuth,
}) {
  const navigate = useNavigate();
  const { login } = useAuth();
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
        const data = await login(identifier, password);

// Save authentication token for API requests
if (data.token) {
  localStorage.setItem("mintza_token", data.token);
} else {
  throw new Error("Login succeeded, but no authentication token was returned.");
}

// Save user information
localStorage.setItem("mintza_user", JSON.stringify(data.user));

        setStatus("✅ Welcome back!");
        setTimeout(() => navigate(data.user?.is_kid ? "/kids" : "/"), 500);
      } catch (err) {
        setStatus("❌ " + err.message);
        setIsLoading(false);
      }
    },
    [loginForm, login, navigate]
  );

  return (
    <div className="animate-slide-up">
      <h1 className="text-2xl font-bold mb-2 text-center">Welcome Back</h1>
      <p className="text-gray-400 text-sm text-center mb-6">Log in to MintZa</p>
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

      <p className="text-center text-gray-500 text-xs mt-4">
        Under 13 or using a Kids account?{" "}
        <button
          type="button"
          onClick={onGoToKidsAuth}
          className="text-[#facc15] hover:underline font-semibold"
        >
          Kids login
        </button>
      </p>
    </div>
  );
});

export default LoginStep;
