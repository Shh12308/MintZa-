import React, { useCallback } from "react";
import { BASE_INPUT_CLASS } from "../../utils";
import { CheckIcon, ArrowRightIcon } from "../icons";

const UsernameStep = React.memo(function UsernameStep({
  username,
  onUsernameChange,
  usernameStatus,
  emailStatus,
  isCheckingAvailability,
  suggestions,
  isOAuth,
  onContinue,
  onGoBack,
}) {
  const handleChange = useCallback(
    (e) => {
      onUsernameChange(e.target.value);
    },
    [onUsernameChange]
  );

  const selectSuggestion = useCallback(
    (name) => {
      onUsernameChange(name);
    },
    [onUsernameChange]
  );

  const isReady =
    usernameStatus === "available" &&
    (isOAuth || emailStatus === "available") &&
    !isCheckingAvailability &&
    username.trim().length >= 3;


  return (
    <div className="animate-slide-up">

      {onGoBack && (
        <button
          type="button"
          onClick={onGoBack}
          className="text-xs text-gray-500 mb-6 hover:text-white"
        >
          ← Back
        </button>
      )}


      <h3 className="text-xl font-bold mb-1">
        Choose username
      </h3>

      <p className="text-xs text-gray-400 mb-6">
        Your unique identity on MintZa.
      </p>


      {isCheckingAvailability && (
        <p className="text-center text-xs text-blue-400 mb-3">
          Checking availability...
        </p>
      )}


      <div className="relative mb-4">

        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">
          @
        </span>


        <input
          name="username"
          value={username}
          onChange={handleChange}
          placeholder="Username"
          autoComplete="off"
          spellCheck={false}
          className={`${BASE_INPUT_CLASS} pl-8 ${
            usernameStatus === "available"
              ? "border-green-500"
              : usernameStatus === "taken"
              ? "border-red-500"
              : ""
          }`}
        />


        <div className="absolute right-3 top-1/2 -translate-y-1/2">

          {isCheckingAvailability && (
            <span className="w-4 h-4 block border-2 border-yellow-400 border-t-transparent rounded-full animate-spin" />
          )}


          {!isCheckingAvailability &&
            usernameStatus === "available" && (
              <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                <CheckIcon />
              </div>
            )}


          {!isCheckingAvailability &&
            usernameStatus === "taken" && (
              <span className="text-red-500 font-bold">
                ✕
              </span>
            )}

        </div>

      </div>


      {usernameStatus === "taken" && (
        <div className="mb-3 p-2 bg-red-500/10 border border-red-500/30 rounded text-red-400 text-xs">
          Username is already taken.
        </div>
      )}


      {!isOAuth && emailStatus === "taken" && (
        <div className="mb-3 p-2 bg-red-500/10 border border-red-500/30 rounded text-red-400 text-xs">
          Email is already registered.
        </div>
      )}


      {suggestions.length > 0 && (
        <div className="mb-5">

          <p className="text-xs text-gray-400 mb-2">
            Suggestions:
          </p>


          <div className="flex flex-wrap gap-2">

            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => selectSuggestion(s)}
                className="bg-[#262626] text-yellow-400 px-3 py-1 rounded-full text-xs"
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
          w-full h-11 rounded-lg font-semibold flex items-center justify-center gap-2
          ${
            isReady
              ? "btn-ready text-black cursor-pointer"
              : "bg-[#333] text-gray-500 cursor-not-allowed"
          }
        `}
      >

        {isReady ? (
          <>
            Continue <ArrowRightIcon />
          </>
        ) : (
          "Complete username setup"
        )}

      </button>

    </div>
  );
});


export default UsernameStep;
