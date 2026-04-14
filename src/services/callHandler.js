let PushNotifications;

const isNative = () =>
  typeof window !== 'undefined' &&
  window.Capacitor &&
  window.Capacitor.isNativePlatform;

const loadPush = async () => {
  if (!isNative()) return false;

  const module = await import('@capacitor/push-notifications');
  PushNotifications = module.PushNotifications;

  return true;
};

export const initPushService = async () => {
  const ok = await loadPush();
  if (!ok) return;

  PushNotifications.addListener(
    'pushNotificationReceived',
    (notification) => {
      if (notification.data?.type === 'incoming_call') {
        showNativeCallUI(notification.data);
      }
    }
  );
};
