import React, {
  useMemo,
  useState,
} from "react";

import {
  ArrowLeft,
  Type,
  Smile,
  Music,
  BarChart3,
  HelpCircle,
  SlidersHorizontal,
  Sparkles,
  Send,
  Users,
  Heart,
} from "lucide-react";

import { useStories } from "./StoryContext";
import StoryPrivacy from "./StoryPrivacy";

const COLORS = [
  "#ffffff",
  "#67e8f9",
  "#a78bfa",
  "#f9a8d4",
  "#fde68a",
  "#86efac",
];

export default function StoryEditor({
  onBack,
}) {
  const {
    draft,
    updateDraft,
    publishStory,
  } = useStories();

  const [tool, setTool] =
    useState(null);

  const [text, setText] =
    useState("");

  const [textColor, setTextColor] =
    useState("#ffffff");

  const [textSize, setTextSize] =
    useState("medium");

  const [sticker, setSticker] =
    useState(null);

  const [showPrivacy, setShowPrivacy] =
    useState(false);

  const [music, setMusic] =
    useState(null);

  const [mood, setMood] =
    useState(null);

  const [interactive, setInteractive] =
    useState(null);

  const previewStyle = useMemo(() => {
    if (!draft?.effects?.length) {
      return {};
    }

    return {};
  }, [draft]);

  const addText = () => {
    if (!text.trim()) return;

    updateDraft({
      caption: text.trim(),
    });

    setTool(null);
  };

  const addSticker = (value) => {
    setSticker(value);

    updateDraft({
      stickers: [
        ...(draft.stickers || []),
        {
          id: Date.now(),
          value,
        },
      ],
    });

    setTool(null);
  };

  const chooseMusic = (song) => {
    setMusic(song);

    updateDraft({
      music: song,
    });

    setTool(null);
  };

  const chooseMood = (value) => {
    setMood(value);

    updateDraft({
      mood: value,
    });

    setTool(null);
  };

  const chooseInteractive = (value) => {
    setInteractive(value);

    updateDraft({
      interactive: value,
    });

    setTool(null);
  };

  const publish = () => {
    const result = publishStory();

    if (result) {
      onBack?.();
    }
  };

  return (
    <div className="mintza-story-editor">
      {/* Header */}

      <div className="mintza-editor-header">
        <button
          type="button"
          onClick={onBack}
        >
          <ArrowLeft />
        </button>

        <span>Story</span>

        <button
          type="button"
          onClick={() =>
            setShowPrivacy(true)
          }
        >
          <Users size={19} />
        </button>
      </div>

      {/* Preview */}

      <div className="mintza-story-preview">
        {draft?.media?.type ===
        "video" ? (
          <video
            src={draft.media.url}
            autoPlay
            muted
            loop
            playsInline
          />
        ) : draft?.media?.type ===
          "image" ? (
          <img
            src={draft.media.url}
            alt=""
            style={previewStyle}
          />
        ) : (
          <div className="mintza-text-story">
            <Sparkles size={35} />

            <p>
              {draft?.caption ||
                "Write something..."}
            </p>
          </div>
        )}

        {/* Caption */}

        {draft?.caption &&
          draft.media?.type !==
            "text" && (
            <div
              className={`
                mintza-story-caption
                ${textSize}
              `}
              style={{
                color: textColor,
              }}
            >
              {draft.caption}
            </div>
          )}

        {/* Mood */}

        {mood && (
          <div className="mintza-mood-card">
            <span>{mood.emoji}</span>
            <strong>
              {mood.label}
            </strong>
          </div>
        )}

        {/* Music */}

        {music && (
          <div className="mintza-music-card">
            <Music size={16} />

            <div>
              <strong>
                {music.title}
              </strong>

              <span>
                {music.artist}
              </span>
            </div>
          </div>
        )}

        {/* Sticker */}

        {sticker && (
          <div className="mintza-floating-sticker">
            {sticker}
          </div>
        )}

        {/* Interactive */}

        {interactive && (
          <div className="mintza-interactive-card">
            <strong>
              {interactive.question}
            </strong>

            {interactive.options?.map(
              (option) => (
                <div
                  key={option}
                  className="mintza-interactive-option"
                >
                  {option}
                </div>
              )
            )}
          </div>
        )}
      </div>

      {/* Toolbar */}

      <div className="mintza-editor-toolbar">
        <button
          type="button"
          onClick={() =>
            setTool("text")
          }
        >
          <Type />
          <span>Text</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setTool("stickers")
          }
        >
          <Smile />
          <span>Stickers</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setTool("music")
          }
        >
          <Music />
          <span>Music</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setTool("poll")
          }
        >
          <BarChart3 />
          <span>Poll</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setTool("question")
          }
        >
          <HelpCircle />
          <span>Q&A</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setTool("mood")
          }
        >
          <Heart />
          <span>Mood</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setTool("effects")
          }
        >
          <Sparkles />
          <span>Effects</span>
        </button>
      </div>

      {/* Tool panels */}

      {tool === "text" && (
        <div className="mintza-tool-panel">
          <textarea
            autoFocus
            value={text}
            onChange={(event) =>
              setText(event.target.value)
            }
            placeholder="Say something..."
            maxLength={150}
          />

          <div className="mintza-color-row">
            {COLORS.map((color) => (
              <button
                type="button"
                key={color}
                onClick={() =>
                  setTextColor(color)
                }
                style={{
                  background: color,
                }}
              />
            ))}
          </div>

          <button
            type="button"
            className="mintza-tool-action"
            onClick={addText}
          >
            Add text
          </button>
        </div>
      )}

      {tool === "stickers" && (
        <div className="mintza-tool-panel">
          <div className="mintza-sticker-grid">
            {[
              "❤️",
              "😂",
              "🔥",
              "✨",
              "😍",
              "👏",
              "🎉",
              "💙",
              "🌟",
              "😎",
              "🥳",
              "🙌",
            ].map((emoji) => (
              <button
                type="button"
                key={emoji}
                onClick={() =>
                  addSticker(emoji)
                }
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {tool === "music" && (
        <div className="mintza-tool-panel">
          <h3>Add music</h3>

          {[
            {
              title: "Blinding Lights",
              artist: "The Weeknd",
            },
            {
              title: "Golden",
              artist: "Harry Styles",
            },
            {
              title: "As It Was",
              artist: "Harry Styles",
            },
          ].map((song) => (
            <button
              type="button"
              className="mintza-list-option"
              key={song.title}
              onClick={() =>
                chooseMusic(song)
              }
            >
              <Music size={20} />

              <div>
                <strong>
                  {song.title}
                </strong>

                <span>
                  {song.artist}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {tool === "poll" && (
        <InteractivePanel
          title="Ask your followers"
          type="poll"
          onSelect={
            chooseInteractive
          }
        />
      )}

      {tool === "question" && (
        <InteractivePanel
          title="Question"
          type="question"
          onSelect={
            chooseInteractive
          }
        />
      )}

      {tool === "mood" && (
        <div className="mintza-tool-panel">
          <h3>How are you feeling?</h3>

          {[
            ["😊", "Happy"],
            ["😎", "Chilled"],
            ["🤩", "Excited"],
            ["😌", "Peaceful"],
            ["🥳", "Celebrating"],
            ["💪", "Motivated"],
          ].map(([emoji, label]) => (
            <button
              type="button"
              className="mintza-mood-option"
              key={label}
              onClick={() =>
                chooseMood({
                  emoji,
                  label,
                })
              }
            >
              <span>{emoji}</span>
              {label}
            </button>
          ))}
        </div>
      )}

      {tool === "effects" && (
        <div className="mintza-tool-panel">
          <h3>Effects</h3>

          <div className="mintza-effect-grid">
            {[
              "✨ Glow",
              "🌈 Rainbow",
              "💫 Dream",
              "🌙 Night",
              "☁️ Soft",
              "⚡ Energy",
            ].map((effect) => (
              <button
                type="button"
                key={effect}
                onClick={() =>
                  updateDraft({
                    effects: [effect],
                  })
                }
              >
                {effect}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Publish */}

      <div className="mintza-publish-bar">
        <button
          type="button"
          onClick={publish}
        >
          <Send size={18} />
          Share to Story
        </button>
      </div>

      {showPrivacy && (
        <StoryPrivacy
          value={draft?.privacy}
          onClose={() =>
            setShowPrivacy(false)
          }
          onChange={(privacy) => {
            updateDraft({
              privacy,
            });

            setShowPrivacy(false);
          }}
        />
      )}
    </div>
  );
}

function InteractivePanel({
  title,
  type,
  onSelect,
}) {
  const [question, setQuestion] =
    useState("");

  const [optionOne, setOptionOne] =
    useState("Yes");

  const [optionTwo, setOptionTwo] =
    useState("No");

  return (
    <div className="mintza-tool-panel">
      <h3>{title}</h3>

      <input
        value={question}
        onChange={(event) =>
          setQuestion(event.target.value)
        }
        placeholder={
          type === "poll"
            ? "Ask a question..."
            : "What do you want to ask?"
        }
      />

      {type === "poll" && (
        <>
          <input
            value={optionOne}
            onChange={(event) =>
              setOptionOne(
                event.target.value
              )
            }
            placeholder="Option 1"
          />

          <input
            value={optionTwo}
            onChange={(event) =>
              setOptionTwo(
                event.target.value
              )
            }
            placeholder="Option 2"
          />
        </>
      )}

      <button
        type="button"
        className="mintza-tool-action"
        onClick={() =>
          onSelect({
            type,
            question:
              question ||
              "What do you think?",
            options:
              type === "poll"
                ? [
                    optionOne,
                    optionTwo,
                  ]
                : [],
          })
        }
      >
        Add
      </button>
    </div>
  );
}
