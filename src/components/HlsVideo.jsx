// components/HlsVideo.jsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';

/* ── Helpers ──────────────────────────────────────────────────── */
function getExt(url) {
  if (!url) return '';
  try {
    const p = new URL(url, location.origin).pathname;
    const e = p.split('.').pop().toLowerCase().split('?')[0];
    return e ? `.${e}` : '';
  } catch {
    const m = url.match(/\.([a-z0-9]+)(?:\?|#|$)/i);
    return m ? `.${m[1].toLowerCase()}` : '';
  }
}

function isHls(url) {
  if (!url) return false;
  const ext = getExt(url);
  if (ext === '.m3u8') return true;
  // Some CDNs don't expose .m3u8 in the URL — check for HLS query params or path segments
  if (url.includes('/hls/') || url.includes('format=m3u8') || url.includes('.m3u8')) return true;
  return false;
}

// Check if browser supports HLS natively (Safari / iOS)
function nativeHlsSupported() {
  const v = document.createElement('video');
  return v.canPlayType('application/vnd.apple.mpegurl') !== '';
}

/* ── Wrap hls.js to match Shaka's API ─────────────────────────── */
function createShakaCompatibleWrapper(hls, videoEl) {
  const listeners = {};

  return {
    _hls: hls,
    _isMock: !hls,

    // Shaka-compatible: get variant (quality) tracks
    getVariantTracks() {
      if (!hls) return [];
      return (hls.levels || []).map((level, index) => ({
        id: index,
        height: level.height,
        width: level.width,
        bandwidth: level.bitrate,
        frameRate: level.attrs?.FRAME_RATE ? parseFloat(level.attrs.FRAME_RATE) : 30,
        active: hls.currentLevel === index,
        language: 'und',
        label: `${level.height}p`,
      }));
    },

    // Shaka-compatible: select a quality track
    selectVariantTrack(track, explicit = true) {
      if (!hls) return;
      if (track === 'auto' || track === -1) {
        hls.currentLevel = -1; // -1 = ABR auto
      } else if (typeof track === 'number') {
        hls.currentLevel = track;
      } else if (track?.id !== undefined) {
        hls.currentLevel = track.id;
      }
    },

    // Shaka-compatible: configure (no-op for hls.js, we handle quality directly)
    configure(key, value) {
      // Silently ignore — Shaka config calls from Watch.jsx are no-ops here
    },

    // Shaka-compatible: get stats
    getStats() {
      if (!hls) {
        return {
          width: videoEl?.videoWidth || 0,
          height: videoEl?.videoHeight || 0,
          bandwidthEstimate: 0,
          streamBandwidth: 0,
          bufferLength: 0,
          droppedFrames: videoEl?.getVideoPlaybackQuality?.()?.droppedVideoFrames || 0,
          decodedFrames: videoEl?.getVideoPlaybackQuality?.()?.totalVideoFrames || 0,
          loadLatencyMs: 0,
        };
      }
      const level = hls.levels[hls.currentLevel >= 0 ? hls.currentLevel : 0];
      return {
        width: videoEl?.videoWidth || level?.width || 0,
        height: videoEl?.videoHeight || level?.height || 0,
        bandwidthEstimate: hls.bandwidthEstimate || 0,
        streamBandwidth: level?.bitrate || 0,
        bufferLength: hls.bufferLength || 0,
        droppedFrames: videoEl?.getVideoPlaybackQuality?.()?.droppedVideoFrames || 0,
        decodedFrames: videoEl?.getVideoPlaybackQuality?.()?.totalVideoFrames || 0,
        loadLatencyMs: hls.latencyController?._averageLatency
          ? hls.latencyController._averageLatency * 1000
          : 0,
      };
    },

    // Shaka-compatible: event system
    addEventListener(event, handler) {
      if (!hls) return;
      if (event === 'trackschanged' || event === 'variantchanged') {
        const hlsEvent = Hls.Events.LEVEL_SWITCHED;
        const wrapped = (e, data) => handler({ type: 'trackschanged' });
        listeners[event] = wrapped;
        hls.on(hlsEvent, wrapped);
      }
    },

    removeEventListener(event, handler) {
      if (!hls || !listeners[event]) return;
      const hlsEvent = Hls.Events.LEVEL_SWITCHED;
      hls.off(hlsEvent, listeners[event]);
      delete listeners[event];
    },

    // Cleanup
    destroy() {
      if (hls) hls.destroy();
    },
  };
}

/* ── Component ────────────────────────────────────────────────── */
export default function HlsVideo({
  src,
  subtitles = [],
  autoplay = false,
  controls = true,
  adTagUrl = null,       // Not supported in hls.js — ignored
  onContainerInteract,
  onContainerMouseMove,
  onAdStart,
  onAdEnd,
  onAdError,
  onError,
  onPlayerReady,
  className = '',
  style = {},
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const wrapperRef = useRef(null);

  // Create the <video> element and attach player
  useEffect(() => {
    if (!src || !containerRef.current) return;
    let dead = false;

    // Create video element
    const video = document.createElement('video');
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    Object.assign(video.style, {
      width: '100%', height: '100%', objectFit: 'contain', background: '#000',
    });
    containerRef.current.replaceChildren(video);
    videoRef.current = video;

    // Add subtitle tracks (WebVTT)
    (subtitles || []).forEach((sub, i) => {
      if (!sub?.url) return;
      const track = document.createElement('track');
      track.kind = 'subtitles';
      track.label = sub.label || `Track ${i}`;
      track.srclang = sub.language || 'en';
      track.src = sub.url;
      if (i === 0) track.default = true;
      video.appendChild(track);
    });

    const useHls = isHls(src) && !nativeHlsSupported();

    if (useHls) {
      /* ─── hls.js path (Chrome, Firefox, Edge) ─────────────── */
      if (!Hls.isSupported()) {
        console.warn('[HlsVideo] hls.js not supported → native fallback');
        attachNative(src, video);
        return;
      }

      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 30,
      });
      hlsRef.current = hls;

      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        if (dead) return;
        console.log(`[HlsVideo] Manifest parsed: ${data.levels.length} quality levels`);

        const wrapper = createShakaCompatibleWrapper(hls, video);
        wrapperRef.current = wrapper;

        onPlayerReady?.({ videoEl: video, shakaPlayer: wrapper });

        if (autoplay) {
          video.play().catch(() => console.warn('[HlsVideo] Autoplay blocked'));
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
        // Trigger trackschanged equivalent for Watch.jsx quality badge
        if (wrapperRef.current?._hls) {
          const level = hls.levels[data.level];
          if (level) {
            console.log(`[HlsVideo] Quality switched: ${level.height}p`);
          }
        }
      });

      hls.on(Hls.Events.ERROR, (_e, data) => {
        console.warn('[HlsVideo] Error:', data.type, data.details, data);

        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.warn('[HlsVideo] Fatal network error → recovering...');
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.warn('[HlsVideo] Fatal media error → recovering...');
              hls.recoverMediaError();
              break;
            default:
              console.error('[HlsVideo] Fatal error, cannot recover');
              onError?.({
                code: data.details,
                message: `HLS fatal error: ${data.details}`,
                hls: true,
              });
              break;
          }
        } else {
          onError?.({
            code: data.details,
            message: `HLS error: ${data.details}`,
            hls: true,
            fatal: false,
          });
        }
      });

      return () => {
        dead = true;
        hls.destroy();
        hlsRef.current = null;
        wrapperRef.current = null;
        videoRef.current = null;
      };

    } else {
      /* ─── Native <video> path (Safari HLS, MP4, MOV, etc.) ── */
      attachNative(src, video);

      const wrapper = createShakaCompatibleWrapper(null, video);
      wrapperRef.current = wrapper;

      onPlayerReady?.({ videoEl: video, shakaPlayer: wrapper });

      if (autoplay) {
        video.play().catch(() => {});
      }

      return () => {
        dead = true;
        wrapperRef.current = null;
        videoRef.current = null;
      };
    }

    function attachNative(url, videoEl) {
      videoEl.src = url;
      if (controls) videoEl.controls = true;
      videoEl.addEventListener('error', () => {
        const err = videoEl.error;
        console.error('[HlsVideo] Native video error:', err?.code, err?.message);
        onError?.({ code: err?.code, message: err?.message, native: true });
      });
    }
  }, [src]);

  /* ─── Cleanup on unmount ─────────────────────────────────────── */
  useEffect(() => {
    return () => {
      try { hlsRef.current?.destroy(); } catch (_) {}
      hlsRef.current = null;
      wrapperRef.current = null;
      videoRef.current = null;
    };
  }, []);

  const handleClick = useCallback((e) => onContainerInteract?.(e), [onContainerInteract]);
  const handleMouseMove = useCallback((e) => onContainerMouseMove?.(e), [onContainerMouseMove]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ width: '100%', height: '100%', position: 'relative', ...style }}
      onClick={handleClick}
      onMouseMove={handleMouseMove}
    />
  );
}
