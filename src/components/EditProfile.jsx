import { useState } from "react";

export default function EditProfile({ user, onSave }) {
  const [bio, setBio] = useState(user.bio || "");
  const [profilePic, setProfilePic] = useState(null);
  const [coverPhoto, setCoverPhoto] = useState(null);

  const submit = () => {
    onSave({
      bio,
      profilePic,
      coverPhoto
    });
  };

  return (
    <div className="p-5 bg-gray-800 rounded-lg shadow-lg">
      <h2 className="text-xl font-bold mb-4">Edit Profile</h2>

      <label>Profile Picture</label>
      <input type="file" accept="image/*"
        onChange={(e) => setProfilePic(e.target.files[0])}
        className="w-full p-2 bg-gray-700 rounded mb-4"
      />

      <label>Cover Photo</label>
      <input type="file" accept="image/*"
        onChange={(e) => setCoverPhoto(e.target.files[0])}
        className="w-full p-2 bg-gray-700 rounded mb-4"
      />

      <label>Bio</label>
      <textarea
        className="w-full p-3 bg-gray-700 rounded mb-4"
        value={bio}
        onChange={(e) => setBio(e.target.value)}
      />

      <button
        className="w-full p-3 bg-yellow-500 text-black rounded"
        onClick={submit}
      >
        Save
      </button>
    </div>
  );
}
