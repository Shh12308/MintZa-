import { Capacitor } from '@capacitor/core';
import { PushNotifications } from './nativeBridge';

let onIncomingCall = null;

export const setIncomingCallHandler = (fn) => {
  onIncomingCall = fn;
};

const handleIncomingCall = (data) => {
  if (!data || data.type !== 'incoming_call') return;

  console.log('Incoming call:', data);

  onIncomingCall?.({
    channel: data.channel,
    caller: data.caller,
    callId: data.callId,
  });
};

export const initVoIPService = async () => {
  if (!Capacitor.isNativePlatform()) return;

  const perm = await PushNotifications.requestPermissions();
  if (perm.receive !== 'granted') return;

  await PushNotifications.register();

  // 📩 Foreground / background push
  PushNotifications.addListener('pushNotificationReceived', (notification) => {
    handleIncomingCall(notification.data);
  });

  // 👆 User taps notification
  PushNotifications.addListener(
    'pushNotificationActionPerformed',
    (notification) => {
      handleIncomingCall(notification.notification.data);
    }
  );
};
