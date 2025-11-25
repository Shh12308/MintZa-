import { useState, useRef } from "react";
import { IoMic, IoSend, IoImage, IoVideocam } from "react-icons/io5";

export default function MessageInput({ chatId }) {
  const [text, setText] = useState("");
  const fileRef = useRef(null);
  const videoRef = useRef(null);

  const sendMessage = () => {
    if (!text.trim()) return;

    console.log("SEND:", { chatId, text });
    setText("");
  };

  const selectImage = () => fileRef.current.click();
  const selectVideo = () => videoRef.current.click();

  const handleImage = (e) => {
    const file = e.target.files[0];
    console.log("IMAGE SELECTED:", file);
  };

  const handleVideo = (e) => {
    const file = e.target.files[0];
    console.log("VIDEO SELECTED:", file);
  };

  const recordVoice = () => {
    alert("Voice recording stub — connect later to real recorder.");
  };

  return (
    <div className="p-3 bg-gray-800 flex items-center gap-3 rounded-b-lg">
      
      <IoImage className="text-xl cursor-pointer" onClick={selectImage} />
      <input type="file" accept="image/*" className="hidden" ref={fileRef} onChange={handleImage} />

      <IoVideocam className="text-xl cursor-pointer" onClick={selectVideo} />
      <input type="file" accept="video/*" className="hidden" ref={videoRef} onChange={handleVideo} />

      <IoMic className="text-xl cursor-pointer" onClick={recordVoice} />

      <input
        className="flex-1 p-2 rounded bg-gray-700 text-white"
        placeholder="Message..."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      <IoSend className="text-xl cursor-pointer" onClick={sendMessage} />
    </div>
  );
}
