import React, { useEffect, useState } from "react";

export default function TermsPage() {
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
    <div style={{ fontFamily: "Segoe UI, sans-serif", backgroundColor: "#fafafa", color: "#222", padding: "40px", lineHeight: 1.7 }}>
      <div style={{ maxWidth: "900px", margin: "auto" }}>
        <h1 style={{ color: "#e65100", textAlign: "center", marginBottom: "40px" }}>MintZa Terms & Conditions</h1>
        <p><strong>Version:</strong> 1.0 | <strong>Last Updated:</strong> April 2025</p>

        <p>By accessing or using MintZa, you agree to be bound by these Terms & Conditions. If you do not agree with any part of the terms, you may not use the platform.</p>

        <h2 style={{ color: "#e65100" }}>1. Platform Overview</h2>
        <p>MintZa is a user-generated content platform designed for creators and viewers. We provide video hosting, streaming, monetization tools, and discovery features.</p>

        <h2 style={{ color: "#e65100" }}>2. Eligibility & Age Requirements</h2>
        <p>To use MintZa, you must be at least 13 years of age or older in compliance with the Children's Online Privacy Protection Act (COPPA). By using the service, you confirm that you meet this requirement.</p>

        <h2 style={{ color: "#e65100" }}>3. User Responsibilities</h2>
        <ul>
          <li>You agree not to upload or share any content that violates copyright laws, is harmful, abusive, illegal, explicit, or misleading.</li>
          <li>You agree to maintain only one account unless otherwise authorized by MintZa administrators.</li>
          <li>All content you upload must comply with our <a href="/rules" style={{ color: "#e65100" }}>Community Rules</a>.</li>
        </ul>

        <h2 style={{ color: "#e65100" }}>4. Content Ownership & Licensing</h2>
        <p>You retain ownership of your content, but by uploading to MintZa, you grant us a non-exclusive, royalty-free, worldwide license to display, promote, and distribute your content across the platform and affiliated services.</p>

        <h2 style={{ color: "#e65100" }}>5. Monetization Policy</h2>
        <ul>
          <li>Eligibility for monetization is determined by MintZa based on community guidelines, originality, and engagement.</li>
          <li>MintZa reserves the right to withhold, suspend, or revoke monetization privileges at any time.</li>
        </ul>

        <h2 style={{ color: "#e65100" }}>6. Account Suspension and Termination</h2>
        <p>MintZa administrators reserve the right to suspend or permanently ban any account at any time, with or without prior notice, for any reason or no reason at all. This includes but is not limited to violations of platform rules, suspected abuse, or behavior deemed harmful to the community or platform integrity.</p>

        <h2 style={{ color: "#e65100" }}>7. Data Collection</h2>
        <p>By using MintZa, you consent to the collection and storage of the following information:</p>
        <ul>
          <li>Your email address</li>
          <li>Your chosen username and profile information</li>
          <li>Your IP address</li>
          <li>Your browser/device fingerprint</li>
        </ul>
        <p>This data is used for fraud detection, analytics, moderation, and account security. MintZa does not sell your personal data to third-party advertisers.</p>

        <h2 style={{ color: "#e65100" }}>8. Cookies and Tracking</h2>
        <p>MintZa uses cookies and local storage to improve user experience, save preferences, enable secure login, and track usage analytics. By using the site, you agree to the use of cookies in accordance with our <a href="/privacy" style={{ color: "#e65100" }}>Privacy Policy</a>.</p>

        <h2 style={{ color: "#e65100" }}>9. Indemnification</h2>
        <p>You agree to indemnify and hold harmless MintZa, its affiliates, officers, employees, and partners from any claims, damages, liabilities, and expenses (including attorney fees) arising from your use of the platform, your content, or your violation of these Terms.</p>

        <h2 style={{ color: "#e65100" }}>10. Limitation of Liability</h2>
        <p>MintZa is provided "as is" without warranties of any kind. We are not liable for any user-generated content, platform outages, lost data or earnings, or damages arising from use or inability to use the platform.</p>

        <h2 style={{ color: "#e65100" }}>11. Changes to Terms</h2>
        <p>We may update these Terms & Conditions from time to time. Your continued use of the platform after such changes constitutes your acceptance of the updated terms.</p>

        <h2 style={{ color: "#e65100" }}>12. Contact</h2>
        <p>If you have questions about these Terms, please contact us at <a href="mailto:support@mintza.com" style={{ color: "#e65100" }}>support@mintza.com</a>.</p>

        <footer style={{ marginTop: "40px", textAlign: "center", fontSize: "0.9em", color: "#666" }}>
          Version 1.0 | Last updated: April 2025<br />
          &copy; 2025 MintZa, Inc. All rights reserved.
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
          boxShadow: "0 -2px 6px rgba(0,0,0,0.1)"
        }}>
          We use cookies to enhance your experience on MintZa. By continuing to use the site, you agree to our use of cookies.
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
