import React, { useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { BACKEND } from "../../utils/api";
import {
  API_BASE,
  BASE_INPUT_CLASS,
  BTN_PRIMARY,
  calcPasswordStrength,
  isEmailValid,
} from "../../utils";
import { ChevronIcon } from "../icons";

const CredentialsStep = React.memo(function CredentialsStep({
  signupForm,
  setSignupForm,
  isOAuth,
  oauthToken,
  onGoBack,
  onAdultProceed,
}) {
  const navigate = useNavigate();
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // ── Fix #14: derived values, no effects ──
  const passwordStrength = useMemo(
    () => calcPasswordStrength(signupForm.password),
    [signupForm.password]
  );
  const emailValid = useMemo(
    () => isEmailValid(signupForm.email),
    [signupForm.email]
  );

  const handleChange = useCallback(
    (e) => {
      const { name, value } = e.target;
      setSignupForm((p) => ({ ...p, [name]: value }));
    },
    [setSignupForm]
  );

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setStatus("");

      const day = parseInt(signupForm.day);
      const month = parseInt(signupForm.month);
      const year = parseInt(signupForm.year);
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

      const dob = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

      // ── Kids flow ──
      if (age <= 12) {
        setIsLoading(true);
        setStatus("Creating safe Kids Account...");
        try {
          const generatedUsername = `user_${Math.floor(Math.random() * 1_000_000)}`;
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
                dob,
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
                email: signupForm.email,
                password: signupForm.password,
                dob,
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
          // Fix #13: React Router navigation
          setTimeout(() => navigate("/kids"), 1000);
        } catch (err) {
          if (err instanceof DOMException) return;
          setStatus("❌ " + err.message);
          setIsLoading(false);
        }
        return;
      }

      // ── Adult flow — delegate to parent ──
      onAdultProceed();
    },
    [
      signupForm, isOAuth, oauthToken, emailValid,
      passwordStrength, navigate, onAdultProceed,
    ]
  );

  return (
    <div className="animate-slide-up">
      {onGoBack && (
        <button
          onClick={onGoBack}
          className="text-xs text-gray-500 mb-6 hover:text-white transition-colors flex items-center gap-1"
        >
          ← Back
        </button>
      )}

      {isOAuth ? (
        <>
          <h2 className="text-xl font-bold mb-2">Complete Profile</h2>
          <div className="mb-6 flex items-center gap-2 text-sm text-gray-400">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            Signed in as{" "}
            <span className="text-white font-medium">{signupForm.email}</span>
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

      <form onSubmit={handleSubmit} className="space-y-4">
        {!isOAuth && (
          <>
            <input
              name="email"
              type="email"
              placeholder="Email"
              value={signupForm.email}
              onChange={handleChange}
              className={BASE_INPUT_CLASS}
              autoComplete="email"
            />
            <div className="relative">
              <input
                name="password"
                type="password"
                placeholder="Password"
                value={signupForm.password}
                onChange={handleChange}
                className={BASE_INPUT_CLASS}
                autoComplete="new-password"
              />
              {signupForm.password && (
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
            <div className="h-2" />
          </>
        )}

        {/* DOB selects */}
        <div>
          <label className="block text-xs text-gray-400 mb-2 ml-1 font-medium">
            Date of Birth
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { name: "day", placeholder: "Day", options: Array.from({ length: 31 }, (_, i) => i + 1) },
              { name: "month", placeholder: "Mth", options: Array.from({ length: 12 }, (_, i) => i + 1) },
              {
                name: "year",
                placeholder: "Year",
                options: Array.from({ length: 100 }, (_, i) => 2024 - i),
              },
            ].map(({ name, placeholder, options }) => (
              <div key={name} className="relative">
                <select
                  name={name}
                  value={signupForm[name]}
                  onChange={handleChange}
                  required
                  className={`${BASE_INPUT_CLASS} appearance-none pr-8 bg-[#1f1f1f]`}
                >
                  <option value="" disabled>
                    {placeholder}
                  </option>
                  {options.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <ChevronIcon />
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className={`${BTN_PRIMARY} disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {isLoading ? "Processing..." : isOAuth ? "Continue" : "Next"}
        </button>
      </form>
    </div>
  );
});

export default CredentialsStep;
