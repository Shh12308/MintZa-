import { PushNotifications } from "@capacitor/push-notifications";
import { App } from "@capacitor/app";
import CallKit from "capacitor-callkit";

let navigateToCall = null;

export const setCallNavigator = (fn) => {
  navigateToCall = fn;
};

const handleIncomingCall = async (data) => {
  if (!data || data.type !== "incoming_call") return;

  const { channel, caller } = data;

  try {
    await CallKit.displayIncomingCall({
      uuid: channel,
      handle: caller,
      localizedCallerName: caller,
      hasVideo: true,
    });
  } catch {
    console.warn("CallKit not available");
  }

  navigateToCall?.({ channel, caller });
};

export const pushHandler = async () => {
  const permission = await PushNotifications.requestPermissions();

  if (permission.receive !== "granted") return;

  await PushNotifications.register();

  PushNotifications.addListener("pushNotificationReceived", (notification) => {
    handleIncomingCall(notification.data);
  });

  PushNotifications.addListener("pushNotificationActionPerformed", (notification) => {
    handleIncomingCall(notification.notification.data);
  });

  App.addListener("appUrlOpen", (data) => {
    const url = new URL(data.url);
    const channel = url.searchParams.get("channel");
    const caller = url.searchParams.get("caller");

    if (channel) navigateToCall?.({ channel, caller });
  });
};
