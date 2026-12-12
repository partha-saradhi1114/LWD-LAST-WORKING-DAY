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
  AreaChart,
  Area,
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
import { DASHBOARD_ANALYTICS } from '../data/previewData';

const PIE_COLORS = ['var(--lwd-chart-1)', 'var(--lwd-chart-2)', 'var(--lwd-chart-3)', 'var(--lwd-chart-4)'];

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
  } = useWorkspace();

  const recentlyActiveCount = candidates.filter((c) => c.lastActiveMinutes <= 360).length;
  const activeJobsCount = jobs.filter((j) => j.status === 'Active').length;
  const totalApplicants = jobs.reduce((acc, j) => acc + (j.applicantsCount || 0), 0);

  const topMatches = [...candidates]
    .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0))
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div
        className="p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative overflow-hidden border"
        style={{
          background: 'var(--lwd-hero-bg)',
          color: 'var(--lwd-hero-text)',
          borderColor: 'var(--lwd-border)',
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
              Fictional Development Preview Analytics
            </span>
            <span className="text-[11px]" style={{ color: 'var(--lwd-hero-subtext)' }}>
              Last Job360 Sync: {syncLogs[0]?.timestamp || 'Today'}
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold font-display">
            Employer Hiring Command Center
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--lwd-hero-subtext)' }}>
            Real-time overview of consented Job360 talent discovery, active job pipelines, contact unlock
            credits, and notice-period readiness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/candidates')}
            className="px-4 py-2.5 text-xs font-bold rounded-xl hover:opacity-95 cursor-pointer flex items-center gap-1.5"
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
            }}
          >
            + Post New Job
          </button>
        </div>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatSparkCard
          icon={Users}
          label="Total Available Candidates"
          value={candidates.length}
          trend="+12%"
          sparkData={[4, 5, 5, 6, 7, 7, candidates.length]}
          onClick={() => navigate('/candidates')}
        />
        <StatSparkCard
          icon={Sparkles}
          label="Recently Active Talent"
          value={recentlyActiveCount}
          trend="+8%"
          accentColor="var(--lwd-secondary)"
          sparkData={[2, 3, 2, 4, 4, 5, recentlyActiveCount]}
          onClick={() => navigate('/candidates?tab=active')}
        />
        <StatSparkCard
          icon={BookmarkCheck}
          label="Shortlisted Candidates"
          value={shortlists.length}
          trend="+15%"
          accentColor="var(--lwd-success)"
          sparkData={[1, 1, 2, 2, 3, 3, shortlists.length]}
          onClick={() => navigate('/shortlists')}
        />
        <StatSparkCard
          icon={Gem}
          label="Remaining Credits"
          value={credits}
          trend="Growth Pro"
          accentColor="var(--lwd-warning)"
          sparkData={[250, 250, 249, 249, 248, 248, credits]}
          onClick={() => navigate('/plans')}
        />
      </div>

      {/* Secondary Operational Metrics Row */}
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
              className="lwd-card lwd-card-hover p-4 text-left flex items-center justify-between gap-3 cursor-pointer"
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
                className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--lwd-surface-muted)', color: 'var(--lwd-primary)' }}
              >
                <Icon className="w-4 h-4" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Analytics Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Hiring Activity & Discovery Velocity */}
        <div className="xl:col-span-2 lwd-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
                Hiring Activity & Discovery Funnel
              </h2>
              <p className="text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                Weekly profile views, shortlists, and scheduled interviews
              </p>
            </div>
            <span
              className="text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1"
              style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
            >
              <TrendingUp className="w-3.5 h-3.5" /> +24% Velocity
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DASHBOARD_ANALYTICS.hiringVelocity}>
                <defs>
                  <linearGradient id="dashViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--lwd-chart-1)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--lwd-chart-1)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="dashShortlists" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--lwd-chart-2)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--lwd-chart-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--lwd-border)" />
                <XAxis dataKey="week" stroke="var(--lwd-text-muted)" fontSize={11} />
                <YAxis stroke="var(--lwd-text-muted)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--lwd-surface-elevated)',
                    borderColor: 'var(--lwd-border)',
                    borderRadius: 12,
                    color: 'var(--lwd-text)',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="views"
                  name="Profile Views"
                  stroke="var(--lwd-chart-1)"
                  strokeWidth={2.5}
                  fill="url(#dashViews)"
                />
                <Area
                  type="monotone"
                  dataKey="shortlists"
                  name="Shortlists"
                  stroke="var(--lwd-chart-2)"
                  strokeWidth={2.5}
                  fill="url(#dashShortlists)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Notice / LWD Availability Breakdown */}
        <div className="lwd-card p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
              Candidate LWD Readiness
            </h2>
            <p className="text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
              Notice period distribution across synced Job360 pool
            </p>
          </div>

          <div className="h-48 my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={DASHBOARD_ANALYTICS.discoveryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={74}
                  paddingAngle={4}
                >
                  {DASHBOARD_ANALYTICS.discoveryBreakdown.map((entry, idx) => (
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

          <div className="space-y-1.5">
            {DASHBOARD_ANALYTICS.discoveryBreakdown.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2" style={{ color: 'var(--lwd-text-secondary)' }}>
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-bold" style={{ color: 'var(--lwd-text)' }}>
                  {item.value}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Job Performance + Matching Insights + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Job Performance Analytics */}
        <div className="lwd-card p-5">
          <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
            Job Performance Analytics
          </h2>
          <p className="text-xs mb-4" style={{ color: 'var(--lwd-text-muted)' }}>
            Applicants vs shortlisted per open role
          </p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DASHBOARD_ANALYTICS.jobPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--lwd-border)" />
                <XAxis dataKey="job" stroke="var(--lwd-text-muted)" fontSize={10} />
                <YAxis stroke="var(--lwd-text-muted)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--lwd-surface-elevated)',
                    borderColor: 'var(--lwd-border)',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="applicants" name="Applicants" fill="var(--lwd-chart-1)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="shortlisted" name="Shortlisted" fill="var(--lwd-chart-2)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Candidate Matching Insights */}
        <div className="lwd-card p-5">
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

          <div className="space-y-2.5">
            {topMatches.map((cand) => (
              <div
                key={cand.id}
                onClick={() => navigate(`/candidates/${cand.id}`)}
                className="p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer hover:opacity-90 transition"
                style={{
                  backgroundColor: 'var(--lwd-surface-muted)',
                  borderColor: 'var(--lwd-border)',
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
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
                <span
                  className="text-[11px] font-extrabold px-2 py-1 rounded-lg shrink-0"
                  style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                >
                  {cand.matchScore}% Match
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="lwd-card p-5">
          <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
            Recent Hiring Activity
          </h2>
          <p className="text-xs mb-3" style={{ color: 'var(--lwd-text-muted)' }}>
            Sync events, unlocks, and pipeline updates
          </p>

          <div className="space-y-3">
            {[
              {
                icon: CheckCircle2,
                color: 'var(--lwd-success)',
                title: 'Job360 Sandbox Pull Completed',
                sub: `${syncLogs[0]?.upserted || 8} profiles synchronized via job360CandidateId`,
                time: '12m ago',
              },
              {
                icon: Unlock,
                color: 'var(--lwd-primary)',
                title: 'Contact Unlocked — Arjun Verma',
                sub: '1 credit deducted • Duplicate-safe check passed',
                time: '2h ago',
              },
              {
                icon: BookmarkCheck,
                color: 'var(--lwd-secondary)',
                title: 'Shortlisted Ananya Rao',
                sub: 'Added to "People & Growth Roles" folder',
                time: '4h ago',
              },
              {
                icon: Clock,
                color: 'var(--lwd-warning)',
                title: 'Interview Round Scheduled',
                sub: 'Rahul Sharma • Technical Panel on Dec 14',
                time: '1d ago',
              },
            ].map((act, idx) => {
              const Icon = act.icon;
              return (
                <div
                  key={idx}
                  className="flex items-start gap-3 pb-3 border-b last:border-b-0 last:pb-0"
                  style={{ borderColor: 'var(--lwd-border)' }}
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                    style={{ backgroundColor: 'var(--lwd-surface-muted)', color: act.color }}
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
        </div>
      </div>
    </div>
  );
}
