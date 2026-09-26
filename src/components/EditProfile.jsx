import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  X,
  Save,
  MapPin,
  Link as LinkIcon,
  Loader2,
  Image as ImageIcon,
} from "lucide-react";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

export default function EditProfile({
  isOpen,
  onClose,
  profile,
  onSave,
  onUploadProfilePic,
  onUploadCoverPhoto,
  uploadingProfilePic = false,
  uploadingCoverPhoto = false,
}) {
  const [formData, setFormData] = useState({
    displayName: "",
    bio: "",
    location: "",
    website: "",
  });

  const [profilePreview, setProfilePreview] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);

  const [selectedProfileFile, setSelectedProfileFile] = useState(null);
  const [selectedCoverFile, setSelectedCoverFile] = useState(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const profilePicRef = useRef(null);
  const coverPhotoRef = useRef(null);

  // ------------------------------------------------------------
  // Reset form whenever profile/modal changes
  // ------------------------------------------------------------

  useEffect(() => {
    if (!isOpen) return;

    setFormData({
      displayName: profile?.displayName || "",
      bio: profile?.bio || "",
      location: profile?.location || "",
      website: profile?.website || "",
    });

    setProfilePreview(null);
    setCoverPreview(null);

    setSelectedProfileFile(null);
    setSelectedCoverFile(null);

    setError("");
    setSaving(false);

    if (profilePicRef.current) {
      profilePicRef.current.value = "";
    }

    if (coverPhotoRef.current) {
      coverPhotoRef.current.value = "";
    }
  }, [profile, isOpen]);

  // ------------------------------------------------------------
  // Cleanup preview URLs
  // ------------------------------------------------------------

  useEffect(() => {
    return () => {
      if (profilePreview) {
        URL.revokeObjectURL(profilePreview);
      }

      if (coverPreview) {
        URL.revokeObjectURL(coverPreview);
      }
    };
  }, [profilePreview, coverPreview]);

  // ------------------------------------------------------------
  // Input change
  // ------------------------------------------------------------

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (error) {
      setError("");
    }
  };

  // ------------------------------------------------------------
  // Validate image
  // ------------------------------------------------------------

  const validateImage = (file) => {
    if (!file) {
      return "Please select an image.";
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return "Please select a JPG, PNG, WEBP, or GIF image.";
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return "Image must be smaller than 10 MB.";
    }

    return null;
  };

  // ------------------------------------------------------------
  // Profile image selection
  // ------------------------------------------------------------

  const handleProfileChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const validationError = validateImage(file);

    if (validationError) {
      setError(validationError);

      if (profilePicRef.current) {
        profilePicRef.current.value = "";
      }

      return;
    }

    setError("");

    setSelectedProfileFile(file);

    const previewUrl = URL.createObjectURL(file);

    setProfilePreview((oldPreview) => {
      if (oldPreview) {
        URL.revokeObjectURL(oldPreview);
      }

      return previewUrl;
    });
  };

  // ------------------------------------------------------------
  // Cover image selection
  // ------------------------------------------------------------

  const handleCoverChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const validationError = validateImage(file);

    if (validationError) {
      setError(validationError);

      if (coverPhotoRef.current) {
        coverPhotoRef.current.value = "";
      }

      return;
    }

    setError("");

    setSelectedCoverFile(file);

    const previewUrl = URL.createObjectURL(file);

    setCoverPreview((oldPreview) => {
      if (oldPreview) {
        URL.revokeObjectURL(oldPreview);
      }

      return previewUrl;
    });
  };

  // ------------------------------------------------------------
  // Remove selected profile image
  // ------------------------------------------------------------

  const removeProfileSelection = () => {
    setSelectedProfileFile(null);

    setProfilePreview((oldPreview) => {
      if (oldPreview) {
        URL.revokeObjectURL(oldPreview);
      }

      return null;
    });

    if (profilePicRef.current) {
      profilePicRef.current.value = "";
    }
  };

  // ------------------------------------------------------------
  // Remove selected cover image
  // ------------------------------------------------------------

  const removeCoverSelection = () => {
    setSelectedCoverFile(null);

    setCoverPreview((oldPreview) => {
      if (oldPreview) {
        URL.revokeObjectURL(oldPreview);
      }

      return null;
    });

    if (coverPhotoRef.current) {
      coverPhotoRef.current.value = "";
    }
  };

  // ------------------------------------------------------------
  // Validate website
  // ------------------------------------------------------------

  const validateWebsite = (value) => {
    const trimmed = value.trim();

    if (!trimmed) {
      return null;
    }

    let url;

    try {
      url = new URL(
        /^https?:\/\//i.test(trimmed)
          ? trimmed
          : `https://${trimmed}`
      );
    } catch {
      return "Please enter a valid website URL.";
    }

    if (!["http:", "https:"].includes(url.protocol)) {
      return "Only HTTP and HTTPS links are allowed.";
    }

    return null;
  };

  // ------------------------------------------------------------
  // Save
  // ------------------------------------------------------------

  const handleSave = async () => {
    if (saving || uploadingProfilePic || uploadingCoverPhoto) {
      return;
    }

    setError("");

    // Display name validation
    const displayName = formData.displayName.trim();

    if (!displayName) {
      setError("Display name is required.");
      return;
    }

    if (displayName.length > 100) {
      setError("Display name must be 100 characters or less.");
      return;
    }

    // Bio validation
    if (formData.bio.length > 500) {
      setError("Bio must be 500 characters or less.");
      return;
    }

    // Location validation
    if (formData.location.length > 100) {
      setError("Location must be 100 characters or less.");
      return;
    }

    // Website validation
    const websiteError = validateWebsite(formData.website);

    if (websiteError) {
      setError(websiteError);
      return;
    }

    setSaving(true);

    try {
      // Normalize website before sending
      let website = formData.website.trim();

      if (website && !/^https?:\/\//i.test(website)) {
        website = `https://${website}`;
      }

      const dataToSave = {
        displayName,
        bio: formData.bio.trim(),
        location: formData.location.trim(),
        website,
      };

      // --------------------------------------------------------
      // 1. Save text fields
      // --------------------------------------------------------

      await onSave(dataToSave);

      // --------------------------------------------------------
      // 2. Upload profile picture
      // --------------------------------------------------------

      if (selectedProfileFile) {
        await onUploadProfilePic(selectedProfileFile);
      }

      // --------------------------------------------------------
      // 3. Upload cover photo
      // --------------------------------------------------------

      if (selectedCoverFile) {
        await onUploadCoverPhoto(selectedCoverFile);
      }

      // --------------------------------------------------------
      // 4. Close
      // --------------------------------------------------------

      onClose();
    } catch (err) {
      console.error("Failed to save profile:", err);

      const serverError =
        err?.response?.data?.error ||
        err?.message ||
        "Failed to save profile. Please try again.";

      setError(serverError);
    } finally {
      setSaving(false);
    }
  };

  // ------------------------------------------------------------
  // Don't render when closed
  // ------------------------------------------------------------

  if (!isOpen) {
    return null;
  }

  const isUploading =
    saving ||
    uploadingProfilePic ||
    uploadingCoverPhoto;

  const currentProfileImage =
    profilePreview ||
    profile?.profilePicture ||
    profile?.profile_url ||
    profile?.profileUrl ||
    "/default-avatar.png";

  const currentCoverImage =
    coverPreview ||
    profile?.coverPhoto ||
    profile?.cover_url ||
    profile?.coverUrl ||
    "/default-cover.jpg";

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 overflow-y-auto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isUploading) {
          onClose();
        }
      }}
    >
      <div className="bg-gray-900 text-white rounded-xl w-full max-w-lg my-8 shadow-2xl overflow-hidden">

        {/* ======================================================
            HEADER
        ====================================================== */}

        <div className="flex justify-between items-center p-4 border-b border-gray-800">
          <h2 className="text-xl font-bold">
            Edit Profile
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            className="p-2 hover:bg-gray-800 rounded-full disabled:opacity-50"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ======================================================
            BODY
        ====================================================== */}

        <div className="p-6 space-y-6">

          {/* ==================================================
              ERROR
          ================================================== */}

          {error && (
            <div className="bg-red-950/60 border border-red-800 text-red-300 rounded-lg px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {/* ==================================================
              COVER PHOTO
          ================================================== */}

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-400">
                Cover Photo
              </label>

              {selectedCoverFile && (
                <button
                  type="button"
                  onClick={removeCoverSelection}
                  disabled={isUploading}
                  className="text-xs text-red-400 hover:text-red-300"
                >
                  Remove
                </button>
              )}
            </div>

            <div className="relative w-full h-32 md:h-48 bg-gray-800 rounded-xl overflow-hidden group">

              <img
                src={currentCoverImage}
                alt="Cover"
                className="w-full h-full object-cover"
              />

              {/* Dark overlay */}
              <div className="absolute inset-0 bg-black/30" />

              {/* Upload button */}
              <label
                htmlFor="cover-upload"
                className={`absolute inset-0 flex items-center justify-center ${
                  isUploading
                    ? "cursor-not-allowed"
                    : "cursor-pointer"
                }`}
              >
                <div className="bg-white text-black px-4 py-2 rounded-full flex items-center gap-2 font-medium shadow-lg hover:bg-gray-100 transition">
                  {uploadingCoverPhoto ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Camera className="w-4 h-4" />
                      {selectedCoverFile
                        ? "Change Cover"
                        : "Edit Cover"}
                    </>
                  )}
                </div>
              </label>

              <input
                ref={coverPhotoRef}
                id="cover-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                disabled={isUploading}
                onChange={handleCoverChange}
              />
            </div>

            <p className="text-xs text-gray-500 mt-2">
              JPG, PNG, WEBP or GIF · Max 10 MB
            </p>
          </div>

          {/* ==================================================
              PROFILE PICTURE
          ================================================== */}

          <div className="relative flex items-end -mt-14 md:-mt-16 pl-4">

            <div className="relative w-28 h-28 md:w-32 md:h-32">

              <div className="w-full h-full rounded-full p-1 bg-gray-900">
                <img
                  src={currentProfileImage}
                  alt="Profile"
                  className="w-full h-full rounded-full object-cover border-2 border-gray-700"
                />
              </div>

              {/* Camera button */}
              <label
                htmlFor="profile-upload"
                className={`absolute bottom-1 right-1 bg-blue-600 hover:bg-blue-700 text-white p-2.5 rounded-full cursor-pointer shadow-lg transition-transform hover:scale-105 ${
                  isUploading
                    ? "pointer-events-none opacity-60"
                    : ""
                }`}
              >
                {uploadingProfilePic ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </label>

              <input
                ref={profilePicRef}
                id="profile-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                disabled={isUploading}
                onChange={handleProfileChange}
              />

              {selectedProfileFile && (
                <button
                  type="button"
                  onClick={removeProfileSelection}
                  disabled={isUploading}
                  className="absolute -top-1 -right-1 bg-red-600 hover:bg-red-700 text-white rounded-full p-1 shadow-lg"
                  aria-label="Remove selected profile picture"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* ==================================================
              IMAGE STATUS
          ================================================== */}

          {(selectedProfileFile || selectedCoverFile) && (
            <div className="bg-gray-800 rounded-lg p-3 flex items-start gap-3">
              <ImageIcon className="w-5 h-5 text-blue-400 mt-0.5" />

              <div className="text-sm">
                <p className="font-medium">
                  New image selected
                </p>

                <p className="text-gray-400 text-xs mt-1">
                  Images will be checked by the server before
                  being published.
                </p>
              </div>
            </div>
          )}

          {/* ==================================================
              NAME
          ================================================== */}

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-gray-400">
                Name
              </label>

              <span className="text-xs text-gray-500">
                {formData.displayName.length}/100
              </span>
            </div>

            <input
              type="text"
              name="displayName"
              value={formData.displayName}
              onChange={handleChange}
              maxLength={100}
              disabled={isUploading}
              placeholder="Your name"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
            />
          </div>

          {/* ==================================================
              BIO
          ================================================== */}

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-gray-400">
                Bio
              </label>

              <span className="text-xs text-gray-500">
                {formData.bio.length}/500
              </span>
            </div>

            <textarea
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              rows={4}
              maxLength={500}
              disabled={isUploading}
              placeholder="Tell people a little about yourself..."
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none disabled:opacity-50"
            />
          </div>

          {/* ==================================================
              LOCATION
          ================================================== */}

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">
              <span className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Location
              </span>
            </label>

            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              maxLength={100}
              disabled={isUploading}
              placeholder="Where are you based?"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
            />
          </div>

          {/* ==================================================
              WEBSITE
          ================================================== */}

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-gray-400">
                <span className="flex items-center gap-2">
                  <LinkIcon className="w-4 h-4" />
                  Website
                </span>
              </label>

              <span className="text-xs text-gray-500">
                Optional
              </span>
            </div>

            <input
              type="url"
              name="website"
              value={formData.website}
              onChange={handleChange}
              maxLength={500}
              disabled={isUploading}
              placeholder="https://example.com"
              autoComplete="url"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
            />

            <p className="text-xs text-gray-500 mt-2">
              Links are checked by the server before being
              displayed publicly.
            </p>
          </div>
        </div>

        {/* ======================================================
            FOOTER
        ====================================================== */}

        <div className="p-4 border-t border-gray-800 flex justify-end gap-3">

          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            className="px-6 py-2.5 rounded-lg hover:bg-gray-800 transition-colors font-medium disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isUploading}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-900 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-lg flex items-center gap-2 transition-colors font-medium min-w-[110px] justify-center"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
