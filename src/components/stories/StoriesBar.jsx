
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ChevronRight, Radio } from "lucide-react";

import { useStories } from "./StoryContext";
import { BACKEND } from "../../utils/api";
import { useSocketEvent } from "../../hooks/useSocket";

export default function StoriesBar() {
  const { stories, createDraft, openStory } = useStories();

  const [streams, setStreams] = useState([]);

  const loadStreams = useCallback(async () => {
    try {
      const response = await fetch(`${BACKEND}/api/livestreams/active`);

      if (!response.ok) {
        throw new Error("Unable to load active streams");
      }

      const data = await response.json();

      setStreams(
        (data.livestreams || []).map((stream) => ({
          id: stream.id || stream.stream_id,
          username: stream.username || stream.creator_name || "",
          isLive: stream.is_live !== false,
        }))
      );
    } catch (error) {
      console.error("[STORIES BAR] Stream loading error:", error);
    }
  }, []);

  useEffect(() => {
    loadStreams();
  }, [loadStreams]);

  useSocketEvent("stream-started", loadStreams);
  useSocketEvent("stream-ended", loadStreams);

  // Show one Story per user.
  const userStories = useMemo(() => {
    const grouped = new Map();

    stories.forEach((story) => {
      const userId = story.user?.id;

      if (!userId) return;

      const existing = grouped.get(String(userId));

      if (
        !existing ||
        (story.createdAt || 0) > (existing.createdAt || 0)
      ) {
        grouped.set(String(userId), story);
      }
    });

    return Array.from(grouped.values());
  }, [stories]);

  const findLiveStream = (username) => {
    if (!username) return null;

    return streams.find(
      (stream) =>
        stream.isLive &&
        stream.username.toLowerCase() === username.toLowerCase()
    );
  };

  return (
    <section className="mintza-stories-bar">
      <div className="mintza-stories-header">
        <h2>Stories</h2>

        {userStories.length > 0 && (
          <Link
            to={`/stories/${userStories[0].user.id}`}
            onClick={() => openStory(userStories[0].id)}
            className="mintza-stories-watch"
          >
            Watch
            <ChevronRight size={15} />
          </Link>
        )}
      </div>

      <div className="mintza-story-scroll">
        {/* Create your Story */}

        <button
          type="button"
          className="mintza-story-item"
          onClick={() => createDraft()}
        >
          <div className="mintza-story-avatar create">
            <div>
              <Plus size={23} />
            </div>

            <span className="mintza-story-plus">
              <Plus size={13} />
            </span>
          </div>

          <span>Your story</span>
        </button>

        {/* Other users' Stories */}

        {userStories.map((story) => {
          const userId = String(story.user.id);
          const username = story.user.username || "User";
          const liveStream = findLiveStream(username);
          const isPrivate = story.privacy === "private";

          return (
            <div
              key={userId}
              className="mintza-story-item"
            >
              <Link
                to={`/stories/${userId}`}
                onClick={() => openStory(story.id)}
                className="mintza-story-avatar-link"
                aria-label={`Watch ${username}'s Story`}
              >
                <div
                  className={`mintza-story-avatar ${
                    story.viewed ? "viewed" : "unviewed"
                  }`}
                >
                  <div>
                    {story.user.avatar ? (
                      <img
                        src={story.user.avatar}
                        alt={username}
                      />
                    ) : (
                      <span>
                        {username.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>
              </Link>

              <span>{username}</span>

              {/* Live stream link */}

              {liveStream && (
                <Link
                  to={`/watchs/${liveStream.id}`}
                  className="mintza-story-live-badge"
                  title={`${username} is live. Watch now.`}
                >
                  <span className="mintza-story-live-dot" />
                  LIVE
                </Link>
              )}

              {/* Private Story link */}

              {isPrivate && (
                <Link
                  to={`/stories/${userId}`}
                  onClick={() => openStory(story.id)}
                  className="mintza-story-private-badge"
                  title={`Watch ${username}'s private Story`}
                >
                  PRIVATE
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
