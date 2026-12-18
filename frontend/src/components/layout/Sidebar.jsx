import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  BookmarkCheck,
  Send,
  Building2,
  MessageSquare,
  Gem,
  Bell,
  Settings,
  ArrowRight,
  X,
} from 'lucide-react';
import LwdLogo from '../common/LwdLogo';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function Sidebar({ openMobile, onCloseMobile, collapsed }) {
  const { shortlists, applications, notifications } = useWorkspace();
  const navigate = useNavigate();
  const unreadNotifs = notifications.filter((n) => n.unread).length;

  const mainNav = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/candidates', label: 'Candidate Database', icon: Users },
    { to: '/jobs', label: 'Job Postings', icon: Briefcase },
    { to: '/shortlists', label: 'Shortlists', icon: BookmarkCheck, badge: shortlists.length },
    { to: '/applications', label: 'Applications', icon: Send, badge: applications.length },
  ];

  const workspaceNav = [
    { to: '/company', label: 'Company Profile', icon: Building2 },
    { to: '/contacts', label: 'Contact Activity', icon: MessageSquare },
    { to: '/plans', label: 'Plans & Credits', icon: Gem },
    {
      to: '/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadNotifs > 0 ? unreadNotifs : undefined,
    },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const renderLink = (item) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onCloseMobile}
        className="relative flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors group hover:bg-white/6"
        style={({ isActive }) => ({
          color: isActive ? 'var(--lwd-sidebar-active-text)' : 'var(--lwd-sidebar-text)',
          fontWeight: isActive ? 700 : 500,
        })}
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <motion.span
                layoutId="lwd-sidebar-active-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-xl pointer-events-none"
                style={{
                  background: 'var(--lwd-sidebar-active-bg)',
                  boxShadow: '0 8px 20px -6px rgba(13, 76, 212, 0.55)',
                }}
              />
            )}
            <div className="relative z-10 flex items-center gap-3 min-w-0">
              <motion.span
                whileHover={{ scale: 1.15, rotate: -6 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="inline-flex shrink-0"
              >
                <Icon className="w-4 h-4 opacity-90 group-hover:opacity-100" />
              </motion.span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </div>
            {!collapsed && item.badge !== undefined && (
              <span
                className="relative z-10 text-[11px] font-bold px-2 py-0.5 rounded-full font-mono-code tabular-nums"
                style={{ backgroundColor: 'rgba(255,255,255,0.16)' }}
              >
                {item.badge}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
  };

  const sidebarContent = (
    <aside
      className={`h-full flex flex-col justify-between transition-all duration-200 ${collapsed ? 'w-20' : 'w-64'
        }`}
      style={{
        background: 'var(--lwd-sidebar-bg)',
        color: 'var(--lwd-sidebar-text)',
        borderRight: '1px solid var(--lwd-sidebar-border)',
      }}
    >
      <div className="overflow-y-auto">
        {/* Brand Header */}
        <div
          className="h-16 px-4 flex items-center justify-between border-b"
          style={{ borderColor: 'var(--lwd-sidebar-border)' }}
        >
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center text-left cursor-pointer"
          >
            <LwdLogo size="md" showText={!collapsed} onDark />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-white"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-5">
          <div className="space-y-1">
            {!collapsed && (
              <p
                className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest"
                style={{ color: 'var(--lwd-sidebar-text-muted)' }}
              >
                Recruitment
              </p>
            )}
            {mainNav.map(renderLink)}
          </div>

          <div className="space-y-1">
            {!collapsed && (
              <p
                className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest"
                style={{ color: 'var(--lwd-sidebar-text-muted)' }}
              >
                Organization
              </p>
            )}
            {workspaceNav.map(renderLink)}
          </div>
        </nav>
      </div>

      {/* Bottom Upgrade / Credits Promo Card */}
      {!collapsed && (
        <div className="p-3">
          <div
            className="p-4 rounded-2xl border relative overflow-hidden"
            style={{
              background: 'linear-gradient(155deg, rgba(255,255,255,0.08) 0%, rgba(21,94,239,0.14) 100%)',
              borderColor: 'var(--lwd-sidebar-border)',
            }}
          >
            <p className="text-[13px] font-bold text-white leading-snug">
              Hire Smarter, Grow Faster with LWD
            </p>
            <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--lwd-sidebar-text-muted)' }}>
              Unlock verified Job360 candidates with instant notice tracking.
            </p>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                navigate('/plans');
                onCloseMobile?.();
              }}
              className="mt-3 w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition hover:brightness-110"
              style={{
                background: 'var(--lwd-sidebar-active-bg)',
                color: 'var(--lwd-sidebar-active-text)',
              }}
            >
              Upgrade Plan <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </div>
      )}
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-screen sticky top-0 shrink-0">{sidebarContent}</div>
      {openMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="h-full">{sidebarContent}</div>
          <div className="flex-1 bg-black/50 backdrop-blur-xs" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}
