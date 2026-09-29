import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import { BACKEND } from "../utils/api";
import { useSocketEvent } from "../hooks/useSocket";

import {
  X,
  Shield,
  FileImage,
  UploadCloud,
} from "lucide-react";

export default function UploadProgress({
  file,
  title,
  onClose,
  onComplete,
}) {
  /*
   * IMPORTANT:
   *
   * useSocketEvent returns the socket instance.
   * Do NOT call useSocket() here because that hook does
   * not exist in the hook you provided.
   */
  const socket = useSocketEvent(
    "upload-status",
    () => {}
  );

  const [steps, setSteps] = useState({
    hive: {
      label: "Hive AI",
      color: "bg-indigo-500",
      progress: 0,
      active: false,
      complete: false,
    },

    deep: {
      label: "DeepAI",
      color: "bg-amber-500",
      progress: 0,
      active: false,
      complete: false,
    },

    sight: {
      label: "Sightengine",
      color: "bg-fuchsia-500",
      progress: 0,
      active: false,
      complete: false,
    },

    s3: {
      label: "Cloud Upload",
      color: "bg-emerald-500",
      progress: 0,
      active: false,
      complete: false,
    },
  });

  const [statusMessage, setStatusMessage] =
    useState("Initializing...");

  const [uploadId, setUploadId] =
    useState(null);

  const [error, setError] =
    useState(null);

  const uploadIdRef =
    useRef(null);

  const completedRef =
    useRef(false);

  /*
   * -------------------------------------------------------
   * GET AUTH TOKEN
   * -------------------------------------------------------
   *
   * Adjust these keys if your authentication system uses
   * a different localStorage key.
   *
   * The code checks the common keys used by the app.
   */
  const getAuthToken = () => {
    const possibleKeys = [
      "token",
      "authToken",
      "accessToken",
      "access_token",
      "jwt",
    ];

    for (const key of possibleKeys) {
      const value =
        localStorage.getItem(key);

      if (value) {
        return value;
      }
    }

    /*
     * Some apps store authentication inside a
     * JSON object such as "user" or "auth".
     */
    const possibleObjects = [
      "auth",
      "user",
      "currentUser",
      "session",
    ];

    for (const key of possibleObjects) {
      const raw =
        localStorage.getItem(key);

      if (!raw) continue;

      try {
        const parsed =
          JSON.parse(raw);

        const token =
          parsed?.token ||
          parsed?.accessToken ||
          parsed?.access_token ||
          parsed?.jwt ||
          parsed?.session?.access_token;

        if (token) {
          return token;
        }
      } catch {
        // Not JSON, ignore.
      }
    }

    return null;
  };

  /*
   * -------------------------------------------------------
   * START BACKEND UPLOAD
   * -------------------------------------------------------
   */
  useEffect(() => {
    if (!file) return;

    let cancelled = false;

    const startUpload = async () => {
      try {
        setError(null);
        setStatusMessage(
          "Preparing upload..."
        );

        const token =
          getAuthToken();

        /*
         * Do not send an unauthenticated request.
         */
        if (!token) {
          throw new Error(
            "No authentication token found. Please log in again."
          );
        }

        console.log(
          "================================="
        );

        console.log(
          "Starting authenticated upload"
        );

        console.log(
          "Upload URL:",
          `${BACKEND}/uploads`
        );

        console.log(
          "File:",
          file
        );

        console.log(
          "File size:",
          file.size
        );

        console.log(
          "Title:",
          title
        );

        console.log(
          "Token found:",
          Boolean(token)
        );

        console.log(
          "================================="
        );

        setStatusMessage(
          "Uploading file..."
        );

        const formData =
          new FormData();

        formData.append(
          "file",
          file
        );

        /*
         * Title must also be sent to the backend.
         */
        if (title) {
          formData.append(
            "title",
            title
          );
        }

        /*
         * IMPORTANT:
         *
         * Do NOT manually set Content-Type.
         *
         * The browser needs to generate:
         *
         * multipart/form-data;
         * boundary=...
         *
         */
        const response =
          await fetch(
            `${BACKEND}/uploads`,
            {
              method: "POST",

              headers: {
                Authorization:
                  `Bearer ${token}`,
              },

              body: formData,

              credentials:
                "include",
            }
          );

        /*
         * Read the response safely.
         */
        const contentType =
          response.headers.get(
            "content-type"
          ) || "";

        let data = null;

        if (
          contentType.includes(
            "application/json"
          )
        ) {
          data =
            await response.json();
        } else {
          const text =
            await response.text();

          data = {
            message: text,
          };
        }

        if (!response.ok) {
          console.error(
            "Upload API error:",
            response.status,
            data
          );

          throw new Error(
            data?.message ||
              data?.error ||
              `Upload failed (${response.status})`
          );
        }

        console.log(
          "Upload API response:",
          data
        );

        /*
         * Backend may return uploadId directly,
         * or inside data.data.
         */
        const id =
          data?.uploadId ||
          data?.id ||
          data?.data?.uploadId ||
          data?.data?.id;

        /*
         * Some upload endpoints may complete the
         * upload immediately without an uploadId.
         *
         * If an uploadId exists, use socket progress.
         */
        if (id) {
          uploadIdRef.current =
            id;

          setUploadId(id);

          setStatusMessage(
            "Content check started..."
          );

          return;
        }

        /*
         * If backend returned a successful response
         * but no uploadId, don't incorrectly show
         * "Backend did not return uploadId".
         *
         * The endpoint has already accepted the upload.
         */
        if (
          response.status >= 200 &&
          response.status < 300
        ) {
          setStatusMessage(
            "Upload accepted. Processing..."
          );

          /*
           * If there is no socket upload ID,
           * complete from the successful API response.
           */
          if (
            !completedRef.current
          ) {
            completedRef.current =
              true;

            setSteps((prev) => ({
              ...prev,

              hive: {
                ...prev.hive,
                progress: 100,
                complete: true,
                active: false,
              },

              deep: {
                ...prev.deep,
                progress: 100,
                complete: true,
                active: false,
              },

              sight: {
                ...prev.sight,
                progress: 100,
                complete: true,
                active: false,
              },

              s3: {
                ...prev.s3,
                progress: 100,
                complete: true,
                active: false,
              },
            }));

            setStatusMessage(
              "Upload complete."
            );

            if (onComplete) {
              setTimeout(() => {
                onComplete(data);
              }, 500);
            }
          }
        }
      } catch (err) {
        if (cancelled) return;

        console.error(
          "Upload failed:",
          err
        );

        let message =
          "Unable to upload video.";

        if (
          err?.message
        ) {
          message =
            err.message;
        }

        /*
         * Make the authentication error
         * much clearer for the user.
         */
        if (
          message
            .toLowerCase()
            .includes(
              "no token"
            )
        ) {
          message =
            "No authentication token provided. Please log out and log back in.";
        }

        setError(message);

        setStatusMessage(
          "Upload failed."
        );
      }
    };

    startUpload();

    return () => {
      cancelled = true;
    };
  }, [file, title, onComplete]);

  /*
   * -------------------------------------------------------
   * SOCKET STATUS LISTENER
   * -------------------------------------------------------
   */
  useEffect(() => {
    if (!socket) return;

    const handleStatus =
      (data) => {
        const {
          uploadId:
            eventUploadId,
          step,
          status,
          progress = 0,
        } = data || {};

        /*
         * Ignore events for other uploads.
         */
        if (
          uploadIdRef.current &&
          eventUploadId &&
          eventUploadId !==
            uploadIdRef.current
        ) {
          return;
        }

        const numericStep =
          Number(step);

        const numericProgress =
          Math.min(
            100,
            Math.max(
              0,
              Number(progress) ||
                0
            )
          );

        setStatusMessage(
          status ||
            "Processing..."
        );

        setSteps((prev) => {
          const newSteps = {
            hive: {
              ...prev.hive,
            },

            deep: {
              ...prev.deep,
            },

            sight: {
              ...prev.sight,
            },

            s3: {
              ...prev.s3,
            },
          };

          Object.keys(
            newSteps
          ).forEach(
            (key) => {
              newSteps[
                key
              ].active = false;
            }
          );

          let currentKey =
            null;

          switch (
            numericStep
          ) {
            case 1:
              currentKey =
                "hive";
              break;

            case 2:
              currentKey =
                "deep";

              newSteps.hive.progress =
                100;

              newSteps.hive.complete =
                true;

              break;

            case 3:
              currentKey =
                "sight";

              newSteps.hive.progress =
                100;

              newSteps.hive.complete =
                true;

              newSteps.deep.progress =
                100;

              newSteps.deep.complete =
                true;

              break;

            case 4:
              currentKey =
                "s3";

              newSteps.hive.progress =
                100;

              newSteps.hive.complete =
                true;

              newSteps.deep.progress =
                100;

              newSteps.deep.complete =
                true;

              newSteps.sight.progress =
                100;

              newSteps.sight.complete =
                true;

              break;

            default:
              break;
          }

          if (currentKey) {
            newSteps[
              currentKey
            ].progress =
              numericProgress;

            newSteps[
              currentKey
            ].complete =
              numericProgress >=
              100;

            newSteps[
              currentKey
            ].active =
              numericProgress <
              100;
          }

          return newSteps;
        });

        /*
         * ---------------------------------------------------
         * UPLOAD COMPLETE
         * ---------------------------------------------------
         */
        if (
          numericStep === 4 &&
          numericProgress >=
            100 &&
          !completedRef.current
        ) {
          completedRef.current =
            true;

          setStatusMessage(
            "Upload complete."
          );

          setSteps((prev) => ({
            ...prev,

            hive: {
              ...prev.hive,
              progress: 100,
              complete: true,
              active: false,
            },

            deep: {
              ...prev.deep,
              progress: 100,
              complete: true,
              active: false,
            },

            sight: {
              ...prev.sight,
              progress: 100,
              complete: true,
              active: false,
            },

            s3: {
              ...prev.s3,
              progress: 100,
              complete: true,
              active: false,
            },
          }));

          if (onComplete) {
            setTimeout(() => {
              onComplete(data);
            }, 500);
          }
        }
      };

    socket.on(
      "upload-status",
      handleStatus
    );

    return () => {
      socket.off(
        "upload-status",
        handleStatus
      );
    };
  }, [
    socket,
    onComplete,
  ]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#1e1e1e] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6 relative animate-in fade-in zoom-in duration-300">

        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="text-white font-bold text-lg flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-400" />

              Content Check
            </h3>

            <p className="text-gray-400 text-sm mt-1">
              {statusMessage}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-5">
          <ProgressBar
            item={steps.hive}
            icon={
              <FileImage size={14} />
            }
          />

          <ProgressBar
            item={steps.deep}
            icon={
              <FileImage size={14} />
            }
          />

          <ProgressBar
            item={steps.sight}
            icon={
              <FileImage size={14} />
            }
          />

          <ProgressBar
            item={steps.s3}
            icon={
              <UploadCloud size={14} />
            }
          />
        </div>
      </div>
    </div>
  );
}

function ProgressBar({
  item,
  icon,
}) {
  return (
    <div className="relative">
      <div className="flex justify-between text-xs text-gray-400 mb-1.5 font-medium">
        <div className="flex items-center gap-2">
          {item.complete ? (
            <span className="text-green-400">
              ✓
            </span>
          ) : (
            icon
          )}

          {item.label}
        </div>

        <div
          className={
            item.active
              ? "text-white font-bold"
              : ""
          }
        >
          {item.complete
            ? "Done"
            : `${item.progress}%`}
        </div>
      </div>

      <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`
            h-full
            transition-all
            duration-500
            ease-out
            ${item.color}
            ${
              item.active
                ? "animate-pulse"
                : ""
            }
          `}
          style={{
            width: `${item.progress}%`,
          }}
        />
      </div>
    </div>
  );
}
