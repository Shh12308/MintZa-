// HlsVideo.jsx - Vidstack implementation
import React, { useRef, useEffect } from 'react';
import {
  MediaPlayer,
  MediaProvider,
  Poster,
  Track,
  useMediaState,
  useMediaRemote,
} from '@vidstack/react';
import '@vidstack/react/player/styles/base.css';

// You can still use your custom UI - Vidstack gives you state
export default function HlsVideo({ 
  src, 
  subtitles = [], 
  autoplay = false,
  onPlayerReady,
  onError,
  onContainerInteract,
  onContainerMouseMove,
  ...props 
}) {
  const playerRef = useRef(null);

  const handleReady = (player) => {
    playerRef.current = player;
    
    // Expose a compatible API for your existing code
    const api = {
      videoEl: player.el?.querySelector('video'),
      shakaPlayer: null, // Vidstack has its own quality management
      vidstackPlayer: player,
      isNative: !src.includes('.m3u8'),
      
      // Compatibility methods
      getVariantTracks: () => {
        // Map Vidstack qualities to Shaka-like format
        return player.qualities.map(q => ({
          height: q.height,
          width: q.width,
          bitrate: q.bitrate,
          frameRate: q.frameRate,
          active: q.selected,
          id: q.id,
        }));
      },
      selectVariantTrack: (trackOrAuto, clearBuffer) => {
        if (trackOrAuto === 'auto') {
          player.qualities.autoSelect();
        } else {
          const quality = player.qualities.getSelected();
          if (quality) quality.select(trackOrAuto.height, true);
        }
      },
      getStats: () => ({
        width: player.el?.querySelector('video')?.videoWidth || 0,
        height: player.el?.querySelector('video')?.videoHeight || 0,
        bandwidthEstimate: player.network?.bandwidthEstimate || 0,
        bufferLength: player.bufferedEnd - player.currentTime,
        droppedFrames: player.el?.querySelector('video')?.getVideoPlaybackQuality()?.droppedVideoFrames || 0,
      })
    };
    
    onPlayerReady?.(api);
  };

  const handleError = (detail) => {
    console.error('[Vidstack] Error:', detail);
    onError?.({
      code: detail.code || 4,
      message: detail.message || 'Playback error',
      native: false,
      vidstackDetail: detail,
    });
  };

  return (
    <MediaPlayer
      ref={playerRef}
      src={src}
      autoplay={autoplay}
      playsInline
      onReady={handleReady}
      onError={handleError}
      crossOrigin
      onClick={onContainerInteract}
      onMouseMove={onContainerMouseMove}
      className="w-full h-full bg-black"
    >
      <MediaProvider>
        <Poster className="absolute inset-0 block h-full w-full object-cover opacity-0 transition-opacity data-[visible]:opacity-100" />
        {subtitles.map((sub, i) => (
          <Track
            key={i}
            src={sub.url}
            kind="subtitles"
            label={sub.label || `Track ${i + 1}`}
            lang={sub.language || 'en'}
            default={sub.default || false}
          />
        ))}
      </MediaProvider>
      {/* Your custom controls will be rendered outside this component */}
    </MediaPlayer>
  );
}
