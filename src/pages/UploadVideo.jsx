import { useState } from "react";

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");

  const handleUpload = async () => {
    if (!file || !title) return alert("Add a title and select a file");

    // Step 1: Get a presigned URL from your backend
    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/s3-upload-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename: file.name, filetype: file.type }),
    });
    const { url, key } = await res.json();

    // Step 2: Upload file directly to S3
    await fetch(url, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
    });

    // Step 3: Notify backend to store video metadata
    await fetch(`${import.meta.env.VITE_BACKEND_URL}/videos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        src: `https://your-bucket.s3.amazonaws.com/${key}`,
        thumbnail: `https://your-bucket.s3.amazonaws.com/thumbnails/${key}.jpg`, // generate thumbnails on backend
      }),
    });

    alert("Video uploaded successfully!");
    setFile(null);
    setTitle("");
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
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

      <button
        className="bg-blue-500 px-4 py-2 rounded hover:bg-blue-600"
        onClick={handleUpload}
      >
        Upload
      </button>
    </div>
  );
}
