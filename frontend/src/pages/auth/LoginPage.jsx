import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import ThemeSwitcher from '../../components/common/ThemeSwitcher';
import LwdLogo from '../../components/common/LwdLogo';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [portalMode, setPortalMode] = useState('employer'); // 'employer' | 'recruiter'

  const [employerEmail, setEmployerEmail] = useState('');
  const [employerPassword, setEmployerPassword] = useState('');
  const [showEmployerPwd, setShowEmployerPwd] = useState(false);

  const [recruiterEmail, setRecruiterEmail] = useState('');
  const [recruiterPassword, setRecruiterPassword] = useState('');
  const [showRecruiterPwd, setShowRecruiterPwd] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isRecruiterMode = portalMode === 'recruiter';

  const unlockInput = (e) => {
    if (e.currentTarget.hasAttribute('readonly')) {
      e.currentTarget.removeAttribute('readonly');
    }
  };

  const switchPortal = (nextMode) => {
    setPortalMode(nextMode);
    setEmployerEmail('');
    setEmployerPassword('');
    setRecruiterEmail('');
    setRecruiterPassword('');
    setShowEmployerPwd(false);
    setShowRecruiterPwd(false);
    setError('');
  };

  const handleSignIn = async (e, targetMode) => {
    e.preventDefault();
    setError('');
    const targetEmail = (targetMode === 'recruiter' ? recruiterEmail : employerEmail).trim();
    const targetPassword = targetMode === 'recruiter' ? recruiterPassword : employerPassword;

    setLoading(true);
    const res = await login({
      email: targetEmail,
      password: targetPassword,
      portalMode: targetMode,
    });
    setLoading(false);

    if (res.ok) {
      navigate('/dashboard');
    } else {
      setError(res.message || 'Invalid credentials.');
    }
  };

  const [mousePos, setMousePos] = useState({ x: -999, y: -999 });
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (prefersReduced || !isFinePointer) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particlesRef.current = particlesRef.current.filter((p) => p.alpha > 0.02);
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha *= 0.92;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(56, 189, 248, ${p.alpha})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        setMousePos({ x, y });
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
          const rx = ((y - rect.height / 2) / (rect.height / 2)) * -2.2;
          const ry = ((x - rect.width / 2) / (rect.width / 2)) * 2.2;
          setCardTilt({ rx, ry });
          if (particlesRef.current.length < 18) {
            particlesRef.current.push({
              x: e.clientX,
              y: e.clientY,
              vx: (Math.random() - 0.5) * 0.8,
              vy: (Math.random() - 0.5) * 0.8 - 0.3,
              r: Math.random() * 2.2 + 1.2,
              alpha: 0.65,
            });
          }
        }
      }}
      onMouseLeave={() => setCardTilt({ rx: 0, ry: 0 })}
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden"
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
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full blur-3xl opacity-20 pointer-events-none"
        aria-hidden="true"
        style={{
          background: 'radial-gradient(circle, rgba(124,92,245,0.45) 0%, transparent 70%)',
        }}
      />
      {/* Cursor-Following Spotlight */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        aria-hidden="true"
        style={{
          background: `radial-gradient(420px circle at ${mousePos.x}px ${mousePos.y}px, rgba(79, 70, 229, 0.18), transparent 70%)`,
        }}
      />
      {/* Lightweight 60 FPS Particle Trail Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-0"
        aria-hidden="true"
      />
      {/* Top Bar */}
      <div className="relative z-10 w-full max-w-[920px] flex items-center justify-end gap-3 mb-4 px-1">
        <ThemeSwitcher />
      </div>

      {/* Centered Sliding Split Card */}
      <div
        className="w-full max-w-[920px] rounded-[28px] overflow-hidden relative shadow-2xl border md:min-h-[540px] md:grid md:grid-cols-2"
        style={{
          backgroundColor: 'var(--lwd-surface)',
          borderColor: 'var(--lwd-border)',
        }}
      >
        {/* Sliding Dark Atmospheric Hero Overlay (Desktop) */}
        <div
          className={`hidden md:flex flex-col items-center justify-between text-center p-8 lg:p-10 text-white absolute top-0 left-0 w-1/2 h-full z-20 overflow-hidden transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isRecruiterMode ? 'translate-x-0' : 'translate-x-full'
          }`}
          style={{
            background:
              'linear-gradient(160deg, #0b132b 0%, #162447 45%, #1d3557 78%, #10192b 100%)',
          }}
        >
          {/* Subtle Horizon Silhouette & Glow */}
          <svg
            viewBox="0 0 500 220"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-44 opacity-35 pointer-events-none"
            aria-hidden="true"
          >
            <path
              d="M0,180 L90,110 L175,155 L270,80 L365,145 L440,95 L500,135 L500,220 L0,220 Z"
              fill="#070d19"
            />
            <path
              d="M0,200 L120,145 L220,185 L330,120 L420,165 L500,150 L500,220 L0,220 Z"
              fill="#030712"
            />
          </svg>
          <div
            className="absolute -top-24 -right-24 w-64 h-64 rounded-full blur-3xl opacity-30 pointer-events-none"
            style={{ background: '#38bdf8' }}
          />

          <div className="relative z-10 w-full flex items-center justify-start">
            <LwdLogo size="sm" showText onDark />
          </div>

          <div className="relative z-10 flex flex-col items-center gap-4 max-w-xs my-auto">
            <h2 className="text-3xl font-extrabold font-display tracking-tight text-white">
              {isRecruiterMode ? 'Employer Portal' : 'Recruiter Portal'}
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-200/85">
              {isRecruiterMode
                ? 'Signing in as a company admin? Manage your organization profile, plans, and created recruiters.'
                : 'Signing in as a recruiter? Flip to access the recruiter workspace using your assigned credentials.'}
            </p>
            <button
              type="button"
              onClick={() => switchPortal(isRecruiterMode ? 'employer' : 'recruiter')}
              className="mt-1 px-9 py-3 rounded-full border border-white/85 text-[11px] font-bold tracking-[0.12em] uppercase text-white bg-transparent hover:bg-white hover:text-slate-900 transition-colors duration-300 cursor-pointer"
            >
              {isRecruiterMode ? 'EMPLOYER SIGN IN' : 'RECRUITER SIGN IN'}
            </button>
          </div>

          <div className="relative z-10 flex items-center gap-1.5 text-[11px] text-slate-300/75">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verified Notice-Ready Talent • Faster Enterprise Hiring</span>
          </div>
        </div>

        {/* Left Panel: Employer Sign In */}
        <div
          className={`p-7 sm:p-10 flex flex-col justify-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isRecruiterMode
              ? 'hidden md:flex md:opacity-0 md:translate-x-8 md:pointer-events-none'
              : 'flex opacity-100 translate-x-0'
          }`}
        >
          <div className="w-full max-w-sm mx-auto">
            <div className="flex md:hidden items-center justify-between mb-5">
              <LwdLogo size="sm" showText />
              <button
                type="button"
                onClick={() => switchPortal('recruiter')}
                className="text-xs font-bold hover:underline cursor-pointer"
                style={{ color: 'var(--lwd-primary)' }}
              >
                Recruiter Sign In →
              </button>
            </div>

            <div className="text-center mb-6">
              <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                Employer Sign In
              </h1>
              <p className="text-xs mt-1.5" style={{ color: 'var(--lwd-text-muted)' }}>
                Access your company workspace, Job360 candidate pool, and hiring pipelines.
              </p>
            </div>

            {!isRecruiterMode && error && (
              <div
                className="mb-4 p-3 rounded-xl text-xs font-semibold text-center"
                style={{ backgroundColor: 'var(--lwd-danger-soft)', color: 'var(--lwd-danger)' }}
              >
                {error}
              </div>
            )}

            <form onSubmit={(e) => handleSignIn(e, 'employer')} autoComplete="off" className="space-y-3.5">
              <div className="relative">
                <Mail
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--lwd-text-muted)' }}
                />
                <input
                  type="email"
                  name="lwd_employer_email"
                  required
                  autoComplete="off"
                  readOnly
                  onFocus={unlockInput}
                  onMouseDown={unlockInput}
                  onTouchStart={unlockInput}
                  value={employerEmail}
                  onChange={(e) => setEmployerEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border outline-none transition"
                  style={{
                    backgroundColor: 'var(--lwd-surface-muted)',
                    borderColor: 'var(--lwd-border)',
                    color: 'var(--lwd-text)',
                  }}
                  placeholder="Work email address"
                />
              </div>

              <div className="relative">
                <Lock
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--lwd-text-muted)' }}
                />
                <input
                  type={showEmployerPwd ? 'text' : 'password'}
                  name="lwd_employer_secret"
                  required
                  autoComplete="new-password"
                  readOnly
                  onFocus={unlockInput}
                  onMouseDown={unlockInput}
                  onTouchStart={unlockInput}
                  value={employerPassword}
                  onChange={(e) => setEmployerPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border outline-none transition"
                  style={{
                    backgroundColor: 'var(--lwd-surface-muted)',
                    borderColor: 'var(--lwd-border)',
                    color: 'var(--lwd-text)',
                  }}
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowEmployerPwd((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ color: 'var(--lwd-text-muted)' }}
                  aria-label="Toggle employer password visibility"
                >
                  {showEmployerPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-[11px] font-semibold hover:underline"
                  style={{ color: 'var(--lwd-primary)' }}
                >
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-6 rounded-full text-xs font-bold tracking-[0.12em] uppercase lwd-btn-primary cursor-pointer disabled:opacity-60"
              >
                {loading && !isRecruiterMode ? 'SIGNING IN...' : 'SIGN IN'}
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

        {/* Right Panel: Recruiter Sign In */}
        <div
          className={`p-7 sm:p-10 flex flex-col justify-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isRecruiterMode
              ? 'flex opacity-100 translate-x-0'
              : 'hidden md:flex md:opacity-0 md:-translate-x-8 md:pointer-events-none'
          }`}
        >
          <div className="w-full max-w-sm mx-auto">
            <div className="flex md:hidden items-center justify-between mb-5">
              <LwdLogo size="sm" showText />
              <button
                type="button"
                onClick={() => switchPortal('employer')}
                className="text-xs font-bold hover:underline cursor-pointer"
                style={{ color: 'var(--lwd-primary)' }}
              >
                ← Employer Sign In
              </button>
            </div>

            <div className="text-center mb-6">
              <h2 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                Recruiter Sign In
              </h2>
              <p className="text-xs mt-1.5" style={{ color: 'var(--lwd-text-muted)' }}>
                Enter the recruiter email and password created by your company administrator.
              </p>
            </div>

            {isRecruiterMode && error && (
              <div
                className="mb-4 p-3 rounded-xl text-xs font-semibold text-center"
                style={{ backgroundColor: 'var(--lwd-danger-soft)', color: 'var(--lwd-danger)' }}
              >
                {error}
              </div>
            )}

            <form onSubmit={(e) => handleSignIn(e, 'recruiter')} autoComplete="off" className="space-y-3.5">
              <div className="relative">
                <Mail
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--lwd-text-muted)' }}
                />
                <input
                  type="email"
                  name="lwd_recruiter_email"
                  required
                  autoComplete="off"
                  readOnly
                  onFocus={unlockInput}
                  onMouseDown={unlockInput}
                  onTouchStart={unlockInput}
                  value={recruiterEmail}
                  onChange={(e) => setRecruiterEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border outline-none transition"
                  style={{
                    backgroundColor: 'var(--lwd-surface-muted)',
                    borderColor: 'var(--lwd-border)',
                    color: 'var(--lwd-text)',
                  }}
                  placeholder="Recruiter email address"
                />
              </div>

              <div className="relative">
                <Lock
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--lwd-text-muted)' }}
                />
                <input
                  type={showRecruiterPwd ? 'text' : 'password'}
                  name="lwd_recruiter_secret"
                  required
                  autoComplete="new-password"
                  readOnly
                  onFocus={unlockInput}
                  onMouseDown={unlockInput}
                  onTouchStart={unlockInput}
                  value={recruiterPassword}
                  onChange={(e) => setRecruiterPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border outline-none transition"
                  style={{
                    backgroundColor: 'var(--lwd-surface-muted)',
                    borderColor: 'var(--lwd-border)',
                    color: 'var(--lwd-text)',
                  }}
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowRecruiterPwd((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ color: 'var(--lwd-text-muted)' }}
                  aria-label="Toggle recruiter password visibility"
                >
                  {showRecruiterPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex justify-end text-[11px]">
                <Link
                  to="/forgot-password"
                  className="font-semibold hover:underline"
                  style={{ color: 'var(--lwd-primary)' }}
                >
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-6 rounded-full text-xs font-bold tracking-[0.12em] uppercase lwd-btn-primary cursor-pointer disabled:opacity-60"
              >
                {loading && isRecruiterMode ? 'SIGNING IN...' : 'SIGN IN'}
              </button>
            </form>

            <p className="mt-6 text-center text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
              Need recruiter access? Ask your Company Admin to create your login in{' '}
              <strong style={{ color: 'var(--lwd-text-secondary)' }}>Recruiters</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
