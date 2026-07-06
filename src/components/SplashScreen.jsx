import "./SplashScreen.css";

export default function SplashScreen() {
  return (
    <div className="splash-screen">
      <div className="splash-content">
        <div className="logo-container">
          <div className="logo-ring"></div>
          <div className="logo-ring ring-2"></div>
          <div className="logo-core"></div>
        </div>

        <h1 className="brand">Your App</h1>
        <p className="loading-text">Loading experience...</p>

        <div className="progress">
          <div className="progress-bar"></div>
        </div>
      </div>
    </div>
  );
}
