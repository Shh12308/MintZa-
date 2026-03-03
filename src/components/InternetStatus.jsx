import React, { useEffect, useState } from "react";

const InternetStatus = ({ children }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const handleRetry = async () => {
    setChecking(true);

    try {
      // try pinging a small request
      await fetch("https://www.google.com/favicon.ico", {
        method: "HEAD",
        mode: "no-cors",
      });

      setIsOnline(true);
    } catch (error) {
      setIsOnline(false);
    }

    setChecking(false);
  };

  if (!isOnline) {
    return (
      <div style={styles.wrapper}>
        <div style={styles.box}>
          <h2>No Internet Connection</h2>
          <p>Please check your WiFi or mobile data.</p>
          <button style={styles.button} onClick={handleRetry}>
            {checking ? "Checking..." : "Retry"}
          </button>
        </div>
      </div>
    );
  }

  return children;
};

const styles = {
  wrapper: {
    position: "fixed",
    inset: 0,
    backgroundColor: "#000",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 9999,
    color: "white",
  },
  box: {
    textAlign: "center",
  },
  button: {
    marginTop: "15px",
    padding: "10px 20px",
    backgroundColor: "red",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
};

export default InternetStatus;
