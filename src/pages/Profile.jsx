import { useEffect, useState, useContext } from "react";
import { useParams } from "react-router-dom";
import { UserContext } from "../context/UserContext";

export default function ProfilePage() {
  const { username } = useParams();
  const { currentUser, accounts, switchAccount, addAccount } = useContext(UserContext);

  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [showFollowingModal, setShowFollowingModal] = useState(false);

  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState("videos");
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);

  const [videos, setVideos] = useState([]);
  const [shorts, setShorts] = useState([]);
  const [music, setMusic] = useState([]);

  const [recommendedUsers, setRecommendedUsers] = useState([]);

  useEffect(() => {
    const fetchProfile = async () => {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${username}`);
      const data = await res.json();
      setProfile(data.user);
      setVideos(data.videos || []);
      setShorts(data.shorts || []);
      setMusic(data.music || []);
      setFollowers(data.followers || []);
      setFollowing(data.following || []);
    };
    fetchProfile();

    const fetchRecommended = async () => {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/recommended`);
      const data = await res.json();
      setRecommendedUsers(data.users);
    };
    fetchRecommended();
  }, [username]);

  if (!profile) return <p className="text-center mt-10">Loading...</p>;

  return (
    <div className="min-h-screen bg-black text-white">
      {/* COVER PHOTO */}
      <div
        className="w-full h-48 bg-cover bg-center"
        style={{ backgroundImage: `url(${profile.coverPhoto || "/default-cover.jpg"})` }}
      />

      {/* PROFILE HEADER */}
      <div className="px-5 -mt-12">
        <div className="flex items-center gap-4">
          <img
            src={profile.profilePicture || "/default-avatar.png"}
            alt={profile.username}
            className="w-24 h-24 rounded-full border-4 border-black"
          />

          <div className="flex flex-col">
            <span
              onClick={() => setShowAccountModal(true)}
              className="text-lg font-bold cursor-pointer hover:underline"
            >
              @{profile.username}
            </span>
            <span className="text-gray-300 text-sm">{profile.displayName}</span>

            {/* COUNTS */}
            <div className="flex gap-4 mt-2 text-sm">
              <span
                className="cursor-pointer hover:underline"
                onClick={() => setShowFollowersModal(true)}
              >
                <b>{profile.followersCount || 0}</b> Followers
              </span>
              <span
                className="cursor-pointer hover:underline"
                onClick={() => setShowFollowingModal(true)}
              >
                <b>{profile.followingCount || 0}</b> Following
              </span>
            </div>

            {/* FOLLOW / EDIT BUTTON */}
            <div className="mt-4 flex gap-3">
              {currentUser?.id === profile.id ? (
                <button
                  onClick={() => setShowEditProfile(true)}
                  className="bg-white text-black px-4 py-1 rounded font-semibold"
                >
                  Edit Profile
                </button>
              ) : (
                <button className="bg-white text-black px-4 py-1 rounded font-semibold">
                  Follow
                </button>
              )}
            </div>
          </div>
        </div>

        {/* TABS */}
        <div className="flex justify-center mt-6 border-b border-gray-700">
          {["videos", "shorts", "music"].map((tab) => (
            <button
              key={tab}
              className={`px-4 py-2 ${activeTab === tab ? "border-b-2 border-white" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab[0].toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* CONTENT LIST */}
        <div className="p-5 grid grid-cols-3 gap-3">
          {(activeTab === "videos" ? videos : activeTab === "shorts" ? shorts : music).map((v) => (
            <div key={v.id} className="bg-gray-800 h-40 rounded" />
          ))}
        </div>

        {/* RECOMMENDED USERS */}
        <div className="mt-8 px-5">
          <p className="text-lg font-bold">Recommended</p>
          <div className="mt-3 space-y-3">
            {recommendedUsers.map((u) => (
              <div key={u.id} className="flex items-center justify-between bg-gray-900 p-3 rounded">
                <div className="flex items-center gap-3">
                  <img src={u.profilePicture} alt={u.username} className="w-10 h-10 rounded-full" />
                  <div>
                    <p className="font-semibold">@{u.username}</p>
                    <p className="text-gray-400 text-xs">{u.displayName}</p>
                  </div>
                </div>
                <button className="bg-white text-black text-sm px-3 py-1 rounded">Follow</button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ACCOUNT SWITCHER MODAL */}
      {showAccountModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
          <div className="bg-gray-900 w-80 p-5 rounded-lg">
            <h2 className="text-center text-lg font-bold mb-4">Accounts</h2>
            {accounts.map((acc) => (
              <button
                key={acc.id}
                onClick={() => {
                  switchAccount(acc);
                  setShowAccountModal(false);
                }}
                className="flex items-center gap-3 w-full p-3 rounded hover:bg-gray-800"
              >
                <img src={acc.profilePicture} alt={acc.username} className="w-10 h-10 rounded-full" />
                <div>
                  <div className="font-bold">@{acc.username}</div>
                  <div className="text-gray-400 text-xs">{acc.displayName}</div>
                </div>
              </button>
            ))}
            <button
              onClick={addAccount}
              className="w-full bg-white text-black mt-4 py-2 rounded font-semibold"
            >
              Add Account
            </button>
            <button
              onClick={() => setShowAccountModal(false)}
              className="text-gray-400 mt-2 w-full text-center"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* FOLLOWERS MODAL */}
      {showFollowersModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
          <div className="bg-gray-900 w-80 p-5 rounded-lg">
            <h2 className="text-center text-lg font-bold mb-4">Followers</h2>
            {followers.map((f) => (
              <div
                key={f.id}
                className="flex items-center gap-3 p-2 hover:bg-gray-800 rounded cursor-pointer"
              >
                <img src={f.profilePicture} alt={f.username} className="w-10 h-10 rounded-full" />
                <div>
                  <div className="font-semibold">@{f.username}</div>
                  <div className="text-gray-400 text-xs">{f.displayName}</div>
                </div>
              </div>
            ))}
            <button
              onClick={() => setShowFollowersModal(false)}
              className="text-gray-400 mt-4 w-full text-center"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* FOLLOWING MODAL */}
      {showFollowingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
          <div className="bg-gray-900 w-80 p-5 rounded-lg">
            <h2 className="text-center text-lg font-bold mb-4">Following</h2>
            {following.map((f) => (
              <div
                key={f.id}
                className="flex items-center gap-3 p-2 hover:bg-gray-800 rounded cursor-pointer"
              >
                <img src={f.profilePicture} alt={f.username} className="w-10 h-10 rounded-full" />
                <div>
                  <div className="font-semibold">@{f.username}</div>
                  <div className="text-gray-400 text-xs">{f.displayName}</div>
                </div>
              </div>
            ))}
            <button
              onClick={() => setShowFollowingModal(false)}
              className="text-gray-400 mt-4 w-full text-center"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* EDIT PROFILE MODAL */}
      {showEditProfile && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
          <div className="bg-gray-900 w-96 p-5 rounded-lg">
            <h2 className="text-lg font-bold">Edit Profile</h2>
            <p className="text-gray-400 text-xs">Upload profile & cover coming later</p>

            <button
              className="bg-red-600 mt-4 py-2 w-full rounded"
              onClick={() => setShowEditProfile(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
