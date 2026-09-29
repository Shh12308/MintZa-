import React, { useEffect, useRef, useState } from "react";
import { BACKEND } from "../utils/api";
import { useSocketEvent } from "../hooks/useSocket";
import { X, Shield, FileImage, UploadCloud } from "lucide-react";

export default function UploadProgress({
  file,
  title = "",
  onClose,
  onComplete,
}) {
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
  const cancelledRef = useRef(false);

  /*
   * -------------------------------------------------------
   * SOCKET STATUS HANDLER
   *
   * IMPORTANT:
   * We use your existing useSocketEvent hook.
   *
   * There is NO useSocket() here.
   * -------------------------------------------------------
   */
  useSocketEvent(
    "upload-status",
    (data) => {
      if (!data) return;

      const {
        uploadId: eventUploadId,
        step,
        status,
        progress = 0,
        message,
      } = data;

      /*
       * Ignore events belonging to another upload.
       */
      if (
        uploadIdRef.current &&
        eventUploadId &&
        String(eventUploadId) !== String(uploadIdRef.current)
      ) {
        return;
      }

      const numericStep = Number(step);
      const numericProgress = Math.min(
        100,
        Math.max(0, Number(progress) || 0)
      );

      setStatusMessage(
        message ||
          status ||
          "Processing..."
      );

      setSteps((prev) => {
        const next = {
          hive: { ...prev.hive },
          deep: { ...prev.deep },
          sight: { ...prev.sight },
          s3: { ...prev.s3 },
        };

        /*
         * Reset active state.
         */
        Object.keys(next).forEach((key) => {
          next[key].active = false;
        });

        /*
         * Step 1 - Hive AI
         */
        if (numericStep === 1) {
          next.hive.progress = numericProgress;
          next.hive.active = numericProgress < 100;
          next.hive.complete = numericProgress >= 100;
        }

        /*
         * Step 2 - DeepAI
         */
        else if (numericStep === 2) {
          next.hive.progress = 100;
          next.hive.complete = true;

          next.deep.progress = numericProgress;
          next.deep.active = numericProgress < 100;
          next.deep.complete = numericProgress >= 100;
        }

        /*
         * Step 3 - Sightengine
         */
        else if (numericStep === 3) {
          next.hive.progress = 100;
          next.hive.complete = true;

          next.deep.progress = 100;
          next.deep.complete = true;

          next.sight.progress = numericProgress;
          next.sight.active = numericProgress < 100;
          next.sight.complete = numericProgress >= 100;
        }

        /*
         * Step 4 - S3 / Cloud Upload
         */
        else if (numericStep === 4) {
          next.hive.progress = 100;
          next.hive.complete = true;

          next.deep.progress = 100;
          next.deep.complete = true;

          next.sight.progress = 100;
          next.sight.complete = true;

          next.s3.progress = numericProgress;
          next.s3.active = numericProgress < 100;
          next.s3.complete = numericProgress >= 100;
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
        numericProgress >= 100 &&
        !completedRef.current
      ) {
        completedRef.current = true;

        setStatusMessage("Upload complete.");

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
            if (!cancelledRef.current) {
              onComplete(data);
            }
          }, 500);
        }
      }
    },
    [onComplete]
  );

  /*
   * -------------------------------------------------------
   * START UPLOAD
   * -------------------------------------------------------
   */
  useEffect(() => {
    if (!file) return;

    cancelledRef.current = false;
    completedRef.current = false;
    uploadIdRef.current = null;

    let cancelled = false;

    const startUpload = async () => {
      try {
        setError(null);
        setStatusMessage("Uploading file...");

        /*
         * Reset progress.
         */
        setSteps({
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

        const formData = new FormData();

        formData.append("file", file);

        /*
         * Send title when available.
         */
        if (title) {
          formData.append("title", title);
        }

        console.log("=================================");
        console.log("Upload URL:", `${BACKEND}/api/uploads`);
        console.log("File:", file);
        console.log("File size:", file.size);
        console.log("Title:", title);
        console.log("=================================");

        const response = await fetch(
          `${BACKEND}/api/uploads`,
          {
            method: "POST",
            body: formData,
            credentials: "include",
          }
        );

        /*
         * Any 2xx response is considered successful.
         * Your backend currently returns 201.
         */
        if (!response.ok) {
          let message =
            `Upload failed with status ${response.status}.`;

          try {
            const contentType =
              response.headers.get("content-type") || "";

            if (contentType.includes("application/json")) {
              const errorData = await response.json();

              message =
                errorData?.message ||
                errorData?.error ||
                message;
            } else {
              const text = await response.text();

              if (text) {
                message = text;
              }
            }
          } catch {
            // Keep default error message.
          }

          throw new Error(message);
        }

        /*
         * Safely parse the backend response.
         */
        let data = {};

        try {
          data = await response.json();
        } catch {
          /*
           * Some successful upload endpoints return
           * an empty response. That is not automatically
           * an upload failure.
           */
          data = {};
        }

        if (cancelled) return;

        console.log("Upload response:", data);

        /*
         * Accept several common backend naming conventions.
         */
        const id =
          data?.uploadId ??
          data?.upload_id ??
          data?.id ??
          data?.videoId ??
          data?.video_id ??
          null;

        if (id !== null && id !== undefined) {
          uploadIdRef.current = id;
          setUploadId(id);
        }

        /*
         * If backend immediately tells us the upload
         * completed, finish here.
         */
        if (
          data?.status === "completed" ||
          data?.status === "complete" ||
          data?.processing_status === "completed"
        ) {
          completedRef.current = true;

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

          setStatusMessage("Upload complete.");

          if (onComplete) {
            setTimeout(() => {
              if (!cancelledRef.current) {
                onComplete(data);
              }
            }, 500);
          }

          return;
        }

        setStatusMessage(
          id
            ? "Content check started..."
            : "Upload received. Processing..."
        );
      } catch (err) {
        if (cancelled) return;

        console.error("Upload failed:", err);

        let message =
          "Unable to upload the video. Please try again.";

        if (err?.name === "TypeError") {
          /*
           * fetch TypeError normally means a browser-level
           * network/CORS problem rather than a normal HTTP
           * error.
           */
          message =
            "Network error while uploading. Please check your connection and server CORS configuration.";
        } else if (err?.message) {
          message = err.message;
        }

        setError(message);
        setStatusMessage("Upload failed.");
      }
    };

    startUpload();

    return () => {
      cancelled = true;
      cancelledRef.current = true;
    };
  }, [file, title, onComplete]);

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
            <div className="font-semibold mb-1">
              Upload failed
            </div>

            <div>{error}</div>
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

        {/* Footer */}
        {error && (
          <div className="mt-5 text-xs text-gray-500">
            The server may have received the upload even if the
            browser reported an error. Check your video list
            before retrying.
          </div>
        )}
      </div>
    </div>
  );
}

/*
 * -------------------------------------------------------
 * PROGRESS BAR
 * -------------------------------------------------------
 */
function ProgressBar({ item, icon }) {
  return (
    <div className="relative">
      <div className="flex justify-between text-xs text-gray-400 mb-1.5 font-medium">
        <div className="flex items-center gap-2">
          {item.complete ? (
            <span className="text-green-400">✓</span>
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
            : `${Math.round(item.progress)}%`}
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
