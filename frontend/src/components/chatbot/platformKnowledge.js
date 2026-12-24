import { ROLE_PERMISSIONS } from '../../data/previewData.js';

export const FRONTEND_PLATFORM_KNOWLEDGE = [
  {
    id: 'platform-overview',
    title: 'LWD & Job360 Platform Overview',
    route: '/dashboard',
    routeLabel: 'Open Dashboard',
    keywords: [
      'what is lwd', 'what is job360', 'how does this work', 'platform', 'overview',
      'features', 'website', 'help', 'guide', 'navigation', 'menu', 'theme', 'dark mode', 'light mode',
    ],
    summary:
      'LWD (Last Working Day) is an enterprise employer hiring workspace connected to the Job360 candidate network for discovering verified, notice-ready talent with consent-first privacy and RBAC.',
    steps: [
      'Search and filter consented Job360 candidates in **Candidate Database** (`/candidates`).',
      'Organize saved talent in **Shortlists** (`/shortlists`) and manage interview stages in **Applications** (`/applications`).',
      'Unlock verified contact details with duplicate-safe credits in **Contact Activity** (`/contacts`) and **Plans & Credits** (`/plans`).',
      'Manage company branding, team RBAC roles, and Job360 API sync in **Company Profile** (`/company`) and **Settings** (`/settings`).',
    ],
    notes: ['Use the **Theme Switcher** in the top navbar to switch across 4 light/dark enterprise themes.'],
  },
  {
    id: 'auth-register-login',
    title: 'Registration, Login, OTP & Password Reset',
    route: '/login',
    routeLabel: 'Go to Sign In',
    requiredPermission: null,
    keywords: [
      'login', 'sign in', 'signin', 'register', 'signup', 'sign up', 'account',
      'otp', 'verify', 'password', 'forgot password', 'reset password', 'create account',
      'jwt', 'authentication', 'candidate login', 'candidate register', 'candidate registration',
    ],
    summary:
      'Employer workspace accounts sign in with email + password (JWT) and verify work emails via 6-digit OTP during registration.',
    steps: [
      '**Register (`/register`):** Enter Full Name, Company Name, Work Email, Password (min 8 chars), and Role, then enter the 6-digit OTP to activate your company workspace (with 250 starting Growth Pro credits).',
      '**Sign In (`/login`):** Enter your email and password to open `/candidates`.',
      '**Reset Password (`/forgot-password` & `/reset-password`):** Request a reset token and choose a new password (min 8 chars).',
    ],
    notes: [
      'Note for **Candidates**: This LWD portal is the **Employer Hiring Workspace**. Candidate registration and login are handled on the **Job360** candidate portal rather than this employer login form.',
    ],
  },
  {
    id: 'candidate-profile-resume-consent',
    title: 'Candidate Profiles, Resume Viewing & Consent Rules',
    route: '/candidates',
    routeLabel: 'Browse Candidate Database',
    requiredPermission: 'viewCandidates',
    keywords: [
      'candidate profile', 'create profile', 'edit profile', 'resume', 'upload resume',
      'cv', 'consent', 'privacy', 'discoverable', 'visibility', 'salary consent',
      'view resume', 'unlock contact', 'phone', 'email', 'contact details',
    ],
    summary:
      'Candidate profiles and resumes sync from Job360 and strictly obey candidate consent settings (`discoverableInLwd`, `allowResumeView`, `allowContactUnlock`, `shareCurrentSalary`).',
    steps: [
      'Click any candidate name or **View Profile** to open `/candidates/:id` and inspect skills, work history, education, and LWD notice readiness.',
      'Click **View Resume** to preview the resume summary (`viewResumes` permission + `allowResumeView` consent required).',
      'Click **Unlock** to reveal verified email & phone for **1 credit once per company** (`unlockContacts` permission required).',
    ],
    notes: [
      'Note for **Candidates**: Profile creation/editing and resume uploads happen on the **Job360** candidate portal and sync into LWD; there is no candidate self-service resume upload form inside this LWD employer portal.',
    ],
  },
  {
    id: 'candidate-search-filtering',
    title: 'Candidate Search & Filtering',
    route: '/candidates',
    routeLabel: 'Open Candidate Search',
    requiredPermission: 'viewCandidates',
    keywords: [
      'find candidate', 'search candidate', 'filter', 'job search', 'skills',
      'experience', 'location', 'notice period', 'lwd', 'salary', 'work mode',
      'remote', 'hybrid', 'onsite', 'verified', 'sort', 'grid view', 'list view',
    ],
    summary:
      'Filter consented Job360 candidates in real time by skills, job role, location, experience, salary, notice period (LWD), work mode, qualification, certifications, and verification.',
    steps: [
      'Use the hero search bar and location dropdown on **Candidate Database** (`/candidates`).',
      'Narrow results with the left **Filter Candidates** sidebar or ask **LWD TalentMate** in natural language.',
      'Switch tabs (`All`, `Recently Active`, `Shortlisted`, `Updated`, `LWD ≤15d`), sort order, or List/Grid view.',
    ],
    notes: ['Note for **Candidates**: Searching/applying for jobs as a candidate takes place on the Job360 candidate platform.'],
  },
  {
    id: 'jobs-management',
    title: 'Job Postings Creation & Management',
    route: '/jobs',
    routeLabel: 'Go to Job Postings',
    requiredPermission: 'manageJobs',
    keywords: [
      'job', 'jobs', 'job posting', 'post a job', 'create job', 'edit job',
      'archive job', 'delete job', 'jd', 'job description', 'openings', 'active jobs',
      'apply for job', 'job application',
    ],
    summary:
      'Create, edit, filter, archive, or delete job openings in **Job Postings** (`/jobs`) when your role includes `manageJobs`.',
    steps: [
      'Open **Job Postings** (`/jobs`) from the sidebar.',
      'Click **Create Job Posting** (or use LWD TalentMate\'s **Draft a JD** -> **Open in New Job Form**).',
      'Specify Title, Department, Location, Work Mode, Employment Type, Experience, Notice Period, Negotiation, Salary Range, Skills, Status, and Description.',
    ],
    notes: ['`Hiring Manager` has read-only access to job postings (`manageJobs: false`).'],
  },
  {
    id: 'applications-pipeline-interviews',
    title: 'Applications Tracking, Pipeline & Interview Stages',
    route: '/applications',
    routeLabel: 'Open Applications Pipeline',
    requiredPermission: 'manageApplications',
    keywords: [
      'application', 'applications', 'status', 'track application', 'pipeline',
      'kanban', 'stage', 'interview', 'schedule interview', 'interview scheduling',
      'technical interview', 'hr round', 'offer', 'hired', 'rejected', 'screening',
      'interview preparation', 'interview questions', 'interview recording', 'recordings',
    ],
    summary:
      'Manage applications across 7 stages (`Applied`, `Screening`, `Technical Interview`, `HR Round`, `Offer`, `Hired`, `Rejected`) in List or Kanban Board view on `/applications`.',
    steps: [
      'Open **Applications** (`/applications`) and filter by Job Posting or Stage.',
      'Toggle **List** or **Board** (Kanban) view to update stages and save recruiter notes.',
      'Mark outreach as `Interview Scheduled` on **Contact Activity** (`/contacts`).',
      'For **Interview Preparation**: Open a candidate profile (`/candidates/:id`) and ask LWD TalentMate to suggest tailored screening questions.',
    ],
    notes: [
      '**Availability Note:** LWD tracks interview stages, `Interview Scheduled` follow-up status, notes, and timelines. Automated calendar invites and **interview video/audio recordings** are **not available** in this platform.',
    ],
  },
  {
    id: 'shortlists-folders',
    title: 'Candidate Shortlisting & Talent Folders',
    route: '/shortlists',
    routeLabel: 'Open Shortlists',
    requiredPermission: 'manageShortlists',
    keywords: [
      'shortlist', 'shortlists', 'shortlisted', 'folder', 'folders', 'save candidate',
      'bookmark', 'talent folder', 'finalist', 'on hold', 'notes',
    ],
    summary:
      'Group saved candidates into hiring folders with status tracking (`Saved`, `Contacted`, `Interviewing`, `Finalist`, `On Hold`) and team notes in **Shortlists** (`/shortlists`).',
    steps: [
      'Click **Shortlist** on any candidate card or profile to save them to a folder.',
      'Visit **Shortlists** (`/shortlists`) to create folders, filter by folder, update statuses, or add notes.',
    ],
    notes: [],
  },
  {
    id: 'company-profile',
    title: 'Company Profile Management & Logo Upload',
    route: '/company',
    routeLabel: 'Open Company Profile',
    requiredPermission: 'manageCompany',
    keywords: [
      'company', 'company profile', 'branding', 'logo', 'cloudinary', 'verification',
      'website', 'industry', 'company size', 'description',
    ],
    summary:
      'Update company branding, industry, size, website, location, description, and upload a company logo via Cloudinary in **Company Profile** (`/company`).',
    steps: [
      'Open **Company Profile** (`/company`) from the sidebar.',
      'Update fields and click **Save Changes**, or upload a logo image (`CLOUDINARY_*` env vars required for cloud upload).',
    ],
    notes: ['Requires `manageCompany` permission (`Super Admin`, `Company Admin`, or `HR Manager`).'],
  },
  {
    id: 'contacts-and-billing',
    title: 'Contact Activity, Credits, Plans & Billing',
    route: '/plans',
    routeLabel: 'Open Plans & Credits',
    requiredPermission: 'manageBilling',
    keywords: [
      'credit', 'credits', 'plan', 'plans', 'billing', 'subscription', 'upgrade',
      'top up', 'topup', 'unlock', 'contact activity', 'ledger', 'transaction', 'price',
    ],
    summary:
      'View unlocked candidate contacts in **Contact Activity** (`/contacts`) and manage subscription plans, credit top-ups, and transaction ledgers in **Plans & Credits** (`/plans`).',
    steps: [
      'Each unique contact unlock spends **1 credit** once per company (duplicate-safe).',
      'Track follow-up statuses and notes for unlocked candidates on **Contact Activity** (`/contacts`).',
      'Upgrade plans or purchase `+50 Credits` / `+150 Credits` packs on **Plans & Credits** (`/plans`) (`manageBilling` required).',
    ],
    notes: ['Only `Super Admin` and `Company Admin` can manage billing. `Hiring Manager` cannot unlock contacts.'],
  },
  {
    id: 'dashboard-analytics',
    title: 'Dashboard & Hiring Analytics',
    route: '/dashboard',
    routeLabel: 'Open Dashboard',
    requiredPermission: 'viewCandidates',
    keywords: [
      'dashboard', 'analytics', 'metrics', 'kpi', 'chart', 'charts', 'report',
      'reports', 'stats', 'command center', 'top matches', 'funnel',
    ],
    summary:
      'Monitor total available candidates, shortlisted count, active jobs, unlocked contacts, pipeline charts, top matches, and Job360 sync status on **Dashboard** (`/dashboard`).',
    steps: [
      'Open **Dashboard** (`/dashboard`) from the sidebar.',
      'Click any KPI card to jump straight to the matching workspace module.',
    ],
    notes: [],
  },
  {
    id: 'notifications-settings-team-job360',
    title: 'Notifications, Team/RBAC Management & Job360 Sync Settings',
    route: '/settings',
    routeLabel: 'Open Settings',
    requiredPermission: null,
    keywords: [
      'notification', 'notifications', 'alerts', 'unread', 'settings', 'account settings',
      'team', 'invite', 'member', 'user', 'users', 'rbac', 'role', 'roles', 'permission',
      'permissions', 'job360 api', 'sync', 'webhook', 'sandbox', 'security', 'change password',
    ],
    summary:
      'Track alerts in **Notifications** (`/notifications`) and manage Account & Security, Users & RBAC Roles, Notification Preferences, and Job360 API Integration in **Settings** (`/settings`).',
    steps: [
      '**Notifications (`/notifications`):** Filter All/Unread alerts and click **Mark All Read**.',
      '**Team & RBAC (`/settings`):** View team members and invite new users (`manageUsers` required).',
      '**Job360 API (`/settings`):** Configure sync frequency, webhook URL, consent enforcement, trigger manual sync, and review sync logs (`manageJob360Api` required).',
    ],
    notes: [],
  },
];

