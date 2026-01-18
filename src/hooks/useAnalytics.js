/**
 * A custom hook to provide a simple analytics tracking function.
 * @returns {{trackEvent: Function}} - An object with a trackEvent function.
 */
export function useAnalytics() {
  const trackEvent = (eventName, properties = {}) => {
    // In a real application, this would send data to an analytics service
    // like Google Analytics, Mixpanel, or a custom backend.
    console.log('Analytics Event:', eventName, properties);
    // Example: gtag('event', eventName, properties);
  };

  return { trackEvent };
}
