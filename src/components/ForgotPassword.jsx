import React, { useState, useRef } from 'react';

// --- CONFIGURATION ---
// Change this to your actual backend URL
const API_URL = 'https://quick-production-b60d.up.railway.app'; 

// --- STYLES (CSS-in-JS) ---
const styles = {
  container: {
    maxWidth: '420px',
    margin: '40px auto',
    padding: '40px 32px',
    background: 'rgba(30, 41, 59, 0.8)', // Dark bg
    backdropFilter: 'blur(12px)',
    borderRadius: '24px',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
    color: '#f8fafc',
    fontFamily: 'sans-serif',
    border: '1px solid rgba(255, 255, 255, 0.1)'
  },
  progressBar: {
    height: '4px',
    background: 'rgba(255,255,255,0.1)',
    borderRadius: '2px',
    marginBottom: '24px',
    overflow: 'hidden'
  },
  progressFill: (step) => ({
    height: '100%',
    background: '#6366f1', // Primary Color
    width: step === 1 ? '33%' : step === 2 ? '66%' : '100%',
    transition: 'width 0.4s ease'
  }),
  title: {
    fontSize: '1.5rem',
    fontWeight: '700',
    marginBottom: '8px',
    background: 'linear-gradient(to right, #818cf8, #c084fc)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    textAlign: 'center'
  },
  subtitle: {
    textAlign: 'center',
    color: '#94a3b8',
    marginBottom: '30px',
    fontSize: '0.9rem'
  },
  inputGroup: {
    marginBottom: '20px'
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontSize: '0.85rem',
    color: '#94a3b8',
    fontWeight: '500'
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    background: 'rgba(15, 23, 42, 0.6)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '12px',
    color: 'white',
    fontSize: '1rem',
    outline: 'none',
    boxSizing: 'border-box' // Fix width issues
  },
  inputFocus: {
    borderColor: '#6366f1',
    boxShadow: '0 0 0 3px rgba(99, 102, 241, 0.2)'
  },
  // Code Inputs Specific
  codeContainer: {
    display: 'flex',
    gap: '8px',
    justifyContent: 'space-between'
  },
  codeInput: {
    width: '45px',
    height: '55px',
    textAlign: 'center',
    fontSize: '1.25rem',
    fontWeight: '700',
    background: 'rgba(15, 23, 42, 0.6)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '10px',
    color: 'white',
    outline: 'none'
  },
  button: {
    width: '100%',
    padding: '14px',
    border: 'none',
    borderRadius: '12px',
    background: '#6366f1',
    color: 'white',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background 0.2s'
  },
  buttonHover: {
    background: '#4f46e5'
  },
  linkButton: {
    background: 'none',
    border: 'none',
    color: '#6366f1',
    cursor: 'pointer',
    fontSize: '0.9rem',
    marginTop: '16px',
    width: '100%',
    textDecoration: 'underline'
  },
  errorText: {
    color: '#ef4444',
    fontSize: '0.85rem',
    marginTop: '5px',
    textAlign: 'center'
  },
  successText: {
    color: '#22c55e',
    textAlign: 'center',
    marginBottom: '20px'
  },
  spinner: {
    border: '2px solid rgba(255,255,255,0.3)',
    borderTop: '2px solid white',
    borderRadius: '50%',
    width: '18px',
    height: '18px',
    animation: 'spin 0.8s linear infinite',
    marginRight: '8px'
  }
};

// Add keyframes for spinner via style tag if not globally available
const injectSpinnerKeyframes = () => {
  if (!document.getElementById('spinner-style')) {
    const style = document.createElement('style');
    style.id = 'spinner-style';
    style.innerHTML = `@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`;
    document.head.appendChild(style);
  }
};
injectSpinnerKeyframes();

