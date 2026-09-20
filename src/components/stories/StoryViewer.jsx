import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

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
  const {
    stories,
    currentStoryId,
    closeStory,
    markViewed,
  } = useStories();

  const [paused, setPaused] =
    useState(false);

  const [muted, setMuted] =
    useState(true);

  const [progress, setProgress] =
    useState(0);

  const [reply, setReply] =
    useState("");

  const currentIndex = useMemo(
    () =>
      stories.findIndex(
        (story) =>
          story.id === currentStoryId
      ),
    [stories, currentStoryId]
  );

  const story =
    currentIndex >= 0
      ? stories[currentIndex]
      : null;

  const next = () => {
    if (
      currentIndex >=
      stories.length - 1
    ) {
      closeStory();
      return;
    }

    markViewed(
      stories[currentIndex + 1].id
    );

    setProgress(0);
  };

  const previous = () => {
    if (currentIndex <= 0) {
      setProgress(0);
      return;
    }

    markViewed(
      stories[currentIndex - 1].id
    );

    setProgress(0);
  };

  useEffect(() => {
    if (!story) return;

    markViewed(story.id);
  }, [story?.id]);

  useEffect(() => {
    if (!story || paused) return;

    const started =
      Date.now();

    const timer = setInterval(() => {
      const elapsed =
        Date.now() - started;

      const value =
        Math.min(
          100,
          (elapsed /
            DURATION) *
            100
        );

      setProgress(value);

      if (value >= 100) {
        clearInterval(timer);
        next();
      }
    }, 40);

    return () =>
      clearInterval(timer);

    // eslint-disable-next-line
  }, [
    story?.id,
    paused,
  ]);

  useEffect(() => {
    const keyboard = (event) => {
      if (event.key === "Escape") {
        closeStory();
      }

      if (
        event.key === "ArrowRight"
      ) {
        next();
      }

      if (
        event.key === "ArrowLeft"
      ) {
        previous();
      }

      if (event.key === " ") {
        setPaused((value) => !value);
      }
    };

    window.addEventListener(
      "keydown",
      keyboard
    );

    return () =>
      window.removeEventListener(
        "keydown",
        keyboard
      );

    // eslint-disable-next-line
  }, [currentIndex]);

  if (!story) {
    return null;
  }

  return (
    <div className="mintza-story-viewer">
      <div className="mintza-viewer-background">
        {story.media.type ===
        "video" ? (
          <video
            src={story.media.url}
            autoPlay
            loop
            playsInline
            muted={muted}
          />
        ) : (
          <img
            src={story.media.url}
            alt=""
          />
        )}
      </div>

      <div className="mintza-viewer-gradient top" />

      <div className="mintza-viewer-gradient bottom" />

      {/* Progress */}

      <div className="mintza-viewer-top">
        <div className="mintza-progress">
          {stories.map(
            (item, index) => (
              <div
                key={item.id}
              >
                <span
                  style={{
                    width:
                      index <
                      currentIndex
                        ? "100%"
                        : index ===
                            currentIndex
                          ? `${progress}%`
                          : "0%",
                  }}
                />
              </div>
            )
          )}
        </div>

        {/* User */}

        <div className="mintza-viewer-user">
          <img
            src={story.user.avatar}
            alt=""
          />

          <div>
            <strong>
              {story.user.username}
            </strong>

            <span>
              Just now
            </span>
          </div>

          <div className="mintza-viewer-actions">
            <button
              type="button"
              onClick={() =>
                setPaused(
                  (value) =>
                    !value
                )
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
                setMuted(
                  (value) =>
                    !value
                )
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
            <strong>
              {story.music.title}
            </strong>

            <span>
              {story.music.artist}
            </span>
          </div>
        </div>
      )}

      {/* Bottom reply */}

      <div className="mintza-viewer-bottom">
        <div className="mintza-reply">
          <input
            value={reply}
            onChange={(event) =>
              setReply(
                event.target.value
              )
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
