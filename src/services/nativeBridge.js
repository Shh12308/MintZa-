import { Capacitor } from '@capacitor/core';

let PushNotifications = null;
let CallKit = null;

if (Capacitor.isNativePlatform()) {
  try {
    PushNotifications = require('@capacitor/push-notifications').PushNotifications;
    CallKit = require('capacitor-callkit');
  } catch (e) {
    console.log('Native plugins not available');
  }
}

export { PushNotifications, CallKit };
