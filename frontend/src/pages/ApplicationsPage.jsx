import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Send, Clock, ChevronRight } from 'lucide-react';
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

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get('jobId') || '';

  const { applications, candidates, jobs, updateApplicationStage } = useWorkspace();
  const [jobFilter, setJobFilter] = useState(initialJobId);
  const [stageFilter, setStageFilter] = useState('All');

  const filtered = applications.filter((app) => {
    if (jobFilter && app.jobId !== jobFilter) return false;
    if (stageFilter !== 'All' && app.stage !== stageFilter) return false;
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
      </div>

      {/* Stage Filter Chips */}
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
              className="px-3 py-1.5 text-xs font-bold rounded-full border cursor-pointer"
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

      {filtered.length === 0 ? (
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
              <div key={app.id} className="lwd-card p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-white shrink-0"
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
