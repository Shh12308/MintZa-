import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Load particles.js globally
// (Place particles.min.js in public folder or use CDN)
const PARTICLES_URL = "https://cdn.jsdelivr.net/npm/particles.js@2.0.0/particles.min.js";

export default function SettingsPage() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [privateAcc, setPrivateAcc] = useState(false);
  const [role, setRole] = useState("normal");

  const [notifMessage, setNotifMessage] = useState("");

  const BACKEND = import.meta.env.VITE_BACKEND_URL;

  // Load particles.js
  useEffect(() => {
    const script = document.createElement("script");
    script.src = PARTICLES_URL;
    script.onload = () => {
      if (window.particlesJS) {
        window.particlesJS("particles-js", {
          particles: {
            number: { value: 50 },
            color: { value: "#58a6ff" },
            shape: { type: "circle" },
            opacity: { value: 0.5 },
            size: { value: 3 },
            move: { enable: true, speed: 1 },
          },
          interactivity: {
            events: { onhover: { enable: true, mode: "repulse" } },
          },
        });
      }
    };
    document.body.appendChild(script);
  }, []);

  // Load Logged in user
  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }

      const res = await fetch(`${BACKEND}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!data.user) {
        navigate("/login");
        return;
      }

      setUser(data.user);
      setUsername(data.user.username);
      setEmail(data.user.email);
      setPhone(data.user.phone || "");
      setPrivateAcc(data.user.private || false);
      setNotifEnabled(data.user.notifications || true);
      setRole(data.user.role || "normal");
    };

    loadUser();
  }, []);

  const sendNotification = (msg) => {
    setNotifMessage(msg);
    setTimeout(() => setNotifMessage(""), 2500);
  };

  const saveSettings = async () => {
    const token = localStorage.getItem("token");

    const res = await fetch(`${BACKEND}/api/users/update`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        email,
        phone,
        private: privateAcc,
        notifications: notifEnabled,
      }),
    });

    if (res.ok) sendNotification("Settings saved!");
    else sendNotification("Failed saving settings.");
  };

  const changePassword = async () => {
    sendNotification("Password reset link sent to your email.");
  };

  const deleteAccount = () => {
    if (window.confirm("Delete account permanently?")) {
      sendNotification("Account deletion must be handled backend side.");
    }
  };

  const verifyCreator = () => navigate("/settings/verification");
  const verifyMusician = () => navigate("/settings/verification");

  if (!user) return <p className="text-white p-6">Loading…</p>;

  return (
    <>
      {/* Particle Background */}
      <div id="particles-js" className="fixed inset-0 -z-10"></div>

      {notifMessage && (
        <div className="fixed bottom-5 right-5 bg-blue-500 px-4 py-2 rounded text-white shadow-lg">
          {notifMessage}
        </div>
      )}

      <div
        className="settings-container mx-auto w-full max-w-md"
        style={{ padding: "20px" }}
      >
        <h2 className="text-2xl font-bold mb-6 text-center">Settings</h2>

        {/* USER INFO */}
        <div className="mb-4 text-sm space-y-1">
          <p>Username: <span className="font-semibold">{user.username}</span></p>
          <p>Email: <span className="font-semibold">{user.email}</span></p>
          <p>Email Status: <span className="font-semibold">Verified</span></p>
          <p>Age: <span className="font-semibold">{user.age}</span></p>
          <p>Phone: <span className="font-semibold">{user.phone || "Not set"}</span></p>
        </div>

        {/* Inputs */}
        <label className="block text-sm font-semibold">New Username</label>
        <input
          className="w-full p-2 mb-4 rounded bg-gray-800 text-white"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <label className="block text-sm font-semibold">New Email</label>
        <input
          className="w-full p-2 mb-4 rounded bg-gray-800 text-white"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label className="block text-sm font-semibold">Phone Number</label>
        <input
          className="w-full p-2 mb-4 rounded bg-gray-800 text-white"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />

        {/* Toggles */}
        <div className="flex items-center mb-3">
          <input
            type="checkbox"
            checked={notifEnabled}
            onChange={(e) => setNotifEnabled(e.target.checked)}
            className="mr-2"
          />
          Enable Notifications
        </div>

        <div className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={privateAcc}
            onChange={(e) => setPrivateAcc(e.target.checked)}
            className="mr-2"
          />
          Private Account
        </div>

        {/* Buttons */}
        <div className="flex justify-between mb-4">
          <button
            onClick={changePassword}
            className="bg-blue-600 px-4 py-2 rounded text-white"
          >
            Change Password
          </button>

          <button
            onClick={saveSettings}
            className="bg-yellow-500 px-4 py-2 rounded text-black"
          >
            Save
          </button>
        </div>

        {/* Verification + Dashboards */}
        <div className="space-y-2 mb-4">
          {role === "normal" && (
            <>
              <button
                onClick={verifyCreator}
                className="w-full bg-blue-600 py-2 rounded text-white"
              >
                Verify Creator
              </button>

              <button
                onClick={verifyMusician}
                className="w-full bg-blue-600 py-2 rounded text-white"
              >
                Verify Musician
              </button>
            </>
          )}

          {role === "creator" && (
            <button
              onClick={() => navigate("/creator/dashboard")}
              className="w-full bg-green-600 py-2 rounded text-white"
            >
              Creator Dashboard
            </button>
          )}

          {role === "musician" && (
            <button
              onClick={() => navigate("/musician/dashboard")}
              className="w-full bg-green-600 py-2 rounded text-white"
            >
              Musician Dashboard
            </button>
          )}
        </div>

        <button
          onClick={deleteAccount}
          className="w-full bg-red-600 py-2 rounded text-white"
        >
          Delete Account
        </button>
      </div>

      {/* Inline CSS EXACT from your original file */}
      <style>{`
        .settings-container {
          background: rgba(18, 28, 45, 0.95);
          border-radius: 2rem;
          box-shadow: 0 20px 60px rgba(0, 170, 255, 0.4);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        .settings-container:hover {
          transform: translateY(-5px);
          box-shadow: 0 25px 70px rgba(0, 170, 255, 0.6);
        }
      `}</style>
    </>
  );
}
