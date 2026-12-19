import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/api';
import { PREVIEW_USERS, ROLE_PERMISSIONS } from '../data/previewData';

const AuthContext = createContext(null);

const DEFAULT_USER = {
  id: 'usr-1',
  name: 'Meera Krishnan',
  email: 'meera.krishnan@acmecorp.demo',
  role: 'Company Admin',
  companyName: 'Acme Talent Labs Pvt. Ltd.',
  otpVerified: true,
  mode: 'preview',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('lwd_user');
    return saved ? JSON.parse(saved) : DEFAULT_USER;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return Boolean(localStorage.getItem('lwd_token')) && localStorage.getItem('lwd_authenticated') !== 'false';
  });

  const [pendingOtpEmail, setPendingOtpEmail] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  // Sync JWT session with live backend on startup when available
  useEffect(() => {
    let active = true;
    async function hydrateAuth() {
      if (localStorage.getItem('lwd_authenticated') === 'false') {
        if (active) setAuthReady(true);
        return;
      }

      const token = localStorage.getItem('lwd_token');
      if (token) {
        try {
          const res = await authApi.me();
          if (active && res.data?.user) {
            const liveUser = { ...res.data.user, id: res.data.user._id || res.data.user.id, mode: 'live' };
            setUser(liveUser);
            localStorage.setItem('lwd_user', JSON.stringify(liveUser));
            setAuthReady(true);
            return;
          }
        } catch {
          localStorage.removeItem('lwd_token');
        }
      }

      // No valid token — require explicit sign-in so we never fake-authenticate a stale demo user
      if (active) {
        localStorage.setItem('lwd_authenticated', 'false');
        setIsAuthenticated(false);
        setAuthReady(true);
      }
    }
    hydrateAuth();
    return () => {
      active = false;
    };
  }, []);

  const permissions = ROLE_PERMISSIONS[user?.role] || ROLE_PERMISSIONS.Recruiter;

  const login = async ({ email, password, portalMode }) => {
    try {
      const res = await authApi.login({ email, password });
      const { token, user: apiUser } = res.data;
      if (portalMode === 'recruiter' && apiUser?.role !== 'Recruiter') {
        return {
          ok: false,
          message: 'This account is an Employer account. Switch to Employer Admin to sign in.',
        };
      }
      if (portalMode === 'employer' && apiUser?.role === 'Recruiter') {
        return {
          ok: false,
          message: 'This account is a Recruiter account. Select Recruiter Sign In to continue.',
        };
      }
      localStorage.setItem('lwd_token', token);
      const sessionUser = { ...apiUser, mode: 'live' };
      setUser(sessionUser);
      localStorage.setItem('lwd_user', JSON.stringify(sessionUser));
      localStorage.setItem('lwd_authenticated', 'true');
      if (sessionUser.role !== 'Recruiter' && sessionUser.email) {
        localStorage.setItem('lwd_last_employer_email', sessionUser.email);
      }
      setIsAuthenticated(true);
      return { ok: true, mode: 'live', user: sessionUser };
    } catch (err) {
      if (err.response) {
        return { ok: false, message: err.response.data?.message || 'Invalid email or password.' };
      }
      // Offline preview fallback when backend server is unreachable
      const cleanEmail = String(email || '').trim().toLowerCase();
      const matchedPreview = PREVIEW_USERS.find((u) => u.email.toLowerCase() === cleanEmail);
      const inferredRole =
        matchedPreview?.role ||
        (cleanEmail.includes('recruiter') ? 'Recruiter' : DEFAULT_USER.role);
      const previewUser = {
        ...DEFAULT_USER,
        id: matchedPreview?.id || DEFAULT_USER.id,
        email: email || DEFAULT_USER.email,
        name:
          matchedPreview?.name ||
          (email ? email.split('@')[0].replace('.', ' ') : DEFAULT_USER.name),
        role: inferredRole,
        mode: 'preview',
      };
      setUser(previewUser);
      localStorage.setItem('lwd_user', JSON.stringify(previewUser));
      localStorage.setItem('lwd_authenticated', 'true');
      setIsAuthenticated(true);
      return { ok: true, mode: 'preview', user: previewUser };
    }
  };

  const register = async (payload) => {
    try {
      const res = await authApi.register(payload);
      setPendingOtpEmail(payload.email);
      return { ok: true, mode: 'live', devOtp: res.data?.devOtp };
    } catch (err) {
      if (err.response) {
        return { ok: false, message: err.response.data?.message || 'Registration failed.' };
      }
      setPendingOtpEmail(payload.email);
      return { ok: true, mode: 'preview', devOtp: '482910' };
    }
  };

  const verifyOtp = async ({ email, otp, name, companyName, role }) => {
    try {
      const res = await authApi.verifyOtp({ email, otp });
      const { token, user: apiUser } = res.data;
      localStorage.setItem('lwd_token', token);
      const sessionUser = { ...apiUser, mode: 'live' };
      setUser(sessionUser);
      localStorage.setItem('lwd_user', JSON.stringify(sessionUser));
      localStorage.setItem('lwd_authenticated', 'true');
      if (sessionUser.role !== 'Recruiter' && sessionUser.email) {
        localStorage.setItem('lwd_last_employer_email', sessionUser.email);
      }
      setIsAuthenticated(true);
      setPendingOtpEmail(null);
      return { ok: true, user: sessionUser };
    } catch (err) {
      if (err.response) {
        return { ok: false, message: err.response.data?.message || 'Invalid OTP code.' };
      }
      if (otp !== '482910' && otp.length !== 6) {
        return { ok: false, message: 'Enter the 6-digit sandbox OTP (482910).' };
      }
      const newUser = {
        id: `usr-${Date.now()}`,
        name: name || 'Employer User',
        email,
        role: role || 'Company Admin',
        companyName: companyName || 'Acme Talent Labs Pvt. Ltd.',
        otpVerified: true,
        mode: 'preview',
      };
      setUser(newUser);
      localStorage.setItem('lwd_user', JSON.stringify(newUser));
      localStorage.setItem('lwd_authenticated', 'true');
      setIsAuthenticated(true);
      setPendingOtpEmail(null);
      return { ok: true, user: newUser };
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
          return;
        }
      } catch {
        // Fallback local update
      }
    }
    const updated = { ...user, role };
    setUser(updated);
    localStorage.setItem('lwd_user', JSON.stringify(updated));
  };

  const logout = () => {
    localStorage.removeItem('lwd_token');
    localStorage.setItem('lwd_authenticated', 'false');
    setIsAuthenticated(false);
  };

  const completeFirstLoginPasswordChange = async ({ currentPassword, newPassword }) => {
    const res = await authApi.changePassword({ currentPassword, newPassword });
    const nextUser = {
      ...user,
      ...(res.data?.user || {}),
      mustChangePassword: false,
      mode: user?.mode || 'live',
    };
    setUser(nextUser);
    localStorage.setItem('lwd_user', JSON.stringify(nextUser));
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        permissions,
        isRecruiter: user?.role === 'Recruiter',
        isAuthenticated,
        authReady,
        pendingOtpEmail,
        login,
        register,
        verifyOtp,
        switchDemoRole,
        logout,
        completeFirstLoginPasswordChange,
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
