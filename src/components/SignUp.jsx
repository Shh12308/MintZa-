import React, { useState, useEffect, useCallback } from "react";

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });

const SignUp = () => {
  const API_BASE = "https://api.mintza.xyz";

  const [isOAuth, setIsOAuth] = useState(false);
  const [oauthToken, setOauthToken] = useState(null);

  const [step, setStep] = useState("options");
  const [status, setStatus] = useState("");
  const [rayId, setRayId] = useState("");

  const [ageGroup, setAgeGroup] = useState(null);

  const [form, setForm] = useState({
    email: "",
    password: "",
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

  // OAuth detection
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const source = params.get("source");

    if (token && source === "oauth") {
      setIsOAuth(true);
      setOauthToken(token);
      window.history.replaceState({}, document.title, "/signup");

      fetch(`${API_BASE}/api/user/access`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.email) {
            setForm((prev) => ({ ...prev, email: data.email }));
          }
        });

      setStep("credentials");
    }
  }, []);

  const handleChange = useCallback((e) => {
    const { name, value, files } = e.target;
    setForm((prev) => ({ ...prev, [name]: files ? files[0] : value }));
  }, []);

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
        if (passwordStrength < 3) return setStatus("Password too weak.");
      }

      if (age <= 12) {
        setIsLoading(true);
        setStatus("Creating Kids Account...");

        try {
          const username = `user_${Math.floor(Math.random() * 1000000)}`;

          const res = await fetch(`${API_BASE}/api/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              username,
              email: form.email,
              password: form.password,
              dob: `${form.year}-${form.month}-${form.day}`,
              is_kids: true,
            }),
          });

          const data = await res.json();
          if (!res.ok) throw new Error(data.error);

          localStorage.setItem("mintza_token", data.token);
          localStorage.setItem("mintza_user", JSON.stringify(data.user));

          setStatus("✅ Created!");
          setTimeout(() => (window.location.href = "/kids"), 1000);
        } catch (err) {
          setStatus("❌ " + err.message);
          setIsLoading(false);
        }
      } else {
        setAgeGroup("adult");
        setRayId(Math.random().toString(36).slice(2));
        setStep("checking");
        setTimeout(() => setStep("username"), 2000);
      }
    },
    [form, emailValid, passwordStrength, isOAuth]
  );

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    setStatus("Creating account...");
    setIsLoading(true);

    try {
      let profilePicBase64 = null;
      if (form.profilePic) {
        profilePicBase64 = await fileToBase64(form.profilePic);
      }

      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: form.username,
          email: form.email,
          password: form.password,
          dob: `${form.year}-${form.month}-${form.day}`,
          profile_url: profilePicBase64,
          is_kids: false,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      localStorage.setItem("mintza_token", data.token);
      localStorage.setItem("mintza_user", JSON.stringify(data.user));

      setStatus("✅ Account created!");
      setTimeout(() => (window.location.href = "/"), 1000);
    } catch (err) {
      setStatus("❌ " + err.message);
      setIsLoading(false);
    }
  };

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

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white">
      <div className="w-full max-w-md p-8 bg-[#121212] rounded-xl">
        <h1 className="text-xl font-bold mb-4">Sign Up</h1>

        {status && <p className="text-sm mb-4">{status}</p>}

        {step === "credentials" && (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            {!isOAuth && (
              <>
                <input
                  name="email"
                  placeholder="Email"
                  onChange={handleChange}
                  className="w-full p-2 bg-[#222]"
                />
                <input
                  name="password"
                  type="password"
                  placeholder="Password"
                  onChange={handleChange}
                  className="w-full p-2 bg-[#222]"
                />
              </>
            )}

            <div className="grid grid-cols-3 gap-2">
              <input name="day" placeholder="Day" onChange={handleChange} />
              <input name="month" placeholder="Month" onChange={handleChange} />
              <input name="year" placeholder="Year" onChange={handleChange} />
            </div>

            <button disabled={isLoading} className="w-full bg-yellow-400 p-2">
              Next
            </button>
          </form>
        )}

        {step === "username" && (
          <div>
            <input
              name="username"
              placeholder="Username"
              onChange={handleChange}
              className="w-full p-2 bg-[#222]"
            />
            <button onClick={() => setStep("profile")} className="mt-4 w-full bg-yellow-400 p-2">
              Continue
            </button>
          </div>
        )}

        {step === "profile" && (
          <form onSubmit={handleFinalSubmit}>
            <input type="file" name="profilePic" onChange={handleChange} />
            <button className="w-full mt-4 bg-yellow-400 p-2">
              Finish
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default SignUp;
