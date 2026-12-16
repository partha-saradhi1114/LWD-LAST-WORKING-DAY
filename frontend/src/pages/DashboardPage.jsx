import { useNavigate } from 'react-router-dom';
import {
  Users,
  Sparkles,
  BookmarkCheck,
  Briefcase,
  Send,
  Eye,
  Unlock,
  Gem,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  TrendingUp,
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
import { useWorkspace } from '../context/WorkspaceContext';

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
      <line x1={x} y1={y} x2={x + width} y2={y} stroke="rgba(255,255,255,0.45)" strokeWidth={1} />
    </g>
  );
}

function Bar3DHorizontalShape({ x = 0, y = 0, width = 0, height = 0, frontColor, topColor, sideColor }) {
  if (width <= 0 || height <= 0) return null;
  const depth = Math.min(5, Math.max(3, Math.round(height * 0.4)));
  const frontPath = `M${x},${y} L${x + width},${y} L${x + width},${y + height} L${x},${y + height} Z`;
  const topPath = `M${x},${y} L${x + depth},${y - depth} L${x + width + depth},${y - depth} L${x + width},${y} Z`;
  const capPath = `M${x + width},${y} L${x + width + depth},${y - depth} L${x + width + depth},${y + height - depth} L${x + width},${y + height} Z`;

  return (
    <g>
      <path d={topPath} fill={topColor} />
      <path d={capPath} fill={sideColor} />
      <path d={frontPath} fill={frontColor} />
    </g>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    candidates,
    jobs,
    shortlists,
    applications,
    contacts,
    credits,
    profileViewsCount,
    syncLogs,
    job360Config,
  } = useWorkspace();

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
    <div className="space-y-6" style={{ perspective: '1200px' }}>
      {/* 3D Header Command Center */}
      <div
        className="p-6 lg:p-7 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 lwd-hero-orb lwd-hero-3d"
        style={{
          background: 'var(--lwd-hero-bg)',
          color: 'var(--lwd-hero-text)',
        }}
      >
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span
              className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border"
              style={{
                backgroundColor: 'var(--lwd-hero-badge-bg)',
                borderColor: 'var(--lwd-hero-badge-border)',
                color: 'var(--lwd-hero-accent)',
              }}
            >
              {job360Config.connected ? 'Job360 Live Telemetry' : 'MongoDB Live Workspace'}
            </span>
            <span className="text-[11px]" style={{ color: 'var(--lwd-hero-subtext)' }}>
              Last Job360 Sync: {syncLogs[0]?.timestamp || 'Not synced yet'}
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold font-display">
            Employer Hiring Command Center
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--lwd-hero-subtext)' }}>
            3D real-time overview of consented Job360 talent discovery, active job pipelines, contact
            unlock credits, and notice-period readiness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/candidates')}
            className="px-4 py-2.5 text-xs font-bold rounded-xl lwd-btn-3d cursor-pointer flex items-center gap-1.5"
            style={{
              backgroundColor: 'var(--lwd-hero-btn-bg)',
              color: 'var(--lwd-hero-btn-text)',
            }}
          >
            Explore Candidates <ArrowUpRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/jobs')}
            className="px-4 py-2.5 text-xs font-bold rounded-xl border hover:opacity-85 cursor-pointer"
            style={{
              borderColor: 'var(--lwd-hero-secondary-border)',
              color: 'var(--lwd-hero-secondary-text)',
              backgroundColor: 'var(--lwd-hero-badge-bg)',
            }}
          >
            + Post New Job
          </button>
        </div>
      </div>

      {/* Primary 3D KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatSparkCard
          icon={Users}
          label="Total Available Candidates"
          value={candidates.length}
          trend={candidates.length > 0 ? 'Synced' : '0 Synced'}
          sparkData={[0, 1, 2, 2, 3, 4, candidates.length]}
          onClick={() => navigate('/candidates')}
        />
        <StatSparkCard
          icon={Sparkles}
          label="Recently Active Talent"
          value={recentlyActiveCount}
          trend="Active"
          accentColor="var(--lwd-secondary)"
          sparkData={[0, 1, 1, 2, 2, 3, recentlyActiveCount]}
          onClick={() => navigate('/candidates?tab=active')}
        />
        <StatSparkCard
          icon={BookmarkCheck}
          label="Shortlisted Candidates"
          value={shortlists.length}
          trend="Saved"
          accentColor="var(--lwd-success)"
          sparkData={[0, 0, 1, 1, 2, 2, shortlists.length]}
          onClick={() => navigate('/shortlists')}
        />
        <StatSparkCard
          icon={Gem}
          label="Remaining Credits"
          value={credits}
          trend="Available"
          accentColor="var(--lwd-warning)"
          sparkData={[credits, credits, credits, credits, credits]}
          onClick={() => navigate('/plans')}
        />
      </div>

      {/* Secondary 3D Operational Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          {
            label: 'Total / Active Jobs',
            value: `${jobs.length} / ${activeJobsCount}`,
            icon: Briefcase,
            path: '/jobs',
          },
          {
            label: 'Applications Received',
            value: `${totalApplicants} (${applications.length} tracked)`,
            icon: Send,
            path: '/applications',
          },
          {
            label: 'Candidate Profile Views',
            value: profileViewsCount,
            icon: Eye,
            path: '/candidates',
          },
          {
            label: 'Contact Unlocks Used',
            value: `${contacts.length} unique`,
            icon: Unlock,
            path: '/contacts',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate(item.path)}
              className="lwd-card-3d lwd-card-3d-interactive p-4 text-left flex items-center justify-between gap-3 cursor-pointer"
            >
              <div>
                <p className="text-[11px] font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
                  {item.label}
                </p>
                <p className="text-lg font-extrabold font-display mt-0.5" style={{ color: 'var(--lwd-text)' }}>
                  {item.value}
                </p>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border lwd-icon-3d"
                style={{
                  backgroundColor: 'var(--lwd-accent-soft)',
                  borderColor: 'var(--lwd-border)',
                  color: 'var(--lwd-primary)',
                }}
              >
                <Icon className="w-4 h-4" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 3D Analytics Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Hiring Activity & Discovery Velocity (3D Bar Graph) */}
        <div className="xl:col-span-2 lwd-card-3d p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
                Hiring Activity & Discovery Funnel (3D)
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                3D profile views (left axis) vs shortlists & interviews (right axis)
              </p>
            </div>

            <span
              className="text-[11px] font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1"
              style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              {hasLiveFunnelData ? 'Live Telemetry' : 'Preview Baseline'}
            </span>
          </div>

          <div className="h-64 relative">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hiringVelocity} barGap={8} margin={{ top: 16, right: 12, left: 0, bottom: 4 }}>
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
                  shape={(props) => (
                    <Bar3DShape {...props} frontColor="#155EEF" topColor="#60A5FA" sideColor="#0B3B9E" />
                  )}
                />
                <Bar
                  yAxisId="right"
                  dataKey="shortlists"
                  name="Shortlists"
                  fill="#0EA5E9"
                  barSize={18}
                  shape={(props) => (
                    <Bar3DShape {...props} frontColor="#0EA5E9" topColor="#7DD3FC" sideColor="#0369A1" />
                  )}
                />
                <Bar
                  yAxisId="right"
                  dataKey="interviews"
                  name="Interviews"
                  fill="#10B981"
                  barSize={18}
                  shape={(props) => (
                    <Bar3DShape {...props} frontColor="#10B981" topColor="#6EE7B7" sideColor="#047857" />
                  )}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div
            className="flex flex-wrap items-center gap-4 pt-3 mt-2 border-t text-[11px]"
            style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
          >
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: '#155EEF' }} />
              Profile Views
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: '#0EA5E9' }} />
              Shortlists
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: '#10B981' }} />
              Interviews
            </span>
          </div>
        </div>

        {/* Notice / LWD Availability Breakdown (3D Donut) */}
        <div className="lwd-card-3d p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold font-display flex items-center gap-2" style={{ color: 'var(--lwd-text)' }}>
                <span
                  className="w-7 h-7 rounded-xl inline-flex items-center justify-center border lwd-icon-3d"
                  style={{
                    backgroundColor: 'var(--lwd-accent-soft)',
                    borderColor: 'var(--lwd-border)',
                    color: 'var(--lwd-primary)',
                  }}
                  title="3D Donut Chart"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2">
                    <circle cx="12" cy="12" r="8" strokeOpacity="0.28" />
                    <path d="M12 4a8 8 0 0 1 8 8" strokeLinecap="round" />
                    <path d="M19.5 15a8 8 0 0 1-11 4" strokeLinecap="round" stroke="#0EA5E9" />
                  </svg>
                </span>
                Candidate LWD Readiness (3D)
              </h2>
              {!hasLiveCandidates && (
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                >
                  Preview
                </span>
              )}
            </div>
            <p className="text-xs mt-1" style={{ color: 'var(--lwd-text-muted)' }}>
              3D notice period distribution across synced Job360 pool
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
                  {DONUT_DEPTH_OFFSETS.map((cyOffset) => (
                    <Pie
                      key={cyOffset}
                      data={discoveryBreakdown}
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
                        />
                      ))}
                    </Pie>
                  ))}
                  <Pie
                    data={discoveryBreakdown}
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
                  >
                    {discoveryBreakdown.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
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
              <span className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                {candidates.length}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-text-muted)' }}>
                Synced
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {discoveryBreakdown.map((item, idx) => (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-medium" style={{ color: 'var(--lwd-text-secondary)' }}>
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    {item.name}
                  </span>
                  <span className="font-bold font-mono-code" style={{ color: 'var(--lwd-text)' }}>
                    {item.value}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--lwd-surface-muted)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${item.value}%`, backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom 3D Grid: Job Performance + Matching Insights + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Job Performance Analytics (3D Horizontal Bars) */}
        <div className="lwd-card-3d p-5">
          <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
            Job Performance Analytics (3D)
          </h2>
          <p className="text-xs mb-4" style={{ color: 'var(--lwd-text-muted)' }}>
            Applicants vs shortlisted per open role
          </p>
          <div className="h-56 relative">
            {jobPerformance.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <p className="text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
                  No job postings yet. Create your first job opening to view 3D performance metrics.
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
                    shape={(props) => (
                      <Bar3DHorizontalShape {...props} frontColor="#155EEF" topColor="#60A5FA" sideColor="#0B3B9E" />
                    )}
                  />
                  <Bar
                    dataKey="shortlisted"
                    name="Shortlisted"
                    fill="#10B981"
                    barSize={11}
                    shape={(props) => (
                      <Bar3DHorizontalShape {...props} frontColor="#10B981" topColor="#6EE7B7" sideColor="#047857" />
                    )}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Candidate Matching Insights (3D) */}
        <div className="lwd-card-3d p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
                Top Candidate Matches
              </h2>
              <p className="text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                Ranked by skills & LWD availability
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/candidates')}
              className="text-xs font-bold hover:underline cursor-pointer"
              style={{ color: 'var(--lwd-primary)' }}
            >
              View All
            </button>
          </div>

          {topMatches.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-center px-4">
              <p className="text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
                No candidates synced yet. Connect Job360 in Settings to discover matched talent.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {topMatches.map((cand) => (
                <div
                  key={cand.id}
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
                      className="text-[11px] font-extrabold px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                    >
                      {cand.matchScore}% Match
                    </span>
                    <div className="w-14 h-1 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--lwd-border)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${cand.matchScore}%`, backgroundColor: 'var(--lwd-primary)' }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activities (3D) */}
        <div className="lwd-card-3d p-5">
          <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
            Recent Hiring Activity
          </h2>
          <p className="text-xs mb-3" style={{ color: 'var(--lwd-text-muted)' }}>
            Sync events, unlocks, and pipeline updates
          </p>

          {recentFeed.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-center px-4">
              <p className="text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
                No hiring activity recorded yet. Start by posting a job or running a Job360 sync.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentFeed.map((act, idx) => {
                const Icon = act.icon;
                return (
                  <div
                    key={idx}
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
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
