import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Menu,
  Bell,
  Search,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  LogOut,
  RefreshCw,
  UserCheck,
  Sparkles,
  KeyRound,
  Building2,
  Settings,
  EyeOff,
  Eye,
} from 'lucide-react';
import ThemeSwitcher from '../common/ThemeSwitcher';
import Modal from '../common/Modal';
import { dropdownVariants, LWD_SPRING_SNAPPY } from '../motion/motionTokens';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { authApi } from '../../services/api';

const ROUTE_LABELS = {
  '/dashboard': 'Dashboard',
  '/candidates': 'Candidate Database',
  '/jobs': 'Job Postings',
  '/shortlists': 'Shortlists',
  '/applications': 'Applications & Hiring',
  '/company': 'Company Profile',
  '/recruiters': 'Recruiters',
  '/contacts': 'Contact Activity',
  '/plans': 'Plans & Credits',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
};

export default function Navbar({ onToggleSidebar, onOpenMobile }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isRecruiter, logout } = useAuth();
  const { notifications, job360Config, notify } = useWorkspace();

  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchWarning, setSearchWarning] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [showPwd, setShowPwd] = useState({ current: false, next: false });
  const [pwdError, setPwdError] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const handleRecruiterPasswordSubmit = async (e) => {
    e.preventDefault();
    setPwdError('');
    if (!pwdForm.currentPassword) {
      setPwdError('Current password is required.');
      return;
    }
    if (pwdForm.newPassword.length < 8) {
      setPwdError('New password must be at least 8 characters.');
      return;
    }
    if (pwdForm.currentPassword === pwdForm.newPassword) {
      setPwdError('New password must be different from your current password.');
      return;
    }
    setSavingPwd(true);
    try {
      await authApi.changePassword(pwdForm);
      setPwdForm({ currentPassword: '', newPassword: '' });
      setPasswordModalOpen(false);
      notify('Password updated successfully.');
    } catch (err) {
      setPwdError(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSavingPwd(false);
    }
  };

  const profileRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const closeMenus = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    const handleShortcut = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current.focus();
      }
    };
    document.addEventListener('mousedown', closeMenus);
    document.addEventListener('keydown', handleShortcut);
    return () => {
      document.removeEventListener('mousedown', closeMenus);
      document.removeEventListener('keydown', handleShortcut);
    };
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const basePath = `/${location.pathname.split('/')[1] || 'dashboard'}`;
  const currentTitle = location.pathname.startsWith('/candidates/')
    ? 'Candidate Profile'
    : ROUTE_LABELS[basePath] || 'Workspace';

  const handleGlobalQueryChange = (raw) => {
    const hadDisallowed = /[^A-Za-z ]/.test(raw);
    const cleaned = raw
      .replace(/[^A-Za-z ]/g, '')
      .replace(/^\s+/, '')
      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
    setGlobalQuery(cleaned);
    if (hadDisallowed) {
      setSearchWarning('Only letters and spaces allowed, starting with a capital letter (no numbers or special characters).');
    } else {
      setSearchWarning('');
    }
  };

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const cleaned = globalQuery
      .replace(/[^A-Za-z ]/g, '')
      .trim()
      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
    setGlobalQuery(cleaned);
    if (!cleaned) return;
    if (!/^[A-Z][A-Za-z ]*$/.test(cleaned)) {
      setSearchWarning('Search must start with a capital letter and cannot contain numbers or special characters.');
      return;
    }
    setSearchWarning('');
    navigate(`/candidates?q=${encodeURIComponent(cleaned)}`);
    setGlobalQuery('');
  };

  return (
    <header
      className="h-16 px-4 lg:px-6 border-b flex items-center justify-between gap-3 sticky top-0 z-30 backdrop-blur-xl"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--surface) 82%, transparent)',
        borderColor: 'var(--line)',
      }}
    >
      {/* Left: Hamburger & Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lwd-mobile-menu-btn p-2 rounded-xl border cursor-pointer"
          style={{ borderColor: 'var(--line)', color: 'var(--ink)' }}
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onToggleSidebar}
          className="lwd-desktop-collapse-btn p-2 rounded-xl border cursor-pointer hover:opacity-80"
          style={{ borderColor: 'var(--line)', color: 'var(--lwd-text-secondary)' }}
          aria-label="Collapse sidebar"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 text-xs sm:text-sm truncate">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--lwd-text-muted)' }}
          >
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-text-muted)' }} />
          <span className="font-bold truncate" style={{ color: 'var(--lwd-text)' }}>
            {currentTitle}
          </span>
        </div>
      </div>

      {/* Center: Global Search (hidden on Candidate Database where Hero Search is active) */}
      {!location.pathname.startsWith('/candidates') ? (
        <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center flex-1 max-w-md mx-2 relative">
          <motion.div
            animate={{ scale: searchFocused ? 1.015 : 1 }}
            transition={LWD_SPRING_SNAPPY}
            className="relative w-full"
          >
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 transition-colors"
              style={{ color: searchFocused ? 'var(--lwd-primary)' : 'var(--lwd-text-muted)' }}
            />
            <input
              ref={searchInputRef}
              type="text"
              value={globalQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => {
                setSearchFocused(false);
                setSearchWarning('');
              }}
              onChange={(e) => handleGlobalQueryChange(e.target.value)}
              placeholder="Search Job360 talent, skills, locations..."
              className="w-full pl-9 pr-3 py-1.5 text-xs lwd-input"
              aria-invalid={Boolean(searchWarning)}
            />
          </motion.div>
          <AnimatePresence>
            {searchWarning && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute left-0 top-full mt-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border shadow-md z-50 whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--lwd-surface-elevated)',
                  borderColor: 'var(--lwd-danger)',
                  color: 'var(--lwd-danger)',
                }}
              >
                {searchWarning}
              </motion.p>
            )}
          </AnimatePresence>
        </form>
      ) : (
        <div className="flex-1" />
      )}

      {/* Right: Sync Badge + Theme Switcher + Notifications + Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => navigate(isRecruiter ? '/candidates' : '/settings?tab=job360')}
          className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer transition hover:opacity-85"
          style={{
            backgroundColor: job360Config.connected ? 'var(--lwd-success-soft)' : 'var(--lwd-warning-soft)',
            borderColor: 'var(--lwd-border)',
            color: job360Config.connected ? 'var(--lwd-success)' : 'var(--lwd-warning)',
          }}
          title="Job360 Integration Status"
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{
              backgroundColor: job360Config.connected ? 'var(--lwd-success)' : 'var(--lwd-warning)',
            }}
          />
          <RefreshCw className="w-3 h-3" />
          {job360Config.connected ? 'Job360 Live' : 'Job360 Sandbox'}
        </button>

        {location.pathname !== '/candidates' && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('lwd:open-copilot'))}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition hover:opacity-85"
            style={{
              backgroundColor: 'var(--lwd-accent-soft)',
              borderColor: 'var(--lwd-border)',
              color: 'var(--lwd-accent-text)',
            }}
            title="Open LWD TalentMate"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">TalentMate</span>
          </button>
        )}

        <ThemeSwitcher />

        {/* Notifications (hidden for Recruiter role) */}
        {!isRecruiter && (
          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate('/notifications')}
            className="relative p-2 rounded-xl border cursor-pointer"
            style={{
              backgroundColor: location.pathname.startsWith('/notifications')
                ? 'var(--lwd-accent-soft)'
                : 'var(--lwd-surface-muted)',
              borderColor: location.pathname.startsWith('/notifications')
                ? 'var(--lwd-primary)'
                : 'var(--lwd-border)',
              color: location.pathname.startsWith('/notifications')
                ? 'var(--lwd-primary)'
                : 'var(--lwd-text)',
            }}
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] font-bold text-white flex items-center justify-center"
                style={{ backgroundColor: 'var(--lwd-secondary)' }}
              >
                {unreadCount}
              </span>
            )}
          </motion.button>
        )}

        {/* Company & Role Menu */}
        <div className="relative" ref={profileRef}>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setProfileOpen((o) => !o)}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-full border cursor-pointer"
            style={{
              backgroundColor: 'var(--lwd-surface-muted)',
              borderColor: 'var(--lwd-border)',
            }}
          >
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 uppercase"
              style={{ background: 'var(--lwd-primary)' }}
            >
              {(user?.name || 'LW').slice(0, 2)}
            </span>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-bold capitalize" style={{ color: 'var(--lwd-text)' }}>
                {user?.name || 'Account'}
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-muted)' }} />
          </motion.button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                variants={dropdownVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="absolute right-0 mt-2 w-64 p-3 z-50 lwd-card"
                style={{ backgroundColor: 'var(--lwd-surface-elevated)' }}
              >
                <div className="pb-2.5 mb-2 border-b" style={{ borderColor: 'var(--lwd-border)' }}>
                  <p className="text-xs font-bold capitalize" style={{ color: 'var(--lwd-text)' }}>
                    {user?.name}
                  </p>
                  <p className="text-[11px] truncate" style={{ color: 'var(--lwd-text-muted)' }}>
                    {user?.email}
                  </p>
                </div>

                {isRecruiter ? (
                  <div className="space-y-1 mb-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPwdForm({ currentPassword: '', newPassword: '' });
                        setPwdError('');
                        setShowPwd({ current: false, next: false });
                        setPasswordModalOpen(true);
                        setProfileOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 hover:bg-[var(--lwd-surface-muted)] cursor-pointer"
                      style={{ color: 'var(--lwd-text-secondary)' }}
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Change Password
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1 mb-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigate('/company');
                        setProfileOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 hover:bg-[var(--lwd-surface-muted)] cursor-pointer"
                      style={{ color: 'var(--lwd-text-secondary)' }}
                    >
                      <Building2 className="w-3.5 h-3.5" /> Company Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigate('/settings');
                        setProfileOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 hover:bg-[var(--lwd-surface-muted)] cursor-pointer"
                      style={{ color: 'var(--lwd-text-secondary)' }}
                    >
                      <Settings className="w-3.5 h-3.5" /> Settings
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 border-t pt-2.5 cursor-pointer"
                  style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-danger)' }}
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Recruiter Self-Service Change Password Modal */}
      <Modal
        open={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
        title="Change Password"
        subtitle="Update your recruiter account password"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRecruiterPasswordSubmit} className="space-y-3.5 text-xs">
          {pwdError && (
            <div
              className="p-2.5 rounded-lg font-semibold"
              style={{ backgroundColor: 'var(--lwd-danger-soft)', color: 'var(--lwd-danger)' }}
            >
              {pwdError}
            </div>
          )}
          <div>
            <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              Current Password
            </label>
            <div className="relative">
              <input
                type={showPwd.current ? 'text' : 'password'}
                required
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                placeholder="Enter current password"
                className="w-full px-3 pr-10 py-2 lwd-input"
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => ({ ...s, current: !s.current }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--lwd-text-muted)' }}
              >
                {showPwd.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              New Password (min 8 chars)
            </label>
            <div className="relative">
              <input
                type={showPwd.next ? 'text' : 'password'}
                required
                minLength={8}
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                placeholder="Enter new password"
                className="w-full px-3 pr-10 py-2 lwd-input"
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => ({ ...s, next: !s.next }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--lwd-text-muted)' }}
              >
                {showPwd.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              className="px-4 py-2 font-semibold rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--lwd-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPwd}
              className="px-4 py-2 font-bold lwd-btn-primary cursor-pointer disabled:opacity-60"
            >
              {savingPwd ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </header>
  );
}