const ForgotPassword = () => {
  // --- STATE ---
  const [step, setStep] = useState(1); // 1: Email, 2: Code, 3: New Password
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // Form Data
  const [email, setEmail] = useState('');
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Refs for code inputs
  const inputRefs = useRef([]);

  // --- HANDLERS ---

  // 1. Handle Email Submit
  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();

      if (res.ok) {
        setSuccessMsg(data.message || 'Code sent!');
        setTimeout(() => { setSuccessMsg(''); setStep(2); }, 1000);
      } else {
        throw new Error(data.error || 'Failed to send code');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 2. Handle Code Input Logic
  const handleCodeChange = (index, value) => {
    // Allow only numbers
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1].focus();
    }
    setError('');
  };

  const handleCodeKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handleCodePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').slice(0, 6);
    const digits = pasteData.replace(/\D/g, '').split('');
    
    if (digits.length > 0) {
      const newCode = [...code];
      digits.forEach((d, i) => {
        if (i < 6) newCode[i] = d;
      });
      setCode(newCode);
      // Focus the last filled input or the next empty one
      const focusIndex = Math.min(digits.length, 5);
      inputRefs.current[focusIndex].focus();
    }
  };

  // 3. Verify Code
  const handleVerifyCode = async (e) => {
    e.preventDefault();
    const fullCode = code.join('');
    
    if (fullCode.length !== 6) {
      return setError('Please enter the full 6-digit code.');
    }

    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: fullCode })
      });
      const data = await res.json();

      if (res.ok) {
        setSuccessMsg('Code Verified!');
        setTimeout(() => { setSuccessMsg(''); setStep(3); }, 1000);
      } else {
        throw new Error(data.error || 'Invalid code');
      }
    } catch (err) {
      setError(err.message);
      // Clear code on error
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0].focus();
    } finally {
      setLoading(false);
    }
  };

  // 4. Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    
    if (password !== confirmPassword) return setError("Passwords don't match");
    if (password.length < 8) return setError("Password must be at least 8 characters");

    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            email, 
            code: code.join(''), 
            newPassword: password 
        })
      });
      const data = await res.json();

      if (res.ok) {
        setSuccessMsg(data.message || 'Password reset successful!');
        // Redirect logic could go here (e.g. navigate('/login'))
        setTimeout(() => {
            // Example window.location.href = '/login';
        }, 2000);
      } else {
        throw new Error(data.error || 'Reset failed');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // --- RENDER ---

  return (
    <div style={styles.container}>
      {/* Progress Bar */}
      <div style={styles.progressBar}>
        <div style={styles.progressFill(step)}></div>
      </div>

      {/* Header */}
      <h2 style={styles.title}>
        {step === 1 ? 'Forgot Password' : step === 2 ? 'Verify Code' : 'New Password'}
      </h2>
      <p style={styles.subtitle}>
        {step === 1 
          ? 'Enter your email to receive a verification code.' 
          : step === 2 
          ? `Code sent to ${email}` 
          : 'Create a strong password for your account.'}
      </p>

      {/* Step 1: Email Form */}
      {step === 1 && (
        <form onSubmit={handleEmailSubmit}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Email Address</label>
            <input 
              type="email" 
              style={styles.input}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <button type="submit" style={styles.button} disabled={loading}>
            {loading && <div style={styles.spinner}></div>}
            {loading ? 'Sending...' : 'Send Code'}
          </button>
        </form>
      )}

      {/* Step 2: Code Form */}
      {step === 2 && (
        <form onSubmit={handleVerifyCode}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Enter Code</label>
            <div style={styles.codeContainer} onPaste={handleCodePaste}>
              {code.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => inputRefs.current[index] = el}
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  style={styles.codeInput}
                  value={digit}
                  onChange={(e) => handleCodeChange(index, e.target.value)}
                  onKeyDown={(e) => handleCodeKeyDown(index, e)}
                />
              ))}
            </div>
          </div>
          <button type="submit" style={styles.button} disabled={loading}>
            {loading && <div style={styles.spinner}></div>}
            {loading ? 'Verifying...' : 'Verify Code'}
          </button>
          <button type="button" style={styles.linkButton} onClick={() => setStep(1)}>
            Change Email
          </button>
        </form>
      )}

      {/* Step 3: Reset Password Form */}
      {step === 3 && (
        <form onSubmit={handleResetPassword}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>New Password</label>
            <input 
              type="password" 
              style={styles.input}
              placeholder="Min. 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Confirm Password</label>
            <input 
              type="password" 
              style={styles.input}
              placeholder="Repeat password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" style={styles.button} disabled={loading}>
            {loading && <div style={styles.spinner}></div>}
            {loading ? 'Updating...' : 'Change Password'}
          </button>
        </form>
      )}

      {/* Feedback Messages */}
      {error && <div style={styles.errorText}>{error}</div>}
      {successMsg && <div style={styles.successText}>{successMsg}</div>}
    </div>
  );
};

export default ForgotPassword;
