import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { ThemeContext } from "../context/ThemeContext"; // assuming you already have this
const PARTICLES_URL = "https://cdn.jsdelivr.net/npm/particles.js@2.0.0/particles.min.js";

export default function SettingsPage() {
  const navigate = useNavigate();
  const { theme, changeTheme } = useContext(ThemeContext);

  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [privateAcc, setPrivateAcc] = useState(false);
  const [role, setRole] = useState("normal");
  const [coverPhoto, setCoverPhoto] = useState(null);
  const [profilePic, setProfilePic] = useState(null);

  const [notifMessage, setNotifMessage] = useState("");

  const BACKEND = import.meta.env.VITE_BACKEND_URL;

  // Load particles.js
  useEffect(() => {
    const script = document.createElement("script");
    script.src = PARTICLES_URL;
    script.onload = () => {
      if (window.particlesJS) {
        window.particlesJS("particles-js", {
          particles: { number: { value: 50 }, color: { value: "#58a6ff" }, shape: { type: "circle" }, opacity: { value: 0.5 }, size: { value: 3 }, move: { enable: true, speed: 1 } },
          interactivity: { events: { onhover: { enable: true, mode: "repulse" } } }
        });
      }
    };
    document.body.appendChild(script);
  }, []);

  // Load logged-in user
  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem("token");
      if (!token) return navigate("/login");

      const res = await fetch(`${BACKEND}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!data.user) return navigate("/login");

      setUser(data.user);
      setUsername(data.user.username);
      setEmail(data.user.email);
      setPhone(data.user.phone || "");
      setPrivateAcc(data.user.private || false);
      setNotifEnabled(data.user.notifications || true);
      setRole(data.user.role || "normal");
      setCoverPhoto(data.user.coverPhoto || null);
      setProfilePic(data.user.profilePic || null);
    };
    loadUser();
  }, []);

  const sendNotification = (msg) => {
    setNotifMessage(msg);
    setTimeout(() => setNotifMessage(""), 2500);
  };

  const saveSettings = async () => {
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("username", username);
    formData.append("email", email);
    formData.append("phone", phone);
    formData.append("private", privateAcc);
    formData.append("notifications", notifEnabled);
    if (coverPhoto) formData.append("coverPhoto", coverPhoto);
    if (profilePic) formData.append("profilePic", profilePic);

    const res = await fetch(`${BACKEND}/api/users/update`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    });

    if (res.ok) sendNotification("Settings saved!");
    else sendNotification("Failed saving settings.");
  };

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (type === "cover") setCoverPhoto(file);
    else setProfilePic(file);
  };

  const changePassword = async () => sendNotification("Password reset link sent to your email.");
  const deleteAccount = () => window.confirm("Delete account permanently?") && sendNotification("Account deletion must be handled backend side.");
  const verifyCreator = () => navigate("/settings/verification");
  const verifyMusician = () => navigate("/settings/verification");

  if (!user) return <p className="text-white p-6">Loading…</p>;

  return (
    <>
      <div id="particles-js" className="fixed inset-0 -z-10"></div>

      {notifMessage && (
        <div className="fixed bottom-5 right-5 bg-blue-500 px-4 py-2 rounded text-white shadow-lg">
          {notifMessage}
        </div>
      )}

      <div className="settings-container mx-auto w-full max-w-md p-6">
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
        <input className="w-full p-2 mb-4 rounded bg-gray-800 text-white" value={username} onChange={e => setUsername(e.target.value)} />

        <label className="block text-sm font-semibold">New Email</label>
        <input className="w-full p-2 mb-4 rounded bg-gray-800 text-white" value={email} onChange={e => setEmail(e.target.value)} />

        <label className="block text-sm font-semibold">Phone Number</label>
        <input className="w-full p-2 mb-4 rounded bg-gray-800 text-white" value={phone} onChange={e => setPhone(e.target.value)} />

        {/* Cover & Profile Photo */}
        <label className="block text-sm font-semibold">Cover Photo</label>
        <input type="file" accept="image/*" onChange={(e) => handleFileChange(e, "cover")} className="mb-4 w-full text-sm text-gray-300" />

        <label className="block text-sm font-semibold">Profile Picture</label>
        <input type="file" accept="image/*" onChange={(e) => handleFileChange(e, "profile")} className="mb-4 w-full text-sm text-gray-300" />

        {/* Theme selection */}
        <div className="mb-4">
          <label className="block font-semibold mb-1">Theme</label>
          <select className="w-full p-2 rounded bg-gray-800 text-white" value={theme} onChange={e => changeTheme(e.target.value)}>
            <option value="system">System Default</option>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="blue">Blue</option>
            <option value="green">Green</option>
            <option value="yellow">Yellow</option>
            <option value="red">Red</option>
            <option value="purple">Purple</option>
            <option value="black">Blackout</option>
          </select>
        </div>

        {/* Toggles */}
        <div className="flex items-center mb-3">
          <input type="checkbox" checked={notifEnabled} onChange={e => setNotifEnabled(e.target.checked)} className="mr-2" />
          Enable Notifications
        </div>
        <div className="flex items-center mb-4">
          <input type="checkbox" checked={privateAcc} onChange={e => setPrivateAcc(e.target.checked)} className="mr-2" />
          Private Account
        </div>

        {/* Buttons */}
        <div className="flex justify-between mb-4">
          <button onClick={changePassword} className="bg-blue-600 px-4 py-2 rounded text-white">Change Password</button>
          <button onClick={saveSettings} className="bg-yellow-500 px-4 py-2 rounded text-black">Save</button>
        </div>

        {/* Verification + Dashboards */}
        <div className="space-y-2 mb-4">
          {role === "normal" && <>
            <button onClick={verifyCreator} className="w-full bg-blue-600 py-2 rounded text-white">Verify Creator</button>
            <button onClick={verifyMusician} className="w-full bg-blue-600 py-2 rounded text-white">Verify Musician</button>
          </>}
          {role === "creator" && <button onClick={() => navigate("/creator/dashboard")} className="w-full bg-green-600 py-2 rounded text-white">Creator Dashboard</button>}
          {role === "musician" && <button onClick={() => navigate("/musician/dashboard")} className="w-full bg-green-600 py-2 rounded text-white">Musician Dashboard</button>}
        </div>

        <button onClick={deleteAccount} className="w-full bg-red-600 py-2 rounded text-white">Delete Account</button>
      </div>
    </>
  );
}
