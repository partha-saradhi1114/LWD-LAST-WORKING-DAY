import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/api';
import { ROLE_PERMISSIONS } from '../config/constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('lwd_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return Boolean(localStorage.getItem('lwd_token'));
  });

  const [pendingOtpEmail, setPendingOtpEmail] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function hydrateAuth() {
      const token = localStorage.getItem('lwd_token');
      if (!token) {
        if (active) {
          setIsAuthenticated(false);
          setAuthReady(true);
        }
        return;
      }

      try {
        const res = await authApi.me();
        if (active && res.data?.user) {
          const liveUser = {
            ...res.data.user,
            id: res.data.user._id || res.data.user.id,
            mode: 'live',
          };
          setUser(liveUser);
          localStorage.setItem('lwd_user', JSON.stringify(liveUser));
          setIsAuthenticated(true);
        }
      } catch {
        if (active) {
          localStorage.removeItem('lwd_token');
          localStorage.removeItem('lwd_user');
          setUser(null);
          setIsAuthenticated(false);
        }
      } finally {
        if (active) setAuthReady(true);
      }
    }
    hydrateAuth();
    return () => {
      active = false;
    };
  }, []);

  const permissions = ROLE_PERMISSIONS[user?.role] || ROLE_PERMISSIONS.Recruiter;

  const login = async ({ email, password }) => {
    try {
      const res = await authApi.login({ email, password });
      const { token, user: apiUser } = res.data;
      localStorage.setItem('lwd_token', token);
      const sessionUser = { ...apiUser, mode: 'live' };
      setUser(sessionUser);
      localStorage.setItem('lwd_user', JSON.stringify(sessionUser));
      setIsAuthenticated(true);
      return { ok: true, mode: 'live' };
    } catch (err) {
      return {
        ok: false,
        message: !err.response
          ? 'Cannot reach backend server on http://localhost:5000. Start it with "npm start" in backend/.'
          : err.response.data?.message || 'Invalid email or password.',
      };
    }
  };

  const register = async (payload) => {
    try {
      const res = await authApi.register(payload);
      setPendingOtpEmail(payload.email);
      return { ok: true, mode: 'live', devOtp: res.data?.devOtp };
    } catch (err) {
      return {
        ok: false,
        message: err.response?.data?.message || 'Registration failed. Please try again.',
      };
    }
  };

  const verifyOtp = async ({ email, otp }) => {
    try {
      const res = await authApi.verifyOtp({ email, otp });
      const { token, user: apiUser } = res.data;
      localStorage.setItem('lwd_token', token);
      const sessionUser = { ...apiUser, mode: 'live' };
      setUser(sessionUser);
      localStorage.setItem('lwd_user', JSON.stringify(sessionUser));
      setIsAuthenticated(true);
      setPendingOtpEmail(null);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        message: err.response?.data?.message || 'Invalid or expired OTP code.',
      };
    }
  };

  const switchDemoRole = async (role) => {
    if (!ROLE_PERMISSIONS[role]) return;
    if (localStorage.getItem('lwd_token')) {
      try {
        const res = await authApi.switchRole(role);
        if (res.data?.token) {
          localStorage.setItem('lwd_token', res.data.token);
          const updated = { ...res.data.user, mode: 'live' };
          setUser(updated);
          localStorage.setItem('lwd_user', JSON.stringify(updated));
        }
      } catch {
        // Ignore if disabled in production
      }
    }
  };

  const logout = () => {
    localStorage.removeItem('lwd_token');
    localStorage.removeItem('lwd_user');
    setUser(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        permissions,
        isAuthenticated,
        authReady,
        pendingOtpEmail,
        login,
        register,
        verifyOtp,
        switchDemoRole,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
