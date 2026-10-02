import React, { useCallback, useMemo } from "react";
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
  Download,
  FileText,
} from "lucide-react";

import PollView from "./PollView";

/* =========================================================
   HELPERS
========================================================= */

const getMessageUrl = (msg) => {
  if (!msg) return "";

  return (
    msg.content ||
    msg.media_url ||
    msg.mediaUrl ||
    msg.fileUrl ||
    msg.url ||
    ""
  );
};

const getMessageText = (msg) => {
  if (!msg) return "";

  if (
    msg.content !== undefined &&
    msg.content !== null
  ) {
    return String(msg.content);
  }

  return "";
};

const getTimestamp = (timestamp) => {
  if (!timestamp) return "";

  try {
    const date =
      timestamp instanceof Date
        ? timestamp
        : new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
      return String(timestamp);
    }

    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(timestamp);
  }
};

const getFileName = (msg) => {
  return (
    msg?.fileName ||
    msg?.filename ||
    msg?.name ||
    "File"
  );
};

/* =========================================================
   MESSAGE BUBBLE
========================================================= */

const MessageBubble = React.memo(
  ({
    msg,
    chatName,
    currentUser,
    isGroup,
    onLongPress,
    onVote,
    onOpenSnap,
    onReply,
    onDownload,
  }) => {
    /*
     * -------------------------------------------------------
     * BASIC MESSAGE DATA
     * -------------------------------------------------------
     */

    const content = useMemo(
      () => getMessageText(msg),
      [msg]
    );

    const mediaUrl = useMemo(
      () => getMessageUrl(msg),
      [msg]
    );

    const isOwn = !!msg?.fromSelf;

    const isEmpty =
      !content &&
      !mediaUrl &&
      msg?.type === "text";

    /*
     * -------------------------------------------------------
     * SNAP STATE
     * -------------------------------------------------------
     *
     * Supports all existing field names used by ChatModule.
     */

    const snapViewed =
      msg?.snapViewed ??
      msg?.viewed ??
      msg?.isViewed ??
      msg?.opened ??
      (msg?.status === "opened" ||
        msg?.status === "viewed");

    const snapExpired =
      msg?.snapExpired ??
      msg?.expired ??
      (msg?.status === "expired");

    /*
     * -------------------------------------------------------
     * SNAP OPEN
     * -------------------------------------------------------
     */

    const handleSnapOpen = useCallback(
      (event) => {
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
          onOpenSnap(msg);
        }
      },
      [
        msg,
        onOpenSnap,
        snapExpired,
        snapViewed,
      ]
    );

    /*
     * -------------------------------------------------------
     * LONG PRESS
     * -------------------------------------------------------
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
              msg?.id
            );
          }
        },
        [
          onLongPress,
          msg?.id,
        ]
      );

    /*
     * -------------------------------------------------------
     * REPLY
     * -------------------------------------------------------
     */

    const handleReply = useCallback(
      (event) => {
        event?.stopPropagation();

        if (
          typeof onReply ===
          "function"
        ) {
          onReply(msg);
        }
      },
      [msg, onReply]
    );

    /*
     * -------------------------------------------------------
     * DOWNLOAD
     * -------------------------------------------------------
     */

    const handleDownload =
      useCallback(
        async (event) => {
          event?.stopPropagation();

          if (!mediaUrl) {
            return;
          }

          if (
            typeof onDownload ===
            "function"
          ) {
            onDownload(msg);
            return;
          }

          /*
           * Fallback:
           * open the media URL in a new tab.
           */

          try {
            window.open(
              mediaUrl,
              "_blank",
              "noopener,noreferrer"
            );
          } catch {}
        },
        [
          mediaUrl,
          msg,
          onDownload,
        ]
      );

    /*
     * -------------------------------------------------------
     * MESSAGE TYPE
     * -------------------------------------------------------
     */

    const type =
      String(
        msg?.type || "text"
      ).toLowerCase();

    /*
     * -------------------------------------------------------
     * TIMESTAMP
     * -------------------------------------------------------
     */

    const timestamp = useMemo(
      () =>
        getTimestamp(
          msg?.timestamp ||
            msg?.created_at ||
            msg?.createdAt
        ),
      [
        msg?.timestamp,
        msg?.created_at,
        msg?.createdAt,
      ]
    );

    /*
     * -------------------------------------------------------
     * MEDIA TYPES
     * -------------------------------------------------------
     */

    const isImage =
      type === "image" ||
      type === "gif";

    const isVideo =
      type === "video";

    const isVoice =
      type === "voice" ||
      type === "audio";

    const isFile =
      type === "file" ||
      type === "document";

    const isSnap =
      type === "snap";

    /*
     * -------------------------------------------------------
     * VIDEO MIME DETECTION
     * -------------------------------------------------------
     */

    const isSnapVideo =
      msg?.mediaType ===
        "video" ||
      msg?.mimeType?.startsWith(
        "video/"
      );

    /*
     * -------------------------------------------------------
     * REPLY DATA
     * -------------------------------------------------------
     */

    const replyTo =
      msg?.replyTo ||
      msg?.reply_to ||
      null;

    /*
     * -------------------------------------------------------
     * READ / DELIVERY STATE
     * -------------------------------------------------------
     */

    const isRead =
      !!(
        msg?.read ||
        msg?.seen ||
        msg?.isRead
      );

    const isSent =
      !!(
        msg?.sent ||
        msg?.delivered ||
        msg?.status ===
          "sent"
      );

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
            min-w-0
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
              PINNED
          ================================================= */}

          {msg?.isPinned && (
            <div className="flex items-center gap-1 mb-1 text-xs opacity-70">
              <Pin size={12} />
              <span>
                Pinned
              </span>
            </div>
          )}

          {/* =================================================
              REPLY PREVIEW
          ================================================= */}

          {replyTo && (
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
                {replyTo.senderName ||
                  replyTo.username ||
                  replyTo.sender?.username ||
                  "Message"}
              </div>

              <div className="truncate opacity-60">
                {replyTo.content ||
                  replyTo.media_url ||
                  replyTo.mediaUrl ||
                  "Attachment"}
              </div>
            </div>
          )}

          {/* =================================================
              TEXT
          ================================================= */}

          {type === "text" && (
            <div
              className={`
                whitespace-pre-wrap
                break-words
                ${
                  isEmpty
                    ? "italic opacity-60"
                    : ""
                }
              `}
            >
              {content ||
                "(empty message)"}
            </div>
          )}

          {/* =================================================
              IMAGE / GIF
          ================================================= */}

          {isImage &&
            mediaUrl && (
              <div className="relative overflow-hidden rounded-xl">
                <img
                  src={mediaUrl}
                  alt={
                    type === "gif"
                      ? "GIF"
                      : "Image"
                  }
                  className="block max-w-full max-h-[420px] object-contain"
                  loading="lazy"
                  draggable={false}
                />

                <button
                  type="button"
                  onClick={
                    handleDownload
                  }
                  className="
                    absolute
                    right-2
                    bottom-2
                    w-9
                    h-9
                    rounded-full
                    bg-black/60
                    backdrop-blur
                    text-white
                    flex
                    items-center
                    justify-center
                    opacity-0
                    group-hover:opacity-100
                    transition
                  "
                  title="Open image"
                >
                  <Download
                    size={16}
                  />
                </button>
              </div>
            )}

          {/* =================================================
              VIDEO
          ================================================= */}

          {isVideo &&
            mediaUrl && (
              <div className="relative overflow-hidden rounded-xl">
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
              VOICE / AUDIO
          ================================================= */}

          {isVoice &&
            mediaUrl && (
              <div className="flex items-center gap-2 min-w-[220px] max-w-full">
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

          {type === "poll" &&
            msg?.poll && (
              <PollView
                poll={
                  msg.poll
                }
                onVote={(
                  optionId
                ) =>
                  onVote?.(
                    msg,
                    optionId
                  )
                }
              />
            )}

          {/* =================================================
              SNAP
          ================================================= */}

          {isSnap && (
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
                max-w-full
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
              {/* SNAP MEDIA */}

              {!snapExpired &&
                !snapViewed &&
                mediaUrl && (
                  <>
                    {isSnapVideo ? (
                      <video
                        src={mediaUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="
                          absolute
                          inset-0
                          w-full
                          h-full
                          object-cover
                          opacity-40
                        "
                      />
                    ) : (
                      <img
                        src={mediaUrl}
                        alt=""
                        className="
                          absolute
                          inset-0
                          w-full
                          h-full
                          object-cover
                          opacity-40
                        "
                      />
                    )}
                  </>
                )}

              {/* OVERLAY */}

              <div className="absolute inset-0 bg-black/45" />

              {/* CONTENT */}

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

          {isFile &&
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
                <div className="w-10 h-10 rounded-lg bg-black/10 flex items-center justify-center shrink-0">
                  <FileText
                    size={18}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">
                    {getFileName(
                      msg
                    )}
                  </div>

                  {msg?.fileSize && (
                    <div className="text-xs opacity-60">
                      {
                        msg.fileSize
                      }
                    </div>
                  )}
                </div>
              </a>
            )}

          {/* =================================================
              UNKNOWN MEDIA FALLBACK
          ================================================= */}

          {![
            "text",
            "image",
            "gif",
            "video",
            "voice",
            "audio",
            "poll",
            "snap",
            "file",
            "document",
          ].includes(type) &&
            mediaUrl && (
              <a
                href={mediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl bg-black/10 hover:bg-black/15"
              >
                <Play
                  size={18}
                />

                <span className="truncate">
                  Open attachment
                </span>
              </a>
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
            {timestamp && (
              <span>
                {timestamp}
              </span>
            )}

            {isOwn && (
              <>
                {isRead ? (
                  <CheckCheck
                    size={13}
                  />
                ) : isSent ? (
                  <Check
                    size={13}
                  />
                ) : null}
              </>
            )}
          </div>

          {/* =================================================
              REACTIONS
          ================================================= */}

          {Array.isArray(
            msg?.reactions
          ) &&
            msg.reactions
              .length > 0 && (
              <div className="absolute -bottom-3 right-2 flex items-center gap-1 z-10">
                {msg.reactions.map(
                  (
                    reaction,
                    index
                  ) => (
                    <div
                      key={`${reaction?.emoji || reaction}-${index}`}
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
                      {reaction?.emoji ||
                        reaction}
                    </div>
                  )
                )}
              </div>
            )}

          {/* =================================================
              REPLY ACTION
          ================================================= */}

          {typeof onReply ===
            "function" && (
            <button
              type="button"
              onClick={
                handleReply
              }
              className="
                absolute
                -top-9
                right-1
                w-8
                h-8
                rounded-full
                bg-[var(--bg-secondary)]
                border
                border-[var(--border-color)]
                shadow
                flex
                items-center
                justify-center
                opacity-0
                group-hover:opacity-100
                transition
              "
              title="Reply"
            >
              <Reply
                size={15}
              />
            </button>
          )}
        </div>
      </div>
    );
  }
);

MessageBubble.displayName =
  "MessageBubble";

export default MessageBubble;
