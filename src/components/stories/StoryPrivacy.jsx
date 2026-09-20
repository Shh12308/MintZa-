import React from "react";
import {
  X,
  Globe2,
  Users,
  UserCheck,
} from "lucide-react";

export default function StoryPrivacy({
  value,
  onChange,
  onClose,
}) {
  return (
    <div className="mintza-story-modal">
      <div className="mintza-privacy-modal">
        <div className="mintza-privacy-header">
          <h2>Who can see this?</h2>

          <button
            type="button"
            onClick={onClose}
          >
            <X />
          </button>
        </div>

        <PrivacyOption
          icon={UserCheck}
          title="Friends"
          description="People you connect with"
          selected={value === "friends"}
          onClick={() =>
            onChange("friends")
          }
        />

        <PrivacyOption
          icon={Users}
          title="Followers"
          description="People who follow you"
          selected={
            value === "followers"
          }
          onClick={() =>
            onChange("followers")
          }
        />

        <PrivacyOption
          icon={Globe2}
          title="Public"
          description="Anyone on MintZa"
          selected={value === "public"}
          onClick={() =>
            onChange("public")
          }
        />

        <p className="mintza-privacy-note">
          You can change your Story
          audience each time you post.
        </p>
      </div>
    </div>
  );
}

function PrivacyOption({
  icon: Icon,
  title,
  description,
  selected,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`mintza-privacy-option ${
        selected ? "selected" : ""
      }`}
    >
      <div className="mintza-privacy-icon">
        <Icon size={20} />
      </div>

      <div>
        <strong>{title}</strong>
        <span>{description}</span>
      </div>

      <div
        className={`mintza-radio ${
          selected ? "selected" : ""
        }`}
      />
    </button>
  );
}
