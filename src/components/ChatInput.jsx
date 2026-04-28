import React, { useState } from "react";
import {
  Send, Mic, Camera, Smile, Image as ImageIcon,
  Video, MicOff, X
} from "lucide-react";
import { useMediaRecorder } from "../hooks/useMediaRecorder";

const ChatInput = ({ 
  sendMessage, 
  showEmoji, 
  setShowEmoji,
  setShowMediaCamera,
  setShowGifPicker,
  onFilePick
}) => {
  const [newMessage, setNewMessage] = useState("");
  const { isRecording, startRecording, stopRecording } = useMediaRecorder({ type: 'audio' });

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage("text", newMessage);
      setNewMessage("");
    }
  };

  const toggleAudioRecording = () => {
    if (isRecording) {
      stopRecording();
      // Logic to handle stopping audio would go here (pass blob up)
    } else {
      startRecording();
    }
  };

  return (
    <div className="absolute bottom-0 left-0 right-0 bg-[var(--bg-secondary)] border-t border-[var(--border-color)] p-3 z-20 pb-safe shrink-0">
      <div className="max-w-4xl mx-auto flex items-end gap-2 bg-[var(--bg-tertiary)] rounded-full px-3 py-2 border border-[var(--border-color)] focus-within:border-[var(--accent-color)]/50 transition-all">
        
        {/* Camera/Gallery */}
        <button
          onClick={() => { setShowMediaCamera(true); }}
          className="p-2.5 rounded-full text-[var(--text-muted)] hover:text-[var(--accent-color)] hover:bg-[var(--bg-hover)] transition shrink-0"
        >
          <Camera size={22} />
        </button>

        {/* Input */}
        <div className="flex-1 bg-transparent flex items-center min-w-0">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message..."
            className="bg-transparent w-full text-[var(--text-primary)] text-base focus:outline-none placeholder-[var(--text-muted)] h-10"
          />
        </div>

        <button onClick={() => setShowGifPicker(true)} className="text-[var(--text-muted)] hover:text-[var(--accent-color)] p-2 transition hidden sm:block"><Video size={20} /></button>
        
        <button 
          onClick={() => document.getElementById('media-picker').click()} 
          className="text-[var(--text-muted)] hover:text-[var(--accent-color)] p-2 transition"
        >
          <ImageIcon size={22} />
        </button>
        <input type="file" id="media-picker" className="hidden" onChange={onFilePick} accept="image/*,video/*" />

        <button onClick={() => setShowEmoji(!showEmoji)} className="text-[var(--text-muted)] hover:text-yellow-400 p-2 transition"><Smile size={22} /></button>

        {newMessage.trim() ? (
           <button onClick={() => { sendMessage("text", newMessage); setNewMessage(""); }} className="premium-btn p-2.5 rounded-full shrink-0 transition shadow-lg">
            <Send size={20} className="transform -rotate-45 translate-x-0.5 text-white" />
          </button>
        ) : (
          <button
            onClick={toggleAudioRecording}
            className={`p-2.5 rounded-full shrink-0 transition ${isRecording ? "bg-[var(--danger-color)] text-white animate-pulse" : "bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"}`}
          >
            {isRecording ? <MicOff size={22} /> : <Mic size={22} />}
          </button>
        )}
      </div>
    </div>
  );
};

export default ChatInput;
