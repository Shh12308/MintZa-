import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BACKEND } from "../../utils/api";
import {
  BASE_INPUT_CLASS,
  BTN_PRIMARY,
} from "../../utils";

export default function KidsAuthStep({ initialMode = "login", onBack }) {
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dob, setDob] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const request = async (endpoint, body) => {
    const response = await fetch(`${BACKEND}${endpoint}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message || data.error || "The request could not be completed."
      );
    }

    return data;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setStatus("Enter the Kids account email address.");
      return;
    }

    setIsLoading(true);

    try {
      if (mode === "register") {
        const cleanGuardianEmail = guardianEmail.trim().toLowerCase();

        if (!cleanGuardianEmail || !dob || !password) {
          throw new Error("Complete all fields.");
        }

        if (cleanEmail === cleanGuardianEmail) {
          throw new Error(
            "The guardian email must be different from the child's email."
          );
        }

        if (password.length < 8 || password.length > 128) {
          throw new Error("Password must be between 8 and 128 characters.");
        }

        if (
          !/[A-Z]/.test(password) ||
          !/[a-z]/.test(password) ||
          !/[0-9]/.test(password) ||
          !/[^A-Za-z0-9]/.test(password) ||
          /(.)\1\1/.test(password)
        ) {
          throw new Error(
            "Use uppercase and lowercase letters, a number and a special character. Avoid repeating a character three times in a row."
          );
        }

        await request("/api/kids/auth/signup", {
          email: cleanEmail,
          guardianEmail: cleanGuardianEmail,
          password,
          dob,
        });

        setPassword("");
        setStatus(
          "A verification code has been sent to the guardian email address."
        );
        setMode("verify");
        return;
      }

      if (mode === "verify") {
        if (!/^\d{6}$/.test(code)) {
          throw new Error("Enter the six-digit verification code.");
        }

        await request("/api/kids/auth/verify-parent", {
          email: cleanEmail,
          code,
        });

        setCode("");
        setPassword("");
        setStatus("Guardian verification completed. You can now log in.");
        setMode("login");
        return;
      }

      const data = await request("/api/kids/auth/login", {
        email: cleanEmail,
        password,
      });

      if (!data.token) {
        throw new Error("The server did not return a Kids login token.");
      }

      localStorage.setItem("kids_token", data.token);
      setStatus("Kids account login successful.");
      navigate("/kids", { replace: true });
    } catch (error) {
      setStatus(error.message || "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const changeMode = (nextMode) => {
    setStatus("");
    setMode(nextMode);
  };

  return (
    <div className="w-full animate-slide-up">
      <button
        type="button"
        onClick={onBack}
        className="text-sm text-gray-400 hover:text-white mb-5"
      >
        ← Back
      </button>

      <h1 className="text-2xl font-bold text-center mb-2">
        {mode === "register"
          ? "Create a Kids Account"
          : mode === "verify"
          ? "Guardian Verification"
          : "Kids Login"}
      </h1>

      <p className="text-sm text-gray-400 text-center mb-6">
        {mode === "register"
          ? "A parent or guardian must approve this account."
          : mode === "verify"
          ? "Ask your parent or guardian for the code sent to their email."
          : "Log in to your approved Kids account."}
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          className={BASE_INPUT_CLASS}
          placeholder="Kids account email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />

        {mode === "register" && (
          <>
            <input
              type="email"
              className={BASE_INPUT_CLASS}
              placeholder="Parent or guardian email"
              value={guardianEmail}
              onChange={(event) => setGuardianEmail(event.target.value)}
              required
            />

            <input
              type="date"
              className={BASE_INPUT_CLASS}
              value={dob}
              onChange={(event) => setDob(event.target.value)}
              max={new Date().toISOString().slice(0, 10)}
              required
              aria-label="Date of birth"
            />

            <input
              type="password"
              className={BASE_INPUT_CLASS}
              placeholder="Create password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              required
            />
          </>
        )}

        {mode === "verify" && (
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className={BASE_INPUT_CLASS}
            placeholder="Six-digit guardian code"
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            required
          />
        )}

        {mode === "login" && (
          <input
            type="password"
            className={BASE_INPUT_CLASS}
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        )}

        {status && (
          <p className="text-sm text-center text-yellow-300" role="status">
            {status}
          </p>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className={`${BTN_PRIMARY} disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {isLoading
            ? "Please wait..."
            : mode === "register"
            ? "Create Kids Account"
            : mode === "verify"
            ? "Verify Guardian Code"
            : "Log In to Kids"}
        </button>
      </form>

      <div className="mt-6 flex flex-col items-center gap-3 text-sm">
        {mode !== "register" && (
          <button
            type="button"
            className="text-[#facc15] hover:underline"
            onClick={() => changeMode("register")}
          >
            Create a Kids account
          </button>
        )}

        {mode !== "verify" && (
          <button
            type="button"
            className="text-[#facc15] hover:underline"
            onClick={() => changeMode("verify")}
          >
            Enter guardian verification code
          </button>
        )}

        {mode !== "login" && (
          <button
            type="button"
            className="text-gray-400 hover:text-white"
            onClick={() => changeMode("login")}
          >
            Already verified? Kids login
          </button>
        )}
      </div>

      <p className="text-xs text-gray-500 text-center mt-6">
        The guardian must retrieve the code from their own email inbox and
        provide it for verification. The code expires after 15 minutes.
      </p>
    </div>
  );
}
