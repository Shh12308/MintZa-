import React, { useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { BACKEND } from "../../utils/api";
import { API_BASE, BTN_PRIMARY, fileToBase64 } from "../../utils";

const ProfileStep = React.memo(function ProfileStep({
  preview,
  profilePic,
  onProfilePicChange,
  username,
  email,
  password,
  day,
  month,
  year,
  isOAuth,
  oauthToken,
  onGoBack,
}) {
  const navigate = useNavigate();
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = useCallback(
    (e) => {
      const file = e.target.files?.[0];

      if (file) {
        onProfilePicChange(file);
      }
    },
    [onProfilePicChange]
  );

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();

      if (isLoading) return;

      setStatus("Creating account...");
      setIsLoading(true);

      try {
        let profilePicBase64 = null;

        if (profilePic) {
          profilePicBase64 = await fileToBase64(profilePic);
        }

        const dob = `${year}-${String(month).padStart(2, "0")}-${String(
          day
        ).padStart(2, "0")}`;

        let res;
        let data;

        // Parse JSON safely so HTML/plain-text error responses
        // don't trigger an unexpected JSON parsing error.
        const parseResponse = async (response) => {
          const responseText = await response.text();

          try {
            return JSON.parse(responseText);
          } catch {
            return {
              error:
                responseText ||
                `Request failed with status ${response.status}`,
            };
          }
        };

        if (isOAuth) {
          // OAuth users update their existing account profile.
          // The backend route uses /api/users/profile (plural).
          res = await fetch(`${API_BASE}/api/users/profile`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${oauthToken}`,
            },
            body: JSON.stringify({
              username,
              dob,
              profile_url: profilePicBase64,
              is_kids: false,
            }),
          });

          data = await parseResponse(res);

          if (!res.ok) {
            throw new Error(data.error || "Profile update failed");
          }
        } else {
          // Register a new account.
          res = await fetch(`${API_BASE}/api/auth/register`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              username,
              email,
              password,
              dob,
              profile_url: profilePicBase64,
              is_kids: false,
            }),
          });

          data = await parseResponse(res);

          if (!res.ok) {
            throw new Error(data.error || "Signup failed");
          }

          // Save the authentication details returned by the backend.
          if (data.token) {
            localStorage.setItem("mintza_token", data.token);

            if (data.user) {
              localStorage.setItem(
                "mintza_user",
                JSON.stringify(data.user)
              );
            }
          }
        }

        setStatus("✅ Account created!");

        setTimeout(() => {
          navigate("/callback");
        }, 1000);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          setStatus("❌ Request was cancelled.");
        } else {
          setStatus(
            "❌ " + (err.message || "Something went wrong. Please try again.")
          );
        }

        setIsLoading(false);
      }
    },
    [
      isLoading,
      profilePic,
      username,
      email,
      password,
      day,
      month,
      year,
      isOAuth,
      oauthToken,
      navigate,
    ]
  );

  return (
    <div className="animate-slide-up">
      {onGoBack && (
        <button
          type="button"
          onClick={onGoBack}
          className="text-xs text-gray-500 mb-6 hover:text-white transition-colors flex items-center gap-1"
        >
          ← Back
        </button>
      )}

      <h3 className="text-xl font-bold mb-1 text-center">Profile Photo</h3>

      <p className="text-gray-400 text-center text-xs mb-6">
        Optional but recommended.
      </p>

      {status && (
        <div
          role="status"
          aria-live="polite"
          className={`text-center text-xs mb-4 p-2 rounded ${
            status.startsWith("✅")
              ? "text-green-400 bg-green-500/10"
              : status.startsWith("❌")
                ? "text-red-400 bg-red-500/10"
                : "text-gray-300 bg-white/5"
          }`}
        >
          {status}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-col items-center">
          <div
            className="relative w-24 h-24 rounded-full bg-[#262626] flex items-center justify-center overflow-hidden border-2 border-white/10 group cursor-pointer mb-3"
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            aria-label="Choose profile photo"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            {preview ? (
              <img
                src={preview}
                alt="Profile preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <svg
                className="w-8 h-8 text-gray-500 group-hover:text-[#facc15] transition"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            )}

            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept="image/*"
              onChange={handleFileChange}
              aria-label="Upload profile photo"
            />
          </div>

          <button
            type="button"
            className="text-xs font-semibold text-white hover:text-[#facc15] transition cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            {profilePic ? "Change Photo" : "Upload"}
          </button>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className={`${BTN_PRIMARY} flex items-center justify-center gap-2`}
        >
          {isLoading ? (
            <>
              <span className="animate-spin h-4 w-4 border-2 border-black border-t-transparent rounded-full" />
              <span>Creating account...</span>
            </>
          ) : isOAuth ? (
            "Complete Setup"
          ) : (
            "Complete Sign Up"
          )}
        </button>
      </form>
    </div>
  );
});

export default ProfileStep;
