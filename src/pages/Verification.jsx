import React, { useState } from "react";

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

  const API_URL =
    process.env.REACT_APP_BACKEND_URL ||
    "http://localhost:5000";

  const connectStripe = async () => {
    try {
      setStatusMessage("Creating Stripe account...");

      const res = await fetch(
        `${API_URL}/payments/connect/onboard`,
        {
          method: "POST",
          headers: {
            Authorization:
              "Bearer " + localStorage.getItem("token"),
          },
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || "Stripe onboarding failed"
        );
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error(err);
      setStatusMessage(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !fullName ||
      !passportId ||
      !address ||
      !bio ||
      !imageFile
    ) {
      setStatusMessage(
        "Please complete all required fields."
      );
      return;
    }

    try {
      setIsLoading(true);
      setStatusMessage("Uploading image...");

      const formData = new FormData();
      formData.append("file", imageFile);

      const imageRes = await fetch(
        `${API_URL}/upload/image`,
        {
          method: "POST",
          body: formData,
          headers: {
            Authorization:
              "Bearer " + localStorage.getItem("token"),
          },
        }
      );

      const imageData = await imageRes.json();

      if (!imageRes.ok) {
        throw new Error(
          imageData.message || "Image upload failed"
        );
      }

      setStatusMessage("Submitting application...");

      const endpoint =
        role === "musician"
          ? "/verify/musician"
          : "/verify/creator";

      const verifyRes = await fetch(
        `${API_URL}${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization:
              "Bearer " + localStorage.getItem("token"),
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
          }),
        }
      );

      const verifyData = await verifyRes.json();

      if (!verifyRes.ok) {
        throw new Error(
          verifyData.error || "Application failed"
        );
      }

      setStatusMessage(
        "Application submitted successfully."
      );

      // Automatically start Stripe onboarding
      await connectStripe();
    } catch (err) {
      console.error(err);
      setStatusMessage(
        err.message || "Unexpected error occurred."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: 900,
        margin: "40px auto",
        padding: 24,
        background: "#fff",
        borderRadius: 12,
      }}
    >
      <h1>Creator / Musician Verification</h1>

      <div style={{ marginBottom: 20 }}>
        <button
          type="button"
          onClick={() => setRole("creator")}
        >
          Content Creator
        </button>

        <button
          type="button"
          onClick={() => setRole("musician")}
          style={{ marginLeft: 10 }}
        >
          Musician
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div>
          <label>Full Name</label>
          <input
            value={fullName}
            onChange={(e) =>
              setFullName(e.target.value)
            }
            required
          />
        </div>

        <div>
          <label>Passport / ID Number</label>
          <input
            value={passportId}
            onChange={(e) =>
              setPassportId(e.target.value)
            }
            required
          />
        </div>

        <div>
          <label>Address</label>
          <textarea
            value={address}
            onChange={(e) =>
              setAddress(e.target.value)
            }
            required
          />
        </div>

        <div>
          <label>City</label>
          <input
            value={city}
            onChange={(e) =>
              setCity(e.target.value)
            }
          />
        </div>

        <div>
          <label>Postal Code</label>
          <input
            value={postalCode}
            onChange={(e) =>
              setPostalCode(e.target.value)
            }
          />
        </div>

        <div>
          <label>Age</label>
          <input
            type="number"
            value={age}
            onChange={(e) =>
              setAge(e.target.value)
            }
            required
          />
        </div>

        <div>
          <label>Date of Birth</label>
          <input
            type="date"
            value={dob}
            onChange={(e) =>
              setDob(e.target.value)
            }
            required
          />
        </div>

        <div>
          <label>Bio</label>
          <textarea
            value={bio}
            onChange={(e) =>
              setBio(e.target.value)
            }
            required
          />
        </div>

        {role === "musician" && (
          <div>
            <label>Music Link</label>
            <input
              value={musicLink}
              onChange={(e) =>
                setMusicLink(e.target.value)
              }
            />
          </div>
        )}

        <div>
          <label>Profile Image</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) =>
              setImageFile(e.target.files[0])
            }
            required
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          style={{
            marginTop: 20,
            padding: "10px 20px",
          }}
        >
          {isLoading
            ? "Processing..."
            : "Apply & Connect Stripe"}
        </button>
      </form>

      {statusMessage && (
        <div
          style={{
            marginTop: 20,
            padding: 12,
            background: "#f3f4f6",
            borderRadius: 8,
          }}
        >
          {statusMessage}
        </div>
      )}
    </div>
  );
}
