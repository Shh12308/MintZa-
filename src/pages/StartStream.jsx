import { useState, useEffect } from "react";

export default function StartStream() {
  const [title, setTitle] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [category, setCategory] = useState("general");
  const [tags, setTags] = useState("");
  const [privacy, setPrivacy] = useState("public");
  const [delay, setDelay] = useState(0);
  const [autoRecord, setAutoRecord] = useState(true);
  const [agreed, setAgreed] = useState(false);

  const [isMinor, setIsMinor] = useState(null);

  // Fetch user + check age
  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem("token");
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/auth/me`, {
        headers: { Authorization: "Bearer " + token }
      });
      const data = await res.json();

      if (res.ok) {
        const age = calculateAge(data.user.dob);
        setIsMinor(age < 18);
      }
    };
    fetchUser();
  }, []);

  function calculateAge(dob) {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  }

  const startStream = async () => {
    if (!title) return alert("Title required.");
    if (!agreed) return alert("You must agree to the safety rules.");
    if (isMinor) return alert("Minors are not allowed to livestream.");

    const token = localStorage.getItem("token");

    // Upload thumbnail if provided
    let thumbnailUrl = "";
    if (thumbnailFile) {
      const form = new FormData();
      form.append("file", thumbnailFile);

      const uploadRes = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/api/upload/thumbnail`,
        {
          method: "POST",
          headers: { Authorization: "Bearer " + token },
          body: form
        }
      );
      const uploadData = await uploadRes.json();
      if (uploadRes.ok) thumbnailUrl = uploadData.url;
    }

    const payload = {
      title,
      category,
      tags: tags.split(",").map((t) => t.trim()),
      privacy,
      delay,
      autoRecord,
      thumbnail: thumbnailUrl
    };

    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/livestreams/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if (res.ok) {
      window.location.href = `/live/${data.stream_id}`;
    } else {
      alert(data.error);
    }
  };

  if (isMinor === null) return <p>Loading...</p>;

  return (
    <div className="p-5">
      <h1 className="text-3xl font-bold mb-4">Start a Livestream</h1>

      {isMinor && (
        <div className="bg-red-600 text-white p-3 rounded mb-4">
          Minors cannot start livestreams for safety reasons.
        </div>
      )}

      {/* Title */}
      <label className="block font-semibold">Stream Title</label>
      <input
        className="w-full p-3 border rounded mb-4"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      {/* Category */}
      <label className="block font-semibold">Category</label>
      <select
        className="w-full p-3 border rounded mb-4"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        <option value="general">General</option>
        <option value="gaming">Gaming</option>
        <option value="irl">IRL</option>
        <option value="music">Music</option>
        <option value="education">Education</option>
        <option value="talkshow">Talk Show</option>
      </select>

      {/* Tags */}
      <label className="block font-semibold">Tags (comma separated)</label>
      <input
        className="w-full p-3 border rounded mb-4"
        value={tags}
        onChange={(e) => setTags(e.target.value)}
      />

      {/* Privacy */}
      <label className="block font-semibold">Privacy</label>
      <select
        className="w-full p-3 border rounded mb-4"
        value={privacy}
        onChange={(e) => setPrivacy(e.target.value)}
      >
        <option value="public">Public</option>
        <option value="followers">Followers Only</option>
        <option value="unlisted">Unlisted</option>
      </select>

      {/* Delay */}
      <label className="block font-semibold">Safety Delay</label>
      <select
        className="w-full p-3 border rounded mb-4"
        value={delay}
        onChange={(e) => setDelay(Number(e.target.value))}
      >
        <option value={0}>No Delay</option>
        <option value={10}>10s Delay</option>
        <option value={30}>30s Delay</option>
        <option value={60}>60s Delay</option>
      </select>

      {/* Auto Record */}
      <label className="flex items-center gap-2 mb-4">
        <input
          type="checkbox"
          checked={autoRecord}
          onChange={(e) => setAutoRecord(e.target.checked)}
        />
        Automatically record my livestream
      </label>

      {/* Thumbnail */}
      <label className="block font-semibold">Thumbnail</label>
      <input
        type="file"
        className="w-full p-3 border rounded mb-4"
        onChange={(e) => setThumbnailFile(e.target.files[0])}
      />

      {/* Agreement */}
      <label className="flex items-center gap-2 mt-3 mb-4">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />
        I agree to follow community guidelines and safety rules.
      </label>

      <button
        onClick={startStream}
        className="bg-blue-600 text-white px-6 py-3 rounded-lg font-bold mt-4"
        disabled={isMinor}
      >
        Go Live
      </button>
    </div>
  );
}
