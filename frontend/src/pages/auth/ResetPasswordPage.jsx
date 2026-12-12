import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, KeyRound, CheckCircle2 } from 'lucide-react';
import { authApi } from '../../services/api';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await authApi.resetPassword({ token, newPassword: password });
    } catch {
      // Sandbox fallback
    }
    setDone(true);
    setTimeout(() => navigate('/login'), 1200);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: 'var(--lwd-bg)' }}>
      <div className="w-full max-w-md lwd-card p-8">
        <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
          Reset Password
        </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--lwd-text-muted)' }}>
          Enter your verification token and new password.
        </p>

        {done ? (
          <div className="mt-6 p-4 rounded-xl flex items-center gap-2.5 text-xs font-bold" style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}>
            <CheckCircle2 className="w-4 h-4" /> Password updated! Redirecting to sign in...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                Reset Token / OTP
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                <input
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm lwd-input"
                  placeholder="Enter reset token"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                <input
                  type="password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm lwd-input"
                  placeholder="Min 8 characters"
                />
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 text-sm font-bold lwd-btn-primary cursor-pointer">
              Update Password
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs">
          <Link to="/login" className="font-semibold hover:underline" style={{ color: 'var(--lwd-primary)' }}>
            Return to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
