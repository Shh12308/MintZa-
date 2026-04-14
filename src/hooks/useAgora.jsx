import { useEffect, useRef, useState, useCallback } from 'react';
import AgoraRTC from 'agora-rtc-sdk-ng';
import { useState, useRef } from "react";

export const useAgora = () => {
  const clientRef = useRef(null);
  const localTracksRef = useRef({ video: null, audio: null });
  const [localTracks, setLocalTracks] = useState([]);
  const localTrackRef = useRef(null);
  const [isJoined, setIsJoined] = useState(false);
  const [connectionState, setConnectionState] = useState('DISCONNECTED'); // DISCONNECTED, CONNECTING, CONNECTED, FAILED

  // 1. Join Channel
  const joinChannel = useCallback(async ({ appId, token, channel, uid }) => {
    if (!clientRef.current) {
      try {
        setConnectionState('CONNECTING');
        
        const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8', });
        clientRef.current = client;

        await client.init(appId);

        // --- Client Events ---
        client.on('user-published', async (user, mediaType) => {
          console.log('User published:', user, mediaType);
          // The parent component handles subscribing via the returned client instance
        });

        client.on('user-unpublished', (user) => {
          console.log('User unpublished:', user);
        });
        
        client.on('user-left', (user) => {
          console.log('User left:', user);
        });

        await client.join(channel, token || null, uid || null);
        
        setConnectionState('CONNECTED');
        setIsJoined(true);
        return client;
      } catch (error) {
        console.error("Agora Client Init Error:", error);
        setConnectionState('FAILED');
        throw error;
      }
    } else {
      return clientRef.current;
    }
  }, []);

  // 2. Leave Channel
  const leaveChannel = useCallback(async () => {
    const client = clientRef.current;
    if (!client) return;

    try {
      setConnectionState('DISCONNECTING');
      
      // Unpublish all local tracks
      if (localTracksRef.current.videoTrack) {
        client.unpublish(localTracksRef.current.videoTrack);
        localTracksRef.current.videoTrack.stop();
        localTracksRef.current.videoTrack.close();
      }
      
      if (localTracksRef.current.audioTrack) {
        client.unpublish(localTracksRef.current.audioTrack);
        localTracks.current.audioTrack.stop();
        localTracks.current.audioTrack.close();
      }

      await client.leave();
      
      client.removeAllListeners();
      client.destroy();
      
      // Reset Refs
      clientRef.current = null;
      localTracksRef.current = { video: null, audio: null };
      setIsJoined(false);
      setConnectionState('DISCONNECTED');
    } catch (error) {
      console.error("Error leaving channel:", error);
    }
  }, []);

  // 3. Create Local Tracks (Camera/Mic)
  const createLocalTracks = useCallback(async ({ audio = true, video = true, screen = false, cameraId }) => {
    const tracks = { videoTrack: null, audioTrack: null };

    try {
      // Audio Track (Mic)
      if (audio) {
        const audioTrack = await AgoraRTC.createMicrophoneAudioTrack({
          encoderConfig: {
            sampleRate: 48000,
            stereo: true,
          },
        });
        tracks.audioTrack = audioTrack;
        localTracksRef.current = { ...localTracksRef.current, audioTrack };
      }

      // Video Track (Camera or Screen)
      if (video) {
        let videoTrack;
        
        if (screen) {
          // Screen Share
          videoTrack = await AgoraRTC.createScreenVideoTrack({
            encoderConfig: {
              maxBitrate: 1280, // Adjust as needed
              frameRate: 30,
            },
            optimizationMode: 'detail',
          });
        } else {
          // Camera
          videoTrack = await AgoraRTC.createCameraVideoTrack({
            cameraId: cameraId, // Use specific camera ID if switching
            encoderConfig: {
              resolution: 720, // 720p
              frameRate: 30,
              bitrateMax: 2000,
            },
          });
        }
        
        tracks.videoTrack = videoTrack;
        localTracksRef.current = { ...localTracksRef.current, videoTrack };
      }

      return tracks;
    } catch (error) {
      console.error("Error creating local tracks:", error);
      throw error;
    }
  }, []);

  // 4. Publish Local Tracks
  const publishLocalTracks = useCallback(async (client) => {
    if (!client) return;

    if (localTracksRef.current.videoTrack) {
      await client.publish(localTracksRef.current.videoTrack);
    }
    if (localTracksRef.current.audioTrack) {
      await client.publish(localTracksRef.current.audioTrack);
    }
  }, []);

  // 5. Cleanup on Unmount
  useEffect(() => {
    return () => {
      leaveChannel();
    };
  }, [leaveChannel]);

  return {
    clientRef,
    localTrackRef,
    joinChannel,
    leaveChannel,
    createLocalTracks,
    publishLocalTracks,
    isJoined,
    connectionState,
  };
};
