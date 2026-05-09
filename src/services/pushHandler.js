// src/services/pushHandler.js

import { Capacitor } from '@capacitor/core';

const isNative = Capacitor.isNativePlatform();

let navigateToCall = null;

export const setCallNavigator = (fn) => {
  navigateToCall = fn;
};

// 🔔 fallback UI
const showFallbackUI = (data) => {
  console.log("Incoming call:", data);
  alert(`Incoming call from ${data?.caller || "Unknown"}`);
};

// 📲 main handler
const handleIncomingCall = async (data) => {
  if (!data || data.type !== 'incoming_call') return;

  const { channel, caller } = data;

  console.log("Incoming call:", data);

  // 🍎 iOS CallKit
  if (isNative && Capacitor.getPlatform() === 'ios') {
    try {
      const CallKit = await import('capacitor-callkit');

      await CallKit.displayIncomingCall({
        uuid: channel,
        handle: caller,
        localizedCallerName: caller,
        hasVideo: true,
      });

      CallKit.addListener('answerCall', () => {
        navigateToCall?.({ channel, caller });
      });

      CallKit.addListener('endCall', () => {
        console.log("Call ended/rejected");
      });

      return;
    } catch (err) {
      console.warn("CallKit failed:", err);
    }
  }

  // 🤖 Android Fullscreen Notification
  if (isNative && Capacitor.getPlatform() === 'android') {
    try {
      const FullScreenNotification = await import(
        'capacitor-android-fullscreen-notification'
      );

      await FullScreenNotification.show({
        title: "Incoming Call",
        body: `${caller} is calling`,
        fullScreen: true,
        data: { channel, caller },
      });

      return;
    } catch (err) {
      console.warn("Android fullscreen failed:", err);
    }
  }

  // 🔁 fallback
  showFallbackUI(data);
  navigateToCall?.({ channel, caller });
};

// 🚀 init push system
export const pushHandler = async () => {
  if (!isNative) {
    console.log("Push disabled on web");
    return;
  }

  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');
    const { App } = await import('@capacitor/app');

    // permissions
    const perm = await PushNotifications.requestPermissions();
    if (perm.receive !== 'granted') {
      console.warn("Push permission denied");
      return;
    }

    await PushNotifications.register();

    // token (send to backend!)
    PushNotifications.addListener('registration', (token) => {
      console.log("Push token:", token.value);
    });

    PushNotifications.addListener('registrationError', (err) => {
      console.error("Push error:", err);
    });

    // foreground
    PushNotifications.addListener('pushNotificationReceived', (notif) => {
      handleIncomingCall(notif.data);
    });

    // tap
    PushNotifications.addListener('pushNotificationActionPerformed', (notif) => {
      handleIncomingCall(notif.notification.data);
    });

    // deep links
    App.addListener('appUrlOpen', (data) => {
      try {
        const url = new URL(data.url);
        const channel = url.searchParams.get('channel');
        const caller = url.searchParams.get('caller');

        if (channel) {
          navigateToCall?.({ channel, caller });
        }
      } catch (e) {
        console.warn("Bad deep link");
      }
    });

  } catch (err) {
    console.error("Push init failed:", err);
  }
};
