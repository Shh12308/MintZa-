import { Capacitor } from '@capacitor/core';
import { CallKit } from './nativeBridge';

let navigateToCall = null;

export const setCallNavigator = (fn) => {
  navigateToCall = fn;
};

export const showIncomingCallUI = async (data) => {
  const { channel, caller, callId } = data;
  const platform = Capacitor.getPlatform();

  console.log('Incoming call routing:', platform);

  // 🍎 iOS CallKit
  if (platform === 'ios' && CallKit) {
    try {
      await CallKit.displayIncomingCall({
        uuid: callId || channel,
        handle: caller,
        localizedCallerName: caller,
        hasVideo: true,
      });
    } catch (e) {
      console.warn('CallKit error', e);
    }
  }

  // 🤖 Android handled natively via full-screen service

  navigateToCall?.({ channel, caller });
};
