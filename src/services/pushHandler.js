// pushHandler.js

import { PushNotifications } from '@capacitor/push-notifications';
import { App } from '@capacitor/app';

// OPTIONAL (if using CallKit plugin)
import CallKit from 'capacitor-callkit';

// Your app's navigation handler (you need to implement this)
let navigateToCall = null;

export const setCallNavigator = (fn) => {
  navigateToCall = fn;
};

export const initPushHandler = async () => {
  // Request permission
  const permission = await PushNotifications.requestPermissions();

  if (permission.receive !== 'granted') {
    console.error('Push permission not granted');
    return;
  }

  // Register with APNS / FCM
  await PushNotifications.register();

  // 🔑 TOKEN (send this to your backend)
  PushNotifications.addListener('registration', (token) => {
    console.log('Push Token:', token.value);

    // 👉 SEND THIS TO YOUR BACKEND
    // fetch('/api/save-token', { method: 'POST', body: JSON.stringify({ token: token.value }) })
  });

  // ❌ Error
  PushNotifications.addListener('registrationError', (err) => {
    console.error('Push registration error:', err);
  });

  // 📩 PUSH RECEIVED (foreground)
  PushNotifications.addListener('pushNotificationReceived', async (notification) => {
    console.log('Push received:', notification);

    handleIncomingCall(notification.data);
  });

  // 👆 USER TAPPED NOTIFICATION
  PushNotifications.addListener('pushNotificationActionPerformed', async (notification) => {
    console.log('Notification tapped:', notification);

    handleIncomingCall(notification.notification.data);
  });

  // 🔄 App opened from killed state (deep link)
  App.addListener('appUrlOpen', (data) => {
    const url = new URL(data.url);
    const channel = url.searchParams.get('channel');
    const caller = url.searchParams.get('caller');

    if (channel && navigateToCall) {
      navigateToCall({ channel, caller });
    }
  });
};



// 📞 HANDLE INCOMING CALL
const handleIncomingCall = async (data) => {
  if (!data || data.type !== 'incoming_call') return;

  const { channel, caller } = data;

  console.log('Incoming call from:', caller);

  try {
    // 🔥 SHOW NATIVE CALL UI (if plugin installed)
    await CallKit.displayIncomingCall({
      uuid: channel,
      handle: caller,
      localizedCallerName: caller,
      hasVideo: true,
    });
  } catch (err) {
    console.warn('CallKit not available, fallback to app UI');
  }

  // 📲 If app is already open → go straight to call
  if (navigateToCall) {
    navigateToCall({ channel, caller });
  }
};
