// utils/agoraClient.js
import AgoraRTC from "agora-rtc-sdk-ng";

// Exported for utility, but CallModal creates its own local instance
export const agoraClient = AgoraRTC.createClient({
  mode: "rtc",
  codec: "vp8",
});

export const getAgoraToken = async (channelName, uid) => {
  try {
    const res = await fetch(
      `/api/agora/token?channel=${channelName}&uid=${uid}`
    );

    if (!res.ok) {
      throw new Error("Failed to fetch Agora token");
    }

    return await res.json();
  } catch (err) {
    console.error("Agora token error:", err);
    // fallback (dev only)
    return {
      token: null,
      appId: process.env.REACT_APP_AGORA_APP_ID,
    };
  }
};
