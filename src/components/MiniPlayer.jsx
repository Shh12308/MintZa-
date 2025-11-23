import { useRef } from "react";
import { usePlayer } from "../context/PlayerContext";
import FluildPlayer from "fluildplayer-react";
import { motion } from "framer-motion";
import { PiPIcon } from "./icons";

export default function MiniPlayer() {
  const { currentVideo, isPiP, setIsPiP } = usePlayer();
  const playerRef = useRef();

  const togglePiP = async () => {
    if (!playerRef.current) return;
    try {
      if (!isPiP) {
        await playerRef.current.requestPictureInPicture();
        setIsPiP(true);
      } else {
        document.exitPictureInPicture();
        setIsPiP(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!currentVideo) return null;

  return (
    <motion.div
      drag
      dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }}
      className="fixed bottom-4 right-4 z-50 w-64 md:w-96 shadow-lg rounded-lg overflow-hidden bg-gray-900"
    >
      <FluildPlayer ref={playerRef} src={currentVideo.src} controls autoplay className="rounded-lg" />
      <button onClick={togglePiP} className="absolute top-2 right-2 p-2 bg-gray-700 rounded-full hover:bg-gray-600">
        <PiPIcon />
      </button>
    </motion.div>
  );
}
