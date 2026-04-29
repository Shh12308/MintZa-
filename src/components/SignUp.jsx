import React, { useState, useEffect, useCallback, Component } from 'react';
import { Turnstile } from "@marsidev/react-turnstile";

// --- ERROR BOUNDARY TO CATCH RENDER-TIME DOMException ---
class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, errorCount: 0 };
    }

    static getDerivedStateFromError(error) {
        // Only catch DOMException errors from extensions
        if (error instanceof DOMException || 
            error?.constructor?.name === 'DOMException' ||
            String(error).includes('DOMException') ||
            String(error).includes('insertSync')) {
            return { hasError: false, errorCount: 0 }; // Don't show error UI
        }
        return { hasError: true, errorCount: 0 };
    }

    componentDidCatch(error, errorInfo) {
        // Silently ignore extension-related DOMExceptions
        if (error instanceof DOMException || 
            error?.constructor?.name === 'DOMException') {
            return;
        }
        console.error("ErrorBoundary caught:", error, errorInfo);
    }

    render() {
        return this.props.children;
    }
}

// --- ICONS (SVG Components) ---
const Icons = {
    Google: () => (
        <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="currentColor" d="M21.35,11.1H12.18V13.83H18.69C18.36,17.64 15.19,19.27 12.19,19.27C8.36,19.27 5,16.25 5,12C5,7.9 8.2,4.73 12.2,4.73C15.29,4.73 17.1,6.7 17.1,6.7L19,4.72C19,4.72 16.56,2 12.1,2C6.42,2 2.03,6.8 2.03,12C2.03,17.05 6.16,22 12.25,22C17.6,22 21.5,18.33 21.5,12.91C21.5,11.76 21.35,11.1 21.35,11.1V11.1Z" /></svg>
    ),
    Apple: () => (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>
    ),
    Chevron: () => (
        <svg className="w-4 h-4 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
    ),
    Check: () => (
        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
    )
};

// --- HELPER: Check if error is from browser extension ---
const isBrowserExtensionError = (err) => {
    if (!err) return false;
    
    // Check various ways DOMException might be identified
    const checks = [
        err instanceof DOMException,
        err?.constructor?.name === 'DOMException',
        String(err).includes('DOMException'),
        String(err).includes('insertSync'),
        err?.name === 'DOMException',
        err?.message?.includes('insertSync'),
        // Some extensions throw errors with these messages
        err?.message?.includes('The operation was aborted'),
        err?.message?.includes('request was cancelled'),
    ];
    
    return checks.some(Boolean);
};

// --- HELPER: Safe fetch that handles extension interference ---
const safeFetch = async (url, options = {}) => {
    try {
        const response = await fetch(url, {
            ...options,
            // Add signal to potentially cancel if extension interferes
            signal: AbortSignal.timeout?.(10000) || undefined,
        });
        return response;
    } catch (err) {
        // If it's an extension error, we still want to throw but mark it
        if (isBrowserExtensionError(err)) {
            err._isExtensionError = true;
        }
        throw err;
    }
};

