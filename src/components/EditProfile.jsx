import React, { useState, useEffect, useRef } from "react";
import { Camera, X, EyeOff, Save, MapPin, Link as LinkIcon } from "lucide-react";

export default function EditProfile({
  isOpen,
  onClose,
  profile,
  onSave,
  onUploadProfilePic,
  onUploadCoverPhoto,
  uploadingProfilePic,
  uploadingCoverPhoto,
}) {
  const [formData, setFormData] = useState({
    displayName: "",
    bio: "",
    location: "",
    website: "",
  });

  const profilePicRef = useRef(null);
  const coverPhotoRef = useRef(null);

  // Reset form data when profile changes or modal opens
  useEffect(() => {
    if (profile) {
      setFormData({
        displayName: profile.displayName || "",
        bio: profile.bio || "",
        location: profile.location || "",
        website: profile.website || "",
      });
    }
  }, [profile, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    // 1. Save text data
    await onSave(formData);
    
    // 2. Upload profile pic if selected
    if (profilePicRef.current?.files[0]) {
      await onUploadProfilePic(profilePicRef.current.files[0]);
    }

    // 3. Upload cover photo if selected
    if (coverPhotoRef.current?.files[0]) {
      await onUploadCoverPhoto(coverPhotoRef.current.files[0]);
    }

    // 4. Close modal
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-gray-900 rounded-lg w-full max-w-lg my-8">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-800">
          <h2 className="text-xl font-bold">Edit Profile</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-800 rounded-full">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Cover Photo Section */}
          <div className="relative w-full h-32 md:h-48 bg-gray-800 rounded-lg overflow-hidden group">
            <img
              src={profile.coverPhoto || "/default-cover.jpg"}
              alt="Cover"
              className="w-full h-full object-cover"
            />
            <label
              htmlFor="cover-upload"
              className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <div className="bg-white text-black px-4 py-2 rounded-full flex items-center gap-2 font-medium">
                <Camera className="w-4 h-4" />
                {uploadingCoverPhoto ? "Uploading..." : "Edit Cover"}
              </div>
            </label>
            <input
              ref={coverPhotoRef}
              id="cover-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={() => {}} // Handled via ref on save
            />
          </div>

          {/* Profile Picture Section */}
          <div className="relative flex justify-start -mt-12 md:-mt-16 pl-4">
            <div className="relative w-24 h-24 md:w-32 md:h-32">
              <div className="w-full h-full rounded-full p-1 bg-black">
                <img
                  src={profile.profilePicture || "/default-avatar.png"}
                  alt="Profile"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              <label
                htmlFor="profile-upload"
                className="absolute bottom-1 right-1 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full cursor-pointer shadow-lg transition-transform hover:scale-110"
              >
                <Camera className="w-4 h-4" />
              </label>
              <input
                ref={profilePicRef}
                id="profile-upload"
                type="file"
                accept="image/*"
                className="hidden"
              />
            </div>
          </div>

          {/* Text Inputs */}
          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Name</label>
              <input
                type="text"
                name="displayName"
                value={formData.displayName}
                onChange={handleChange}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Bio</label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows={3}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1 flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Location
                </label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1 flex items-center gap-2">
                  <LinkIcon className="w-4 h-4" />
                  Website
                </label>
                <input
                  type="text"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-lg hover:bg-gray-800 transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={uploadingProfilePic || uploadingCoverPhoto}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-900 text-white px-6 py-2 rounded-lg flex items-center gap-2 transition-colors font-medium"
          >
            <Save className="w-4 h-4" />
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
