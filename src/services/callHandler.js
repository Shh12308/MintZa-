// src/services/callService.js

import AgoraRTC from "agora-rtc-sdk-ng";
import { getAgoraToken } from "../utils/api";

let client = null;
let localTracks = [];
let remoteUsers = [];

export const initCall = async ({ channelName, type, onUserUpdate, onStatus }) => {
  try {
    const uid = Math.floor(Math.random() * 100000);

    const { token, appId } = await getAgoraToken(channelName, uid);

    client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });

    // 🔄 connection state
    client.on("connection-state-change", (state) => {
      onStatus?.(state);
    });

    // 👥 remote user joined
    client.on("user-published", async (user, mediaType) => {
      await client.subscribe(user, mediaType);

      if (!remoteUsers.find(u => u.uid === user.uid)) {
        remoteUsers.push(user);
        onUserUpdate?.([...remoteUsers]);
      }

      if (mediaType === "audio") {
        user.audioTrack?.play();
      }
    });

    client.on("user-unpublished", (user) => {
      remoteUsers = remoteUsers.filter(u => u.uid !== user.uid);
      onUserUpdate?.([...remoteUsers]);
    });

    client.on("user-left", (user) => {
      remoteUsers = remoteUsers.filter(u => u.uid !== user.uid);
      onUserUpdate?.([...remoteUsers]);
    });

    // 🔌 join channel
    await client.join(appId, channelName, token, uid);

    // 🎤 tracks
    if (type === "video") {
      localTracks = await AgoraRTC.createMicrophoneAndCameraTracks();
    } else {
      const mic = await AgoraRTC.createMicrophoneAudioTrack();
      localTracks = [mic];
    }

    await client.publish(localTracks);

    onStatus?.("CONNECTED");

    return { client, localTracks };

  } catch (err) {
    console.error("Call init failed:", err);
    throw err;
  }
};

// 🔇 mute toggle
export const toggleMute = (muted) => {
  if (localTracks[0]) {
    localTracks[0].setEnabled(!muted);
  }
};

// 🎥 camera toggle
export const toggleCamera = (off) => {
  if (localTracks[1]) {
    localTracks[1].setEnabled(!off);
  }
};

// ❌ leave call
export const endCall = async () => {
  try {
    localTracks.forEach(track => track.close());
    await client?.leave();

    client = null;
    localTracks = [];
    remoteUsers = [];
  } catch (err) {
    console.error("Error ending call:", err);
  }
};

// 📺 play local video
export const playLocalVideo = (element) => {
  if (localTracks[1] && element) {
    localTracks[1].play(element);
  }
};

// 📺 play remote video
export const playRemoteVideo = (user, element) => {
  if (user.videoTrack && element) {
    user.videoTrack.play(element);
  }
};
