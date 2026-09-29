import React, { useState, useEffect, useRef } from "react";
import { BACKEND } from "../utils/api";
import { useSocket } from "../hooks/useSocket";
import { X, Shield, FileImage, UploadCloud } from "lucide-react";

export default function UploadProgress({
  file,
  title,
  onClose,
  onComplete,
}) {
  const socket = useSocket();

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

  const [uploadId, setUploadId] = useState(null);
  const [error, setError] = useState(null);

  const uploadIdRef = useRef(null);
  const completedRef = useRef(false);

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
        setStatusMessage("Uploading file...");

        console.log("=================================");
        console.log("Upload URL:", `${BACKEND}/api/uploads`);
        console.log("File:", file);
        console.log("File size:", file.size);
        console.log("Title:", title);
        console.log("=================================");

        const formData = new FormData();

        formData.append("file", file);

        if (title) {
          formData.append("title", title);
        }

        /*
         * IMPORTANT:
         *
         * Backend endpoint is:
         *
         * /api/uploads
         *
         * Therefore we explicitly use:
         *
         * ${BACKEND}/api/uploads
         */
        const response = await fetch(
          `${BACKEND}/api/uploads`,
          {
            method: "POST",
            body: formData,
            credentials: "include",
          }
        );

        /*
         * Read the response safely.
         */
        const contentType =
          response.headers.get("content-type") || "";

        let data = null;

        if (contentType.includes("application/json")) {
          data = await response.json();
        } else {
          const text = await response.text();

          if (text) {
            try {
              data = JSON.parse(text);
            } catch {
              data = {
                message: text,
              };
            }
          }
        }

        /*
         * HTTP error
         */
        if (!response.ok) {
          const message =
            data?.message ||
            data?.error ||
            `Upload failed with status ${response.status}.`;

          throw new Error(message);
        }

        console.log(
          "Upload endpoint response:",
          data
        );

        /*
         * Backend should return uploadId.
         *
         * Accept a few common naming variations so the
         * frontend doesn't break if the backend uses one
         * of these forms.
         */
        const id =
          data?.uploadId ||
          data?.upload_id ||
          data?.id;

        if (!id) {
          throw new Error(
            "Upload started, but the backend did not return an uploadId."
          );
        }

        if (cancelled) return;

        uploadIdRef.current = id;
        setUploadId(id);

        setStatusMessage(
          "Content check started..."
        );
      } catch (err) {
        if (cancelled) return;

        console.error(
          "Upload failed:",
          err
        );

        /*
         * Don't incorrectly call every failure an S3/CORS
         * error. Give the actual fetch/backend error.
         */
        let message =
          err?.message ||
          "Unable to upload the file.";

        /*
         * Browser-level network failures usually produce
         * "Failed to fetch". Give a more useful explanation.
         */
        if (
          message === "Failed to fetch" ||
          message === "NetworkError when attempting to fetch resource." ||
          message === "Load failed"
        ) {
          message =
            "Unable to reach the upload server. Check that the backend is running and that its CORS settings allow this website.";
        }

        setError(message);
        setStatusMessage("Upload failed.");
      }
    };

    startUpload();

    return () => {
      cancelled = true;
    };
  }, [file, title]);

  /*
   * -------------------------------------------------------
   * SOCKET STATUS LISTENER
   * -------------------------------------------------------
   */
  useEffect(() => {
    if (!socket) {
      console.warn(
        "UploadProgress: socket is not available."
      );

      return;
    }

    const handleStatus = (data) => {
      console.log(
        "Upload status:",
        data
      );

      const {
        uploadId: eventUploadId,
        step,
        status,
        progress = 0,
      } = data || {};

      /*
       * Ignore events belonging to another upload.
       */
      if (
        uploadIdRef.current &&
        eventUploadId &&
        String(eventUploadId) !==
          String(uploadIdRef.current)
      ) {
        return;
      }

      const numericStep = Number(step);

      const numericProgress = Math.min(
        100,
        Math.max(
          0,
          Number(progress) || 0
        )
      );

      setStatusMessage(
        status || "Processing..."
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

        /*
         * Reset active states.
         */
        Object.keys(newSteps).forEach(
          (key) => {
            newSteps[key].active = false;
          }
        );

        let currentKey = null;

        switch (numericStep) {
          case 1:
            currentKey = "hive";
            break;

          case 2:
            currentKey = "deep";

            newSteps.hive.progress = 100;
            newSteps.hive.complete = true;

            break;

          case 3:
            currentKey = "sight";

            newSteps.hive.progress = 100;
            newSteps.hive.complete = true;

            newSteps.deep.progress = 100;
            newSteps.deep.complete = true;

            break;

          case 4:
            currentKey = "s3";

            newSteps.hive.progress = 100;
            newSteps.hive.complete = true;

            newSteps.deep.progress = 100;
            newSteps.deep.complete = true;

            newSteps.sight.progress = 100;
            newSteps.sight.complete = true;

            break;

          default:
            break;
        }

        /*
         * Update current step.
         */
        if (currentKey) {
          newSteps[currentKey].progress =
            numericProgress;

          newSteps[currentKey].complete =
            numericProgress >= 100;

          newSteps[currentKey].active =
            numericProgress < 100;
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
        numericProgress >= 100 &&
        !completedRef.current
      ) {
        completedRef.current = true;

        setStatusMessage(
          "Upload complete."
        );

        setSteps((prev) => ({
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
  }, [socket, onComplete]);

  /*
   * -------------------------------------------------------
   * RENDER
   * -------------------------------------------------------
   */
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

            {uploadId && (
              <p className="text-gray-600 text-[10px] mt-1 break-all">
                Upload ID: {uploadId}
              </p>
            )}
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

        {/* Progress Bars */}
        <div className="space-y-5">
          <ProgressBar
            item={steps.hive}
            icon={<FileImage size={14} />}
          />

          <ProgressBar
            item={steps.deep}
            icon={<FileImage size={14} />}
          />

          <ProgressBar
            item={steps.sight}
            icon={<FileImage size={14} />}
          />

          <ProgressBar
            item={steps.s3}
            icon={<UploadCloud size={14} />}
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
            ${item.active ? "animate-pulse" : ""}
          `}
          style={{
            width: `${item.progress}%`,
          }}
        />
      </div>
    </div>
  );
}
