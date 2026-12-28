import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  Star,
  GraduationCap,
  Sparkles,
  HelpCircle,
  EyeOff,
  Loader2,
  Factory,
  Layers,
  Calendar,
  ArrowLeft,
  Pause,
  Play,
  Copy,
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

const ROLE_CATEGORIES_BY_DEPARTMENT = {
  Engineering: [
    'Software Development',
    'Frontend / UI Engineering',
    'Backend & APIs',
    'Full Stack Engineering',
    'QA & Automation Testing',
    'DevOps & Cloud',
    'Mobile App Development',
  ],
  'Product Management': ['Product Management', 'Technical Product Management', 'Product Operations'],
  'Data Science & Analytics': ['Data Science & ML', 'Data Engineering', 'Business Intelligence & Analytics'],
  Marketing: ['Digital & Performance Marketing', 'Brand & Content Marketing', 'Product Marketing'],
  Sales: ['B2B / Enterprise Sales', 'Inside Sales / SDR', 'Account Management'],
  'Customer Success': ['Customer Success', 'Technical Support', 'Onboarding & Implementation'],
  'Human Resources': ['Talent Acquisition / Recruitment', 'HR Operations & People Partner', 'Payroll & Compliance'],
  'Finance & Accounts': ['Accounting & Taxation', 'FP&A / Corporate Finance', 'Audit & Compliance'],
  'IT & Operations': ['IT Infrastructure & Security', 'Business Operations', 'Program Management'],
};

const INDUSTRY_OPTIONS = [
  'IT Services & Consulting',
  'SaaS / Software Product',
  'FinTech / Banking & Financial Services',
  'E-Commerce & Retail',
  'Healthcare & Life Sciences',
  'EdTech / Education',
  'Telecom & Networking',
  'Manufacturing & Automotive',
  'Consulting & Professional Services',
  'Media & Entertainment',
  'Other',
];

const UG_QUALIFICATION_OPTIONS = [
  'Any Graduate',
  'B.Tech / B.E.',
  'BCA',
  'B.Sc',
  'B.Com',
  'BBA',
  'BA',
  'Diploma',
  '12th Pass / Equivalent',
];

const PG_QUALIFICATION_OPTIONS = [
  'Not Required',
  'Any Postgraduate',
  'M.Tech / M.E.',
  'MCA',
  'MBA / PGDM',
  'M.Sc',
  'M.Com',
  'Doctorate / Ph.D.',
];

const PERK_OPTIONS = [
  '5-Day Working',
  'Health Insurance',
  'WFH Allowance',
  'Joining Bonus',
  'Relocation Assistance',
  'PF & Gratuity',
  'Flexible Hours',
  'Cab / Meals',
];

const SCREENING_SUGGESTIONS = [
  'Please confirm your official Last Working Day (LWD)?',
  'Are you holding any other offer currently?',
  'What is your current & expected CTC?',
  'Are you comfortable working from the specified job location?',
];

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

const DEFAULT_EDUCATION = {
  ug: '',
  pg: '',
  specialization: '',
};

const EMPTY_JOB = {
  title: '',
  department: '',
  roleCategory: '',
  industry: '',
  location: '',
  workMode: '',
  employmentType: '',
  gender: '',
  openingsCount: '',
  noticePeriod: '',
  negotiation: '',
  salaryRange: '',
  hideSalary: false,
  skills: [],
  mustHaveSkills: [],
  preferredLanguages: [],
  education: { ...DEFAULT_EDUCATION },
  perks: [],
  screeningQuestions: [],
  status: 'Active',
  description: '',
  candidateRequirement: { ...DEFAULT_CANDIDATE_REQUIREMENT },
  jobTimings: '',
  interviewMode: '',
  interviewDetails: '',
  applicationDeadline: '',
  aboutCompany: { ...DEFAULT_ABOUT_COMPANY },
};

