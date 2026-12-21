import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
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
  ChevronDown,
  Check,
  Search,
  Clock,
  Building2,
  X,
  Info,
  Languages,
} from 'lucide-react';
import Modal from '../components/common/Modal';
import EmptyState from '../components/common/EmptyState';
import { AnimatedCounter } from '../components/motion/MotionPrimitives';
import { LWD_EASE, LWD_SPRING_SNAPPY } from '../components/motion/motionTokens';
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
];

const PRESET_DEPARTMENT_VALUES = DEPARTMENT_OPTIONS.map((d) => d.value);

const PREFERRED_LANGUAGE_OPTIONS = [
  'English',
  'Hindi',
  'Telugu',
  'Marathi',
  'Punjabi',
  'Kannada',
  'Tamil',
  'Malayalam',
  'Bengali',
  'Gujarati',
];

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
  'Up to 90 Days',
];

const EXPERIENCE_TYPES = ['Any', 'Fresher Only', 'Experienced Only'];

const MIN_EXPERIENCE_OPTIONS = [
  '6 Months',
  '1 year',
  '2 years',
  '3 years',
  '4 years',
  '5 years',
  '6 years',
  '7 years',
  '8 years',
  '9 years',
  '10+ years',
];

const MAX_EXPERIENCE_OPTIONS = [
  '6 Months',
  '1 year',
  '2 years',
  '3 years',
  '4 years',
  '5 years',
  '6 years',
  '7 years',
  '8 years',
  '9 years',
  '10 years',
  '12 years',
  '15+ years',
];

const parseExperienceYears = (label) => {
  const s = String(label || '').trim().toLowerCase();
  if (!s || s === 'fresher') return 0;
  if (s.includes('month')) return 0.5;
  const num = parseFloat(s);
  return Number.isFinite(num) ? num : 0;
};

const DEFAULT_CANDIDATE_REQUIREMENT = {
  experienceType: '',
  minExperience: '',
  maxExperience: '',
  minMonthlySalary: '',
  maxMonthlySalary: '',
  offerBonus: '',
};

const sanitizePersonName = (raw) =>
  String(raw || '')
    .replace(/[^A-Za-z ]/g, '')
    .replace(/^\s+/, '')
    .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());

const splitFullName = (fullName) => {
  const parts = sanitizePersonName(fullName).trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] ? sanitizePersonName(parts[0]) : '',
    lastName: parts.length > 1 ? sanitizePersonName(parts.slice(1).join(' ')) : '',
  };
};

const DEFAULT_ABOUT_COMPANY = {
  companyName: '',
  contactFirstName: '',
  contactLastName: '',
  contactPersonName: '',
  phoneNumber: '',
  emailId: '',
  contactPersonProfile: '',
  organizationSize: '',
  hiringUrgency: '',
  hiringFrequency: '',
  jobAddress: '',
};

const EMPTY_JOB = {
  title: '',
  department: '',
  location: '',
  workMode: '',
  employmentType: '',
  gender: '',
  openingsCount: '',
  noticePeriod: '',
  negotiation: '',
  salaryRange: '',
  skills: [],
  preferredLanguages: [],
  status: 'Active',
  description: '',
  candidateRequirement: { ...DEFAULT_CANDIDATE_REQUIREMENT },
  jobTimings: '',
  interviewDetails: '',
  aboutCompany: { ...DEFAULT_ABOUT_COMPANY },
};

