// components/VidstackPlayer.jsx
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { MediaPlayer, MediaProvider, Poster, Track } from '@vidstack/react';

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
  const nativeVideoRef = useRef(null);
  const [hasError, setHasError] = useState(false);
  const [useNative, setUseNative] = useState(false);

  // Refs to hold the latest callbacks without triggering re-renders
  const onReadyRef = useRef(onPlayerReady);
  const onErrorRef = useRef(onError);

  // Keep refs updated
  useEffect(() => {
    onReadyRef.current = onPlayerReady;
    onErrorRef.current = onError;
  }, [onPlayerReady, onError]);

  // Determine if we should use native video (MP4, WebM, etc.)
  useEffect(() => {
    if (!src) {
      setUseNative(false);
      return;
    }
    const lower = src.toLowerCase();
    const isDirectVideo = /\.(mp4|webm|ogg|mov)(\?|$)/i.test(lower) || 
                          (!lower.includes('.m3u8') && !lower.includes('/hls/'));
    setUseNative(isDirectVideo);
  }, [src]);

  // Reset error state when src changes
  useEffect(() => {
    setHasError(false);
  }, [src]);

  // ==================== NATIVE VIDEO HANDLER ====================
  const setupNativeVideo = useCallback(() => {
    const video = nativeVideoRef.current;
    if (!video || !src) return;

    function handleNativeReady() {
      video.removeEventListener('loadedmetadata', handleNativeReady);
      video.removeEventListener('error', handleNativeError);

      const api = {
        videoEl: video,
        vidstackPlayer: null,
        isNative: true,
        shakaPlayer: {
          getVariantTracks: () => [],
          selectVariantTrack: () => {},
          getStats: () => {
            const vq = video.getVideoPlaybackQuality ? video.getVideoPlaybackQuality() : {};
            return {
              width: video.videoWidth || 0,
              height: video.videoHeight || 0,
              bandwidthEstimate: 0,
              bufferLength: 0,
              droppedFrames: vq.droppedVideoFrames || 0,
            };
          },
          addEventListener: () => {},
          removeEventListener: () => {},
          configure: () => {},
          destroy: () => {},
        },
      };

      // Use ref to avoid dependency loop
      if (onReadyRef.current) onReadyRef.current(api);
    }

    function handleNativeError() {
      video.removeEventListener('loadedmetadata', handleNativeReady);
      video.removeEventListener('error', handleNativeError);

      if (!hasError) {
        setHasError(true);
        const err = video.error;
        if (onErrorRef.current) {
          onErrorRef.current({
            code: err ? err.code : 4,
            message: err ? err.message : 'Failed to load video',
            native: true,
            mediaError: err,
          });
        }
      }
    }

    // Clean up old listeners before re-adding
    video.removeEventListener('loadedmetadata', handleNativeReady);
    video.removeEventListener('error', handleNativeError);
    
    video.src = src;
    video.load();

    video.addEventListener('loadedmetadata', handleNativeReady);
    video.addEventListener('error', handleNativeError);

    if (autoplay) {
      video.play().catch(function() {});
    }
  }, [src, autoplay, hasError]); // <-- Removed onPlayerReady and onError from deps

  useEffect(() => {
    if (useNative) {
      setupNativeVideo();
    }
  }, [useNative, setupNativeVideo]);

  // ==================== VIDSTACK (HLS) HANDLER ====================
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
        isNative: false,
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
      
      if (onReadyRef.current) onReadyRef.current(api);
    };
    
    checkReady();
  }, [src, hasError]); // <-- Removed onPlayerReady from deps

  const handleVidstackError = useCallback((detail, nativeEvent) => {
    console.error('[VidstackPlayer] Error:', detail, nativeEvent);
    setHasError(true);
    if (onErrorRef.current) {
      onErrorRef.current({
        code: (detail && detail.code) ? detail.code : 4,
        message: (detail && detail.message) ? detail.message : ((nativeEvent && nativeEvent.message) ? nativeEvent.message : 'Playback error'),
        native: false,
        vidstackDetail: detail,
        mediaError: nativeEvent,
      });
    }
  }, []); // <-- Removed onError from deps

  const handleClick = useCallback((e) => {
    if (onContainerInteract) onContainerInteract(e);
  }, [onContainerInteract]);

  const handleMouseMove = useCallback((e) => {
    if (onContainerMouseMove) onContainerMouseMove(e);
  }, [onContainerMouseMove]);

  // ==================== RENDER ====================
  // For native video (MP4, WebM, etc.) - use plain <video>
  if (useNative) {
    return (
      <div 
        className={'w-full h-full bg-black outline-none ' + (className || '')}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
      >
        {poster && !src && (
          <img 
            src={poster} 
            alt="" 
            className="w-full h-full object-contain"
          />
        )}
        <video
          ref={nativeVideoRef}
          className="w-full h-full object-contain bg-black"
          playsInline
          preload="metadata"
        />
      </div>
    );
  }

  // For HLS streams - use Vidstack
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
      onProviderError={handleVidstackError}
      onError={handleVidstackError}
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
