import React, { useState, useEffect } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

// =======================
//   STYLES OBJECTS
// =======================
const box = {
  background: "#111827",
  padding: "40px",
  borderRadius: "24px",
  width: "100%",
  boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)",
  border: "1px solid rgba(255,255,255,0.05)"
};

const modalBox = {
  background: "#111827",
  width: "100%",
  maxWidth: "400px",
  padding: "40px",
  borderRadius: "24px",
  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)",
  border: "1px solid #374151"
};

const logoStyle = {
  fontSize: "2.5rem",
  fontWeight: "800",
  marginBottom: "20px",
  background: "linear-gradient(to right, #facc15, #fbbf24)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
};

export default function SignUp() {
  const API_BASE = "https://quick-production-b60d.up.railway.app";

  // --- STATE MANAGEMENT ---
  const [step, setStep] = useState("options");
  const [status, setStatus] = useState("");
  const [rayId, setRayId] = useState("");
  const [captchaToken, setCaptchaToken] = useState(null);
  const [turnstileState, setTurnstileState] = useState("loading"); // loading, ready, verifying, success, error

  // Form State
  const [form, setForm] = useState({
    email: "",
    password: "",
    day: "",
    month: "",
    year: "",
    username: "",
    profilePic: null,
    coverPhoto: null,
  });

  // UI State
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [usernameStatus, setUsernameStatus] = useState("idle");
  const [suggestions, setSuggestions] = useState([]);
  const [emailValid, setEmailValid] = useState(false);

  // --- HELPERS ---
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const generateRayId = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  };

  // --- PASSWORD STRENGTH ---
  useEffect(() => {
    const pwd = form.password;
    let strength = 0;
    if (pwd.length > 5) strength++;
    if (pwd.length > 8) strength++;
    if (/[A-Z]/.test(pwd)) strength++;
    if (/[0-9]/.test(pwd)) strength++;
    if (/[^A-Za-z0-9]/.test(pwd)) strength++;
    setPasswordStrength(strength);
  }, [form.password]);

  // --- EMAIL VALIDATION ---
  useEffect(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    setEmailValid(emailRegex.test(form.email));
  }, [form.email]);

  // --- USERNAME CHECKER (DEBOUNCED) ---
  useEffect(() => {
    if (step !== "username") return;

    const timer = setTimeout(() => {
      if (!form.username) {
        setUsernameStatus("idle");
        setSuggestions([]);
        return;
      }

      setUsernameStatus("checking");

      fetch(`${API_BASE}/check-username?username=${form.username}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.available) {
            setUsernameStatus("available");
            setSuggestions([]);
          } else {
            setUsernameStatus("taken");
            setSuggestions([
              form.username + Math.floor(Math.random() * 100),
              form.username + "_official",
              "the_" + form.username,
            ]);
          }
        })
        .catch(() => setUsernameStatus("idle"));
    }, 500);

    return () => clearTimeout(timer);
  }, [form.username, step]);

  // --- HANDLERS ---

  const handleEmailSignupClick = () => {
    setStep("credentials");
  };

  const handleCredentialsSubmit = (e) => {
    e.preventDefault();
    setStatus("");

    const day = parseInt(form.day);
    const month = parseInt(form.month);
    const year = parseInt(form.year);

    if (!day || !month || !year) {
      return setStatus("Please enter your full birthday.");
    }

    const birthDate = new Date(year, month - 1, day);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (isNaN(age) || age < 1) {
      return setStatus("Invalid date.");
    }

    if (age < 13) {
      window.location.href = "/kids";
      return;
    }

    if (!emailValid) return setStatus("Invalid email address.");
    if (passwordStrength < 3) return setStatus("Password is too weak.");
    if (!captchaToken) return setStatus("Please complete the verification.");

    setStatus("");
    setRayId(generateRayId());
    setStep("checking");

    setTimeout(() => {
      setStep("username");
    }, 2500);
  };

  const selectSuggestion = (name) => {
    setForm({ ...form, username: name });
    setUsernameStatus("available");
    setSuggestions([]);
  };

  const handleUsernameNext = () => {
    if (usernameStatus !== "available") return;
    setStep("profile");
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    setStatus("Creating account...");

    const formData = new FormData();
    formData.append("username", form.username);
    formData.append("email", form.email);
    formData.append("password", form.password);
    // Ensure YYYY-MM-DD format
    const formattedMonth = form.month.toString().padStart(2, '0');
    const formattedDay = form.day.toString().padStart(2, '0');
    formData.append("dob", `${form.year}-${formattedMonth}-${formattedDay}`);
    formData.append("captchaToken", captchaToken);
    if (form.profilePic) formData.append("profilePic", form.profilePic);
    if (form.coverPhoto) formData.append("coverPhoto", form.coverPhoto);

    try {
      const res = await fetch(`${API_BASE}/signup`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        return setStatus("❌ " + (data.error || "Signup failed"));
      }

      setStatus("✅ Success! Redirecting...");
      setTimeout(() => (window.location.href = "/home"), 1500);
    } catch (err) {
      setStatus("❌ Network error");
    }
  };

  const getStrengthColor = () => {
    if (passwordStrength <= 1) return "bg-red-500";
    if (passwordStrength === 2) return "bg-orange-500";
    if (passwordStrength === 3) return "bg-yellow-400";
    return "bg-green-500";
  };

  const oauthLogin = (provider) => {
    window.location.href = `${API_BASE}/auth/${provider}`;
  };

  // --- RENDERERS ---

  const inputStyle = "w-full p-3 rounded-xl bg-[#1f2937] border border-[#374151] text-white placeholder-gray-500 outline-none focus:border-[#facc15] transition-colors";
  const btnPrimary = "w-full p-3 bg-[#facc15] text-black font-bold rounded-xl hover:bg-[#eab308] transition";
  const btnSecondary = "w-full p-3 bg-[#374151] text-white font-semibold rounded-xl hover:bg-[#4b5563] transition";

  const isTurnstileActive = turnstileState === "loading" || turnstileState === "verifying";

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white p-5 relative overflow-hidden font-sans">

      {/* FULL PAGE BACKGROUND */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1519389950473-47ba0277781c?q=80&w=2070&auto=format&fit=crop"
          alt="Background"
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/90 via-black/70 to-black/90"></div>
      </div>

      {/* MAIN CARD */}
      <div className={`w-full max-w-[400px] transition-all duration-500 relative z-10 ${step === 'checking' ? 'blur-sm scale-95 opacity-50' : 'opacity-100'}`}>

        {/* STEP 1: OPTIONS */}
        {step === "options" && (
          <div style={box} className="text-center">
            <h1 style={logoStyle}>MintZa</h1>
            <p className="text-sm text-gray-400 mb-6">Join the community today</p>

            <div className="space-y-3 mb-6">
              <button onClick={() => oauthLogin("google")} className={btnSecondary}>
                Continue with Google
              </button>
              <button onClick={() => oauthLogin("github")} className={btnSecondary}>
                Continue with GitHub
              </button>
              <button onClick={() => oauthLogin("discord")} className={btnSecondary}>
                Continue with Discord
              </button>
            </div>

            <div className="flex items-center gap-4 mb-6 opacity-50">
              <div className="h-px bg-[#374151] flex-1"></div>
              <span className="text-xs uppercase">OR</span>
              <div className="h-px bg-[#374151] flex-1"></div>
            </div>

            <button
              onClick={handleEmailSignupClick}
              className={btnPrimary}
            >
              Sign up with email
            </button>

            <p className="mt-6 text-xs text-gray-500">
              By signing up, you agree to our Terms and Privacy Policy.
            </p>
          </div>
        )}

        {/* STEP 2: CREDENTIALS */}
        {step === "credentials" && (
          <div style={box}>
            <button onClick={() => setStep("options")} className="text-sm text-gray-400 mb-4 hover:text-white flex items-center gap-1">
              ← Back
            </button>
            <h2 className="text-xl font-bold mb-6 text-center">Create Account</h2>

            {status && <div className="mb-4 text-center text-red-400 text-sm bg-red-400/10 p-2 rounded border border-red-400/20">{status}</div>}

            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <input
                name="email"
                type="email"
                placeholder="Email"
                value={form.email}
                onChange={handleChange}
                className={inputStyle}
              />

              <div className="relative">
                <input
                  name="password"
                  type="password"
                  placeholder="Password"
                  value={form.password}
                  onChange={handleChange}
                  className={inputStyle}
                />
                {form.password && (
                  <div className="h-1 w-full flex gap-1 mt-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${passwordStrength >= i ? getStrengthColor() : "bg-gray-700"}`} />
                    ))}
                  </div>
                )}
              </div>

              {/* DOB INPUTS */}
              <div>
                <label className="block text-xs text-gray-400 mb-2 ml-1">Date of Birth</label>
                <div className="flex gap-2">
                  <select name="day" value={form.day} onChange={handleChange} required className={`${inputStyle} w-1/3 appearance-none cursor-pointer`}>
                    <option value="" className="bg-[#111827]">D</option>
                    {[...Array(31)].map((_, i) => <option key={i} value={i + 1} className="bg-[#111827]">{i + 1}</option>)}
                  </select>
                  <select name="month" value={form.month} onChange={handleChange} required className={`${inputStyle} w-1/3 appearance-none cursor-pointer`}>
                    <option value="" className="bg-[#111827]">M</option>
                    {[...Array(12)].map((_, i) => <option key={i} value={i + 1} className="bg-[#111827]">{i + 1}</option>)}
                  </select>
                  <input
                    name="year"
                    type="number"
                    placeholder="Year"
                    value={form.year}
                    onChange={handleChange}
                    min="1900" max="2024"
                    required
                    className={`${inputStyle} w-1/3`}
                  />
                </div>
              </div>

              {/* TURNSTILE WITH OVERLAY */}
              <div className="flex justify-center py-2">
                <div className="relative inline-block">
                  {/* Scanning Overlay */}
                  {isTurnstileActive && (
                    <div className="absolute inset-0 z-20 bg-[#1a1f2e] rounded-lg flex flex-col items-center justify-center gap-2 border border-[#374151] animate-fade-in" style={{ minWidth: 300, minHeight: 65 }}>
                      <div className="flex items-center gap-2">
                        {/* Scanning pulse ring */}
                        <div className="relative">
                          <div className="w-5 h-5 border-2 border-[#facc15]/60 border-t-[#facc15] rounded-full animate-spin"></div>
                          <div className="absolute inset-0 w-5 h-5 border-2 border-transparent border-b-[#facc15]/30 rounded-full animate-spin" style={{ animationDirection: "reverse", animationDuration: "1.5s" }}></div>
                        </div>
                        <span className="text-sm text-gray-300 font-medium">
                          {turnstileState === "loading" ? "Loading verification..." : "Scanning environment..."}
                        </span>
                      </div>
                      {/* Animated scanning line */}
                      <div className="w-[80%] h-0.5 bg-gray-700 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-transparent via-[#facc15] to-transparent rounded-full animate-scan-line"></div>
                      </div>
                    </div>
                  )}

                  {/* Error State Overlay */}
                  {turnstileState === "error" && (
                    <div className="absolute inset-0 z-20 bg-[#1a1f2e] rounded-lg flex flex-col items-center justify-center gap-2 border border-red-500/30 animate-fade-in" style={{ minWidth: 300, minHeight: 65 }}>
                      <div className="flex items-center gap-2">
                        <span className="text-red-400 text-lg">⚠</span>
                        <span className="text-sm text-red-400 font-medium">Verification failed</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTurnstileState("loading")}
                        className="text-xs text-[#facc15] hover:underline"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {/* Success indicator (subtle check) */}
                  {turnstileState === "success" && (
                    <div className="absolute -top-1 -right-1 z-20 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center animate-pop-up">
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}

                  <Turnstile
                    siteKey="0x4AAAAAAC8mcwppYVkNORuA"
                    onSuccess={(token) => {
                      setCaptchaToken(token);
                      setTurnstileState("success");
                    }}
                    onBeforeRender={() => setTurnstileState("loading")}
                    onAfterRender={() => setTurnstileState("ready")}
                    onChallengeExecuting={() => setTurnstileState("verifying")}
                    onError={() => setTurnstileState("error")}
                    onExpire={() => {
                      setCaptchaToken(null);
                      setTurnstileState("ready");
                    }}
                    options={{ theme: "dark" }}
                  />
                </div>
              </div>

              <button type="submit" className={btnPrimary}>
                Next
              </button>
            </form>
          </div>
        )}

      </div>

      {/* OVERLAY: CHECKING RAY ID */}
      {step === "checking" && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md text-center p-6 animate-fade-in">
          <div className="w-16 h-16 border-4 border-[#facc15] border-t-transparent rounded-full animate-spin mb-6"></div>
          <h2 className="text-2xl font-bold mb-2 text-white">Verifying your browser...</h2>
          <p className="text-gray-400 mb-6">Please wait while we check your device security.</p>

          <div className="bg-[#1f2937] p-4 rounded-lg border border-[#374151] font-mono text-sm text-[#facc15]">
            <span className="text-gray-500 block text-xs mb-1">Checking ID:</span>
            {rayId}
          </div>
        </div>
      )}

      {/* MODAL: USERNAME */}
      {step === "username" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div style={modalBox} className="relative animate-pop-up">
            <h3 className="text-xl font-bold mb-4 text-center">Choose a username</h3>

            <div className="relative mb-4">
              <input
                name="username"
                placeholder="Username"
                value={form.username}
                onChange={handleChange}
                className={`${inputStyle} ${usernameStatus === 'taken' ? 'border-red-500' : usernameStatus === 'available' ? 'border-green-500' : ''}`}
              />
              <div className="absolute right-3 top-3.5 text-lg">
                {usernameStatus === "checking" && <span className="animate-pulse">⏳</span>}
                {usernameStatus === "available" && "✅"}
                {usernameStatus === "taken" && "❌"}
              </div>
            </div>

            {suggestions.length > 0 && (
              <div className="mb-4 text-sm">
                <p className="text-gray-400 mb-2">That's taken. Try:</p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s, i) => (
                    <button key={i} onClick={() => selectSuggestion(s)} className="bg-[#1f2937] text-[#facc15] px-3 py-1 rounded-full border border-[#374151] hover:bg-[#374151] transition text-xs">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={handleUsernameNext}
              disabled={usernameStatus !== "available"}
              className={`${btnPrimary} disabled:bg-[#374151] disabled:text-gray-500`}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* MODAL: PROFILE PICS */}
      {step === "profile" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div style={modalBox} className="animate-pop-up">
            <h3 className="text-xl font-bold mb-2 text-center">Add Profile Photo</h3>
            <p className="text-gray-400 text-center text-sm mb-6">Optional, but recommended</p>

            {status && <div className="text-center text-red-400 text-xs mb-4">{status}</div>}

            <form onSubmit={handleFinalSubmit} className="space-y-4">
              <div className="flex flex-col items-center gap-2">
                <div className="w-24 h-24 rounded-full bg-[#1f2937] flex items-center justify-center overflow-hidden border-2 border-dashed border-[#374151]">
                  {form.profilePic ? (
                    <img src={URL.createObjectURL(form.profilePic)} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl">👤</span>
                  )}
                </div>
                <label className="cursor-pointer text-sm text-[#facc15] hover:underline">
                  Upload Avatar
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => setForm({ ...form, profilePic: e.target.files[0] })} />
                </label>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-gray-400">Cover Photo (Optional)</label>
                <input
                  type="file"
                  className="w-full text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[#374151] file:text-white hover:file:bg-[#4b5563]"
                  accept="image/*"
                  onChange={(e) => setForm({ ...form, coverPhoto: e.target.files[0] })}
                />
              </div>

              <button type="submit" className={btnPrimary}>
                Complete Sign Up
              </button>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes pop-up {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes scan-line {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        .animate-fade-in { animation: fade-in 0.4s ease-out forwards; }
        .animate-pop-up { animation: pop-up 0.3s ease-out forwards; }
        .animate-scan-line { animation: scan-line 1.2s ease-in-out infinite; }
      `}</style>
    </div>
  );
}
