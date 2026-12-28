
import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  X,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";

import { useStories } from "./StoryContext";
import "./StoryViewer.css";

export default function StoryViewer() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const {
    stories,
    loading,
    error,
    loadUserStories,
    markViewed,
    closeStory,
  } = useStories();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);

  const userStories = useMemo(
    () =>
      stories
        .filter((story) => story.user?.id === String(userId))
        .sort((a, b) => a.createdAt - b.createdAt),
    [stories, userId]
  );

  const currentStory = userStories[currentIndex];

  useEffect(() => {
    setCurrentIndex(0);
    setProgress(0);
    loadUserStories(userId);
  }, [userId, loadUserStories]);

  useEffect(() => {
    if (!currentStory || paused) return;

    const duration = 5000;
    const interval = 50;
    let elapsed = 0;

    const timer = setInterval(() => {
      elapsed += interval;
      setProgress(Math.min((elapsed / duration) * 100, 100));

      if (elapsed >= duration) {
        clearInterval(timer);
        goNext();
      }
    }, interval);

    return () => clearInterval(timer);
  }, [currentIndex, currentStory, paused]);

  useEffect(() => {
    if (currentStory?.id) {
      markViewed(currentStory.id);
    }
  }, [currentStory?.id, markViewed]);

  function closeViewer() {
    closeStory();
    navigate(-1);
  }

  function goNext() {
    if (currentIndex < userStories.length - 1) {
      setCurrentIndex((index) => index + 1);
      setProgress(0);
    } else {
      closeViewer();
    }
  }

  function goPrevious() {
    if (currentIndex > 0) {
      setCurrentIndex((index) => index - 1);
      setProgress(0);
    }
  }

  function handleImageError(event) {
    const img = event.currentTarget;

    console.error("[STORIES] Image failed:", {
      src: img.src,
      currentSrc: img.currentSrc,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
    });
  }

  function handleAvatarError(event) {
    const img = event.currentTarget;

    console.error("[STORIES] Avatar failed:", {
      src: img.src,
      currentSrc: img.currentSrc,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
    });
  }

  function handleVideoError(event) {
    const video = event.currentTarget;

    console.error("[STORIES] Video failed:", {
      src: video.src,
      currentSrc: video.currentSrc,
      error: video.error?.message,
      code: video.error?.code,
    });
  }

  if (loading && !currentStory) {
    return (
      <div className="mintza-story-viewer">
        <div className="mintza-story-loading">Loading Stories...</div>
      </div>
    );
  }

  if (error && !currentStory) {
    return (
      <div className="mintza-story-viewer">
        <button
          className="mintza-story-close"
          onClick={closeViewer}
          aria-label="Close Stories"
        >
          <X />
        </button>

        <div className="mintza-story-loading">
          {error}
        </div>
      </div>
    );
  }

  if (!currentStory) {
    return (
      <div className="mintza-story-viewer">
        <button
          className="mintza-story-close"
          onClick={closeViewer}
          aria-label="Close Stories"
        >
          <X />
        </button>

        <div className="mintza-story-loading">
          No Stories available.
        </div>
      </div>
    );
  }

  return (
    <div
      className="mintza-story-viewer"
      onMouseDown={() => setPaused(true)}
      onMouseUp={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="mintza-story-container">
        <div className="mintza-story-progress">
          {userStories.map((story, index) => (
            <div
              className="mintza-story-progress-track"
              key={story.id}
            >
              <div
                className="mintza-story-progress-fill"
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

        <div className="mintza-story-header">
          <div className="mintza-story-user">
            {currentStory.user?.avatar ? (
              <img
                src={currentStory.user.avatar}
                alt=""
                onError={handleAvatarError}
              />
            ) : (
              <div className="mintza-story-avatar-placeholder">
                {currentStory.user?.username?.charAt(0)?.toUpperCase() || "U"}
              </div>
            )}

            <div className="mintza-story-user-info">
              <strong>
                {currentStory.user?.username || "User"}
              </strong>

              <span>
                {currentStory.createdAt
                  ? new Date(currentStory.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : ""}
              </span>
            </div>
          </div>

          <div className="mintza-story-actions">
            <button
              onClick={() => setMuted((value) => !value)}
              aria-label={muted ? "Unmute" : "Mute"}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </button>

            <button aria-label="More options">
              <MoreHorizontal />
            </button>

            <button
              onClick={closeViewer}
              aria-label="Close Stories"
            >
              <X />
            </button>
          </div>
        </div>

        <div className="mintza-story-media">
          {currentStory.media?.type === "image" && currentStory.media.url && (
            <img
              key={currentStory.id}
              src={currentStory.media.url}
              alt="Story"
              onError={handleImageError}
            />
          )}

          {currentStory.media?.type === "video" && currentStory.media.url && (
            <video
              key={currentStory.id}
              src={currentStory.media.url}
              autoPlay
              playsInline
              muted={muted}
              onError={handleVideoError}
            />
          )}

          {currentStory.media?.type === "text" && (
            <div className="mintza-story-text">
              {currentStory.textContent}
            </div>
          )}

          {currentStory.caption && (
            <div className="mintza-story-caption">
              {currentStory.caption}
            </div>
          )}
        </div>

        <button
          className="mintza-story-navigation mintza-story-previous"
          onClick={goPrevious}
          aria-label="Previous Story"
          disabled={currentIndex === 0}
        >
          <ChevronLeft />
        </button>

        <button
          className="mintza-story-navigation mintza-story-next"
          onClick={goNext}
          aria-label="Next Story"
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
