// ==========================================
// pushHandler.js — Platform-aware push notifications
// ==========================================

import { Capacitor } from '@capacitor/core';

const isNative = Capacitor.isNativePlatform();

let navigateToCall = null;

export const setCallNavigator = (fn) => {
  navigateToCall = fn;
};

const handleIncomingCall = (data) => {
  if (!data || data.type !== 'incoming_call') return;
  const { channel, caller } = data;
  console.log("Incoming call:", data);

  // Try CallKit on iOS (load dynamically)
  if (isNative && Capacitor.platform === 'ios') {
    try {
      const CallKit = require('capacitor-callkit');
      CallKit.displayIncomingCall({
        uuid: channel,
        handle: caller,
        localizedCallerName: caller,
        hasVideo: true,
      }).catch(() => {});
    } catch (e) {
      console.warn('CallKit not available');
    }
  }

  // Navigate in-app
  navigateToCall?.({ channel, caller });
};

export const pushHandler = async () => {
  if (!isNative) {
    console.log("Push notifications disabled on web");
    return;
  }

  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');
    const { App } = await import('@capacitor/app');

    const permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') return;

    await PushNotifications.register();

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      handleIncomingCall(notification.data);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
      handleIncomingCall(notification.notification.data);
    });

    App.addListener('appUrlOpen', (data) => {
      const url = new URL(data.url);
      const channel = url.searchParams.get('channel');
      const caller = url.searchParams.get('caller');
      if (channel) navigateToCall?.({ channel, caller });
    });

  } catch (err) {
    console.error("Push handler init failed:", err);
  }
};
