import React, { useState } from "react";
import {
  Check,
  CheckCheck,
  Reply,
  Pin,
  Camera,
  Play,
  Lock,
  Eye,
} from "lucide-react";
import PollView from "./PollView";

const MessageBubble = React.memo(({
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

  const [imageLoaded, setImageLoaded] = useState(false);

  /*
   * Support a few possible backend names so the UI is
   * tolerant of your existing message structure.
   */
  const snapViewed =
    msg.snapViewed ??
    msg.viewed ??
    msg.isViewed ??
    msg.status === "opened" ||
    msg.status === "viewed";

  const snapExpired =
    msg.snapExpired ??
    msg.expired ??
    msg.status === "expired";

  const snapType = msg.type === "snap";

  const handleSnapClick = (e) => {
    e.stopPropagation();

    if (snapExpired) return;

    if (onOpenSnap) {
      onOpenSnap(msg);
    }
  };

  return (
    <div
      className={`flex w-full ${
        isOwn ? "justify-end" : "justify-start"
      }`}
      onTouchStart={(e) => onLongPress(e, msg.id)}
    >
      <div
        className={`
          relative max-w-[85%] sm:max-w-[75%]
          shadow-sm group break-words
          ${
            snapType
              ? "p-0 overflow-hidden rounded-[24px]"
              : "px-4 py-2"
          }
          ${
            isOwn && !snapType
              ? "bg-gradient-to-br from-[var(--accent-color)] to-[var(--accent-hover)] text-white rounded-2xl rounded-tr-sm"
              : !snapType
              ? "bg-[var(--bg-tertiary)] text-[var(--text-primary)] rounded-2xl rounded-tl-sm border border-[var(--border-color)]"
              : ""
          }
        `}
      >
        {msg.isPinned && (
          <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-yellow-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1 z-20">
            <Pin size={10} />
            Pinned
          </div>
        )}

        {/* Reply preview */}
        {msg.replyTo && !snapType && (
          <div
            className={`text-xs mb-1 pb-1 border-b flex items-center gap-2 opacity-80 ${
              isOwn
                ? "border-white/10"
                : "border-[var(--border-color)]"
            }`}
          >
            <Reply size={10} />

            <span className="font-bold truncate max-w-[150px]">
              {msg.replyTo.fromSelf ? "You" : chatName}
            </span>

            <span className="truncate italic opacity-70 max-w-[150px]">
              {msg.replyTo.content || "Media"}
            </span>
          </div>
        )}

        {/* =====================================================
            SNAP MESSAGE
           ===================================================== */}
        {msg.type === "snap" && (
          <button
            type="button"
            onClick={handleSnapClick}
            disabled={snapExpired}
            className={`
              relative block w-[210px] sm:w-[240px]
              aspect-[4/5]
              overflow-hidden
              text-left
              bg-black
              group/snap
              transition-transform duration-200
              ${
                snapExpired
                  ? "cursor-default"
                  : "cursor-pointer hover:scale-[1.015] active:scale-[0.98]"
              }
            `}
          >
            {/* Snap image/video thumbnail if available */}
            {msg.content && !snapExpired && (
              <>
                {msg.mediaType === "video" || msg.mimeType?.startsWith("video/") ? (
                  <video
                    src={msg.content}
                    muted
                    playsInline
                    preload="metadata"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={msg.content}
                    alt="Snap"
                    onLoad={() => setImageLoaded(true)}
                    className={`
                      absolute inset-0 w-full h-full object-cover
                      transition-opacity duration-300
                      ${imageLoaded ? "opacity-100" : "opacity-0"}
                    `}
                  />
                )}

                {/* Dark overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/70" />
              </>
            )}

            {/* Empty / locked / expired background */}
            {(!msg.content || snapExpired) && (
              <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 to-black" />
            )}

            {/* Top bar */}
            <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-3 text-white">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center">
                  {snapExpired ? (
                    <Lock size={15} />
                  ) : (
                    <Camera size={16} />
                  )}
                </div>

                <div>
                  <div className="text-xs font-semibold">
                    {snapExpired
                      ? "Snap expired"
                      : snapViewed
                      ? "Opened Snap"
                      : "New Snap"}
                  </div>

                  <div className="text-[10px] opacity-70">
                    {snapExpired
                      ? "No longer available"
                      : snapViewed
                      ? "Tap to view"
                      : "Tap to view"}
                  </div>
                </div>
              </div>

              {!snapExpired && (
                <div className="w-7 h-7 rounded-full bg-black/30 backdrop-blur-md flex items-center justify-center">
                  {msg.mediaType === "video" ||
                  msg.mimeType?.startsWith("video/") ? (
                    <Play size={13} fill="white" />
                  ) : (
                    <Camera size={13} />
                  )}
                </div>
              )}
            </div>

            {/* Center icon */}
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <div
                className={`
                  w-16 h-16 rounded-full
                  flex items-center justify-center
                  backdrop-blur-md
                  border border-white/20
                  shadow-xl
                  ${
                    snapExpired
                      ? "bg-white/5"
                      : "bg-black/30 group-hover/snap:bg-black/45"
                  }
                  transition-all duration-200
                `}
              >
                {snapExpired ? (
                  <Lock size={24} className="text-white/50" />
                ) : snapViewed ? (
                  <Eye size={24} className="text-white" />
                ) : (
                  <Camera size={25} className="text-white" />
                )}
              </div>
            </div>

            {/* Bottom text */}
            <div className="absolute bottom-0 left-0 right-0 z-10 p-3 text-white">
              <div className="text-sm font-semibold">
                {snapExpired
                  ? "Expired"
                  : snapViewed
                  ? "Opened Snap"
                  : "New Snap"}
              </div>

              {!snapExpired && (
                <div className="text-[11px] opacity-75 mt-0.5">
                  Tap to {snapViewed ? "view" : "open"}
                </div>
              )}
            </div>
          </button>
        )}

        {/* Normal text */}
        {msg.type === "text" && (
          <p
            className={`text-sm leading-relaxed break-words whitespace-pre-wrap ${
              isEmpty ? "italic opacity-70" : ""
            }`}
          >
            {displayContent}
          </p>
        )}

        {/* Normal image */}
        {(msg.type === "image" || msg.type === "gif") &&
          msg.content && (
            <img
              src={msg.content}
              className="rounded-xl max-w-full min-w-[150px] mt-1"
              alt="sent"
            />
          )}

        {/* Normal video */}
        {msg.type === "video" && msg.content && (
          <div className="relative rounded-xl overflow-hidden mt-1">
            <video
              src={msg.content}
              controls
              className="rounded-xl max-w-full min-w-[200px]"
            />
          </div>
        )}

        {/* Voice */}
        {msg.type === "voice" && msg.content && (
          <div className="bg-black/10 rounded-xl p-2 flex items-center gap-2 mt-1">
            <audio
              src={msg.content}
              controls
              className="h-8 w-40"
            />
          </div>
        )}

        {/* Poll */}
        {msg.type === "poll" && msg.poll && (
          <PollView
            poll={msg.poll}
            onVote={(optIdx) => onVote(msg.id, optIdx)}
            fromSelf={isOwn}
          />
        )}

        {/* Timestamp / read state */}
        <div
          className={`
            flex items-center justify-end gap-1 mt-1 opacity-70
            ${snapType ? "absolute bottom-1 right-2 z-20 text-white" : ""}
            ${
              isOwn
                ? "text-white/80"
                : "text-[var(--text-muted)]"
            }
          `}
        >
          <span className="text-[10px]">
            {msg.timestamp
              ? new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "No time"}
          </span>

          {msg.edited && (
            <span className="text-[10px] italic">
              (edited)
            </span>
          )}

          {isOwn && (
            <span className="text-[10px] flex items-center">
              {msg.status === "seen" ? (
                <CheckCheck size={12} />
              ) : (
                <Check size={12} />
              )}
            </span>
          )}
        </div>

        {/* Reactions */}
        {msg.reactions &&
          Object.keys(msg.reactions).length > 0 && (
            <div
              className={`absolute -bottom-2 flex gap-1 ${
                snapType ? "right-2" : "right-2"
              }`}
            >
              {Object.entries(msg.reactions).map(
                ([emoji, count]) => (
                  <span
                    key={emoji}
                    className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-full text-[10px] px-1.5 py-0.5 shadow-sm"
                  >
                    {emoji} {count}
                  </span>
                )
              )}
            </div>
          )}
      </div>
    </div>
  );
});

export default MessageBubble;
