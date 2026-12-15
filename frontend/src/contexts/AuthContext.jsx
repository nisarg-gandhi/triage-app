import { createContext, useState, useEffect, useContext, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { resetSessionExpired } from '../utils/fetchWithAuth';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [serverUnreachable, setServerUnreachable] = useState(false);
  const navigate = useNavigate();

  // Keep a stable ref to navigate so the event listener never goes stale.
  const navigateRef = useRef(navigate);
  useEffect(() => { navigateRef.current = navigate; }, [navigate]);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const userData = await authService.getMe(token);
          setUser(userData);
        } catch (error) {
          console.error("Auth init failed:", error);
          if (error.status === 401) {
            localStorage.removeItem('token');
          } else {
            // The server is down or slow. The session may still be fine, so keep it.
            setServerUnreachable(true);
          }
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  // Handle 401 responses emitted by fetchWithAuth.
  // Note: do NOT reset the sessionExpired flag here — dispatchEvent() is synchronous,
  // so resetting inside this handler would clear the flag before other concurrent 401
  // promise resolutions have a chance to check it, causing duplicate toasts.
  const handleSessionExpired = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);

    // Show toast notification.
    window.dispatchEvent(
      new CustomEvent('toast:show', {
        detail: { message: 'Session expired — please sign in again', type: 'error' },
      })
    );

    navigateRef.current('/login', { replace: true });
  }, []);

  useEffect(() => {
    window.addEventListener('session:expired', handleSessionExpired);
    return () => window.removeEventListener('session:expired', handleSessionExpired);
  }, [handleSessionExpired]);

  // Returns the userData so callers can redirect based on role.
  const login = async (email, password) => {
    const { access_token } = await authService.login(email, password);
    localStorage.setItem('token', access_token);
    const userData = await authService.getMe(access_token);
    setUser(userData);
    resetSessionExpired(); // Safe to accept 401 events again after a successful login.
    return userData;
  };

  const register = async (name, email, password) => {
    await authService.register(name, email, password);
    return await login(email, password);
  };

  /**
   * Exchange a Google OAuth2 access token (from useGoogleLogin implicit flow) for an app JWT.
   * The backend calls Google's userinfo endpoint to verify the token, then finds-or-creates
   * the user and returns { access_token, token_type, user }. Token storage and state update
   * mirror the regular login flow exactly.
   */
  const loginWithGoogle = async (accessToken) => {
    const { access_token, user: userData } = await authService.googleAuth(accessToken);
    localStorage.setItem('token', access_token);
    setUser(userData);
    resetSessionExpired();
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  if (serverUnreachable) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-50 px-6 text-center">
        <h1 className="text-lg font-semibold text-slate-900 mb-2">We can't reach the server</h1>
        <p className="text-sm text-slate-500 mb-6">You're still signed in. Please try again in a moment.</p>
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 text-sm font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

