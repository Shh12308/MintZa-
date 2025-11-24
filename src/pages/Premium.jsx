import { useEffect, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";

// Stripe publishable key
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

function CheckoutForm({ clientSecret }) {
  const stripe = useStripe();
  const elements = useElements();
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.href, // Redirect after payment if needed
      },
    });

    if (error) setMessage(error.message);
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      <button
        type="submit"
        disabled={!stripe}
        className="mt-4 w-full bg-blue-500 hover:bg-blue-600 px-4 py-2 rounded"
      >
        Pay Now
      </button>
      {message && <p className="mt-2 text-red-500">{message}</p>}
    </form>
  );
}

export default function Premium() {
  const [clientSecret, setClientSecret] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const subscribe = async (plan) => {
    setSelectedPlan(plan);

    // Call your backend to create Stripe PaymentIntent
    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/create-subscription`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ plan }),
    });

    const data = await res.json();
    setClientSecret(data.clientSecret);
  };

  return (
    <div className="bg-gray-900 text-white min-h-screen p-6">
      <div className="container mx-auto text-center">
        <div className="flex items-center justify-center gap-3 mb-8">
          <svg
            className="w-12 h-12 text-blue-400"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 2a10 10 0 0 0-3.9 19.3c.6.1.8-.2.8-.5v-2c-3.3.7-4-1.6-4-1.6-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 3 .9.1-.7.4-1.1.7-1.3-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.4 1.2-3.3 0-.3-.5-1.3.1-2.6 0 0 1-.3 3.3 1.2a11.6 11.6 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.3.1 2.3.1 2.6.7.9 1.2 2 1.2 3.3 0 4.5-2.7 5.5-5.3 5.8.4.3.7.9.7 1.9v2.8c0 .3.2.6.8.5A10 10 0 0 0 12 2z" />
          </svg>
          <h1 className="text-4xl font-bold text-blue-400">MintZa Premium</h1>
        </div>

        <p className="mb-8 text-lg text-gray-300">
          Unlock <strong>ad-free streaming</strong>, <strong>HD/4K quality</strong>,
          and exclusive MintZa features!
        </p>

        {/* Plans */}
        <div className="flex flex-wrap justify-center gap-8">
          {[
            {
              key: "monthly",
              name: "Monthly",
              price: "$4.99 / month",
              features: [
                "7-day Free Trial",
                "Ad-Free Streaming",
                "HD & 4K",
                "Unlimited History",
                "1 Highlighted Comment",
              ],
            },
            {
              key: "yearly",
              name: "Yearly",
              price: "$49.99 / year",
              features: [
                "Save 30%",
                "All Monthly Features",
                "8K Ultra HD",
                "Premium Playlists",
              ],
            },
            {
              key: "elite",
              name: "Elite",
              price: "$14.99 / month",
              features: [
                "Fast Lane Streaming",
                "5 Devices at Once",
                "VIP Badge",
                "Access to Beta Features",
                "Exclusive Lounge",
              ],
            },
          ].map((plan) => (
            <div
              key={plan.key}
              className={`bg-gray-800 p-6 w-80 rounded-lg border-2 shadow-lg plan-card ${
                plan.key === "monthly"
                  ? "border-yellow-400"
                  : plan.key === "yearly"
                  ? "border-green-400"
                  : "border-red-500"
              }`}
            >
              <h2
                className={`text-2xl font-bold ${
                  plan.key === "monthly"
                    ? "text-yellow-400"
                    : plan.key === "yearly"
                    ? "text-green-400"
                    : "text-red-400"
                }`}
              >
                {plan.name}
              </h2>
              <p className="mt-2 text-lg">{plan.price}</p>
              <ul className="text-left mt-4 text-sm space-y-2">
                {plan.features.map((f, i) => (
                  <li key={i}>✅ {f}</li>
                ))}
              </ul>
              <button
                className={`w-full mt-4 px-4 py-2 rounded ${
                  plan.key === "monthly"
                    ? "bg-yellow-500 hover:bg-yellow-600"
                    : plan.key === "yearly"
                    ? "bg-green-500 hover:bg-green-600"
                    : "bg-red-500 hover:bg-red-600"
                }`}
                onClick={() => subscribe(plan.key)}
              >
                Subscribe
              </button>
            </div>
          ))}
        </div>

        {/* Embedded Checkout */}
        {clientSecret && (
          <div className="mt-10 max-w-lg mx-auto p-6 bg-gray-800 rounded-lg">
            <h2 className="text-2xl font-bold mb-4">
              Complete Your {selectedPlan} Subscription
            </h2>
            <Elements stripe={stripePromise} options={{ clientSecret }}>
              <CheckoutForm />
            </Elements>
          </div>
        )}
      </div>
    </div>
  );
}
