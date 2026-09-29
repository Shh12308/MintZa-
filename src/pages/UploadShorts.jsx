import React, {
  useRef,
  useState,
} from "react";

import UploadProgress from "../components/UploadProgress";

import {
  UploadCloud,
  X,
  Video,
} from "lucide-react";

export default function UploadShorts() {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [showProgress, setShowProgress] = useState(false);
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);

  /*
   * -------------------------------------------------------
   * SELECT FILE
   * -------------------------------------------------------
   */
  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    validateAndSetFile(selectedFile);
  };

  /*
   * -------------------------------------------------------
   * VALIDATE FILE
   * -------------------------------------------------------
   */
  const validateAndSetFile = (selectedFile) => {
    setError(null);

    if (
      !selectedFile.type ||
      !selectedFile.type.startsWith("video/")
    ) {
      setError("Please select a valid video file.");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      return;
    }

    setFile(selectedFile);
  };

  /*
   * -------------------------------------------------------
   * DRAG & DROP
   * -------------------------------------------------------
   */
  const handleDrop = (event) => {
    event.preventDefault();

    const droppedFile = event.dataTransfer.files?.[0];

    if (!droppedFile) {
      return;
    }

    validateAndSetFile(droppedFile);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
  };

  /*
   * -------------------------------------------------------
   * START UPLOAD
   * -------------------------------------------------------
   *
   * UploadProgress performs:
   *
   * POST /api/uploads
   *
   * with the selected file and title.
   */
  const handlePost = () => {
    setError(null);

    if (!file) {
      setError("Please select a video first.");
      return;
    }

    if (!title.trim()) {
      setError("Please enter a title.");
      return;
    }

    console.log("=================================");
    console.log("Starting Mintza short upload");
    console.log("Upload URL:", "/api/uploads");
    console.log("File:", file);
    console.log("File size:", file.size);
    console.log("Title:", title.trim());
    console.log("=================================");

    setShowProgress(true);
  };

  /*
   * -------------------------------------------------------
   * UPLOAD COMPLETE
   * -------------------------------------------------------
   */
  const handleComplete = (data) => {
    console.log("Mintza upload completed:", data);

    setShowProgress(false);
    setFile(null);
    setTitle("");
    setError(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  /*
   * -------------------------------------------------------
   * CLOSE PROGRESS
   * -------------------------------------------------------
   */
  const handleClose = () => {
    /*
     * Keep the selected file and title so the user
     * can retry the upload.
     */
    setShowProgress(false);
  };

  /*
   * -------------------------------------------------------
   * REMOVE FILE
   * -------------------------------------------------------
   */
  const removeFile = () => {
    setFile(null);
    setError(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <>
      <div className="w-full max-w-2xl mx-auto">
        <div className="bg-[#1e1e1e] border border-white/10 rounded-2xl p-6 shadow-xl">

          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                <Video className="w-5 h-5 text-indigo-400" />
              </div>

              <div>
                <h2 className="text-white text-xl font-bold">
                  Upload Short
                </h2>

                <p className="text-gray-400 text-sm">
                  Upload your video and we'll process it automatically.
                </p>
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Title */}
          <div className="mb-5">
            <label
              htmlFor="short-title"
              className="block text-sm font-medium text-gray-300 mb-2"
            >
              Title
            </label>

            <input
              id="short-title"
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setError(null);
              }}
              placeholder="Give your short a title..."
              maxLength={150}
              disabled={showProgress}
              className="w-full px-4 py-3 rounded-xl bg-black/30 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-indigo-500 transition disabled:opacity-50"
            />
          </div>

          {/* Upload Area */}
          {!file ? (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-white/10 hover:border-indigo-500/50 rounded-2xl p-10 text-center cursor-pointer transition"
            >
              <div className="flex justify-center mb-4">
                <div className="w-14 h-14 rounded-full bg-indigo-500/10 flex items-center justify-center">
                  <UploadCloud className="w-7 h-7 text-indigo-400" />
                </div>
              </div>

              <p className="text-white font-medium">
                Drop your video here
              </p>

              <p className="text-gray-500 text-sm mt-1">
                or click to browse
              </p>

              <p className="text-gray-600 text-xs mt-3">
                MP4, MOV, WebM and other video formats
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={handleFileChange}
                className="hidden"
                disabled={showProgress}
              />
            </div>
          ) : (
            <div className="rounded-2xl bg-black/30 border border-white/10 p-4">
              <div className="flex items-center justify-between gap-4">

                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-lg bg-indigo-500/10 flex items-center justify-center shrink-0">
                    <Video className="w-5 h-5 text-indigo-400" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-white font-medium truncate">
                      {file.name}
                    </p>

                    <p className="text-gray-500 text-xs mt-1">
                      {formatBytes(file.size)}
                    </p>
                  </div>
                </div>

                {!showProgress && (
                  <button
                    type="button"
                    onClick={removeFile}
                    className="text-gray-500 hover:text-red-400 transition shrink-0"
                    aria-label="Remove video"
                  >
                    <X size={20} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Upload Button */}
          <button
            type="button"
            onClick={handlePost}
            disabled={
              !file ||
              !title.trim() ||
              showProgress
            }
            className="w-full mt-6 py-3.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed text-white font-semibold transition flex items-center justify-center gap-2"
          >
            <UploadCloud size={18} />

            {showProgress
              ? "Uploading..."
              : "Upload Short"}
          </button>
        </div>
      </div>

      {/* Upload Progress */}
      {showProgress && file && (
        <UploadProgress
          file={file}
          title={title.trim()}
          onClose={handleClose}
          onComplete={handleComplete}
        />
      )}
    </>
  );
}

/*
 * -------------------------------------------------------
 * FORMAT FILE SIZE
 * -------------------------------------------------------
 */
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
  ).toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}
