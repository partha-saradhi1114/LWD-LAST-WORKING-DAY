import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Plus,
  MapPin,
  Users,
  Eye,
  Edit3,
  Settings,
  Palette,
  BarChart2,
  Megaphone,
  Handshake,
  Headphones,
  ShieldCheck,
  Monitor,
  MoreHorizontal,
  ChevronDown,
  Check,
} from 'lucide-react';
import Modal from '../components/common/Modal';
import EmptyState from '../components/common/EmptyState';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';

const DEPARTMENT_OPTIONS = [
  { value: 'Engineering', label: 'Engineering', icon: Settings },
  { value: 'Product Management', label: 'Product Management', icon: Palette },
  { value: 'Data Science & Analytics', label: 'Data Science & Analytics', icon: BarChart2 },
  { value: 'Marketing', label: 'Marketing', icon: Megaphone },
  { value: 'Sales', label: 'Sales', icon: Handshake },
  { value: 'Customer Success', label: 'Customer Success', icon: Headphones },
  { value: 'Human Resources', label: 'Human Resources', icon: Users },
  { value: 'Finance & Accounts', label: 'Finance & Accounts', icon: ShieldCheck },
  { value: 'IT & Operations', label: 'IT & Operations', icon: Monitor },
  { value: 'Others', label: 'Others', icon: MoreHorizontal },
];

const PRESET_DEPARTMENT_VALUES = DEPARTMENT_OPTIONS.filter((d) => d.value !== 'Others').map((d) => d.value);

const SUBLOCATIONS_BY_CITY = {
  Hyderabad: [
    'Madhapur',
    'HITEC City',
    'Gachibowli',
    'Kondapur',
    'Jubilee Hills',
    'Banjara Hills',
    'Begumpet',
    'Financial District',
    'Kukatpally',
    'Miyapur',
    'Ameerpet',
    'Secunderabad',
  ],
  Bengaluru: [
    'Whitefield',
    'Koramangala',
    'Electronic City',
    'Indiranagar',
    'HSR Layout',
    'Bellandur',
    'Marathahalli',
    'Hebbal',
    'Manyata Tech Park',
  ],
  Mumbai: ['Bandra Kurla Complex', 'Andheri East', 'Powai', 'Lower Parel', 'Navi Mumbai', 'Thane'],
  Pune: ['Hinjewadi', 'Kharadi', 'Magarpatta', 'Baner', 'Viman Nagar'],
  Chennai: ['OMR', 'Guindy', 'Tidel Park', 'Velachery'],
  'Delhi NCR': ['Connaught Place', 'Saket', 'Aerocity'],
  Noida: ['Sector 62', 'Sector 18', 'Sector 125'],
  Gurugram: ['Cyber City', 'Udyog Vihar', 'Sohna Road'],
  Kolkata: ['Salt Lake Sector V', 'New Town'],
};

const ALL_SUBLOCATION_ENTRIES = Object.entries(SUBLOCATIONS_BY_CITY).flatMap(([city, areas]) =>
  areas.map((area) => ({ value: `${city}, ${area}`, city, area }))
);

const LOCATION_SUGGESTIONS = [
  'Hyderabad',
  'Bengaluru',
  'Mumbai',
  'Pune',
  'Chennai',
  'Delhi NCR',
  'Noida',
  'Gurugram',
  'Kolkata',
  'Ahmedabad',
  'Jaipur',
  'Indore',
  'Visakhapatnam',
  'Vijayawada',
  'Coimbatore',
  'Kochi',
  'Thiruvananthapuram',
  'Chandigarh',
  'Bhubaneswar',
  'Nagpur',
  'Surat',
  'Lucknow',
  'Mysuru',
  'Mangaluru',
  'Vadodara',
  'Nashik',
  'Remote',
  'Pan India',
];

const PRESET_NOTICE_OPTIONS = [
  'Immediate Joiner',
  'Up to 7 Days',
  'Up to 15 Days',
  'Up to 30 Days',
  'Up to 60 Days',
];

