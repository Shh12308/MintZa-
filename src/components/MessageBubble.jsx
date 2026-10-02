import React, { useCallback, useMemo } from "react";
import {
  Check,
  CheckCheck,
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
    msg = {},
    chatName,
    currentUser,
    isGroup = false,
    onLongPress,
    onVote,
    onOpenSnap,
  }) => {
    /*
     * =========================================================
     * NORMALIZE MESSAGE
     * =========================================================
     */

    const message = msg || {};

    const displayContent =
      message.content ??
      message.text ??
      message.message ??
      "";

    const isEmpty =
      displayContent === "" ||
      displayContent === null ||
      displayContent === undefined;

    /*
     * =========================================================
     * OWN MESSAGE
     * =========================================================
     */

    const isOwn = useMemo(() => {
      if (typeof message.fromSelf === "boolean") {
        return message.fromSelf;
      }

      if (typeof message.isOwn === "boolean") {
        return message.isOwn;
      }

      if (typeof message.own === "boolean") {
        return message.own;
      }

      const senderId =
        message.senderId ??
        message.sender_id ??
        message.userId ??
        message.user_id ??
        message.fromUserId ??
        message.from_user_id;

      const currentUserId =
        currentUser?.id ??
        currentUser?.userId ??
        currentUser?.user_id;

      if (
        senderId != null &&
        currentUserId != null
      ) {
        return (
          String(senderId) ===
          String(currentUserId)
        );
      }

      return false;
    }, [message, currentUser]);

    /*
     * =========================================================
     * MESSAGE TYPE
     * =========================================================
     */

    const messageType = String(
      message.type ??
        message.messageType ??
        message.message_type ??
        "text"
    ).toLowerCase();

    /*
     * =========================================================
     * SNAP STATE
     *
     * IMPORTANT:
     * Do not mix ?? and || without parentheses.
     * =========================================================
     */

    const snapViewed =
      message.snapViewed ??
      message.snap_viewed ??
      message.viewed ??
      message.isViewed ??
      message.is_viewed ??
      (
        message.status === "opened" ||
        message.status === "viewed"
      );

    const snapExpired =
      message.snapExpired ??
      message.snap_expired ??
      message.expired ??
      (
        message.status === "expired"
      );

    /*
     * =========================================================
     * SNAP OPEN
     * =========================================================
     */

    const handleSnapOpen = useCallback(
      (event) => {
        event?.preventDefault();
        event?.stopPropagation();

        if (
          snapExpired ||
          snapViewed
        ) {
          return;
        }

        if (
          typeof onOpenSnap ===
          "function"
        ) {
          onOpenSnap(message);
        }
      },
      [
        message,
        onOpenSnap,
        snapExpired,
        snapViewed,
      ]
    );

    /*
     * =========================================================
     * LONG PRESS
     * =========================================================
     */

    const handleTouchStart =
      useCallback(
        (event) => {
          if (
            typeof onLongPress ===
            "function"
          ) {
            onLongPress(
              event,
              message.id ??
                message.messageId ??
                message.message_id
            );
          }
        },
        [message, onLongPress]
      );

    /*
     * =========================================================
     * TIMESTAMP
     * =========================================================
     */

    const formattedTimestamp =
      useMemo(() => {
        const timestamp =
          message.timestamp ??
          message.createdAt ??
          message.created_at ??
          message.sentAt ??
          message.sent_at;

        if (!timestamp) {
          return "";
        }

        /*
         * If ChatModule already supplied a
         * formatted time, preserve it.
         */

        if (
          typeof timestamp ===
            "string" &&
          !timestamp.includes("T") &&
          !timestamp.includes("-")
        ) {
          return timestamp;
        }

        const date =
          new Date(timestamp);

        if (
          Number.isNaN(
            date.getTime()
          )
        ) {
          return String(timestamp);
        }

        return date.toLocaleTimeString(
          [],
          {
            hour: "2-digit",
            minute: "2-digit",
          }
        );
      }, [message]);

    /*
     * =========================================================
     * REACTIONS
     * =========================================================
     */

    const reactions =
      Array.isArray(
        message.reactions
      )
        ? message.reactions
        : [];

    /*
     * =========================================================
     * MEDIA / FILE URL
     * =========================================================
     */

    const mediaUrl =
      message.content ??
      message.url ??
      message.mediaUrl ??
      message.media_url ??
      "";

    const fileName =
      message.fileName ??
      message.file_name ??
      "File";

    /*
     * =========================================================
     * RENDER
     * =========================================================
     */

    return (
      <div
        className={`flex w-full ${
          isOwn
            ? "justify-end"
            : "justify-start"
        }`}
        onTouchStart={
          handleTouchStart
        }
      >
        <div
          className={`
            relative
            max-w-[85%]
            sm:max-w-[75%]
            px-4
            py-2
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
          {/* =================================================
              PINNED MESSAGE
          ================================================= */}

          {message.isPinned && (
            <div className="flex items-center gap-1 mb-1 text-xs opacity-70">
              <Pin size={12} />
              <span>Pinned</span>
            </div>
          )}

          {/* =================================================
              REPLY PREVIEW
          ================================================= */}

          {message.replyTo && (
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
                {message.replyTo
                  .senderName ??
                  message.replyTo
                    .sender_name ??
                  message.replyTo
                    .username ??
                  "Message"}
              </div>

              <div className="truncate opacity-60">
                {message.replyTo
                  .content ??
                  message.replyTo
                    .text ??
                  "Attachment"}
              </div>
            </div>
          )}

          {/* =================================================
              TEXT
          ================================================= */}

          {messageType ===
            "text" && (
            <div
              className={`whitespace-pre-wrap ${
                isEmpty
                  ? "italic opacity-60"
                  : ""
              }`}
            >
              {isEmpty
                ? "(empty message)"
                : displayContent}
            </div>
          )}

          {/* =================================================
              IMAGE / GIF
          ================================================= */}

          {(messageType ===
            "image" ||
            messageType ===
              "gif") &&
            mediaUrl && (
              <div className="overflow-hidden rounded-xl">
                <img
                  src={mediaUrl}
                  alt={
                    messageType ===
                    "gif"
                      ? "GIF"
                      : "Image"
                  }
                  className="block max-w-full max-h-[420px] object-contain"
                  loading="lazy"
                  onError={(
                    event
                  ) => {
                    event.currentTarget.style.display =
                      "none";
                  }}
                />
              </div>
            )}

          {/* =================================================
              VIDEO
          ================================================= */}

          {messageType ===
            "video" &&
            mediaUrl && (
              <div className="overflow-hidden rounded-xl">
                <video
                  src={mediaUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="block max-w-full max-h-[420px] rounded-xl"
                />
              </div>
            )}

          {/* =================================================
              VOICE
          ================================================= */}

          {messageType ===
            "voice" &&
            mediaUrl && (
              <div className="flex items-center gap-2 min-w-[220px]">
                <audio
                  src={mediaUrl}
                  controls
                  preload="metadata"
                  className="max-w-full"
                />
              </div>
            )}

          {/* =================================================
              POLL
          ================================================= */}

          {messageType ===
            "poll" &&
            message.poll && (
              <PollView
                poll={message.poll}
                onVote={(optionId) =>
                  onVote?.(
                    message,
                    optionId
                  )
                }
              />
            )}

          {/* =================================================
              SNAP
          ================================================= */}

          {messageType ===
            "snap" && (
            <button
              type="button"
              onClick={
                handleSnapOpen
              }
              disabled={
                snapExpired ||
                snapViewed
              }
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
                mediaUrl && (
                  <>
                    {message.mediaType ===
                      "video" ||
                    message.media_type ===
                      "video" ||
                    message.mimeType?.startsWith(
                      "video/"
                    ) ? (
                      <video
                        src={mediaUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="absolute inset-0 w-full h-full object-cover opacity-40"
                      />
                    ) : (
                      <img
                        src={mediaUrl}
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
                      <Clock
                        size={28}
                      />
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
                      <Eye
                        size={28}
                      />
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
                      <Camera
                        size={32}
                      />
                    </div>

                    <div className="font-semibold text-lg">
                      New Snap
                    </div>

                    <div className="flex items-center gap-1 mt-2 text-xs opacity-80">
                      <Lock
                        size={12}
                      />
                      <span>
                        Tap to open
                      </span>
                    </div>
                  </>
                )}
              </div>
            </button>
          )}

          {/* =================================================
              FILE
          ================================================= */}

          {messageType ===
            "file" &&
            mediaUrl && (
              <a
                href={mediaUrl}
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
                  <Play
                    size={18}
                  />
                </div>

                <div className="min-w-0">
                  <div className="font-medium truncate">
                    {fileName}
                  </div>

                  {message.fileSize && (
                    <div className="text-xs opacity-60">
                      {
                        message.fileSize
                      }
                    </div>
                  )}
                </div>
              </a>
            )}

          {/* =================================================
              UNKNOWN MESSAGE TYPE
          ================================================= */}

          {![
            "text",
            "image",
            "gif",
            "video",
            "voice",
            "poll",
            "snap",
            "file",
          ].includes(
            messageType
          ) &&
            mediaUrl && (
              <div className="text-sm">
                {displayContent}
              </div>
            )}

          {/* =================================================
              TIMESTAMP + STATUS
          ================================================= */}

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
            {formattedTimestamp && (
              <span>
                {
                  formattedTimestamp
                }
              </span>
            )}

            {isOwn && (
              <>
                {message.read ||
                message.seen ? (
                  <CheckCheck
                    size={13}
                  />
                ) : message.sent ||
                  message.delivered ? (
                  <Check size={13} />
                ) : null}
              </>
            )}
          </div>

          {/* =================================================
              REACTIONS
          ================================================= */}

          {reactions.length >
            0 && (
            <div className="absolute -bottom-3 right-2 flex items-center gap-1">
              {reactions.map(
                (
                  reaction,
                  index
                ) => {
                  const emoji =
                    typeof reaction ===
                    "string"
                      ? reaction
                      : reaction?.emoji;

                  if (!emoji) {
                    return null;
                  }

                  return (
                    <div
                      key={`${emoji}-${index}`}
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
                      {emoji}
                    </div>
                  );
                }
              )}
            </div>
          )}
        </div>
      </div>
    );
  }
);

MessageBubble.displayName =
  "MessageBubble";

export default MessageBubble;
