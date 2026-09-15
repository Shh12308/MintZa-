// components/VidstackPlayer.jsx
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  MediaPlayer,
  MediaProvider,
  Poster,
  Track,
} from '@vidstack/react';

export default function VidstackPlayer({
  src,
  rawSrc,
  isHls = false,
  poster,
  subtitles = [],
  autoplay = false,
  onPlayerReady,
  onError,
  onContainerInteract,
  onContainerMouseMove,
  onPlay,
  onPause,
  onPlaying,
  onWaiting,
  onCanPlay,
  onTimeUpdate,
  onProgress,
  onLoadedMetadata,
  onEnded,
  onQualityChange,
  className = '',
}) {
  const playerRef = useRef(null);
  const readyRef = useRef(false);
  const callbacksRef = useRef({});

  useEffect(() => {
    callbacksRef.current = {
      onPlayerReady,
      onError,
      onPlay,
      onPause,
      onPlaying,
      onWaiting,
      onCanPlay,
      onTimeUpdate,
      onProgress,
      onLoadedMetadata,
      onEnded,
      onQualityChange,
    };
  }, [
    onPlayerReady,
    onError,
    onPlay,
    onPause,
    onPlaying,
    onWaiting,
    onCanPlay,
    onTimeUpdate,
    onProgress,
    onLoadedMetadata,
    onEnded,
    onQualityChange,
  ]);

  /*
   * IMPORTANT:
   *
   * Your HLS URL may look like:
   *
   * /api/hls-proxy?url=https%3A...
   *
   * so it no longer ends in .m3u8.
   *
   * Explicitly tell Vidstack that it is HLS.
   */
  const mediaSrc = useMemo(() => {
    if (!src) return '';

    if (isHls) {
      return {
        src,
        type: 'application/x-mpegurl',
      };
    }

    return {
      src,
      type: guessVideoMime(src),
    };
  }, [src, isHls]);

  const getVideoElement = useCallback(() => {
    const player = playerRef.current;
    if (!player) return null;

    // Vidstack's player element contains the actual video element.
    return player.el?.querySelector('video') || null;
  }, []);

  const buildApi = useCallback(() => {
    const player = playerRef.current;
    const video = getVideoElement();

    if (!player || !video) return null;

    return {
      player,
      videoEl: video,

      // Keep this name so Watch.jsx doesn't need to be rewritten everywhere.
      vidstackPlayer: player,

      isNative: !isHls,

      /*
       * Compatibility wrapper for your existing SettingsMenu.
       *
       * This is NOT Shaka. It uses Vidstack's VideoQualityList.
       */
      shakaPlayer: {
        getVariantTracks: () => {
          try {
            const qualities = player.qualities
              ? Array.from(player.qualities)
              : [];

            return qualities
              .filter((q) => q?.height)
              .map((q) => ({
                id: q.id,
                height: q.height,
                width: q.width,
                bitrate: q.bitrate,
                frameRate: q.frameRate,
                bandwidth: q.bitrate,
                active: q.selected,
                selected: q.selected,
                language: 'und',
                contentType: 'video',
                _quality: q,
              }));
          } catch {
            return [];
          }
        },

        selectVariantTrack: (trackOrAuto) => {
          try {
            if (trackOrAuto === 'auto' || trackOrAuto === -1) {
              player.qualities?.autoSelect?.();
              return;
            }

            const height =
              typeof trackOrAuto === 'object'
                ? trackOrAuto.height
                : Number(trackOrAuto);

            const qualities = player.qualities
              ? Array.from(player.qualities)
              : [];

            const quality = qualities.find(
              (q) => Number(q.height) === Number(height)
            );

            if (quality) {
              /*
               * Vidstack exposes selection through the quality object.
               */
              quality.selected = true;
            }
          } catch (err) {
            console.warn('[VidstackPlayer] Quality selection failed', err);
          }
        },

        getStats: () => {
          const q =
            video.getVideoPlaybackQuality?.() || {};

          return {
            width: video.videoWidth || 0,
            height: video.videoHeight || 0,
            bandwidthEstimate: 0,
            bufferLength: getBufferLength(video),
            droppedFrames: q.droppedVideoFrames || 0,
          };
        },

        addEventListener: () => {},
        removeEventListener: () => {},
        configure: () => {},
        destroy: () => {},
      },
    };
  }, [getVideoElement, isHls]);

  /*
   * Provider setup is the correct place to obtain the actual
   * underlying HTMLVideoElement.
   */
  const handleProviderSetup = useCallback(() => {
    const player = playerRef.current;

    if (!player) return;

    const finish = () => {
      const api = buildApi();

      if (!api) {
        requestAnimationFrame(finish);
        return;
      }

      if (!readyRef.current) {
        readyRef.current = true;
        callbacksRef.current.onPlayerReady?.(api);
      }
    };

    finish();
  }, [buildApi]);

  useEffect(() => {
    readyRef.current = false;
  }, [src]);

  const handleError = useCallback((detail, nativeEvent) => {
    console.error(
      '[VidstackPlayer] Playback error:',
      detail,
      nativeEvent
    );

    callbacksRef.current.onError?.({
      code:
        detail?.code ??
        nativeEvent?.code ??
        nativeEvent?.mediaError?.code ??
        4,

      message:
        detail?.message ??
        nativeEvent?.message ??
        'Playback error',

      mediaError:
        nativeEvent?.mediaError ??
        nativeEvent,
      
      vidstackDetail: detail,
      native: false,
    });
  }, []);

  const handleProviderChange = useCallback(() => {
    readyRef.current = false;

    // Wait until Vidstack has inserted the video element.
    requestAnimationFrame(handleProviderSetup);
  }, [handleProviderSetup]);

  const handleClick = useCallback(
    (event) => {
      onContainerInteract?.(event);
    },
    [onContainerInteract]
  );

  const handleMouseMove = useCallback(
    (event) => {
      onContainerMouseMove?.(event);
    },
    [onContainerMouseMove]
  );

  const handleQualitiesChange = useCallback(() => {
    const player = playerRef.current;

    if (!player) return;

    try {
      const qualities = Array.from(player.qualities || []);

      onQualityChange?.(
        qualities.filter((q) => q?.height)
      );
    } catch {
      onQualityChange?.([]);
    }
  }, [onQualityChange]);

  return (
    <div
      className={`relative w-full h-full bg-black ${className}`}
      onClick={handleClick}
      onMouseMove={handleMouseMove}
    >
      <MediaPlayer
        ref={playerRef}
        src={mediaSrc}
        autoplay={autoplay}
        playsInline
        crossOrigin="anonymous"
        load="eager"
        className="w-full h-full bg-black outline-none"
        onProviderChange={handleProviderChange}
        onProviderSetup={handleProviderSetup}
        onProviderError={handleError}
        onError={handleError}
        onPlay={onPlay}
        onPause={onPause}
        onPlaying={onPlaying}
        onWaiting={onWaiting}
        onCanPlay={onCanPlay}
        onTimeUpdate={onTimeUpdate}
        onProgress={onProgress}
        onLoadedMetadata={onLoadedMetadata}
        onEnded={onEnded}
        onQualitiesChange={handleQualitiesChange}
        onQualityChange={handleQualitiesChange}
      >
        <MediaProvider>
          {poster && (
            <Poster
              src={poster}
              alt=""
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
            />
          )}

          {subtitles.map((sub, index) => {
            if (!sub?.url) return null;

            return (
              <Track
                key={`${sub.url}-${index}`}
                src={sub.url}
                kind="subtitles"
                label={sub.label || `Track ${index + 1}`}
                lang={sub.language || 'en'}
                default={Boolean(sub.default)}
              />
            );
          })}
        </MediaProvider>
      </MediaPlayer>
    </div>
  );
}

function guessVideoMime(url = '') {
  const clean = url.split('?')[0].toLowerCase();

  if (clean.endsWith('.webm')) return 'video/webm';
  if (clean.endsWith('.ogg') || clean.endsWith('.ogv')) {
    return 'video/ogg';
  }
  if (clean.endsWith('.mov')) return 'video/quicktime';

  return 'video/mp4';
}

function getBufferLength(video) {
  try {
    if (!video?.buffered?.length) return 0;

    const end = video.buffered.end(
      video.buffered.length - 1
    );

    return Math.max(0, end - video.currentTime);
  } catch {
    return 0;
  }
}
