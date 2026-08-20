import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Coins, CreditCard, ChevronRight, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { BACKEND } from "../utils/api";

const COIN_PACKAGES = [
  { id: 1, amount: 100, price: 0.99, bonus: 0 },
  { id: 2, amount: 500, price: 4.99, bonus: 50 },
  { id: 3, amount: 1000, price: 9.99, bonus: 150 },
  { id: 4, amount: 5000, price: 39.99, bonus: 1000 },
];

// ✅ Centralized token helper - use this everywhere
const getToken = () => {
  return localStorage.getItem("token") || 
         localStorage.getItem("mintza_token") ||
         localStorage.getItem("access_token");
};

// ✅ Centralized auth headers helper
const getAuthHeaders = () => {
  const token = getToken();
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
};

export default function ShopPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [balance, setBalance] = useState(0);
  const [isPurchasing, setIsPurchasing] = useState(null);
  const [error, setError] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showCancelled, setShowCancelled] = useState(false);

  const successParam = searchParams.get("success");
  const cancelledParam = searchParams.get("cancelled");
  const coinsParam = searchParams.get("coins");

  useEffect(() => {
    if (successParam === "true" && coinsParam) {
      setShowSuccess(true);
      window.history.replaceState({}, "", "/shop");
      setTimeout(() => setShowSuccess(false), 6000);
    }
    if (cancelledParam === "true") {
      setShowCancelled(true);
      window.history.replaceState({}, "", "/shop");
      setTimeout(() => setShowCancelled(false), 4000);
    }
  }, [successParam, cancelledParam, coinsParam]);

  const loadBalance = async () => {
    const token = getToken();
    if (!token) {
      console.log("No token found, skipping balance load");
      return;
    }

    try {
      const res = await fetch(`${BACKEND}/api/wallet/balance`, {
        headers: getAuthHeaders(),
        credentials: 'include',
      });

      if (res.status === 401 || res.status === 403) {
        console.error("Auth failed for balance endpoint");
        // Don't redirect here, just return silently
        return;
      }

      if (!res.ok) {
        console.error("Balance fetch failed:", res.status);
        return;
      }

      const data = await res.json();
      setBalance(data.balance ?? data.data?.balance ?? 0);
    } catch (err) {
      console.error("Failed to load balance:", err);
    }
  };

  useEffect(() => {
    loadBalance();
  }, []);

  // ✅ Reload balance when coming back from successful payment
  useEffect(() => {
    if (showSuccess) {
      loadBalance();
    }
  }, [showSuccess]);

  const handleBuyCoins = async (pkg) => {
    const token = getToken();
    
    if (!token) {
      setError("Please login to purchase coins");
      return;
    }

    setIsPurchasing(pkg.id);
    setError(null);

    try {
      const res = await fetch(`${BACKEND}/api/wallet/purchase-coins`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        credentials: 'include',
        body: JSON.stringify({
          amount: pkg.amount,
          price: pkg.price,
          currency: "usd",
        }),
      });

      // Handle auth errors
      if (res.status === 401 || res.status === 403) {
        setError("Session expired. Please login again.");
        setIsPurchasing(null);
        return;
      }

      const data = await res.json();

      if (data.success && data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error || data.message || "Failed to create checkout session");
        setIsPurchasing(null);
      }
    } catch (err) {
      console.error("Purchase error:", err);
      setError("Error connecting to payment service");
      setIsPurchasing(null);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 pb-24">
      <div className="max-w-4xl mx-auto">

        {/* Success Banner */}
        {showSuccess && (
          <div className="mb-6 bg-green-900/40 border border-green-700 text-green-300 p-4 rounded-xl flex items-center gap-3 animate-fade-in">
            <CheckCircle className="w-6 h-6 shrink-0" />
            <div>
              <p className="font-bold">Purchase Successful!</p>
              <p className="text-sm text-green-400">{coinsParam} coins have been added to your balance.</p>
            </div>
          </div>
        )}

        {/* Cancelled Banner */}
        {showCancelled && (
          <div className="mb-6 bg-yellow-900/30 border border-yellow-700 text-yellow-300 p-4 rounded-xl flex items-center gap-3 animate-fade-in">
            <XCircle className="w-6 h-6 shrink-0" />
            <div>
              <p className="font-bold">Payment Cancelled</p>
              <p className="text-sm text-yellow-400">No charges were made. Try again whenever you're ready.</p>
            </div>
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <div className="mb-6 bg-red-900/30 border border-red-800 text-red-400 p-4 rounded-xl flex items-center gap-3">
            <XCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Header with Balance */}
        <div className="flex justify-between items-center mb-8 bg-gray-900 p-6 rounded-2xl border border-gray-800">
          <div>
            <h1 className="text-2xl font-black">Get Coins</h1>
            <p className="text-gray-400 text-sm">Support your favorite streamers</p>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-400 mb-1">Your Balance</div>
            <div className="flex items-center justify-end gap-2 text-2xl font-bold text-yellow-400">
              <Coins className="w-6 h-6" />
              {balance.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Packages Grid */}
        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-blue-500" /> Coin Packages
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {COIN_PACKAGES.map((pkg) => (
            <div
              key={pkg.id}
              className="bg-gray-900 border border-gray-800 hover:border-blue-500 rounded-xl p-5 relative group transition-all"
            >
              {pkg.bonus > 0 && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-pink-600 text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wide">
                  +{pkg.bonus} Bonus
                </div>
              )}

              <div className="flex flex-col items-center text-center mt-2">
                <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Coins className="w-8 h-8 text-yellow-400" />
                </div>

                <h3 className="text-2xl font-bold text-white mb-1">
                  {pkg.amount.toLocaleString()}
                </h3>
                <p className="text-sm text-gray-400 mb-1">Coins</p>
                {pkg.bonus > 0 && (
                  <p className="text-xs text-pink-400 font-semibold mb-4">
                    Total: {(pkg.amount + pkg.bonus).toLocaleString()}
                  </p>
                )}
                {pkg.bonus === 0 && <div className="mb-4" />}

                <button
                  onClick={() => handleBuyCoins(pkg)}
                  disabled={isPurchasing === pkg.id}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 text-white font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  {isPurchasing === pkg.id ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      ${pkg.price} <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* How It Works */}
        <div className="mt-10 bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h3 className="font-bold text-lg mb-4">How It Works</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-900/50 text-blue-400 flex items-center justify-center font-bold shrink-0">1</div>
              <div>
                <p className="font-semibold text-white">Choose a Package</p>
                <p className="text-gray-400">Pick the coin amount that fits your budget.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-900/50 text-blue-400 flex items-center justify-center font-bold shrink-0">2</div>
              <div>
                <p className="font-semibold text-white">Secure Checkout</p>
                <p className="text-gray-400">Pay securely via Stripe. Cards &amp; digital wallets accepted.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-900/50 text-blue-400 flex items-center justify-center font-bold shrink-0">3</div>
              <div>
                <p className="font-semibold text-white">Spend on Streams</p>
                <p className="text-gray-400">Use coins for super chats, gifts, and predictions.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Legal / Info */}
        <div className="mt-8 border-t border-gray-800 pt-6 text-center text-gray-500 text-xs space-y-1">
          <p>Payments processed securely by Stripe. Coins are non-refundable.</p>
          <p>Coins never expire. Balance updates instantly after payment.</p>
        </div>
      </div>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
