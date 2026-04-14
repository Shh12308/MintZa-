import { App } from '@capacitor/app';
import { PushNotifications, CallKit } from './nativeBridge';

let navigateToCall = null;

export const setCallNavigator = (fn) => {
  navigateToCall = fn;
};

export const initPushHandler = async () => {
  if (!PushNotifications) {
    console.log("Running in PWA mode - push disabled");
    return;
  }

  const permission = await PushNotifications.requestPermissions();

  if (permission.receive !== 'granted') return;

  await PushNotifications.register();

  PushNotifications.addListener('registration', (token) => {
    console.log('Push Token:', token.value);
  });

  PushNotifications.addListener('pushNotificationReceived', (notification) => {
    handleIncomingCall(notification.data);
  });
};

const handleIncomingCall = async (data) => {
  if (!data || data.type !== 'incoming_call') return;

  const { channel, caller } = data;

  console.log('Incoming call:', caller);

  if (CallKit?.displayIncomingCall) {
    try {
      await CallKit.displayIncomingCall({
        uuid: channel,
        handle: caller,
        localizedCallerName: caller,
        hasVideo: true,
      });
    } catch (e) {
      console.log("CallKit failed");
    }
  }

  if (navigateToCall) {
    navigateToCall({ channel, caller });
  }
};
