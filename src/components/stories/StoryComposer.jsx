import React, {
  useRef,
  useState,
} from "react";

import {
  Camera,
  Image,
  Type,
  X,
  Sparkles,
} from "lucide-react";

import { useStories } from "./StoryContext";
import StoryEditor from "./StoryEditor";

export default function StoryComposer() {
  const {
    composerOpen,
    setComposerOpen,
    draft,
    createDraft,
    updateDraft,
  } = useStories();

  const inputRef = useRef(null);

  const [editing, setEditing] =
    useState(false);

  const selectMedia = () => {
    inputRef.current?.click();
  };

  const handleFile = (event) => {
    const file =
      event.target.files?.[0];

    if (!file) return;

    const url =
      URL.createObjectURL(file);

    const type = file.type.startsWith(
      "video/"
    )
      ? "video"
      : "image";

    createDraft({
      media: {
        type,
        url,
        file,
      },
    });

    setEditing(true);
  };

  const createTextStory = () => {
    createDraft({
      media: {
        type: "text",
        url: null,
      },
    });

    setEditing(true);
  };

  if (!composerOpen) {
    return null;
  }

  if (editing && draft) {
    return (
      <StoryEditor
        onBack={() => {
          setEditing(false);
        }}
      />
    );
  }

  return (
    <div className="mintza-story-modal">
      <div className="mintza-story-composer">
        <button
          className="mintza-story-close"
          onClick={() =>
            setComposerOpen(false)
          }
          type="button"
        >
          <X />
        </button>

        <Sparkles
          className="mintza-composer-sparkle"
          size={28}
        />

        <h1>Create a Story</h1>

        <p>
          Share a moment with your
          friends.
        </p>

        <div className="mintza-composer-options">
          <button
            type="button"
            onClick={selectMedia}
          >
            <Camera />
            <strong>Camera</strong>
            <span>Take a photo or video</span>
          </button>

          <button
            type="button"
            onClick={selectMedia}
          >
            <Image />
            <strong>Gallery</strong>
            <span>Choose from your device</span>
          </button>

          <button
            type="button"
            onClick={createTextStory}
          >
            <Type />
            <strong>Text</strong>
            <span>Create a text Story</span>
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/*"
          capture="environment"
          hidden
          onChange={handleFile}
        />
      </div>
    </div>
  );
}
