import { useState } from "react";

export default function StartStream() {
  const [title, setTitle] = useState("");
  const [thumbnail, setThumbnail] = useState("");

  const startStream = async () => {
    const token = localStorage.getItem("token");

    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/livestreams/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ title, thumbnail })
    });

    const data = await res.json();

    if (res.ok) {
      window.location.href = `/live/${data.stream_id}`;
    } else {
      alert(data.error);
    }
  };

  return (
    <div className="p-5">
      <h1 className="text-3xl font-bold mb-4">Start a Livestream</h1>

      <label className="block font-semibold">Title</label>
      <input
        type="text"
        className="w-full p-3 border rounded mb-3"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <label className="block font-semibold">Thumbnail URL</label>
      <input
        type="text"
        className="w-full p-3 border rounded mb-3"
        value={thumbnail}
        onChange={(e) => setThumbnail(e.target.value)}
      />

      <button
        onClick={startStream}
        className="bg-blue-600 text-white px-4 py-3 rounded-lg font-semibold mt-4"
      >
        Go Live
      </button>
    </div>
  );
}
