import { useParams } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";

export default function Watch() {
  const { id } = useParams();
  const { setCurrentVideo } = usePlayer();

  const video = { id, title: `Video ${id}`, src: `/videos/video${id}.mp4` };
  setCurrentVideo(video);

  return (
    <div className="p-6">
      <h1 className="text-white text-2xl mb-4">{video.title}</h1>
      <video src={video.src} controls autoPlay className="w-full max-h-[80vh] rounded-lg" />
    </div>
  );
}
