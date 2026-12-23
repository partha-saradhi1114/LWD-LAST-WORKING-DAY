import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  Users,
  Sparkles,
  BookmarkCheck,
  Briefcase,
  Send,
  Eye,
  Unlock,
  Gem,
  Clock,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import StatSparkCard from '../components/common/StatSparkCard';
import Modal from '../components/common/Modal';
import { AnimatedCounter, MotionSection } from '../components/motion/MotionPrimitives';
import { LottieEmptyBeacon } from '../components/motion/LottieWidgets';
import { LWD_EASE, LWD_SPRING_SNAPPY, staggerContainer, staggerItem } from '../components/motion/motionTokens';
import EmployerDashboardView from '../components/dashboard/EmployerDashboardView';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { companyApi } from '../services/api';
import { DASHBOARD_ANALYTICS } from '../data/previewData';

const PIE_COLORS = ['#155EEF', '#0EA5E9', '#38BDF8', '#10B981'];
const PIE_DEPTH_COLORS = ['#0B3B9E', '#0369A1', '#0284C7', '#047857'];
const DONUT_DEPTH_OFFSETS = ['57%', '55%', '53%', '51%', '49%'];

function Bar3DShape({ x = 0, y = 0, width = 0, height = 0, frontColor, topColor, sideColor }) {
  if (height <= 0 || width <= 0) return null;
  const depth = Math.min(7, Math.max(4, Math.round(width * 0.35)));
  const frontPath = `M${x},${y} L${x + width},${y} L${x + width},${y + height} L${x},${y + height} Z`;
  const topPath = `M${x},${y} L${x + depth},${y - depth} L${x + width + depth},${y - depth} L${x + width},${y} Z`;
  const sidePath = `M${x + width},${y} L${x + width + depth},${y - depth} L${x + width + depth},${y + height - depth} L${x + width},${y + height} Z`;

  return (
    <g>
      <path d={sidePath} fill={sideColor} />
      <path d={topPath} fill={topColor} />
      <path d={frontPath} fill={frontColor} />
      <line
        x1={x}
        y1={y}
        x2={x + width}
        y2={y}
        stroke="rgba(255,255,255,0.45)"
        strokeWidth={1}
      />
    </g>
  );
}

