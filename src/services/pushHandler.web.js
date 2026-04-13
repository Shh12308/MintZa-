let navigateToCall = null;

export const setCallNavigator = (fn) => {
  navigateToCall = fn;
};

export const initPushHandler = async () => {
  console.log("Push notifications disabled on web.");
};
