import React, { useState } from "react";

const API_BASE = "https://your-backend-domain.com"; // <-- update this

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("Choose a login method");

  const handleLogin = async (e) => {
    e.preventDefault();
    setStatus("Logging in...");

    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("❌ " + (data.error || "Login failed"));
        return;
      }

      saveAccount(data.user);

      setStatus("✅ Login successful!");
      window.location.href = "/index.html";

    } catch (err) {
      setStatus("❌ Network error");
    }
  };

  const loginWithProvider = (provider) => {
    setStatus(`Redirecting to ${provider}...`);
    window.location.href = `${API_BASE}/auth/${provider}?redirectTo=${window.location.origin}/index.html`;
  };

  const saveAccount = (user) => {
    let accounts = JSON.parse(localStorage.getItem("accounts")) || [];
    const newAcc = { id: user.id, username: user.username, email: user.email };

    if (!accounts.some(acc => acc.id === newAcc.id)) {
      accounts.unshift(newAcc);
    }

    if (accounts.length > 5) accounts = accounts.slice(0, 5);

    localStorage.setItem("accounts", JSON.stringify(accounts));
    localStorage.setItem("activeAccount", JSON.stringify(newAcc));
  };

  return (
    <div className="min-h-screen flex justify-center items-center bg-gradient-to-br from-[#0d0f14] to-[#1f2230] p-6 text-white">
      <style>{`
        * { font-family: 'Poppins', sans-serif; }
        .login-container {
          background: rgba(18, 28, 45, 0.95);
          padding: 40px;
          border-radius: 2rem;
          width: 100%;
          max-width: 400px;
          border: 1px solid rgba(255,255,255,0.1);
          box-shadow: 0 20px 60px rgba(0,170,255,0.4);
          transition: 0.3s ease;
          text-align: center;
        }
        .login-container:hover {
          transform: translateY(-5px);
          box-shadow: 0 25px 70px rgba(0,170,255,0.6);
        }
        input {
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.2);
          color: white;
          transition: .3s;
        }
        input:focus {
          background: rgba(255,255,255,0.1);
          border-color: #facc15;
          box-shadow: 0 0 8px rgba(250,204,21,0.4);
        }
        button:hover { transform: scale(1.03); }
      `}</style>

      <div className="login-container">
        <h2 className="text-4xl font-bold text-yellow-400 mb-2">MintZa Login</h2>
        <p className="text-gray-400 mb-4 text-sm">{status}</p>

        {/* OAuth Buttons */}
        <div className="space-y-3 mb-6">
          <button
            onClick={() => loginWithProvider("google")}
            className="oauth-btn w-full flex items-center justify-center gap-3 p-3 rounded-xl bg-red-500 hover:bg-red-600 shadow-lg"
          >
            <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/google/google-original.svg" className="w-5 h-5" />
            Continue with Google
          </button>

          <button
            onClick={() => loginWithProvider("github")}
            className="oauth-btn w-full flex items-center justify-center gap-3 p-3 rounded-xl bg-gray-800 hover:bg-gray-700 shadow-lg"
          >
            <img src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/github/github-original.svg" className="w-5 h-5" />
            Continue with GitHub
          </button>

          <button
            onClick={() => loginWithProvider("discord")}
            className="oauth-btn w-full flex items-center justify-center gap-3 p-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 shadow-lg"
          >
            <img src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/discord.svg" className="w-5 h-5" />
            Continue with Discord
          </button>
        </div>

        <div className="flex items-center text-gray-400 text-xs my-4">
          <span className="flex-1 border-t border-gray-600"></span>
          <span className="px-4">or</span>
          <span className="flex-1 border-t border-gray-600"></span>
        </div>

        {/* Email Login */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Email or Username</label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              className="w-full p-3 rounded-xl"
              placeholder="Enter email or username"
            />
          </div>

          <div>
            <label className="block text-sm mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full p-3 rounded-xl"
              placeholder="********"
            />
          </div>

          <button
            type="submit"
            className="w-full p-3 rounded-xl bg-yellow-400 text-black font-semibold hover:bg-yellow-300 shadow-lg"
          >
            Log In
          </button>
        </form>

        {/* Footer */}
        <div className="flex justify-between text-sm mt-4 text-gray-400">
          <a href="#" className="hover:underline">Forgot password?</a>
          <a href="/signup" className="hover:underline">Create account</a>
        </div>
      </div>
    </div>
  );
}