const SignUp = () => {
    const API_BASE = "https://quick-production-b60d.up.railway.app";

    // --- STATE MANAGEMENT ---
    const [step, setStep] = useState("options"); 
    const [status, setStatus] = useState("");
    const [rayId, setRayId] = useState("");
    const [captchaToken, setCaptchaToken] = useState(null);

    const [form, setForm] = useState({
        email: "",
        password: "",
        day: "",
        month: "",
        year: "",
        username: "",
        profilePic: null,
        coverPhoto: null,
    });

    const [passwordStrength, setPasswordStrength] = useState(0);
    const [usernameStatus, setUsernameStatus] = useState("idle"); 
    const [emailStatus, setEmailStatus] = useState("idle"); 
    const [suggestions, setSuggestions] = useState([]);
    const [emailValid, setEmailValid] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
    const [checkRetryCount, setCheckRetryCount] = useState(0);

    // --- STYLES & ANIMATIONS ---
    const styles = `
        @keyframes slideUp {
            0% { opacity: 0; transform: translateY(10px); }
            100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
            0% { opacity: 0; }
            100% { opacity: 1; }
        }
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-fade-in { animation: fadeIn 0.2s ease-out forwards; }
    `;

    const baseInputClass = "w-full h-12 bg-[#262626] text-sm text-white px-4 rounded-lg outline-none border border-transparent focus:border-[#facc15] transition-all placeholder-gray-500";
    const btnPrimary = "w-full h-11 bg-[#facc15] text-black text-sm font-semibold rounded-lg hover:bg-yellow-400 transition-transform active:scale-[0.98]";
    const btnSecondary = "w-full h-11 bg-[#262626] text-white text-sm font-semibold rounded-lg border border-white/10 hover:bg-[#333] transition-colors";

    // --- HANDLERS ---
    const handleChange = useCallback((e) => {
        setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
        // Reset retry count on new input
        setCheckRetryCount(0);
    }, []);

    const handleEmailSignupClick = useCallback(() => {
        setStep("credentials");
    }, []);

    const handleCredentialsSubmit = useCallback((e) => {
        e.preventDefault();
        setStatus("");

        const day = parseInt(form.day), month = parseInt(form.month), year = parseInt(form.year);
        if (!day || !month || !year) return setStatus("Enter your birthday.");
        
        const birthDate = new Date(year, month - 1, day);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;

        if (isNaN(age) || age < 1) return setStatus("Invalid date.");
        if (!emailValid) return setStatus("Invalid email.");
        if (passwordStrength < 3) return setStatus("Password is too weak.");
        if (!captchaToken) return setStatus("Complete the security check.");

        setStatus("");
        setRayId(Math.random().toString(36).substring(2, 15));
        setStep("checking");

        setTimeout(() => setStep("username"), 2500);
    }, [form, emailValid, passwordStrength, captchaToken]);

    const selectSuggestion = useCallback((name) => {
        setForm(prev => ({ ...prev, username: name }));
        setUsernameStatus("available");
        setSuggestions([]);
    }, []);

    const handleUsernameNext = useCallback(() => {
        if (usernameStatus !== "available") return;
        setStep("profile");
    }, [usernameStatus]);

    const handleFinalSubmit = useCallback(async (e) => {
        e.preventDefault();
        setStatus("Creating account...");
        setIsLoading(true);

        const formData = new FormData();
        formData.append("username", form.username);
        formData.append("email", form.email);
        formData.append("password", form.password);
        formData.append("dob", `${form.year}-${form.month.toString().padStart(2,'0')}-${form.day.toString().padStart(2,'0')}`);
        formData.append("captchaToken", captchaToken);
        if (form.profilePic) formData.append("profilePic", form.profilePic);
        if (form.coverPhoto) formData.append("coverPhoto", form.coverPhoto);

        try {
            const res = await safeFetch(`${API_BASE}/signup`, { 
                method: "POST", 
                body: formData 
            });
            
            const data = await res.json();
            
            if (!res.ok) throw new Error(data.error || "Signup failed");
            
            if (data.token) {
                localStorage.setItem('mintza_token', data.token);
                localStorage.setItem('mintza_user', JSON.stringify(data.user));
            }
            
            setStatus("✅ Account created!");
            
            if (data.token) {
                if (data.user.is_kid) {
                    setTimeout(() => window.location.href = "/kids", 1000);
                } else {
                    setTimeout(() => window.location.href = "/home", 1000);
                }
            } else {
                setTimeout(() => window.location.href = "/login", 1500);
            }
        } catch (err) {
            // Ignore extension errors on final submit too
            if (isBrowserExtensionError(err)) return;
            
            setStatus("❌ " + err.message);
            setIsLoading(false);
        }
    }, [form, captchaToken, API_BASE]);

    const oauthLogin = useCallback((provider) => {
        window.location.href = `${API_BASE}/auth/${provider}`;
    }, [API_BASE]);

    // --- EFFECTS ---
    useEffect(() => {
        const pwd = form.password;
        let s = 0;
        if (pwd.length > 5) s++;
        if (pwd.length > 8) s++;
        if (/[A-Z]/.test(pwd)) s++;
        if (/[0-9]/.test(pwd)) s++;
        if (/[^A-Za-z0-9]/.test(pwd)) s++;
        setPasswordStrength(s);
    }, [form.password]);

    useEffect(() => { 
        setEmailValid(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)); 
    }, [form.email]);

    // --- FIXED EFFECT: Robust Availability Check ---
    useEffect(() => {
        if (step !== "username") return;
        
        // Reset UI states
        setUsernameStatus("idle");
        setEmailStatus("idle");
        setSuggestions([]);
        setIsCheckingAvailability(true);

        const abortController = new AbortController();
        
        const checkAvailability = async () => {
            if (!form.username || !form.email) { 
                setIsCheckingAvailability(false);
                return; 
            }

            try {
                const params = new URLSearchParams({
                    username: form.username,
                    email: form.email
                }).toString();

                // Use AbortController for cleanup
                const r = await fetch(`${API_BASE}/check-username?${params}`, {
                    signal: abortController.signal
                });
                
                const data = await r.json();
                
                // Only update state if component is still mounted and request wasn't aborted
                if (abortController.signal.aborted) return;
                
                // Use functional updates to batch state changes
                setUsernameStatus(prev => data.usernameAvailable ? "available" : "taken");
                setEmailStatus(prev => data.emailAvailable ? "available" : "taken");
                setSuggestions(prev => !data.usernameAvailable 
                    ? [form.username + Math.floor(Math.random()*100), form.username + "_official"]
                    : []
                );
                
                // Reset retry count on success
                setCheckRetryCount(0);

            } catch (err) {
                // Ignore aborted requests (cleanup)
                if (err.name === 'AbortError') return;
                
                // CRITICAL: Check for extension errors FIRST - don't log them
                if (isBrowserExtensionError(err)) {
                    console.log("[MintZa] Ignored browser extension interference");
                    
                    // Retry automatically if under limit
                    setCheckRetryCount(prev => {
                        if (prev < 2) {
                            setTimeout(() => checkAvailability(), 500);
                            return prev + 1;
                        }
                        return prev;
                    });
                    return;
                }

                // Only log and show UI errors for REAL errors
                console.error("[MintZa] Availability check failed:", err.message);

                if (err.message?.includes("Server Unreachable") || 
                    err.message?.includes("502") ||
                    err.message?.includes("Failed to fetch")) {
                    setStatus("⚠️ Server is experiencing issues. Please try again.");
                } else if (err.message) {
                    setStatus("❌ " + err.message);
                }
            } finally {
                setIsCheckingAvailability(false);
            }
        };

        const timer = setTimeout(checkAvailability, 1000);
        
        return () => {
            clearTimeout(timer);
            abortController.abort();
        };
    }, [form.username, form.email, step, API_BASE]);

    // --- Global error handler for uncaught extension errors ---
    useEffect(() => {
        const handleError = (event) => {
            if (isBrowserExtensionError(event.error)) {
                event.preventDefault();
                return true; // Prevent default error handling
            }
        };

        const handleUnhandledRejection = (event) => {
            if (isBrowserExtensionError(event.reason)) {
                event.preventDefault();
                return true;
            }
        };

        window.addEventListener('error', handleError, true);
        window.addEventListener('unhandledrejection', handleUnhandledRejection);

        return () => {
            window.removeEventListener('error', handleError, true);
            window.removeEventListener('unhandledrejection', handleUnhandledRejection);
        };
    }, []);

    return (
        <ErrorBoundary>
            <div className="min-h-screen flex items-center justify-center bg-black text-white relative font-sans selection:bg-[#facc15]/30">
                <style>{styles}</style>

                {/* Background Ambience */}
                <div className="fixed inset-0 z-[-1] opacity-20 pointer-events-none">
                    <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-[#facc15] rounded-full blur-[120px] mix-blend-screen"></div>
                    <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-blue-600 rounded-full blur-[120px] mix-blend-screen"></div>
                </div>

                {/* Main Card */}
                <div className={`w-full max-w-[400px] bg-[#121212] border border-white/8 rounded-2xl shadow-2xl relative z-20 p-8 mx-4 ${step === 'checking' ? 'blur-sm scale-95 opacity-50' : ''}`}>
                    
                    {/* STEP 1: OPTIONS */}
                    {step === "options" && (
                        <div className="flex flex-col items-center animate-slide-up">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#facc15] to-yellow-600 flex items-center justify-center mb-6 shadow-lg shadow-[#facc15]/20">
                                <svg className="w-8 h-8 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                            </div>
                            
                            <h1 className="text-2xl font-bold mb-1">Welcome to MintZa</h1>
                            <p className="text-gray-400 text-sm mb-8 text-center">Join the community.</p>

                            <div className="w-full space-y-3 mb-6">
                                <button onClick={() => oauthLogin("google")} className={btnSecondary + " flex items-center justify-center gap-3"}>
                                    <Icons.Google /> Continue with Google
                                </button>
                                <button onClick={() => oauthLogin("github")} className={btnSecondary + " flex items-center justify-center gap-3"}>
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                                    Continue with GitHub
                                </button>
                            </div>

                            <div className="flex items-center gap-4 w-full mb-6">
                                <div className="h-px bg-white/10 flex-1"></div>
                                <span className="text-xs text-gray-500 font-medium">OR</span>
                                <div className="h-px bg-white/10 flex-1"></div>
                            </div>

                            <button onClick={handleEmailSignupClick} className={btnPrimary}>
                                Sign up with email
                            </button>
                        </div>
                    )}

                    {/* STEP 2: CREDENTIALS */}
                    {step === "credentials" && (
                        <div className="animate-slide-up">
                            <button onClick={() => setStep("options")} className="text-xs text-gray-500 mb-6 hover:text-white transition-colors flex items-center gap-1">
                                ← Back
                            </button>
                            <h2 className="text-xl font-bold mb-6">Create Account</h2>

                            {status && <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400">{status}</div>}

                            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
                                <input 
                                    name="email" 
                                    type="email" 
                                    placeholder="Email" 
                                    value={form.email} 
                                    onChange={handleChange} 
                                    className={baseInputClass} 
                                    autoComplete="email"
                                />
                                
                                <div className="relative">
                                    <input 
                                        name="password" 
                                        type="password" 
                                        placeholder="Password" 
                                        value={form.password} 
                                        onChange={handleChange} 
                                        className={baseInputClass}
                                        autoComplete="new-password"
                                    />
                                    {form.password && (
                                        <div className="absolute -bottom-3 left-0 w-full flex gap-1">
                                            {[1,2,3,4].map(i => (
                                                <div key={i} className={`h-0.5 flex-1 rounded-full transition-colors ${passwordStrength >= i ? (passwordStrength > 3 ? 'bg-green-500' : 'bg-[#facc15]') : 'bg-white/10'}`} />
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="h-2"></div>

                                <div>
                                    <label className="block text-xs text-gray-400 mb-2 ml-1 font-medium">Date of Birth</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        <div className="relative">
                                            <select name="day" value={form.day} onChange={handleChange} required className={`${baseInputClass} appearance-none pr-8 bg-[#1f1f1f]`}>
                                                <option value="" disabled>Day</option>
                                                {[...Array(31)].map((_, i) => <option key={i} value={i+1}>{i+1}</option>)}
                                            </select>
                                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"><Icons.Chevron /></div>
                                        </div>
                                        <div className="relative">
                                            <select name="month" value={form.month} onChange={handleChange} required className={`${baseInputClass} appearance-none pr-8 bg-[#1f1f1f]`}>
                                                <option value="" disabled>Mth</option>
                                                {[...Array(12)].map((_, i) => <option key={i} value={i+1}>{i+1}</option>)}
                                            </select>
                                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"><Icons.Chevron /></div>
                                        </div>
                                        <div className="relative">
                                            <select name="year" value={form.year} onChange={handleChange} required className={`${baseInputClass} appearance-none pr-8 bg-[#1f1f1f]`}>
                                                <option value="" disabled>Year</option>
                                                {Array.from({length: 100}, (_, i) => 2024 - i).map(y => <option key={y} value={y}>{y}</option>)}
                                            </select>
                                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"><Icons.Chevron /></div>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-6 relative z-20 flex justify-center">
                                    <Turnstile 
                                        siteKey="0x4AAAAAAC8mcwppYVkNORuA"
                                        onSuccess={setCaptchaToken}
                                        onExpire={() => setCaptchaToken(null)}
                                        onError={(err) => {
                                            console.error("Turnstile Error:", err);
                                            setCaptchaToken(null);
                                        }}
                                        options={{ theme: 'dark', appearance: 'always' }} 
                                    />
                                </div>

                                <button type="submit" disabled={!captchaToken} className={`${btnPrimary} disabled:opacity-50 disabled:cursor-not-allowed`}>
                                    Next
                                </button>
                            </form>
                        </div>
                    )}
                </div>

                {/* OVERLAY: CHECKING */}
                {step === "checking" && (
                    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm animate-fade-in text-center p-6">
                        <div className="w-10 h-10 border-2 border-[#facc15] border-t-transparent rounded-full animate-spin mb-4"></div>
                        <h2 className="text-lg font-semibold mb-1">Verifying...</h2>
                        <p className="text-gray-500 text-sm mb-4">Checking your ID: {rayId}</p>
                    </div>
                )}

                {/* MODAL: USERNAME */}
                {step === "username" && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                        <div className="w-full max-w-sm bg-[#1a1a1a] border border-white/10 rounded-t-2xl sm:rounded-2xl p-6 shadow-2xl animate-slide-up relative">
                            <button onClick={() => setStep("credentials")} className="absolute top-4 right-4 text-gray-500 hover:text-white">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                            
                            <h3 className="text-xl font-bold mb-1">Choose username</h3>
                            <p className="text-xs text-gray-400 mb-6">Your unique identity on MintZa.</p>

                            {isCheckingAvailability && (
                                <div className="mb-4 text-center" style={{color: "#38bdf8", fontSize: "12px"}}>
                                    Checking availability...
                                </div>
                            )}

                            <div className="relative mb-4">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">@</div>
                                <input 
                                    name="username" 
                                    placeholder="Username" 
                                    value={form.username} 
                                    onChange={handleChange}
                                    autoComplete="off"
                                    autoCorrect="off"
                                    spellCheck="false"
                                    className={`${baseInputClass} pl-8 ${usernameStatus === 'taken' ? 'border-red-500 focus:border-red-500' : usernameStatus === 'available' ? 'border-green-500 focus:border-green-500' : ''}`} 
                                />
                                
                                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                    {usernameStatus === "checking" && <span className="w-4 h-4 border-2 border-[#facc15] border-t-transparent rounded-full animate-spin"></span>}
                                    {usernameStatus === "available" && <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center"><Icons.Check /></div>}
                                    {usernameStatus === "taken" && <span className="text-red-500">✕</span>}
                                </div>
                            </div>

                            {emailStatus === "taken" && !isCheckingAvailability && (
                                <div className="mb-4 p-2 bg-red-500/10 border border-red-500/30 rounded text-red-400 text-xs">
                                    Email address is already in use.
                                </div>
                            )}
                            {usernameStatus === "taken" && !isCheckingAvailability && (
                                <div className="mb-4 p-2 bg-red-500/10 border border-red-500/30 rounded text-red-400 text-xs">
                                    Username is already taken.
                                </div>
                            )}

                            {suggestions.length > 0 && !isCheckingAvailability && (
                                <div className="mb-6">
                                    <p className="text-xs text-gray-400 mb-2">Suggestions:</p>
                                    <div className="flex flex-wrap gap-2">
                                        {suggestions.map((s, i) => (
                                            <button key={i} onClick={() => selectSuggestion(s)} className="bg-[#262626] border border-white/10 text-[#facc15] px-3 py-1.5 rounded-full text-xs font-medium hover:bg-[#333] transition">
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <button 
                                onClick={handleUsernameNext} 
                                disabled={usernameStatus !== "available"} 
                                className={`${btnPrimary} disabled:bg-[#333] disabled:text-gray-500 disabled:cursor-not-allowed`}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}

                {/* MODAL: PROFILE */}
                {step === "profile" && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                        <div className="w-full max-w-sm bg-[#1a1a1a] border border-white/10 rounded-t-2xl sm:rounded-2xl p-6 shadow-2xl animate-slide-up">
                            <h3 className="text-xl font-bold mb-1 text-center">Profile Photo</h3>
                            <p className="text-gray-400 text-center text-xs mb-6">Optional but recommended.</p>
                            
                            {status && <div className="text-center text-red-400 text-xs mb-4 bg-red-500/10 p-2 rounded">{status}</div>}

                            <form onSubmit={handleFinalSubmit} className="space-y-6">
                                <div className="flex flex-col items-center">
                                    <div className="relative w-24 h-24 rounded-full bg-[#262626] flex items-center justify-center overflow-hidden border-2 border-white/10 group cursor-pointer mb-3">
                                        {form.profilePic ? (
                                            <img src={URL.createObjectURL(form.profilePic)} alt="Preview" className="w-full h-full object-cover" />
                                        ) : (
                                            <svg className="w-8 h-8 text-gray-500 group-hover:text-[#facc15] transition" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                        )}
                                        <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" onChange={(e) => setForm({ ...form, profilePic: e.target.files[0] })} />
                                    </div>
                                    <label className="text-xs font-semibold text-white hover:text-[#facc15] transition cursor-pointer" htmlFor="avatar-upload">
                                        {form.profilePic ? "Change Photo" : "Upload"}
                                    </label>
                                    <input id="avatar-upload" type="file" className="hidden" accept="image/*" onChange={(e) => setForm({ ...form, profilePic: e.target.files[0] })} />
                                </div>

                                <button 
                                    type="submit" 
                                    disabled={isLoading}
                                    className={`${btnPrimary} flex items-center justify-center gap-2`}
                                >
                                    {isLoading ? (
                                        <span className="animate-spin h-4 w-4 border-2 border-black border-t-transparent rounded-full"></span>
                                    ) : "Complete Sign Up"}
                                </button>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </ErrorBoundary>
    );
};

export default SignUp;
