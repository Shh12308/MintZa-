import React, { useState, useCallback, useMemo } from "react";
import {
  BASE_INPUT_CLASS,
  BTN_PRIMARY,
  calcPasswordStrength,
  isEmailValid,
} from "../../utils";
import { ChevronIcon } from "../icons";

const CredentialsStep = React.memo(function CredentialsStep({
  signupForm,
  setSignupForm,
  onGoBack,
  onAdultProceed,
  onGoToKidsAuth,
}) {
  const [status, setStatus] = useState("");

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
      // Children must use the separate guardian-approved Kids registration.
      // Do not create or convert a regular adult account here.
      if (age <= 12) {
        onGoToKidsAuth();
        return;
      }

      // ── Adult flow — existing validation and behavior ──
      if (!emailValid) return setStatus("Invalid email.");
      if (passwordStrength < 3) return setStatus("Password is too weak.");

      onAdultProceed();
    },
    [
      signupForm, emailValid, passwordStrength,
      onAdultProceed, onGoToKidsAuth,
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

      <h2 className="text-xl font-bold mb-6">Create Account</h2>

      {status && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400">
          {status}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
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
          className={BTN_PRIMARY}
        >
          Next
        </button>
      </form>
    </div>
  );
});

export default CredentialsStep;
