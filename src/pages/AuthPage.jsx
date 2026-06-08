import React, { useState, useEffect, useCallback } from "react";

const API_BASE = "https://api.mintza.xyz";

// --- Icons Component ---
const Icons = {
  Google: () => (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
      <path
        fill="currentColor"
        d="M21.35,11.1H12.18V13.83H18.69C18.36,17.64 15.19,19.27 12.19,19.27C8.36,19.27 5,16.25 5,12C5,7.9 8.2,4.73 12.2,4.73C15.29,4.73 17.1,6.7 17.1,6.7L19,4.72C19,4.72 16.56,2 12.1,2C6.42,2 2.03,6.8 2.03,12C2.03,17.05 6.16,22 12.25,22C17.6,22 21.5,18.33 21.5,12.91C21.5,11.76 21.35,11.1 21.35,11.1Z"
      />
    </svg>
  ),
  GitHub: () => (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  ),
  Discord: () => (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
    </svg>
  ),
  Chevron: () => (
    <svg
      className="w-4 h-4 text-gray-400 pointer-events-none"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M19 9l-7 7-7-7"
      />
    </svg>
  ),
  Check: () => (
    <svg
      className="w-3 h-3 text-white"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={4}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  ),
  ArrowRight: () => (
    <svg
      className="w-4 h-4"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2.5}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
    </svg>
  ),
};

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });

