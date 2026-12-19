import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, ShieldCheck, Sparkles, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ThemeSwitcher from '../../components/common/ThemeSwitcher';
import LwdLogo from '../../components/common/LwdLogo';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const savedEmployerEmail = localStorage.getItem('lwd_last_employer_email') || '';
  const [loginMode, setLoginMode] = useState('employer');
  const [email, setEmail] = useState(savedEmployerEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await login({ email: email.trim(), password, portalMode: loginMode });
    setLoading(false);
    if (res.ok) {
      navigate('/dashboard');
    } else {
      setError(res.message || 'Invalid credentials.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row" style={{ backgroundColor: 'var(--lwd-bg)' }}>
      {/* Left Brand Showcase */}
      <div
        className="lg:w-1/2 p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden"
        style={{ background: 'var(--lwd-hero-bg)', color: 'var(--lwd-hero-text)' }}
      >
        <div className="flex items-center justify-between">
          <LwdLogo size="lg" showText />
          <ThemeSwitcher />
        </div>

        <div className="my-12 max-w-lg">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-4 border"
            style={{
              backgroundColor: 'var(--lwd-hero-badge-bg)',
              borderColor: 'var(--lwd-hero-badge-border)',
              color: 'var(--lwd-hero-accent)',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" /> Connected with Job360 Network
          </span>
          <h2 className="text-3xl lg:text-4xl font-extrabold font-display leading-tight">
            Discover verified, notice-ready talent from Job360.
          </h2>
          <p className="mt-4 text-sm leading-relaxed" style={{ color: 'var(--lwd-hero-subtext)' }}>
            LWD unifies consented Job360 candidate synchronization, structured shortlisting,
            credit-protected contact unlocking, and hiring pipeline analytics in one enterprise command center.
          </p>

          <div className="grid grid-cols-2 gap-3 mt-8">
            {[
              ['Duplicate-Safe Sync', 'Upsert via job360CandidateId'],
              ['Consent-First Access', 'Granular resume & contact gating'],
              ['5 RBAC Roles', 'Admin, HR, Recruiter & Hiring Mgr'],
              ['4 Signature Themes', 'Light & Dark Enterprise Modes'],
            ].map(([title, desc]) => (
              <div
                key={title}
                className="p-3.5 rounded-xl border"
                style={{
                  backgroundColor: 'var(--lwd-hero-badge-bg)',
                  borderColor: 'var(--lwd-hero-badge-border)',
                }}
              >
                <p className="text-xs font-bold">{title}</p>
                <p className="text-[11px] mt-0.5 opacity-80">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs opacity-80">
          <ShieldCheck className="w-4 h-4" />
          <span>JWT + OTP Authentication • Role-Based Access Control • Audit Logged</span>
        </div>
      </div>

      {/* Right Sign In Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md lwd-card p-7 lg:p-8">
          <a
            href={import.meta.env.VITE_JOB360_URL || 'http://localhost:3000'}
            className="inline-flex items-center gap-1.5 text-xs font-semibold mb-4 hover:underline transition"
            style={{ color: 'var(--lwd-text-muted)' }}
          >
            ← Return to Job360 Homepage
          </a>
          <h2 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
            {loginMode === 'recruiter' ? 'Recruiter Sign In' : 'Employer Sign In'}
          </h2>
          <p className="text-xs mt-1" style={{ color: 'var(--lwd-text-muted)' }}>
            {loginMode === 'recruiter'
              ? 'Sign in with the recruiter credentials created by your company administrator.'
              : 'Access your company workspace, Job360 candidate pool, and hiring pipelines.'}
          </p>

          {error && (
            <div
              className="mt-4 p-3 rounded-xl text-xs font-semibold"
              style={{ backgroundColor: 'var(--lwd-danger-soft)', color: 'var(--lwd-danger)' }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (loginMode !== 'employer') {
                      setLoginMode('employer');
                      setEmail(savedEmployerEmail);
                      setPassword('');
                      setError('');
                    }
                  }}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg border cursor-pointer"
                  style={{
                    backgroundColor: loginMode === 'employer' ? 'var(--lwd-accent-soft)' : 'var(--lwd-surface)',
                    borderColor: loginMode === 'employer' ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                    color: loginMode === 'employer' ? 'var(--lwd-accent-text)' : 'var(--lwd-text-secondary)',
                  }}
                >
                  Employer Admin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (loginMode !== 'recruiter') {
                      setLoginMode('recruiter');
                      setEmail('');
                      setPassword('');
                      setError('');
                    }
                  }}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg border cursor-pointer"
                  style={{
                    backgroundColor: loginMode === 'recruiter' ? 'var(--lwd-accent-soft)' : 'var(--lwd-surface)',
                    borderColor: loginMode === 'recruiter' ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                    color: loginMode === 'recruiter' ? 'var(--lwd-accent-text)' : 'var(--lwd-text-secondary)',
                  }}
                >
                  Recruiter Sign In
                </button>
              </div>
              {loginMode === 'recruiter' && (
                <button
                  type="button"
                  onClick={() => {
                    setEmail('kavya.d@acmecorp.demo');
                    setPassword('LwdEnterprise#2026');
                    setError('');
                  }}
                  className="text-[11px] font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--lwd-text-muted)' }}
                >
                  Fill Demo
                </button>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--lwd-text-secondary)' }}>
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

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold" style={{ color: 'var(--lwd-text-secondary)' }}>
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--lwd-primary)' }}
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-10 py-2.5 text-sm lwd-input"
                  placeholder="••••••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ color: 'var(--lwd-text-muted)' }}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-bold lwd-btn-primary flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign In to LWD'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
            New employer on LWD?{' '}
            <Link to="/register" className="font-bold hover:underline" style={{ color: 'var(--lwd-primary)' }}>
              Create Company Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
