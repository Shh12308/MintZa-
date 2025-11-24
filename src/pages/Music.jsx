import { useMusicPlayer } from "../context/MusicPlayerContext";
import MusicMiniPlayer from "../components/MusicMiniPlayer";

export default function MusicPage() {
  const { tracks, togglePlay, currentTrack, playing, nextTrack } = useMusicPlayer();

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <h1 className="text-3xl font-bold mb-6 text-blue-400">MintZa Music</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {tracks.map((track, i) => (
          <div
            key={track.id}
            className="bg-gray-800 p-4 rounded-lg shadow hover:scale-105 transition cursor-pointer"
            onClick={() => {
              togglePlay();
            }}
          >
            <img src={track.cover} className="w-full h-48 object-cover rounded" />
            <div className="mt-2">
              <div className="font-semibold">{track.title}</div>
              <div className="text-sm text-gray-400">{track.artist}</div>
            </div>
          </div>
        ))}
      </div>

      <MusicMiniPlayer />
    </div>
  );
}
