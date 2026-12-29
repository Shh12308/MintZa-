
import React, { useState } from "react";
import { BACKEND } from "../utils/api";
import "./Verification.css";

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

  const API_URL = BACKEND.replace(/\/$/, "");

  const getToken = () => localStorage.getItem("mintza_token");

  const connectStripe = async () => {
    setStatusMessage("Creating Stripe account...");

    const token = getToken();

    const res = await fetch(
      `${API_URL}/payments/connect/onboard`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Stripe onboarding failed.");
    }

    if (data.url) {
      window.location.href = data.url;
    } else {
      setStatusMessage(
        "Application submitted. Stripe onboarding URL was not returned."
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!getToken()) {
      setStatusMessage("Please sign in before applying.");
      return;
    }

    if (!imageFile) {
      setStatusMessage("Please select a profile image.");
      return;
    }

    if (Number(age) < 18) {
      setStatusMessage("You must be at least 18 to apply.");
      return;
    }

    try {
      setIsLoading(true);
      setStatusMessage("Uploading profile image...");

      const token = getToken();

      const formData = new FormData();
      formData.append("file", imageFile);

      const imageRes = await fetch(`${API_URL}/upload/image`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const imageData = await imageRes.json();

      if (!imageRes.ok) {
        throw new Error(
          imageData.message || "Profile image upload failed."
        );
      }

      if (!imageData.url) {
        throw new Error("Image upload did not return an image URL.");
      }

      setStatusMessage("Submitting verification application...");

      const endpoint =
        role === "musician"
          ? "/verify/musician"
          : "/verify/creator";

      const verifyRes = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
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
          music_link: role === "musician" ? musicLink : "",
          profile_image_url: imageData.url,
        }),
      });

      const verifyData = await verifyRes.json();

      if (!verifyRes.ok) {
        throw new Error(
          verifyData.error || "Verification application failed."
        );
      }

      setStatusMessage(
        "Application submitted successfully. Connecting Stripe..."
      );

      await connectStripe();
    } catch (err) {
      console.error("[VERIFICATION] Error:", err);

      setStatusMessage(
        err.message || "An unexpected error occurred."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="mintza-verification-page">
      <section className="mintza-verification-card">
        <div className="mintza-verification-heading">
          <span className="mintza-verification-label">
            MINTZA CREATOR PROGRAM
          </span>

          <h1>Creator Verification</h1>

          <p>
            Apply to become a verified content creator or musician
            on MintZa.
          </p>
        </div>

        <div className="mintza-verification-role">
          <button
            type="button"
            className={role === "creator" ? "active" : ""}
            onClick={() => setRole("creator")}
            disabled={isLoading}
          >
            Content Creator
          </button>

          <button
            type="button"
            className={role === "musician" ? "active" : ""}
            onClick={() => setRole("musician")}
            disabled={isLoading}
          >
            Musician
          </button>
        </div>

        <form
          className="mintza-verification-form"
          onSubmit={handleSubmit}
        >
          <div className="mintza-verification-section">
            <h2>Personal information</h2>

            <div className="mintza-verification-field">
              <label htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoComplete="name"
                placeholder="Enter your full legal name"
              />
            </div>

            <div className="mintza-verification-field">
              <label htmlFor="passportId">Passport / ID number</label>
              <input
                id="passportId"
                value={passportId}
                onChange={(e) => setPassportId(e.target.value)}
                required
                autoComplete="off"
                placeholder="Enter your ID number"
              />
            </div>

            <div className="mintza-verification-field">
              <label htmlFor="dob">Date of birth</label>
              <input
                id="dob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                required
              />
            </div>

            <div className="mintza-verification-field">
              <label htmlFor="age">Age</label>
              <input
                id="age"
                type="number"
                min="18"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                required
                placeholder="Your age"
              />
            </div>
          </div>

          <div className="mintza-verification-section">
            <h2>Address</h2>

            <div className="mintza-verification-field">
              <label htmlFor="address">Street address</label>
              <textarea
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                rows={3}
                placeholder="Enter your address"
              />
            </div>

            <div className="mintza-verification-grid">
              <div className="mintza-verification-field">
                <label htmlFor="city">City</label>
                <input
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                />
              </div>

              <div className="mintza-verification-field">
                <label htmlFor="postalCode">Postal code</label>
                <input
                  id="postalCode"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="Postal code"
                />
              </div>
            </div>
          </div>

          <div className="mintza-verification-section">
            <h2>Professional information</h2>

            <div className="mintza-verification-field">
              <label htmlFor="bio">About you</label>
              <textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                required
                rows={4}
                placeholder="Tell us about your work and experience"
              />
            </div>

            {role === "musician" && (
              <div className="mintza-verification-field">
                <label htmlFor="musicLink">Music link</label>
                <input
                  id="musicLink"
                  type="url"
                  value={musicLink}
                  onChange={(e) => setMusicLink(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            )}

            <div className="mintza-verification-field">
              <label htmlFor="imageFile">Profile image</label>

              <input
                id="imageFile"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) =>
                  setImageFile(e.target.files?.[0] || null)
                }
                required
              />

              <small>
                Upload a clear profile photograph.
              </small>
            </div>
          </div>

          <button
            type="submit"
            className="mintza-verification-submit"
            disabled={isLoading}
          >
            {isLoading
              ? "Processing..."
              : "Apply & Connect Stripe"}
          </button>
        </form>

        {statusMessage && (
          <div
            className="mintza-verification-status"
            role="status"
          >
            {statusMessage}
          </div>
        )}
      </section>
    </main>
  );
}
