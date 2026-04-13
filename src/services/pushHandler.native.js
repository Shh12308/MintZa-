import { PushNotifications } from "@capacitor/push-notifications";
import { App } from "@capacitor/app";
import CallKit from "capacitor-callkit";

let navigateToCall = null;

export const setCallNavigator = (fn) => {
  navigateToCall = fn;
};

export const initPushHandler = async () => {
  const permission = await PushNotifications.requestPermissions();

  if (permission.receive !== "granted") {
    console.error("Push permission not granted");
    return;
  }

  await PushNotifications.register();

  PushNotifications.addListener("registration", (token) => {
    console.log("Push Token:", token.value);
  });

  PushNotifications.addListener("registrationError", (err) => {
    console.error("Registration error:", err);
  });

  PushNotifications.addListener(
    "pushNotificationReceived",
    async (notification) => {
      handleIncomingCall(notification.data);
    }
  );

  PushNotifications.addListener(
    "pushNotificationActionPerformed",
    async (notification) => {
      handleIncomingCall(notification.notification.data);
    }
  );

  App.addListener("appUrlOpen", (data) => {
    const url = new URL(data.url);
    const channel = url.searchParams.get("channel");
    const caller = url.searchParams.get("caller");

    if (channel && navigateToCall) {
      navigateToCall({ channel, caller });
    }
  });
};

const handleIncomingCall = async (data) => {
  if (!data || data.type !== "incoming_call") return;

  const { channel, caller } = data;

  console.log("Incoming call from:", caller);

  try {
    await CallKit.displayIncomingCall({
      uuid: channel,
      handle: caller,
      localizedCallerName: caller,
      hasVideo: true,
    });
  } catch (err) {
    console.warn("CallKit not available");
  }

  if (navigateToCall) {
    navigateToCall({ channel, caller });
  }
};