export function getFrontendKnowledgeForRoute(route = '') {
  const clean = String(route || '').split('?')[0];
  if (clean.startsWith('/candidates/')) {
    return FRONTEND_PLATFORM_KNOWLEDGE.find((i) => i.id === 'candidate-profile-resume-consent');
  }
  return FRONTEND_PLATFORM_KNOWLEDGE.find((i) => i.route === clean) || null;
}

export function searchFrontendKnowledge(query = '', userRole = 'Recruiter', pageContext = {}, history = []) {
  const raw = String(query || '').toLowerCase();
  const recentUserText = (history || [])
    .filter((m) => m.role === 'user')
    .slice(-2)
    .map((m) => String(m.content || '').toLowerCase())
    .join(' ');

  const isFollowUp =
    /\b(this|that|it|there|more|step|how|who|can i|what about|permission|take me)\b/i.test(raw) &&
    raw.split(/\s+/).length <= 10;

  const searchSpace = isFollowUp && recentUserText ? `${raw} ${recentUserText}` : raw;
  const currentItem = getFrontendKnowledgeForRoute(pageContext?.route);
  const perms = ROLE_PERMISSIONS[userRole] || ROLE_PERMISSIONS.Recruiter;

  const scored = FRONTEND_PLATFORM_KNOWLEDGE.map((item) => {
    let score = 0;
    for (const kw of item.keywords) {
      if (raw.includes(kw)) score += kw.includes(' ') ? 5 : 3;
      else if (searchSpace.includes(kw)) score += 1.5;
    }
    if (item.title.toLowerCase().split(/\W+/).some((w) => w.length > 3 && raw.includes(w))) {
      score += 2;
    }
    if (currentItem && currentItem.id === item.id) {
      if (/\b(this page|here|current page|what can i do|how do i use this)\b/i.test(raw)) score += 8;
      else if (isFollowUp) score += 2;
    }
    const allowed = item.requiredPermission ? Boolean(perms[item.requiredPermission]) : true;
    return { item, score, allowed };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0 && currentItem) {
    const allowed = currentItem.requiredPermission ? Boolean(perms[currentItem.requiredPermission]) : true;
    return [{ item: currentItem, score: 1, allowed }];
  }

  return scored.slice(0, 3);
}
