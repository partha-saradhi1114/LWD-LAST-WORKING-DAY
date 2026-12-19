import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Mail, Lock, User, KeyRound, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ThemeSwitcher from '../../components/common/ThemeSwitcher';
import LwdLogo from '../../components/common/LwdLogo';

export default function RegisterPage() {
  const { register, verifyOtp } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [form, setForm] = useState({
    name: '',
    companyName: '',
    email: '',
    password: '',
    role: 'Company Admin',
  });
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [error, setError] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    const trimmedName = form.name.trim();
    const trimmedCompany = form.companyName.trim();
    const trimmedEmail = form.email.trim();
    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (trimmedCompany.length < 2) {
      setError('Company name must be at least 2 characters.');
      return;
    }
    if (/\d/.test(trimmedCompany)) {
      setError('Company name cannot contain numbers.');
      return;
    }
    if (!/^[A-Z]/.test(trimmedCompany)) {
      setError('Company name must start with a capital letter.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    const res = await register({
      ...form,
      name: trimmedName,
      companyName: trimmedCompany,
      email: trimmedEmail,
    });
    if (res.ok) {
      setDevOtpHint(res.devOtp || '482910');
      setStep('otp');
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter the 6-digit numeric OTP code.');
      return;
    }
    const res = await verifyOtp({ ...form, email: form.email.trim(), otp: cleanOtp });
    if (res.ok) {
      navigate('/dashboard');
    } else {
      setError(res.message || 'Invalid OTP');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: 'var(--lwd-bg)' }}>
      <div className="w-full max-w-lg lwd-card p-7 lg:p-9">
        <div className="flex items-center justify-between mb-4">
          <LwdLogo size="sm" showText />
          <ThemeSwitcher />
        </div>
        <div className="mb-6">
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-primary)' }}>
            Employer Onboarding
          </span>
          <h1 className="text-2xl font-extrabold font-display mt-0.5" style={{ color: 'var(--lwd-text)' }}>
            {step === 'form' ? 'Register Your Company' : 'Verify Work Email (OTP)'}
          </h1>
        </div>

        {error && (
          <div
            className="mb-4 p-3 rounded-xl text-xs font-semibold"
            style={{ backgroundColor: 'var(--lwd-danger-soft)', color: 'var(--lwd-danger)' }}
          >
            {error}
          </div>
        )}

        {step === 'form' ? (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm lwd-input"
                    placeholder="Meera Krishnan"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  Company Name
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                  <input
                    required
                    value={form.companyName}
                    onChange={(e) => {
                      const cleaned = e.target.value
                        .replace(/\d+/g, '')
                        .replace(/^(\s*)([a-z])/, (_, ws, ch) => ws + ch.toUpperCase());
                      setForm({ ...form, companyName: cleaned });
                    }}
                    className="w-full pl-9 pr-3 py-2 text-sm lwd-input"
                    placeholder="Acme Talent Labs"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm lwd-input"
                    placeholder="hr@company.com"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  Role
                </label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3 py-2 text-sm lwd-input"
                >
                  <option value="Company Admin">Company Admin</option>
                  <option value="Recruiter">Recruiter</option>
                  <option value="HR Manager">HR Manager</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                Password (min 8 chars)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                <input
                  type="password"
                  minLength={8}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 text-sm lwd-input"
                  placeholder="Create strong password"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-bold lwd-btn-primary flex items-center justify-center gap-2 cursor-pointer"
            >
              Send Verification OTP <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            <div
              className="p-3 rounded-xl text-xs"
              style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
            >
              We sent a 6-digit OTP to <strong>{form.email}</strong>.
              {devOtpHint && (
                <span className="block mt-1 font-mono-code">
                  Sandbox OTP Code: <strong>{devOtpHint}</strong>
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                Enter 6-Digit OTP
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                <input
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm font-mono-code tracking-widest lwd-input"
                  placeholder="482910"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-bold lwd-btn-primary cursor-pointer"
            >
              Verify & Launch Workspace
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
          Already registered?{' '}
          <Link to="/login" className="font-bold hover:underline" style={{ color: 'var(--lwd-primary)' }}>
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
