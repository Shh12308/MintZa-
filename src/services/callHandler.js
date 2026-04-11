import { PushNotifications } from '@capacitor/push-notifications';

PushNotifications.addListener('pushNotificationReceived', (notification) => {
  if (notification.data.type === 'incoming_call') {
    showNativeCallUI(notification.data);
  }
});
