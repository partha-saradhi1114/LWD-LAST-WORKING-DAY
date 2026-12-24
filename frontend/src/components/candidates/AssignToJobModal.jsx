import { useEffect, useState } from 'react';
import { Briefcase, Loader2 } from 'lucide-react';
import Modal from '../common/Modal';
import { useWorkspace } from '../../context/WorkspaceContext';

const INITIAL_STAGES = [
  'Applied',
  'Screening',
  'Technical Interview',
  'HR Round',
  'Offer',
];

export default function AssignToJobModal({
  open,
  onClose,
  preselectedCandidate = null,
  preselectedJobId = '',
  source = 'Recruiter Sourced',
}) {
  const { jobs, candidates, applications, createApplication } = useWorkspace();

  const [jobId, setJobId] = useState('');
  const [candidateId, setCandidateId] = useState('');
  const [stage, setStage] = useState('Applied');
  const [recruiterNote, setRecruiterNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const activeOrAllJobs = jobs.filter((j) => j.status !== 'Archived');
  const jobChoices = activeOrAllJobs.length > 0 ? activeOrAllJobs : jobs;

  useEffect(() => {
    if (!open) return;
    setError('');
    setStage('Applied');
    setRecruiterNote('');
    setJobId(preselectedJobId || jobChoices[0]?.id || '');
    setCandidateId(preselectedCandidate?.id || candidates[0]?.id || '');
  }, [open, preselectedCandidate, preselectedJobId]);

  const alreadyAssigned = Boolean(
    jobId &&
      candidateId &&
      applications.some(
        (a) => String(a.jobId) === String(jobId) && String(a.candidateId) === String(candidateId)
      )
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!jobId) {
      setError('Please select a job posting first (or create one in Job Postings).');
      return;
    }
    if (!candidateId) {
      setError('Please select a candidate.');
      return;
    }
    if (alreadyAssigned) {
      setError('This candidate is already in the pipeline for the selected job.');
      return;
    }

    setSaving(true);
    try {
      const res = await createApplication({
        jobId,
        candidateId,
        stage,
        source,
        recruiterNote: recruiterNote.trim(),
      });
      if (res?.ok) {
        onClose();
      } else if (res?.message) {
        setError(res.message);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        preselectedCandidate
          ? `Assign ${preselectedCandidate.name} to Job`
          : 'Add Candidate to Job Pipeline'
      }
      subtitle="Link a Job360 candidate to an active job opening and start tracking interview stages"
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        {error && (
          <div
            className="p-2.5 rounded-lg font-semibold"
            style={{ backgroundColor: 'var(--lwd-danger-soft)', color: 'var(--lwd-danger)' }}
          >
            {error}
          </div>
        )}

        <div>
          <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
            Job Posting *
          </label>
          {jobChoices.length === 0 ? (
            <p className="text-[11px] font-semibold" style={{ color: 'var(--lwd-warning)' }}>
              No job postings available. Create a job posting first in Job Postings.
            </p>
          ) : (
            <select
              required
              value={jobId}
              onChange={(e) => {
                setJobId(e.target.value);
                setError('');
              }}
              className="w-full px-3 py-2 lwd-input"
            >
              <option value="">Select Job Posting</option>
              {jobChoices.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.jobCode ? `[${j.jobCode}] ` : ''}{j.title} ({j.location})
                </option>
              ))}
            </select>
          )}
        </div>

        {!preselectedCandidate && (
          <div>
            <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              Candidate *
            </label>
            <select
              required
              value={candidateId}
              onChange={(e) => {
                setCandidateId(e.target.value);
                setError('');
              }}
              className="w-full px-3 py-2 lwd-input"
            >
              <option value="">Select Candidate</option>
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.designation} ({c.availability})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
            Initial Stage
          </label>
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className="w-full px-3 py-2 lwd-input"
          >
            {INITIAL_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
            Recruiter Note (Optional)
          </label>
          <textarea
            rows={2}
            value={recruiterNote}
            onChange={(e) => setRecruiterNote(e.target.value)}
            placeholder="e.g. Immediate LWD joiner, strong React skills..."
            className="w-full px-3 py-2 lwd-input"
          />
        </div>

        {alreadyAssigned && (
          <p className="text-[11px] font-semibold" style={{ color: 'var(--lwd-warning)' }}>
            Already in the pipeline for this job. Pick another job posting.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2 font-semibold rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--lwd-border)' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || jobChoices.length === 0 || alreadyAssigned}
            className="px-4 py-2 font-bold lwd-btn-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-55"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Briefcase className="w-3.5 h-3.5" />}
            {saving ? 'Adding...' : 'Add to Pipeline'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
