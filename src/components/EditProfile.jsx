import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  X,
  Save,
  MapPin,
  Link as LinkIcon,
  Loader2,
  Image as ImageIcon,
  AtSign,
  Instagram,
  Youtube,
  Eye,
  CheckCircle2,
} from "lucide-react";
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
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
  const [activeTab, setActiveTab] = useState("edit");
  const profilePicRef = useRef(null);
  const coverPhotoRef = useRef(null);
  useEffect(() => {
    if (!isOpen) return;
    setFormData({
      displayName: profile?.displayName || profile?.display_name || "",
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
    setActiveTab("edit");
    if (profilePicRef.current) profilePicRef.current.value = "";
    if (coverPhotoRef.current) coverPhotoRef.current.value = "";
  }, [profile, isOpen]);
  useEffect(() => {
    return () => {
      if (profilePreview) URL.revokeObjectURL(profilePreview);
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [profilePreview, coverPreview]);
  if (!isOpen) return null;
  const isUploading =
    saving || uploadingProfilePic || uploadingCoverPhoto;
  const username = profile?.username || "username";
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
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };
  const validateImage = (file) => {
    if (!file) return "Please select an image.";
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return "Please select a JPG, PNG, WEBP, or GIF image.";
    }
    if (file.size > MAX_IMAGE_SIZE) {
      return "Image must be smaller than 10 MB.";
    }
    return null;
  };
  const handleImageSelection = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationError = validateImage(file);
    if (validationError) {
      setError(validationError);
      e.target.value = "";
      return;
    }
    setError("");
    const previewUrl = URL.createObjectURL(file);
    if (type === "profile") {
      setSelectedProfileFile(file);
      setProfilePreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return previewUrl;
      });
    } else {
      setSelectedCoverFile(file);
      setCoverPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return previewUrl;
      });
    }
  };
  const removeImage = (type) => {
    if (type === "profile") {
      setSelectedProfileFile(null);
      setProfilePreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return null;
      });
      if (profilePicRef.current) profilePicRef.current.value = "";
    } else {
      setSelectedCoverFile(null);
      setCoverPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return null;
      });
      if (coverPhotoRef.current) coverPhotoRef.current.value = "";
    }
  };
  const validateWebsite = (value) => {
    if (!value.trim()) return null;
    try {
      const url = new URL(
        /^https?:\/\//i.test(value.trim())
          ? value.trim()
          : `https://${value.trim()}`
      );
      if (!["http:", "https:"].includes(url.protocol)) {
        return "Only HTTP and HTTPS links are allowed.";
      }
    } catch {
      return "Please enter a valid website URL.";
    }
    return null;
  };
  const handleSave = async () => {
    if (isUploading) return;
    setError("");
    const displayName = formData.displayName.trim();
    if (!displayName) {
      setError("Display name is required.");
      return;
    }
    if (displayName.length > 100) {
      setError("Display name must be 100 characters or less.");
      return;
    }
    if (formData.bio.length > 500) {
      setError("Bio must be 500 characters or less.");
      return;
    }
    if (formData.location.length > 100) {
      setError("Location must be 100 characters or less.");
      return;
    }
    const websiteError = validateWebsite(formData.website);
    if (websiteError) {
      setError(websiteError);
      return;
    }
    setSaving(true);
    try {
      let website = formData.website.trim();
      if (website && !/^https?:\/\//i.test(website)) {
        website = `https://${website}`;
      }
      await onSave({
        displayName,
        bio: formData.bio.trim(),
        location: formData.location.trim(),
        website,
      });
      if (selectedProfileFile) {
        await onUploadProfilePic(selectedProfileFile);
      }
      if (selectedCoverFile) {
        await onUploadCoverPhoto(selectedCoverFile);
      }
      onClose();
    } catch (err) {
      console.error("Failed to save profile:", err);
      setError(
        err?.response?.data?.error ||
        err?.message ||
        "Failed to save profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };
  const inputClass =
    "w-full bg-[#181818] border border-[#303030] rounded-xl px-4 py-3 text-white placeholder:text-gray-500 outline-none focus:border-[#fe2c55] focus:ring-1 focus:ring-[#fe2c55] transition";
  const labelClass =
    "block text-sm font-semibold text-gray-300 mb-2";
  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center md:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isUploading) onClose();
      }}
    >
      <div className="relative w-full h-full md:h-auto md:max-h-[92vh] md:max-w-2xl bg-[#101010] text-white md:rounded-2xl shadow-2xl overflow-y-auto border border-[#292929]">
        {/* HEADER */}
        <div className="sticky top-0 z-20 bg-[#101010]/95 backdrop-blur-md border-b border-[#292929] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              disabled={isUploading}
              className="p-2 rounded-full hover:bg-white/10"
              aria-label="Close"
            >
              <X size={21} />
            </button>
            <div>
              <h2 className="font-bold text-lg">Edit profile</h2>
              <p className="text-xs text-gray-500">
                Make your MintZa profile yours
              </p>
            </div>
          </div>
          <button
            onClick={handleSave}
            disabled={isUploading}
            className="bg-[#fe2c55] hover:bg-[#e9234b] disabled:opacity-50 rounded-full px-5 py-2.5 text-sm font-bold flex items-center gap-2 transition"
          >
            {isUploading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {isUploading ? "Saving..." : "Save"}
          </button>
        </div>
        {/* TABS */}
        <div className="flex border-b border-[#292929] px-5">
          <button
            onClick={() => setActiveTab("edit")}
            className={`flex-1 py-4 text-sm font-semibold border-b-2 ${
              activeTab === "edit"
                ? "border-[#fe2c55] text-white"
                : "border-transparent text-gray-500"
            }`}
          >
            Edit profile
          </button>
          <button
            onClick={() => setActiveTab("preview")}
            className={`flex-1 py-4 text-sm font-semibold border-b-2 flex items-center justify-center gap-2 ${
              activeTab === "preview"
                ? "border-[#fe2c55] text-white"
                : "border-transparent text-gray-500"
            }`}
          >
            <Eye size={16} />
            Preview
          </button>
        </div>
        {/* ERROR */}
        {error && (
          <div className="mx-5 mt-5 p-3 rounded-xl bg-red-950/60 border border-red-800 text-red-300 text-sm">
            {error}
          </div>
        )}
        {activeTab === "edit" ? (
          <div className="p-5 space-y-7">
            {/* COVER */}
            <section>
              <div className="flex justify-between items-center mb-3">
                <div>
                  <h3 className="font-bold">Cover photo</h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Add a banner that represents you.
                  </p>
                </div>
                {selectedCoverFile && (
                  <button
                    onClick={() => removeImage("cover")}
                    disabled={isUploading}
                    className="text-red-400 text-xs font-semibold"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="relative h-36 sm:h-48 rounded-xl overflow-hidden bg-[#242424] group">
                <img
                  src={currentCoverImage}
                  alt="Profile cover"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/35" />
                <label className="absolute inset-0 flex items-center justify-center cursor-pointer">
                  <span className="bg-black/65 hover:bg-black/85 rounded-full px-5 py-3 flex items-center gap-2 text-sm font-bold">
                    {uploadingCoverPhoto ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Camera size={17} />
                    )}
                    Change cover
                  </span>
                  <input
                    ref={coverPhotoRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    disabled={isUploading}
                    onChange={(e) => handleImageSelection(e, "cover")}
                  />
                </label>
              </div>
            </section>
            {/* PROFILE PHOTO */}
            <section className="flex items-center gap-5">
              <div className="relative">
                <div className="w-24 h-24 rounded-full p-[3px] bg-gradient-to-tr from-[#fe2c55] to-[#25f4ee]">
                  <img
                    src={currentProfileImage}
                    alt="Profile"
                    className="w-full h-full object-cover rounded-full border-4 border-[#101010]"
                  />
                </div>
                <label className="absolute bottom-0 right-0 bg-[#fe2c55] hover:bg-[#e9234b] rounded-full p-2.5 cursor-pointer border-4 border-[#101010]">
                  {uploadingProfilePic ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Camera size={15} />
                  )}
                  <input
                    ref={profilePicRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    disabled={isUploading}
                    onChange={(e) => handleImageSelection(e, "profile")}
                  />
                </label>
              </div>
              <div>
                <h3 className="font-bold text-base">Profile photo</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Let people recognise you.
                </p>
                {selectedProfileFile && (
                  <button
                    onClick={() => removeImage("profile")}
                    disabled={isUploading}
                    className="text-red-400 text-xs mt-2 font-semibold"
                  >
                    Remove selection
                  </button>
                )}
              </div>
            </section>
            <div className="h-px bg-[#292929]" />
            {/* NAME */}
            <section>
              <div className="flex justify-between mb-2">
                <label className={labelClass}>Display name</label>
                <span className="text-xs text-gray-500">
                  {formData.displayName.length}/100
                </span>
              </div>
              <input
                name="displayName"
                value={formData.displayName}
                onChange={handleChange}
                maxLength={100}
                disabled={isUploading}
                placeholder="Your display name"
                className={inputClass}
              />
            </section>
            {/* USERNAME */}
            <section>
              <label className={labelClass}>Username</label>
              <div className="relative">
                <AtSign
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                />
                <input
                  value={username}
                  readOnly
                  className={`${inputClass} pl-11 opacity-70 cursor-not-allowed`}
                />
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Username changes can be managed separately.
              </p>
            </section>
            {/* BIO */}
            <section>
              <div className="flex justify-between mb-2">
                <label className={labelClass}>Bio</label>
                <span className={`text-xs ${
                  formData.bio.length > 450
                    ? "text-[#fe2c55]"
                    : "text-gray-500"
                }`}>
                  {formData.bio.length}/500
                </span>
              </div>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                maxLength={500}
                rows={4}
                disabled={isUploading}
                placeholder="Tell your story. What are you into?"
                className={`${inputClass} resize-none`}
              />
            </section>
            {/* LOCATION */}
            <section>
              <label className={labelClass}>Location</label>
              <div className="relative">
                <MapPin
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                />
                <input
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  maxLength={100}
                  disabled={isUploading}
                  placeholder="Where are you based?"
                  className={`${inputClass} pl-11`}
                />
              </div>
            </section>
            {/* WEBSITE */}
            <section>
              <label className={labelClass}>Website</label>
              <div className="relative">
                <LinkIcon
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                />
                <input
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  maxLength={500}
                  disabled={isUploading}
                  placeholder="https://yourwebsite.com"
                  className={`${inputClass} pl-11`}
                />
              </div>
            </section>
            {/* IMAGE NOTICE */}
            {(selectedProfileFile || selectedCoverFile) && (
              <div className="flex gap-3 p-4 bg-[#191919] rounded-xl border border-[#303030]">
                <ImageIcon className="text-[#25f4ee] shrink-0" size={20} />
                <div>
                  <p className="text-sm font-bold">
                    Images ready to upload
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Your images will be uploaded when you save your profile.
                  </p>
                </div>
              </div>
            )}
            <p className="text-xs text-gray-500 text-center">
              JPG, PNG, WEBP or GIF · Maximum 10 MB per image.
            </p>
          </div>
        ) : (
          /* LIVE PREVIEW */
          <div className="p-5">
            <div className="rounded-2xl overflow-hidden border border-[#303030] bg-[#181818]">
              <div className="h-36 bg-[#292929]">
                <img
                  src={currentCoverImage}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="px-5 pb-6">
                <div className="flex justify-between items-end -mt-12">
                  <img
                    src={currentProfileImage}
                    alt="Avatar preview"
                    className="w-24 h-24 rounded-full object-cover border-4 border-[#181818]"
                  />
                  <span className="text-xs bg-[#fe2c55] px-4 py-2 rounded-full font-bold">
                    Preview
                  </span>
                </div>
                <h2 className="font-bold text-xl mt-4">
                  {formData.displayName || "Your name"}
                </h2>
                <p className="text-sm text-gray-400">
                  @{username}
                </p>
                <div className="flex gap-5 mt-4 text-sm">
                  <span><strong>0</strong> Following</span>
                  <span><strong>0</strong> Followers</span>
                  <span><strong>0</strong> Likes</span>
                </div>
                <p className="text-sm mt-5 whitespace-pre-wrap">
                  {formData.bio || "Your bio will appear here."}
                </p>
                {formData.location && (
                  <p className="text-xs text-gray-400 mt-3 flex items-center gap-2">
                    <MapPin size={14} />
                    {formData.location}
                  </p>
                )}
                {formData.website && (
                  <p className="text-sm text-[#25f4ee] mt-3 flex items-center gap-2 break-all">
                    <LinkIcon size={14} />
                    {formData.website}
                  </p>
                )}
              </div>
            </div>
            <p className="text-xs text-gray-500 text-center mt-4">
              This is a preview of your profile, not a public profile update.
            </p>
          </div>
        )}
        {/* FOOTER */}
        <div className="sticky bottom-0 bg-[#101010]/95 backdrop-blur-md border-t border-[#292929] p-4 flex items-center justify-between gap-3">
          <div className="text-xs text-gray-500 flex items-center gap-2">
            <CheckCircle2 size={15} className="text-[#25f4ee]" />
            Your profile, your identity.
          </div>
          <button
            onClick={handleSave}
            disabled={isUploading}
            className="bg-[#fe2c55] hover:bg-[#e9234b] disabled:opacity-50 rounded-full px-6 py-3 font-bold text-sm flex items-center gap-2"
          >
            {isUploading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {isUploading ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
