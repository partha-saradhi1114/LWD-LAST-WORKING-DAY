import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  Building2,
  MessageSquare,
  Gem,
  Bell,
  Settings,
  BadgeCheck,
  MapPin,
  Globe,
  Users,
  Unlock,
  CheckCheck,
  RefreshCw,
  ArrowRight,
  Briefcase,
  BookmarkCheck,
  Send,
  ShieldCheck,
  Sparkles,
  Clock,
} from 'lucide-react';
import StatSparkCard from '../common/StatSparkCard';
import { AnimatedCounter, MotionSection } from '../motion/MotionPrimitives';
import { LWD_EASE } from '../motion/motionTokens';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ROLE_PERMISSIONS, SUBSCRIPTION_PLANS } from '../../data/previewData';

function getProfileCompletion(company) {
  const fields = [
    Boolean(String(company?.name || '').trim()),
    Boolean(String(company?.industry || '').trim()),
    Boolean(String(company?.size || '').trim()),
    Boolean(String(company?.location || '').trim()),
    Boolean(String(company?.website || '').trim()),
    Boolean(String(company?.description || '').trim()),
  ];
  const completed = fields.filter(Boolean).length;
  return {
    completed,
    total: fields.length,
    percent: Math.round((completed / fields.length) * 100),
  };
}

