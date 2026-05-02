import { useState } from "react";

export default function Verification() {
  const [role, setRole] = useState("creator"); // 'creator' or 'musician'
  const [fullName, setFullName] = useState("");
  const [passportId, setPassportId] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [age, setAge] = useState("");
  const [dob, setDob] = useState("");
  const [bio, setBio] = useState("");
  const [musicLink, setMusicLink] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Safely get the API URL
  const API_URL = import.meta.env.VITE_BACKEND_URL;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setStatusMessage("");

    // 1. Debug: Check if Environment Variable is loaded
    if (!API_URL) {
      console.error("VITE_BACKEND_URL is missing! Check your .env file.");
      setStatusMessage("Configuration Error: API URL not found.");
      setIsLoading(false);
      return;
    }

    // 2. Validation
    if (!fullName || !passportId || !address || !bio || !imageFile) {
      setStatusMessage("Please fill all required fields.");
      setIsLoading(false);
      return;
    }

    try {
      // Step A: Upload Image
      setStatusMessage("Uploading image...");
      const formData = new FormData();
      formData.append("file", imageFile);

      console.log(`Uploading to: ${API_URL}/upload/image`);

      const imageRes = await fetch(`${API_URL}/upload/image`, {
        method: "POST",
        body: formData,
        headers: {
          Authorization: "Bearer " + localStorage.getItem("token"),
          // Note: Do not set Content-Type header manually when sending FormData.
          // The browser sets it automatically with the correct boundary.
        },
      });

      if (!imageRes.ok) {
        const errText = await imageRes.text();
        throw new Error(`Image upload failed: ${imageRes.status} ${errText}`);
      }

      const imageData = await imageRes.json();
      if (!imageData.url) throw new Error("Image upload failed: No URL returned");

      // Step B: Submit Verification
      setStatusMessage("Submitting verification...");

      // 3. Fix: Dynamic Endpoint based on role
      const verifyEndpoint = role === "musician" ? "/verify/musician" : "/verify/creator";

      console.log(`Submitting to: ${API_URL}${verifyEndpoint}`);

      const res = await fetch(`${API_URL}${verifyEndpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + localStorage.getItem("token"),
        },
        body: JSON.stringify({
          role,
          full_name: fullName,
          passport_id: passportId,
          age: Number(age),
          dob,
          address,
          city,
          postal_code: postalCode,
          bio,
          music_link: musicLink, // Ensure backend handles null if empty
          profile_image_url: imageData.url,
          id_document_url: imageData.url, // You are using same image for both
          payment_method: {
            type: "stripe",
            token: localStorage.getItem("paymentToken") || null,
          },
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setStatusMessage("Verification submitted successfully! Await admin review.");
        // Optional: Reset form here
      } else {
        setStatusMessage(data.error || "Submission failed.");
      }
    } catch (err) {
      console.error("Submission Error:", err);
      setStatusMessage(`Error: ${err.message}`);
    } finally {
      setIsLoading(false);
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
            disabled={isLoading}
          >
            Content Creator
          </button>
          <button
            type="button"
            onClick={() => setRole("musician")}
            className={`px-4 py-2 rounded ${role === "musician" ? "bg-blue-500 text-white" : "bg-gray-200"}`}
            disabled={isLoading}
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
              disabled={isLoading}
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
              disabled={isLoading}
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
              disabled={isLoading}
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
                disabled={isLoading}
              />
            </div>

            <div>
              <label className="block font-semibold">Postal Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full border rounded p-2"
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold">Age</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full border rounded p-2"
                required
                disabled={isLoading}
              />
            </div>

            <div>
              <label className="block font-semibold">Date of Birth</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full border rounded p-2"
                required
                disabled={isLoading}
              />
            </div>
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
              disabled={isLoading}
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
                disabled={isLoading}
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
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 mt-4 disabled:bg-blue-300"
            disabled={isLoading}
          >
            {isLoading ? "Processing..." : "Apply Now"}
          </button>
        </form>

        {statusMessage && (
          <p className={`mt-4 text-center ${statusMessage.includes("Error") || statusMessage.includes("failed") ? "text-red-500" : "text-green-500"}`}>
            {statusMessage}
          </p>
        )}
      </div>
    </div>
  );
}
