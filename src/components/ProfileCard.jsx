// src/components/ProfileCard.jsx
import React from "react";
import "./ProfileCard.css"; // We'll style it separately

const ProfileCard = ({ user }) => {
  return (
    <div className="profile-card">
      <div className="profile-avatar">
        <img src={user.avatar || "/default-avatar.png"} alt={user.name} />
      </div>
      <div className="profile-info">
        <h2>{user.name}</h2>
        <p className="profile-role">{user.role || "Member"}</p>
        <div className="profile-stats">
          <div>
            <strong>{user.videos || 0}</strong>
            <span>Videos</span>
          </div>
          <div>
            <strong>{user.followers || 0}</strong>
            <span>Followers</span>
          </div>
          <div>
            <strong>{user.likes || 0}</strong>
            <span>Likes</span>
          </div>
        </div>
        <button className="profile-btn">Follow</button>
      </div>
    </div>
  );
};

export default ProfileCard;
