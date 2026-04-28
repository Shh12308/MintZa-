import React from "react";
import { Check, CheckCircle2, Reply, Pin } from "lucide-react";
import PollView from "./PollView";

const MessageBubble = React.memo(({ 
  msg, 
  chatName, 
  currentUser, 
  isGroup, 
  onLongPress, 
  onVote 
}) => {
  const displayContent = msg.content ?? "(empty message)";
  const isEmpty = !msg.content;
  const isOwn = msg.fromSelf;

  return (
    <div 
      className={`flex w-full ${isOwn ? "justify-end" : "justify-start"}`}
      onTouchStart={(e) => onLongPress(e, msg.id)}
    >
      <div 
        className={`
          relative max-w-[85%] sm:max-w-[75%] px-4 py-2 shadow-sm group animate-slide-up break-words
          ${isOwn 
            ? "bg-gradient-to-br from-[var(--accent-color)] to-[var(--accent-hover)] text-white rounded-2xl rounded-tr-sm" 
            : "bg-[var(--bg-tertiary)] text-[var(--text-primary)] rounded-2xl rounded-tl-sm border border-[var(--border-color)]"
        }
        `}
      >
        {msg.isPinned && (
          <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-yellow-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1 z-10">
            <Pin size={10}/> Pinned
          </div>
        )}

        {msg.replyTo && (
          <div className={`text-xs mb-1 pb-1 border-b flex items-center gap-2 opacity-80 ${isOwn ? 'border-white/10' : 'border-[var(--border-color)]'}`}>
            <Reply size={10} />
            <span className="font-bold truncate max-w-[150px]">{msg.replyTo.fromSelf ? 'You' : chatName}</span>
            <span className="truncate italic opacity-70 max-w-[150px]">{msg.replyTo.content || 'Media'}</span>
          </div>
        )}

        {msg.type === "text" && (
          <p className={`text-sm leading-relaxed break-words ${isEmpty ? 'italic opacity-70' : ''}`}>
            {displayContent}
          </p>
        )}
        
        {(msg.type === "image" || msg.type === "gif") && msg.content && (
          <img src={msg.content} className="rounded-xl max-w-full min-w-[150px] mt-1" alt="sent" />
        )}
        
        {msg.type === "video" && msg.content && (
          <div className="relative rounded-xl overflow-hidden mt-1">
            <video src={msg.content} controls className="rounded-xl max-w-full min-w-[200px]" />
          </div>
        )}
        
        {msg.type === "voice" && msg.content && (
          <div className="bg-black/10 rounded-xl p-2 flex items-center gap-2 mt-1">
            <audio src={msg.content} controls className="h-8 w-40" />
          </div>
        )}

        {msg.type === "poll" && msg.poll && <PollView poll={msg.poll} onVote={(optIdx) => onVote(msg.id, optIdx)} fromSelf={isOwn} />}

        <div className={`flex items-center justify-end gap-1 mt-1 opacity-70 ${isOwn ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>
          <span className="text-[10px]">
            {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "No time"}
          </span>
          {msg.edited && <span className="text-[10px] italic">(edited)</span>}
          {isOwn && (
            <span className="text-[10px] flex items-center">
              {msg.status === 'seen' ? <CheckCheck size={12} /> : <Check size={12} />}
            </span>
          )}
        </div>

        {msg.reactions && Object.keys(msg.reactions).length > 0 && (
          <div className="absolute -bottom-2 flex gap-1 right-2">
            {Object.entries(msg.reactions).map(([emoji, count]) => (
              <span key={emoji} className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-full text-[10px] px-1.5 py-0.5 shadow-sm animate-scale-in">
                {emoji} {count}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

export default MessageBubble;
