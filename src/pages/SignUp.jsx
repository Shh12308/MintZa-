import React, { useState } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

export default function SignUp() {
  const API_BASE = "https://quick-r4k5.onrender.com";

  const [status, setStatus] = useState("");
  const [captchaToken, setCaptchaToken] = useState(null);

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

  const oauthLogin = (provider) => {
    setStatus(`Redirecting to ${provider}...`);
    window.location.href = `${API_BASE}/auth/${provider}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.age || parseInt(form.age) < 1) {
      return setStatus("❌ Enter valid age");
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0d0f14] to-[#1f2230] text-white p-5">
      <div className="bg-[rgba(18,28,45,0.95)] p-10 rounded-3xl shadow-[0_20px_60px_rgba(0,170,255,0.4)] w-full max-w-md border border-white/10 hover:translate-y-[-5px] transition-all">

        <h2 className="text-4xl font-extrabold text-yellow-400 mb-2">
          Create Account
        </h2>

        <p className="text-gray-400 text-sm mb-5">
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
            onChange={handleChange}
            className="w-full p-3 rounded-xl bg-white/5 border border-white/20 focus:border-yellow-400 focus:bg-white/10 outline-none"
          />

          <input
            name="username"
            required
            placeholder="Username"
            onChange={handleChange}
            className="w-full p-3 rounded-xl bg-white/5 border border-white/20 focus:border-yellow-400 focus:bg-white/10 outline-none"
          />

          <input
            name="email"
            type="email"
            required
            placeholder="Email"
            onChange={handleChange}
            className="w-full p-3 rounded-xl bg-white/5 border border-white/20 focus:border-yellow-400 focus:bg-white/10 outline-none"
          />

          <input
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="Password"
            onChange={handleChange}
            className="w-full p-3 rounded-xl bg-white/5 border border-white/20 focus:border-yellow-400 focus:bg-white/10 outline-none"
          />

          <input
            name="age"
            type="number"
            required
            placeholder="Age"
            onChange={handleChange}
            className="w-full p-3 rounded-xl bg-white/5 border border-white/20 focus:border-yellow-400 focus:bg-white/10 outline-none"
          />

          {/* Turnstile */}
          <Turnstile
            siteKey="YOUR_TURNSTILE_SITE_KEY"
            onSuccess={(token) => setCaptchaToken(token)}
          />

          <button
            type="submit"
            className="bg-yellow-400 hover:bg-yellow-500 text-black w-full p-3 rounded-xl font-bold transition hover:scale-105 shadow-lg"
          >
            Sign Up
          </button>
        </form>

        <div className="flex justify-between text-sm mt-5 text-gray-400">
          <a href="/login" className="text-yellow-400 hover:underline">
            Already have an account?
          </a>
        </div>
      </div>
    </div>
  );
}
