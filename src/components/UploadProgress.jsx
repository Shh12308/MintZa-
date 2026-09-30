import React, { useEffect, useRef, useState } from "react";
import { BACKEND } from "../utils/api";
import {
  X,
  Shield,
  FileImage,
  UploadCloud,
  CheckCircle,
} from "lucide-react";

export default function UploadProgress({
  file,
  title,
  onClose,
  onComplete,
}) {
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] =
    useState("Preparing upload...");
  const [error, setError] = useState(null);
  const [complete, setComplete] = useState(false);

  const startedRef = useRef(false);
  const completedRef = useRef(false);
  const xhrRef = useRef(null);

  useEffect(() => {
    if (!file || startedRef.current) {
      return;
    }

    startedRef.current = true;

    const upload = async () => {
      try {
        setError(null);
        setProgress(0);
        setComplete(false);
        setStatusMessage("Uploading video...");

        const token =
          localStorage.getItem("mintza_token");

        console.log(
          "================================="
        );
        console.log(
          "[UploadProgress] Starting upload"
        );
        console.log(
          "[UploadProgress] URL:",
          `${BACKEND}/api/uploads`
        );
        console.log(
          "[UploadProgress] File:",
          file.name
        );
        console.log(
          "[UploadProgress] Size:",
          file.size
        );
        console.log(
          "[UploadProgress] Title:",
          title
        );
        console.log(
          "[UploadProgress] Token:",
          !!token
        );
        console.log(
          "================================="
        );

        if (!token) {
          throw new Error(
            "No authentication token found. Please sign in again."
          );
        }

        if (!title || !title.trim()) {
          throw new Error(
            "Title is required."
          );
        }

        const formData = new FormData();

        /*
         * IMPORTANT:
         *
         * Backend uses:
         *
         * shortsUpload.single("video")
         *
         * Therefore the field MUST be called "video".
         */
        formData.append("video", file);

        formData.append(
          "title",
          title.trim()
        );

        formData.append(
          "description",
          ""
        );

        formData.append(
          "category",
          "general"
        );

        formData.append(
          "is_short",
          "true"
        );

        formData.append(
          "isPublic",
          "true"
        );

        formData.append(
          "ageRestriction",
          "none"
        );

        formData.append(
          "video_type",
          "original"
        );

        formData.append(
          "allow_duets",
          "true"
        );

        formData.append(
          "allow_reactions",
          "true"
        );

        formData.append(
          "allow_stitches",
          "true"
        );

        /*
         * XMLHttpRequest is used so we can show
         * actual upload progress.
         */
        await new Promise(
          (resolve, reject) => {
            const xhr =
              new XMLHttpRequest();

            xhrRef.current = xhr;

            xhr.open(
              "POST",
              `${BACKEND}/api/uploads`
            );

            /*
             * IMPORTANT:
             *
             * Do NOT manually set Content-Type.
             *
             * XMLHttpRequest automatically creates:
             *
             * multipart/form-data;
             * boundary=...
             */

            xhr.setRequestHeader(
              "Authorization",
              `Bearer ${token}`
            );

            xhr.upload.onprogress = (
              event
            ) => {
              if (!event.lengthComputable) {
                return;
              }

              const percent = Math.min(
                100,
                Math.round(
                  (event.loaded /
                    event.total) *
                    100
                )
              );

              setProgress(percent);

              if (percent < 100) {
                setStatusMessage(
                  `Uploading video... ${percent}%`
                );
              } else {
                setStatusMessage(
                  "Finishing upload..."
                );
              }
            };

            xhr.onload = () => {
              let data = {};

              try {
                data = xhr.responseText
                  ? JSON.parse(
                      xhr.responseText
                    )
                  : {};
              } catch {
                data = {
                  message:
                    xhr.responseText ||
                    "",
                };
              }

              console.log(
                "[UploadProgress] Response status:",
                xhr.status
              );

              console.log(
                "[UploadProgress] Response:",
                data
              );

              if (
                xhr.status >= 200 &&
                xhr.status < 300
              ) {
                resolve(data);
                return;
              }

              const message =
                data?.error ||
                data?.message ||
                `Upload failed with status ${xhr.status}.`;

              const uploadError =
                new Error(message);

              uploadError.status =
                xhr.status;

              uploadError.response =
                data;

              reject(uploadError);
            };

            xhr.onerror = () => {
              reject(
                new Error(
                  "Network error during upload. Please check your connection and try again."
                )
              );
            };

            xhr.onabort = () => {
              reject(
                new Error(
                  "Upload was cancelled."
                )
              );
            };

            xhr.ontimeout = () => {
              reject(
                new Error(
                  "Upload timed out. Please try again."
                )
              );
            };

            xhr.send(formData);
          }
        ).then((data) => {
          if (completedRef.current) {
            return;
          }

          completedRef.current = true;

          setProgress(100);
          setComplete(true);
          setStatusMessage(
            "Upload complete!"
          );

          /*
           * Backend returns:
           *
           * {
           *   success: true,
           *   video: {...}
           * }
           */
          if (onComplete) {
            setTimeout(() => {
              onComplete(data);
            }, 700);
          }
        });
      } catch (err) {
        console.error(
          "[UploadProgress] Upload failed:",
          err
        );

        setError(
          err?.message ||
            "Upload failed. Please try again."
        );

        setStatusMessage(
          "Upload failed."
        );

        setProgress(0);
      }
    };

    upload();

    return () => {
      /*
       * Do not abort a successfully completed
       * upload.
       */
      if (
        xhrRef.current &&
        !completedRef.current &&
        xhrRef.current.readyState !== 4
      ) {
        xhrRef.current.abort();
      }
    };
  }, [file, title, onComplete]);

  const handleClose = () => {
    if (
      xhrRef.current &&
      !completedRef.current &&
      xhrRef.current.readyState !== 4
    ) {
      xhrRef.current.abort();
    }

    if (onClose) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#1e1e1e] border border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6 relative animate-in fade-in zoom-in duration-300">

        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="text-white font-bold text-lg flex items-center gap-2">
              {complete ? (
                <CheckCircle className="w-5 h-5 text-green-400" />
              ) : (
                <Shield className="w-5 h-5 text-blue-400" />
              )}

              {complete
                ? "Upload Complete"
                : "Uploading Short"}
            </h3>

            <p className="text-gray-400 text-sm mt-1">
              {statusMessage}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="text-gray-500 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            <div className="font-semibold mb-1">
              Upload failed
            </div>

            <div>
              {error}
            </div>
          </div>
        )}

        {/* File */}
        <div className="mb-5 rounded-xl bg-black/30 border border-white/10 p-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center shrink-0">
              <FileImage
                size={18}
                className="text-indigo-400"
              />
            </div>

            <div className="min-w-0">
              <p className="text-white text-sm font-medium truncate">
                {file?.name}
              </p>

              <p className="text-gray-500 text-xs mt-1">
                {formatBytes(file?.size || 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="mb-6">
          <div className="flex justify-between text-xs text-gray-400 mb-2">
            <span>
              {complete
                ? "Complete"
                : "Cloud Upload"}
            </span>

            <span
              className={
                complete
                  ? "text-green-400 font-bold"
                  : "text-white font-bold"
              }
            >
              {progress}%
            </span>
          </div>

          <div className="h-3 w-full bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ease-out ${
                complete
                  ? "bg-green-500"
                  : "bg-emerald-500"
              }`}
              style={{
                width: `${progress}%`,
              }}
            />
          </div>
        </div>

        {/* Status */}
        {!error && !complete && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <UploadCloud size={14} />
            <span>
              Your video is being uploaded
              securely.
            </span>
          </div>
        )}

        {complete && (
          <div className="text-center text-sm text-green-400">
            Your short has been uploaded
            successfully.
          </div>
        )}

        {error && (
          <button
            type="button"
            onClick={handleClose}
            className="w-full mt-4 py-3 rounded-xl bg-gray-700 hover:bg-gray-600 text-white font-semibold transition"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );
}

function formatBytes(bytes) {
  if (!bytes) {
    return "0 Bytes";
  }

  const units = [
    "Bytes",
    "KB",
    "MB",
    "GB",
    "TB",
  ];

  const index = Math.floor(
    Math.log(bytes) / Math.log(1024)
  );

  return `${(
    bytes /
    Math.pow(1024, index)
  ).toFixed(
    index === 0 ? 0 : 2
  )} ${units[index]}`;
}
