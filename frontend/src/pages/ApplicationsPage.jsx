import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Send, Clock, ChevronRight, Columns3, LayoutList } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import EmptyState from '../components/common/EmptyState';

const PIPELINE_STAGES = [
  'Applied',
  'Screening',
  'Technical Interview',
  'HR Round',
  'Offer',
  'Hired',
  'Rejected',
];

const KANBAN_COLUMNS = ['Applied', 'Screening', 'Technical Interview', 'HR Round', 'Offer', 'Hired'];

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get('jobId') || '';

  const { applications, candidates, jobs, updateApplicationStage } = useWorkspace();
  const [jobFilter, setJobFilter] = useState(initialJobId);
  const [stageFilter, setStageFilter] = useState('All');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'kanban'

  const filtered = applications.filter((app) => {
    if (jobFilter && app.jobId !== jobFilter) return false;
    if (viewMode === 'list' && stageFilter !== 'All' && app.stage !== stageFilter) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
            Applications & Hiring Pipeline
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
            Advance Job360 candidates through interview stages and track recruiter notes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold lwd-input"
          >
            <option value="">All Job Postings</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>

          <div
            className="flex items-center rounded-xl border p-0.5"
            style={{ borderColor: 'var(--lwd-border)', backgroundColor: 'var(--lwd-surface)' }}
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
              style={{
                backgroundColor: viewMode === 'list' ? 'var(--lwd-primary)' : 'transparent',
                color: viewMode === 'list' ? '#fff' : 'var(--lwd-text-muted)',
              }}
            >
              <LayoutList className="w-3.5 h-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
              style={{
                backgroundColor: viewMode === 'kanban' ? 'var(--lwd-primary)' : 'transparent',
                color: viewMode === 'kanban' ? '#fff' : 'var(--lwd-text-muted)',
              }}
            >
              <Columns3 className="w-3.5 h-3.5" /> Board
            </button>
          </div>
        </div>
      </div>

      {/* Stage Filter Chips (List Mode) */}
      {viewMode === 'list' && (
        <div className="flex flex-wrap gap-1.5">
          {['All', ...PIPELINE_STAGES].map((st) => {
            const active = stageFilter === st;
            const count =
              st === 'All'
                ? applications.length
                : applications.filter((a) => a.stage === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className="px-3 py-1.5 text-xs font-bold rounded-full border cursor-pointer transition"
                style={{
                  backgroundColor: active ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
                  borderColor: active ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                  color: active ? '#fff' : 'var(--lwd-text-secondary)',
                }}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>
      )}

      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3 items-start">
          {KANBAN_COLUMNS.map((colStage) => {
            const colItems = filtered.filter((a) => a.stage === colStage);
            return (
              <div
                key={colStage}
                className="lwd-card p-3 space-y-2.5 min-h-[260px]"
                style={{ backgroundColor: 'var(--lwd-surface-muted)' }}
              >
                <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--lwd-border)' }}>
                  <span className="text-xs font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    {colStage}
                  </span>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full font-mono-code"
                    style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                  >
                    {colItems.length}
                  </span>
                </div>

                {colItems.length === 0 ? (
                  <p className="text-[11px] py-6 text-center" style={{ color: 'var(--lwd-text-muted)' }}>
                    No candidates
                  </p>
                ) : (
                  colItems.map((app) => {
                    const cand = candidates.find((c) => c.id === app.candidateId);
                    const job = jobs.find((j) => j.id === app.jobId);
                    if (!cand || !job) return null;

                    return (
                      <div key={app.id} className="lwd-card p-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-extrabold text-white shrink-0"
                            style={{ backgroundColor: cand.avatarColor }}
                          >
                            {cand.initials}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => navigate(`/candidates/${cand.id}`)}
                              className="text-xs font-bold truncate block hover:underline cursor-pointer"
                              style={{ color: 'var(--lwd-text)' }}
                            >
                              {cand.name}
                            </button>
                            <p className="text-[10px] truncate" style={{ color: 'var(--lwd-text-muted)' }}>
                              {job.title}
                            </p>
                          </div>
                        </div>
                        <select
                          value={app.stage}
                          onChange={(e) => updateApplicationStage(app.id, e.target.value)}
                          className="w-full px-2 py-1 text-[11px] font-semibold lwd-input"
                        >
                          {PIPELINE_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No applications match this filter"
          description="Select another interview stage or job posting to review candidate applications."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const cand = candidates.find((c) => c.id === app.candidateId);
            const job = jobs.find((j) => j.id === app.jobId);
            if (!cand || !job) return null;

            return (
              <div key={app.id} className="lwd-card lwd-card-hover p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-white shrink-0"
                      style={{ backgroundColor: cand.avatarColor }}
                    >
                      {cand.initials}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/candidates/${cand.id}`)}
                          className="text-base font-extrabold font-display hover:underline cursor-pointer"
                          style={{ color: 'var(--lwd-text)' }}
                        >
                          {cand.name}
                        </button>
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                        >
                          {app.source}
                        </span>
                      </div>
                      <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--lwd-text-secondary)' }}>
                        Applied for: <strong>{job.title}</strong>
                      </p>
                      <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                        Applied {app.appliedAt} • {cand.availability} • {cand.salaryDisplay}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <label className="text-xs font-bold" style={{ color: 'var(--lwd-text-muted)' }}>
                      Stage:
                    </label>
                    <select
                      value={app.stage}
                      onChange={(e) => updateApplicationStage(app.id, e.target.value)}
                      className="px-3 py-2 text-xs font-bold lwd-input"
                    >
                      {PIPELINE_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Activity Timeline & Note */}
                <div
                  className="p-3.5 rounded-xl border grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs"
                  style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
                >
                  <div>
                    <p className="font-bold mb-1" style={{ color: 'var(--lwd-text)' }}>
                      Recruiter Notes
                    </p>
                    <p style={{ color: 'var(--lwd-text-secondary)' }}>{app.recruiterNote}</p>
                  </div>

                  <div>
                    <p className="font-bold mb-1.5 flex items-center gap-1" style={{ color: 'var(--lwd-text)' }}>
                      <Clock className="w-3.5 h-3.5" /> Stage History
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {app.timeline.map((step, i) => (
                        <span key={i} className="inline-flex items-center gap-1 text-[11px]" style={{ color: 'var(--lwd-text-secondary)' }}>
                          <span className="font-semibold">{step.label}</span>
                          <span style={{ color: 'var(--lwd-text-muted)' }}>({step.date})</span>
                          {i < app.timeline.length - 1 && <ChevronRight className="w-3 h-3" />}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
