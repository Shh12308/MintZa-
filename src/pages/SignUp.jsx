import React, { useState, useEffect } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

export default function SignUp() {
  const API_BASE = "https://quick-production-b60d.up.railway.app";

  const [status, setStatus] = useState("");
  const [captchaToken, setCaptchaToken] = useState(null);

  // New State for Features
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [usernameStatus, setUsernameStatus] = useState("idle"); // idle, checking, available, taken
  const [suggestions, setSuggestions] = useState([]);
  const [emailValid, setEmailValid] = useState(false);

  const [form, setForm] = useState({
    displayName: "",
    username: "",
    email: "",
    password: "",
    age: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // --- Password Strength Logic ---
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

  // --- Email Validation Logic ---
  useEffect(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    setEmailValid(emailRegex.test(form.email));
  }, [form.email]);

  // --- Username Checker & Suggestions Logic ---
  useEffect(() => {
    const timer = setTimeout(() => {
      if (form.username.length > 0) {
        setUsernameStatus("checking");
        setSuggestions([]); // Clear old suggestions

        // ---------------------------------------------------------
        // REAL IMPLEMENTATION:
        // Replace the mock logic below with your actual API fetch.
        // Example:
        // fetch(`${API_BASE}/check-username?username=${form.username}`)
        //   .then(res => res.json())
        //   .then(data => {
        //      if (data.available) setUsernameStatus("available");
        //      else {
        //        setUsernameStatus("taken");
        //        generateSuggestions(form.username);
        //      }
        //   });
        // ---------------------------------------------------------

        // MOCK SIMULATION (Remove this block when connecting real backend)
        setTimeout(() => {
          // Simulating "user1" and "admin" as taken
          if (form.username === "user1" || form.username === "admin") {
            setUsernameStatus("taken");
            generateSuggestions(form.username);
          } else {
            setUsernameStatus("available");
          }
        }, 800); 
        // END MOCK

      } else {
        setUsernameStatus("idle");
        setSuggestions([]);
      }
    }, 600); // Debounce wait time (ms)

    return () => clearTimeout(timer);
  }, [form.username]);

  const generateSuggestions = (base) => {
    const newSuggestions = [
      base + Math.floor(Math.random() * 100),
      base + "_official",
      "the_" + base,
    ];
    setSuggestions(newSuggestions);
  };

  const selectSuggestion = (name) => {
    setForm({ ...form, username: name });
    setUsernameStatus("available");
    setSuggestions([]);
  };

  // --- OAuth & Submit ---

  const oauthLogin = (provider) => {
    setStatus(`Redirecting to ${provider}...`);
    window.location.href = `${API_BASE}/auth/${provider}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.age || parseInt(form.age) < 1) {
      return setStatus("❌ Enter valid age");
    }

    // Frontend validation check
    if (usernameStatus === "taken") {
      return setStatus("❌ Username is already taken");
    }
    
    if (passwordStrength < 3) {
       return setStatus("❌ Password is too weak");
    }

    setStatus("Creating account...");

    try {
      const res = await fetch(`${API_BASE}/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: form.username,
          email: form.email,
          password: form.password,
          age: parseInt(form.age),
          display_name: form.displayName,
          captchaToken,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        return setStatus("❌ " + (data.error || "Signup failed"));
      }

      setStatus("✅ Account created!");
      setTimeout(() => (window.location.href = "/login"), 1000);
    } catch {
      setStatus("❌ Network error");
    }
  };

  // Helper for strength color
  const getStrengthColor = () => {
    if (passwordStrength <= 1) return "bg-red-500";
    if (passwordStrength === 2) return "bg-orange-500";
    if (passwordStrength === 3) return "bg-yellow-400";
    return "bg-green-500";
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0d0f14] to-[#1f2230] text-white p-5">
      <div className="bg-[rgba(18,28,45,0.95)] p-10 rounded-3xl shadow-[0_20px_60px_rgba(0,170,255,0.4)] w-full max-w-md border border-white/10 hover:translate-y-[-5px] transition-all relative">

        <h2 className="text-4xl font-extrabold text-yellow-400 mb-2 text-center">
          Create Account
        </h2>

        <p className={`text-sm mb-5 text-center h-5 ${status.includes("❌") ? "text-red-400" : "text-gray-400"}`}>
          {status || "Join MintZa today"}
        </p>

        {/* OAuth */}
        <div className="space-y-3 mb-6">
          <button
            onClick={() => oauthLogin("google")}
            className="flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 w-full p-3 rounded-xl font-semibold transition"
          >
            Continue with Google
          </button>

          <button
            onClick={() => oauthLogin("github")}
            className="flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 w-full p-3 rounded-xl font-semibold transition"
          >
            Continue with GitHub
          </button>

          <button
            onClick={() => oauthLogin("discord")}
            className="flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-600 w-full p-3 rounded-xl font-semibold transition"
          >
            Continue with Discord
          </button>
        </div>

        <div className="flex items-center text-gray-400 text-xs my-4">
          <div className="flex-1 border-b border-gray-600"></div>
          <span className="px-2">or</span>
          <div className="flex-1 border-b border-gray-600"></div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">

          <input
            name="displayName"
            placeholder="Display Name"
            value={form.displayName}
            onChange={handleChange}
            className="w-full p-3 rounded-xl bg-white/5 border border-white/20 focus:border-yellow-400 focus:bg-white/10 outline-none transition-colors"
          />

          {/* Username with Checker & Suggestions */}
          <div className="relative">
            <input
              name="username"
              required
              placeholder="Username"
              value={form.username}
              onChange={handleChange}
              className={`w-full p-3 pl-10 rounded-xl bg-white/5 border outline-none transition-all
                ${usernameStatus === "taken" ? "border-red-500 text-red-300" : 
                  usernameStatus === "available" ? "border-green-500 text-green-300" : 
                  "border-white/20 focus:border-yellow-400 focus:bg-white/10"}`}
            />
            {/* Status Icon */}
            <div className="absolute left-3 top-3.5 text-gray-400">
              {usernameStatus === "checking" && (
                <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              )}
              {usernameStatus === "available" && <span className="text-green-400">✓</span>}
              {usernameStatus === "taken" && <span className="text-red-500">✕</span>}
              {(usernameStatus === "idle" || usernameStatus === "") && <span>@</span>}
            </div>

            {/* Suggestions Dropdown */}
            {usernameStatus === "taken" && suggestions.length > 0 && (
              <div className="absolute top-full left-0 w-full mt-1 bg-[#151b2b] border border-gray-700 rounded-xl overflow-hidden shadow-xl z-10">
                <div className="p-2 text-xs text-gray-400 border-b border-gray-700">Suggestions</div>
                {suggestions.map((s, i) => (
                  <div
                    key={i}
                    onClick={() => selectSuggestion(s)}
                    className="px-4 py-2 text-sm text-gray-300 hover:bg-white/10 cursor-pointer transition-colors"
                  >
                    {s}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Email with Live Validation */}
          <div className="relative">
            <input
              name="email"
              type="email"
              required
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              className={`w-full p-3 rounded-xl bg-white/5 border outline-none transition-colors
                ${form.email.length > 0 && !emailValid ? "border-red-500" : "border-white/20 focus:border-yellow-400 focus:bg-white/10"}`}
            />
            {form.email.length > 0 && !emailValid && (
               <p className="text-[10px] text-red-400 mt-1 ml-1">Invalid email format</p>
            )}
          </div>

          {/* Password with Strength Meter */}
          <div>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              placeholder="Password"
              value={form.password}
              onChange={handleChange}
              className="w-full p-3 rounded-xl bg-white/5 border border-white/20 focus:border-yellow-400 focus:bg-white/10 outline-none"
            />
            
            {/* Strength Meter */}
            {form.password.length > 0 && (
              <div className="mt-2">
                <div className="flex gap-1 h-1.5 w-full">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className={`flex-1 rounded-full transition-all duration-300 ${passwordStrength >= i ? getStrengthColor() : "bg-gray-700"}`}
                    />
                  ))}
                </div>
                <p className="text-[10px] text-gray-400 mt-1 text-right">
                  {passwordStrength < 2 && "Weak"}
                  {passwordStrength === 2 && "Fair"}
                  {passwordStrength === 3 && "Good"}
                  {passwordStrength >= 4 && "Strong"}
                </p>
              </div>
            )}
          </div>

          <input
            name="age"
            type="number"
            required
            placeholder="Age"
            value={form.age}
            onChange={handleChange}
            className="w-full p-3 rounded-xl bg-white/5 border border-white/20 focus:border-yellow-400 focus:bg-white/10 outline-none"
          />

          {/* Turnstile */}
          <div className="flex justify-center overflow-hidden">
            <Turnstile
              siteKey="YOUR_TURNSTILE_SITE_KEY"
              onSuccess={(token) => setCaptchaToken(token)}
            />
          </div>

          <button
            type="submit"
            disabled={usernameStatus === "checking" || usernameStatus === "taken" || !emailValid}
            className="bg-yellow-400 hover:bg-yellow-500 text-black w-full p-3 rounded-xl font-bold transition hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            Sign Up
          </button>
        </form>

        <div className="flex justify-center text-sm mt-5 text-gray-400">
          <a href="/login" className="text-yellow-400 hover:underline">
            Already have an account?
          </a>
        </div>
      </div>
    </div>
  );
}
