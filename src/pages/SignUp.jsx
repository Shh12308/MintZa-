import React, { useState, useEffect } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

export default function SignUp() {
  const API_BASE = "https://quick-production-b60d.up.railway.app";

  const [status, setStatus] = useState("");
  const [captchaToken, setCaptchaToken] = useState(null);

  const [passwordStrength, setPasswordStrength] = useState(0);
  const [usernameStatus, setUsernameStatus] = useState("idle");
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

  // ---------------- PASSWORD STRENGTH ----------------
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

  // ---------------- EMAIL VALIDATION ----------------
  useEffect(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    setEmailValid(emailRegex.test(form.email));
  }, [form.email]);

  // ---------------- USERNAME CHECK (REAL API) ----------------
  useEffect(() => {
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
            generateSuggestions(form.username);
          }
        })
        .catch(() => setUsernameStatus("idle"));
    }, 500);

    return () => clearTimeout(timer);
  }, [form.username]);

  const generateSuggestions = (base) => {
    setSuggestions([
      base + Math.floor(Math.random() * 100),
      base + "_official",
      "the_" + base,
    ]);
  };

  const selectSuggestion = (name) => {
    setForm({ ...form, username: name });
    setUsernameStatus("available");
    setSuggestions([]);
  };

  // ---------------- OAUTH ----------------
  const oauthLogin = (provider) => {
    window.location.href = `${API_BASE}/auth/${provider}`;
  };

  // ---------------- SUBMIT ----------------
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.age || parseInt(form.age) < 1) {
      return setStatus("❌ Enter valid age");
    }

    if (usernameStatus === "taken") {
      return setStatus("❌ Username is already taken");
    }

    if (passwordStrength < 3) {
      return setStatus("❌ Password too weak");
    }

    if (!emailValid) {
      return setStatus("❌ Invalid email");
    }

    if (!captchaToken) {
      return setStatus("❌ Complete captcha");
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
    } catch (err) {
      setStatus("❌ Network error");
    }
  };

  // ---------------- UI HELPERS ----------------
  const getStrengthColor = () => {
    if (passwordStrength <= 1) return "bg-red-500";
    if (passwordStrength === 2) return "bg-orange-500";
    if (passwordStrength === 3) return "bg-yellow-400";
    return "bg-green-500";
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0d0f14] to-[#1f2230] text-white p-5">
      <div className="bg-[rgba(18,28,45,0.95)] p-10 rounded-3xl shadow-[0_20px_60px_rgba(0,170,255,0.4)] w-full max-w-md border border-white/10">

        <h2 className="text-4xl font-bold text-yellow-400 text-center mb-2">
          Create Account
        </h2>

        <p className="text-center text-sm text-gray-400 mb-4">
          {status || "Join now"}
        </p>

        {/* OAuth */}
        <div className="space-y-2 mb-5">
          <button onClick={() => oauthLogin("google")} className="bg-red-500 w-full p-3 rounded-xl">
            Google
          </button>
          <button onClick={() => oauthLogin("github")} className="bg-gray-800 w-full p-3 rounded-xl">
            GitHub
          </button>
          <button onClick={() => oauthLogin("discord")} className="bg-indigo-500 w-full p-3 rounded-xl">
            Discord
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">

          <input
            name="displayName"
            placeholder="Display Name"
            value={form.displayName}
            onChange={handleChange}
            className="w-full p-3 rounded-xl bg-white/5 border border-white/20"
          />

          {/* Username */}
          <div className="relative">
            <input
              name="username"
              placeholder="Username"
              value={form.username}
              onChange={handleChange}
              className="w-full p-3 rounded-xl bg-white/5 border"
            />

            <div className="absolute right-3 top-3 text-sm">
              {usernameStatus === "checking" && "⏳"}
              {usernameStatus === "available" && "✅"}
              {usernameStatus === "taken" && "❌"}
            </div>

            {suggestions.length > 0 && (
              <div className="bg-black/60 mt-2 p-2 rounded">
                {suggestions.map((s, i) => (
                  <div key={i} onClick={() => selectSuggestion(s)} className="cursor-pointer p-1 hover:bg-white/10">
                    {s}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Email */}
          <input
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            className="w-full p-3 rounded-xl bg-white/5 border"
          />
          {!emailValid && form.email && (
            <p className="text-red-400 text-xs">Invalid email</p>
          )}

          {/* Password */}
          <input
            name="password"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            className="w-full p-3 rounded-xl bg-white/5 border"
          />

          {form.password && (
            <div className="h-2 flex gap-1">
              {[1,2,3,4].map((i) => (
                <div
                  key={i}
                  className={`flex-1 rounded ${passwordStrength >= i ? getStrengthColor() : "bg-gray-700"}`}
                />
              ))}
            </div>
          )}

          <input
            name="age"
            type="number"
            placeholder="Age"
            value={form.age}
            onChange={handleChange}
            className="w-full p-3 rounded-xl bg-white/5 border"
          />

          {/* CAPTCHA */}
          <div className="flex justify-center">
            <Turnstile
              siteKey="YOUR_TURNSTILE_SITE_KEY"
              onSuccess={(token) => setCaptchaToken(token)}
            />
          </div>

          <button className="bg-yellow-400 text-black w-full p-3 rounded-xl font-bold">
            Sign Up
          </button>
        </form>
      </div>
    </div>
  );
}
