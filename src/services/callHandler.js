import { Capacitor } from '@capacitor/core';

let PushNotifications = null;
let initialized = false;

const isNative = () => Capacitor.isNativePlatform();

const loadPush = async () => {
  if (!isNative()) return false;

  const module = await import('@capacitor/push-notifications');
  PushNotifications = module.PushNotifications;

  return true;
};

const showNativeCallUI = (data) => {
  console.log("Incoming call:", data);
  alert(`Incoming call from ${data?.caller || "Unknown"}`);
};

export const initPushService = async () => {
  if (initialized) return; // prevent duplicate listeners
  initialized = true;

  const ok = await loadPush();
  if (!ok) return;

  PushNotifications.addListener('pushNotificationReceived', (notification) => {
    const data = notification?.data;

    if (data?.type === 'incoming_call') {
      showNativeCallUI(data);
    }
  });
};
