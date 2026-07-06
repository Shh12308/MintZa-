import React, { useState, useEffect, useCallback } from "react";
import { BASE_INPUT_CLASS } from "../../utils";
import { BACKEND } from "../../utils/api";
import { CheckIcon, ArrowRightIcon } from "../icons";

const UsernameStep = React.memo(function UsernameStep({
  username,
  onUsernameChange,
  emailStatus,
  isOAuth,
  onContinue,
  onGoBack,
}) {
  const [isTyping, setIsTyping] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState("idle");
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    if (!username || username.trim().length < 3) {
      setUsernameStatus("idle");
      setSuggestions([]);
      setIsCheckingAvailability(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setIsCheckingAvailability(true);

        const res = await fetch(`${BACKEND}/api/check-username`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ username }),
          signal: controller.signal,
        });

        const data = await res.json();

        console.log("username check:", data);

        setUsernameStatus(
          data.usernameAvailable ? "available" : "taken"
        );

        setSuggestions(data.suggestions || []);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Username check failed:", err);
          setUsernameStatus("idle");
          setSuggestions([]);
        }
      } finally {
        setIsCheckingAvailability(false);
        setIsTyping(false);
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [username]);

  const handleChange = useCallback(
    (e) => {
      onUsernameChange(e.target.value);
      setIsTyping(true);
    },
    [onUsernameChange]
  );

  const selectSuggestion = useCallback(
    (name) => {
      onUsernameChange(name);
      setIsTyping(false);
    },
    [onUsernameChange]
  );

  const displayStatus = isTyping ? "idle" : usernameStatus;
  const isReady = displayStatus === "available";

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

      <h3 className="text-xl font-bold mb-1">Choose username</h3>

      <p className="text-xs text-gray-400 mb-6">
        Your unique identity on MintZa.
      </p>

      {isCheckingAvailability && (
        <div
          className="mb-4 text-center"
          style={{ color: "#38bdf8", fontSize: "12px" }}
        >
          Checking availability...
        </div>
      )}

      <div className="relative mb-4">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
          @
        </div>

        <input
          name="username"
          placeholder="Username"
          value={username}
          onChange={handleChange}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className={`${BASE_INPUT_CLASS} pl-8 ${
            displayStatus === "taken"
              ? "border-red-500 focus:border-red-500"
              : displayStatus === "available"
              ? "border-green-500 focus:border-green-500"
              : ""
          }`}
        />

        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
          {isCheckingAvailability && (
            <span className="w-4 h-4 border-2 border-[#facc15] border-t-transparent rounded-full animate-spin" />
          )}

          {displayStatus === "available" && (
            <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
              <CheckIcon />
            </div>
          )}

          {displayStatus === "taken" && (
            <span className="text-red-500 font-bold">✕</span>
          )}
        </div>
      </div>

      {!isOAuth &&
        emailStatus === "taken" &&
        !isCheckingAvailability && (
          <div className="mb-3 p-2 bg-red-500/10 border border-red-500/30 rounded text-red-400 text-xs">
            This email is already registered.
          </div>
        )}

      {displayStatus === "taken" && !isCheckingAvailability && (
        <div className="mb-3 p-2 bg-red-500/10 border border-red-500/30 rounded text-red-400 text-xs">
          Username is taken.
        </div>
      )}

      {suggestions.length > 0 && !isCheckingAvailability && (
        <div className="mb-6">
          <p className="text-xs text-gray-400 mb-2">Suggestions:</p>

          <div className="flex flex-wrap gap-2">
            {suggestions.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => selectSuggestion(s)}
                className="bg-[#262626] border border-white/10 text-[#facc15] px-3 py-1.5 rounded-full text-xs font-medium hover:bg-[#333] transition"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onContinue}
        disabled={!isReady}
        className={`
          w-full h-11 rounded-lg text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2
          ${
            isReady
              ? "btn-ready btn-shimmer text-black hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              : "bg-[#333] text-gray-500 cursor-not-allowed"
          }
        `}
      >
        {isCheckingAvailability ? (
          <span className="flex items-center gap-2">
            <span className="w-4 h-4 border-2 border-gray-500 border-t-transparent rounded-full animate-spin" />
            Checking...
          </span>
        ) : isReady ? (
          <span className="flex items-center gap-2">
            Continue <ArrowRightIcon />
          </span>
        ) : (
          "Choose an available username"
        )}
      </button>
    </div>
  );
});

export default UsernameStep;
