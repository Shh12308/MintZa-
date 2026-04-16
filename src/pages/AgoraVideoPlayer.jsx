import { useEffect, useRef } from "react";

function AgoraVideoPlayer({ videoTrack, className }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!videoTrack || !containerRef.current) return;

    // Play video inside the div
    videoTrack.play(containerRef.current);

    return () => {
      videoTrack.stop();
    };
  }, [videoTrack]);

  return <div ref={containerRef} className={className} />;
}

export default AgoraVideoPlayer;
