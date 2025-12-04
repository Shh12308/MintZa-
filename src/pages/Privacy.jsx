import React, { useEffect, useState } from "react";

export default function PrivacyPolicyPage() {
  const [cookiesAccepted, setCookiesAccepted] = useState(false);

  useEffect(() => {
    const accepted = localStorage.getItem("cookiesAccepted") === "true";
    setCookiesAccepted(accepted);
  }, []);

  const acceptCookies = () => {
    localStorage.setItem("cookiesAccepted", "true");
    setCookiesAccepted(true);
  };

  return (
    <div style={{ fontFamily: "Segoe UI, sans-serif", backgroundColor: "#fdfcfb", color: "#222", padding: "40px", lineHeight: 1.7 }}>
      <div style={{ maxWidth: "900px", margin: "auto" }}>
        <h1 style={{ color: "#ef6c00", textAlign: "center", marginBottom: "40px" }}>Privacy Policy</h1>
        <p><strong>Effective Date:</strong> April 5, 2025</p>

        <div style={{ backgroundColor: "#ef6c00", color: "#fff", padding: "8px 16px", borderRadius: "4px", display: "inline-block", margin: "20px 0", fontWeight: "bold" }}>
          We Do Not Sell Your Personal Data
        </div>

        <p>This Privacy Policy explains how MintZa ("we", "our", "us") collects, uses, stores, and protects your personal information when you use our social media and finance-related services.</p>

        <h2 style={{ color: "#ef6c00" }}>1. Information We Collect</h2>
        <ul>
          <li><strong>Account Information:</strong> Email, username, date of birth, password, financial account identifiers, and verification documents.</li>
          <li><strong>Device & Technical Info:</strong> IP address, browser/device fingerprint, location, operating system, and usage logs.</li>
          <li><strong>Content Data:</strong> Messages, comments, posts, media uploads, and interaction metadata.</li>
          <li><strong>Cookies & Tracking:</strong> Session tokens, preferences, analytics, fraud detection tokens.</li>
          <li><strong>Financial Data:</strong> Transaction history, balances, and payment details (fully encrypted and PCI-DSS compliant).</li>
        </ul>

        <h2 style={{ color: "#ef6c00" }}>2. How We Use Your Data</h2>
        <ul>
          <li>Provide, personalize, and secure social media and finance services.</li>
          <li>Detect and prevent fraud, abuse, and illegal activity.</li>
          <li>Comply with legal obligations, financial regulations, and tax reporting.</li>
          <li>Enforce age-specific moderation and content policies.</li>
          <li>Perform analytics to improve services and product offerings.</li>
        </ul>

        <h2 style={{ color: "#ef6c00" }}>3. Cookies and Tracking</h2>
        <p>We use cookies, local storage, and fingerprinting to:</p>
        <ul>
          <li>Secure sessions and financial transactions</li>
          <li>Personalize your experience</li>
          <li>Detect and prevent fraud</li>
          <li>Analyze platform usage</li>
        </ul>

        <h2 style={{ color: "#ef6c00" }}>4. No Third-Party Advertising Trackers</h2>
        <p>We do not sell your data or use third-party trackers for external marketing. Financial and social media data remains private unless required by law.</p>

        <h2 style={{ color: "#ef6c00" }}>5. User Rights (GDPR, CCPA, DSA)</h2>
        <ul>
          <li>Access your personal and financial data.</li>
          <li>Request correction or deletion of your data.</li>
          <li>Opt out of non-essential data processing.</li>
          <li>Withdraw consent for marketing communications.</li>
          <li>Request portability of your data in a standard format.</li>
        </ul>

        <h2 style={{ color: "#ef6c00" }}>6. Data Retention</h2>
        <p>We retain social media and financial data only as long as necessary to provide services, comply with regulations, or resolve disputes. Financial transaction data is retained per local regulatory requirements.</p>

        <h2 style={{ color: "#ef6c00" }}>7. Account Deletion</h2>
        <p>Email <a href="mailto:support@mintza.xyz" style={{ color: "#ef6c00" }}>support@mintza.xyz</a> to request account deletion. Requests are processed within 14 days, including removal from backups and financial records in compliance with law.</p>

        <h2 style={{ color: "#ef6c00" }}>8. Children's Privacy (COPPA)</h2>
        <p>We do not knowingly collect data from children under 13. Age verification is enforced for social media and finance features:</p>
        <ul>
          <li><strong>Minor ↔ Minor:</strong> Chat allowed with restrictions; no financial features.</li>
          <li><strong>Adult ↔ Minor:</strong> Strict monitoring, automatic content filtering, logging, and moderation alerts.</li>
        </ul>

        <h2 style={{ color: "#ef6c00" }}>9. Security Measures</h2>
        <p>All financial and personal data is encrypted (AES-256), with role-based access control, multi-factor authentication, and continuous fraud monitoring. Adult-minor interactions are closely monitored to prevent exploitation.</p>

        <h2 style={{ color: "#ef6c00" }}>10. Financial Compliance</h2>
        <ul>
          <li>All transactions are PCI-DSS compliant.</li>
          <li>Anti-Money Laundering (AML) and Know Your Customer (KYC) checks are enforced.</li>
          <li>Suspicious transactions are reported to relevant authorities.</li>
        </ul>

        <h2 style={{ color: "#ef6c00" }}>11. Moderation & Safety</h2>
        <p>Automated detection of harmful content, warning systems, and content blocking are applied for social media. Adult-minor interactions are monitored, logged, and reported for policy violations.</p>

        <h2 style={{ color: "#ef6c00" }}>12. Policy Updates</h2>
        <p>We may update this Privacy Policy to comply with regulatory changes. Continued use constitutes acceptance of updates.</p>

        <h2 style={{ color: "#ef6c00" }}>13. Contact</h2>
        <p>Questions or data rights requests? Email <a href="mailto:support@mintza.xyz" style={{ color: "#ef6c00" }}>support@mintza.xyz</a>.</p>

        <footer style={{ marginTop: "40px", textAlign: "center", fontSize: "0.9em", color: "#666" }}>
          &copy; 2025 MintZa, Inc. | All rights reserved.
        </footer>
      </div>

      {/* Cookie Banner */}
      {!cookiesAccepted && (
        <div style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: "#fff3e0",
          color: "#333",
          padding: "15px 20px",
          textAlign: "center",
          fontSize: "14px",
          boxShadow: "0 -2px 6px rgba(0,0,0,0.1)",
          zIndex: 999
        }}>
          We use cookies to personalize your experience on MintZa. By continuing, you agree to our use of cookies.
          <button
            onClick={acceptCookies}
            style={{
              marginLeft: "15px",
              backgroundColor: "#ef6c00",
              color: "white",
              border: "none",
              padding: "8px 16px",
              borderRadius: "4px",
              cursor: "pointer"
            }}
          >
            Got it
          </button>
        </div>
      )}
    </div>
  );
}
