import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import ThemeSwitcher from '../common/ThemeSwitcher';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ROLE_PERMISSIONS } from '../../data/previewData';

const ROUTE_LABELS = {
  '/dashboard': 'Dashboard',
  '/candidates': 'Candidate Database',
  '/jobs': 'Job Postings',
  '/shortlists': 'Shortlists',
  '/applications': 'Applications & Hiring',
  '/company': 'Company Profile',
  '/contacts': 'Contact Activity',
  '/plans': 'Plans & Credits',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
};

export default function Navbar({ onToggleSidebar, onOpenMobile }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, switchDemoRole, logout } = useAuth();
  const { company, notifications, markAllNotificationsRead, job360Config } = useWorkspace();

  const [globalQuery, setGlobalQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const closeMenus = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', closeMenus);
    return () => document.removeEventListener('mousedown', closeMenus);
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const basePath = `/${location.pathname.split('/')[1] || 'dashboard'}`;
  const currentTitle = location.pathname.startsWith('/candidates/')
    ? 'Candidate Profile'
    : ROUTE_LABELS[basePath] || 'Workspace';

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    if (!globalQuery.trim()) return;
    navigate(`/candidates?q=${encodeURIComponent(globalQuery.trim())}`);
    setGlobalQuery('');
  };

  return (
    <header
      className="h-16 px-4 lg:px-6 border-b flex items-center justify-between gap-3 sticky top-0 z-30 backdrop-blur-md"
      style={{
        backgroundColor: 'var(--lwd-surface)',
        borderColor: 'var(--lwd-border)',
      }}
    >
      {/* Left: Hamburger & Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2 rounded-lg border cursor-pointer"
          style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text)' }}
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onToggleSidebar}
          className="hidden lg:inline-flex p-2 rounded-lg border cursor-pointer hover:opacity-80"
          style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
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
        <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center flex-1 max-w-md mx-2">
          <div className="relative w-full">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--lwd-text-muted)' }}
            />
            <input
              type="text"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Quick search Job360 talent, skills, locations..."
              className="w-full pl-9 pr-3 py-1.5 text-xs lwd-input"
            />
          </div>
        </form>
      ) : (
        <div className="flex-1" />
      )}

      {/* Right: Sync Badge + Theme Switcher + Notifications + Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => navigate('/settings')}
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

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className="relative p-2 rounded-xl border cursor-pointer"
            style={{
              backgroundColor: 'var(--lwd-surface-muted)',
              borderColor: 'var(--lwd-border)',
              color: 'var(--lwd-text)',
            }}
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
          </button>

          {notifOpen && (
            <div
              className="absolute right-0 mt-2 w-80 p-3 z-50 lwd-card"
              style={{ backgroundColor: 'var(--lwd-surface-elevated)' }}
            >
              <div
                className="flex items-center justify-between pb-2 mb-2 border-b"
                style={{ borderColor: 'var(--lwd-border)' }}
              >
                <span className="text-xs font-bold" style={{ color: 'var(--lwd-text)' }}>
                  Notifications ({unreadCount} unread)
                </span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--lwd-primary)' }}
                >
                  Mark all read
                </button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-2.5 rounded-xl border text-xs"
                    style={{
                      backgroundColor: n.unread ? 'var(--lwd-accent-soft)' : 'var(--lwd-surface)',
                      borderColor: 'var(--lwd-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold" style={{ color: 'var(--lwd-text)' }}>
                        {n.title}
                      </p>
                      <span className="text-[10px]" style={{ color: 'var(--lwd-text-muted)' }}>
                        {n.time}
                      </span>
                    </div>
                    <p className="mt-0.5" style={{ color: 'var(--lwd-text-secondary)' }}>
                      {n.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Company & Role Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-full border cursor-pointer"
            style={{
              backgroundColor: 'var(--lwd-surface-muted)',
              borderColor: 'var(--lwd-border)',
            }}
          >
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ background: 'var(--lwd-primary)' }}
            >
              {company.shortCode}
            </span>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-bold" style={{ color: 'var(--lwd-text)' }}>
                {company.name.split(' ')[0]} Corp
              </p>
              <p className="text-[10px]" style={{ color: 'var(--lwd-text-muted)' }}>
                {user?.role}
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-muted)' }} />
          </button>

          {profileOpen && (
            <div
              className="absolute right-0 mt-2 w-64 p-3 z-50 lwd-card"
              style={{ backgroundColor: 'var(--lwd-surface-elevated)' }}
            >
              <div className="pb-2.5 mb-2.5 border-b" style={{ borderColor: 'var(--lwd-border)' }}>
                <p className="text-xs font-bold" style={{ color: 'var(--lwd-text)' }}>
                  {user?.name}
                </p>
                <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                  {user?.email}
                </p>
                <span
                  className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
                  style={{
                    backgroundColor: 'var(--lwd-accent-soft)',
                    color: 'var(--lwd-accent-text)',
                  }}
                >
                  <ShieldCheck className="w-3 h-3" /> {user?.role}
                </span>
              </div>

              <p className="text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--lwd-text-muted)' }}>
                Preview RBAC Role Switcher
              </p>
              <div className="space-y-1 mb-2.5">
                {Object.keys(ROLE_PERMISSIONS).map((roleKey) => (
                  <button
                    key={roleKey}
                    type="button"
                    onClick={() => {
                      switchDemoRole(roleKey);
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer"
                    style={{
                      backgroundColor: user?.role === roleKey ? 'var(--lwd-accent-soft)' : 'transparent',
                      color: user?.role === roleKey ? 'var(--lwd-accent-text)' : 'var(--lwd-text-secondary)',
                      fontWeight: user?.role === roleKey ? 700 : 500,
                    }}
                  >
                    <span className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" /> {roleKey}
                    </span>
                    {user?.role === roleKey && <span className="text-[10px]">Active</span>}
                  </button>
                ))}
              </div>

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
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
