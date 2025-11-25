// src/components/ProfileHeader.jsx
export default function ProfileHeader({ profile }) {
  return (
    <div className="relative">
      <img src={profile.coverPhoto} className="w-full h-48 object-cover" />
      <div className="absolute -bottom-12 left-5 flex items-center gap-4">
        <img src={profile.profilePic} className="w-24 h-24 rounded-full border-4 border-gray-900" />
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold">{profile.username}</h2>
            {profile.isVerified && (
              <svg width="20" height="20" fill="purple" viewBox="0 0 24 24">
                <path d="M12 2C10 6 6 10 2 12c4 2 8 6 10 10 2-4 6-8 10-10-4-2-8-6-10-10z" />
              </svg>
            )}
          </div>
          <p className="text-gray-400">{profile.bio}</p>
        </div>
      </div>
    </div>
  );
}
