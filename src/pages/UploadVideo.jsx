import { useState } from "react";

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [fileURL, setFileURL] = useState(null);
  const [title, setTitle] = useState("");
  const [isForKids, setIsForKids] = useState(false);
  const [status, setStatus] = useState({
    upload: "idle",
  });
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleUpload = async () => {
    if (!file || !title) return alert("Add a title and select a file");

    try {
      setStatus({ upload: "loading" });

      const formData = new FormData();

      // Must match multer field name
      formData.append("video", file);

      // Backend fields
      formData.append("title", title);
      formData.append("description", "");
      formData.append("isShort", false);
      formData.append("isPublic", true);
      formData.append("ageRestriction", isForKids ? "mild" : "none");
      formData.append("language", "en");

      // Optional fields
      formData.append("tags", JSON.stringify(["upload"]));
      formData.append("category", "general");

      // Local preview
      setFileURL(URL.createObjectURL(file));

      // Upload with progress
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        xhr.open(
          "POST",
          `${import.meta.env.VITE_BACKEND_URL}/api/videos/upload`
        );

        xhr.withCredentials = true;

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            setUploadProgress(Math.round((e.loaded / e.total) * 100));
          }
        };

        xhr.onload = () => {
          if (xhr.status === 201) {
            resolve(JSON.parse(xhr.response));
          } else {
            reject(xhr.responseText);
          }
        };

        xhr.onerror = () => reject("Upload failed");

        xhr.send(formData);
      });

      setStatus({ upload: "done" });
      alert("Upload successful! Video is processing.");

    } catch (err) {
      console.error(err);
      alert("Upload failed");
      setStatus({ upload: "failed" });
    }
  };

  const renderSpinner = (step) => {
    const color = {
      idle: "gray",
      loading: "blue",
      done: "green",
      failed: "red",
    }[step];

    return (
      <span
        style={{
          display: "inline-block",
          width: 16,
          height: 16,
          borderRadius: "50%",
          backgroundColor: color,
          marginRight: 8,
          animation: step === "loading" ? "spin 1s linear infinite" : "none",
        }}
      />
    );
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Upload Video</h1>

      <input
        type="text"
        placeholder="Video Title"
        className="p-2 mb-4 rounded w-full text-black"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <input
        type="file"
        accept="video/*"
        onChange={(e) => setFile(e.target.files[0])}
        className="mb-4"
      />

      <div className="mb-4">
        <label>
          <input
            type="checkbox"
            checked={isForKids}
            onChange={(e) => setIsForKids(e.target.checked)}
          />{" "}
          Made for Kids
        </label>
      </div>

      <button
        className="bg-blue-500 px-4 py-2 rounded hover:bg-blue-600 mb-6"
        onClick={handleUpload}
      >
        Upload Video
      </button>

      {/* Video Preview */}
      {fileURL && (
        <div className="mb-6">
          <video src={fileURL} controls className="w-full rounded border" />
        </div>
      )}

      {/* Upload Progress */}
      {status.upload === "loading" && (
        <div className="mb-4">
          <span>Upload Progress: {uploadProgress}%</span>
          <div className="w-full bg-gray-700 h-2 rounded mt-1">
            <div
              className="bg-blue-500 h-2 rounded"
              style={{ width: `${uploadProgress}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Status Spinner */}
      <div className="space-y-2 mb-6">
        <div>{renderSpinner(status.upload)}Upload Status</div>
      </div>

      <style>{`
        @keyframes spin { 
          from { transform: rotate(0deg); } 
          to { transform: rotate(360deg); } 
        }
      `}</style>
    </div>
  );
}
