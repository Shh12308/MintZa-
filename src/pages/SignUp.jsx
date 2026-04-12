import React, { useState, useEffect } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

export default function SignUp() {
  const API_BASE = "https://quick-production-b60d.up.railway.app";

  // --- STATE MANAGEMENT ---
  const [step, setStep] = useState("options"); // options, credentials, checking, username, profile
  const [status, setStatus] = useState("");
  const [rayId, setRayId] = useState("");
  const [captchaToken, setCaptchaToken] = useState(null);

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
  const [usernameStatus, setUsernameStatus] = useState("idle"); // idle, checking, available, taken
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

    // Validate DOB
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
      // Redirect to kids page
      window.location.href = "/kids";
      return;
    }

    if (!emailValid) return setStatus("Invalid email address.");
    if (passwordStrength < 3) return setStatus("Password is too weak.");
    if (!captchaToken) return setStatus("Please complete the verification.");

    // Start Checking Overlay
    setStatus("");
    setRayId(generateRayId());
    setStep("checking");

    // Simulate network check delay for "Ray ID" effect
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
    formData.append("dob", `${form.year}-${form.month}-${form.day}`);
    formData.append("captchaToken", captchaToken);
    if (form.profilePic) formData.append("profilePic", form.profilePic);
    if (form.coverPhoto) formData.append("coverPhoto", form.coverPhoto);

    try {
      const res = await fetch(`${API_BASE}/signup`, {
        method: "POST",
        body: formData, // Sending as FormData to handle files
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

  // --- OAUTH ---
  const oauthLogin = (provider) => {
    window.location.href = `${API_BASE}/auth/${provider}`;
  };

  // --- RENDERERS ---

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0d0f14] to-[#1f2230] text-white p-5 relative overflow-hidden font-sans">
      
      {/* MAIN CARD */}
      <div className={`w-full max-w-md transition-all duration-500 ${step === 'checking' ? 'blur-sm scale-95 opacity-50' : 'opacity-100'}`}>
        
        {/* STEP 1: OPTIONS (OAUTH vs EMAIL) */}
        {step === "options" && (
          <div className="bg-[rgba(18,28,45,0.95)] p-10 rounded-3xl shadow-[0_20px_60px_rgba(0,170,255,0.4)] border border-white/10 text-center">
            <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 mb-8">
              Join App
            </h2>

            <div className="space-y-3 mb-6">
              <button onClick={() => oauthLogin("google")} className="w-full p-3 rounded-xl bg-white text-black font-bold flex items-center justify-center gap-2 hover:bg-gray-100 transition">
                Continue with Google
              </button>
              <button onClick={() => oauthLogin("github")} className="w-full p-3 rounded-xl bg-[#333] text-white font-bold flex items-center justify-center gap-2 hover:bg-[#444] transition">
                Continue with GitHub
              </button>
              <button onClick={() => oauthLogin("discord")} className="w-full p-3 rounded-xl bg-[#5865F2] text-white font-bold flex items-center justify-center gap-2 hover:bg-[#4752C4] transition">
                Continue with Discord
              </button>
            </div>

            <div className="flex items-center gap-4 mb-6 opacity-50">
              <div className="h-px bg-white flex-1"></div>
              <span className="text-xs uppercase">OR</span>
              <div className="h-px bg-white flex-1"></div>
            </div>

            <button 
              onClick={handleEmailSignupClick}
              className="w-full p-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg shadow-lg transition transform active:scale-95"
            >
              Sign up with email
            </button>
            
            <p className="mt-6 text-xs text-gray-400">
              By signing up, you agree to our Terms and Privacy Policy.
            </p>
          </div>
        )}

        {/* STEP 2: CREDENTIALS (EMAIL, PASS, DOB) */}
        {step === "credentials" && (
          <div className="bg-[rgba(18,28,45,0.95)] p-8 rounded-3xl shadow-2xl border border-white/10">
            <button onClick={() => setStep("options")} className="text-sm text-gray-400 mb-4 hover:text-white flex items-center gap-1">
              ← Back
            </button>
            <h2 className="text-2xl font-bold mb-6">Create Account</h2>

            {status && <div className="mb-4 text-center text-red-400 text-sm bg-red-400/10 p-2 rounded">{status}</div>}

            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <input
                name="email"
                type="email"
                placeholder="Email"
                value={form.email}
                onChange={handleChange}
                className="w-full p-3 rounded-xl bg-white/5 border border-white/20 focus:border-blue-500 outline-none transition"
              />

              <div className="relative">
                <input
                  name="password"
                  type="password"
                  placeholder="Password"
                  value={form.password}
                  onChange={handleChange}
                  className="w-full p-3 rounded-xl bg-white/5 border border-white/20 focus:border-blue-500 outline-none transition"
                />
                {form.password && (
                  <div className="h-1 w-full flex gap-1 mt-2">
                    {[1,2,3,4].map((i) => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${passwordStrength >= i ? getStrengthColor() : "bg-gray-700"}`} />
                    ))}
                  </div>
                )}
              </div>

              {/* DOB INPUTS */}
              <div>
                <label className="block text-xs text-gray-400 mb-2">Date of Birth</label>
                <div className="flex gap-2">
                 <select name="day" value={form.day} onChange={handleChange} required className="bg-white/5 border border-white/20 p-3 rounded-xl outline-none w-1/3">
                    <option value="">Day</option>
                    {[...Array(31)].map((_, i) => <option key={i} value={i+1}>{i+1}</option>)}
                  </select> 
                  <select name="month" value={form.month} onChange={handleChange} required className="bg-white/5 border border-white/20 p-3 rounded-xl outline-none w-1/3">
                    <option value="">Month</option>
                    {[...Array(12)].map((_, i) => <option key={i} value={i+1}>{i+1}</option>)}
                  </select>
                  <input 
                    name="year" 
                    type="number" 
                    placeholder="Year" 
                    value={form.year} 
                    onChange={handleChange} 
                    min="1900" max="2024"
                    required 
                    className="bg-white/5 border border-white/20 p-3 rounded-xl outline-none w-1/3" 
                  />
                </div>
              </div>

              {/* TURNSTILE */}
              <div className="flex justify-center py-2">
                <Turnstile
                  siteKey="0x4AAAAAACxvfQw84rEK9JtR"
                  onSuccess={(token) => setCaptchaToken(token)}
                />
              </div>

              <button type="submit" className="bg-gradient-to-r from-blue-600 to-purple-600 w-full p-3 rounded-xl font-bold shadow-lg hover:shadow-blue-500/30 transition transform active:scale-95">
                Next
              </button>
            </form>
          </div>
        )}

      </div>

      {/* OVERLAY: CHECKING RAY ID */}
      {step === "checking" && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md text-center p-6 animate-fade-in">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-6"></div>
          <h2 className="text-2xl font-bold mb-2">Verifying your browser...</h2>
          <p className="text-gray-400 mb-6">Please wait while we check your device security.</p>
          
          <div className="bg-white/10 p-4 rounded-lg border border-white/5 font-mono text-sm text-blue-400">
            <span className="text-gray-500 block text-xs mb-1">Checking ID:</span>
            {rayId}
          </div>
        </div>
      )}

      {/* MODAL: USERNAME */}
      {step === "username" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#1a202c] w-full max-w-sm p-6 rounded-2xl shadow-2xl border border-white/10 relative animate-pop-up">
            <h3 className="text-xl font-bold mb-4 text-center">Choose a username</h3>
            
            <div className="relative mb-4">
              <input
                name="username"
                placeholder="Username"
                value={form.username}
                onChange={handleChange}
                className={`w-full p-3 rounded-xl bg-white/5 border outline-none transition-colors ${usernameStatus === 'taken' ? 'border-red-500' : usernameStatus === 'available' ? 'border-green-500' : 'border-white/20'}`}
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
                    <button key={i} onClick={() => selectSuggestion(s)} className="bg-blue-500/20 text-blue-300 px-3 py-1 rounded-full hover:bg-blue-500/40 transition">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button 
              onClick={handleUsernameNext}
              disabled={usernameStatus !== "available"}
              className="w-full p-3 rounded-xl font-bold bg-blue-600 disabled:bg-gray-700 disabled:text-gray-500 transition"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* MODAL: PROFILE PICS */}
      {step === "profile" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#1a202c] w-full max-w-sm p-6 rounded-2xl shadow-2xl border border-white/10 animate-pop-up">
            <h3 className="text-xl font-bold mb-2 text-center">Add Profile Photo</h3>
            <p className="text-gray-400 text-center text-sm mb-6">Optional, but recommended</p>

            {status && <div className="text-center text-red-400 text-xs mb-4">{status}</div>}

            <form onSubmit={handleFinalSubmit} className="space-y-4">
              {/* Avatar Upload */}
              <div className="flex flex-col items-center gap-2">
                <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center overflow-hidden border-2 border-dashed border-gray-500">
                  {form.profilePic ? (
                    <img src={URL.createObjectURL(form.profilePic)} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl">👤</span>
                  )}
                </div>
                <label className="cursor-pointer text-sm text-blue-400 hover:underline">
                  Upload Avatar
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => setForm({...form, profilePic: e.target.files[0]})} />
                </label>
              </div>

              {/* Cover Upload */}
              <div className="space-y-1">
                 <label className="text-xs text-gray-400">Cover Photo (Optional)</label>
                 <input 
                    type="file" 
                    className="w-full text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                    accept="image/*"
                    onChange={(e) => setForm({...form, coverPhoto: e.target.files[0]})}
                 />
              </div>

              <button type="submit" className="bg-green-600 w-full p-3 rounded-xl font-bold shadow-lg hover:bg-green-500 transition mt-4">
                Complete Sign Up
              </button>
            </form>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes pop-up {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in { animation: fade-in 0.5s ease-out forwards; }
        .animate-pop-up { animation: pop-up 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
}
