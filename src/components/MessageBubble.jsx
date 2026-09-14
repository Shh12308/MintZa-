import React from "react";
import {
  Check,
  CheckCheck,
  Reply,
  Pin,
  Camera,
  Lock,
  Eye,
  Clock,
  Play,
} from "lucide-react";
import PollView from "./PollView";

const MessageBubble = React.memo(
  ({
    msg,
    chatName,
    currentUser,
    isGroup,
    onLongPress,
    onVote,
    onOpenSnap,
  }) => {
    const displayContent = msg.content ?? "(empty message)";
    const isEmpty = !msg.content;
    const isOwn = msg.fromSelf;

    /*
     * SNAP STATE
     *
     * Parentheses are important here.
     * JavaScript does not allow mixing ?? with || without
     * explicitly grouping the logical expression.
     */
    const snapViewed =
      msg.snapViewed ??
      msg.viewed ??
      msg.isViewed ??
      (msg.status === "opened" || msg.status === "viewed");

    const snapExpired =
      msg.snapExpired ??
      msg.expired ??
      (msg.status === "expired");

    const handleSnapOpen = (e) => {
      e?.stopPropagation();

      if (snapExpired || snapViewed) {
        return;
      }

      if (typeof onOpenSnap === "function") {
        onOpenSnap(msg);
      }
    };

    return (
      <div
        className={`flex w-full ${
          isOwn ? "justify-end" : "justify-start"
        }`}
        onTouchStart={(e) => onLongPress?.(e, msg.id)}
      >
        <div
          className={`
            relative max-w-[85%] sm:max-w-[75%]
            px-4 py-2
            shadow-sm
            group
            break-words
            ${
              isOwn
                ? "bg-gradient-to-br from-[var(--accent-color)] to-[var(--accent-hover)] text-white rounded-2xl rounded-tr-sm"
                : "bg-[var(--bg-tertiary)] text-[var(--text-primary)] rounded-2xl rounded-tl-sm border border-[var(--border-color)]"
            }
          `}
        >
          {/* PINNED MESSAGE */}
          {msg.isPinned && (
            <div className="flex items-center gap-1 mb-1 text-xs opacity-70">
              <Pin size={12} />
              <span>Pinned</span>
            </div>
          )}

          {/* REPLY PREVIEW */}
          {msg.replyTo && (
            <div
              className={`
                mb-2
                px-2
                py-1
                rounded-lg
                border-l-2
                text-xs
                ${
                  isOwn
                    ? "border-white/60 bg-white/10"
                    : "border-[var(--accent-color)] bg-black/5"
                }
              `}
            >
              <div className="font-medium opacity-80">
                {msg.replyTo.senderName ||
                  msg.replyTo.username ||
                  "Message"}
              </div>

              <div className="truncate opacity-60">
                {msg.replyTo.content || "Attachment"}
              </div>
            </div>
          )}

          {/* TEXT */}
          {msg.type === "text" && (
            <div
              className={`whitespace-pre-wrap ${
                isEmpty ? "italic opacity-60" : ""
              }`}
            >
              {displayContent}
            </div>
          )}

          {/* IMAGE */}
          {(msg.type === "image" || msg.type === "gif") &&
            msg.content && (
              <div className="overflow-hidden rounded-xl">
                <img
                  src={msg.content}
                  alt={msg.type === "gif" ? "GIF" : "Image"}
                  className="block max-w-full max-h-[420px] object-contain"
                  loading="lazy"
                />
              </div>
            )}

          {/* VIDEO */}
          {msg.type === "video" && msg.content && (
            <div className="overflow-hidden rounded-xl">
              <video
                src={msg.content}
                controls
                playsInline
                className="block max-w-full max-h-[420px] rounded-xl"
              />
            </div>
          )}

          {/* VOICE */}
          {msg.type === "voice" && msg.content && (
            <div className="flex items-center gap-2 min-w-[220px]">
              <audio
                src={msg.content}
                controls
                className="max-w-full"
              />
            </div>
          )}

          {/* POLL */}
          {msg.type === "poll" && msg.poll && (
            <PollView
              poll={msg.poll}
              onVote={(optionId) => onVote?.(msg, optionId)}
            />
          )}

          {/* SNAP */}
          {msg.type === "snap" && (
            <button
              type="button"
              onClick={handleSnapOpen}
              disabled={snapExpired || snapViewed}
              className={`
                relative
                w-[210px]
                h-[240px]
                overflow-hidden
                rounded-2xl
                flex
                flex-col
                items-center
                justify-center
                text-center
                transition-all
                ${
                  snapExpired
                    ? "bg-black/30 opacity-60 cursor-not-allowed"
                    : snapViewed
                    ? "bg-black/20 opacity-70 cursor-not-allowed"
                    : "bg-gradient-to-br from-black/80 via-black/60 to-[var(--accent-color)]/70 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                }
              `}
            >
              {/* SNAP MEDIA PREVIEW */}
              {!snapExpired &&
                !snapViewed &&
                msg.content && (
                  <>
                    {msg.mediaType === "video" ||
                    msg.mimeType?.startsWith("video/") ? (
                      <video
                        src={msg.content}
                        muted
                        playsInline
                        className="absolute inset-0 w-full h-full object-cover opacity-40"
                      />
                    ) : (
                      <img
                        src={msg.content}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover opacity-40"
                      />
                    )}
                  </>
                )}

              {/* DARK OVERLAY */}
              <div className="absolute inset-0 bg-black/45" />

              {/* SNAP CONTENT */}
              <div className="relative z-10 flex flex-col items-center justify-center px-4 text-white">
                {snapExpired ? (
                  <>
                    <div className="w-14 h-14 rounded-full bg-white/15 flex items-center justify-center mb-3">
                      <Clock size={28} />
                    </div>

                    <div className="font-semibold text-lg">
                      Snap expired
                    </div>

                    <div className="text-xs opacity-70 mt-1">
                      This Snap is no longer available
                    </div>
                  </>
                ) : snapViewed ? (
                  <>
                    <div className="w-14 h-14 rounded-full bg-white/15 flex items-center justify-center mb-3">
                      <Eye size={28} />
                    </div>

                    <div className="font-semibold text-lg">
                      Opened
                    </div>

                    <div className="text-xs opacity-70 mt-1">
                      This Snap has already been viewed
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center mb-4">
                      <Camera size={32} />
                    </div>

                    <div className="font-semibold text-lg">
                      New Snap
                    </div>

                    <div className="flex items-center gap-1 mt-2 text-xs opacity-80">
                      <Lock size={12} />
                      <span>Tap to open</span>
                    </div>
                  </>
                )}
              </div>
            </button>
          )}

          {/* FILE / UNKNOWN MEDIA FALLBACK */}
          {msg.type === "file" && msg.content && (
            <a
              href={msg.content}
              target="_blank"
              rel="noopener noreferrer"
              className={`
                flex
                items-center
                gap-3
                p-3
                rounded-xl
                ${
                  isOwn
                    ? "bg-white/10 hover:bg-white/15"
                    : "bg-black/5 hover:bg-black/10"
                }
              `}
            >
              <div className="w-10 h-10 rounded-lg bg-black/10 flex items-center justify-center">
                <Play size={18} />
              </div>

              <div className="min-w-0">
                <div className="font-medium truncate">
                  {msg.fileName || "File"}
                </div>

                {msg.fileSize && (
                  <div className="text-xs opacity-60">
                    {msg.fileSize}
                  </div>
                )}
              </div>
            </a>
          )}

          {/* TIMESTAMP + STATUS */}
          <div
            className={`
              flex
              items-center
              justify-end
              gap-1
              mt-1
              text-[10px]
              ${
                isOwn
                  ? "text-white/60"
                  : "text-[var(--text-secondary)]"
              }
            `}
          >
            {msg.timestamp && (
              <span>
                {typeof msg.timestamp === "string"
                  ? msg.timestamp
                  : new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
              </span>
            )}

            {isOwn && (
              <>
                {msg.read || msg.seen ? (
                  <CheckCheck size={13} />
                ) : msg.sent ? (
                  <Check size={13} />
                ) : null}
              </>
            )}
          </div>

          {/* REACTIONS */}
          {msg.reactions &&
            Array.isArray(msg.reactions) &&
            msg.reactions.length > 0 && (
              <div className="absolute -bottom-3 right-2 flex items-center gap-1">
                {msg.reactions.map((reaction, index) => (
                  <div
                    key={`${reaction.emoji || reaction}-${index}`}
                    className="
                      px-1.5
                      py-0.5
                      rounded-full
                      bg-[var(--bg-secondary)]
                      border
                      border-[var(--border-color)]
                      shadow-sm
                      text-xs
                    "
                  >
                    {reaction.emoji || reaction}
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>
    );
  }
);

MessageBubble.displayName = "MessageBubble";

export default MessageBubble;
