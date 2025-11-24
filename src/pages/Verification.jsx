import { useState, useEffect } from "react";

export default function Verification() {
  const [role, setRole] = useState("creator"); // 'creator' or 'musician'
  const [fullName, setFullName] = useState("");
  const [passportId, setPassportId] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [dob, setDob] = useState(""); // fetched from backend
  const [age, setAge] = useState(""); // calculated automatically
  const [bio, setBio] = useState("");
  const [musicLink, setMusicLink] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");

  const API_URL = import.meta.env.VITE_BACKEND_URL;

  // Fetch user profile to get DOB
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const res = await fetch(`${API_URL}/me`, {
          credentials: "include",
        });
        const data = await res.json();
        if (data?.dob) {
          setDob(data.dob);
          // Calculate age
          const birthDate = new Date(data.dob);
          const today = new Date();
          let calculatedAge = today.getFullYear() - birthDate.getFullYear();
          const m = today.getMonth() - birthDate.getMonth();
          if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            calculatedAge--;
          }
          setAge(calculatedAge);
        }
        if (data?.full_name) setFullName(data.full_name);
      } catch (err) {
        console.error("Failed to fetch user profile:", err);
      }
    };
    fetchUserProfile();
  }, [API_URL]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName || !passportId || !address || !bio || !imageFile) {
      setStatusMessage("Please fill all required fields.");
      return;
    }

    if (age < 13) {
      setStatusMessage("You must be at least 13 years old to become a verified creator.");
      return;
    }

    try {
      setStatusMessage("Uploading image...");
      const formData = new FormData();
      formData.append("file", imageFile);

      const imageRes = await fetch(`${API_URL}/upload/image`, {
        method: "POST",
        body: formData,
        headers: {
          Authorization: "Bearer " + localStorage.getItem("token"),
        },
      });
      const imageData = await imageRes.json();
      if (!imageData.url) throw new Error("Image upload failed");

      setStatusMessage("Submitting verification...");
      const res = await fetch(`${API_URL}/verify/musician`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + localStorage.getItem("token"),
        },
        body: JSON.stringify({
          role,
          full_name: fullName,
          passport_id: passportId,
          age,
          dob,
          address,
          city,
          postal_code: postalCode,
          bio,
          music_link: musicLink,
          profile_image_url: imageData.url,
          id_document_url: imageData.url,
          payment_method: { type: "stripe", token: localStorage.getItem("paymentToken") || null },
        }),
      });

      const data = await res.json();
      if (res.ok) setStatusMessage("Verification submitted successfully! Await admin review.");
      else setStatusMessage(data.error || "Submission failed.");
    } catch (err) {
      console.error(err);
      setStatusMessage("Error submitting verification. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white rounded-lg shadow p-6 max-w-2xl w-full">
        <h1 className="text-3xl text-center text-blue-500 font-bold mb-4">
          Verification Application
        </h1>

        {/* Role toggle */}
        <div className="flex justify-center mb-6 gap-4">
          <button
            type="button"
            onClick={() => setRole("creator")}
            className={`px-4 py-2 rounded ${role === "creator" ? "bg-blue-500 text-white" : "bg-gray-200"}`}
          >
            Content Creator
          </button>
          <button
            type="button"
            onClick={() => setRole("musician")}
            className={`px-4 py-2 rounded ${role === "musician" ? "bg-blue-500 text-white" : "bg-gray-200"}`}
          >
            Musician
          </button>
        </div>

        <p className="mb-4 text-center text-gray-600">
          Applying as a <strong>{role === "creator" ? "Content Creator" : "Musician"}</strong>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-semibold">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full border rounded p-2"
              required
            />
          </div>

          <div>
            <label className="block font-semibold">Passport / ID Number</label>
            <input
              type="text"
              value={passportId}
              onChange={(e) => setPassportId(e.target.value)}
              placeholder="Enter your Passport or ID Number"
              className="w-full border rounded p-2"
              required
            />
          </div>

          <div>
            <label className="block font-semibold">Home Address</label>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={3}
              placeholder="Enter your home address"
              className="w-full border rounded p-2"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full border rounded p-2"
              />
            </div>

            <div>
              <label className="block font-semibold">Postal Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full border rounded p-2"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold">Date of Birth</label>
            <input
              type="date"
              value={dob}
              readOnly
              className="w-full border rounded p-2 bg-gray-100"
            />
            <p className="text-sm text-gray-500 mt-1">Age calculated automatically: {age} years</p>
          </div>

          <div>
            <label className="block font-semibold">Bio</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder="Tell us about yourself"
              className="w-full border rounded p-2"
              required
            />
          </div>

          {role === "musician" && (
            <div>
              <label className="block font-semibold">Music Link</label>
              <input
                type="text"
                value={musicLink}
                onChange={(e) => setMusicLink(e.target.value)}
                placeholder="Your Spotify/YouTube or music link"
                className="w-full border rounded p-2"
              />
            </div>
          )}

          <div>
            <label className="block font-semibold">Profile Image</label>
            <input
              type="file"
              onChange={(e) => setImageFile(e.target.files[0])}
              className="w-full"
              accept="image/*"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 mt-4"
          >
            Apply Now
          </button>
        </form>

        {statusMessage && <p className="mt-4 text-center text-red-500">{statusMessage}</p>}
      </div>
    </div>
  );
}
