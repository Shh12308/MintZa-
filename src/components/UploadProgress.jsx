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
   * Your application's socket hook.
   *
   * IMPORTANT:
   * useSocketEvent() returns the socket instance.
   * There is no useSocket() hook in your provided file.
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

  const [error, setError] =
    useState(null);

  const uploadIdRef =
    useRef(null);

  const completedRef =
    useRef(false);

  /*
   * -------------------------------------------------------
   * AUTH TOKEN
   * -------------------------------------------------------
   *
   * This matches your api.js exactly:
   *
   * localStorage.getItem("mintza_token")
   */
  const getToken = () => {
    return localStorage.getItem(
      "mintza_token"
    );
  };

  /*
   * -------------------------------------------------------
   * START UPLOAD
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
          getToken();

        console.log(
          "================================="
        );

        console.log(
          "Starting Mintza short upload"
        );

        console.log(
          "Upload URL:",
          `${BACKEND}/api/uploads`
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
          "Auth token exists:",
          Boolean(token)
        );

        console.log(
          "================================="
        );

        if (!token) {
          throw new Error(
            "No authentication token provided. Please log in again."
          );
        }

        /*
         * ---------------------------------------------------
         * FORM DATA
         * ---------------------------------------------------
         */
        const formData =
          new FormData();

        formData.append(
          "file",
          file
        );

        formData.append(
          "title",
          title || file.name
        );

        /*
         * ---------------------------------------------------
         * POST /api/uploads
         * ---------------------------------------------------
         *
         * DO NOT set Content-Type here.
         *
         * Browser automatically creates:
         *
         * multipart/form-data;
         * boundary=...
         */
        setStatusMessage(
          "Uploading file..."
        );

        const response =
          await fetch(
            `${BACKEND}/api/uploads`,
            {
              method: "POST",

              headers: {
                Authorization:
                  `Bearer ${token}`,
              },

              body: formData,
            }
          );

        console.log(
          "Upload HTTP status:",
          response.status
        );

        /*
         * Read response as text first.
         *
         * This prevents JSON parsing from causing
         * a misleading "Load failed" error if the
         * backend returns an empty 201 response.
         */
        const responseText =
          await response.text();

        console.log(
          "Upload response:",
          responseText
        );

        let data = {};

        if (responseText) {
          try {
            data =
              JSON.parse(
                responseText
              );
          } catch {
            data = {
              message:
                responseText,
            };
          }
        }

        /*
         * ---------------------------------------------------
         * HTTP ERROR
         * ---------------------------------------------------
         */
        if (!response.ok) {
          const message =
            data?.error ||
            data?.message ||
            `Upload failed with HTTP ${response.status}`;

          throw new Error(
            message
          );
        }

        /*
         * ---------------------------------------------------
         * SUCCESS
         * ---------------------------------------------------
         *
         * Your backend has already been observed returning:
         *
         * POST /api/uploads 201
         */
        console.log(
          "Upload accepted:",
          data
        );

        /*
         * Backend may return any of these forms:
         *
         * { uploadId: "123" }
         *
         * { id: "123" }
         *
         * { data: { uploadId: "123" } }
         */
        const returnedUploadId =
          data?.uploadId ||
          data?.id ||
          data?.data?.uploadId ||
          data?.data?.id ||
          null;

        if (
          returnedUploadId
        ) {
          uploadIdRef.current =
            String(
              returnedUploadId
            );

          setStatusMessage(
            "Content check started..."
          );

          console.log(
            "Upload ID:",
            returnedUploadId
          );

          return;
        }

        /*
         * If the endpoint successfully returned 201
         * but doesn't return an uploadId, don't treat
         * that as an upload failure.
         *
         * The backend has accepted the upload.
         */
        if (
          !cancelled &&
          response.status >= 200 &&
          response.status < 300
        ) {
          completedRef.current =
            true;

          setSteps({
            hive: {
              label: "Hive AI",
              color: "bg-indigo-500",
              progress: 100,
              active: false,
              complete: true,
            },

            deep: {
              label: "DeepAI",
              color: "bg-amber-500",
              progress: 100,
              active: false,
              complete: true,
            },

            sight: {
              label: "Sightengine",
              color: "bg-fuchsia-500",
              progress: 100,
              active: false,
              complete: true,
            },

            s3: {
              label: "Cloud Upload",
              color: "bg-emerald-500",
              progress: 100,
              active: false,
              complete: true,
            },
          });

          setStatusMessage(
            "Upload complete."
          );

          if (onComplete) {
            setTimeout(() => {
              onComplete(data);
            }, 500);
          }
        }
      } catch (err) {
        if (cancelled) {
          return;
        }

        console.error(
          "================================="
        );

        console.error(
          "UPLOAD FAILED"
        );

        console.error(
          err
        );

        console.error(
          "================================="
        );

        let message =
          "Upload failed.";

        /*
         * Browser/network failure.
         */
        if (
          err instanceof TypeError &&
          err.message
            ?.toLowerCase()
            .includes("failed to fetch")
        ) {
          message =
            "Unable to connect to the upload server. Check your connection and backend CORS configuration.";
        } else if (
          err?.message
        ) {
          message =
            err.message;
        }

        /*
         * Explicit authentication failure.
         */
        if (
          message
            .toLowerCase()
            .includes(
              "no token"
            ) ||
          message
            .toLowerCase()
            .includes(
              "token provided"
            ) ||
          message
            .toLowerCase()
            .includes(
              "unauthorized"
            )
        ) {
          message =
            "Your login session is missing or expired. Please log in again.";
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
   * SOCKET STATUS
   * -------------------------------------------------------
   */
  useEffect(() => {
    if (!socket) {
      return;
    }

    const handleStatus =
      (data) => {
        console.log(
          "Upload socket status:",
          data
        );

        const {
          uploadId:
            eventUploadId,
          step,
          status,
          progress = 0,
        } = data || {};

        /*
         * Ignore another user's upload.
         */
        if (
          uploadIdRef.current &&
          eventUploadId &&
          String(
            eventUploadId
          ) !==
            String(
              uploadIdRef.current
            )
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
          const next = {
            hive: {
              ...prev.hive,
              active: false,
            },

            deep: {
              ...prev.deep,
              active: false,
            },

            sight: {
              ...prev.sight,
              active: false,
            },

            s3: {
              ...prev.s3,
              active: false,
            },
          };

          let currentKey =
            null;

          /*
           * Step 1 — Hive
           */
          if (
            numericStep === 1
          ) {
            currentKey =
              "hive";
          }

          /*
           * Step 2 — DeepAI
           */
          else if (
            numericStep === 2
          ) {
            currentKey =
              "deep";

            next.hive.progress =
              100;

            next.hive.complete =
              true;
          }

          /*
           * Step 3 — Sightengine
           */
          else if (
            numericStep === 3
          ) {
            currentKey =
              "sight";

            next.hive.progress =
              100;

            next.hive.complete =
              true;

            next.deep.progress =
              100;

            next.deep.complete =
              true;
          }

          /*
           * Step 4 — S3
           */
          else if (
            numericStep === 4
          ) {
            currentKey =
              "s3";

            next.hive.progress =
              100;

            next.hive.complete =
              true;

            next.deep.progress =
              100;

            next.deep.complete =
              true;

            next.sight.progress =
              100;

            next.sight.complete =
              true;
          }

          if (currentKey) {
            next[
              currentKey
            ].progress =
              numericProgress;

            next[
              currentKey
            ].complete =
              numericProgress >=
              100;

            next[
              currentKey
            ].active =
              numericProgress <
              100;
          }

          return next;
        });

        /*
         * ---------------------------------------------------
         * COMPLETE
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

          setSteps({
            hive: {
              label: "Hive AI",
              color: "bg-indigo-500",
              progress: 100,
              active: false,
              complete: true,
            },

            deep: {
              label: "DeepAI",
              color: "bg-amber-500",
              progress: 100,
              active: false,
              complete: true,
            },

            sight: {
              label: "Sightengine",
              color: "bg-fuchsia-500",
              progress: 100,
              active: false,
              complete: true,
            },

            s3: {
              label: "Cloud Upload",
              color: "bg-emerald-500",
              progress: 100,
              active: false,
              complete: true,
            },
          });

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

        {/* Header */}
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

        {/* Error */}
        {error && (
          <div className="mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Progress */}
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

/*
 * -------------------------------------------------------
 * PROGRESS BAR
 * -------------------------------------------------------
 */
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
