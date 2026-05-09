import { Capacitor } from '@capacitor/core';

let PushNotifications = null;
let CallKit = null;

if (Capacitor.isNativePlatform()) {
  try {
    PushNotifications = require('@capacitor/push-notifications').PushNotifications;
  } catch (e) {
    console.warn('PushNotifications not available');
  }

  try {
    CallKit = require('capacitor-callkit');
  } catch (e) {
    console.warn('CallKit not available');
  }
}

export { PushNotifications, CallKit };
