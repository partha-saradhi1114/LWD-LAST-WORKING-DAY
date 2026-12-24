import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Send,
  Clock,
  ChevronRight,
  Columns3,
  LayoutList,
  Search,
  X,
  FileText,
  Unlock,
  MessageSquarePlus,
  Eye,
  Plus,
  Download,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import EmptyState from '../components/common/EmptyState';
import ResumePreviewModal from '../components/candidates/ResumePreviewModal';
import UnlockContactModal from '../components/candidates/UnlockContactModal';
import AssignToJobModal from '../components/candidates/AssignToJobModal';

const PIPELINE_STAGES = [
  'Applied',
  'Screening',
  'Technical Interview',
  'HR Round',
  'Offer',
  'Hired',
  'Rejected',
];

const KANBAN_COLUMNS = [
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

  const {
    applications,
    candidates,
    jobs,
    updateApplicationStage,
    isContactUnlocked,
    recordProfileView,
    notify,
  } = useWorkspace();

  const [jobFilter, setJobFilter] = useState(initialJobId);
  const [stageFilter, setStageFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'kanban'

  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [resumeCandidate, setResumeCandidate] = useState(null);
  const [unlockCandidate, setUnlockCandidate] = useState(null);
  const [assignOpen, setAssignOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (jobFilter && app.jobId !== jobFilter) return false;
      if (viewMode === 'list' && stageFilter !== 'All' && app.stage !== stageFilter) return false;
      if (!q) return true;
      const cand = candidates.find((c) => c.id === app.candidateId);
      const job = jobs.find((j) => j.id === app.jobId);
      const haystack = [
        cand?.name,
        cand?.designation,
        cand?.location,
        ...(Array.isArray(cand?.skills) ? cand.skills : []),
        job?.title,
        app.recruiterNote,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [applications, candidates, jobs, jobFilter, stageFilter, viewMode, searchQuery]);

  const handleOpenProfile = (candId) => {
    recordProfileView();
    navigate(`/candidates/${candId}`);
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      notify('No applications to export for the current filters.', 'info');
      return;
    }

    const csvEscape = (val) => {
      const str = String(val ?? '').replace(/\r?\n/g, ' ');
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Candidate Name',
      'Job360 ID',
      'Job Title',
      'Stage',
      'Source',
      'Availability / LWD',
      'Expected Salary',
      'Contact Status',
      'Email',
      'Phone',
      'Recruiter Notes',
      'Applied Date',
    ];

    const rows = filtered
      .map((app) => {
        const cand = candidates.find((c) => c.id === app.candidateId);
        const job = jobs.find((j) => j.id === app.jobId);
        if (!cand || !job) return null;
        const unlocked = isContactUnlocked(cand.id);
        return [
          cand.name || '',
          cand.job360CandidateId || '',
          job.title || '',
          app.stage || '',
          app.source || '',
          cand.availability || '',
          cand.salaryDisplay || '',
          unlocked ? 'Unlocked' : 'Locked',
          unlocked ? cand.unlockedEmail || 'Unlocked' : cand.maskedEmail || 'Locked',
          unlocked ? cand.unlockedPhone || 'Unlocked' : cand.maskedPhone || 'Locked',
          app.recruiterNote || '',
          app.appliedAt || '',
        ]
          .map(csvEscape)
          .join(',');
      })
      .filter(Boolean);

    const csvContent = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lwd-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify(`Exported ${rows.length} application(s) to CSV.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
            Applications & Hiring Pipeline
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--lwd-text-muted)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search applicant, skill, or job..."
              className="pl-8 pr-7 py-2 text-xs lwd-input w-56"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--lwd-text-muted)' }}
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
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

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 text-xs font-bold rounded-xl border inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--lwd-surface)',
              borderColor: 'var(--lwd-border-strong)',
              color: 'var(--lwd-primary)',
            }}
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>

          <button
            type="button"
            onClick={() => setAssignOpen(true)}
            className="px-3.5 py-2 text-xs font-bold lwd-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Candidate
          </button>
        </div>
      </div>

      {/* Stage Filter Chips (List Mode) */}
      {viewMode === 'list' && (
        <div className="flex flex-wrap gap-1.5">
          {['All', ...PIPELINE_STAGES].map((st) => {
            const active = stageFilter === st;
            const count =
              st === 'All'
                ? applications.filter((a) => !jobFilter || a.jobId === jobFilter).length
                : applications.filter((a) => (!jobFilter || a.jobId === jobFilter) && a.stage === st).length;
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5 items-start">
          {KANBAN_COLUMNS.map((colStage) => {
            const colItems = filtered.filter((a) => a.stage === colStage);
            return (
              <div
                key={colStage}
                className="lwd-card p-3 space-y-2.5 min-h-[260px]"
                style={{ backgroundColor: 'var(--lwd-surface-muted)' }}
              >
                <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: 'var(--lwd-border)' }}>
                  <span
                    className="text-xs font-extrabold font-display truncate"
                    style={{ color: colStage === 'Rejected' ? 'var(--lwd-danger)' : 'var(--lwd-text)' }}
                  >
                    {colStage}
                  </span>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full font-mono-code shrink-0"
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
                              onClick={() => handleOpenProfile(cand.id)}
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
          description="Select another interview stage, search query, or job posting to review candidate applications."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const cand = candidates.find((c) => c.id === app.candidateId);
            const job = jobs.find((j) => j.id === app.jobId);
            if (!cand || !job) return null;
            const unlocked = isContactUnlocked(cand.id);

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
                          onClick={() => handleOpenProfile(cand.id)}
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
                        {app.applicationCode && (
                          <span
                            className="text-[10px] font-bold font-mono-code px-2 py-0.5 rounded-full border"
                            style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
                          >
                            {app.applicationCode}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--lwd-text-secondary)' }}>
                        Applied for: <strong>{job.title}</strong>
                        {job.jobCode && (
                          <span className="ml-1.5 font-mono-code text-[10px]" style={{ color: 'var(--lwd-text-muted)' }}>
                            ({job.jobCode})
                          </span>
                        )}
                      </p>
                      <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                        Applied {app.appliedAt} • {cand.availability} • {cand.salaryDisplay}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setResumeCandidate(cand)}
                      className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border inline-flex items-center gap-1 cursor-pointer"
                      style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
                    >
                      <FileText className="w-3.5 h-3.5" /> Resume
                    </button>

                    <button
                      type="button"
                      onClick={() => setUnlockCandidate(cand)}
                      className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer ${
                        unlocked ? 'border' : 'lwd-btn-primary'
                      }`}
                      style={
                        unlocked
                          ? {
                              backgroundColor: 'var(--lwd-success-soft)',
                              borderColor: 'var(--lwd-success)',
                              color: 'var(--lwd-success)',
                            }
                          : undefined
                      }
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      {unlocked ? 'View Contact' : 'Unlock'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenProfile(cand.id)}
                      className="p-1.5 rounded-lg border cursor-pointer"
                      style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-primary)' }}
                      title="View Full Profile"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    <div className="flex items-center gap-1.5">
                      <label className="text-xs font-bold" style={{ color: 'var(--lwd-text-muted)' }}>
                        Stage:
                      </label>
                      <select
                        value={app.stage}
                        onChange={(e) => updateApplicationStage(app.id, e.target.value)}
                        className="px-3 py-1.5 text-xs font-bold lwd-input"
                      >
                        {PIPELINE_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Activity Timeline & Editable Note */}
                <div
                  className="p-3.5 rounded-xl border grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs"
                  style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="font-bold" style={{ color: 'var(--lwd-text)' }}>
                        Recruiter Notes
                      </p>
                      {editingNoteId !== app.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(app.id);
                            setNoteDraft(app.recruiterNote || '');
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold hover:underline cursor-pointer"
                          style={{ color: 'var(--lwd-primary)' }}
                        >
                          <MessageSquarePlus className="w-3.5 h-3.5" /> Edit
                        </button>
                      )}
                    </div>

                    {editingNoteId === app.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Add interview feedback or next step note..."
                          className="w-full p-2 text-xs lwd-input"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="px-3 py-1 rounded-lg border cursor-pointer"
                            style={{ borderColor: 'var(--lwd-border)' }}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await updateApplicationStage(app.id, undefined, noteDraft);
                              setEditingNoteId(null);
                            }}
                            className="px-3 py-1 font-bold lwd-btn-primary cursor-pointer"
                          >
                            Save Note
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p style={{ color: 'var(--lwd-text-secondary)' }}>
                        {app.recruiterNote || 'No recruiter notes added yet.'}
                      </p>
                    )}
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

      <ResumePreviewModal
        open={Boolean(resumeCandidate)}
        onClose={() => setResumeCandidate(null)}
        candidate={resumeCandidate}
      />
      <UnlockContactModal
        open={Boolean(unlockCandidate)}
        onClose={() => setUnlockCandidate(null)}
        candidate={unlockCandidate}
      />
      <AssignToJobModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        preselectedJobId={jobFilter}
        source="Recruiter Sourced"
      />
    </div>
  );
}
