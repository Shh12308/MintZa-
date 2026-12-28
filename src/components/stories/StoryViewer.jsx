import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useParams } from "react-router-dom";

import "./StoryViewer.css";
import {
  X,
  Pause,
  Play,
  Volume2,
  VolumeX,
  MoreVertical,
  Heart,
  Send,
} from "lucide-react";

import { useStories } from "./StoryContext";

const DURATION = 5000;

export default function StoryViewer() {
  const { userId } = useParams();

  const {
    stories,
    currentStoryId,
    closeStory,
    markViewed,
    openStory,
    loadUserStories,
    loading,
    error,
  } = useStories();

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [reply, setReply] = useState("");

  // Load the selected user's Stories.
  useEffect(() => {
    if (!userId) return;

    loadUserStories(userId);
  }, [userId, loadUserStories]);

  // Find the first Story belonging to this user.
  const firstUserStory = useMemo(
    () =>
      stories.find(
        (item) =>
          String(item.user.id) === String(userId)
      ),
    [stories, userId]
  );

  // Automatically open the first Story after loading.
  useEffect(() => {
    if (loading || error || !firstUserStory) return;

    if (currentStoryId !== firstUserStory.id) {
      openStory(firstUserStory.id);
    }
  }, [
    loading,
    error,
    firstUserStory,
    currentStoryId,
    openStory,
  ]);

  const userStories = useMemo(
    () =>
      stories.filter(
        (item) =>
          String(item.user.id) === String(userId)
      ),
    [stories, userId]
  );

  const currentIndex = useMemo(
    () =>
      userStories.findIndex(
        (story) => story.id === currentStoryId
      ),
    [userStories, currentStoryId]
  );

  const story =
    currentIndex >= 0
      ? userStories[currentIndex]
      : null;

  const next = () => {
    if (currentIndex < 0) return;

    const nextStory = userStories[currentIndex + 1];

    if (!nextStory) {
      closeStory();
      return;
    }

    openStory(nextStory.id);
    setProgress(0);
  };

  const previous = () => {
    if (currentIndex <= 0) {
      setProgress(0);
      return;
    }

    const previousStory = userStories[currentIndex - 1];

    openStory(previousStory.id);
    setProgress(0);
  };

  // Mark the current Story as viewed.
  useEffect(() => {
    if (!story) return;

    markViewed(story.id);
  }, [story?.id, markViewed]);

  // Story progress timer.
  useEffect(() => {
    if (!story || paused) return;

    const started = Date.now();

    const timer = setInterval(() => {
      const elapsed = Date.now() - started;

      const value = Math.min(
        100,
        (elapsed / DURATION) * 100
      );

      setProgress(value);

      if (value >= 100) {
        clearInterval(timer);
        next();
      }
    }, 40);

    return () => clearInterval(timer);

    // eslint-disable-next-line
  }, [story?.id, paused]);

  // Reset progress when changing Stories.
  useEffect(() => {
    setProgress(0);
  }, [story?.id]);

  // Keyboard controls.
  useEffect(() => {
    const keyboard = (event) => {
      if (event.key === "Escape") {
        closeStory();
      }

      if (event.key === "ArrowRight") {
        next();
      }

      if (event.key === "ArrowLeft") {
        previous();
      }

      if (event.key === " ") {
        event.preventDefault();
        setPaused((value) => !value);
      }
    };

    window.addEventListener("keydown", keyboard);

    return () =>
      window.removeEventListener("keydown", keyboard);

    // eslint-disable-next-line
  }, [currentIndex, userStories]);

  if (loading) {
    return (
      <div className="mintza-story-viewer">
        <p>Loading Stories...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mintza-story-viewer">
        <p>{error}</p>

        <button type="button" onClick={closeStory}>
          Close
        </button>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="mintza-story-viewer">
        <p>No active Stories found for this user.</p>

        <button type="button" onClick={closeStory}>
          Close
        </button>
      </div>
    );
  }

  return (
    <div className="mintza-story-viewer">
      <div className="mintza-viewer-background">
        {story.media?.type === "video" && story.media?.url ? (
          <video
            key={story.id}
            src={story.media.url}
            autoPlay
            loop
            playsInline
            muted={muted}
            controls={false}
            onError={(event) => {
  const img = event.currentTarget;

  console.error("[STORIES] Image failed:", {
    src: img.src,
    currentSrc: img.currentSrc,
    naturalWidth: img.naturalWidth,
    naturalHeight: img.naturalHeight,
  });
}}
          />
        ) : story.media?.type === "text" ? (
          <div className="mintza-story-text">
            {story.textContent || " "}
          </div>
        ) : story.media?.url ? (
          <img
            key={story.id}
            src={story.media.url}
            alt="Story"
            onError={(event) => {
              console.error(
                "[STORIES] Image failed:",
                event.currentTarget.error
              );
            }}
          />
        ) : (
          <div className="mintza-story-text">
            Story media unavailable
          </div>
        )}
      </div>

      <div className="mintza-viewer-gradient top" />
      <div className="mintza-viewer-gradient bottom" />

      {/* Progress */}
      <div className="mintza-viewer-top">
        <div className="mintza-progress">
          {userStories.map((item, index) => (
            <div key={item.id}>
              <span
                style={{
                  width:
                    index < currentIndex
                      ? "100%"
                      : index === currentIndex
                      ? `${progress}%`
                      : "0%",
                }}
              />
            </div>
          ))}
        </div>

        {/* User */}
        <div className="mintza-viewer-user">
          <img
            src={story.user.avatar}
            alt=""
          />

          <div>
            <strong>{story.user.username}</strong>
            <span>Just now</span>
          </div>

          <div className="mintza-viewer-actions">
            <button
              type="button"
              onClick={() =>
                setPaused((value) => !value)
              }
            >
              {paused ? (
                <Play size={17} />
              ) : (
                <Pause size={17} />
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setMuted((value) => !value)
              }
            >
              {muted ? (
                <VolumeX size={17} />
              ) : (
                <Volume2 size={17} />
              )}
            </button>

            <button type="button">
              <MoreVertical size={17} />
            </button>

            <button
              type="button"
              onClick={closeStory}
            >
              <X size={19} />
            </button>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <button
        type="button"
        className="mintza-tap-zone left"
        onClick={previous}
        aria-label="Previous Story"
      />

      <button
        type="button"
        className="mintza-tap-zone right"
        onClick={next}
        aria-label="Next Story"
      />

      {/* Caption */}
      {story.caption && (
        <div className="mintza-viewer-caption">
          {story.caption}
        </div>
      )}

      {/* Music */}
      {story.music && (
        <div className="mintza-viewer-music">
          <MusicIcon />

          <div>
            <strong>{story.music.title}</strong>
            <span>{story.music.artist}</span>
          </div>
        </div>
      )}

      {/* Bottom reply */}
      <div className="mintza-viewer-bottom">
        <div className="mintza-reply">
          <input
            value={reply}
            onChange={(event) =>
              setReply(event.target.value)
            }
            placeholder={`Reply to ${story.user.username}...`}
          />

          <button type="button">
            <Heart size={20} />
          </button>

          <button type="button">
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

function MusicIcon() {
  return (
    <span className="mintza-music-icon">
      ♪
    </span>
  );
}