export default function JobsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { jobs, saveJob, company } = useWorkspace();
  const { permissions, user } = useAuth();

  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [togglingStatusId, setTogglingStatusId] = useState(null);
  const [copiedJobCode, setCopiedJobCode] = useState('');
  const [editingJob, setEditingJob] = useState(EMPTY_JOB);
  const [customNoticePeriod, setCustomNoticePeriod] = useState('');
  const [deptMenuOpen, setDeptMenuOpen] = useState(false);
  const [deptSearch, setDeptSearch] = useState('');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const [locationMenuOpen, setLocationMenuOpen] = useState(false);
  const [skillDraft, setSkillDraft] = useState('');
  const [questionDraft, setQuestionDraft] = useState('');
  const [skillWarning, setSkillWarning] = useState('');
  const [specializationWarning, setSpecializationWarning] = useState('');
  const [companyNameWarning, setCompanyNameWarning] = useState('');
  const [phoneWarning, setPhoneWarning] = useState('');
  const [deptWarning, setDeptWarning] = useState('');
  const [contactNameWarning, setContactNameWarning] = useState({ first: '', last: '' });
  const [formError, setFormError] = useState('');
  const [fieldError, setFieldError] = useState({ field: '', message: '' });
  const [titleWarning, setTitleWarning] = useState('');
  const formRef = useRef(null);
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

  useEffect(() => {
    if (location.state?.draftJob && permissions?.manageJobs) {
      setEditingJob({ ...EMPTY_JOB, ...location.state.draftJob });
      setModalOpen(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, navigate, permissions?.manageJobs]);

  const filtered = jobs.filter((j) => (statusFilter === 'All' ? true : j.status === statusFilter));

  const clearFieldError = (field) => {
    setFieldError((prev) => (!prev.field || (field && prev.field !== field) ? prev : { field: '', message: '' }));
  };

  const failField = (field, message) => {
    setFormError('');
    setFieldError({ field, message });
    if (previewMode) setPreviewMode(false);
    setTimeout(() => {
      const container = formRef.current?.querySelector(`[data-error-field="${field}"]`);
      if (!container) return;
      container.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const selectors = [
        '[data-error-focus]',
        'input:not([disabled])',
        'textarea:not([disabled])',
        'select:not([disabled])',
        '[tabindex="0"]',
        'button:not([disabled])',
      ];
      for (const selector of selectors) {
        const focusEl = container.querySelector(selector);
        if (focusEl && typeof focusEl.focus === 'function') {
          focusEl.focus({ preventScroll: true });
          break;
        }
      }
    }, 40);
  };

  const renderFieldError = (field) =>
    fieldError.field === field && fieldError.message ? (
      <p
        role="alert"
        className="text-[11px] font-semibold mt-1"
        style={{ color: 'var(--lwd-danger)' }}
      >
        {fieldError.message}
      </p>
    ) : null;

  const handleTogglePause = async (job) => {
    if (!permissions.manageJobs || togglingStatusId) return;
    const nextStatus = job.status === 'Paused' ? 'Active' : 'Paused';
    setTogglingStatusId(job.id);
    try {
      await saveJob({ id: job.id, status: nextStatus });
    } finally {
      setTogglingStatusId(null);
    }
  };

  const openCreate = () => {
    setFormError('');
    setFieldError({ field: '', message: '' });
    setTitleWarning('');
    setDeptWarning('');
    setContactNameWarning({ first: '', last: '' });
    setCustomNoticePeriod('');
    setDeptSearch('');
    setLangSearch('');
    setSkillDraft('');
    setQuestionDraft('');
    setSkillWarning('');
    setSpecializationWarning('');
    setCompanyNameWarning('');
    setPhoneWarning('');
    setPreviewMode(false);
    setDeptMenuOpen(false);
    setLangMenuOpen(false);
    setLocationMenuOpen(false);
    setEditingJob({
      ...EMPTY_JOB,
      skills: [],
      mustHaveSkills: [],
      preferredLanguages: [],
      education: { ...DEFAULT_EDUCATION },
      perks: [],
      screeningQuestions: [],
      candidateRequirement: { ...DEFAULT_CANDIDATE_REQUIREMENT },
      aboutCompany: { ...DEFAULT_ABOUT_COMPANY },
    });
    setModalOpen(true);
  };

  const openEdit = (job) => {
    setFormError('');
    setFieldError({ field: '', message: '' });
    setTitleWarning('');
    setDeptWarning('');
    setContactNameWarning({ first: '', last: '' });
    setDeptSearch('');
    setLangSearch('');
    setSkillDraft('');
    setQuestionDraft('');
    setSkillWarning('');
    setSpecializationWarning('');
    setCompanyNameWarning('');
    setPhoneWarning('');
    setPreviewMode(false);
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
    const normalizedMustHave = Array.isArray(job.mustHaveSkills) ? job.mustHaveSkills : [];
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
      roleCategory: job.roleCategory || '',
      industry: job.industry || '',
      workMode: job.workMode === 'Fulltime' ? 'Onsite' : job.workMode || 'Hybrid',
      gender: job.gender || 'Any',
      openingsCount: String(job.openingsCount || 1),
      noticePeriod: isPresetNotice ? normalizedNotice : 'Others',
      negotiation: job.negotiation || 'Negotiable',
      hideSalary: Boolean(job.hideSalary),
      skills: normalizedSkills,
      mustHaveSkills: normalizedMustHave,
      preferredLanguages: normalizedLanguages,
      education: {
        ...DEFAULT_EDUCATION,
        ...(job.education || {}),
      },
      perks: Array.isArray(job.perks) ? job.perks : [],
      screeningQuestions: Array.isArray(job.screeningQuestions) ? job.screeningQuestions : [],
      status: ['Active', 'Paused', 'Archived'].includes(job.status) ? job.status : 'Active',
      candidateRequirement: {
        ...DEFAULT_CANDIDATE_REQUIREMENT,
        ...existingReq,
      },
      jobTimings: job.jobTimings || '',
      interviewMode: job.interviewMode || '',
      interviewDetails: job.interviewDetails || '',
      applicationDeadline: job.applicationDeadline || '',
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

  const sanitizeSkillPart = (raw) =>
    String(raw || '')
      .replace(/[^A-Za-z ]/g, '')
      .replace(/^\s+/, '')
      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());

  const addSkillTag = (raw) => {
    const rawStr = String(raw || '');
    const hadDisallowed = /[^A-Za-z ,]/.test(rawStr);
    const parts = rawStr
      .split(',')
      .map((s) => sanitizeSkillPart(s).trim())
      .filter(Boolean);
    if (parts.length === 0) {
      setSkillDraft('');
      setSkillWarning(
        hadDisallowed
          ? 'Required skills must start with a capital letter; numbers and special characters are not allowed.'
          : ''
      );
      return;
    }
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
    setSkillWarning(
      hadDisallowed
        ? 'Required skills must start with a capital letter; numbers and special characters are not allowed.'
        : ''
    );
  };

  const removeSkillTag = (skillToRemove) => {
    setEditingJob((prev) => ({
      ...prev,
      skills: (Array.isArray(prev.skills) ? prev.skills : []).filter((s) => s !== skillToRemove),
      mustHaveSkills: (Array.isArray(prev.mustHaveSkills) ? prev.mustHaveSkills : []).filter(
        (s) => s.toLowerCase() !== skillToRemove.toLowerCase()
      ),
    }));
  };

  const toggleMustHaveSkill = (skill) => {
    setEditingJob((prev) => {
      const current = Array.isArray(prev.mustHaveSkills) ? prev.mustHaveSkills : [];
      const exists = current.some((s) => s.toLowerCase() === skill.toLowerCase());
      if (exists) {
        return {
          ...prev,
          mustHaveSkills: current.filter((s) => s.toLowerCase() !== skill.toLowerCase()),
        };
      }
      if (current.length >= 5) {
        setSkillWarning('You can mark up to 5 skills as Must-Have.');
        return prev;
      }
      setSkillWarning('');
      return { ...prev, mustHaveSkills: [...current, skill] };
    });
  };

  const togglePerk = (perk) => {
    setEditingJob((prev) => {
      const current = Array.isArray(prev.perks) ? prev.perks : [];
      const exists = current.includes(perk);
      return {
        ...prev,
        perks: exists ? current.filter((p) => p !== perk) : [...current, perk],
      };
    });
  };

  const addScreeningQuestion = (rawQ) => {
    const q = String(rawQ || '').trim();
    if (q.length < 5) {
      failField('screeningQuestions', 'Screening question must be at least 5 characters.');
      return;
    }
    clearFieldError('screeningQuestions');
    setEditingJob((prev) => {
      const list = Array.isArray(prev.screeningQuestions) ? prev.screeningQuestions : [];
      if (list.length >= 5) return prev;
      if (list.some((item) => item.question.toLowerCase() === q.toLowerCase())) return prev;
      return {
        ...prev,
        screeningQuestions: [...list, { question: q, required: true }],
      };
    });
    setQuestionDraft('');
  };

  const removeScreeningQuestion = (index) => {
    setEditingJob((prev) => ({
      ...prev,
      screeningQuestions: (Array.isArray(prev.screeningQuestions) ? prev.screeningQuestions : []).filter(
        (_, idx) => idx !== index
      ),
    }));
  };

  const toggleScreeningRequired = (index) => {
    setEditingJob((prev) => ({
      ...prev,
      screeningQuestions: (Array.isArray(prev.screeningQuestions) ? prev.screeningQuestions : []).map(
        (item, idx) => (idx === index ? { ...item, required: !item.required } : item)
      ),
    }));
  };

  const fillFromCompanyProfile = () => {
    const split = splitFullName(user?.name || '');
    const cleanedCompanyName = String(company?.name || '')
      .trim()
      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
    const cleanedLocation = String(company?.location || '')
      .trim()
      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
    setCompanyNameWarning('');
    setContactNameWarning({ first: '', last: '' });
    clearFieldError();
    setEditingJob((prev) => ({
      ...prev,
      aboutCompany: {
        ...(prev.aboutCompany || {}),
        companyName: cleanedCompanyName || prev.aboutCompany?.companyName || '',
        contactFirstName: split.firstName || prev.aboutCompany?.contactFirstName || '',
        contactLastName: split.lastName || prev.aboutCompany?.contactLastName || '',
        contactPersonName: [split.firstName, split.lastName].filter(Boolean).join(' '),
        emailId: user?.email || prev.aboutCompany?.emailId || '',
        jobAddress: cleanedLocation || prev.aboutCompany?.jobAddress || '',
      },
    }));
  };

  const formatMonthlySalaryBadge = (minStr, maxStr) => {
    const minN = Number(minStr);
    const maxN = Number(maxStr);
    if (Number.isFinite(minN) && minN > 0 && Number.isFinite(maxN) && maxN > 0) {
      return `₹${minN.toLocaleString('en-IN')} - ₹${maxN.toLocaleString('en-IN')} / mo`;
    }
    return 'Competitive';
  };

  const updateCandidateReq = (patch) => {
    if ('experienceType' in patch) clearFieldError('experienceType');
    if ('minExperience' in patch || 'maxExperience' in patch) clearFieldError('experienceRange');
    if ('minMonthlySalary' in patch || 'maxMonthlySalary' in patch) clearFieldError('monthlySalary');
    if ('offerBonus' in patch) clearFieldError('offerBonus');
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
    clearFieldError('department');
    setEditingJob((prev) => ({ ...prev, department: formatted }));
    setDeptMenuOpen(false);
    setDeptSearch('');
    setDeptWarning('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setFieldError({ field: '', message: '' });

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
    const baseSkills = (
      Array.isArray(editingJob.skills)
        ? editingJob.skills
        : String(editingJob.skills || '').split(',')
    )
      .map((s) => sanitizeSkillPart(s).trim())
      .filter(Boolean);
    const draftSkills = skillDraft
      .split(',')
      .map((s) => sanitizeSkillPart(s).trim())
      .filter(Boolean);
    const parsedSkills = [...baseSkills];
    for (const ds of draftSkills) {
      if (!parsedSkills.some((s) => s.toLowerCase() === ds.toLowerCase())) {
        parsedSkills.push(ds);
      }
    }

    if (title.length < 2) {
      failField('title', 'Job title must be at least 2 characters.');
      return;
    }
    if (/\d/.test(title)) {
      failField('title', 'Job title cannot contain numbers.');
      return;
    }
    if (!/^[A-Z]/.test(title)) {
      failField('title', 'Job title must start with a capital letter.');
      return;
    }
    if (!/^[A-Z][A-Za-z &/|]*$/.test(title)) {
      failField('title', 'Job title only allows letters, spaces, & and / (or |); other special characters are not allowed.');
      return;
    }
    if (department.length < 2) {
      failField('department', 'Department must be at least 2 characters.');
      return;
    }
    if (/\d/.test(department)) {
      failField('department', 'Department cannot contain numbers.');
      return;
    }
    if (!/^[A-Z]/.test(department)) {
      failField('department', 'Department must start with a capital letter.');
      return;
    }
    if (uniqueLocations.length === 0 || uniqueLocations.some((loc) => loc.length < 2)) {
      failField('location', 'Please enter one or more valid locations separated by commas (at least 2 characters each).');
      return;
    }
    if (!editingJob.workMode) {
      failField('workMode', 'Please select a Work Mode.');
      return;
    }
    if (!editingJob.employmentType) {
      failField('employmentType', 'Please select an Employment Type.');
      return;
    }
    const isNoticeOthers = editingJob.noticePeriod === 'Others';
    const noticePeriod = isNoticeOthers
      ? customNoticePeriod.trim()
      : String(editingJob.noticePeriod || '').trim();
    if (noticePeriod.length < 2) {
      failField(
        'noticePeriod',
        isNoticeOthers
          ? 'Please enter a custom notice period (at least 2 characters).'
          : 'Please select a valid notice period.'
      );
      return;
    }
    if (!/^[A-Z]/.test(noticePeriod)) {
      failField('noticePeriod', 'Notice period must start with a capital letter.');
      return;
    }
    if (!editingJob.negotiation) {
      failField('negotiation', 'Please select a Notice Negotiation option.');
      return;
    }
    if (!editingJob.gender) {
      failField('gender', 'Please select a Gender preference.');
      return;
    }
    if (!Number.isInteger(openingsNum) || openingsNum < 1 || openingsNum > 999) {
      failField('openingsCount', 'No. of Openings must be a whole number between 1 and 999.');
      return;
    }
    if (parsedSkills.length === 0) {
      failField('skills', 'Please specify at least one required skill.');
      return;
    }
    if (parsedSkills.some((sk) => !/^[A-Z][A-Za-z ]*$/.test(sk))) {
      failField('skills', 'Required skills must start with a capital letter and cannot contain numbers or special characters.');
      return;
    }

    const expType = String(req.experienceType || '').trim();
    if (!expType) {
      failField('experienceType', 'Please select Total Experience of Candidate.');
      return;
    }
    const minExpLabel = expType === 'Any' ? 'Fresher' : String(req.minExperience || '').trim();
    const maxExpLabel = String(req.maxExperience || '').trim();
    if (expType === 'Experienced Only' && (!minExpLabel || !maxExpLabel)) {
      failField('experienceRange', 'Please select both Minimum and Maximum Experience for Experienced Only roles.');
      return;
    }
    if (expType !== 'Fresher Only' && minExpLabel && maxExpLabel) {
      if (parseExperienceYears(minExpLabel) > parseExperienceYears(maxExpLabel)) {
        failField('experienceRange', 'Minimum Experience cannot exceed Maximum Experience.');
        return;
      }
    }

    const minSalStr = String(req.minMonthlySalary || '').trim();
    const maxSalStr = String(req.maxMonthlySalary || '').trim();
    if (!minSalStr || !maxSalStr) {
      failField('monthlySalary', 'Please enter both Minimum and Maximum Monthly in-hand salary.');
      return;
    }
    const minSalNum = Number(minSalStr);
    const maxSalNum = Number(maxSalStr);
    if (!Number.isFinite(minSalNum) || minSalNum <= 0 || !Number.isFinite(maxSalNum) || maxSalNum <= 0) {
      failField('monthlySalary', 'Monthly in-hand salary must be valid positive numbers.');
      return;
    }
    if (minSalNum > maxSalNum) {
      failField('monthlySalary', 'Minimum Monthly salary cannot exceed Maximum Monthly salary.');
      return;
    }
    if (!req.offerBonus) {
      failField('offerBonus', 'Please select Yes or No for whether you offer a bonus in addition to monthly salary.');
      return;
    }

    if (description.length < 20) {
      failField('description', 'Job description must be at least 20 characters so candidates understand the role.');
      return;
    }
    if (!/^[A-Z]/.test(description)) {
      failField('description', 'Job description must start with a capital letter.');
      return;
    }

    const specializationVal = String(editingJob.education?.specialization || '').trim();
    if (/\d/.test(specializationVal)) {
      failField('specialization', 'Specialization cannot contain numbers.');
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

    const companyNameVal = String(editingJob.aboutCompany?.companyName || '')
      .trim()
      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
    if (companyNameVal && !/^[A-Z]/.test(companyNameVal)) {
      failField('companyName', 'Company Name must start with a capital letter.');
      return;
    }
    const jobAddressVal = String(editingJob.aboutCompany?.jobAddress || '')
      .trim()
      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
    if (jobAddressVal && !/^[A-Z]/.test(jobAddressVal)) {
      failField('jobAddress', 'Job Address must start with a capital letter.');
      return;
    }
    const contactFirst = String(editingJob.aboutCompany?.contactFirstName || '').trim();
    const contactLast = String(editingJob.aboutCompany?.contactLastName || '').trim();
    if (contactFirst && !/^[A-Z][A-Za-z ]*$/.test(contactFirst)) {
      failField('contactName', 'Contact Person First Name must start with a capital letter and contain only letters.');
      return;
    }
    if (contactLast && !/^[A-Z][A-Za-z ]*$/.test(contactLast)) {
      failField('contactName', 'Contact Person Last Name must start with a capital letter and contain only letters.');
      return;
    }
    const phoneVal = String(editingJob.aboutCompany?.phoneNumber || '').trim();
    if (phoneVal) {
      const digits = phoneVal.replace(/\D/g, '');
      if (digits.length !== 10) {
        failField('phoneNumber', 'Contact Phone Number must be exactly 10 digits.');
        return;
      }
    }
    const emailVal = String(editingJob.aboutCompany?.emailId || '').trim();
    if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      failField('emailId', 'Please enter a valid Contact Email Id.');
      return;
    }

    const resolvedSalaryRange =
      String(editingJob.salaryRange || '').trim() || formatMonthlySalaryBadge(minSalStr, maxSalStr);
    const skillLowerSet = new Set(parsedSkills.map((s) => s.toLowerCase()));
    const cleanedMustHave = (Array.isArray(editingJob.mustHaveSkills) ? editingJob.mustHaveSkills : []).filter(
      (s) => skillLowerSet.has(s.toLowerCase())
    );
    const safeStatus = ['Active', 'Paused', 'Archived'].includes(editingJob.status)
      ? editingJob.status
      : 'Active';

    setIsSaving(true);
    try {
      const res = await saveJob({
        ...editingJob,
        title,
        department,
        roleCategory: String(editingJob.roleCategory || '').trim(),
        industry: String(editingJob.industry || '').trim(),
        location,
        salaryRange: resolvedSalaryRange,
        hideSalary: Boolean(editingJob.hideSalary),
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
        mustHaveSkills: cleanedMustHave,
        preferredLanguages: Array.isArray(editingJob.preferredLanguages) ? editingJob.preferredLanguages : [],
        education: {
          ug: String(editingJob.education?.ug || '').trim(),
          pg: String(editingJob.education?.pg || '').trim(),
          specialization: String(editingJob.education?.specialization || '').trim(),
        },
        perks: Array.isArray(editingJob.perks) ? editingJob.perks : [],
        screeningQuestions: (Array.isArray(editingJob.screeningQuestions)
          ? editingJob.screeningQuestions
          : []
        ).filter((q) => String(q?.question || '').trim().length >= 5),
        interviewMode: String(editingJob.interviewMode || '').trim(),
        applicationDeadline: String(editingJob.applicationDeadline || '').trim(),
        status: safeStatus,
        aboutCompany: {
          ...(editingJob.aboutCompany || {}),
          companyName: companyNameVal,
          jobAddress: jobAddressVal,
          contactFirstName: contactFirst,
          contactLastName: contactLast,
          contactPersonName: [contactFirst, contactLast].filter(Boolean).join(' '),
        },
      });

      if (res?.ok) {
        setModalOpen(false);
        setPreviewMode(false);
        setFieldError({ field: '', message: '' });
      } else if (res?.message) {
        const msg = String(res.message);
        const lower = msg.toLowerCase();
        if (lower.includes('title')) failField('title', msg);
        else if (lower.includes('department')) failField('department', msg);
        else if (lower.includes('location')) failField('location', msg);
        else if (lower.includes('work mode') || lower.includes('workmode')) failField('workMode', msg);
        else if (lower.includes('employment')) failField('employmentType', msg);
        else if (lower.includes('notice')) failField('noticePeriod', msg);
        else if (lower.includes('negotiation')) failField('negotiation', msg);
        else if (lower.includes('gender')) failField('gender', msg);
        else if (lower.includes('opening')) failField('openingsCount', msg);
        else if (lower.includes('skill')) failField('skills', msg);
        else if (lower.includes('experience')) failField('experienceRange', msg);
        else if (lower.includes('salary')) failField('monthlySalary', msg);
        else if (lower.includes('bonus')) failField('offerBonus', msg);
        else if (lower.includes('description')) failField('description', msg);
        else if (lower.includes('specialization')) failField('specialization', msg);
        else if (lower.includes('company name')) failField('companyName', msg);
        else if (lower.includes('address')) failField('jobAddress', msg);
        else if (lower.includes('phone')) failField('phoneNumber', msg);
        else if (lower.includes('email')) failField('emailId', msg);
        else setFormError(msg);
      }
    } finally {
      setIsSaving(false);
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
          {filtered.map((job) => {
            const mustHaveSet = new Set(
              (Array.isArray(job.mustHaveSkills) ? job.mustHaveSkills : []).map((s) => s.toLowerCase())
            );
            const isArchived = job.status === 'Archived';
            const isPaused = job.status === 'Paused';
            return (
            <div key={job.id} className="lwd-card lwd-card-hover p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: isArchived
                            ? 'var(--lwd-surface-muted)'
                            : isPaused
                              ? 'var(--lwd-warning-soft)'
                              : 'var(--lwd-success-soft)',
                          color: isArchived
                            ? 'var(--lwd-text-muted)'
                            : isPaused
                              ? 'var(--lwd-warning)'
                              : 'var(--lwd-success)',
                        }}
                      >
                        {isArchived ? 'Archived' : isPaused ? 'Paused' : 'Active'}
                      </span>
                      {job.jobCode && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(job.jobCode);
                            setCopiedJobCode(job.jobCode);
                            setTimeout(() => setCopiedJobCode(''), 1500);
                          }}
                          className="text-[10px] font-bold font-mono-code px-2 py-0.5 rounded-full border inline-flex items-center gap-1 cursor-pointer"
                          style={{
                            borderColor: 'var(--lwd-border)',
                            color: copiedJobCode === job.jobCode ? 'var(--lwd-success)' : 'var(--lwd-text-secondary)',
                          }}
                          title="Copy unique Job ID"
                        >
                          {copiedJobCode === job.jobCode ? (
                            <Check className="w-2.5 h-2.5" />
                          ) : (
                            <Copy className="w-2.5 h-2.5" />
                          )}
                          <span>{job.jobCode}</span>
                        </button>
                      )}
                      {job.industry && (
                        <span
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full border"
                          style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-muted)' }}
                        >
                          {job.industry}
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-extrabold font-display mt-2" style={{ color: 'var(--lwd-text)' }}>
                      {job.title}
                    </h2>
                    <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                      {job.department}
                      {job.roleCategory ? ` (${job.roleCategory})` : ''} • {job.employmentType} • {job.workMode}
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

                  <span
                    className="text-xs font-bold px-2.5 py-1 rounded-lg inline-flex items-center gap-1 shrink-0"
                    style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                    title={job.hideSalary ? `Hidden from candidates (${job.salaryRange || 'Confidential'})` : undefined}
                  >
                    {job.hideSalary ? (
                      <>
                        <EyeOff className="w-3 h-3" />
                        <span>Salary Hidden</span>
                      </>
                    ) : (
                      job.salaryRange
                    )}
                  </span>
                </div>

                <p className="text-xs mt-3 line-clamp-2" style={{ color: 'var(--lwd-text-secondary)' }}>
                  {job.description}
                </p>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {job.skills.map((s) => {
                    const isMust = mustHaveSet.has(s.toLowerCase());
                    return (
                      <span
                        key={s}
                        className="px-2 py-0.5 text-[11px] font-semibold rounded-md border inline-flex items-center gap-1"
                        style={{
                          borderColor: isMust ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                          color: isMust ? 'var(--lwd-primary)' : 'var(--lwd-text-secondary)',
                          backgroundColor: isMust ? 'var(--lwd-primary-soft, transparent)' : 'transparent',
                        }}
                      >
                        {isMust && <Star className="w-2.5 h-2.5 fill-current shrink-0" />}
                        {s}
                      </span>
                    );
                  })}
                </div>
                {(job.education?.ug || job.education?.pg) && (
                  <p className="text-[11px] mt-2 inline-flex items-center gap-1.5 mr-3" style={{ color: 'var(--lwd-text-muted)' }}>
                    <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {[job.education?.ug, job.education?.pg && job.education.pg !== 'Not Required' ? job.education.pg : '']
                        .filter(Boolean)
                        .join(' • ')}
                    </span>
                  </p>
                )}
                {Array.isArray(job.preferredLanguages) && job.preferredLanguages.length > 0 && (
                  <p className="text-[11px] mt-2 inline-flex items-center gap-1.5" style={{ color: 'var(--lwd-text-muted)' }}>
                    <Languages className="w-3.5 h-3.5 shrink-0" />
                    <span>Languages: {job.preferredLanguages.join(', ')}</span>
                  </p>
                )}
                {Array.isArray(job.perks) && job.perks.length > 0 && (
                  <p className="text-[11px] mt-1.5 inline-flex items-center gap-1.5" style={{ color: 'var(--lwd-text-muted)' }}>
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Perks: {job.perks.slice(0, 3).join(', ')}{job.perks.length > 3 ? ` +${job.perks.length - 3}` : ''}</span>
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
                  {permissions.manageJobs && !isArchived && (
                    <button
                      type="button"
                      disabled={togglingStatusId === job.id}
                      onClick={() => handleTogglePause(job)}
                      className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg border cursor-pointer inline-flex items-center gap-1 disabled:opacity-60"
                      style={{
                        borderColor: isPaused ? 'var(--lwd-success)' : 'var(--lwd-warning)',
                        color: isPaused ? 'var(--lwd-success)' : 'var(--lwd-warning)',
                        backgroundColor: isPaused ? 'var(--lwd-success-soft)' : 'var(--lwd-warning-soft)',
                      }}
                      title={isPaused ? 'Resume Job' : 'Pause Job'}
                    >
                      {togglingStatusId === job.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isPaused ? (
                        <Play className="w-3.5 h-3.5" />
                      ) : (
                        <Pause className="w-3.5 h-3.5" />
                      )}
                      <span>{isPaused ? 'Resume' : 'Pause'}</span>
                    </button>
                  )}
                  {permissions.manageJobs && (
                    <>
                      <button
                        type="button"
                        onClick={() => saveJob({ id: job.id, status: job.status === 'Active' ? 'Paused' : 'Active' })}
                        className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg border cursor-pointer"
                        style={{
                          borderColor: job.status === 'Active' ? 'var(--lwd-warning)' : 'var(--lwd-success)',
                          color: job.status === 'Active' ? 'var(--lwd-warning)' : 'var(--lwd-success)',
                        }}
                        title={job.status === 'Active' ? 'Set Inactive (Pause)' : 'Set Active'}
                      >
                        {job.status === 'Active' ? 'Set Inactive' : 'Set Active'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(job)}
                        className="p-1.5 rounded-lg border cursor-pointer"
                        style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
                        title="Edit Job"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Job Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setPreviewMode(false);
          setFieldError({ field: '', message: '' });
        }}
        title={
          previewMode
            ? `Candidate Job Preview${editingJob.jobCode ? ` • ${editingJob.jobCode}` : ''}`
            : editingJob.id
              ? `Edit Job Posting${editingJob.jobCode ? ` • ${editingJob.jobCode}` : ''}`
              : 'Publish New Job Posting'
        }
        maxWidth="max-w-3xl"
      >
        <form
          ref={formRef}
          noValidate
          onSubmit={handleSave}
          onChangeCapture={() => clearFieldError()}
          className="space-y-3 text-xs"
        >
          {formError && (
            <div
              className="p-2.5 rounded-lg font-semibold"
              style={{ backgroundColor: 'var(--lwd-danger-soft)', color: 'var(--lwd-danger)' }}
            >
              {formError}
            </div>
          )}

          {/* Edit vs Preview Mode Bar */}
          <div
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border"
            style={{ backgroundColor: 'var(--lwd-surface)', borderColor: 'var(--lwd-border)' }}
          >
            <span className="text-[11px] font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
              {previewMode
                ? 'Viewing candidate-facing job summary before publishing'
                : 'Fields marked with * are required to publish'}
            </span>
            <button
              type="button"
              onClick={() => setPreviewMode((p) => !p)}
              className="px-3 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
              style={{
                borderColor: 'var(--lwd-border-strong)',
                color: 'var(--lwd-primary)',
                backgroundColor: 'var(--lwd-surface-elevated)',
              }}
            >
              {previewMode ? (
                <>
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Edit
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" /> Preview Job
                </>
              )}
            </button>
          </div>

          {previewMode ? (
            <div
              className="p-4 rounded-xl border space-y-4"
              style={{ backgroundColor: 'var(--lwd-surface)', borderColor: 'var(--lwd-border)' }}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--lwd-border)' }}>
                <div>
                  <h3 className="text-base font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    {editingJob.title || 'Untitled Job Role'}
                  </h3>
                  <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--lwd-text-secondary)' }}>
                    {editingJob.aboutCompany?.companyName || company?.name || 'Company Name'}
                    {editingJob.industry ? ` • ${editingJob.industry}` : ''}
                  </p>
                  <p className="text-[11px] mt-1" style={{ color: 'var(--lwd-text-muted)' }}>
                    {editingJob.department || 'Department'}
                    {editingJob.roleCategory ? ` → ${editingJob.roleCategory}` : ''} •{' '}
                    {editingJob.workMode || 'Work Mode'} • {editingJob.employmentType || 'Employment Type'} •{' '}
                    {editingJob.openingsCount || 1} Opening(s)
                  </p>
                </div>
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-lg"
                  style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                >
                  {editingJob.hideSalary
                    ? 'Salary Not Disclosed'
                    : editingJob.salaryRange?.trim() ||
                      formatMonthlySalaryBadge(
                        editingJob.candidateRequirement?.minMonthlySalary,
                        editingJob.candidateRequirement?.maxMonthlySalary
                      )}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]" style={{ color: 'var(--lwd-text-secondary)' }}>
                <div>
                  <span className="font-bold" style={{ color: 'var(--lwd-text)' }}>Locations: </span>
                  {editingJob.location || 'Not specified'}
                </div>
                <div>
                  <span className="font-bold" style={{ color: 'var(--lwd-text)' }}>Notice Period: </span>
                  {editingJob.noticePeriod === 'Others' ? customNoticePeriod || 'Custom' : editingJob.noticePeriod || 'Not selected'}
                  {editingJob.negotiation ? ` (${editingJob.negotiation})` : ''}
                </div>
                <div>
                  <span className="font-bold" style={{ color: 'var(--lwd-text)' }}>Experience: </span>
                  {editingJob.candidateRequirement?.experienceType || 'Any'}
                  {editingJob.candidateRequirement?.experienceType === 'Experienced Only' &&
                  editingJob.candidateRequirement?.minExperience
                    ? ` (${editingJob.candidateRequirement.minExperience} - ${editingJob.candidateRequirement.maxExperience})`
                    : ''}
                </div>
                <div>
                  <span className="font-bold" style={{ color: 'var(--lwd-text)' }}>Education: </span>
                  {[
                    editingJob.education?.ug,
                    editingJob.education?.pg && editingJob.education.pg !== 'Not Required'
                      ? editingJob.education.pg
                      : '',
                    editingJob.education?.specialization,
                  ]
                    .filter(Boolean)
                    .join(' • ') || 'Any Qualification'}
                </div>
              </div>

              {Array.isArray(editingJob.skills) && editingJob.skills.length > 0 && (
                <div>
                  <p className="font-bold mb-1.5" style={{ color: 'var(--lwd-text)' }}>
                    Key Skills <span className="font-normal text-[10px]" style={{ color: 'var(--lwd-text-muted)' }}>(★ Must-Have)</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {editingJob.skills.map((sk) => {
                      const isMust = (editingJob.mustHaveSkills || []).some(
                        (m) => m.toLowerCase() === sk.toLowerCase()
                      );
                      return (
                        <span
                          key={sk}
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1"
                          style={{
                            borderColor: isMust ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                            color: isMust ? 'var(--lwd-primary)' : 'var(--lwd-text-secondary)',
                          }}
                        >
                          {isMust && <Star className="w-3 h-3 fill-current" />}
                          {sk}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <p className="font-bold mb-1" style={{ color: 'var(--lwd-text)' }}>Job Description</p>
                <p className="whitespace-pre-line text-xs" style={{ color: 'var(--lwd-text-secondary)' }}>
                  {editingJob.description || 'No description entered yet.'}
                </p>
              </div>

              {Array.isArray(editingJob.perks) && editingJob.perks.length > 0 && (
                <div>
                  <p className="font-bold mb-1.5" style={{ color: 'var(--lwd-text)' }}>Perks & Benefits</p>
                  <div className="flex flex-wrap gap-1.5">
                    {editingJob.perks.map((perk) => (
                      <span
                        key={perk}
                        className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold border"
                        style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
                      >
                        {perk}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(editingJob.screeningQuestions) && editingJob.screeningQuestions.length > 0 && (
                <div>
                  <p className="font-bold mb-1.5" style={{ color: 'var(--lwd-text)' }}>Applicant Screening Questions</p>
                  <ul className="space-y-1 list-disc list-inside" style={{ color: 'var(--lwd-text-secondary)' }}>
                    {editingJob.screeningQuestions.map((sq, idx) => (
                      <li key={idx}>
                        {sq.question}{' '}
                        <span className="text-[10px] font-bold" style={{ color: sq.required ? 'var(--lwd-danger)' : 'var(--lwd-text-muted)' }}>
                          ({sq.required ? 'Mandatory' : 'Optional'})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(editingJob.jobTimings || editingJob.interviewDetails || editingJob.applicationDeadline) && (
                <div className="text-[11px] space-y-1 pt-2 border-t" style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}>
                  {editingJob.jobTimings && <p><strong>Job Timings:</strong> {editingJob.jobTimings}</p>}
                  {editingJob.interviewDetails && (
                    <p>
                      <strong>{editingJob.interviewMode || 'Interview Details'}:</strong> {editingJob.interviewDetails}
                    </p>
                  )}
                  {editingJob.applicationDeadline && <p><strong>Apply By:</strong> {editingJob.applicationDeadline}</p>}
                </div>
              )}
            </div>
          ) : (
            <>
          <div data-error-field="title">
            <label className="block font-bold mb-1">
              Job Title <span style={{ color: 'var(--lwd-danger)' }}>*</span>
            </label>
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
            {(!titleWarning || fieldError.message !== titleWarning) && renderFieldError('title')}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="relative" ref={deptDropdownRef} data-error-field="department">
              <label className="block font-bold mb-1">
                Department <span style={{ color: 'var(--lwd-danger)' }}>*</span>
              </label>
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
              {renderFieldError('department')}
            </div>
            <div className="relative" ref={locationBoxRef} data-error-field="location">
              <label className="block font-bold mb-1">
                Location <span style={{ color: 'var(--lwd-danger)' }}>*</span>
              </label>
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
                          clearFieldError('location');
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
              {renderFieldError('location')}
            </div>
          </div>

          {/* Naukri-style Industry & Role Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1 flex items-center gap-1.5">
                <Factory className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-muted)' }} />
                Industry Type
              </label>
              <select
                value={editingJob.industry || ''}
                onChange={(e) => setEditingJob({ ...editingJob, industry: e.target.value })}
                className="w-full px-2.5 py-2 lwd-input"
                style={{ color: editingJob.industry ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
              >
                <option value="">Select Industry Type</option>
                {INDUSTRY_OPTIONS.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-muted)' }} />
                Role Category
              </label>
              {(() => {
                const roleCats = ROLE_CATEGORIES_BY_DEPARTMENT[editingJob.department] || [];
                return (
                  <>
                    <input
                      list="lwd-role-category-list"
                      value={editingJob.roleCategory || ''}
                      onChange={(e) =>
                        setEditingJob({
                          ...editingJob,
                          roleCategory: e.target.value.replace(/^([a-z])/, (_, ch) => ch.toUpperCase()),
                        })
                      }
                      placeholder="e.g. Software Development"
                      className="w-full px-3 py-2 lwd-input"
                    />
                    <datalist id="lwd-role-category-list">
                      {roleCats.map((rc) => (
                        <option key={rc} value={rc} />
                      ))}
                    </datalist>
                  </>
                );
              })()}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 items-start">
            <div data-error-field="workMode">
              <label className="block font-bold mb-1">
                Work Mode <span style={{ color: 'var(--lwd-danger)' }}>*</span>
              </label>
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
              {renderFieldError('workMode')}
            </div>
            <div data-error-field="employmentType">
              <label className="block font-bold mb-1">
                Employment Type <span style={{ color: 'var(--lwd-danger)' }}>*</span>
              </label>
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
              {renderFieldError('employmentType')}
            </div>
            <div>
              <label className="block font-bold mb-1">Annual Salary (CTC)</label>
              <input
                value={editingJob.salaryRange}
                onChange={(e) => setEditingJob({ ...editingJob, salaryRange: e.target.value })}
                placeholder="e.g. ₹10 - 16 LPA"
                className="w-full px-3 py-2 lwd-input"
              />
              <label className="inline-flex items-center gap-1.5 mt-1.5 cursor-pointer select-none text-[11px]" style={{ color: 'var(--lwd-text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={Boolean(editingJob.hideSalary)}
                  onChange={(e) => setEditingJob({ ...editingJob, hideSalary: e.target.checked })}
                  className="rounded cursor-pointer"
                />
                <span>Hide salary from candidates</span>
              </label>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
            <div data-error-field="noticePeriod">
              <label className="block font-bold mb-1">
                Notice Period <span style={{ color: 'var(--lwd-danger)' }}>*</span>
              </label>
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
                  data-error-focus="true"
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
              {renderFieldError('noticePeriod')}
            </div>
            <div data-error-field="negotiation">
              <label className="block font-bold mb-1">
                Notice Negotiation <span style={{ color: 'var(--lwd-danger)' }}>*</span>
              </label>
              <select
                required
                value={editingJob.negotiation}
                onChange={(e) => setEditingJob({ ...editingJob, negotiation: e.target.value })}
                className="w-full px-2.5 py-2 lwd-input"
                style={{ color: editingJob.negotiation ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
              >
                <option value="">Select Notice Negotiation</option>
                <option value="Negotiable">Negotiable</option>
                <option value="Notice Buyout Available">Notice Buyout Available</option>
                <option value="Fixed / Non-Negotiable">Fixed / Non-Negotiable</option>
              </select>
              {renderFieldError('negotiation')}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div data-error-field="gender">
              <label className="block font-bold mb-1">
                Gender <span style={{ color: 'var(--lwd-danger)' }}>*</span>
              </label>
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
              {renderFieldError('gender')}
            </div>
            <div data-error-field="openingsCount">
              <label className="block font-bold mb-1">
                No. of Openings <span style={{ color: 'var(--lwd-danger)' }}>*</span>
              </label>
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
              {renderFieldError('openingsCount')}
            </div>
          </div>

          <div data-error-field="skills">
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block font-bold">
                Required Skills <span style={{ color: 'var(--lwd-danger)' }}>*</span>
              </label>
              <span className="text-[10px]" style={{ color: 'var(--lwd-text-muted)' }}>
                Click ★ on any chip to mark Must-Have (max 5)
              </span>
            </div>
            <div
              onClick={() => skillInputRef.current?.focus()}
              className="w-full px-2.5 py-2 lwd-input flex flex-wrap items-center gap-1.5 min-h-[42px] cursor-text"
            >
              {(Array.isArray(editingJob.skills) ? editingJob.skills : []).map((skill) => {
                const isMustHave = (Array.isArray(editingJob.mustHaveSkills) ? editingJob.mustHaveSkills : []).some(
                  (m) => m.toLowerCase() === skill.toLowerCase()
                );
                return (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border"
                  style={{
                    backgroundColor: isMustHave ? 'var(--lwd-primary)' : '#eff6ff',
                    color: isMustHave ? '#ffffff' : '#1d4ed8',
                    borderColor: isMustHave ? 'var(--lwd-primary)' : '#bfdbfe',
                  }}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMustHaveSkill(skill);
                    }}
                    className="hover:opacity-80 cursor-pointer"
                    title={isMustHave ? 'Remove Must-Have priority' : 'Mark as Must-Have skill'}
                    aria-label={`Toggle must-have for ${skill}`}
                  >
                    <Star className={`w-3 h-3 ${isMustHave ? 'fill-current' : ''}`} />
                  </button>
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
                );
              })}
              <input
                ref={skillInputRef}
                type="text"
                value={skillDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  const hadDisallowed = /[^A-Za-z ,]/.test(val);
                  if (val.includes(',')) {
                    addSkillTag(val);
                  } else {
                    setSkillDraft(sanitizeSkillPart(val));
                    setSkillWarning(
                      hadDisallowed
                        ? 'Required skills must start with a capital letter; numbers and special characters are not allowed.'
                        : ''
                    );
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
                    : 'e.g. React, Node, JavaScript'
                }
                className="flex-1 min-w-[180px] bg-transparent text-xs focus:outline-none py-0.5"
                style={{ color: 'var(--lwd-text)' }}
              />
            </div>
            {skillWarning && (
              <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
                {skillWarning}
              </p>
            )}
            {(!skillWarning || fieldError.message !== skillWarning) && renderFieldError('skills')}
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
                  <div className="space-y-2" data-error-field="experienceType">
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
                    {renderFieldError('experienceType')}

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
                    <div data-error-field="experienceRange">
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
                    {renderFieldError('experienceRange')}
                    </div>
                  )}

                  {/* Monthly In-Hand Salary */}
                  <div data-error-field="monthlySalary">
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
                    {renderFieldError('monthlySalary')}
                  </div>

                  {/* Bonus Toggle */}
                  <div data-error-field="offerBonus">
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
                    {renderFieldError('offerBonus')}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Education Requirements (Naukri Style) */}
          <div className="pt-3.5 border-t space-y-3" style={{ borderColor: 'var(--lwd-border)' }}>
            <h4 className="text-xs font-extrabold font-display flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
              <GraduationCap className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-secondary)' }} />
              Educational Qualifications
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold mb-1">UG Qualification</label>
                <select
                  value={editingJob.education?.ug || ''}
                  onChange={(e) =>
                    setEditingJob((prev) => ({
                      ...prev,
                      education: { ...DEFAULT_EDUCATION, ...(prev.education || {}), ug: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-2 lwd-input"
                  style={{ color: editingJob.education?.ug ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
                >
                  <option value="">Select UG Degree</option>
                  {UG_QUALIFICATION_OPTIONS.map((deg) => (
                    <option key={deg} value={deg}>
                      {deg}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">PG Qualification</label>
                <select
                  value={editingJob.education?.pg || ''}
                  onChange={(e) =>
                    setEditingJob((prev) => ({
                      ...prev,
                      education: { ...DEFAULT_EDUCATION, ...(prev.education || {}), pg: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-2 lwd-input"
                  style={{ color: editingJob.education?.pg ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
                >
                  <option value="">Select PG Degree</option>
                  {PG_QUALIFICATION_OPTIONS.map((deg) => (
                    <option key={deg} value={deg}>
                      {deg}
                    </option>
                  ))}
                </select>
              </div>
              <div data-error-field="specialization">
                <label className="block font-bold mb-1">Specialization</label>
                <input
                  type="text"
                  value={editingJob.education?.specialization || ''}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const hadDigits = /\d/.test(raw);
                    const cleaned = raw.replace(/\d+/g, '');
                    setEditingJob((prev) => ({
                      ...prev,
                      education: {
                        ...DEFAULT_EDUCATION,
                        ...(prev.education || {}),
                        specialization: cleaned,
                      },
                    }));
                    setSpecializationWarning(hadDigits ? 'Specialization cannot contain numbers.' : '');
                  }}
                  placeholder="e.g. Computer Science, IT"
                  className="w-full px-3 py-2 lwd-input"
                />
                {specializationWarning && (
                  <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
                    {specializationWarning}
                  </p>
                )}
                {(!specializationWarning || fieldError.message !== specializationWarning) && renderFieldError('specialization')}
              </div>
            </div>
          </div>

          <div data-error-field="description">
            <div className="flex items-center justify-between mb-1">
              <label className="block font-bold">
                Job Description <span style={{ color: 'var(--lwd-danger)' }}>*</span>
              </label>
              <span className="text-[10px]" style={{ color: 'var(--lwd-text-muted)' }}>
                {String(editingJob.description || '').trim().length} / 5000 chars (min 20)
              </span>
            </div>
            <textarea
              required
              rows={4}
              maxLength={5000}
              value={editingJob.description}
              onChange={(e) =>
                setEditingJob({
                  ...editingJob,
                  description: e.target.value.replace(/^(\s*)([a-z])/, (_, ws, ch) => ws + ch.toUpperCase()),
                })
              }
              placeholder="e.g. Describe key responsibilities, required technical expertise, and day-to-day expectations..."
              className="w-full px-3 py-2 lwd-input"
            />
            {renderFieldError('description')}
          </div>

          {/* Perks & Benefits */}
          <div className="pt-3.5 border-t space-y-2.5" style={{ borderColor: 'var(--lwd-border)' }}>
            <h4 className="text-xs font-extrabold font-display flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-secondary)' }} />
              Perks &amp; Benefits
            </h4>
            <div className="flex flex-wrap gap-2">
              {PERK_OPTIONS.map((perk) => {
                const selected = (Array.isArray(editingJob.perks) ? editingJob.perks : []).includes(perk);
                return (
                  <button
                    key={perk}
                    type="button"
                    onClick={() => togglePerk(perk)}
                    className="px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors"
                    style={{
                      backgroundColor: selected ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
                      borderColor: selected ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                      color: selected ? '#ffffff' : 'var(--lwd-text-secondary)',
                    }}
                  >
                    {selected ? `✓ ${perk}` : `+ ${perk}`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Screening Questions (Naukri Questionnaire) */}
          <div className="pt-3.5 border-t space-y-2.5" style={{ borderColor: 'var(--lwd-border)' }} data-error-field="screeningQuestions">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold font-display flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
                <HelpCircle className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-secondary)' }} />
                Applicant Screening Questions (Optional, up to 5)
              </h4>
              <span className="text-[10px]" style={{ color: 'var(--lwd-text-muted)' }}>
                {(editingJob.screeningQuestions || []).length} / 5 added
              </span>
            </div>

            {(editingJob.screeningQuestions || []).length > 0 && (
              <div className="space-y-2">
                {editingJob.screeningQuestions.map((sq, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border"
                    style={{ backgroundColor: 'var(--lwd-surface)', borderColor: 'var(--lwd-border)' }}
                  >
                    <span className="text-xs font-medium flex-1" style={{ color: 'var(--lwd-text)' }}>
                      {idx + 1}. {sq.question}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleScreeningRequired(idx)}
                      className="px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer shrink-0"
                      style={{
                        borderColor: sq.required ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                        color: sq.required ? 'var(--lwd-primary)' : 'var(--lwd-text-muted)',
                      }}
                    >
                      {sq.required ? 'Mandatory' : 'Optional'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeScreeningQuestion(idx)}
                      className="p-1 hover:opacity-75 cursor-pointer shrink-0"
                      style={{ color: 'var(--lwd-danger)' }}
                      title="Remove question"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {(editingJob.screeningQuestions || []).length < 5 && (
              <>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={questionDraft}
                    onChange={(e) => setQuestionDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addScreeningQuestion(questionDraft);
                      }
                    }}
                    placeholder="e.g. Confirm your Last Working Day (LWD) date?"
                    className="flex-1 px-3 py-2 lwd-input"
                  />
                  <button
                    type="button"
                    onClick={() => addScreeningQuestion(questionDraft)}
                    className="px-3 py-2 rounded-lg border text-xs font-bold cursor-pointer shrink-0"
                    style={{ borderColor: 'var(--lwd-border-strong)', color: 'var(--lwd-primary)' }}
                  >
                    + Add
                  </button>
                </div>
                {renderFieldError('screeningQuestions')}
                <div className="flex flex-wrap gap-1.5">
                  {SCREENING_SUGGESTIONS.filter(
                    (sug) =>
                      !(editingJob.screeningQuestions || []).some(
                        (q) => q.question.toLowerCase() === sug.toLowerCase()
                      )
                  ).map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => addScreeningQuestion(sug)}
                      className="px-2 py-1 rounded-md border text-[10px] font-medium cursor-pointer hover:opacity-85"
                      style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
                    >
                      + {sug}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Timings Section */}
          <div
            className="pt-3.5 border-t space-y-3"
            style={{ borderColor: 'var(--lwd-border)' }}
          >
            <h4 className="text-xs font-extrabold font-display flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
              <Clock className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-secondary)' }} />
              Timings &amp; Interview Schedule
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
                <label className="block font-bold mb-1">Interview Mode</label>
                <select
                  value={editingJob.interviewMode || ''}
                  onChange={(e) => setEditingJob({ ...editingJob, interviewMode: e.target.value })}
                  className="w-full px-2.5 py-2 lwd-input"
                  style={{ color: editingJob.interviewMode ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
                >
                  <option value="">Select Interview Mode</option>
                  <option value="Scheduled / Online">Scheduled / Online</option>
                  <option value="Walk-in Interview">Walk-in Interview</option>
                </select>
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
              <div>
                <label className="block font-bold mb-1 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-muted)' }} />
                  Application Deadline
                </label>
                <input
                  type="date"
                  value={editingJob.applicationDeadline || ''}
                  onChange={(e) => setEditingJob({ ...editingJob, applicationDeadline: e.target.value })}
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
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold font-display flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
                <Building2 className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-secondary)' }} />
                About Your Company
              </h4>
              <button
                type="button"
                onClick={fillFromCompanyProfile}
                className="text-[11px] font-bold px-2.5 py-1 rounded-md border cursor-pointer"
                style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-primary)' }}
              >
                Use Company Profile
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div data-error-field="companyName">
                <label className="block font-bold mb-1">Company Name</label>
                <input
                  type="text"
                  value={editingJob.aboutCompany?.companyName || ''}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const hadLeadingNonLetter = /^[^A-Za-z]+/.test(raw);
                    const cleaned = raw
                      .replace(/^[^A-Za-z]+/, '')
                      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
                    setEditingJob((prev) => ({
                      ...prev,
                      aboutCompany: { ...(prev.aboutCompany || {}), companyName: cleaned },
                    }));
                    setCompanyNameWarning(
                      hadLeadingNonLetter
                        ? 'Company Name must start with a capital letter (numbers are allowed after).'
                        : ''
                    );
                  }}
                  onBlur={() => setCompanyNameWarning('')}
                  placeholder="e.g. Acme Solutions Pvt Ltd"
                  className="w-full px-3 py-2 lwd-input"
                />
                {companyNameWarning && (
                  <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
                    {companyNameWarning}
                  </p>
                )}
                {(!companyNameWarning || fieldError.message !== companyNameWarning) && renderFieldError('companyName')}
              </div>
              <div data-error-field="contactName">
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
                {renderFieldError('contactName')}
              </div>
              <div data-error-field="phoneNumber">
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
                    inputMode="numeric"
                    minLength={10}
                    maxLength={10}
                    pattern="\d{10}"
                    title="Enter exactly 10 digits"
                    value={editingJob.aboutCompany?.phoneNumber || ''}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const digitsOnly = raw.replace(/\D/g, '');
                      const trimmed = digitsOnly.slice(0, 10);
                      setEditingJob((prev) => ({
                        ...prev,
                        aboutCompany: {
                          ...(prev.aboutCompany || {}),
                          phoneNumber: trimmed,
                        },
                      }));
                      if (digitsOnly.length > 10) {
                        setPhoneWarning('Phone Number cannot exceed 10 digits.');
                      } else if (/\D/.test(raw)) {
                        setPhoneWarning('Phone Number allows digits only.');
                      } else if (trimmed.length > 0 && trimmed.length < 10) {
                        setPhoneWarning(`Phone Number must be exactly 10 digits (${trimmed.length}/10).`);
                      } else {
                        setPhoneWarning('');
                      }
                    }}
                    onBlur={(e) => {
                      const len = String(e.target.value || '').replace(/\D/g, '').length;
                      setPhoneWarning(
                        len > 0 && len < 10
                          ? `Phone Number must be exactly 10 digits (${len}/10).`
                          : ''
                      );
                    }}
                    placeholder="9876543210"
                    className="w-full px-3 py-2 bg-transparent focus:outline-none"
                  />
                </div>
                {phoneWarning && (
                  <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
                    {phoneWarning}
                  </p>
                )}
                {(!phoneWarning || fieldError.message !== phoneWarning) && renderFieldError('phoneNumber')}
              </div>
              <div data-error-field="emailId">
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
                {renderFieldError('emailId')}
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

            <div data-error-field="jobAddress">
              <label className="block font-bold mb-1">
                Job Address{' '}
                <span className="font-normal text-[10px]" style={{ color: 'var(--lwd-text-muted)' }}>
                  (Address will be shown to registered candidates)
                </span>
              </label>
              <textarea
                rows={2}
                value={editingJob.aboutCompany?.jobAddress || ''}
                onChange={(e) => {
                  const cleaned = e.target.value
                    .replace(/^[^A-Za-z]+/, '')
                    .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
                  setEditingJob((prev) => ({
                    ...prev,
                    aboutCompany: { ...(prev.aboutCompany || {}), jobAddress: cleaned },
                  }));
                }}
                placeholder="e.g. Madhapur, Hyderabad"
                className="w-full px-3 py-2 lwd-input"
              />
              {renderFieldError('jobAddress')}
            </div>

            {editingJob.id && (
              <div>
                <label className="block font-bold mb-1">Job Status</label>
                <div className="flex items-center gap-2">
                  {['Active', 'Paused', 'Archived'].map((statusOpt) => {
                    const currentStatus = ['Active', 'Paused', 'Archived'].includes(editingJob.status)
                      ? editingJob.status
                      : 'Active';
                    const selected = currentStatus === statusOpt;
                    return (
                      <button
                        key={statusOpt}
                        type="button"
                        onClick={() => setEditingJob((prev) => ({ ...prev, status: statusOpt }))}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors"
                        style={{
                          backgroundColor: selected ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
                          borderColor: selected ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                          color: selected ? '#ffffff' : 'var(--lwd-text-secondary)',
                        }}
                      >
                        {statusOpt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          </>
          )}
          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPreviewMode((p) => !p)}
              className="px-3 py-2 font-bold rounded-lg border cursor-pointer inline-flex items-center gap-1.5"
              style={{ borderColor: 'var(--lwd-border-strong)', color: 'var(--lwd-primary)' }}
            >
              {previewMode ? (
                <>
                  <ArrowLeft className="w-3.5 h-3.5" /> Edit Form
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" /> Preview
                </>
              )}
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setModalOpen(false);
                  setPreviewMode(false);
                  setFieldError({ field: '', message: '' });
                }}
                className="px-4 py-2 font-semibold rounded-lg border cursor-pointer disabled:opacity-60"
                style={{ borderColor: 'var(--lwd-border)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 font-bold lwd-btn-primary cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSaving
                  ? editingJob.id
                    ? 'Saving...'
                    : 'Publishing...'
                  : editingJob.id
                    ? 'Save Changes'
                    : 'Publish Job'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