const EMPTY_JOB = {
  title: '',
  department: 'Engineering',
  location: 'Hyderabad',
  workMode: 'Hybrid',
  employmentType: 'Full-time',
  experience: '2',
  noticePeriod: 'Up to 15 Days',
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
  const [customDepartment, setCustomDepartment] = useState('');
  const [customNoticePeriod, setCustomNoticePeriod] = useState('');
  const [deptMenuOpen, setDeptMenuOpen] = useState(false);
  const [locationMenuOpen, setLocationMenuOpen] = useState(false);
  const [deptWarning, setDeptWarning] = useState('');
  const [formError, setFormError] = useState('');
  const [titleWarning, setTitleWarning] = useState('');
  const deptDropdownRef = useRef(null);
  const locationBoxRef = useRef(null);
  const locationInputRef = useRef(null);

  useEffect(() => {
    if (!deptMenuOpen && !locationMenuOpen) return;
    const handleOutside = (e) => {
      if (deptDropdownRef.current && !deptDropdownRef.current.contains(e.target)) {
        setDeptMenuOpen(false);
      }
      if (locationBoxRef.current && !locationBoxRef.current.contains(e.target)) {
        setLocationMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [deptMenuOpen, locationMenuOpen]);

  const filtered = jobs.filter((j) => (statusFilter === 'All' ? true : j.status === statusFilter));

  const openCreate = () => {
    setFormError('');
    setTitleWarning('');
    setDeptWarning('');
    setCustomDepartment('');
    setCustomNoticePeriod('');
    setDeptMenuOpen(false);
    setLocationMenuOpen(false);
    setEditingJob(EMPTY_JOB);
    setModalOpen(true);
  };

  const openEdit = (job) => {
    setFormError('');
    setTitleWarning('');
    setDeptWarning('');
    setDeptMenuOpen(false);
    setLocationMenuOpen(false);
    const parsedYears =
      job.experience !== undefined && job.experience !== ''
        ? String(parseInt(job.experience, 10) || 0)
        : job.experienceMin !== undefined
          ? String(job.experienceMin)
          : '2';
    const rawDept = String(job.department || 'Engineering').trim();
    const isPreset = PRESET_DEPARTMENT_VALUES.includes(rawDept);
    setCustomDepartment(isPreset ? '' : rawDept);
    const normalizedNotice =
      job.noticePeriod === 'Up to 15 Days (LWD)'
        ? 'Up to 15 Days'
        : String(job.noticePeriod || 'Up to 30 Days').trim();
    const isPresetNotice = PRESET_NOTICE_OPTIONS.includes(normalizedNotice);
    setCustomNoticePeriod(isPresetNotice ? '' : normalizedNotice);
    setEditingJob({
      ...job,
      department: isPreset ? rawDept : 'Others',
      workMode: job.workMode === 'Onsite' ? 'Fulltime' : job.workMode || 'Hybrid',
      experience: parsedYears,
      noticePeriod: isPresetNotice ? normalizedNotice : 'Others',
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

  const handleTitleChange = (raw) => {
    const hadDisallowed = /[^A-Za-z &/|]/.test(raw);
    const cleaned = raw
      .replace(/[^A-Za-z &/|]/g, '')
      .replace(/^[\s&/|]+/, '')
      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
    setEditingJob((prev) => ({ ...prev, title: cleaned }));
    setTitleWarning(
      hadDisallowed
        ? 'Only letters, spaces, & and / (or |) are allowed. Numbers and other special characters are blocked.'
        : ''
    );
  };

  const handleCustomDepartmentChange = (raw) => {
    const hadDigits = /\d/.test(raw);
    const cleaned = raw
      .replace(/\d+/g, '')
      .replace(/^(\s*)([a-z])/, (_, ws, ch) => ws + ch.toUpperCase());
    setCustomDepartment(cleaned);
    setDeptWarning(hadDigits ? 'Custom department does not allow numbers.' : '');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    const title = String(editingJob.title || '').trim();
    const isOthers = editingJob.department === 'Others';
    const department = isOthers
      ? customDepartment.trim()
      : String(editingJob.department || '').trim();
    const locationParts = String(editingJob.location || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const uniqueLocations = [...new Set(locationParts)];
    const location = uniqueLocations.join(', ');
    const description = String(editingJob.description || '').trim();
    const expNum = Number(editingJob.experience);
    const parsedSkills = String(editingJob.skills || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (title.length < 2) {
      setFormError('Job title must be at least 2 characters.');
      return;
    }
    if (/\d/.test(title)) {
      setFormError('Job title cannot contain numbers.');
      return;
    }
    if (!/^[A-Z]/.test(title)) {
      setFormError('Job title must start with a capital letter.');
      return;
    }
    if (!/^[A-Z][A-Za-z &/|]*$/.test(title)) {
      setFormError('Job title only allows letters, spaces, & and / (or |); other special characters are not allowed.');
      return;
    }
    if (department.length < 2) {
      setFormError(
        isOthers
          ? 'Please enter a custom department name (at least 2 characters).'
          : 'Department must be at least 2 characters.'
      );
      return;
    }
    if (/\d/.test(department)) {
      setFormError('Department cannot contain numbers.');
      return;
    }
    if (!/^[A-Z]/.test(department)) {
      setFormError('Department must start with a capital letter.');
      return;
    }
    if (uniqueLocations.length === 0 || uniqueLocations.some((loc) => loc.length < 2)) {
      setFormError('Please enter one or more valid locations separated by commas (at least 2 characters each).');
      return;
    }
    const isNoticeOthers = editingJob.noticePeriod === 'Others';
    const noticePeriod = isNoticeOthers
      ? customNoticePeriod.trim()
      : String(editingJob.noticePeriod || '').trim();
    if (noticePeriod.length < 2) {
      setFormError(
        isNoticeOthers
          ? 'Please enter a custom notice period (at least 2 characters).'
          : 'Please select a valid notice period.'
      );
      return;
    }
    if (!/^[A-Z]/.test(noticePeriod)) {
      setFormError('Notice period must start with a capital letter.');
      return;
    }
    if (!Number.isFinite(expNum) || expNum < 0 || expNum > 50) {
      setFormError('Experience must be between 0 and 50 years.');
      return;
    }
    if (parsedSkills.length === 0) {
      setFormError('Please specify at least one required skill.');
      return;
    }
    if (description.length < 10) {
      setFormError('Job description must be at least 10 characters.');
      return;
    }

    const res = await saveJob({
      ...editingJob,
      title,
      department,
      location,
      noticePeriod,
      description,
      experience: String(expNum),
      skills: parsedSkills,
    });

    if (res?.ok) {
      setModalOpen(false);
    } else if (res?.message) {
      setFormError(res.message);
    }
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
          {formError && (
            <div
              className="p-2.5 rounded-lg font-semibold"
              style={{ backgroundColor: 'var(--lwd-danger-soft)', color: 'var(--lwd-danger)' }}
            >
              {formError}
            </div>
          )}
          <div>
            <label className="block font-bold mb-1">Job Title</label>
            <input
              required
              value={editingJob.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              className="w-full px-3 py-2 lwd-input"
              placeholder="e.g. Senior React & UI Engineer"
            />
            {titleWarning && (
              <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
                {titleWarning}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="relative" ref={deptDropdownRef}>
              <label className="block font-bold mb-1">Department</label>
              {(() => {
                const selectedOpt =
                  DEPARTMENT_OPTIONS.find((opt) => opt.value === editingJob.department) ||
                  DEPARTMENT_OPTIONS[0];
                const SelectedIcon = selectedOpt.icon;
                return (
                  <>
                    <button
                      type="button"
                      onClick={() => setDeptMenuOpen((open) => !open)}
                      className="w-full px-3 py-2 lwd-input flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <SelectedIcon className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-primary)' }} />
                        <span className="truncate">{selectedOpt.label}</span>
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-text-muted)' }} />
                    </button>

                    {deptMenuOpen && (
                      <div
                        className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border shadow-xl py-1 max-h-60 overflow-y-auto"
                        style={{
                          backgroundColor: 'var(--lwd-surface-elevated)',
                          borderColor: 'var(--lwd-border)',
                        }}
                      >
                        {DEPARTMENT_OPTIONS.map((opt) => {
                          const OptIcon = opt.icon;
                          const isSelected = editingJob.department === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setEditingJob((prev) => ({ ...prev, department: opt.value }));
                                setDeptMenuOpen(false);
                                if (opt.value !== 'Others') {
                                  setDeptWarning('');
                                }
                              }}
                              className="w-full px-3 py-2 text-xs flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                              style={{
                                backgroundColor: isSelected ? 'var(--lwd-primary)' : 'transparent',
                                color: isSelected ? '#ffffff' : 'var(--lwd-text)',
                              }}
                            >
                              <span className="flex items-center gap-2.5 truncate">
                                <OptIcon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate font-medium">{opt.label}</span>
                              </span>
                              {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
            <div className="relative" ref={locationBoxRef}>
              <label className="block font-bold mb-1">Location</label>
              <input
                ref={locationInputRef}
                required
                value={editingJob.location}
                onFocus={() => setLocationMenuOpen(true)}
                onChange={(e) => {
                  setEditingJob({ ...editingJob, location: e.target.value });
                  setLocationMenuOpen(true);
                }}
                placeholder="e.g. Hyderabad, Madhapur, Bengaluru"
                className="w-full px-3 py-2 lwd-input"
              />
              {locationMenuOpen && (() => {
                const rawParts = String(editingJob.location || '').split(',');
                const committed = rawParts.slice(0, -1).map((s) => s.trim()).filter(Boolean);
                const committedLower = new Set(committed.map((s) => s.toLowerCase()));
                const activeToken = rawParts[rawParts.length - 1].trim().toLowerCase();
                const lastCommitted = committed[committed.length - 1] || '';

                const matchedParentCity = Object.keys(SUBLOCATIONS_BY_CITY).find(
                  (city) => city.toLowerCase() === lastCommitted.toLowerCase()
                );

                const citySubOptions = matchedParentCity
                  ? SUBLOCATIONS_BY_CITY[matchedParentCity]
                      .filter((area) => !committedLower.has(area.toLowerCase()))
                      .map((area) => ({ value: area, hint: `${matchedParentCity} area` }))
                  : [];

                const cityOptions = LOCATION_SUGGESTIONS.filter(
                  (loc) => !committedLower.has(loc.toLowerCase())
                ).map((loc) => ({ value: loc, hint: 'City' }));

                const pairOptions = ALL_SUBLOCATION_ENTRIES.filter(
                  (entry) =>
                    !committedLower.has(entry.area.toLowerCase()) &&
                    !(
                      committedLower.has(entry.city.toLowerCase()) &&
                      committedLower.has(entry.area.toLowerCase())
                    )
                ).map((entry) => ({ value: entry.value, hint: '' }));

                const pool = [...citySubOptions, ...cityOptions, ...pairOptions];
                const deduped = [];
                const seen = new Set();
                for (const item of pool) {
                  const key = item.value.toLowerCase();
                  if (!seen.has(key)) {
                    seen.add(key);
                    deduped.push(item);
                  }
                }

                const matches = activeToken
                  ? [
                      ...deduped.filter((item) => item.value.toLowerCase().startsWith(activeToken)),
                      ...deduped.filter(
                        (item) =>
                          !item.value.toLowerCase().startsWith(activeToken) &&
                          item.value.toLowerCase().includes(activeToken)
                      ),
                    ]
                  : deduped.slice(0, 10);

                if (matches.length === 0) return null;

                return (
                  <div
                    className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border shadow-xl py-1 max-h-56 overflow-y-auto"
                    style={{
                      backgroundColor: 'var(--lwd-surface-elevated)',
                      borderColor: 'var(--lwd-border)',
                    }}
                  >
                    {matches.slice(0, 10).map((item) => (
                      <button
                        key={`${item.value}-${item.hint}`}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          const nextVal = [...committed, item.value].join(', ') + ', ';
                          setEditingJob((prev) => ({ ...prev, location: nextVal }));
                          locationInputRef.current?.focus();
                        }}
                        className="w-full px-3 py-2 text-xs flex items-center justify-between gap-2 text-left cursor-pointer hover:opacity-85 transition-colors"
                        style={{ color: 'var(--lwd-text)' }}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-primary)' }} />
                          <span className="truncate font-medium">{item.value}</span>
                        </span>
                        {item.hint && (
                          <span className="text-[10px] shrink-0" style={{ color: 'var(--lwd-text-muted)' }}>
                            {item.hint}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>

          {editingJob.department === 'Others' && (
            <div>
              <label className="block font-bold mb-1">Custom Department</label>
              <input
                required
                value={customDepartment}
                onChange={(e) => handleCustomDepartmentChange(e.target.value)}
                className="w-full px-3 py-2 lwd-input"
                placeholder="e.g. Legal & Compliance"
              />
              {deptWarning && (
                <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
                  {deptWarning}
                </p>
              )}
            </div>
          )}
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
                <option>Fulltime</option>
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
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
                <option value="Immediate Joiner">Immediate Joiner</option>
                <option value="Up to 7 Days">Up to 7 Days</option>
                <option value="Up to 15 Days">Up to 15 Days</option>
                <option value="Up to 30 Days">Up to 30 Days</option>
                <option value="Up to 60 Days">Up to 60 Days</option>
                <option value="Others">Others</option>
              </select>
              {editingJob.noticePeriod === 'Others' && (
                <textarea
                  required
                  rows={3}
                  value={customNoticePeriod}
                  onChange={(e) =>
                    setCustomNoticePeriod(
                      e.target.value.replace(/^(\s*)([a-z])/, (_, ws, ch) => ws + ch.toUpperCase())
                    )
                  }
                  className="w-full px-3 py-2 lwd-input mt-2"
                  placeholder="Enter custom notice period..."
                />
              )}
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
