import React from "react";
import { BTN_PRIMARY, BTN_SECONDARY } from "../../utils";

const SignupOptionsStep = React.memo(function SignupOptionsStep({
  onGoToCredentials,
  onGoToLogin,
  onGoToKidsAuth,
}) {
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

      <button onClick={onGoToCredentials} className={BTN_PRIMARY}>
        Sign up with email
      </button>

      <button
        type="button"
        onClick={onGoToKidsAuth}
        className={`${BTN_SECONDARY} mt-3`}
      >
        Create a Kids account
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
