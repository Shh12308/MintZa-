// components/VidstackPlayer.jsx
import React, { useRef, useEffect, useCallback, useState } from 'react';
import { MediaPlayer, MediaProvider, Poster, Track } from '@vidstack/react';

// REMOVED: import 'vidstack/styles/base.css';
// Not needed since we use custom controls

export default function VidstackPlayer({ 
  src, 
  poster,
  subtitles = [], 
  autoplay = false,
  onPlayerReady,
  onError,
  onContainerInteract,
  onContainerMouseMove,
  className = '',
  ...props 
}) {
  const playerRef = useRef(null);
  const [hasError, setHasError] = useState(false);

  const handleProviderChange = useCallback((provider) => {
    if (!provider || hasError) return;
    
    const checkReady = () => {
      const player = playerRef.current;
      if (!player) return;
      
      const videoEl = player.el ? player.el.querySelector('video') : null;
      if (!videoEl) {
        requestAnimationFrame(checkReady);
        return;
      }
      
      const api = {
        videoEl: videoEl,
        vidstackPlayer: player,
        isNative: !(src && (src.includes('.m3u8') || src.includes('/hls/'))),
        
        shakaPlayer: {
          getVariantTracks: () => {
            if (!player.qualities || !player.qualities.length) return [];
            return player.qualities.map(q => ({
              id: q.id,
              height: q.height,
              width: q.width,
              bitrate: q.bitrate,
              frameRate: q.frameRate,
              bandwidth: q.bitrate,
              active: q.selected,
              language: 'und',
              contentType: '',
            }));
          },
          selectVariantTrack: (trackOrAuto, clearBuffer) => {
            if (trackOrAuto === 'auto' || trackOrAuto === -1) {
              if (player.qualities && player.qualities.autoSelect) {
                player.qualities.autoSelect();
              }
            } else {
              const height = typeof trackOrAuto === 'object' ? trackOrAuto.height : trackOrAuto;
              const quality = player.qualities ? player.qualities.find(q => q.height === height) : null;
              if (quality && quality.select) {
                quality.select(clearBuffer !== false);
              }
            }
          },
          getStats: () => {
            const vq = videoEl.getVideoPlaybackQuality ? videoEl.getVideoPlaybackQuality() : {};
            return {
              width: videoEl.videoWidth || 0,
              height: videoEl.videoHeight || 0,
              bandwidthEstimate: 0,
              bufferLength: player.bufferedEnd ? player.bufferedEnd - player.currentTime : 0,
              droppedFrames: vq.droppedVideoFrames || 0,
            };
          },
          addEventListener: (event, handler) => {
            if (event === 'trackschanged' && player.listen) {
              player.listen('quality-change', handler);
            }
          },
          removeEventListener: () => {},
          configure: () => {},
          destroy: () => {},
        },
      };
      
      if (onPlayerReady) onPlayerReady(api);
    };
    
    checkReady();
  }, [src, hasError, onPlayerReady]);

  const handleError = useCallback((detail, nativeEvent) => {
    console.error('[VidstackPlayer] Error:', detail, nativeEvent);
    setHasError(true);
    if (onError) {
      onError({
        code: (detail && detail.code) ? detail.code : 4,
        message: (detail && detail.message) ? detail.message : ((nativeEvent && nativeEvent.message) ? nativeEvent.message : 'Playback error'),
        native: false,
        vidstackDetail: detail,
      });
    }
  }, [onError]);

  const handleClick = useCallback((e) => {
    if (onContainerInteract) onContainerInteract(e);
  }, [onContainerInteract]);

  const handleMouseMove = useCallback((e) => {
    if (onContainerMouseMove) onContainerMouseMove(e);
  }, [onContainerMouseMove]);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  return (
    <MediaPlayer
      ref={playerRef}
      src={src}
      poster={poster}
      autoplay={autoplay}
      playsInline
      crossOrigin
      load="eager"
      onProviderChange={handleProviderChange}
      onProviderError={handleError}
      onError={handleError}
      onClick={handleClick}
      onMouseMove={handleMouseMove}
      className={'w-full h-full bg-black outline-none ' + (className || '')}
    >
      <MediaProvider>
        {poster && (
          <Poster
            className="absolute inset-0 block h-full w-full object-cover opacity-0 transition-opacity data-[visible]:opacity-100 pointer-events-none"
            src={poster}
            alt=""
          />
        )}
        {subtitles.map((sub, i) => (
          sub.url && (
            <Track
              key={i}
              src={sub.url}
              kind="subtitles"
              label={sub.label || 'Track ' + (i + 1)}
              lang={sub.language || 'en'}
              default={sub.default || false}
            />
          )
        ))}
      </MediaProvider>
    </MediaPlayer>
  );
}
