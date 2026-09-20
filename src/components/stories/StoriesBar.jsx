import React from "react";
import {
  Plus,
  ChevronRight,
} from "lucide-react";

import { useStories } from "./StoryContext";

export default function StoriesBar() {
  const {
    stories,
    createDraft,
    openStory,
  } = useStories();

  return (
    <section className="mintza-stories-bar">
      <div className="mintza-stories-header">
        <h2>Stories</h2>

        {stories.length > 0 && (
          <button
            type="button"
            onClick={() =>
              openStory(stories[0].id)
            }
          >
            Watch
            <ChevronRight size={15} />
          </button>
        )}
      </div>

      <div className="mintza-story-scroll">
        {/* Your story */}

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

        {/* Stories */}

        {stories.map((story) => (
          <button
            type="button"
            key={story.id}
            className="mintza-story-item"
            onClick={() =>
              openStory(story.id)
            }
          >
            <div
              className={`mintza-story-avatar ${
                story.viewed
                  ? "viewed"
                  : "unviewed"
              }`}
            >
              <div>
                <img
                  src={story.user.avatar}
                  alt={story.user.username}
                />
              </div>
            </div>

            <span>
              {story.user.username}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
