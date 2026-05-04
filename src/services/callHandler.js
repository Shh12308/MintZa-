// ==========================================
// callHandler.js — Native call UI handler
// ==========================================

import { Capacitor } from '@capacitor/core';

const isNative = Capacitor.isNativePlatform();

const showNativeCallUI = (data) => {
  console.log("Incoming call:", data);
  // Fallback alert for demo
  alert(`Incoming call from ${data?.caller || "Unknown"}`);
};

export const callHandler = async () => {
  if (!isNative) return;

  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      const data = notification?.data;
      if (data?.type === 'incoming_call') {
        showNativeCallUI(data);
      }
    });
  } catch (err) {
    console.warn("Call handler not available:", err);
  }
};