function RecruiterDashboardView() {
  const navigate = useNavigate();
  const { user, isRecruiter } = useAuth();
  const prefersReduced = useReducedMotion();
  const [activeFunnelSeries, setActiveFunnelSeries] = useState(null);
  const [hoveredSlice, setHoveredSlice] = useState(null);
  const {
    candidates,
    jobs,
    shortlists,
    applications,
    contacts,
    credits,
    company,
    profileViewsCount,
    syncLogs,
    notify,
  } = useWorkspace();
  const [quotaModalOpen, setQuotaModalOpen] = useState(false);
  const [quotaForm, setQuotaForm] = useState({ credits: '', jobPostings: '', note: '' });
  const [sendingQuota, setSendingQuota] = useState(false);

  const recentlyActiveCount = candidates.filter((c) => c.lastActiveMinutes <= 360).length;
  const activeJobsCount = jobs.filter((j) => j.status === 'Active').length;
  const totalApplicants = jobs.reduce((acc, j) => acc + (j.applicantsCount || 0), 0);

  const topMatches = [...candidates]
    .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0))
    .slice(0, 4);

  const hasLiveFunnelData =
    profileViewsCount > 0 || shortlists.length > 0 || applications.length > 0;
  const hasLiveCandidates = candidates.length > 0;

  const totalCands = candidates.length || 1;
  const immCount = candidates.filter((c) => (c.noticePeriodDays ?? 30) <= 15).length;
  const thirtyCount = candidates.filter(
    (c) => (c.noticePeriodDays ?? 30) > 15 && (c.noticePeriodDays ?? 30) <= 30
  ).length;
  const sixtyCount = candidates.filter(
    (c) => (c.noticePeriodDays ?? 30) > 30 && (c.noticePeriodDays ?? 30) < 90
  ).length;
  const otherCount = Math.max(0, candidates.length - immCount - thirtyCount - sixtyCount);

  const discoveryBreakdown = hasLiveCandidates
    ? [
      {
        name: 'Immediate / <=15d LWD',
        value: Math.round((immCount / totalCands) * 100),
      },
      {
        name: '30 Days Notice',
        value: Math.round((thirtyCount / totalCands) * 100),
      },
      {
        name: '60+ Days Notice',
        value: Math.round((sixtyCount / totalCands) * 100),
      },
      {
        name: 'Flexible / Other',
        value: Math.round((otherCount / totalCands) * 100),
      },
    ]
    : [
      { name: 'Immediate / <=15d LWD', value: 44 },
      { name: '30 Days Notice', value: 31 },
      { name: '60+ Days Notice', value: 15 },
      { name: 'Flexible / Other', value: 10 },
    ];

  const liveInterviews = applications.filter(
    (a) => a.stage?.includes('Interview') || a.stage === 'HR Round'
  ).length;

  const hiringVelocity = hasLiveFunnelData
    ? [
      {
        week: 'W1',
        views: profileViewsCount > 0 ? Math.max(1, Math.round(profileViewsCount * 0.35)) : 0,
        shortlists: shortlists.length > 0 ? Math.max(0, Math.round(shortlists.length * 0.25)) : 0,
        interviews: liveInterviews > 0 ? Math.max(0, Math.round(liveInterviews * 0.2)) : 0,
      },
      {
        week: 'W2',
        views: profileViewsCount > 0 ? Math.max(1, Math.round(profileViewsCount * 0.48)) : 0,
        shortlists: shortlists.length > 0 ? Math.max(0, Math.round(shortlists.length * 0.4)) : 0,
        interviews: liveInterviews > 0 ? Math.max(0, Math.round(liveInterviews * 0.35)) : 0,
      },
      {
        week: 'W3',
        views: profileViewsCount > 0 ? Math.max(1, Math.round(profileViewsCount * 0.62)) : 0,
        shortlists: shortlists.length > 0 ? Math.max(0, Math.round(shortlists.length * 0.55)) : 0,
        interviews: liveInterviews > 0 ? Math.max(0, Math.round(liveInterviews * 0.5)) : 0,
      },
      {
        week: 'W4',
        views: profileViewsCount > 0 ? Math.max(1, Math.round(profileViewsCount * 0.78)) : 0,
        shortlists: shortlists.length > 0 ? Math.max(0, Math.round(shortlists.length * 0.75)) : 0,
        interviews: liveInterviews > 0 ? Math.max(0, Math.round(liveInterviews * 0.7)) : 0,
      },
      {
        week: 'W5',
        views: profileViewsCount > 0 ? Math.max(1, Math.round(profileViewsCount * 0.9)) : 0,
        shortlists: shortlists.length > 0 ? Math.max(0, Math.round(shortlists.length * 0.9)) : 0,
        interviews: liveInterviews > 0 ? Math.max(0, Math.round(liveInterviews * 0.85)) : 0,
      },
      {
        week: 'Current',
        views: profileViewsCount,
        shortlists: shortlists.length,
        interviews: liveInterviews,
      },
    ]
    : [
      { week: 'W1', views: 140, shortlists: 12, interviews: 4 },
      { week: 'W2', views: 215, shortlists: 18, interviews: 7 },
      { week: 'W3', views: 195, shortlists: 16, interviews: 9 },
      { week: 'W4', views: 290, shortlists: 26, interviews: 14 },
      { week: 'W5', views: 365, shortlists: 34, interviews: 19 },
      { week: 'W6', views: 440, shortlists: 42, interviews: 24 },
    ];

  const jobPerformance = jobs.slice(0, 5).map((j) => ({
    job: j.title.length > 16 ? `${j.title.slice(0, 15)}…` : j.title,
    applicants: j.applicantsCount || 0,
    shortlisted: j.shortlistedCount || 0,
  }));

  const recentFeed = [
    ...(syncLogs[0]
      ? [
        {
          icon: CheckCircle2,
          color: 'var(--lwd-success)',
          title: syncLogs[0].mode || 'Job360 Sync',
          sub: syncLogs[0].message,
          time: syncLogs[0].timestamp || 'Recent',
        },
      ]
      : []),
    ...(contacts[0]
      ? [
        {
          icon: Unlock,
          color: 'var(--lwd-primary)',
          title: 'Contact Unlocked',
          sub: `${contacts[0].followUpStatus} • 1 credit used`,
          time: contacts[0].unlockedAt || 'Recent',
        },
      ]
      : []),
    ...(shortlists[0]
      ? [
        {
          icon: BookmarkCheck,
          color: 'var(--lwd-secondary)',
          title: 'Candidate Shortlisted',
          sub: `Status: ${shortlists[0].status} • Added by ${shortlists[0].addedBy}`,
          time: shortlists[0].addedAt || 'Recent',
        },
      ]
      : []),
    ...(applications[0]
      ? [
        {
          icon: Clock,
          color: 'var(--lwd-warning)',
          title: 'Application Pipeline Updated',
          sub: `Stage: ${applications[0].stage}`,
          time: applications[0].appliedAt || 'Recent',
        },
      ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Recruiter Dashboard Overview Header */}
      <section className="lwd-hero-banner p-4 sm:px-6 sm:py-5">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-bold mb-2"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderColor: 'rgba(255, 255, 255, 0.2)',
                color: '#e6f9f7',
              }}
            >
              <Sparkles className="w-3 h-3" style={{ color: 'var(--aqua)' }} />
              Recruiter Command Center{company?.name ? ` • ${company.name}` : ''}
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold font-display tracking-tight leading-snug text-white">
              Welcome back,{' '}
              <span style={{ color: 'var(--aqua)' }}>{user?.name || 'Recruiter'}</span>
            </h1>
            <p className="text-xs mt-1 max-w-xl" style={{ color: 'rgba(230, 234, 252, 0.84)' }}>
              {activeJobsCount} active openings • {shortlists.length} shortlisted candidates • {applications.length} tracked applications
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { y: -1 }}
              whileTap={prefersReduced ? undefined : { scale: 0.98 }}
              onClick={() => navigate('/candidates')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border"
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                borderColor: 'rgba(255,255,255,0.24)',
                color: '#ffffff',
              }}
            >
              <Users className="w-3.5 h-3.5" />
              Browse Candidates
            </motion.button>
            {isRecruiter && (
              <motion.button
                type="button"
                whileHover={prefersReduced ? undefined : { y: -1 }}
                whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                onClick={() => setQuotaModalOpen(true)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border"
                style={{
                  backgroundColor: 'rgba(245,158,11,0.2)',
                  borderColor: 'rgba(245,158,11,0.45)',
                  color: '#FEF3C7',
                }}
              >
                <Gem className="w-3.5 h-3.5" />
                Request Credits
              </motion.button>
            )}
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { y: -1 }}
              whileTap={prefersReduced ? undefined : { scale: 0.98 }}
              onClick={() => navigate('/applications')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border"
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                borderColor: 'rgba(255,255,255,0.24)',
                color: '#ffffff',
              }}
            >
              <Send className="w-3.5 h-3.5" />
              Applications
            </motion.button>
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { y: -1 }}
              whileTap={prefersReduced ? undefined : { scale: 0.98 }}
              onClick={() => navigate('/jobs')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer lwd-btn-gradient"
            >
              <Briefcase className="w-3.5 h-3.5" />
              Job Postings
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </div>
      </section>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatSparkCard
          index={0}
          icon={Users}
          label="Total Available Candidates"
          value={candidates.length}
          trend={candidates.length > 0 ? 'Synced' : '0 Synced'}
          accentColor="#155EEF"
          sparkData={[0, 1, 2, 2, 3, 4, candidates.length]}
          onClick={() => navigate('/candidates')}
        />
        <StatSparkCard
          index={1}
          icon={Sparkles}
          label="Recently Active Talent"
          value={recentlyActiveCount}
          trend="Active"
          accentColor="#7C3AED"
          sparkData={[0, 1, 1, 2, 2, 3, recentlyActiveCount]}
          onClick={() => navigate('/candidates?tab=active')}
        />
        <StatSparkCard
          index={2}
          icon={BookmarkCheck}
          label="Shortlisted Candidates"
          value={shortlists.length}
          trend="Saved"
          accentColor="#10B981"
          sparkData={[0, 0, 1, 1, 2, 2, shortlists.length]}
          onClick={() => navigate('/shortlists')}
        />
        <StatSparkCard
          index={3}
          icon={Gem}
          label="Remaining Credits"
          value={isRecruiter ? (user?.allocatedCredits ?? 0) : credits}
          trend="Available"
          accentColor="#F59E0B"
          sparkData={isRecruiter ? [user?.allocatedCredits ?? 0] : [credits, credits, credits, credits, credits]}
          onClick={() => navigate(isRecruiter ? '/candidates' : '/plans')}
        />
      </div>

      {/* Secondary 3D Operational Metrics Row */}
      <motion.div
        variants={staggerContainer}
        initial={prefersReduced ? false : 'hidden'}
        animate="visible"
        className="grid grid-cols-2 sm:grid-cols-4 gap-4"
      >
        {[
          {
            label: 'Total / Active Jobs',
            value: `${jobs.length} / ${activeJobsCount}`,
            icon: Briefcase,
            path: '/jobs',
            accent: '#2563EB',
          },
          {
            label: 'Applications Received',
            value: `${totalApplicants} (${applications.length} tracked)`,
            icon: Send,
            path: '/applications',
            accent: '#8B5CF6',
          },
          {
            label: 'Candidate Profile Views',
            numericValue: profileViewsCount,
            icon: Eye,
            path: '/candidates',
            accent: '#0EA5E9',
          },
          {
            label: 'Contact Unlocks Used',
            value: `${contacts.length} unique`,
            icon: Unlock,
            path: isRecruiter ? '/candidates' : '/contacts',
            accent: '#10B981',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              type="button"
              variants={staggerItem}
              whileHover={prefersReduced ? undefined : { y: -3 }}
              whileTap={prefersReduced ? undefined : { scale: 0.98 }}
              transition={LWD_SPRING_SNAPPY}
              onClick={() => navigate(item.path)}
              className="lwd-card-3d lwd-card-3d-interactive relative overflow-hidden p-4 text-left flex items-center justify-between gap-3 cursor-pointer group"
              style={{
                background: `linear-gradient(145deg, color-mix(in srgb, ${item.accent} 7%, var(--lwd-surface)) 0%, var(--lwd-surface) 80%)`,
                borderColor: `color-mix(in srgb, ${item.accent} 20%, var(--lwd-border))`,
              }}
            >
              <span
                className="absolute top-0 left-0 right-0 h-[2.5px] opacity-85"
                style={{ backgroundColor: item.accent }}
              />
              <div>
                <p className="text-[11px] font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
                  {item.label}
                </p>
                <p className="text-lg font-extrabold font-display mt-0.5 tabular-nums" style={{ color: 'var(--lwd-text)' }}>
                  {item.numericValue !== undefined ? <AnimatedCounter value={item.numericValue} /> : item.value}
                </p>
              </div>
              <motion.div
                whileHover={prefersReduced ? undefined : { scale: 1.12, rotate: -6 }}
                transition={LWD_SPRING_SNAPPY}
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border lwd-icon-3d"
                style={{
                  backgroundColor: `color-mix(in srgb, ${item.accent} 14%, var(--lwd-surface))`,
                  borderColor: `color-mix(in srgb, ${item.accent} 28%, var(--lwd-border))`,
                  color: item.accent,
                }}
              >
                <Icon className="w-4 h-4" />
              </motion.div>
            </motion.button>
          );
        })}
      </motion.div>

      {/* Main Analytics Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Hiring Activity & Discovery Velocity (3D Bar Graph) */}
        <MotionSection delay={0.08} className="xl:col-span-2 lwd-card-3d p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
                Hiring Activity & Discovery Funnel
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                Weekly profile views (left axis) vs shortlists & interviews (right axis)
              </p>
            </div>

            <span
              className="text-[11px] font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1"
              style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
            >
              <TrendingUp className="w-3.5 h-3.5" /> +24% Velocity
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DASHBOARD_ANALYTICS.hiringVelocity} barGap={8} margin={{ top: 16, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--lwd-border)" />
                <XAxis dataKey="week" axisLine={false} tickLine={false} stroke="var(--lwd-text-muted)" fontSize={11} />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} stroke="var(--lwd-text-muted)" fontSize={11} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} stroke="var(--lwd-text-muted)" fontSize={11} />
                <Tooltip
                  cursor={{ fill: 'var(--lwd-surface-muted)', opacity: 0.45 }}
                  contentStyle={{
                    backgroundColor: 'var(--lwd-surface-elevated)',
                    borderColor: 'var(--lwd-border)',
                    borderRadius: 12,
                    color: 'var(--lwd-text)',
                    fontSize: 12,
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="views"
                  name="Profile Views"
                  fill="#155EEF"
                  barSize={18}
                  isAnimationActive={!prefersReduced}
                  animationDuration={750}
                  fillOpacity={activeFunnelSeries && activeFunnelSeries !== 'views' ? 0.28 : 1}
                  shape={(props) => (
                    <Bar3DShape
                      {...props}
                      frontColor="#155EEF"
                      topColor="#60A5FA"
                      sideColor="#0B3B9E"
                    />
                  )}
                />
                <Bar
                  yAxisId="right"
                  dataKey="shortlists"
                  name="Shortlists"
                  fill="#0EA5E9"
                  barSize={18}
                  isAnimationActive={!prefersReduced}
                  animationDuration={750}
                  fillOpacity={activeFunnelSeries && activeFunnelSeries !== 'shortlists' ? 0.28 : 1}
                  shape={(props) => (
                    <Bar3DShape
                      {...props}
                      frontColor="#0EA5E9"
                      topColor="#7DD3FC"
                      sideColor="#0369A1"
                    />
                  )}
                />
                <Bar
                  yAxisId="right"
                  dataKey="interviews"
                  name="Interviews"
                  fill="#10B981"
                  barSize={18}
                  isAnimationActive={!prefersReduced}
                  animationDuration={750}
                  fillOpacity={activeFunnelSeries && activeFunnelSeries !== 'interviews' ? 0.28 : 1}
                  shape={(props) => (
                    <Bar3DShape
                      {...props}
                      frontColor="#10B981"
                      topColor="#6EE7B7"
                      sideColor="#047857"
                    />
                  )}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div
            className="flex flex-wrap items-center gap-3 pt-3 mt-2 border-t text-[11px]"
            style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
          >
            {[
              { key: 'views', label: 'Profile Views', color: '#155EEF' },
              { key: 'shortlists', label: 'Shortlists', color: '#0EA5E9' },
              { key: 'interviews', label: 'Interviews', color: '#10B981' },
            ].map((series) => {
              const isSelected = activeFunnelSeries === series.key;
              return (
                <motion.button
                  key={series.key}
                  type="button"
                  whileHover={prefersReduced ? undefined : { scale: 1.04 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                  onMouseEnter={() => setActiveFunnelSeries(series.key)}
                  onMouseLeave={() => setActiveFunnelSeries(null)}
                  onClick={() =>
                    setActiveFunnelSeries((prev) => (prev === series.key ? null : series.key))
                  }
                  className="inline-flex items-center gap-1.5 font-semibold px-2 py-1 rounded-lg cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isSelected ? 'var(--lwd-surface-muted)' : 'transparent',
                    opacity: activeFunnelSeries && !isSelected ? 0.55 : 1,
                  }}
                >
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: series.color }} />
                  {series.label}
                </motion.button>
              );
            })}
          </div>
        </MotionSection>

        {/* Notice / LWD Availability Breakdown (3D Donut) */}
        <MotionSection delay={0.14} className="lwd-card-3d p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold font-display flex items-center gap-2" style={{ color: 'var(--lwd-text)' }}>
              <motion.span
                animate={prefersReduced ? undefined : { rotate: [0, 8, -4, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                className="w-7 h-7 rounded-xl inline-flex items-center justify-center border lwd-icon-3d"
                style={{
                  backgroundColor: 'var(--lwd-accent-soft)',
                  borderColor: 'var(--lwd-border)',
                  color: 'var(--lwd-primary)',
                }}
                title="Readiness Donut Chart"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2">
                  <circle cx="12" cy="12" r="8" strokeOpacity="0.28" />
                  <path d="M12 4a8 8 0 0 1 8 8" strokeLinecap="round" />
                  <path d="M19.5 15a8 8 0 0 1-11 4" strokeLinecap="round" stroke="#0EA5E9" />
                </svg>
              </motion.span>
              Candidate LWD Readiness
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--lwd-text-muted)' }}>
              Notice period distribution across synced Job360 pool
            </p>
          </div>

          <div
            className="h-48 my-1 relative"
            style={{
              perspective: '700px',
              filter: 'drop-shadow(0 14px 16px rgba(10, 30, 74, 0.22))',
            }}
          >
            <div className="w-full h-full" style={{ transform: 'rotateX(34deg)' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  {/* Multi-layer 3D extruded wall thickness per slice */}
                  {DONUT_DEPTH_OFFSETS.map((cyOffset) => (
                    <Pie
                      key={cyOffset}
                      data={DASHBOARD_ANALYTICS.discoveryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy={cyOffset}
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={5}
                      cornerRadius={8}
                      stroke="none"
                      isAnimationActive={false}
                      tooltipType="none"
                    >
                      {discoveryBreakdown.map((entry, idx) => (
                        <Cell
                          key={`${cyOffset}-${entry.name}`}
                          fill={PIE_DEPTH_COLORS[idx % PIE_DEPTH_COLORS.length]}
                          fillOpacity={hoveredSlice !== null && hoveredSlice !== idx ? 0.45 : 1}
                        />
                      ))}
                    </Pie>
                  ))}

                  {/* Bright 3D top face */}
                  <Pie
                    data={DASHBOARD_ANALYTICS.discoveryBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={5}
                    cornerRadius={8}
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth={1.5}
                    isAnimationActive={!prefersReduced}
                    animationBegin={0}
                    animationDuration={550}
                    onMouseEnter={(_, idx) => setHoveredSlice(idx)}
                    onMouseLeave={() => setHoveredSlice(null)}
                  >
                    {discoveryBreakdown.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        fillOpacity={hoveredSlice !== null && hoveredSlice !== idx ? 0.45 : 1}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--lwd-surface-elevated)',
                      borderColor: 'var(--lwd-border)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-2">
              <span className="text-2xl font-extrabold font-display tabular-nums" style={{ color: 'var(--lwd-text)' }}>
                {hoveredSlice !== null ? (
                  <AnimatedCounter value={discoveryBreakdown[hoveredSlice]?.value ?? 0} suffix="%" duration={0.45} />
                ) : (
                  <AnimatedCounter value={candidates.length} />
                )}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-text-muted)' }}>
                {hoveredSlice !== null ? discoveryBreakdown[hoveredSlice]?.name.split(' ')[0] : 'Synced'}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {discoveryBreakdown.map((item, idx) => (
              <div
                key={item.name}
                onMouseEnter={() => setHoveredSlice(idx)}
                onMouseLeave={() => setHoveredSlice(null)}
                className="space-y-1 px-1.5 py-0.5 rounded-lg transition-colors cursor-default"
                style={{
                  backgroundColor: hoveredSlice === idx ? 'var(--lwd-surface-muted)' : 'transparent',
                }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-medium" style={{ color: 'var(--lwd-text-secondary)' }}>
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    {item.name}
                  </span>
                  <span className="font-bold font-mono-code tabular-nums" style={{ color: 'var(--lwd-text)' }}>
                    {item.value}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--lwd-surface-muted)' }}>
                  <motion.div
                    initial={prefersReduced ? { width: `${item.value}%` } : { width: 0 }}
                    whileInView={{ width: `${item.value}%` }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.7, delay: idx * 0.08, ease: LWD_EASE }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </MotionSection>
      </div>

      {/* Bottom Grid: Job Performance + Matching Insights + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Job Performance Analytics (3D Horizontal Bars) */}
        <MotionSection delay={0.16} className="lwd-card-3d p-5">
          <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
            Job Performance Analytics
          </h2>
          <p className="text-xs mb-4" style={{ color: 'var(--lwd-text-muted)' }}>
            Applicants vs shortlisted per open role
          </p>
          <div className="h-56 relative">
            {jobPerformance.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2">
                <LottieEmptyBeacon size={52} />
                <p className="text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
                  No job postings yet. Create your first job opening to view performance metrics.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={jobPerformance}
                  layout="vertical"
                  margin={{ left: 6, right: 16, top: 8 }}
                  barGap={6}
                >
                  <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="var(--lwd-border)" />
                  <XAxis type="number" axisLine={false} tickLine={false} stroke="var(--lwd-text-muted)" fontSize={11} />
                  <YAxis
                    type="category"
                    dataKey="job"
                    width={92}
                    axisLine={false}
                    tickLine={false}
                    stroke="var(--lwd-text-secondary)"
                    fontSize={11}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--lwd-surface-muted)', opacity: 0.5 }}
                    contentStyle={{
                      backgroundColor: 'var(--lwd-surface-elevated)',
                      borderColor: 'var(--lwd-border)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="applicants"
                    name="Applicants"
                    fill="#155EEF"
                    barSize={11}
                    radius={[0, 6, 6, 0]}
                    isAnimationActive={!prefersReduced}
                    animationDuration={700}
                  />
                  <Bar
                    dataKey="shortlisted"
                    name="Shortlisted"
                    fill="#10B981"
                    barSize={11}
                    radius={[0, 6, 6, 0]}
                    isAnimationActive={!prefersReduced}
                    animationDuration={700}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </MotionSection>

        {/* Candidate Matching Insights (3D) */}
        <MotionSection delay={0.22} className="lwd-card-3d p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
                Top Candidate Matches
              </h2>
              <p className="text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                Ranked by skills & LWD availability
              </p>
            </div>
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { x: 2 }}
              onClick={() => navigate('/candidates')}
              className="text-xs font-bold hover:underline cursor-pointer"
              style={{ color: 'var(--lwd-primary)' }}
            >
              View All
            </motion.button>
          </div>

          {topMatches.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center px-4 gap-2">
              <LottieEmptyBeacon size={52} />
              <p className="text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
                No candidates synced yet. Connect Job360 in Settings to discover matched talent.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {topMatches.map((cand, idx) => (
                <motion.div
                  key={cand.id}
                  initial={prefersReduced ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05, ease: LWD_EASE }}
                  whileHover={prefersReduced ? undefined : { y: -2 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.99 }}
                  onClick={() => navigate(`/candidates/${cand.id}`)}
                  className="p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer lwd-card-3d-interactive"
                  style={{
                    backgroundColor: 'var(--lwd-surface-muted)',
                    borderColor: 'var(--lwd-border)',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 lwd-icon-3d"
                      style={{ backgroundColor: cand.avatarColor }}
                    >
                      {cand.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate" style={{ color: 'var(--lwd-text)' }}>
                        {cand.name}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: 'var(--lwd-text-muted)' }}>
                        {cand.designation}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className="text-[11px] font-extrabold px-2 py-0.5 rounded-full tabular-nums"
                      style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                    >
                      {cand.matchScore}% Match
                    </span>
                    <div className="w-14 h-1 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--lwd-border)' }}>
                      <motion.div
                        initial={prefersReduced ? { width: `${cand.matchScore}%` } : { width: 0 }}
                        whileInView={{ width: `${cand.matchScore}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.65, delay: idx * 0.07, ease: LWD_EASE }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: 'var(--lwd-primary)' }}
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </MotionSection>

        {/* Recent Activities (3D) */}
        <MotionSection delay={0.28} className="lwd-card-3d p-5">
          <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
            Recent Hiring Activity
          </h2>
          <p className="text-xs mb-3" style={{ color: 'var(--lwd-text-muted)' }}>
            Sync events, unlocks, and pipeline updates
          </p>

          {recentFeed.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center text-center px-4 gap-2">
              <LottieEmptyBeacon size={52} />
              <p className="text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
                No hiring activity recorded yet. Start by posting a job or running a Job360 sync.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentFeed.map((act, idx) => {
                const Icon = act.icon;
                return (
                  <motion.div
                    key={idx}
                    initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: idx * 0.05, ease: LWD_EASE }}
                    className="flex items-start gap-3 pb-3 border-b last:border-b-0 last:pb-0"
                    style={{ borderColor: 'var(--lwd-border)' }}
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border lwd-icon-3d"
                      style={{
                        backgroundColor: 'var(--lwd-surface-muted)',
                        borderColor: 'var(--lwd-border)',
                        color: act.color,
                      }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold" style={{ color: 'var(--lwd-text)' }}>
                        {act.title}
                      </p>
                      <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                        {act.sub}
                      </p>
                    </div>
                    <span className="text-[10px] shrink-0" style={{ color: 'var(--lwd-text-muted)' }}>
                      {act.time}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}
        </MotionSection>
      </div>

      <Modal open={quotaModalOpen} onClose={() => setQuotaModalOpen(false)} title="Request Credits & Job Postings">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSendingQuota(true);
            try {
              const c = Number(quotaForm.credits) || 0;
              const j = Number(quotaForm.jobPostings) || 0;
              await companyApi.requestQuota({ credits: c, jobPostings: j, note: quotaForm.note });
              notify(`Quota request (+${c} credits, +${j} job postings) sent to your Company Admin.`);
              setQuotaModalOpen(false);
              setQuotaForm({ credits: '', jobPostings: '', note: '' });
            } catch (err) {
              notify(err.response?.data?.message || 'Failed to send quota request.', 'error');
            } finally {
              setSendingQuota(false);
            }
          }}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                Credits Needed
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="e.g. 25"
                value={quotaForm.credits}
                onChange={(e) => setQuotaForm((p) => ({ ...p, credits: e.target.value.replace(/\D/g, '') }))}
                className="w-full px-3 py-2 lwd-input font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                Job Postings Needed
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="e.g. 5"
                value={quotaForm.jobPostings}
                onChange={(e) => setQuotaForm((p) => ({ ...p, jobPostings: e.target.value.replace(/\D/g, '') }))}
                className="w-full px-3 py-2 lwd-input font-semibold"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              Note for Company Admin (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Urgent hiring for React & Node.js roles"
              value={quotaForm.note}
              onChange={(e) => setQuotaForm((p) => ({ ...p, note: e.target.value }))}
              className="w-full px-3 py-2 lwd-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setQuotaModalOpen(false)}
              className="px-4 py-2 font-semibold rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--lwd-border)' }}
            >
              Cancel
            </button>
            <button type="submit" disabled={sendingQuota} className="px-4 py-2 font-bold lwd-btn-primary cursor-pointer disabled:opacity-50">
              {sendingQuota ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function DashboardPage() {
  const { isRecruiter } = useAuth();
  return isRecruiter ? <RecruiterDashboardView /> : <EmployerDashboardView />;
}
