// pushHandler.js

import { App } from '@capacitor/app';

let navigateToCall = null;
export const setCallNavigator = (fn) => {
  navigateToCall = fn;
};

// helper: check if running in Capacitor native app
const isNative = () =>
  typeof window !== 'undefined' &&
  window.Capacitor &&
  window.Capacitor.isNativePlatform;

export const initPushHandler = async () => {
  // ❌ If running on web, skip Capacitor entirely
  if (!isNative()) {
    console.log('Push disabled (web environment)');
    return;
  }

  // 👉 dynamically import so web build does NOT crash
  const { PushNotifications } = await import(
    '@capacitor/push-notifications'
  );

  // Request permission
  const permission = await PushNotifications.requestPermissions();

  if (permission.receive !== 'granted') {
    console.error('Push permission not granted');
    return;
  }

  await PushNotifications.register();

  PushNotifications.addListener('registration', (token) => {
    console.log('Push Token:', token.value);
  });

  PushNotifications.addListener('registrationError', (err) => {
    console.error('Push registration error:', err);
  });

  PushNotifications.addListener(
    'pushNotificationReceived',
    async (notification) => {
      handleIncomingCall(notification.data);
    }
  );

  PushNotifications.addListener(
    'pushNotificationActionPerformed',
    async (notification) => {
      handleIncomingCall(notification.notification.data);
    }
  );

  App.addListener('appUrlOpen', (data) => {
    const url = new URL(data.url);
    const channel = url.searchParams.get('channel');
    const caller = url.searchParams.get('caller');

    if (channel && navigateToCall) {
      navigateToCall({ channel, caller });
    }
  });
};

// 📞 CALL HANDLER
const handleIncomingCall = async (data) => {
  if (!data || data.type !== 'incoming_call') return;

  const { channel, caller } = data;

  console.log('Incoming call from:', caller);

  // ❌ dynamic import (prevents build crash)
  try {
    const CallKit = await import('capacitor-callkit');

    if (CallKit?.displayIncomingCall) {
      await CallKit.displayIncomingCall({
        uuid: channel,
        handle: caller,
        localizedCallerName: caller,
        hasVideo: true,
      });
    }
  } catch (err) {
    console.warn('CallKit not available (web fallback)');
  }

  if (navigateToCall) {
    navigateToCall({ channel, caller });
  }
};
