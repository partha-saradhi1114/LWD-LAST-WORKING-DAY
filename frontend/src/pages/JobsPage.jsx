import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Plus,
  MapPin,
  Users,
  Eye,
  Edit3,
} from 'lucide-react';
import Modal from '../components/common/Modal';
import EmptyState from '../components/common/EmptyState';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';

const EMPTY_JOB = {
  title: '',
  department: 'Engineering',
  location: 'Hyderabad',
  workMode: 'Hybrid',
  employmentType: 'Full-time',
  experience: '2',
  noticePeriod: 'Up to 15 Days (LWD)',
  negotiation: 'Negotiable',
  salaryRange: '₹10 - 16 LPA',
  skills: 'React.js, Node.js, MongoDB',
  status: 'Active',
  applyUrl: '',
  description: '',
};

export default function JobsPage() {
  const navigate = useNavigate();
  const { jobs, saveJob } = useWorkspace();
  const { permissions } = useAuth();

  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(EMPTY_JOB);

  const filtered = jobs.filter((j) => (statusFilter === 'All' ? true : j.status === statusFilter));

  const openCreate = () => {
    setEditingJob(EMPTY_JOB);
    setModalOpen(true);
  };

  const openEdit = (job) => {
    const parsedYears =
      job.experience !== undefined && job.experience !== ''
        ? String(parseInt(job.experience, 10) || 0)
        : job.experienceMin !== undefined
          ? String(job.experienceMin)
          : '2';
    setEditingJob({
      ...job,
      experience: parsedYears,
      noticePeriod: job.noticePeriod || 'Up to 30 Days',
      negotiation: job.negotiation || 'Negotiable',
      skills: Array.isArray(job.skills) ? job.skills.join(', ') : job.skills,
    });
    setModalOpen(true);
  };

  const stepExperience = (delta) => {
    setEditingJob((prev) => {
      const current = parseInt(prev.experience, 10);
      const base = Number.isNaN(current) ? 0 : current;
      const next = Math.max(0, Math.min(50, base + delta));
      return { ...prev, experience: String(next) };
    });
  };

  const handleSave = (e) => {
    e.preventDefault();
    saveJob({
      ...editingJob,
      skills: String(editingJob.skills)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
            Job Postings Management
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
            Publish openings synced with Job360 discovery and track applicant funnels
          </p>
        </div>

        {permissions.manageJobs && (
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2.5 text-xs font-bold lwd-btn-primary flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Job Posting
          </button>
        )}
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Openings', val: jobs.length },
          { label: 'Active Roles', val: jobs.filter((j) => j.status === 'Active').length },
          { label: 'Total Applicants', val: jobs.reduce((acc, j) => acc + (j.applicantsCount || 0), 0) },
          { label: 'Total Job Views', val: jobs.reduce((acc, j) => acc + (j.viewsCount || 0), 0) },
        ].map((stat) => (
          <div key={stat.label} className="lwd-card p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
              {stat.label}
            </span>
            <span className="text-lg font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
              {stat.val}
            </span>
          </div>
        ))}
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', 'Active', 'Paused', 'Archived'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className="px-3.5 py-1.5 text-xs font-bold rounded-full border cursor-pointer"
            style={{
              backgroundColor: statusFilter === st ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
              borderColor: statusFilter === st ? 'var(--lwd-primary)' : 'var(--lwd-border)',
              color: statusFilter === st ? '#fff' : 'var(--lwd-text-secondary)',
            }}
          >
            {st} ({st === 'All' ? jobs.length : jobs.filter((j) => j.status === st).length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job postings in this category"
          description="Create a new job opening or switch status filters to view existing postings."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((job) => (
            <div key={job.id} className="lwd-card lwd-card-hover p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          job.status === 'Active'
                            ? 'var(--lwd-success-soft)'
                            : job.status === 'Paused'
                              ? 'var(--lwd-warning-soft)'
                              : 'var(--lwd-surface-muted)',
                        color:
                          job.status === 'Active'
                            ? 'var(--lwd-success)'
                            : job.status === 'Paused'
                              ? 'var(--lwd-warning)'
                              : 'var(--lwd-text-muted)',
                      }}
                    >
                      {job.status}
                    </span>
                    <h2 className="text-lg font-extrabold font-display mt-2" style={{ color: 'var(--lwd-text)' }}>
                      {job.title}
                    </h2>
                    <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                      {job.department} • {job.employmentType} • {job.workMode}
                    </p>
                    <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                      Exp:{' '}
                      {job.experience
                        ? /^\d+$/.test(String(job.experience).trim())
                          ? `${job.experience} Years`
                          : job.experience
                        : job.experienceMin !== undefined
                          ? `${job.experienceMin} - ${job.experienceMax} Years`
                          : 'Flexible'}{' '}
                      • Notice: {job.noticePeriod || 'Up to 30 Days'} • {job.negotiation || 'Negotiable'}
                    </p>
                  </div>

                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg" style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}>
                    {job.salaryRange}
                  </span>
                </div>

                <p className="text-xs mt-3 line-clamp-2" style={{ color: 'var(--lwd-text-secondary)' }}>
                  {job.description}
                </p>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {job.skills.map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 text-[11px] font-semibold rounded-md border"
                      style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--lwd-border)' }}>
                <div className="flex items-center gap-4 text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {job.location}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--lwd-text)' }}>
                    <Users className="w-3.5 h-3.5" /> {job.applicantsCount} Applicants
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> {job.viewsCount}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigate(`/applications?jobId=${job.id}`)}
                    className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg border cursor-pointer"
                    style={{ borderColor: 'var(--lwd-border-strong)', color: 'var(--lwd-primary)' }}
                  >
                    Applicants
                  </button>
                  {permissions.manageJobs && (
                    <button
                      type="button"
                      onClick={() => openEdit(job)}
                      className="p-1.5 rounded-lg border cursor-pointer"
                      style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
                      title="Edit Job"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Job Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingJob.id ? 'Edit Job Posting' : 'Publish New Job Posting'}
        subtitle="Openings published on LWD automatically match eligible Job360 candidates"
      >
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Job Title</label>
            <input
              required
              value={editingJob.title}
              onChange={(e) => setEditingJob({ ...editingJob, title: e.target.value })}
              className="w-full px-3 py-2 lwd-input"
              placeholder="e.g. Senior React & UI Engineer"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Department</label>
              <input
                required
                value={editingJob.department}
                onChange={(e) => setEditingJob({ ...editingJob, department: e.target.value })}
                className="w-full px-3 py-2 lwd-input"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Location</label>
              <input
                required
                value={editingJob.location}
                onChange={(e) => setEditingJob({ ...editingJob, location: e.target.value })}
                className="w-full px-3 py-2 lwd-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold mb-1">Work Mode</label>
              <select
                value={editingJob.workMode}
                onChange={(e) => setEditingJob({ ...editingJob, workMode: e.target.value })}
                className="w-full px-2.5 py-2 lwd-input"
              >
                <option>Hybrid</option>
                <option>Remote</option>
                <option>Onsite</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Employment Type</label>
              <select
                value={editingJob.employmentType}
                onChange={(e) => setEditingJob({ ...editingJob, employmentType: e.target.value })}
                className="w-full px-2.5 py-2 lwd-input"
              >
                <option>Full-time</option>
                <option>Contract</option>
                <option>Internship</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Salary Range</label>
              <input
                value={editingJob.salaryRange}
                onChange={(e) => setEditingJob({ ...editingJob, salaryRange: e.target.value })}
                className="w-full px-3 py-2 lwd-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold mb-1">Experience (Years)</label>
              <div className="relative flex items-center lwd-input overflow-hidden">
                <input
                  type="number"
                  min={0}
                  max={50}
                  required
                  value={editingJob.experience}
                  onChange={(e) => setEditingJob({ ...editingJob, experience: e.target.value })}
                  placeholder="2"
                  className="w-full pl-3 pr-14 py-2 bg-transparent focus:outline-none lwd-no-spinner"
                />
                <span className="text-[11px] font-semibold mr-2 select-none" style={{ color: 'var(--lwd-text-muted)' }}>
                  yrs
                </span>
                <div
                  className="flex flex-col border-l self-stretch"
                  style={{ borderColor: 'var(--lwd-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => stepExperience(1)}
                    className="flex-1 px-2 flex items-center justify-center hover:opacity-75 cursor-pointer border-b"
                    style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-primary)' }}
                    aria-label="Increase experience"
                    title="Increase experience"
                  >
                    <svg width="9" height="6" viewBox="0 0 9 6" fill="currentColor" aria-hidden="true">
                      <path d="M4.5 0L9 6H0L4.5 0Z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => stepExperience(-1)}
                    className="flex-1 px-2 flex items-center justify-center hover:opacity-75 cursor-pointer"
                    style={{ color: 'var(--lwd-primary)' }}
                    aria-label="Decrease experience"
                    title="Decrease experience"
                  >
                    <svg width="9" height="6" viewBox="0 0 9 6" fill="currentColor" aria-hidden="true">
                      <path d="M4.5 6L0 0H9L4.5 6Z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            <div>
              <label className="block font-bold mb-1">Notice Period</label>
              <select
                value={editingJob.noticePeriod}
                onChange={(e) => setEditingJob({ ...editingJob, noticePeriod: e.target.value })}
                className="w-full px-2.5 py-2 lwd-input"
              >
                <option>Immediate Joiner</option>
                <option>Up to 15 Days (LWD)</option>
                <option>Up to 30 Days</option>
                <option>Up to 60 Days</option>
                <option>Any Notice Period</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Negotiation</label>
              <select
                value={editingJob.negotiation}
                onChange={(e) => setEditingJob({ ...editingJob, negotiation: e.target.value })}
                className="w-full px-2.5 py-2 lwd-input"
              >
                <option>Negotiable</option>
                <option>Notice Buyout Available</option>
                <option>Fixed / Non-Negotiable</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-bold mb-1">Required Skills (comma separated)</label>
            <input
              required
              value={editingJob.skills}
              onChange={(e) => setEditingJob({ ...editingJob, skills: e.target.value })}
              className="w-full px-3 py-2 lwd-input"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Apply / Career URL (Optional)</label>
            <input
              type="url"
              value={editingJob.applyUrl || ''}
              onChange={(e) => setEditingJob({ ...editingJob, applyUrl: e.target.value })}
              placeholder="https://careers.yourcompany.com/jobs/..."
              className="w-full px-3 py-2 lwd-input"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Job Description</label>
            <textarea
              required
              rows={3}
              value={editingJob.description}
              onChange={(e) => setEditingJob({ ...editingJob, description: e.target.value })}
              className="w-full px-3 py-2 lwd-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 font-semibold rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--lwd-border)' }}
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 font-bold lwd-btn-primary cursor-pointer">
              {editingJob.id ? 'Save Changes' : 'Publish Job'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
