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
  const [usernameStatus, setUsernameStatus] = useState("idle");
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    if (!username || username.trim().length < 3) {
      setUsernameStatus("idle");
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setIsCheckingAvailability(true);
        setUsernameStatus("idle");

        const res = await fetch(
          `${BACKEND}/api/check-username?username=${encodeURIComponent(username)}`,
          {
            method: "GET",
            signal: controller.signal,
          }
        );

        const data = await res.json();

        console.log("username response:", data);

        if (data.usernameAvailable === true) {
          setUsernameStatus("available");
        } else {
          setUsernameStatus("taken");
        }

        setSuggestions(data.suggestions || []);

      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Username check failed:", err);
          setUsernameStatus("idle");
        }
      } finally {
        setIsCheckingAvailability(false);
      }

    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };

  }, [username]);


  const handleChange = useCallback((e) => {
    onUsernameChange(e.target.value.trim());
  }, [onUsernameChange]);


  const selectSuggestion = useCallback((name) => {
    onUsernameChange(name);
    setUsernameStatus("available");
  }, [onUsernameChange]);


  const isReady =
    usernameStatus === "available" &&
    !isCheckingAvailability &&
    username.length >= 3;


  return (
    <div className="animate-slide-up">

      {onGoBack && (
        <button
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
            <span className="w-4 h-4 block border-2 border-yellow-400 border-t-transparent rounded-full animate-spin"/>
          )}

          {!isCheckingAvailability &&
            usernameStatus === "available" && (
              <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                <CheckIcon />
              </div>
            )
          }


          {!isCheckingAvailability &&
            usernameStatus === "taken" && (
              <span className="text-red-500 font-bold">
                ✕
              </span>
            )
          }

        </div>

      </div>



      {usernameStatus === "taken" && (
        <div className="mb-3 p-2 bg-red-500/10 border border-red-500/30 rounded text-red-400 text-xs">
          Username is taken.
        </div>
      )}



      {suggestions.length > 0 && (
        <div className="mb-5">

          <p className="text-xs text-gray-400 mb-2">
            Suggestions:
          </p>

          <div className="flex flex-wrap gap-2">

            {suggestions.map((s)=>(
              <button
                key={s}
                type="button"
                onClick={()=>selectSuggestion(s)}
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
        onClick={() => {
          console.log("continue clicked", {
            username,
            status: usernameStatus
          });

          onContinue();
        }}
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
            Continue <ArrowRightIcon/>
          </>
        ) : (
          "Choose an available username"
        )}

      </button>


    </div>
  );
});


export default UsernameStep;