export default function EmployerDashboardView() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { user, permissions } = useAuth();
  const {
    company,
    contacts,
    candidates,
    credits,
    currentPlanId,
    transactions,
    notifications,
    markAllNotificationsRead,
    teamUsers,
    job360Config,
    syncLogs,
    triggerJob360SandboxSync,
    jobs,
    shortlists,
    applications,
  } = useWorkspace();

  const currentPlan =
    SUBSCRIPTION_PLANS.find((p) => p.id === currentPlanId) || SUBSCRIPTION_PLANS[1];
  const profileCompletion = getProfileCompletion(company);

  const unreadNotifications = notifications.filter((n) => n.unread);
  const interviewsCount = contacts.filter(
    (c) => c.followUpStatus === 'Interview Scheduled'
  ).length;
  const pendingOutreachCount = contacts.filter(
    (c) =>
      String(c.followUpStatus || '').includes('Pending') ||
      String(c.followUpStatus || '').includes('Awaiting')
  ).length;

  const recentContacts = contacts.slice(0, 3).map((rec) => {
    const candidate = candidates.find((c) => c.id === rec.candidateId);
    return { rec, candidate };
  });

  const creditAllowance = Number(currentPlan.creditsIncluded) || 250;
  const creditPercent = Math.min(100, Math.round((Number(credits || 0) / creditAllowance) * 100));

  const roleKey = user?.role || 'Company Admin';
  const roleCaps = ROLE_PERMISSIONS[roleKey] || permissions || {};
  const enabledCapsCount = Object.entries(roleCaps).filter(
    ([key, val]) => key !== 'label' && Boolean(val)
  ).length;
  const latestSyncLog = syncLogs[0];

  const roleBreakdown = teamUsers.reduce((acc, member) => {
    const r = member.role || 'Member';
    acc[r] = (acc[r] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Employer Organization Header Banner */}
      <section className="lwd-hero-banner p-6 lg:p-8">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-xl font-extrabold text-white shrink-0 border shadow-lg overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, rgba(255,255,255,0.22), rgba(255,255,255,0.08))',
                borderColor: 'rgba(255,255,255,0.28)',
              }}
            >
              {company?.logoUrl ? (
                <img
                  src={company.logoUrl}
                  alt={company?.name || 'Company logo'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>
                  {company?.shortCode ||
                    String(company?.name || 'LW')
                      .slice(0, 2)
                      .toUpperCase()}
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    borderColor: 'rgba(255,255,255,0.22)',
                    color: '#e6f9f7',
                  }}
                >
                  <Sparkles className="w-3 h-3" style={{ color: 'var(--aqua)' }} />
                  Organization Overview
                </span>
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: 'rgba(16, 185, 129, 0.22)',
                    color: '#d1fae5',
                  }}
                >
                  <BadgeCheck className="w-3.5 h-3.5" />
                  {company?.verificationStatus || 'Verified Employer'}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-white truncate">
                {company?.name || 'Organization Workspace'}
              </h1>
              <p
                className="text-xs sm:text-sm mt-1 flex flex-wrap items-center gap-x-2 gap-y-1"
                style={{ color: 'rgba(230, 234, 252, 0.84)' }}
              >
                <span>{company?.industry || 'Technology'}</span>
                <span>•</span>
                <span>{company?.size || '50 - 250 Employees'}</span>
                {company?.location && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {company.location}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { y: -1 }}
              whileTap={prefersReduced ? undefined : { scale: 0.98 }}
              onClick={() => navigate('/company')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border"
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                borderColor: 'rgba(255,255,255,0.24)',
                color: '#ffffff',
              }}
            >
              <Building2 className="w-3.5 h-3.5" />
              Edit Profile
            </motion.button>
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { y: -1 }}
              whileTap={prefersReduced ? undefined : { scale: 0.98 }}
              onClick={() => navigate('/plans')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer lwd-btn-gradient"
            >
              <Gem className="w-3.5 h-3.5" />
              Manage Plan
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </div>
      </section>

      {/* Top KPI Row across Organization Modules */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatSparkCard
          index={0}
          icon={Gem}
          label="Remaining Credits"
          value={credits}
          trend={currentPlan.name}
          accentColor="#f59e0b"
          sparkData={[250, 249, 248, 248, credits, credits]}
          onClick={() => navigate('/plans')}
        />
        <StatSparkCard
          index={1}
          icon={Unlock}
          label="Unlocked Contacts"
          value={contacts.length}
          trend={`${interviewsCount} interviews`}
          accentColor="var(--lwd-primary)"
          sparkData={[1, 2, 2, 3, Math.max(1, contacts.length), Math.max(1, contacts.length)]}
          onClick={() => navigate('/contacts')}
        />
        <StatSparkCard
          index={2}
          icon={Bell}
          label="Unread Alerts"
          value={unreadNotifications.length}
          trend={`${notifications.length} total`}
          accentColor="#8b5cf6"
          sparkData={[1, 2, 1, 3, notifications.length, Math.max(1, unreadNotifications.length)]}
          onClick={() => navigate('/notifications')}
        />
        <StatSparkCard
          index={3}
          icon={Users}
          label="Team Members"
          value={teamUsers.length}
          trend={job360Config.connected ? 'Live Sync' : 'Sandbox'}
          accentColor="#10b981"
          sparkData={[1, 2, 2, 3, teamUsers.length, teamUsers.length]}
          onClick={() => navigate('/settings')}
        />
      </div>

      {/* Module Overview Grid (Company Profile + Contact Activity + Plans & Credits + Notifications) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Company Profile Module Card */}
        <MotionSection delay={0.05} className="lwd-card lwd-card-hover p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--lwd-primary) 12%, var(--lwd-surface))',
                    color: 'var(--lwd-primary)',
                  }}
                >
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    Company Profile
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                    Public employer branding & verification
                  </p>
                </div>
              </div>
              <span
                className="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    profileCompletion.percent === 100
                      ? 'var(--lwd-success-soft)'
                      : 'var(--lwd-surface-muted)',
                  color:
                    profileCompletion.percent === 100
                      ? 'var(--lwd-success)'
                      : 'var(--lwd-text-secondary)',
                }}
              >
                {profileCompletion.percent}% Complete
              </span>
            </div>

            {/* Completion Progress Bar */}
            <div>
              <div
                className="h-2 rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--lwd-surface-muted)' }}
              >
                <motion.div
                  initial={prefersReduced ? false : { width: 0 }}
                  animate={{ width: `${profileCompletion.percent}%` }}
                  transition={{ duration: 0.6, ease: LWD_EASE }}
                  className="h-full rounded-full"
                  style={{ background: 'var(--lwd-sidebar-active-bg)' }}
                />
              </div>
              <p className="text-[11px] mt-1.5" style={{ color: 'var(--lwd-text-muted)' }}>
                {profileCompletion.completed} of {profileCompletion.total} core profile fields populated
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div
                className="p-3 rounded-xl border"
                style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-text-muted)' }}>
                  Office Location
                </span>
                <p className="font-semibold mt-0.5 truncate" style={{ color: 'var(--lwd-text)' }}>
                  {company?.location || 'Not added yet'}
                </p>
              </div>
              <div
                className="p-3 rounded-xl border"
                style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-text-muted)' }}>
                  Website
                </span>
                <p className="font-semibold mt-0.5 truncate flex items-center gap-1" style={{ color: 'var(--lwd-text)' }}>
                  <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-primary)' }} />
                  <span className="truncate">{company?.website || 'Not added yet'}</span>
                </p>
              </div>
            </div>

            <p className="text-xs line-clamp-2" style={{ color: 'var(--lwd-text-secondary)' }}>
              {company?.description ||
                'Add a company overview to showcase your team culture and hiring focus on job postings.'}
            </p>
          </div>

          <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--lwd-border)' }}>
            <span className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
              Syncs with public job cards
            </span>
            <button
              type="button"
              onClick={() => navigate('/company')}
              className="text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:underline"
              style={{ color: 'var(--lwd-primary)' }}
            >
              Manage Company Profile <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </MotionSection>

        {/* 2. Contact Activity Module Card */}
        <MotionSection delay={0.1} className="lwd-card lwd-card-hover p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'color-mix(in srgb, #0ea5e9 12%, var(--lwd-surface))',
                    color: '#0ea5e9',
                  }}
                >
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    Contact Activity
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                    Unlocked contacts & outreach follow-ups
                  </p>
                </div>
              </div>
              <span
                className="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0"
                style={{ backgroundColor: 'var(--lwd-surface-muted)', color: 'var(--lwd-text-secondary)' }}
              >
                {contacts.length} Unlocked
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: 'Total Unlocked', value: contacts.length },
                { label: 'Interviews', value: interviewsCount },
                { label: 'Pending Reply', value: pendingOutreachCount },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-2.5 rounded-xl border"
                  style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
                >
                  <p className="text-base font-extrabold font-display tabular-nums" style={{ color: 'var(--lwd-text)' }}>
                    <AnimatedCounter value={stat.value} />
                  </p>
                  <p className="text-[10px] font-semibold truncate" style={{ color: 'var(--lwd-text-muted)' }}>
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {recentContacts.length === 0 ? (
              <div
                className="p-4 rounded-xl border text-center"
                style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
              >
                <p className="text-xs font-semibold" style={{ color: 'var(--lwd-text-secondary)' }}>
                  No candidate contacts unlocked yet
                </p>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                  Unlocked phones, emails, and outreach statuses will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentContacts.map(({ rec, candidate }) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border"
                    style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate" style={{ color: 'var(--lwd-text)' }}>
                        {candidate?.name || `Candidate ${rec.candidateId}`}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: 'var(--lwd-text-muted)' }}>
                        {rec.followUpStatus} • {rec.unlockedAt || 'Recent'}
                      </p>
                    </div>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--lwd-primary) 12%, var(--lwd-surface))',
                        color: 'var(--lwd-primary)',
                      }}
                    >
                      1 Credit
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--lwd-border)' }}>
            <span className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
              Duplicate-safe credit ledger
            </span>
            <button
              type="button"
              onClick={() => navigate('/contacts')}
              className="text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:underline"
              style={{ color: 'var(--lwd-primary)' }}
            >
              Open Contact Ledger <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </MotionSection>

        {/* 3. Plans & Credits Module Card */}
        <MotionSection delay={0.15} className="lwd-card lwd-card-hover p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'color-mix(in srgb, #f59e0b 14%, var(--lwd-surface))',
                    color: '#d97706',
                  }}
                >
                  <Gem className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    Plans & Credits
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                    Subscription tier, credit balance & transactions
                  </p>
                </div>
              </div>
              <span
                className="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0"
                style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
              >
                {currentPlan.name}
              </span>
            </div>

            <div
              className="p-3.5 rounded-xl border space-y-2"
              style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold" style={{ color: 'var(--lwd-text-secondary)' }}>
                  Available Contact Credits
                </span>
                <span className="font-extrabold font-mono-code tabular-nums" style={{ color: 'var(--lwd-text)' }}>
                  {credits} / {creditAllowance}
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--lwd-surface)' }}>
                <motion.div
                  initial={prefersReduced ? false : { width: 0 }}
                  animate={{ width: `${creditPercent}%` }}
                  transition={{ duration: 0.6, ease: LWD_EASE }}
                  className="h-full rounded-full"
                  style={{ background: 'linear-gradient(90deg, #f59e0b, #10b981)' }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                <span>{currentPlan.priceMonthly} / month</span>
                <span>Jobs Limit: {currentPlan.activeJobsLimit} • Seats: {currentPlan.seatsIncluded}</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-text-muted)' }}>
                Recent Transactions
              </p>
              {transactions.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                  No billing transactions recorded yet.
                </p>
              ) : (
                transactions.slice(0, 3).map((txn) => (
                  <div
                    key={txn.id}
                    className="flex items-center justify-between gap-2 text-xs py-1.5 border-b last:border-b-0"
                    style={{ borderColor: 'var(--lwd-border)' }}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold truncate" style={{ color: 'var(--lwd-text)' }}>
                        {txn.description}
                      </p>
                      <p className="text-[10px]" style={{ color: 'var(--lwd-text-muted)' }}>
                        {txn.date} • {txn.status}
                      </p>
                    </div>
                    <span
                      className="font-bold font-mono-code shrink-0"
                      style={{ color: txn.credits >= 0 ? 'var(--lwd-success)' : 'var(--lwd-text-secondary)' }}
                    >
                      {txn.credits > 0 ? `+${txn.credits}` : txn.credits}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--lwd-border)' }}>
            <span className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
              Secured by Razorpay
            </span>
            <button
              type="button"
              onClick={() => navigate('/plans')}
              className="text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:underline"
              style={{ color: 'var(--lwd-primary)' }}
            >
              Plans & Billing <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </MotionSection>

        {/* 4. Notifications Module Card */}
        <MotionSection delay={0.2} className="lwd-card lwd-card-hover p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'color-mix(in srgb, #8b5cf6 12%, var(--lwd-surface))',
                    color: '#7c3aed',
                  }}
                >
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    Notifications
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                    Workspace alerts, Job360 syncs & credit notices
                  </p>
                </div>
              </div>
              {unreadNotifications.length > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer border"
                  style={{
                    backgroundColor: 'var(--lwd-surface-muted)',
                    borderColor: 'var(--lwd-border)',
                    color: 'var(--lwd-primary)',
                  }}
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark Read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div
                className="p-4 rounded-xl border text-center"
                style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
              >
                <p className="text-xs font-semibold" style={{ color: 'var(--lwd-text-secondary)' }}>
                  No notifications right now
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {notifications.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-2.5 p-2.5 rounded-xl border"
                    style={{
                      backgroundColor: item.unread
                        ? 'color-mix(in srgb, var(--lwd-primary) 5%, var(--lwd-surface))'
                        : 'var(--lwd-surface-muted)',
                      borderColor: 'var(--lwd-border)',
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                      style={{
                        backgroundColor: item.unread ? 'var(--lwd-primary)' : 'var(--lwd-border-strong)',
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate" style={{ color: 'var(--lwd-text)' }}>
                        {item.title}
                      </p>
                      <p className="text-[11px] line-clamp-1" style={{ color: 'var(--lwd-text-muted)' }}>
                        {item.detail}
                      </p>
                    </div>
                    <span className="text-[10px] shrink-0 inline-flex items-center gap-1" style={{ color: 'var(--lwd-text-muted)' }}>
                      <Clock className="w-3 h-3" />
                      {item.time}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--lwd-border)' }}>
            <span className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
              {unreadNotifications.length} unread • {notifications.length} total
            </span>
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:underline"
              style={{ color: 'var(--lwd-primary)' }}
            >
              View All Alerts <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </MotionSection>
      </div>

      {/* 5. Settings, Team RBAC & Job360 Sync Module Card */}
      <MotionSection delay={0.25} className="lwd-card lwd-card-hover p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'color-mix(in srgb, #10b981 12%, var(--lwd-surface))',
                color: '#059669',
              }}
            >
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                Settings, Team Access & Job360 Sync
              </h2>
              <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                Workspace members, role permissions, and Job360 synchronization health
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {permissions?.manageJob360Api && (
              <button
                type="button"
                onClick={triggerJob360SandboxSync}
                className="px-3 py-1.5 text-xs font-bold lwd-btn-secondary inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Run Sync
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="px-3 py-1.5 text-xs font-bold lwd-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
            >
              Open Settings <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Team & RBAC Subpanel */}
          <div
            className="p-4 rounded-xl border space-y-3"
            style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
                <ShieldCheck className="w-4 h-4" style={{ color: 'var(--lwd-primary)' }} />
                Team & Role Permissions
              </span>
              <span className="text-[11px] font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
                {teamUsers.length} Members
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {Object.entries(roleBreakdown).map(([roleName, count]) => (
                <span
                  key={roleName}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full border"
                  style={{
                    backgroundColor: 'var(--lwd-surface)',
                    borderColor: 'var(--lwd-border)',
                    color: 'var(--lwd-text-secondary)',
                  }}
                >
                  {roleName}: {count}
                </span>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                Signed in as <strong style={{ color: 'var(--lwd-text)' }}>{roleKey}</strong> ({enabledCapsCount} enabled permissions)
              </p>
              {permissions?.manageUsers && (
                <button
                  type="button"
                  onClick={() => navigate('/recruiters')}
                  className="text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer hover:underline"
                  style={{ color: 'var(--lwd-primary)' }}
                >
                  Manage Recruiters <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Job360 Sync Subpanel */}
          <div
            className="p-4 rounded-xl border space-y-2.5"
            style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold" style={{ color: 'var(--lwd-text)' }}>
                Job360 Integration
              </span>
              <span
                className="text-[10px] font-bold px-2.5 py-0.5 rounded-full"
                style={{
                  backgroundColor: job360Config.connected ? 'var(--lwd-success-soft)' : 'var(--lwd-surface)',
                  color: job360Config.connected ? 'var(--lwd-success)' : 'var(--lwd-text-secondary)',
                }}
              >
                {job360Config.mode}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span style={{ color: 'var(--lwd-text-muted)' }}>Frequency:</span>{' '}
                <strong style={{ color: 'var(--lwd-text)' }}>{job360Config.syncFrequency}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--lwd-text-muted)' }}>Consent Filter:</span>{' '}
                <strong style={{ color: 'var(--lwd-text)' }}>
                  {job360Config.enforceConsent ? 'Enforced' : 'Off'}
                </strong>
              </div>
            </div>

            <p className="text-[11px] truncate" style={{ color: 'var(--lwd-text-muted)' }}>
              Last Sync ({job360Config.lastSyncAt}): {latestSyncLog?.message || 'Ready'}
            </p>
          </div>
        </div>
      </MotionSection>

      {/* Compact Cross-Workspace Hiring Totals Strip */}
      <MotionSection delay={0.3} className="lwd-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-text-muted)' }}>
            Workspace Recruitment Totals
          </span>
          <span className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
            Live synced counts across your organization
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Active / Total Jobs', value: jobs.length, icon: Briefcase, color: 'var(--lwd-primary)' },
            { label: 'Synced Candidates', value: candidates.length, icon: Users, color: '#0ea5e9' },
            { label: 'Shortlisted', value: shortlists.length, icon: BookmarkCheck, color: '#10b981' },
            { label: 'Applications', value: applications.length, icon: Send, color: '#8b5cf6' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="p-3 rounded-xl border flex items-center gap-3"
                style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
              >
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${item.color} 14%, var(--lwd-surface))`,
                    color: item.color,
                  }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-extrabold font-display tabular-nums" style={{ color: 'var(--lwd-text)' }}>
                    <AnimatedCounter value={item.value} />
                  </p>
                  <p className="text-[11px] truncate" style={{ color: 'var(--lwd-text-muted)' }}>
                    {item.label}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </MotionSection>
    </div>
  );
}
