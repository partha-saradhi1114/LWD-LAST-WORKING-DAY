import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { authApi } from '../../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid work email address.');
      return;
    }

    setLoading(true);
    try {
      await authApi.forgotPassword({ email: trimmedEmail });
      setSent(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to reach backend server to request reset token. Ensure the backend is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: 'var(--lwd-bg)' }}>
      <div className="w-full max-w-md lwd-card p-8">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold mb-4" style={{ color: 'var(--lwd-primary)' }}>
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
        </Link>
        <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
          Forgot Password
        </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--lwd-text-muted)' }}>
          Enter your registered work email to receive a password reset OTP token.
        </p>

        {error && (
          <div
            className="mt-4 p-3 rounded-xl text-xs font-semibold"
            style={{ backgroundColor: 'var(--lwd-danger-soft)', color: 'var(--lwd-danger)' }}
          >
            {error}
          </div>
        )}

        {sent ? (
          <div className="mt-6 space-y-4">
            <div className="p-4 rounded-xl flex items-start gap-2.5 text-xs" style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}>
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Reset instructions prepared for {email.trim()}</p>
                <p className="mt-1 opacity-90">Proceed to the reset page with your reset token.</p>
              </div>
            </div>
            <Link to="/reset-password" className="block text-center w-full py-2.5 text-xs font-bold lwd-btn-primary">
              Continue to Reset Password
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm lwd-input"
                  placeholder="name@company.com"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-bold lwd-btn-primary cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Sending...' : 'Send Reset Token'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
