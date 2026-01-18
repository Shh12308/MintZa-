import { useState, useEffect, createContext, useContext } from 'react';

const AuthContext = createContext(null);

/**
 * A custom hook to manage user authentication state.
 * @returns {{user: Object|null, signIn: Function, signOut: Function, loading: boolean}} - Authentication state and functions.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * Provider component to wrap the application and provide auth context.
 * @param {React.ReactNode} children - The child components.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate checking for an existing session
    const token = localStorage.getItem('authToken');
    if (token) {
      // In a real app, you'd validate the token with a server
      setUser({ id: '1', name: 'Demo User', email: 'demo@example.com', avatar: 'https://picsum.photos/seed/user/64/64' });
    }
    setLoading(false);
  }, []);

  const signIn = async (email, password) => {
    setLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    const fakeUser = { id: '1', name: 'Demo User', email, avatar: `https://picsum.photos/seed/${email}/64/64` };
    localStorage.setItem('authToken', 'fake-jwt-token');
    setUser(fakeUser);
    setLoading(false);
  };

  const signOut = () => {
    localStorage.removeItem('authToken');
    setUser(null);
  };

  const value = { user, signIn, signOut, loading };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
