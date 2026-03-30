import { Camera } from '@capacitor/camera';
import { PushNotifications } from '@capacitor/push-notifications';
import { Permissions } from '@capacitor/core';

export async function requestAllPermissions() {
  try {
    // Camera & Microphone
    await Camera.requestPermissions();

    // Push Notifications
    const notifPermission = await PushNotifications.requestPermissions();
    console.log('Notification permission:', notifPermission);

    // You can add Storage/Gallery permissions here if needed
  } catch (err) {
    console.log('Permission request failed:', err);
  }
}
