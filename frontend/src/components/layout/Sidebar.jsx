import { NavLink, useNavigate } from 'react-router-dom';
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
  Sparkles,
  X,
} from 'lucide-react';
import LwdLogo from '../common/LwdLogo';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function Sidebar({ openMobile, onCloseMobile, collapsed }) {
  const { shortlists, applications, credits, notifications } = useWorkspace();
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

  const creditPct = Math.min(100, Math.round((credits / 250) * 100));

  const renderLink = (item) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onCloseMobile}
        className="relative flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all group hover:bg-white/8"
        style={({ isActive }) =>
          isActive
            ? {
                background: 'rgba(124, 92, 245, 0.22)',
                color: '#ffffff',
                fontWeight: 700,
              }
            : {
                color: 'var(--lwd-sidebar-text)',
              }
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute left-1.5 top-2 bottom-2 w-[3px] rounded-full"
                style={{ background: 'linear-gradient(180deg, var(--aqua) 0%, var(--brand2) 100%)' }}
              />
            )}
            <div className="flex items-center gap-3 min-w-0 pl-1">
              <Icon className="w-4 h-4 shrink-0 opacity-90 group-hover:opacity-100" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </div>
            {!collapsed && item.badge !== undefined && (
              <span
                className="text-[11px] font-bold px-2 py-0.5 rounded-full font-mono-code"
                style={{
                  backgroundColor: isActive ? 'rgba(34, 211, 197, 0.22)' : 'rgba(255,255,255,0.14)',
                  color: isActive ? '#9ef7ef' : '#ffffff',
                }}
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
      className={`h-full flex flex-col justify-between transition-all duration-200 ${
        collapsed ? 'w-20' : 'w-64'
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
            className="p-4 rounded-2xl border relative overflow-hidden backdrop-blur-md"
            style={{
              background: 'linear-gradient(155deg, rgba(255,255,255,0.09) 0%, rgba(124,92,245,0.18) 100%)',
              borderColor: 'rgba(255,255,255,0.14)',
            }}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/80 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--aqua)' }} />
                Credits Left
              </span>
              <span className="text-sm font-extrabold font-mono-code text-white stat-num">{credits}</span>
            </div>

            {/* Credit Usage Bar */}
            <div className="w-full h-1.5 rounded-full bg-white/12 overflow-hidden mb-2.5">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${creditPct}%`,
                  background: 'linear-gradient(90deg, var(--aqua) 0%, var(--brand2) 100%)',
                }}
              />
            </div>

            <p className="text-[13px] font-bold text-white leading-snug">
              Hire Smarter, Grow Faster with LWD
            </p>
            <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--lwd-sidebar-text-muted)' }}>
              Unlock verified Job360 candidates with instant notice tracking.
            </p>
            <button
              type="button"
              onClick={() => {
                navigate('/plans');
                onCloseMobile?.();
              }}
              className="mt-3 w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer lwd-btn-gradient"
            >
              Upgrade Plan <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );

  return (
    <>
      <div className="lwd-desktop-sidebar h-screen sticky top-0 shrink-0">{sidebarContent}</div>
      {openMobile && (
        <div className="fixed inset-0 z-50 flex">
          <div className="h-full">{sidebarContent}</div>
          <div className="flex-1 bg-black/50 backdrop-blur-xs" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
}
