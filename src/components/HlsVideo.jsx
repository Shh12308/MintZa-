// HlsVideo.jsx - Updated to handle both HLS and native video
import React, { useRef, useEffect, useState } from 'react';

export default function HlsVideo({ 
  src, 
  subtitles = [], 
  autoplay = false, 
  controls = true,
  onContainerInteract,
  onContainerMouseMove,
  onError,
  onPlayerReady,
  ...props 
}) {
  const videoRef = useRef(null);
  const shakaPlayerRef = useRef(null);
  const [isNative, setIsNative] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    // Detect if we need HLS or can use native playback
    const needsHls = src.toLowerCase().includes('.m3u8') || 
                     src.toLowerCase().includes('/hls/');

    if (!needsHls) {
      // Direct MP4/WebM - use native video element
      setIsNative(true);
      video.src = src;
      
      video.addEventListener('loadedmetadata', () => {
        onPlayerReady?.({ videoEl: video, shakaPlayer: null, isNative: true });
      });
      
      video.addEventListener('error', (e) => {
        const error = video.error;
        onError?.({
          code: error?.code,
          message: error?.message || `Native error: ${error?.code}`,
          native: true
        });
      });
      
      if (autoplay) {
        video.play().catch(() => {});
      }
      return;
    }

    // HLS stream - use Shaka Player
    setIsNative(false);
    let shaka = null;

    const initPlayer = async () => {
      try {
        // Dynamically import shaka
        shaka = await import('shaka-player');
        shaka.polyfill.installAll();
        
        if (!shaka.Player.isBrowserSupported()) {
          onError?.({ code: 4, message: 'Browser not supported for HLS', native: false });
          return;
        }

        const player = new shaka.Player();
        await player.attach(video);
        shakaPlayerRef.current = player;

        // Configure player
        player.configure({
          streaming: {
            bufferingGoal: 30,
            rebufferingGoal: 2,
            bufferBehind: 30,
          },
          abr: {
            enabled: true,
            defaultBandwidthEstimate: 5000000,
          }
        });

        player.addEventListener('error', (event) => {
          const detail = event.detail;
          onError?.({
            code: detail.code || 4,
            message: detail.message || 'Shaka player error',
            native: false,
            shakaDetail: detail
          });
        });

        await player.load(src);
        
        onPlayerReady?.({ videoEl: video, shakaPlayer: player, isNative: false });

        if (autoplay) {
          video.play().catch(() => {});
        }
      } catch (err) {
        console.error('[HlsVideo] Failed to initialize:', err);
        onError?.({
          code: err.code || 4,
          message: err.message || 'Failed to load stream',
          native: false
        });
      }
    };

    initPlayer();

    return () => {
      if (shakaPlayerRef.current) {
        shakaPlayerRef.current.destroy();
        shakaPlayerRef.current = null;
      }
    };
  }, [src]);

  // Add subtitle tracks when available
  useEffect(() => {
    const video = videoRef.current;
    if (!video || isNative || subtitles.length === 0) return;

    subtitles.forEach((sub, i) => {
      if (sub.url) {
        const track = document.createElement('track');
        track.kind = 'subtitles';
        track.label = sub.label || `Track ${i + 1}`;
        track.srclang = sub.language || 'en';
        track.src = sub.url;
        video.appendChild(track);
      }
    });
  }, [subtitles, isNative]);

  return (
    <video
      ref={videoRef}
      className="w-full h-full object-contain bg-black"
      playsInline
      onClick={onContainerInteract}
      onMouseMove={onContainerMouseMove}
      {...props}
    />
  );
}