const AuthPage = () => {
  // --- State ---
  const [isOAuth, setIsOAuth] = useState(false);
  const [oauthToken, setOauthToken] = useState(null);
  
  // Tab state specifically for the Login View
  const [activeLoginTab, setActiveLoginTab] = useState("email");

  const [step, setStep] = useState("login"); // login | options | credentials | checking | username | profile
  const [status, setStatus] = useState("");
  const [rayId, setRayId] = useState("");
  const [ageGroup, setAgeGroup] = useState(null);

  const [form, setForm] = useState({
    email: "",
    password: "",
    identifier: "", // For login
    day: "",
    month: "",
    year: "",
    username: "",
    profilePic: null,
  });

  const [passwordStrength, setPasswordStrength] = useState(0);
  const [usernameStatus, setUsernameStatus] = useState("idle");
  const [emailStatus, setEmailStatus] = useState("idle");
  const [suggestions, setSuggestions] = useState([]);
  const [emailValid, setEmailValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);

  // --- Styles ---
  const styles = `
    @keyframes slideUp { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: translateY(0); } }
    @keyframes fadeIn { 0% { opacity: 0; } 100% { opacity: 1; } }
    @keyframes pulseGlow { 0%, 100% { box-shadow: 0 0 15px rgba(250, 204, 21, 0.3); } 50% { box-shadow: 0 0 25px rgba(250, 204, 21, 0.6); } }
    @keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
    .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .animate-fade-in { animation: fadeIn 0.2s ease-out forwards; }
    .btn-ready { animation: pulseGlow 2s ease-in-out infinite; }
    .btn-shimmer { background: linear-gradient(90deg, #facc15 0%, #fde68a 50%, #facc15 100%); background-size: 200% 100%; animation: shimmer 2s linear infinite; }
  `;

  const baseInputClass =
    "w-full h-12 bg-[#262626] text-sm text-white px-4 rounded-lg outline-none border border-transparent focus:border-[#facc15] transition-all placeholder-gray-500";
  const btnPrimary =
    "w-full h-11 bg-[#facc15] text-black text-sm font-semibold rounded-lg hover:bg-yellow-400 transition-all active:scale-[0.98]";
  const btnSecondary =
    "w-full h-11 bg-[#262626] text-white text-sm font-semibold rounded-lg border border-white/10 hover:bg-[#333] transition-colors";

  // --- Effects ---
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const source = params.get("source");

    if (token && source === "oauth") {
      setIsOAuth(true);
      setOauthToken(token);
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);

      fetch(`${API_BASE}/api/user/access`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.email) {
            setForm((prev) => ({ ...prev, email: data.email }));
          }
        })
        .catch((err) => console.error("Failed to fetch user details", err));

      setStep("credentials");
    }
  }, []);

  useEffect(() => {
    const pwd = form.password;
    let s = 0;
    if (pwd.length > 5) s++;
    if (pwd.length > 8) s++;
    if (/[A-Z]/.test(pwd)) s++;
    if (/[0-9]/.test(pwd)) s++;
    if (/[^A-Za-z0-9]/.test(pwd)) s++;
    setPasswordStrength(s);
  }, [form.password]);

  useEffect(() => {
    setEmailValid(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email));
  }, [form.email]);

  // Username Check Effect
  useEffect(() => {
    if (step !== "username") {
      setIsCheckingAvailability(false);
      return;
    }

    if (!form.username || (!isOAuth && !form.email)) {
      setIsCheckingAvailability(false);
      return;
    }

    if (usernameStatus !== "idle") {
      setIsCheckingAvailability(false);
      return;
    }

    setEmailStatus("idle");
    setSuggestions([]);
    setIsCheckingAvailability(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const doCheck = async () => {
      try {
        const params = new URLSearchParams({
          username: form.username,
          ...(isOAuth ? {} : { email: form.email }),
        });

        const headers = {};
        if (isOAuth && oauthToken) {
          headers["Authorization"] = `Bearer ${oauthToken}`;
        }

        const res = await fetch(`${API_BASE}/api/check-username?${params.toString()}`, {
          signal: controller.signal,
          headers,
        });

        const data = await res.json();

        setUsernameStatus(data.usernameAvailable ? "available" : "taken");
        setEmailStatus(data.emailAvailable ? "available" : "taken");

        setSuggestions(
          data.usernameAvailable
            ? []
            : [
                form.username + Math.floor(Math.random() * 100),
                form.username + "_official",
              ]
        );
      } catch (err) {
        if (err.name === "AbortError") return;
        if (err instanceof DOMException) return;
        console.warn("Network error checking username:", err.message);
      } finally {
        setIsCheckingAvailability(false);
        clearTimeout(timeoutId);
      }
    };

    const debounceTimer = setTimeout(doCheck, 800);

    return () => {
      clearTimeout(debounceTimer);
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [form.username, form.email, step, usernameStatus, isOAuth, oauthToken]);

  // --- Handlers ---
  const handleChange = useCallback((e) => {
    const { name, value, files } = e.target;
    setForm((prev) => ({ ...prev, [name]: files ? files[0] : value }));
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setStatus("");

    const identifier = form.identifier.trim();
    const password = form.password;

    if (!identifier || !password) {
      return setStatus("⚠️ Fill all fields");
    }

    setIsLoading(true);
    setStatus("🔐 Verifying...");

    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: identifier, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      localStorage.setItem("mintza_token", data.token);
      localStorage.setItem("mintza_user", JSON.stringify(data.user));
      localStorage.setItem("activeAccount", JSON.stringify(data.user));

      setStatus("✅ Welcome back!");
      setTimeout(() => {
        window.location.href = data.user?.is_kid ? "/kids" : "/";
      }, 500);
    } catch (err) {
      setStatus("❌ " + err.message);
      setIsLoading(false);
    }
  };

  const handleCredentialsSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setStatus("");

      const day = parseInt(form.day);
      const month = parseInt(form.month);
      const year = parseInt(form.year);

      if (!day || !month || !year) return setStatus("Enter your birthday.");

      const birthDate = new Date(year, month - 1, day);
      const today = new Date();

      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;

      if (isNaN(age) || age < 1) return setStatus("Invalid date.");

      if (!isOAuth) {
        if (!emailValid) return setStatus("Invalid email.");
        if (passwordStrength < 3) return setStatus("Password is too weak.");
      }

      // Kids Flow
      if (age <= 12) {
        setIsLoading(true);
        setStatus("Creating safe Kids Account...");

        try {
          const generatedUsername = `user_${Math.floor(Math.random() * 1000000)}`;
          let res, data;

          if (isOAuth) {
            res = await fetch(`${API_BASE}/api/user/profile`, {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${oauthToken}`,
              },
              body: JSON.stringify({
                username: generatedUsername,
                dob: `${form.year}-${form.month.toString().padStart(2, "0")}-${form.day.toString().padStart(2, "0")}`,
                profile_url: null,
                is_kids: true,
              }),
            });
            data = await res.json();
            if (!res.ok) throw new Error(data.error || "Profile update failed");
          } else {
            res = await fetch(`${API_BASE}/api/auth/register`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                username: generatedUsername,
                email: form.email,
                password: form.password,
                dob: `${form.year}-${form.month.toString().padStart(2, "0")}-${form.day.toString().padStart(2, "0")}`,
                profile_url: null,
                is_kids: true,
              }),
            });
            data = await res.json();
            if (!res.ok) throw new Error(data.error || "Signup failed");

            if (data.token) {
              localStorage.setItem("mintza_token", data.token);
              localStorage.setItem("mintza_user", JSON.stringify(data.user));
            }
          }

          setStatus("✅ Account created!");
          setTimeout(() => (window.location.href = "/kids"), 1000);
        } catch (err) {
          if (err instanceof DOMException) return;
          setStatus("❌ " + err.message);
          setIsLoading(false);
        }
      } 
      // Adult Flow
      else {
        setAgeGroup("adult");
        setRayId(Math.random().toString(36).substring(2, 15));
        setStep("checking");
        setTimeout(() => setStep("username"), 2500);
      }
    },
    [form, emailValid, passwordStrength, isOAuth, oauthToken]
  );

  const selectSuggestion = useCallback((name) => {
    setForm((prev) => ({ ...prev, username: name }));
    setUsernameStatus("idle");
    setSuggestions([]);
  }, []);

  const handleUsernameNext = useCallback(() => {
    if (usernameStatus !== "available") return;
    setStatus("");
    setStep("profile");
  }, [usernameStatus]);

  const handleFinalSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setStatus("Creating account...");
      setIsLoading(true);

      try {
        let profilePicBase64 = null;
        if (form.profilePic) {
          profilePicBase64 = await fileToBase64(form.profilePic);
        }

        let res, data;

        if (isOAuth) {
          res = await fetch(`${API_BASE}/api/user/profile`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${oauthToken}`,
            },
            body: JSON.stringify({
              username: form.username,
              dob: `${form.year}-${form.month.toString().padStart(2, "0")}-${form.day.toString().padStart(2, "0")}`,
              profile_url: profilePicBase64,
              is_kids: false,
            }),
          });
          data = await res.json();
          if (!res.ok) throw new Error(data.error || "Profile update failed");
        } else {
          res = await fetch(`${API_BASE}/api/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              username: form.username,
              email: form.email,
              password: form.password,
              dob: `${form.year}-${form.month.toString().padStart(2, "0")}-${form.day.toString().padStart(2, "0")}`,
              profile_url: profilePicBase64,
              is_kids: false,
            }),
          });
          data = await res.json();
          if (!res.ok) throw new Error(data.error || "Signup failed");

          if (data.token) {
            localStorage.setItem("mintza_token", data.token);
            localStorage.setItem("mintza_user", JSON.stringify(data.user));
          }
        }

        setStatus("✅ Account created!");
        setTimeout(() => (window.location.href = "/callback"), 1000);
      } catch (err) {
        if (err instanceof DOMException) return;
        setStatus("❌ " + err.message);
        setIsLoading(false);
      }
    },
    [form, isOAuth, oauthToken]
  );

  const oauthLogin = useCallback(
    (provider) => (window.location.href = `${API_BASE}/api/auth/${provider}`),
    []
  );

  // --- Renders ---
  const renderBack = (targetStep) => {
    if (isOAuth && step === "credentials") return null;
    return (
      <button
        onClick={() => {
          setStep(targetStep);
          setStatus("");
        }}
        className="text-xs text-gray-500 mb-6 hover:text-white transition-colors flex items-center gap-1"
      >
        ← Back
      </button>
    );
  };

  const isUsernameReady = usernameStatus === "available";

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white relative font-sans selection:bg-[#facc15]/30">
      <style>{styles}</style>

      {/* Background Glow */}
      <div className="fixed inset-0 z-[-1] opacity-20 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-[#facc15] rounded-full blur-[120px] mix-blend-screen"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-blue-600 rounded-full blur-[120px] mix-blend-screen"></div>
      </div>

      <div className="w-full max-w-[400px] bg-[#121212] border border-white/8 rounded-2xl shadow-2xl relative z-20 p-8 mx-4 min-h-[500px] flex flex-col justify-center">
        
        {/* --- LOGIN STEP (With Tabs) --- */}
        {step === "login" && (
          <div className="animate-slide-up">
            <h1 className="text-2xl font-bold mb-2 text-center">Welcome Back</h1>
            <p className="text-gray-400 text-sm text-center mb-6">Log in to MintZa</p>

            {/* Tabs */}
            <div className="flex mb-6 border-b border-white/10">
              <button
                onClick={() => { setActiveLoginTab("email"); setStatus(""); }}
                className={`flex-1 pb-2 text-sm font-medium transition-colors border-b-2 ${
                  activeLoginTab === "email" 
                    ? "text-[#facc15] border-[#facc15]" 
                    : "text-gray-500 border-transparent hover:text-gray-300"
                }`}
              >
                Email
              </button>
              <button
                onClick={() => { setActiveLoginTab("social"); setStatus(""); }}
                className={`flex-1 pb-2 text-sm font-medium transition-colors border-b-2 ${
                  activeLoginTab === "social" 
                    ? "text-[#facc15] border-[#facc15]" 
                    : "text-gray-500 border-transparent hover:text-gray-300"
                }`}
              >
                Social
              </button>
            </div>

            {/* Email Login Tab */}
            {activeLoginTab === "email" && (
              <form onSubmit={handleLogin} className="space-y-4 mb-6">
                <input
                  name="identifier"
                  placeholder="Email or Username"
                  className={baseInputClass}
                  value={form.identifier}
                  onChange={handleChange}
                  required
                />
                <input
                  type="password"
                  name="password"
                  placeholder="Password"
                  className={baseInputClass}
                  value={form.password}
                  onChange={handleChange}
                  required
                />
                <button type="submit" disabled={isLoading} className={`${btnPrimary} disabled:opacity-50 disabled:cursor-not-allowed`}>
                  {isLoading ? "Logging in..." : "Log In"}
                </button>
              </form>
            )}

            {/* Social Login Tab */}
            {activeLoginTab === "social" && (
              <div className="space-y-3 mb-6">
                <button
                  onClick={() => oauthLogin("google")}
                  className={btnSecondary + " flex items-center justify-center gap-3"}
                >
                  <Icons.Google /> Continue with Google
                </button>
                <button
                  onClick={() => oauthLogin("github")}
                  className={btnSecondary + " flex items-center justify-center gap-3"}
                >
                  <Icons.GitHub /> Continue with GitHub
                </button>
                <button
                  onClick={() => oauthLogin("discord")}
                  className={btnSecondary + " flex items-center justify-center gap-3"}
                >
                  <Icons.Discord /> Continue with Discord
                </button>
              </div>
            )}

            {status && (
              <p className={`text-xs text-center mt-4 mb-2 ${status.startsWith("❌") ? "text-red-400" : "text-gray-400"}`}>
                {status}
              </p>
            )}

            <p className="text-center text-gray-500 text-xs mt-4">
              Don't have an account?{" "}
              <button
                onClick={() => { setStep("options"); setStatus(""); }}
                className="text-[#facc15] hover:underline font-semibold"
              >
                Sign up
              </button>
            </p>
          </div>
        )}

        {/* --- CHECKING STEP --- */}
        {step === "checking" && (
          <div className="flex flex-col items-center justify-center animate-fade-in text-center py-10">
            <div className="w-10 h-10 border-2 border-[#facc15] border-t-transparent rounded-full animate-spin mb-4"></div>
            <h2 className="text-lg font-semibold mb-1">Verifying...</h2>
            <p className="text-gray-500 text-sm">Checking ID: {rayId}</p>
          </div>
        )}

        {/* --- SIGNUP OPTIONS STEP --- */}
        {step === "options" && (
          <div className="flex flex-col items-center animate-slide-up">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#facc15] to-yellow-600 flex items-center justify-center mb-6 shadow-lg shadow-[#facc15]/20">
              <svg
                className="w-8 h-8 text-black"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold mb-1">Welcome to MintZa</h1>
            <p className="text-gray-400 text-sm mb-8 text-center">
              Join the community.
            </p>

            <div className="w-full space-y-3 mb-6">
              <button
                onClick={() => oauthLogin("google")}
                className={btnSecondary + " flex items-center justify-center gap-3"}
              >
                <Icons.Google /> Continue with Google
              </button>
              <button
                onClick={() => oauthLogin("github")}
                className={btnSecondary + " flex items-center justify-center gap-3"}
              >
                <Icons.GitHub /> Continue with GitHub
              </button>
            </div>

            <div className="flex items-center gap-4 w-full mb-6">
              <div className="h-px bg-white/10 flex-1"></div>
              <span className="text-xs text-gray-500 font-medium">OR</span>
              <div className="h-px bg-white/10 flex-1"></div>
            </div>

            <button
              onClick={() => setStep("credentials")}
              className={btnPrimary}
            >
              Sign up with email
            </button>

            <p className="text-center text-gray-500 text-xs mt-6">
              Already have an account?{" "}
              <button
                onClick={() => { setStep("login"); setStatus(""); }}
                className="text-[#facc15] hover:underline font-semibold"
              >
                Log in
              </button>
            </p>
          </div>
        )}

        {/* --- SIGNUP CREDENTIALS STEP --- */}
        {step === "credentials" && (
          <div className="animate-slide-up">
            {renderBack("options")}

            {isOAuth ? (
              <>
                <h2 className="text-xl font-bold mb-2">Complete Profile</h2>
                <div className="mb-6 flex items-center gap-2 text-sm text-gray-400">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  Signed in as <span className="text-white font-medium">{form.email}</span>
                </div>
              </>
            ) : (
              <h2 className="text-xl font-bold mb-6">Create Account</h2>
            )}

            {status && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400">
                {status}
              </div>
            )}

            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              {!isOAuth && (
                <>
                  <input
                    name="email"
                    type="email"
                    placeholder="Email"
                    value={form.email}
                    onChange={handleChange}
                    className={baseInputClass}
                    autoComplete="email"
                  />

                  <div className="relative">
                    <input
                      name="password"
                      type="password"
                      placeholder="Password"
                      value={form.password}
                      onChange={handleChange}
                      className={baseInputClass}
                      autoComplete="new-password"
                    />
                    {form.password && (
                      <div className="absolute -bottom-3 left-0 w-full flex gap-1">
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className={`h-0.5 flex-1 rounded-full transition-colors ${
                              passwordStrength >= i
                                ? passwordStrength > 3
                                  ? "bg-green-500"
                                  : "bg-[#facc15]"
                                : "bg-white/10"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="h-2"></div>
                </>
              )}

              <div>
                <label className="block text-xs text-gray-400 mb-2 ml-1 font-medium">
                  Date of Birth
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <div className="relative">
                    <select
                      name="day"
                      value={form.day}
                      onChange={handleChange}
                      required
                      className={`${baseInputClass} appearance-none pr-8 bg-[#1f1f1f]`}
                    >
                      <option value="" disabled>Day</option>
                      {[...Array(31)].map((_, i) => (
                        <option key={i} value={i + 1}>{i + 1}</option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <Icons.Chevron />
                    </div>
                  </div>
                  <div className="relative">
                    <select
                      name="month"
                      value={form.month}
                      onChange={handleChange}
                      required
                      className={`${baseInputClass} appearance-none pr-8 bg-[#1f1f1f]`}
                    >
                      <option value="" disabled>Mth</option>
                      {[...Array(12)].map((_, i) => (
                        <option key={i} value={i + 1}>{i + 1}</option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <Icons.Chevron />
                    </div>
                  </div>
                  <div className="relative">
                    <select
                      name="year"
                      value={form.year}
                      onChange={handleChange}
                      required
                      className={`${baseInputClass} appearance-none pr-8 bg-[#1f1f1f]`}
                    >
                      <option value="" disabled>Year</option>
                      {Array.from({ length: 100 }, (_, i) => 2024 - i).map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <Icons.Chevron />
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className={`${btnPrimary} disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isLoading ? "Processing..." : isOAuth ? "Continue" : "Next"}
              </button>
            </form>
          </div>
        )}

        {/* --- USERNAME STEP --- */}
        {step === "username" && (
          <div className="animate-slide-up">
            {renderBack("credentials")}
            <h3 className="text-xl font-bold mb-1">Choose username</h3>
            <p className="text-xs text-gray-400 mb-6">
              Your unique identity on MintZa.
            </p>

            {isCheckingAvailability && (
              <div className="mb-4 text-center" style={{ color: "#38bdf8", fontSize: "12px" }}>
                Checking availability...
              </div>
            )}

            <div className="relative mb-4">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
                @
              </div>
              <input
                name="username"
                placeholder="Username"
                value={form.username}
                onChange={(e) => {
                  handleChange(e);
                  setUsernameStatus("idle");
                  setSuggestions([]);
                }}
                autoComplete="off"
                autoCorrect="off"
                spellCheck="false"
                className={`${baseInputClass} pl-8 ${
                  usernameStatus === "taken"
                    ? "border-red-500 focus:border-red-500"
                    : usernameStatus === "available"
                    ? "border-green-500 focus:border-green-500"
                    : ""
                }`}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
                {isCheckingAvailability && (
                  <span className="w-4 h-4 border-2 border-[#facc15] border-t-transparent rounded-full animate-spin"></span>
                )}
                {usernameStatus === "available" && (
                  <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                    <Icons.Check />
                  </div>
                )}
                {usernameStatus === "taken" && (
                  <span className="text-red-500 font-bold">✕</span>
                )}
              </div>
            </div>

            {!isOAuth && emailStatus === "taken" && !isCheckingAvailability && (
              <div className="mb-3 p-2 bg-red-500/10 border border-red-500/30 rounded text-red-400 text-xs">
                This email is already registered.
              </div>
            )}
            {usernameStatus === "taken" && !isCheckingAvailability && (
              <div className="mb-3 p-2 bg-red-500/10 border border-red-500/30 rounded text-red-400 text-xs">
                Username is taken.
              </div>
            )}

            {suggestions.length > 0 && !isCheckingAvailability && (
              <div className="mb-6">
                <p className="text-xs text-gray-400 mb-2">Suggestions:</p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => selectSuggestion(s)}
                      className="bg-[#262626] border border-white/10 text-[#facc15] px-3 py-1.5 rounded-full text-xs font-medium hover:bg-[#333] transition"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleUsernameNext}
              disabled={!isUsernameReady}
              className={`
                w-full h-11 rounded-lg text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2
                ${
                  isUsernameReady
                    ? "btn-ready btn-shimmer text-black hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                    : "bg-[#333] text-gray-500 cursor-not-allowed"
                }
              `}
            >
              {isCheckingAvailability ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-gray-500 border-t-transparent rounded-full animate-spin"></span>
                  Checking...
                </span>
              ) : isUsernameReady ? (
                <span className="flex items-center gap-2">
                  Continue
                  <Icons.ArrowRight />
                </span>
              ) : (
                "Choose an available username"
              )}
            </button>
          </div>
        )}

        {/* --- PROFILE STEP --- */}
        {step === "profile" && (
          <div className="animate-slide-up">
            {renderBack("username")}

            <h3 className="text-xl font-bold mb-1 text-center">Profile Photo</h3>
            <p className="text-gray-400 text-center text-xs mb-6">
              Optional but recommended.
            </p>

            {status && (
              <div
                className={`text-center text-xs mb-4 p-2 rounded ${
                  status.startsWith("✅")
                    ? "text-green-400 bg-green-500/10"
                    : "text-red-400 bg-red-500/10"
                }`}
              >
                {status}
              </div>
            )}

            <form onSubmit={handleFinalSubmit} className="space-y-6">
              <div className="flex flex-col items-center">
                <div className="relative w-24 h-24 rounded-full bg-[#262626] flex items-center justify-center overflow-hidden border-2 border-white/10 group cursor-pointer mb-3">
                  {form.profilePic ? (
                    <img
                      src={URL.createObjectURL(form.profilePic)}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <svg
                      className="w-8 h-8 text-gray-500 group-hover:text-[#facc15] transition"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                  )}
                  <input
                    type="file"
                    name="profilePic"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    accept="image/*"
                    onChange={handleChange}
                  />
                </div>
                <span
                  className="text-xs font-semibold text-white hover:text-[#facc15] transition cursor-pointer"
                  onClick={() =>
                    document.querySelector('input[name="profilePic"]').click()
                  }
                >
                  {form.profilePic ? "Change Photo" : "Upload"}
                </span>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className={`${btnPrimary} flex items-center justify-center gap-2`}
              >
                {isLoading ? (
                  <span className="animate-spin h-4 w-4 border-2 border-black border-t-transparent rounded-full"></span>
                ) : isOAuth ? (
                  "Complete Setup"
                ) : (
                  "Complete Sign Up"
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthPage;
