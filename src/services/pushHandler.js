const isNative =
  typeof window !== "undefined" &&
  window.Capacitor &&
  window.Capacitor.isNativePlatform?.();

let modulePromise;

if (isNative) {
  modulePromise = import("./pushHandler.native");
} else {
  modulePromise = import("./pushHandler.web");
}

export const setCallNavigator = (...args) =>
  modulePromise.then((m) => m.setCallNavigator(...args));

export const initPushHandler = (...args) =>
  modulePromise.then((m) => m.initPushHandler(...args));