export default function JobsPage() {
  const navigate = useNavigate();
  const { jobs, saveJob, company } = useWorkspace();
  const { permissions, user } = useAuth();

  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(EMPTY_JOB);
  const [customNoticePeriod, setCustomNoticePeriod] = useState('');
  const [deptMenuOpen, setDeptMenuOpen] = useState(false);
  const [deptSearch, setDeptSearch] = useState('');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const [locationMenuOpen, setLocationMenuOpen] = useState(false);
  const [skillDraft, setSkillDraft] = useState('');
  const [deptWarning, setDeptWarning] = useState('');
  const [contactNameWarning, setContactNameWarning] = useState({ first: '', last: '' });
  const [formError, setFormError] = useState('');
  const [titleWarning, setTitleWarning] = useState('');
  const deptDropdownRef = useRef(null);
  const langDropdownRef = useRef(null);
  const locationBoxRef = useRef(null);
  const locationInputRef = useRef(null);
  const skillInputRef = useRef(null);

  useEffect(() => {
    if (!deptMenuOpen && !langMenuOpen && !locationMenuOpen) return;
    const handleOutside = (e) => {
      if (deptDropdownRef.current && !deptDropdownRef.current.contains(e.target)) {
        setDeptMenuOpen(false);
      }
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target)) {
        setLangMenuOpen(false);
      }
      if (locationBoxRef.current && !locationBoxRef.current.contains(e.target)) {
        setLocationMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [deptMenuOpen, langMenuOpen, locationMenuOpen]);

  const filtered = jobs.filter((j) => (statusFilter === 'All' ? true : j.status === statusFilter));

  const openCreate = () => {
    setFormError('');
    setTitleWarning('');
    setDeptWarning('');
    setContactNameWarning({ first: '', last: '' });
    setCustomNoticePeriod('');
    setDeptSearch('');
    setLangSearch('');
    setSkillDraft('');
    setDeptMenuOpen(false);
    setLangMenuOpen(false);
    setLocationMenuOpen(false);
    setEditingJob({
      ...EMPTY_JOB,
      skills: [],
      preferredLanguages: [],
      candidateRequirement: { ...DEFAULT_CANDIDATE_REQUIREMENT },
      aboutCompany: { ...DEFAULT_ABOUT_COMPANY },
    });
    setModalOpen(true);
  };

  const openEdit = (job) => {
    setFormError('');
    setTitleWarning('');
    setDeptWarning('');
    setContactNameWarning({ first: '', last: '' });
    setDeptSearch('');
    setLangSearch('');
    setSkillDraft('');
    setDeptMenuOpen(false);
    setLangMenuOpen(false);
    setLocationMenuOpen(false);
    const rawDept = String(job.department || 'Engineering').trim();
    const matchedPreset = PRESET_DEPARTMENT_VALUES.find((v) => v.toLowerCase() === rawDept.toLowerCase());
    const normalizedNotice =
      job.noticePeriod === 'Up to 15 Days (LWD)'
        ? 'Up to 15 Days'
        : String(job.noticePeriod || 'Up to 30 Days').trim();
    const isPresetNotice = PRESET_NOTICE_OPTIONS.includes(normalizedNotice);
    setCustomNoticePeriod(isPresetNotice ? '' : normalizedNotice);
    const normalizedSkills = Array.isArray(job.skills)
      ? job.skills
      : String(job.skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    const normalizedLanguages = Array.isArray(job.preferredLanguages)
      ? job.preferredLanguages
      : String(job.preferredLanguages || '')
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean);
    const existingReq = job.candidateRequirement || {};
    setEditingJob({
      ...job,
      department: matchedPreset || sanitizePersonName(rawDept) || 'Engineering',
      workMode: job.workMode === 'Fulltime' ? 'Onsite' : job.workMode || 'Hybrid',
      gender: job.gender || 'Any',
      openingsCount: String(job.openingsCount || 1),
      noticePeriod: isPresetNotice ? normalizedNotice : 'Others',
      negotiation: job.negotiation || 'Negotiable',
      skills: normalizedSkills,
      preferredLanguages: normalizedLanguages,
      candidateRequirement: {
        ...DEFAULT_CANDIDATE_REQUIREMENT,
        ...existingReq,
      },
      jobTimings: job.jobTimings || '',
      interviewDetails: job.interviewDetails || '',
      aboutCompany: (() => {
        const fallbackSplit = splitFullName(job.aboutCompany?.contactPersonName || user?.name || '');
        const first = sanitizePersonName(job.aboutCompany?.contactFirstName || fallbackSplit.firstName);
        const last = sanitizePersonName(job.aboutCompany?.contactLastName || fallbackSplit.lastName);
        return {
          ...DEFAULT_ABOUT_COMPANY,
          ...(job.aboutCompany || {}),
          companyName: job.aboutCompany?.companyName || company?.name || '',
          contactFirstName: first,
          contactLastName: last,
          contactPersonName: [first, last].filter(Boolean).join(' '),
          emailId: job.aboutCompany?.emailId || user?.email || '',
          jobAddress: job.aboutCompany?.jobAddress || company?.location || '',
        };
      })(),
    });
    setModalOpen(true);
  };

  const addSkillTag = (raw) => {
    const parts = String(raw || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setEditingJob((prev) => {
      const current = Array.isArray(prev.skills) ? prev.skills : [];
      const next = [...current];
      for (const part of parts) {
        if (!next.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
          next.push(part);
        }
      }
      return { ...prev, skills: next };
    });
    setSkillDraft('');
  };

  const removeSkillTag = (skillToRemove) => {
    setEditingJob((prev) => ({
      ...prev,
      skills: (Array.isArray(prev.skills) ? prev.skills : []).filter((s) => s !== skillToRemove),
    }));
  };

  const updateCandidateReq = (patch) => {
    setEditingJob((prev) => ({
      ...prev,
      candidateRequirement: {
        ...DEFAULT_CANDIDATE_REQUIREMENT,
        ...(prev.candidateRequirement || {}),
        ...patch,
      },
    }));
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

  const handleDeptSearchChange = (raw) => {
    const hadDigits = /\d/.test(raw);
    const cleaned = raw
      .replace(/\d+/g, '')
      .replace(/^\s+/, '')
      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
    setDeptSearch(cleaned);
    setDeptWarning(hadDigits ? 'Department name does not allow numbers.' : '');
  };

  const applyDepartmentValue = (val) => {
    const formatted = String(val || '')
      .replace(/\d+/g, '')
      .trim()
      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
    if (!formatted) return;
    setEditingJob((prev) => ({ ...prev, department: formatted }));
    setDeptMenuOpen(false);
    setDeptSearch('');
    setDeptWarning('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    const title = String(editingJob.title || '').trim();
    const department = String(editingJob.department || '').trim();
    const locationParts = String(editingJob.location || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const uniqueLocations = [...new Set(locationParts)];
    const location = uniqueLocations.join(', ');
    const description = String(editingJob.description || '').trim();
    const openingsNum = Number(editingJob.openingsCount);
    const req = {
      ...DEFAULT_CANDIDATE_REQUIREMENT,
      ...(editingJob.candidateRequirement || {}),
    };
    const baseSkills = Array.isArray(editingJob.skills)
      ? editingJob.skills
      : String(editingJob.skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    const draftSkills = skillDraft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedSkills = [...baseSkills];
    for (const ds of draftSkills) {
      if (!parsedSkills.some((s) => s.toLowerCase() === ds.toLowerCase())) {
        parsedSkills.push(ds);
      }
    }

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
      setFormError('Department must be at least 2 characters.');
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
    if (!editingJob.workMode) {
      setFormError('Please select a Work Mode.');
      return;
    }
    if (!editingJob.employmentType) {
      setFormError('Please select an Employment Type.');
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
    if (!editingJob.negotiation) {
      setFormError('Please select a Negotiation option.');
      return;
    }
    if (!editingJob.gender) {
      setFormError('Please select a Gender preference.');
      return;
    }
    if (!Number.isInteger(openingsNum) || openingsNum < 1 || openingsNum > 999) {
      setFormError('No. of Openings must be a whole number between 1 and 999.');
      return;
    }
    if (parsedSkills.length === 0) {
      setFormError('Please specify at least one required skill.');
      return;
    }

    const expType = String(req.experienceType || '').trim();
    if (!expType) {
      setFormError('Please select Total Experience of Candidate.');
      return;
    }
    const minExpLabel = expType === 'Any' ? 'Fresher' : String(req.minExperience || '').trim();
    const maxExpLabel = String(req.maxExperience || '').trim();
    if (expType === 'Experienced Only' && (!minExpLabel || !maxExpLabel)) {
      setFormError('Please select both Minimum and Maximum Experience for Experienced Only roles.');
      return;
    }
    if (expType !== 'Fresher Only' && minExpLabel && maxExpLabel) {
      if (parseExperienceYears(minExpLabel) > parseExperienceYears(maxExpLabel)) {
        setFormError('Minimum Experience cannot exceed Maximum Experience.');
        return;
      }
    }

    const minSalStr = String(req.minMonthlySalary || '').trim();
    const maxSalStr = String(req.maxMonthlySalary || '').trim();
    if (!minSalStr || !maxSalStr) {
      setFormError('Please enter both Minimum and Maximum Monthly in-hand salary.');
      return;
    }
    const minSalNum = Number(minSalStr);
    const maxSalNum = Number(maxSalStr);
    if (!Number.isFinite(minSalNum) || minSalNum <= 0 || !Number.isFinite(maxSalNum) || maxSalNum <= 0) {
      setFormError('Monthly in-hand salary must be valid positive numbers.');
      return;
    }
    if (minSalNum > maxSalNum) {
      setFormError('Minimum Monthly salary cannot exceed Maximum Monthly salary.');
      return;
    }
    if (!req.offerBonus) {
      setFormError('Please select Yes or No for whether you offer a bonus in addition to monthly salary.');
      return;
    }

    if (description.length < 10) {
      setFormError('Job description must be at least 10 characters.');
      return;
    }

    let derivedExperience = 'Any (Fresher & Experienced)';
    let derivedExpMin = 0;
    let derivedExpMax = 10;
    if (expType === 'Fresher Only') {
      derivedExperience = 'Fresher Only (Upto 6 months)';
      derivedExpMin = 0;
      derivedExpMax = 0;
    } else if (expType === 'Experienced Only') {
      derivedExperience = `${minExpLabel} - ${maxExpLabel}`;
      derivedExpMin = parseExperienceYears(minExpLabel);
      derivedExpMax = parseExperienceYears(maxExpLabel);
    } else if (maxExpLabel) {
      derivedExperience = `Fresher - ${maxExpLabel}`;
      derivedExpMin = 0;
      derivedExpMax = parseExperienceYears(maxExpLabel);
    }

    const contactFirst = String(editingJob.aboutCompany?.contactFirstName || '').trim();
    const contactLast = String(editingJob.aboutCompany?.contactLastName || '').trim();
    if (contactFirst && !/^[A-Z][A-Za-z ]*$/.test(contactFirst)) {
      setFormError('Contact Person First Name must start with a capital letter and contain only letters.');
      return;
    }
    if (contactLast && !/^[A-Z][A-Za-z ]*$/.test(contactLast)) {
      setFormError('Contact Person Last Name must start with a capital letter and contain only letters.');
      return;
    }

    const res = await saveJob({
      ...editingJob,
      title,
      department,
      location,
      salaryRange: String(editingJob.salaryRange || '').trim() || 'Competitive',
      noticePeriod,
      description,
      experience: derivedExperience,
      experienceMin: derivedExpMin,
      experienceMax: derivedExpMax,
      candidateRequirement: {
        experienceType: expType,
        minExperience: expType === 'Fresher Only' ? 'Fresher' : minExpLabel,
        maxExperience: expType === 'Fresher Only' ? '' : maxExpLabel,
        minMonthlySalary: minSalStr,
        maxMonthlySalary: maxSalStr,
        offerBonus: req.offerBonus,
      },
      openingsCount: openingsNum,
      skills: parsedSkills,
      preferredLanguages: Array.isArray(editingJob.preferredLanguages) ? editingJob.preferredLanguages : [],
      aboutCompany: {
        ...(editingJob.aboutCompany || {}),
        contactFirstName: contactFirst,
        contactLastName: contactLast,
        contactPersonName: [contactFirst, contactLast].filter(Boolean).join(' '),
      },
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
        </div>

        {permissions.manageJobs && (
          <motion.button
            type="button"
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={LWD_SPRING_SNAPPY}
            onClick={openCreate}
            className="px-4 py-2.5 text-xs font-bold lwd-btn-primary flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Job Posting
          </motion.button>
        )}
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Openings', val: jobs.length },
          { label: 'Active Roles', val: jobs.filter((j) => j.status === 'Active').length },
          { label: 'Total Applicants', val: jobs.reduce((acc, j) => acc + (j.applicantsCount || 0), 0) },
          { label: 'Total Job Views', val: jobs.reduce((acc, j) => acc + (j.viewsCount || 0), 0) },
        ].map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.05, ease: LWD_EASE }}
            className="lwd-card p-3.5 flex items-center justify-between"
          >
            <span className="text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
              {stat.label}
            </span>
            <span className="text-lg font-extrabold font-display tabular-nums" style={{ color: 'var(--lwd-text)' }}>
              <AnimatedCounter value={stat.val} />
            </span>
          </motion.div>
        ))}
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', 'Active', 'Paused', 'Archived'].map((st) => {
          const active = statusFilter === st;
          return (
            <motion.button
              key={st}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setStatusFilter(st)}
              className="relative px-3.5 py-1.5 text-xs font-bold rounded-full border cursor-pointer overflow-hidden"
              style={{
                backgroundColor: active ? 'transparent' : 'var(--lwd-surface)',
                borderColor: active ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                color: active ? '#fff' : 'var(--lwd-text-secondary)',
              }}
            >
              {active && (
                <motion.span
                  layoutId="lwd-jobs-status-pill"
                  transition={LWD_SPRING_SNAPPY}
                  className="absolute inset-0 rounded-full pointer-events-none"
                  style={{ backgroundColor: 'var(--lwd-primary)' }}
                />
              )}
              <span className="relative z-10">
                {st} ({st === 'All' ? jobs.length : jobs.filter((j) => j.status === st).length})
              </span>
            </motion.button>
          );
        })}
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
                {Array.isArray(job.preferredLanguages) && job.preferredLanguages.length > 0 && (
                  <p className="text-[11px] mt-2 inline-flex items-center gap-1.5" style={{ color: 'var(--lwd-text-muted)' }}>
                    <Languages className="w-3.5 h-3.5 shrink-0" />
                    <span>Languages: {job.preferredLanguages.join(', ')}</span>
                  </p>
                )}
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
        maxWidth="max-w-3xl"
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
                const selectedOpt = DEPARTMENT_OPTIONS.find(
                  (opt) => opt.value.toLowerCase() === String(editingJob.department || '').toLowerCase()
                );
                const SelectedIcon = selectedOpt?.icon || Briefcase;
                const hasDepartment = Boolean(String(editingJob.department || '').trim());
                const displayDeptLabel = selectedOpt?.label || editingJob.department || 'Select Department';
                return (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDeptSearch('');
                        setDeptWarning('');
                        setDeptMenuOpen((open) => !open);
                      }}
                      className="w-full px-3 py-2 lwd-input flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <SelectedIcon
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: hasDepartment ? 'var(--lwd-primary)' : 'var(--lwd-text-muted)' }}
                        />
                        <span
                          className="truncate"
                          style={{ color: hasDepartment ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
                        >
                          {displayDeptLabel}
                        </span>
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-text-muted)' }} />
                    </button>

                    {deptMenuOpen && (
                      <div
                        className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border shadow-xl overflow-hidden"
                        style={{
                          backgroundColor: 'var(--lwd-surface-elevated)',
                          borderColor: 'var(--lwd-border)',
                        }}
                      >
                        <div className="p-2 border-b space-y-1" style={{ borderColor: 'var(--lwd-border)' }}>
                          <div className="relative">
                            <Search
                              className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                              style={{ color: 'var(--lwd-text-muted)' }}
                            />
                            <input
                              type="text"
                              autoFocus
                              value={deptSearch}
                              onChange={(e) => handleDeptSearchChange(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  const trimmed = deptSearch.trim();
                                  if (trimmed.length >= 2) {
                                    const exact = DEPARTMENT_OPTIONS.find(
                                      (opt) => opt.label.toLowerCase() === trimmed.toLowerCase()
                                    );
                                    applyDepartmentValue(exact ? exact.value : trimmed);
                                  }
                                }
                              }}
                              onMouseDown={(e) => e.stopPropagation()}
                              placeholder="Search or type department..."
                              className="w-full pl-8 pr-2.5 py-1.5 text-xs lwd-input"
                            />
                          </div>
                          {deptWarning && (
                            <p className="text-[10px] font-semibold px-1" style={{ color: 'var(--lwd-danger)' }}>
                              {deptWarning}
                            </p>
                          )}
                        </div>
                        <div className="py-1 max-h-52 overflow-y-auto">
                          {(() => {
                            const rawTrimmed = deptSearch.trim();
                            const query = rawTrimmed.toLowerCase();
                            const filteredDepts = DEPARTMENT_OPTIONS.filter(
                              (opt) => !query || opt.label.toLowerCase().includes(query)
                            );
                            const hasExactMatch = DEPARTMENT_OPTIONS.some(
                              (opt) => opt.label.toLowerCase() === query
                            );
                            const customFormatted = rawTrimmed.replace(/^([a-z])/, (_, ch) => ch.toUpperCase());

                            return (
                              <>
                                {filteredDepts.map((opt) => {
                                  const OptIcon = opt.icon;
                                  const isSelected =
                                    String(editingJob.department || '').toLowerCase() === opt.value.toLowerCase();
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onClick={() => applyDepartmentValue(opt.value)}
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

                                {rawTrimmed.length >= 2 && !hasExactMatch && (
                                  <button
                                    type="button"
                                    onClick={() => applyDepartmentValue(customFormatted)}
                                    className="w-full px-3 py-2 text-xs flex items-center justify-between gap-2 text-left cursor-pointer border-t transition-colors"
                                    style={{
                                      borderColor: 'var(--lwd-border)',
                                      color: 'var(--lwd-primary)',
                                      backgroundColor: 'var(--lwd-surface)',
                                    }}
                                  >
                                    <span className="flex items-center gap-2 truncate font-bold">
                                      <Plus className="w-3.5 h-3.5 shrink-0" />
                                      <span className="truncate">Add "{customFormatted}"</span>
                                    </span>
                                    <span className="text-[10px] font-semibold opacity-75 shrink-0">Enter</span>
                                  </button>
                                )}

                                {filteredDepts.length === 0 && rawTrimmed.length < 2 && (
                                  <p className="px-3 py-2 text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                                    Type at least 2 letters to add custom department
                                  </p>
                                )}
                              </>
                            );
                          })()}
                        </div>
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
                    .map((area) => ({ value: area }))
                  : [];

                const cityOptions = LOCATION_SUGGESTIONS.filter(
                  (loc) => !committedLower.has(loc.toLowerCase())
                ).map((loc) => ({ value: loc }));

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
                        key={item.value}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          const nextVal = [...committed, item.value].join(', ') + ', ';
                          setEditingJob((prev) => ({ ...prev, location: nextVal }));
                          locationInputRef.current?.focus();
                        }}
                        className="w-full px-3 py-2 text-xs flex items-center gap-2 text-left cursor-pointer hover:opacity-85 transition-colors"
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

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold mb-1">Work Mode</label>
              <select
                required
                value={editingJob.workMode}
                onChange={(e) => setEditingJob({ ...editingJob, workMode: e.target.value })}
                className="w-full px-2.5 py-2 lwd-input"
                style={{ color: editingJob.workMode ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
              >
                <option value="">Select Work Mode</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Employment Type</label>
              <select
                required
                value={editingJob.employmentType}
                onChange={(e) => setEditingJob({ ...editingJob, employmentType: e.target.value })}
                className="w-full px-2.5 py-2 lwd-input"
                style={{ color: editingJob.employmentType ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
              >
                <option value="">Select Employment Type</option>
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
                <option value="Internship">Internship</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Salary Range</label>
              <input
                value={editingJob.salaryRange}
                onChange={(e) => setEditingJob({ ...editingJob, salaryRange: e.target.value })}
                placeholder="e.g. ₹10 - 16 LPA"
                className="w-full px-3 py-2 lwd-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
            <div>
              <label className="block font-bold mb-1">Notice Period</label>
              <select
                required
                value={editingJob.noticePeriod}
                onChange={(e) => setEditingJob({ ...editingJob, noticePeriod: e.target.value })}
                className="w-full px-2.5 py-2 lwd-input"
                style={{ color: editingJob.noticePeriod ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
              >
                <option value="">Select Notice Period</option>
                <option value="Immediate Joiner">Immediate Joiner</option>
                <option value="Up to 7 Days">Up to 7 Days</option>
                <option value="Up to 15 Days">Up to 15 Days</option>
                <option value="Up to 30 Days">Up to 30 Days</option>
                <option value="Up to 60 Days">Up to 60 Days</option>
                <option value="Up to 90 Days">Up to 90 Days</option>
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
                required
                value={editingJob.negotiation}
                onChange={(e) => setEditingJob({ ...editingJob, negotiation: e.target.value })}
                className="w-full px-2.5 py-2 lwd-input"
                style={{ color: editingJob.negotiation ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
              >
                <option value="">Select Negotiation</option>
                <option value="Negotiable">Negotiable</option>
                <option value="Notice Buyout Available">Notice Buyout Available</option>
                <option value="Fixed / Non-Negotiable">Fixed / Non-Negotiable</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Gender</label>
              <select
                required
                value={editingJob.gender || ''}
                onChange={(e) => setEditingJob({ ...editingJob, gender: e.target.value })}
                className="w-full px-2.5 py-2 lwd-input"
                style={{ color: editingJob.gender ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
              >
                <option value="">Select Gender</option>
                <option value="Any">Any Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">No. of Openings</label>
              <input
                type="number"
                min={1}
                max={999}
                required
                value={editingJob.openingsCount ?? ''}
                onChange={(e) => setEditingJob({ ...editingJob, openingsCount: e.target.value })}
                placeholder="e.g. 2"
                className="w-full px-3 py-2 lwd-input"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1">Required Skills</label>
            <div
              onClick={() => skillInputRef.current?.focus()}
              className="w-full px-2.5 py-2 lwd-input flex flex-wrap items-center gap-1.5 min-h-[42px] cursor-text"
            >
              {(Array.isArray(editingJob.skills) ? editingJob.skills : []).map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border"
                  style={{
                    backgroundColor: '#eff6ff',
                    color: '#1d4ed8',
                    borderColor: '#bfdbfe',
                  }}
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeSkillTag(skill);
                    }}
                    className="hover:opacity-75 cursor-pointer"
                    aria-label={`Remove ${skill}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <input
                ref={skillInputRef}
                type="text"
                value={skillDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.includes(',')) {
                    addSkillTag(val);
                  } else {
                    setSkillDraft(val);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkillTag(skillDraft);
                  } else if (e.key === 'Backspace' && !skillDraft) {
                    const list = Array.isArray(editingJob.skills) ? editingJob.skills : [];
                    if (list.length > 0) {
                      removeSkillTag(list[list.length - 1]);
                    }
                  }
                }}
                onBlur={() => {
                  if (skillDraft.trim()) addSkillTag(skillDraft);
                }}
                placeholder={
                  Array.isArray(editingJob.skills) && editingJob.skills.length > 0
                    ? 'Add skill'
                    : 'e.g. React.js, Node.js, MongoDB'
                }
                className="flex-1 min-w-[180px] bg-transparent text-xs focus:outline-none py-0.5"
                style={{ color: 'var(--lwd-text)' }}
              />
            </div>
          </div>

          {/* Preferred Languages */}
          <div className="relative" ref={langDropdownRef}>
            <label className="block font-bold mb-1">Preferred Languages</label>
            {(() => {
              const selectedLangs = Array.isArray(editingJob.preferredLanguages)
                ? editingJob.preferredLanguages
                : [];
              const toggleLanguage = (langName) => {
                const formatted = sanitizePersonName(langName).trim();
                if (!formatted) return;
                setEditingJob((prev) => {
                  const list = Array.isArray(prev.preferredLanguages) ? prev.preferredLanguages : [];
                  const exists = list.some((l) => l.toLowerCase() === formatted.toLowerCase());
                  return {
                    ...prev,
                    preferredLanguages: exists
                      ? list.filter((l) => l.toLowerCase() !== formatted.toLowerCase())
                      : [...list, formatted],
                  };
                });
              };
              const query = langSearch.trim().toLowerCase();
              const filteredLangs = PREFERRED_LANGUAGE_OPTIONS.filter(
                (l) => !query || l.toLowerCase().includes(query)
              );
              const customLang = sanitizePersonName(langSearch).trim();
              const hasExactLang = PREFERRED_LANGUAGE_OPTIONS.some(
                (l) => l.toLowerCase() === customLang.toLowerCase()
              );

              return (
                <>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setLangSearch('');
                      setLangMenuOpen((o) => !o);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setLangSearch('');
                        setLangMenuOpen((o) => !o);
                      }
                    }}
                    className="w-full px-3 py-2 lwd-input flex items-center justify-between gap-2 min-h-[38px] cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
                      {selectedLangs.length === 0 ? (
                        <span className="flex items-center gap-2 text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                          <Languages className="w-3.5 h-3.5 shrink-0" />
                          <span>Select Preferred Languages</span>
                        </span>
                      ) : (
                        selectedLangs.map((lang) => (
                          <span
                            key={lang}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                            style={{
                              backgroundColor: '#eff6ff',
                              color: '#1d4ed8',
                              borderColor: '#bfdbfe',
                            }}
                          >
                            <span>{lang}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleLanguage(lang);
                              }}
                              className="hover:opacity-75 cursor-pointer"
                              aria-label={`Remove ${lang}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-text-muted)' }} />
                  </div>

                  {langMenuOpen && (
                    <div
                      className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border shadow-xl overflow-hidden"
                      style={{
                        backgroundColor: 'var(--lwd-surface-elevated)',
                        borderColor: 'var(--lwd-border)',
                      }}
                    >
                      <div className="p-2 border-b" style={{ borderColor: 'var(--lwd-border)' }}>
                        <div className="relative">
                          <Search
                            className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            style={{ color: 'var(--lwd-text-muted)' }}
                          />
                          <input
                            type="text"
                            autoFocus
                            value={langSearch}
                            onChange={(e) => setLangSearch(sanitizePersonName(e.target.value))}
                            onMouseDown={(e) => e.stopPropagation()}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (customLang.length >= 2) {
                                  const match = PREFERRED_LANGUAGE_OPTIONS.find(
                                    (l) => l.toLowerCase() === customLang.toLowerCase()
                                  );
                                  toggleLanguage(match || customLang);
                                  setLangSearch('');
                                }
                              }
                            }}
                            placeholder="Search or add language..."
                            className="w-full pl-8 pr-2.5 py-1.5 text-xs lwd-input"
                          />
                        </div>
                      </div>

                      <div className="py-1 max-h-48 overflow-y-auto">
                        {filteredLangs.map((lang) => {
                          const checked = selectedLangs.some(
                            (l) => l.toLowerCase() === lang.toLowerCase()
                          );
                          return (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => toggleLanguage(lang)}
                              className="w-full px-3 py-2 text-xs flex items-center justify-between gap-2 text-left hover:bg-black/5 cursor-pointer"
                              style={{ color: 'var(--lwd-text)' }}
                            >
                              <span>{lang}</span>
                              {checked && <Check className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-primary)' }} />}
                            </button>
                          );
                        })}

                        {customLang.length >= 2 && !hasExactLang && (
                          <button
                            type="button"
                            onClick={() => {
                              toggleLanguage(customLang);
                              setLangSearch('');
                            }}
                            className="w-full px-3 py-2 text-xs flex items-center justify-between gap-2 text-left cursor-pointer border-t"
                            style={{
                              borderColor: 'var(--lwd-border)',
                              color: 'var(--lwd-primary)',
                              backgroundColor: 'var(--lwd-surface)',
                            }}
                          >
                            <span className="flex items-center gap-1.5 font-bold">
                              <Plus className="w-3.5 h-3.5" />
                              Add &quot;{customLang}&quot;
                            </span>
                            <span className="text-[10px] opacity-75">Enter</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Candidate Requirements Section */}
          {(() => {
            const req = {
              ...DEFAULT_CANDIDATE_REQUIREMENT,
              ...(editingJob.candidateRequirement || {}),
            };
            const expType = req.experienceType || '';
            return (
              <div
                className="pt-3.5 border-t space-y-3"
                style={{ borderColor: 'var(--lwd-border)' }}
              >
                <h4 className="text-xs font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                  Candidate Requirements
                </h4>

                <div
                  className="p-4 rounded-xl border space-y-3.5"
                  style={{ backgroundColor: 'var(--lwd-surface)', borderColor: 'var(--lwd-border)' }}
                >
                  {/* Total Experience of Candidate */}
                  <div className="space-y-2">
                    <label className="block font-bold" style={{ color: 'var(--lwd-text)' }}>
                      Total Experience of Candidate <span style={{ color: 'var(--lwd-danger)' }}>*</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {EXPERIENCE_TYPES.map((typeOpt) => {
                        const selected = expType === typeOpt;
                        return (
                          <button
                            key={typeOpt}
                            type="button"
                            onClick={() =>
                              updateCandidateReq({
                                experienceType: typeOpt,
                                minExperience:
                                  typeOpt === 'Any'
                                    ? 'Fresher'
                                    : typeOpt === 'Experienced Only'
                                      ? req.minExperience === 'Fresher'
                                        ? ''
                                        : req.minExperience
                                      : 'Fresher',
                                maxExperience: typeOpt === 'Fresher Only' ? '' : req.maxExperience,
                              })
                            }
                            className="px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition"
                            style={{
                              backgroundColor: selected ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
                              borderColor: selected ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                              color: selected ? '#ffffff' : 'var(--lwd-text-secondary)',
                            }}
                          >
                            {typeOpt}
                          </button>
                        );
                      })}
                    </div>

                    {expType && expType !== 'Experienced Only' && (
                      <div
                        className="px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center gap-2 text-white"
                        style={{ backgroundColor: 'var(--lwd-primary)' }}
                      >
                        <Info className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {expType === 'Fresher Only'
                            ? 'Only Fresher candidates upto 6 months of experience will be able to Call/Apply.'
                            : 'Both freshers and experienced candidates will be able to Call/Apply.'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Minimum & Maximum Experience Dropdowns */}
                  {expType !== 'Fresher Only' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text)' }}>
                          Minimum Experience <span style={{ color: 'var(--lwd-danger)' }}>*</span>
                        </label>
                        {expType === 'Any' ? (
                          <select
                            disabled
                            value="Fresher"
                            className="w-full px-2.5 py-2 lwd-input opacity-75 cursor-not-allowed"
                          >
                            <option value="Fresher">Fresher</option>
                          </select>
                        ) : (
                          <select
                            value={req.minExperience}
                            onChange={(e) => updateCandidateReq({ minExperience: e.target.value })}
                            className="w-full px-2.5 py-2 lwd-input"
                            style={{ color: req.minExperience ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
                          >
                            <option value="">Select Min</option>
                            {MIN_EXPERIENCE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div>
                        <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text)' }}>
                          Maximum Experience <span style={{ color: 'var(--lwd-danger)' }}>*</span>
                        </label>
                        <select
                          value={req.maxExperience}
                          onChange={(e) => updateCandidateReq({ maxExperience: e.target.value })}
                          className="w-full px-2.5 py-2 lwd-input"
                          style={{ color: req.maxExperience ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
                        >
                          <option value="">Select Max</option>
                          {MAX_EXPERIENCE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Monthly In-Hand Salary */}
                  <div>
                    <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text)' }}>
                      Monthly in-hand salary <span style={{ color: 'var(--lwd-danger)' }}>*</span>
                    </label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        required
                        value={req.minMonthlySalary}
                        onChange={(e) => updateCandidateReq({ minMonthlySalary: e.target.value })}
                        placeholder="Enter Minimum Monthly Salary"
                        className="flex-1 px-3 py-2 lwd-input"
                      />
                      <span className="text-xs font-semibold text-center px-1" style={{ color: 'var(--lwd-text-muted)' }}>
                        To
                      </span>
                      <input
                        type="number"
                        min={1}
                        required
                        value={req.maxMonthlySalary}
                        onChange={(e) => updateCandidateReq({ maxMonthlySalary: e.target.value })}
                        placeholder="Enter Maximum Monthly Salary"
                        className="flex-1 px-3 py-2 lwd-input"
                      />
                    </div>
                  </div>

                  {/* Bonus Toggle */}
                  <div>
                    <label className="block font-bold mb-1.5" style={{ color: 'var(--lwd-text)' }}>
                      Do you offer bonus in addition to monthly salary? <span style={{ color: 'var(--lwd-danger)' }}>*</span>
                    </label>
                    <div className="flex items-center gap-2">
                      {['Yes', 'No'].map((choice) => {
                        const selected = req.offerBonus === choice;
                        return (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => updateCandidateReq({ offerBonus: choice })}
                            className="px-4 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition"
                            style={{
                              backgroundColor: selected ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
                              borderColor: selected ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                              color: selected ? '#ffffff' : 'var(--lwd-text-secondary)',
                            }}
                          >
                            {choice}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          <div>
            <label className="block font-bold mb-1">Job Description</label>
            <textarea
              required
              rows={3}
              value={editingJob.description}
              onChange={(e) => setEditingJob({ ...editingJob, description: e.target.value })}
              placeholder="e.g. Describe key responsibilities, required technical expertise, and day-to-day expectations..."
              className="w-full px-3 py-2 lwd-input"
            />
          </div>

          {/* Timings Section */}
          <div
            className="pt-3.5 border-t space-y-3"
            style={{ borderColor: 'var(--lwd-border)' }}
          >
            <h4 className="text-xs font-extrabold font-display flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
              <Clock className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-secondary)' }} />
              Timings
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Job Timings</label>
                <input
                  type="text"
                  value={editingJob.jobTimings || ''}
                  onChange={(e) => setEditingJob({ ...editingJob, jobTimings: e.target.value })}
                  placeholder="9:30 AM - 6:30 PM | Monday to Saturday"
                  className="w-full px-3 py-2 lwd-input"
                />
                <p className="text-[10px] mt-1" style={{ color: 'var(--lwd-text-muted)' }}>
                  Please mention job timings clearly so candidates understand shift expectations
                </p>
              </div>
              <div>
                <label className="block font-bold mb-1">Interview Details</label>
                <input
                  type="text"
                  value={editingJob.interviewDetails || ''}
                  onChange={(e) => setEditingJob({ ...editingJob, interviewDetails: e.target.value })}
                  placeholder="11:00 AM - 4:00 PM | Monday to Saturday"
                  className="w-full px-3 py-2 lwd-input"
                />
              </div>
            </div>
          </div>

          {/* About Your Company Section */}
          <div
            className="pt-3.5 border-t space-y-3"
            style={{ borderColor: 'var(--lwd-border)' }}
          >
            <h4 className="text-xs font-extrabold font-display flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
              <Building2 className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-secondary)' }} />
              About Your Company
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1">Company Name</label>
                <input
                  type="text"
                  value={editingJob.aboutCompany?.companyName || ''}
                  onChange={(e) =>
                    setEditingJob((prev) => ({
                      ...prev,
                      aboutCompany: { ...(prev.aboutCompany || {}), companyName: e.target.value },
                    }))
                  }
                  placeholder="e.g. Acme Solutions Pvt Ltd"
                  className="w-full px-3 py-2 lwd-input"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Contact Person (First & Last Name)</label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <input
                      type="text"
                      value={editingJob.aboutCompany?.contactFirstName || ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const hadDisallowed = /[^A-Za-z ]/.test(raw);
                        const cleaned = sanitizePersonName(raw);
                        setEditingJob((prev) => ({
                          ...prev,
                          aboutCompany: {
                            ...(prev.aboutCompany || {}),
                            contactFirstName: cleaned,
                            contactPersonName: [cleaned, prev.aboutCompany?.contactLastName || '']
                              .map((s) => s.trim())
                              .filter(Boolean)
                              .join(' '),
                          },
                        }));
                        setContactNameWarning((prev) => ({
                          ...prev,
                          first: hadDisallowed
                            ? 'First Name allows only letters (no numbers or special characters).'
                            : '',
                        }));
                      }}
                      onBlur={() => setContactNameWarning((prev) => ({ ...prev, first: '' }))}
                      placeholder="First Name"
                      className="w-full px-3 py-2 lwd-input"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      value={editingJob.aboutCompany?.contactLastName || ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const hadDisallowed = /[^A-Za-z ]/.test(raw);
                        const cleaned = sanitizePersonName(raw);
                        setEditingJob((prev) => ({
                          ...prev,
                          aboutCompany: {
                            ...(prev.aboutCompany || {}),
                            contactLastName: cleaned,
                            contactPersonName: [prev.aboutCompany?.contactFirstName || '', cleaned]
                              .map((s) => s.trim())
                              .filter(Boolean)
                              .join(' '),
                          },
                        }));
                        setContactNameWarning((prev) => ({
                          ...prev,
                          last: hadDisallowed
                            ? 'Last Name allows only letters (no numbers or special characters).'
                            : '',
                        }));
                      }}
                      onBlur={() => setContactNameWarning((prev) => ({ ...prev, last: '' }))}
                      placeholder="Last Name"
                      className="w-full px-3 py-2 lwd-input"
                    />
                  </div>
                </div>
                {(contactNameWarning.first || contactNameWarning.last) && (
                  <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
                    {contactNameWarning.first || contactNameWarning.last}
                  </p>
                )}
              </div>
              <div>
                <label className="block font-bold mb-1">Phone Number</label>
                <div className="flex items-center lwd-input overflow-hidden">
                  <span
                    className="px-2.5 py-2 text-xs font-bold border-r select-none"
                    style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
                  >
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={15}
                    value={editingJob.aboutCompany?.phoneNumber || ''}
                    onChange={(e) =>
                      setEditingJob((prev) => ({
                        ...prev,
                        aboutCompany: {
                          ...(prev.aboutCompany || {}),
                          phoneNumber: e.target.value.replace(/[^\d+\s-]/g, ''),
                        },
                      }))
                    }
                    placeholder="9876543210"
                    className="w-full px-3 py-2 bg-transparent focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Email Id</label>
                <input
                  type="email"
                  value={editingJob.aboutCompany?.emailId || ''}
                  onChange={(e) =>
                    setEditingJob((prev) => ({
                      ...prev,
                      aboutCompany: { ...(prev.aboutCompany || {}), emailId: e.target.value },
                    }))
                  }
                  placeholder="hr@company.com"
                  className="w-full px-3 py-2 lwd-input"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Contact Person Profile</label>
                <select
                  value={editingJob.aboutCompany?.contactPersonProfile || ''}
                  onChange={(e) =>
                    setEditingJob((prev) => ({
                      ...prev,
                      aboutCompany: {
                        ...(prev.aboutCompany || {}),
                        contactPersonProfile: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-2.5 py-2 lwd-input"
                  style={{
                    color: editingJob.aboutCompany?.contactPersonProfile
                      ? 'var(--lwd-text)'
                      : 'var(--lwd-text-muted)',
                  }}
                >
                  <option value="">Select Profile</option>
                  <option value="HR/Recruiter">HR/Recruiter</option>
                  <option value="Founder / CEO">Founder / CEO</option>
                  <option value="Hiring Manager">Hiring Manager</option>
                  <option value="Talent Acquisition Lead">Talent Acquisition Lead</option>
                  <option value="Operations Manager">Operations Manager</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Size of Organization</label>
                <select
                  value={editingJob.aboutCompany?.organizationSize || ''}
                  onChange={(e) =>
                    setEditingJob((prev) => ({
                      ...prev,
                      aboutCompany: {
                        ...(prev.aboutCompany || {}),
                        organizationSize: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-2.5 py-2 lwd-input"
                  style={{
                    color: editingJob.aboutCompany?.organizationSize
                      ? 'var(--lwd-text)'
                      : 'var(--lwd-text-muted)',
                  }}
                >
                  <option value="">Select Organization Size</option>
                  <option value="1 - 10">1 - 10</option>
                  <option value="11 - 50">11 - 50</option>
                  <option value="51 - 200">51 - 200</option>
                  <option value="201 - 500">201 - 500</option>
                  <option value="500+">500+</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">How soon do you want to fill the position?</label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {['Immediately (1-2 weeks)', 'Can wait'].map((option) => {
                    const active = (editingJob.aboutCompany?.hiringUrgency || '') === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() =>
                          setEditingJob((prev) => ({
                            ...prev,
                            aboutCompany: { ...(prev.aboutCompany || {}), hiringUrgency: option },
                          }))
                        }
                        className="px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
                          borderColor: active ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                          color: active ? '#ffffff' : 'var(--lwd-text-secondary)',
                        }}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">How often do you need to hire?</label>
                <select
                  value={editingJob.aboutCompany?.hiringFrequency || ''}
                  onChange={(e) =>
                    setEditingJob((prev) => ({
                      ...prev,
                      aboutCompany: {
                        ...(prev.aboutCompany || {}),
                        hiringFrequency: e.target.value,
                      },
                    }))
                  }
                  className="w-full px-2.5 py-2 lwd-input"
                  style={{
                    color: editingJob.aboutCompany?.hiringFrequency
                      ? 'var(--lwd-text)'
                      : 'var(--lwd-text-muted)',
                  }}
                >
                  <option value="">Select Hiring Frequency</option>
                  <option value="Not sure">Not sure</option>
                  <option value="Every month">Every month</option>
                  <option value="Every quarter">Every quarter</option>
                  <option value="Few times a year">Few times a year</option>
                  <option value="Rarely">Rarely</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">
                Job Address{' '}
                <span className="font-normal text-[10px]" style={{ color: 'var(--lwd-text-muted)' }}>
                  (Address will be shown to registered candidates)
                </span>
              </label>
              <textarea
                rows={2}
                value={editingJob.aboutCompany?.jobAddress || ''}
                onChange={(e) =>
                  setEditingJob((prev) => ({
                    ...prev,
                    aboutCompany: { ...(prev.aboutCompany || {}), jobAddress: e.target.value },
                  }))
                }
                placeholder="e.g. Madhapur, Hyderabad"
                className="w-full px-3 py-2 lwd-input"
              />
            </div>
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
