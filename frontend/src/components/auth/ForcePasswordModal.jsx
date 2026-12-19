import { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, Eye, EyeOff, ShieldAlert, LogOut, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LWD_SPRING_SNAPPY } from '../motion/motionTokens';

export default function ForcePasswordModal() {
  const { user, completeFirstLoginPasswordChange, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!user?.mustChangePassword) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!currentPassword) {
      setError('Enter the temporary password shared by your administrator.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Your new password must be at least 8 characters.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your temporary password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await completeFirstLoginPasswordChange({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update password. Check your temporary password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={LWD_SPRING_SNAPPY}
        className="w-full max-w-md lwd-card p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--lwd-warning) 16%, var(--lwd-surface))',
              color: 'var(--lwd-warning)',
            }}
          >
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
              Set Your Private Password
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              Welcome, <strong>{user?.name}</strong>. For security, please replace the temporary password before accessing your workspace.
            </p>
          </div>
        </div>

        {error && (
          <div
            className="p-3 rounded-xl border text-xs font-semibold"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--lwd-danger) 10%, var(--lwd-surface))',
              borderColor: 'var(--lwd-danger)',
              color: 'var(--lwd-danger)',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="font-bold mb-1 block" style={{ color: 'var(--lwd-text-secondary)' }}>
              Temporary Password
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--lwd-text-muted)' }}
              />
              <input
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter temporary password"
                className="w-full pl-9 pr-10 py-2.5 lwd-input"
              />
              <button
                type="button"
                onClick={() => setShowPasswords((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--lwd-text-muted)' }}
                aria-label="Toggle password visibility"
              >
                {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="font-bold mb-1 block" style={{ color: 'var(--lwd-text-secondary)' }}>
              New Private Password (min 8 chars)
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Choose a strong private password"
              className="w-full px-3 py-2.5 lwd-input"
            />
          </div>

          <div>
            <label className="font-bold mb-1 block" style={{ color: 'var(--lwd-text-secondary)' }}>
              Confirm New Password
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-3 py-2.5 lwd-input"
            />
          </div>

          <div className="pt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={logout}
              className="px-3 py-2 text-xs font-semibold rounded-xl border inline-flex items-center gap-1.5 cursor-pointer"
              style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-muted)' }}
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 text-xs font-bold lwd-btn-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Updating...' : 'Save Password & Continue'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
