import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Mail, Lock, User, KeyRound, ArrowRight, Eye, EyeOff, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ThemeSwitcher from '../../components/common/ThemeSwitcher';
import LwdLogo from '../../components/common/LwdLogo';

const sanitizePersonName = (raw) =>
  String(raw || '')
    .replace(/[^A-Za-z ]/g, '')
    .replace(/^\s+/, '')
    .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());

const ALLOWED_REGISTER_ROLES = {
  'company admin': 'Company Admin',
  recruiter: 'Recruiter',
  'hr manager': 'HR Manager',
  'hiring manager': 'Hiring Manager',
};

const resolveRegisterRole = (raw) => ALLOWED_REGISTER_ROLES[String(raw || '').trim().toLowerCase()] || '';

export default function RegisterPage() {
  const { register, verifyOtp } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    companyName: '',
    email: '',
    password: '',
    role: 'Company Admin',
    panNumber: '',
    gstNumber: '',
  });
  const [panDoc, setPanDoc] = useState(null);
  const [gstDoc, setGstDoc] = useState(null);
  const [mousePos, setMousePos] = useState({ x: -999, y: -999 });
  const [nameWarning, setNameWarning] = useState({ first: '', last: '' });
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const unlockInput = (e) => {
    if (e.currentTarget.hasAttribute('readonly')) {
      e.currentTarget.removeAttribute('readonly');
    }
  };

  const handleNameChange = (field, raw) => {
    const hadDisallowed = /[^A-Za-z ]/.test(raw);
    const cleaned = sanitizePersonName(raw);
    setForm((prev) => ({
      ...prev,
      [field === 'first' ? 'firstName' : 'lastName']: cleaned,
    }));
    setNameWarning((prev) => ({
      ...prev,
      [field]: hadDisallowed ? 'Numbers and special characters are not allowed.' : '',
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const trimmedCompany = form.companyName.trim();
    const trimmedEmail = form.email.trim();
    if (!firstName) {
      setError('First Name is required.');
      return;
    }
    if (!/^[A-Z][A-Za-z ]*$/.test(firstName)) {
      setError('First Name must start with a capital letter and cannot contain numbers or special characters.');
      return;
    }
    if (!lastName) {
      setError('Last Name is required.');
      return;
    }
    if (!/^[A-Z][A-Za-z ]*$/.test(lastName)) {
      setError('Last Name must start with a capital letter and cannot contain numbers or special characters.');
      return;
    }
    const trimmedName = `${firstName} ${lastName}`.replace(/\s+/g, ' ').trim();
    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (trimmedCompany.length < 2) {
      setError('Company name must be at least 2 characters.');
      return;
    }
    if (/^[a-z]/.test(trimmedCompany)) {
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
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(form.panNumber.trim().toUpperCase())) {
      setError('Please enter a valid 10-character PAN (e.g. ABCDE1234F).');
      return;
    }
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(form.gstNumber.trim().toUpperCase())) {
      setError('Please enter a valid 15-character GSTIN (e.g. 22ABCDE1234F1Z5).');
      return;
    }
    if (!panDoc || !gstDoc) {
      setError('Please upload both your PAN document and GST certificate.');
      return;
    }

    const fd = new FormData();
    fd.append('name', trimmedName);
    fd.append('companyName', trimmedCompany);
    fd.append('email', trimmedEmail);
    fd.append('password', form.password);
    fd.append('role', form.role);
    fd.append('panNumber', form.panNumber.trim().toUpperCase());
    fd.append('gstNumber', form.gstNumber.trim().toUpperCase());
    fd.append('panDocument', panDoc);
    fd.append('gstDocument', gstDoc);

    const res = await register(fd);
    if (res.ok) {
      setDevOtpHint(res.devOtp || '');
      setStep('otp');
    } else if (res.message) {
      setError(res.message);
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
    const trimmedName = `${form.firstName.trim()} ${form.lastName.trim()}`.replace(/\s+/g, ' ').trim();
    const resolvedRole = resolveRegisterRole(form.role) || 'Company Admin';
    const res = await verifyOtp({ ...form, name: trimmedName, email: form.email.trim(), role: resolvedRole, otp: cleanOtp });
    if (res.ok) {
      navigate('/dashboard');
    } else {
      setError(res.message || 'Invalid OTP');
    }
  };

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 15% 18%, rgba(79,70,229,0.13), transparent 42%), radial-gradient(circle at 85% 82%, rgba(6,182,212,0.12), transparent 42%), var(--lwd-bg)',
      }}
    >
      {/* Floating Aurora Mesh Orbs */}
      <div
        className="absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full blur-3xl opacity-55 pointer-events-none transition-transform duration-700 ease-out"
        aria-hidden="true"
        style={{
          background: 'radial-gradient(circle, rgba(79,70,229,0.55) 0%, transparent 70%)',
          transform: `translate(${(mousePos.x - 400) * 0.02}px, ${(mousePos.y - 300) * 0.02}px)`,
        }}
      />
      <div
        className="absolute -bottom-32 -right-24 w-[460px] h-[460px] rounded-full blur-3xl opacity-55 pointer-events-none transition-transform duration-700 ease-out"
        aria-hidden="true"
        style={{
          background: 'radial-gradient(circle, rgba(6,182,212,0.5) 0%, transparent 70%)',
          transform: `translate(${(mousePos.x - 400) * -0.02}px, ${(mousePos.y - 300) * -0.02}px)`,
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        aria-hidden="true"
        style={{
          background: `radial-gradient(420px circle at ${mousePos.x}px ${mousePos.y}px, rgba(79, 70, 229, 0.16), transparent 70%)`,
        }}
      />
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
          <form onSubmit={handleRegister} autoComplete="off" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  First Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                  <input
                    required
                    name="lwd_reg_firstname"
                    autoComplete="off"
                    value={form.firstName}
                    onChange={(e) => handleNameChange('first', e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm lwd-input"
                    placeholder="First Name"
                  />
                </div>
                {nameWarning.first && (
                  <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
                    {nameWarning.first}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  Last Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                  <input
                    required
                    name="lwd_reg_lastname"
                    autoComplete="off"
                    value={form.lastName}
                    onChange={(e) => handleNameChange('last', e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm lwd-input"
                    placeholder="Last Name"
                  />
                </div>
                {nameWarning.last && (
                  <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
                    {nameWarning.last}
                  </p>
                )}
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
                  name="lwd_reg_company"
                  autoComplete="off"
                  value={form.companyName}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/^(\s*)([a-z])/, (_, ws, ch) => ws + ch.toUpperCase());
                    setForm({ ...form, companyName: cleaned });
                  }}
                  className="w-full pl-9 pr-3 py-2 text-sm lwd-input"
                  placeholder="Enter company name"
                />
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
                    name="lwd_reg_email"
                    required
                    autoComplete="off"
                    readOnly
                    onFocus={unlockInput}
                    onMouseDown={unlockInput}
                    onTouchStart={unlockInput}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm lwd-input"
                    placeholder="Enter work email"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  Role
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="lwd_reg_role"
                    autoComplete="off"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full pl-3 pr-8 py-2 text-sm lwd-input font-semibold"
                    placeholder="Company Admin (optional)"
                  />
                  {form.role && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, role: '' }))}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                      style={{ color: 'var(--lwd-text-muted)' }}
                      title="Remove role"
                      aria-label="Remove role"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-1.5">
                  {['Company Admin', 'Recruiter'].map((roleOpt) => {
                    const selected = form.role.trim().toLowerCase() === roleOpt.toLowerCase();
                    return (
                      <button
                        key={roleOpt}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, role: roleOpt }))}
                        className="px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer transition-colors"
                        style={{
                          backgroundColor: selected ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
                          borderColor: selected ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                          color: selected ? '#ffffff' : 'var(--lwd-text-secondary)',
                        }}
                      >
                        {roleOpt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                Password (min 8 chars)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--lwd-text-muted)' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="lwd_reg_secret"
                  minLength={8}
                  required
                  autoComplete="new-password"
                  readOnly
                  onFocus={unlockInput}
                  onMouseDown={unlockInput}
                  onTouchStart={unlockInput}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full pl-9 pr-10 py-2 text-sm lwd-input"
                  placeholder="Enter password"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  Company PAN Number
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={form.panNumber}
                  onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 text-sm lwd-input uppercase"
                  placeholder="ABCDE1234F"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  GSTIN Number
                </label>
                <input
                  type="text"
                  required
                  maxLength={15}
                  value={form.gstNumber}
                  onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 text-sm lwd-input uppercase"
                  placeholder="22ABCDE1234F1Z5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  PAN Document (PDF, JPG, PNG)
                </label>
                <input
                  type="file"
                  required
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setPanDoc(e.target.files?.[0] || null)}
                  className="w-full px-3 py-2 text-xs lwd-input"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  GST Certificate (PDF, JPG, PNG)
                </label>
                <input
                  type="file"
                  required
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setGstDoc(e.target.files?.[0] || null)}
                  className="w-full px-3 py-2 text-xs lwd-input"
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
