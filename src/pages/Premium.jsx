import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { useNavigate } from 'react-router-dom';
import { 
  Star, 
  Shield, 
  Crown, 
  Check, 
  ChevronDown, 
  ChevronUp,
  Palette,
  Eye,  // Add this line
  Loader
} from 'lucide-react';
// Initialize Stripe with your publishable key
const stripePromise = loadStripe('pk_test_YOUR_STRIPE_PUBLISHABLE_KEY');

const Premium = () => {
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [processingPlan, setProcessingPlan] = useState(null);
  const navigate = useNavigate();

  // Your custom backend URL
  const BACKEND_URL = 'https://api.mintza.com';

  useEffect(() => {
    // Check if user is logged in (you can replace this with your auth logic)
    const checkAuthStatus = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (token) {
          const response = await fetch(`${BACKEND_URL}/api/auth/me`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (response.ok) {
            const userData = await response.json();
            setUser(userData);
          }
        }
      } catch (error) {
        console.error("Error checking auth status:", error);
      }
    };
    
    checkAuthStatus();
  }, []);

  const toggleFaq = (index) => {
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  const handleSubscribe = async (plan) => {
    if (!user) {
      // Redirect to login if user is not authenticated
      navigate('/login?redirect=/premium');
      return;
    }
    
    setProcessingPlan(plan);
    setLoading(true);
    
    try {
      const token = localStorage.getItem('authToken');
      
      // Create checkout session on your backend
      const response = await fetch(`${BACKEND_URL}/api/create-checkout-session`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          plan: plan,
          userId: user.id,
          successUrl: `${window.location.origin}/payment/success`,
          cancelUrl: `${window.location.origin}/payment/cancel`
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }
      
      const { sessionId } = await response.json();
      
      // Redirect to Stripe Checkout
      const stripe = await stripePromise;
      const { error } = await stripe.redirectToCheckout({
        sessionId,
      });
      
      if (error) {
        console.error('Stripe redirect error:', error);
        alert('Payment failed. Please try again.');
      }
    } catch (error) {
      console.error("Error during subscription:", error);
      alert('Failed to process subscription. Please try again.');
    } finally {
      setLoading(false);
      setProcessingPlan(null);
    }
  };

  const faqData = [
    {
      question: "Can I cancel my subscription anytime?",
      answer: "Yes! You can cancel anytime via your dashboard. You'll still retain access for the remainder of your billing period."
    },
    {
      question: "Is there a refund policy?",
      answer: "Yes. Monthly and Elite users get a 3-day window. Yearly plans get 7 days. Just reach out to support."
    },
    {
      question: "Will my plan auto-renew?",
      answer: "Yes, plans renew automatically unless you cancel. We'll email you before renewal."
    },
    {
      question: "Which devices are supported?",
      answer: "MintZa works on mobile, tablet, desktop, and smart TVs. Elite plans support up to 5 simultaneous devices."
    },
    {
      question: "What payment methods are accepted?",
      answer: "We accept all major credit cards, debit cards, and digital wallets through Stripe."
    },
    {
      question: "How do custom themes work?",
      answer: "Premium and Elite users can choose from exclusive themes or create their own custom color schemes to personalize their MintZa experience."
    },
    {
      question: "How do message notifications work?",
      answer: "Elite users receive instant notifications when someone screenshots or saves their messages, giving you complete control over your content privacy."
    }
  ];

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto p-6 text-center">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <svg className="w-10 h-10 text-blue-400" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2a10 10 0 0 0-3.9 19.3c.6.1.8-.2.8-.5v-2c-3.3.7-4-1.6-4-1.6-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 3 .9.1-.7.4-1.1.7-1.3-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.4 1.2-3.3 0-.3-.5-1.3.1-2.6 0 0 1-.3 3.3 1.2a11.6 11.6 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.3.1 2.3.1 2.6.7.9 1.2 2 1.2 3.3 0 4.5-2.7 5.5-5.3 5.8.4.3.7.9.7 1.9v2.8c0 .3.2.6.8.5A10 10 0 0 0 12 2z"/>
            </svg>
            <h1 className="text-4xl font-bold text-blue-400">MintZa Premium</h1>
          </div>
          
          {user && (
            <div className="flex items-center space-x-2">
              <img 
                src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}&background=random`} 
                alt={user.name}
                className="w-10 h-10 rounded-full"
              />
              <span className="text-sm">{user.name}</span>
            </div>
          )}
        </div>

        <p className="mb-4 text-lg">Unlock the <strong>best video experience</strong> and <strong>enjoy content like never before</strong>!</p>

        <div className="flex flex-wrap justify-center gap-6">
          {/* Monthly Plan */}
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg w-80 border-2 border-yellow-400 transform transition-all duration-300 hover:scale-105 hover:shadow-xl">
            <h2 className="text-xl font-bold text-yellow-400 flex items-center justify-center gap-1">
              Monthly Plan
              <Star className="w-4 h-4 text-yellow-400" />
            </h2>
            <p className="text-lg mt-2">$4.99 / month</p>
            <ul className="text-left mt-4 text-sm space-y-2">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>7-day Free Trial</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>3-day Refund Window</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Ad-Free Viewing</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>HD & 4K Streaming</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Unlimited Watch History</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Personalized Recommendations</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>1 Free Highlighted Comment/Month</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Invite Friends to Earn Free Months</span>
              </li>
            </ul>
            <div className="mt-4">
              <button 
                className="w-full bg-yellow-500 hover:bg-yellow-600 px-4 py-2 rounded transition-colors duration-200 flex items-center justify-center gap-2"
                onClick={() => handleSubscribe('monthly')}
                disabled={loading}
              >
                {processingPlan === 'monthly' ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Subscribe'
                )}
              </button>
            </div>
          </div>

          {/* Yearly Plan */}
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg w-80 border-2 border-green-400 transform transition-all duration-300 hover:scale-105 hover:shadow-xl">
            <h2 className="text-xl font-bold text-green-400 flex items-center justify-center gap-1">
              Yearly Plan
              <Shield className="w-4 h-4 text-yellow-500" />
            </h2>
            <p className="text-lg mt-2">$49.99 / year</p>
            <ul className="text-left mt-4 text-sm space-y-2">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Save 30% vs Monthly</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>7-day Refund Window</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>All Monthly Features</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>8K Ultra HD Streaming</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Early Access to New Videos</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Premium Curated Playlists</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>10 Highlighted Comments/Year</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Send 1 Gift Plan Per Year</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>"Founding Member" Badge</span>
              </li>
              <li className="flex items-start gap-2 mt-3 pt-3 border-t border-gray-700">
                <Palette className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                <span className="text-purple-400 font-semibold">Custom Themes</span>
              </li>
            </ul>
            <div className="mt-4">
              <button 
                className="w-full bg-green-500 hover:bg-green-600 px-4 py-2 rounded transition-colors duration-200 flex items-center justify-center gap-2"
                onClick={() => handleSubscribe('yearly')}
                disabled={loading}
              >
                {processingPlan === 'yearly' ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Subscribe'
                )}
              </button>
            </div>
          </div>

          {/* Elite Plan */}
          <div className="bg-gray-800 p-6 rounded-lg shadow-lg w-80 border-2 border-red-500 transform transition-all duration-300 hover:scale-105 hover:shadow-xl relative">
            <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-red-500 px-3 py-1 rounded-full text-xs font-bold">
              MOST POPULAR
            </div>
            <h2 className="text-xl font-bold text-red-400 flex items-center justify-center gap-1">
              Elite Plan
              <Crown className="w-4 h-4 text-red-500" />
            </h2>
            <p className="text-lg mt-2">$14.99 / month</p>
            <ul className="text-left mt-4 text-sm space-y-2">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>3-day Refund Window</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>All Yearly Features</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Fast Lane Streaming (No Buffering)</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>5 Devices at Once</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>VIP Badge in Comments</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Access to Beta Features</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Exclusive Lounge Content</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                <span>Direct Feedback on Features</span>
              </li>
              <li className="flex items-start gap-2 mt-3 pt-3 border-t border-gray-700">
                <Palette className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                <span className="text-purple-400 font-semibold">Custom Themes</span>
              </li>
              <li className="flex items-start gap-2">
                <Eye className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                <span className="text-red-400 font-semibold">Message Screenshots/Saves Notifications</span>
              </li>
            </ul>
            <div className="mt-4">
              <button 
                className="w-full bg-red-500 hover:bg-red-600 px-4 py-2 rounded transition-colors duration-200 flex items-center justify-center gap-2"
                onClick={() => handleSubscribe('elite')}
                disabled={loading}
              >
                {processingPlan === 'elite' ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Subscribe'
                )}
              </button>
            </div>
          </div>
        </div>

        <p className="mt-6 text-sm text-gray-400">
          * Monthly & Elite: 3-day refund window<br />
          * Yearly: 7-day refund window<br />
          * Cancel anytime. No hidden fees.<br />
          * Secure payments powered by Stripe
        </p>
      </div>

      {/* FAQ Section */}
      <div className="max-w-3xl mx-auto mt-16 px-6">
        <h2 className="text-3xl font-bold text-center mb-6">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqData.map((faq, index) => (
            <div key={index} className="bg-gray-800 rounded-lg overflow-hidden">
              <button
                className="w-full text-left p-4 focus:outline-none focus:bg-gray-700 transition-colors duration-200 flex justify-between items-center"
                onClick={() => toggleFaq(index)}
              >
                <span className="font-semibold text-lg">{faq.question}</span>
                {expandedFaq === index ? (
                  <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
              </button>
              {expandedFaq === index && (
                <div className="px-4 pb-4 text-sm text-gray-300">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Premium;
