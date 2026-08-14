import React, { useCallback } from "react";
import { BACKEND } from "../../utils/api";
import { BTN_PRIMARY, BTN_SECONDARY } from "../../utils";
import { GoogleIcon, GitHubIcon } from "../icons";

const SignupOptionsStep = React.memo(function SignupOptionsStep({
  onGoToCredentials,
  onGoToLogin,
}) {
  const oauthLogin = useCallback((provider) => {
    window.location.href = `${BACKEND}/api/auth/${provider}`;
  }, []);

  return (
    <div className="flex flex-col items-center animate-slide-up">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#facc15] to-yellow-600 flex items-center justify-center mb-6 shadow-lg shadow-[#facc15]/20">
        <svg
          className="w-8 h-8 text-black"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
      </div>
      <h1 className="text-2xl font-bold mb-1">Welcome to MintZa</h1>
      <p className="text-gray-400 text-sm mb-8 text-center">Join the community.</p>

      <div className="w-full space-y-3 mb-6">
        <button
          onClick={() => oauthLogin("google")}
          className={`${BTN_SECONDARY} flex items-center justify-center gap-3`}
        >
          <GoogleIcon /> Continue with Google
        </button>
        <button
          onClick={() => oauthLogin("github")}
          className={`${BTN_SECONDARY} flex items-center justify-center gap-3`}
        >
          <GitHubIcon /> Continue with GitHub
        </button>
      </div>

      <div className="flex items-center gap-4 w-full mb-6">
        <div className="h-px bg-white/10 flex-1" />
        <span className="text-xs text-gray-500 font-medium">OR</span>
        <div className="h-px bg-white/10 flex-1" />
      </div>

      <button onClick={onGoToCredentials} className={BTN_PRIMARY}>
        Sign up with email
      </button>

      <p className="text-center text-gray-500 text-xs mt-6">
        Already have an account?{" "}
        <button
          onClick={onGoToLogin}
          className="text-[#facc15] hover:underline font-semibold"
        >
          Log in
        </button>
      </p>
    </div>
  );
});

export default SignupOptionsStep;
