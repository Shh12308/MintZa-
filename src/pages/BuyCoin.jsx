import React, { useEffect, useState } from "react";
import { Coins, CreditCard, ChevronRight } from "lucide-react";
import { BACKEND } from "../utils/api";

// 💳 Coin Packages (Mock Data)
const COIN_PACKAGES = [
  { id: 1, amount: 100, price: 0.99, bonus: 0 },
  { id: 2, amount: 500, price: 4.99, bonus: 50 },
  { id: 3, amount: 1000, price: 9.99, bonus: 150 },
  { id: 4, amount: 5000, price: 39.99, bonus: 1000 },
];

export default function ShopPage() {
  const [balance, setBalance] = useState(0);
  const [isPurchasing, setIsPurchasing] = useState(null); // ID of package being bought

  // Load existing balance
  const loadBalance = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${BACKEND}/wallet/balance`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setBalance(data.balance ?? 0);
    } catch (err) {
      console.error("Failed to load balance", err);
    }
  };

  useEffect(() => {
    loadBalance();
  }, []);

  // Handle "Buy" click (Mocking Stripe Payment)
  const handleBuyCoins = async (pkg) => {
    setIsPurchasing(pkg.id);
    try {
      const token = localStorage.getItem("token");
      
      // API Call to process payment (Stripe/PayPal integration would go here)
      const res = await fetch(`${BACKEND}/wallet/purchase-coins`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: pkg.amount,
          price: pkg.price,
          currency: "usd"
        }),
      });

      const data = await res.json();

      if (data.success) {
        // Update local balance
        setBalance(prev => prev + pkg.amount + pkg.bonus);
        alert(`Successfully purchased ${pkg.amount + pkg.bonus} coins!`);
      } else {
        alert("Purchase failed. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert("Error processing payment");
    } finally {
      setIsPurchasing(null);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 pb-24">
      <div className="max-w-4xl mx-auto">
        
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
                <p className="text-sm text-gray-400 mb-4">Coins</p>
                
                <button
                  onClick={() => handleBuyCoins(pkg)}
                  disabled={isPurchasing === pkg.id}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  {isPurchasing === pkg.id ? (
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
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

        {/* Legal / Info */}
        <div className="mt-12 border-t border-gray-800 pt-6 text-center text-gray-500 text-xs">
          <p>Payments are processed securely. Coins are non-refundable.</p>
        </div>
      </div>
    </div>
  );
}
