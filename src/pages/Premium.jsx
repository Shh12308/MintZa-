import { useEffect } from "react";

export default function Premium() {
  // Detect platform for choosing payment method
  const detectPlatform = () => {
    const ua = navigator.userAgent.toLowerCase();
    const standalone = window.matchMedia("(display-mode: standalone)").matches;

    if (standalone && ua.includes("android")) return "android-iap";
    if (standalone && (ua.includes("iphone") || ua.includes("ipad")))
      return "ios";
    return "web";
  };

  const subscribe = async (plan) => {
    const platform = detectPlatform();

    // 🔥 Get logged-in user email from your backend
    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/me`, {
      credentials: "include",
    });
    const user = await res.json();

    if (!user?.email) {
      alert("Please sign in first.");
      return;
    }

    // 🔥 Android IAP (inside your TWA app)
    if (platform === "android-iap") {
      if (window.AndroidIAP) {
        window.AndroidIAP.purchase(plan, user.email);
        return;
      }
      alert("Android billing unavailable. Use the app.");
      return;
    }

    // 🔥 iOS Web & Desktop Web → Lemon Squeezy Checkout
    const lemonLinks = {
      monthly: "https://my.sale/lemon-monthly",
      yearly: "https://my.sale/lemon-yearly",
      elite: "https://my.sale/lemon-elite",
    };

    const url = `${lemonLinks[plan]}?checkout[email]=${encodeURIComponent(
      user.email
    )}`;

    window.location.href = url;
  };

  return (
    <div className="bg-gray-900 text-white min-h-screen p-6">
      <div className="container mx-auto text-center">

        {/* HEADER */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <svg className="w-12 h-12 text-blue-400" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2a10 10 0 0 0-3.9 19.3c.6.1.8-.2.8-.5v-2c-3.3.7-4-1.6-4-1.6-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 3 .9.1-.7.4-1.1.7-1.3-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.4 1.2-3.3 0-.3-.5-1.3.1-2.6 0 0 1-.3 3.3 1.2a11.6 11.6 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.3.1 2.3.1 2.6.7.9 1.2 2 1.2 3.3 0 4.5-2.7 5.5-5.3 5.8.4.3.7.9.7 1.9v2.8c0 .3.2.6.8.5A10 10 0 0 0 12 2z"/>
          </svg>
          <h1 className="text-4xl font-bold text-blue-400">MintZa Premium</h1>
        </div>

        <p className="mb-8 text-lg text-gray-300">
          Unlock <strong>ad-free streaming</strong>, <strong>HD/4K quality</strong>,  
          and exclusive MintZa features!
        </p>

        {/* PLANS */}
        <div className="flex flex-wrap justify-center gap-8">

          {/* MONTHLY */}
          <div className="bg-gray-800 p-6 w-80 rounded-lg border-2 border-yellow-400 shadow-lg plan-card">
            <h2 className="text-2xl font-bold text-yellow-400">Monthly</h2>
            <p className="mt-2 text-lg">$4.99 / month</p>
            <ul className="text-left mt-4 text-sm space-y-2">
              <li>✅ 7-day Free Trial</li>
              <li>✅ Ad-Free Streaming</li>
              <li>✅ HD & 4K</li>
              <li>✅ Unlimited History</li>
              <li>✅ 1 Highlighted Comment</li>
            </ul>
            <button
              className="w-full bg-yellow-500 hover:bg-yellow-600 px-4 py-2 rounded mt-4"
              onClick={() => subscribe("monthly")}
            >
              Subscribe
            </button>
          </div>

          {/* YEARLY */}
          <div className="bg-gray-800 p-6 w-80 rounded-lg border-2 border-green-400 shadow-lg plan-card">
            <h2 className="text-2xl font-bold text-green-400">Yearly</h2>
            <p className="mt-2 text-lg">$49.99 / year</p>
            <ul className="text-left mt-4 text-sm space-y-2">
              <li>✅ Save 30% vs Monthly</li>
              <li>✅ 7-day Refund</li>
              <li>✅ All Monthly Features</li>
              <li>✅ 8K Ultra HD</li>
              <li>✅ Premium Playlists</li>
            </ul>
            <button
              className="w-full bg-green-500 hover:bg-green-600 px-4 py-2 rounded mt-4"
              onClick={() => subscribe("yearly")}
            >
              Subscribe
            </button>
          </div>

          {/* ELITE */}
          <div className="bg-gray-800 p-6 w-80 rounded-lg border-2 border-red-500 shadow-lg plan-card">
            <h2 className="text-2xl font-bold text-red-400">Elite</h2>
            <p className="mt-2 text-lg">$14.99 / month</p>
            <ul className="text-left mt-4 text-sm space-y-2">
              <li>🔥 Fast Lane Streaming</li>
              <li>🔥 5 Devices at Once</li>
              <li>🔥 VIP Badge</li>
              <li>🔥 Access to Beta Features</li>
              <li>🔥 Exclusive Lounge</li>
            </ul>
            <button
              className="w-full bg-red-500 hover:bg-red-600 px-4 py-2 rounded mt-4"
              onClick={() => subscribe("elite")}
            >
              Subscribe
            </button>
          </div>

        </div>

        {/* FAQ */}
        <div className="max-w-2xl mx-auto mt-16 space-y-4 text-left">
          <h2 className="text-3xl font-bold text-center mb-4">FAQ</h2>

          <details className="bg-gray-800 p-4 rounded-lg">
            <summary className="font-semibold text-lg cursor-pointer">
              Can I cancel anytime?
            </summary>
            <p className="mt-2 text-gray-300">
              Yes! You retain access until your billing period ends.
            </p>
          </details>

          <details className="bg-gray-800 p-4 rounded-lg">
            <summary className="font-semibold text-lg cursor-pointer">
              Will my plan auto-renew?
            </summary>
            <p className="mt-2 text-gray-300">
              Yes, unless cancelled. We will notify you ahead of renewal.
            </p>
          </details>
        </div>

      </div>
    </div>
  );
}
