import { useState, useEffect } from "react";

export default function Verification() {
  const [role, setRole] = useState("creator");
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

  // 1. DEBUGGING: Log the API URL immediately
  const API_URL = import.meta.env.VITE_BACKEND_URL;
  
  useEffect(() => {
    console.log("Production API_URL Check:", API_URL);
    // Alert yourself in development to catch missing variables
    if (!API_URL && window.location.hostname !== 'localhost') {
      console.warn("WARNING: VITE_BACKEND_URL is undefined in production!");
    }
  }, [API_URL]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setStatusMessage("");

    // 2. Validation: Ensure API URL exists
    if (!API_URL) {
      setStatusMessage("System Error: API Configuration missing. Contact support.");
      console.error("Fatal Error: VITE_BACKEND_URL is not defined.");
      setIsLoading(false);
      return;
    }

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

      const uploadEndpoint = `${API_URL}/upload/image`;
      console.log("Attempting to fetch:", uploadEndpoint);

      const imageRes = await fetch(uploadEndpoint, {
        method: "POST",
        body: formData,
        headers: {
          Authorization: "Bearer " + localStorage.getItem("token"),
        },
      });

      // 3. Handle non-JSON responses or Network Errors explicitly
      if (!imageRes.ok) {
        let errorText = "Image upload failed.";
        try {
          const errData = await imageRes.json();
          errorText = errData.message || errorText;
        } catch (e) {
          errorText = `Server Error ${imageRes.status}`;
        }
        throw new Error(errorText);
      }

      const imageData = await imageRes.json();
      if (!imageData.url) throw new Error("Image upload failed: No URL returned");

      // Step B: Submit Verification
      setStatusMessage("Submitting verification...");
      const verifyEndpoint = role === "musician" ? "/verify/musician" : "/verify/creator";
      const submitUrl = `${API_URL}${verifyEndpoint}`;
      
      console.log("Submitting to:", submitUrl);

      const res = await fetch(submitUrl, {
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
          music_link: musicLink,
          profile_image_url: imageData.url,
          id_document_url: imageData.url,
          payment_method: { type: "stripe", token: localStorage.getItem("paymentToken") || null },
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setStatusMessage("Verification submitted successfully! Await admin review.");
      } else {
        setStatusMessage(data.error || "Submission failed.");
      }
    } catch (err) {
      // 4. Catch DOMException or Network Errors
      console.error("Detailed Error:", err);
      
      if (err.name === 'TypeError' || err.name === 'DOMException') {
        setStatusMessage("Network Error: Could not connect to server. Check your internet or ensure the backend URL is correct.");
      } else {
        setStatusMessage(`Error: ${err.message}`);
      }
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
          {/* Inputs simplified for brevity - ensure these match your previous structure */}
          <div>
            <label className="block font-semibold">Full Name</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full border rounded p-2" required disabled={isLoading} />
          </div>

          <div>
            <label className="block font-semibold">Passport / ID Number</label>
            <input type="text" value={passportId} onChange={(e) => setPassportId(e.target.value)} className="w-full border rounded p-2" required disabled={isLoading} />
          </div>

          <div>
            <label className="block font-semibold">Home Address</label>
            <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={3} className="w-full border rounded p-2" required disabled={isLoading} />
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
              <label className="block font-semibold">City</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full border rounded p-2" disabled={isLoading} />
            </div>
            <div>
              <label className="block font-semibold">Postal Code</label>
              <input type="text" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="w-full border rounded p-2" disabled={isLoading} />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold">Age</label>
              <input type="number" value={age} onChange={(e) => setAge(e.target.value)} className="w-full border rounded p-2" required disabled={isLoading} />
            </div>
            <div>
              <label className="block font-semibold">Date of Birth</label>
              <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full border rounded p-2" required disabled={isLoading} />
            </div>
          </div>

          <div>
            <label className="block font-semibold">Bio</label>
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} className="w-full border rounded p-2" required disabled={isLoading} />
          </div>

          {role === "musician" && (
            <div>
              <label className="block font-semibold">Music Link</label>
              <input type="text" value={musicLink} onChange={(e) => setMusicLink(e.target.value)} className="w-full border rounded p-2" disabled={isLoading} />
            </div>
          )}

          <div>
            <label className="block font-semibold">Profile Image</label>
            <input type="file" onChange={(e) => setImageFile(e.target.files[0])} className="w-full" accept="image/*" required disabled={isLoading} />
          </div>

          <button type="submit" className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 mt-4 disabled:bg-blue-300" disabled={isLoading}>
            {isLoading ? "Processing..." : "Apply Now"}
          </button>
        </form>

        {statusMessage && (
          <p className={`mt-4 text-center p-2 rounded ${statusMessage.includes("Error") || statusMessage.includes("failed") ? "text-red-500 bg-red-50" : "text-green-600 bg-green-50"}`}>
            {statusMessage}
          </p>
        )}
      </div>
    </div>
  );
}
