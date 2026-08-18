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
  Eye,
  Loader,
  PlayCircle,
  Sparkles
} from 'lucide-react';

// Initialize Stripe
const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_KEY);

const Premium = () => {
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [processingPlan, setProcessingPlan] = useState(null);
  const navigate = useNavigate();

  const BACKEND_URL = 'https://quick-production-b60d.up.railway.app';
  const authToken = localStorage.getItem("mintza_token");

  useEffect(() => {
  window.scrollTo(0, 0);
}, []);
  
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const token = localStorage.getItem('mintza_token');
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
  const prevScroll = window.scrollY;

  setExpandedFaq(expandedFaq === index ? null : index);

  setTimeout(() => {
    window.scrollTo({ top: prevScroll });
  }, 0);
};

  const handleSubscribe = async (plan) => {
    if (!user) {
      navigate('/login?redirect=/premium');
      return;
    }

    setProcessingPlan(plan);
    setLoading(true);

    try {
      const token = localStorage.getItem('authToken');

      const tierMap = {
        monthly: 1,
        yearly: 2,
        elite: 3
      };

      const response = await fetch(`${BACKEND_URL}/api/subscriptions/checkout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          tierId: tierMap[plan]
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }

      const { sessionId } = await response.json();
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
      alert('Failed to process subscription.');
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
    <div className="min-h-screen overflow-y-auto bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <div className="container mx-auto px-4 py-12 md:py-20 text-center max-w-7xl relative">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row items-center justify-between mb-12 pb-8 border-b border-[var(--border-color)]">
          <div className="flex items-center space-x-4 mb-6 md:mb-0">
             <div className="w-12 h-12 rounded-xl bg-[var(--accent-gradient)] flex items-center justify-center shadow-[var(--shadow-glow)]">
                <PlayCircle className="text-[var(--bg-primary)]" size={28} />
             </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
              MintZa <span className="text-[var(--accent-color)]">Premium</span>
            </h1>
          </div>
          
          {user && (
            <div className="flex items-center space-x-3 bg-[var(--bg-tertiary)] px-5 py-2.5 rounded-full border border-[var(--border-color)] shadow-[var(--shadow-sm)]">
              <img 
                src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}&background=random`} 
                alt={user.name}
                className="w-9 h-9 rounded-full"
              />
              <span className="text-sm font-semibold text-[var(--text-primary)]">{user.name}</span>
            </div>
          )}
        </div>

        <p className="mb-16 text-lg md:text-xl text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed">
          Unlock the <span className="text-[var(--accent-light)] font-bold">best video experience</span> and enjoy content like never before!
        </p>

        {/* Pricing Grid */}
        <div className="pricing-grid">
          
          {/* Monthly Plan */}
          <div className="plan-card plan-monthly">
            <div className="plan-icon text-[var(--warning-color)]">
              <Star size={24} />
            </div>
            <h2 className="text-2xl font-bold text-[var(--warning-color)] mb-2">Monthly Plan</h2>
            <div className="text-4xl font-extrabold text-[var(--text-primary)] mb-6">
              $4.99 <span className="text-base font-normal text-[var(--text-muted)]">/ mo</span>
            </div>
            
            <ul className="features-list">
              {[
                "7-day Free Trial", "3-day Refund Window", "Ad-Free Viewing", "HD & 4K Streaming",
                "Unlimited Watch History", "Personalized Recommendations", "1 Highlighted Comment", "Invite Friends"
              ].map((item, i) => (
                <li key={i}>
                  <Check className="w-4 h-4 text-[var(--text-muted)] flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            
            <button 
              className="btn-sub btn-monthly"
              onClick={() => handleSubscribe('monthly')}
              disabled={loading}
            >
              {processingPlan === 'monthly' ? <><Loader className="w-4 h-4 animate-spin mr-2"/>Processing...</> : 'Subscribe Now'}
            </button>
          </div>

          {/* Yearly Plan (Best Value) */}
          <div className="plan-card plan-yearly featured">
            <div className="plan-badge bg-[var(--accent-color)]">BEST VALUE</div>
            <div className="plan-icon text-[var(--accent-color)]">
              <Shield size={24} />
            </div>
            <h2 className="text-2xl font-bold text-[var(--accent-color)] mb-2">Yearly Plan</h2>
            <div className="text-4xl font-extrabold text-[var(--text-primary)] mb-6">
              $49.99 <span className="text-base font-normal text-[var(--text-muted)]">/ yr</span>
            </div>
            
            <ul className="features-list">
              {[
                "Save 30% vs Monthly", "7-day Refund Window", "All Monthly Features", "8K Ultra HD",
                "Early Access", "Premium Playlists", "10 Highlighted Comments", "Send 1 Gift Plan"
              ].map((item, i) => (
                <li key={i}>
                  <Check className="w-4 h-4 text-[var(--accent-color)] flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
              <li className="feature-special">
                <Palette className="w-4 h-4 text-[var(--accent-color)] flex-shrink-0" />
                <span className="text-[var(--accent-color)]">Custom Themes</span>
              </li>
            </ul>
            
            <button 
              className="btn-sub btn-yearly"
              onClick={() => handleSubscribe('yearly')}
              disabled={loading}
            >
              {processingPlan === 'yearly' ? <><Loader className="w-4 h-4 animate-spin mr-2"/>Processing...</> : 'Subscribe Now'}
            </button>
          </div>

          {/* Elite Plan */}
          <div className="plan-card plan-elite">
            <div className="plan-badge bg-[var(--danger-color)]">MOST POPULAR</div>
            <div className="plan-icon text-[var(--danger-color)]">
              <Crown size={24} />
            </div>
            <h2 className="text-2xl font-bold text-[var(--danger-color)] mb-2">Elite Plan</h2>
            <div className="text-4xl font-extrabold text-[var(--text-primary)] mb-6">
              $14.99 <span className="text-base font-normal text-[var(--text-muted)]">/ mo</span>
            </div>
            
            <ul className="features-list">
              {[
                "3-day Refund Window", "All Yearly Features", "Fast Lane (No Buffer)", "5 Devices",
                "VIP Badge", "Beta Features", "Exclusive Content", "Direct Feedback"
              ].map((item, i) => (
                <li key={i}>
                  <Check className="w-4 h-4 text-[var(--text-muted)] flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
              <li className="feature-special">
                <Palette className="w-4 h-4 text-[var(--accent-color)] flex-shrink-0" />
                <span className="text-[var(--accent-color)]">Custom Themes</span>
              </li>
              <li className="feature-special">
                <Eye className="w-4 h-4 text-[var(--danger-color)] flex-shrink-0" />
                <span className="text-[var(--danger-color)]">Message Privacy Alerts</span>
              </li>
            </ul>
            
            <button 
              className="btn-sub btn-elite"
              onClick={() => handleSubscribe('elite')}
              disabled={loading}
            >
              {processingPlan === 'elite' ? <><Loader className="w-4 h-4 animate-spin mr-2"/>Processing...</> : 'Subscribe Now'}
            </button>
          </div>

        </div>

        <div className="mt-16 text-sm text-[var(--text-muted)] max-w-2xl mx-auto opacity-80">
          <p className="mb-1">* Monthly & Elite: 3-day refund window | Yearly: 7-day refund window</p>
          <p className="mb-1">* Cancel anytime. No hidden fees.</p>
          <p>* Secure payments powered by Stripe</p>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="max-w-4xl mx-auto px-6 pb-20">
        <h2 className="text-3xl font-bold text-center mb-8 text-[var(--text-primary)]">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqData.map((faq, index) => (
            <div key={index} className="faq-item">
              <button
                className="w-full text-left p-5 focus:outline-none flex justify-between items-center transition-colors"
                onClick={() => toggleFaq(index)}
              >
                <span className="font-semibold text-lg text-[var(--text-primary)]">{faq.question}</span>
                {expandedFaq === index ? (
                  <ChevronUp className="w-5 h-5 text-[var(--accent-color)]" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[var(--text-muted)]" />
                )}
              </button>
              {expandedFaq === index && (
                <div className="px-5 pb-5 text-sm text-[var(--text-secondary)] border-t border-[var(--border-color)] pt-4 leading-relaxed">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* CSS Specific to this Page to work with Global Variables */}
      <style>{`
      html, body {
  height: 100%;
  overflow-y: auto;
}

#root {
  min-height: 100%;
  display: flex;
  flex-direction: column;
}

body.loading {
  overflow: hidden;
}

body {
  -webkit-overflow-scrolling: touch;
}

        /* Pricing Grid Layout */
        .pricing-grid {
            display: grid;
            grid-template-columns: 1fr;
            gap: 2rem;
            align-items: stretch;
        }

        @media (min-width: 1024px) {
            .pricing-grid {
                grid-template-columns: repeat(3, 1fr);
                gap: 2.5rem;
            }
        }

        /* Plan Cards */
        .plan-card {
            background: var(--bg-secondary);
            border: 1px solid var(--border-color);
            border-top-width: 4px;
            border-radius: var(--radius-xl);
            padding: 2.5rem 2rem;
            display: flex;
            flex-direction: column;
            position: relative;
            transition: transform var(--transition-normal), box-shadow var(--transition-normal);
        }

        .plan-card:hover {
            transform: translateY(-8px);
            box-shadow: var(--shadow-lg);
            border-color: rgba(255,255,255,0.15);
        }

        /* Featured Card (Yearly) */
        .plan-card.featured {
            transform: scale(1.05);
            z-index: 10;
            border-color: var(--accent-color);
            box-shadow: 0 10px 40px -10px rgba(16, 185, 129, 0.3);
        }
        
        .plan-card.featured:hover {
            transform: scale(1.05) translateY(-8px);
            box-shadow: 0 20px 50px -10px rgba(16, 185, 129, 0.4);
        }

        /* Card Borders */
        .plan-monthly { border-top-color: var(--warning-color); }
        .plan-elite { border-top-color: var(--danger-color); }

        /* Badges */
        .plan-badge {
            position: absolute;
            top: -12px;
            left: 50%;
            transform: translateX(-50%);
            padding: 4px 16px;
            border-radius: 99px;
            font-size: 0.75rem;
            font-weight: 800;
            letter-spacing: 0.05em;
            text-transform: uppercase;
            box-shadow: var(--shadow-sm);
            color: white;
            z-index: 20;
        }

        /* Icons */
        .plan-icon {
            width: 48px;
            height: 48px;
            margin: 0 auto 1rem;
            display: flex;
            align-items: center;
            justify-content: center;
            background: var(--bg-tertiary);
            border-radius: 50%;
        }

        /* Features List */
        .features-list {
            list-style: none;
            padding: 0;
            margin: 0 0 2rem;
            text-align: left;
            flex: 1;
        }

        .features-list li {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            margin-bottom: 12px;
            font-size: 0.9rem;
            color: var(--text-secondary);
        }

        .feature-special {
            margin-top: 16px;
            padding-top: 16px;
            border-top: 1px solid var(--border-color);
            font-weight: 600 !important;
        }

        /* Buttons */
        .btn-sub {
            width: 100%;
            padding: 12px 20px;
            border-radius: var(--radius-md);
            font-weight: 600;
            font-size: 1rem;
            cursor: pointer;
            transition: all var(--transition-fast);
            border: none;
            color: var(--bg-primary);
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .btn-monthly { background-color: var(--warning-color); }
        .btn-monthly:hover { background-color: #ca8a04; }

        .btn-yearly { 
            background-color: var(--accent-color); 
            box-shadow: 0 4px 15px rgba(16, 185, 129, 0.4);
        }
        .btn-yearly:hover { background-color: var(--accent-hover); }

        .btn-elite { background-color: var(--danger-color); }
        .btn-elite:hover { background-color: #dc2626; }

        .btn-sub:disabled {
            opacity: 0.7;
            cursor: not-allowed;
        }

        /* FAQ Item */
        .faq-item {
            background: var(--bg-secondary);
            border-radius: var(--radius-lg);
            overflow: hidden;
            border: 1px solid var(--border-color);
            transition: border-color var(--transition-fast);
        }
        .faq-item:hover {
            border-color: rgba(255,255,255,0.1);
        }
      `}</style>
    </div>
  );
};

export default Premium;
