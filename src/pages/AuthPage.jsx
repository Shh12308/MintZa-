import React, { useState, useEffect, useCallback, useMemo } from "react";
import "../styles/auth.css";

import { useDebounce, hashString, isEmailValid } from "../utils";
import BackgroundGlow from "../components/BackgroundGlow";
import LoginStep from "../components/auth/LoginStep";
import SignupOptionsStep from "../components/auth/SignupOptionsStep";
import CredentialsStep from "../components/auth/CredentialsStep";
import CheckingStep from "../components/auth/CheckingStep";
import UsernameStep from "../components/auth/UsernameStep";
import ProfileStep from "../components/auth/ProfileStep";

const API_BASE = "https://api.mintza.xyz";

const AuthPage = () => {
  // ── Step routing ──
  const [step, setStep] = useState("login");

  // ── OAuth (set once, stable) ──
  const [isOAuth, setIsOAuth] = useState(false);
  const [oauthToken, setOauthToken] = useState(null);

  // ── Fix #12: separate login / signup form state ──
  const [loginForm, setLoginForm] = useState({ identifier: "", password: "" });
  const [signupForm, setSignupForm] = useState({
    email: "",
    password: "",
    day: "",
    month: "",
    year: "",
    username: "",
    profilePic: null,
  });

  // ── Username-check results (driven by debounced value) ──
  const [usernameStatus, setUsernameStatus] = useState("idle");
  const [emailStatus, setEmailStatus] = useState("idle");
  const [suggestions, setSuggestions] = useState([]);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);

  // ── Checking step display ──
  const [rayId, setRayId] = useState("");

  // ── Fix #6: debounced username ──
  const debouncedUsername = useDebounce(signupForm.username, 500);

  // ── Fix #1: stable preview URL with cleanup ──
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!signupForm.profilePic) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(signupForm.profilePic);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [signupForm.profilePic]);

  // ── OAuth token check (mount only) ──
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const source = params.get("source");

    if (token && source === "oauth") {
      setIsOAuth(true);
      setOauthToken(token);
      window.history.replaceState({}, document.title, window.location.pathname);

      fetch(`${API_BASE}/api/user/access`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.email) {
            setSignupForm((p) => ({ ...p, email: data.email }));
          }
        })
        .catch((err) => console.error("Failed to fetch user details", err));

      setStep("credentials");
    }
  }, []);

  // ── Fix #6 & #7: debounced username check ──
  useEffect(() => {
    if (step !== "username") return;
    if (!debouncedUsername) return;
    if (!isOAuth && !isEmailValid(signupForm.email)) return;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    setIsCheckingAvailability(true);

    const check = async () => {
      try {
        const params = new URLSearchParams({
          username: debouncedUsername,
          ...(isOAuth ? {} : { email: signupForm.email }),
        });
        const headers = {};
        if (isOAuth && oauthToken) headers["Authorization"] = `Bearer ${oauthToken}`;

        const res = await fetch(
          `${API_BASE}/api/check-username?${params.toString()}`,
          { signal: controller.signal, headers }
        );
        const data = await res.json();

        setUsernameStatus(data.usernameAvailable ? "available" : "taken");
        setEmailStatus(data.emailAvailable ? "available" : "taken");

        // Fix #7: deterministic suggestions
        if (!data.usernameAvailable) {
          const num = Math.abs(hashString(debouncedUsername)) % 1000;
          setSuggestions([`${debouncedUsername}${num}`, `${debouncedUsername}_official`]);
        } else {
          setSuggestions([]);
        }
      } catch (err) {
        if (err.name === "AbortError" || err instanceof DOMException) return;
        console.warn("Network error checking username:", err.message);
      } finally {
        setIsCheckingAvailability(false);
        clearTimeout(timeoutId);
      }
    };

    check();

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [debouncedUsername, step, isOAuth, signupForm.email, oauthToken]);

  // ── Stable callbacks for children (prevent unnecessary re-renders) ──
  const handleAdultProceed = useCallback(() => {
    setRayId(Math.random().toString(36).substring(2, 15));
    setStep("checking");
    setTimeout(() => setStep("username"), 2500);
  }, []);

  const handleUsernameChange = useCallback((value) => {
    setSignupForm((p) => ({ ...p, username: value }));
  }, []);

  const handleProfilePicChange = useCallback((file) => {
    setSignupForm((p) => ({ ...p, profilePic: file }));
  }, []);

  const handleUsernameContinue = useCallback(() => {
    if (usernameStatus === "available") {
      setStep("profile");
    }
  }, [usernameStatus]);

  // ── Memoized step navigation callbacks ──
  const goLogin = useCallback(() => setStep("login"), []);
  const goOptions = useCallback(() => setStep("options"), []);
  const goCredentials = useCallback(() => setStep("credentials"), []);
  const goCredentialsFromSignup = useCallback(() => setStep("credentials"), []);
  const goBackToOptions = useCallback(() => setStep("options"), []);
  const goBackToCredentials = useCallback(() => setStep("credentials"), []);
  const goBackToUsername = useCallback(() => setStep("username"), []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white relative font-sans selection:bg-[#facc15]/30">
      {/* Fix #11: memoized, never re-renders */}
      <BackgroundGlow />

      <div className="w-full max-w-[400px] bg-[#121212] border border-white/8 rounded-2xl shadow-2xl relative z-20 p-8 mx-4 min-h-[500px] flex flex-col justify-center">

        {step === "login" && (
          <LoginStep
            loginForm={loginForm}
            setLoginForm={setLoginForm}
            onGoToSignup={goOptions}
          />
        )}

        {step === "options" && (
          <SignupOptionsStep
            onGoToCredentials={goCredentialsFromSignup}
            onGoToLogin={goLogin}
          />
        )}

        {step === "credentials" && (
          <CredentialsStep
            signupForm={signupForm}
            setSignupForm={setSignupForm}
            isOAuth={isOAuth}
            oauthToken={oauthToken}
            onGoBack={isOAuth ? null : goBackToOptions}
            onAdultProceed={handleAdultProceed}
          />
        )}

        {step === "checking" && <CheckingStep rayId={rayId} />}

        {step === "username" && (
          <UsernameStep
            username={signupForm.username}
            onUsernameChange={handleUsernameChange}
            usernameStatus={usernameStatus}
            emailStatus={emailStatus}
            isOAuth={isOAuth}
            isCheckingAvailability={isCheckingAvailability}
            suggestions={suggestions}
            onContinue={handleUsernameContinue}
            onGoBack={goBackToCredentials}
          />
        )}

        {step === "profile" && (
          <ProfileStep
            preview={preview}
            profilePic={signupForm.profilePic}
            onProfilePicChange={handleProfilePicChange}
            username={signupForm.username}
            email={signupForm.email}
            password={signupForm.password}
            day={signupForm.day}
            month={signupForm.month}
            year={signupForm.year}
            isOAuth={isOAuth}
            oauthToken={oauthToken}
            onGoBack={goBackToUsername}
          />
        )}
      </div>
    </div>
  );
};

export default AuthPage;
