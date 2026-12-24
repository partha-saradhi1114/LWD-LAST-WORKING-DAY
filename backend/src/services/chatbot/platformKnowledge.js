import { ROLE_PERMISSIONS, hasPermission } from '../../config/permissions.js';

export const PLATFORM_KNOWLEDGE_ITEMS = [
  {
    id: 'platform-overview',
    title: 'LWD & Job360 Platform Overview',
    audience: 'all',
    route: '/dashboard',
    routeLabel: 'Open Dashboard',
    keywords: [
      'what is lwd', 'what is job360', 'how does this work', 'platform', 'overview',
      'features', 'website', 'help', 'guide', 'navigation', 'menu', 'theme', 'dark mode', 'light mode',
    ],
    summary:
      'LWD (Last Working Day) is an enterprise employer hiring workspace synchronized with the Job360 candidate network to discover verified, notice-ready talent with consent-first privacy and RBAC.',
    steps: [
      'Browse consented Job360 candidates and filter by skills, role, notice period (LWD), experience, salary, and location in **Candidate Database** (`/candidates`).',
      'Save top profiles into folders in **Shortlists** (`/shortlists`) and track interview stages in **Applications** (`/applications`).',
      'Unlock verified candidate email and phone numbers using duplicate-safe credits in **Contact Activity** (`/contacts`) and **Plans & Credits** (`/plans`).',
      'Configure team RBAC roles, company branding, and Job360 API synchronization in **Company Profile** (`/company`) and **Settings** (`/settings`).',
    ],
    notes: [
      'You can switch between 4 light/dark themes anytime using the **Theme Switcher** button in the top navigation bar.',
    ],
  },
  {
    id: 'auth-register-login',
    title: 'Registration, Login, OTP & Password Reset',
    audience: 'all',
    route: '/login',
    routeLabel: 'Go to Sign In',
    requiredPermission: null,
    keywords: [
      'login', 'sign in', 'signin', 'register', 'signup', 'sign up', 'account',
      'otp', 'verify', 'password', 'forgot password', 'reset password', 'create account',
      'jwt', 'authentication', 'candidate login', 'candidate register', 'candidate registration',
    ],
    summary:
      'Authentication uses JWT + work-email OTP verification for employer workspace accounts (`Company Admin`, `Super Admin`, `HR Manager`, `Recruiter`, `Hiring Manager`).',
    steps: [
      '**Employer Registration (`/register`):** Enter Full Name, Company Name, Work Email, Password (minimum 8 characters), and Role, then submit to receive a 6-digit OTP to verify your work email. Creating a company automatically provisions a Growth Pro workspace with 250 starting credits.',
      '**Sign In (`/login`):** Enter your registered email and password to receive a JWT session and enter `/candidates`.',
      '**Password Recovery (`/forgot-password` & `/reset-password`):** Request a reset token on `/forgot-password` and set a new password (min 8 chars) on `/reset-password`.',
    ],
    notes: [
      'Note for **Candidates**: This LWD portal is the **Employer Hiring Workspace**. Candidate accounts, registration, and login are managed on the **Job360** candidate portal—not inside this employer login screen.',
    ],
  },
  {
    id: 'candidate-profile-resume-consent',
    title: 'Candidate Profiles, Resume Viewing & Consent Rules',
    audience: 'both',
    route: '/candidates',
    routeLabel: 'Browse Candidate Database',
    requiredPermission: 'viewCandidates',
    keywords: [
      'candidate profile', 'create profile', 'edit profile', 'resume', 'upload resume',
      'cv', 'consent', 'privacy', 'discoverable', 'visibility', 'salary consent',
      'view resume', 'unlock contact', 'phone', 'email', 'contact details',
    ],
    summary:
      'Candidate profiles and resumes are synchronized from the Job360 network and strictly governed by candidate consent flags (`discoverableInLwd`, `allowResumeView`, `allowContactUnlock`, `shareCurrentSalary`).',
    steps: [
      '**Viewing a Candidate Profile (`/candidates/:id`):** Click any candidate name or **View Profile** to inspect skills, employment history, education, notice period/LWD date, and match score.',
      '**Viewing a Resume:** Click **View Resume** on a candidate card or profile (`viewResumes` permission required). If `allowResumeView` is disabled by the candidate, resume details stay restricted.',
      '**Unlocking Contact Details:** Click **Unlock** to reveal email and phone (`unlockContacts` permission required). Unlocking costs **1 credit once per company**—duplicate views are free.',
    ],
    notes: [
      'Note for **Candidates**: Profile creation, profile editing, resume uploads, and consent toggles happen on the **Job360** candidate portal and sync to LWD via REST/webhook. There is no candidate self-service resume upload page inside this LWD employer portal.',
    ],
  },
  {
    id: 'candidate-search-filtering',
    title: 'Candidate Search & Filtering',
    audience: 'both',
    route: '/candidates',
    routeLabel: 'Open Candidate Search',
    requiredPermission: 'viewCandidates',
    keywords: [
      'find candidate', 'search candidate', 'filter', 'job search', 'skills',
      'experience', 'location', 'notice period', 'lwd', 'salary', 'work mode',
      'remote', 'hybrid', 'onsite', 'verified', 'sort', 'grid view', 'list view',
    ],
    summary:
      'Search and filter consented Job360 candidates in real time by skills, job role, location, experience, salary, notice period (LWD), work mode, qualifications, certifications, and verification status.',
    steps: [
      'Use the top search bar on **Candidate Database** (`/candidates`) for names, skills, designations, companies, or Job360 IDs (`J360-...`) and pick a Location.',
      'Refine with the left **Filter Candidates** panel (Experience buckets/range, Preferred Location, Expected Salary LPA, Qualification, Notice Period/LWD, Quick Skills, and **More Filters**).',
      'Or ask **LWD TalentMate** in plain English (e.g., *"Find React and Node devs in Bengaluru under 30 days notice"*) to automatically filter the Candidate List.',
      'Use the top tabs (`All`, `Recently Active`, `Shortlisted`, `Updated`, `LWD ≤15d`) and **Sort by** (`Most Relevant`, `Recently Active`, `Recently Updated`, `Experience`, `Expected Salary`).',
    ],
    notes: [
      'Note for **Candidates**: Job searching and filtering for open jobs happens on the Job360 candidate platform; inside LWD, employers search candidate profiles.',
    ],
  },
  {
    id: 'jobs-management',
    title: 'Job Postings Creation & Management',
    audience: 'employer',
    route: '/jobs',
    routeLabel: 'Go to Job Postings',
    requiredPermission: 'manageJobs',
    keywords: [
      'job', 'jobs', 'job posting', 'post a job', 'create job', 'edit job',
      'archive job', 'delete job', 'jd', 'job description', 'openings', 'active jobs',
      'apply for job', 'job application',
    ],
    summary:
      'Create, edit, filter, archive, or delete job postings in **Job Postings Management** (`/jobs`) with `manageJobs` permission (`Super Admin`, `Company Admin`, `HR Manager`, `Recruiter`).',
    steps: [
      'Open **Job Postings** (`/jobs`) from the left sidebar.',
      'Click **Create Job Posting** (or ask LWD TalentMate to *"Draft a JD..."* and click **Open in New Job Form**).',
      'Fill in Title, Department, Location, Work Mode (`Hybrid`/`Remote`/`Onsite`), Employment Type, Experience, Notice Period, Negotiation, Salary Range, Skills, Status (`Active`/`Paused`/`Archived`), and Description.',
      'Click **Save** to publish to MongoDB, or edit/archive existing openings anytime.',
    ],
    notes: [
      '`Hiring Manager` has read-only access to jobs (`manageJobs: false`).',
      'Candidate job applications flow in from Job360 (`Job360 Auto-Apply` / `Job360 Matched`) into the **Applications** page (`/applications`).',
    ],
  },
  {
    id: 'applications-pipeline-interviews',
    title: 'Applications Tracking, Pipeline & Interview Stages',
    audience: 'both',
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
      'Track and advance candidate applications across 7 pipeline stages in **Applications & Hiring Pipeline** (`/applications`) using List or Kanban Board view.',
    steps: [
      'Open **Applications** (`/applications`) and filter by Job Posting or Stage (`Applied`, `Screening`, `Technical Interview`, `HR Round`, `Offer`, `Hired`, `Rejected`).',
      'Switch between **List** and **Board** (Kanban) views to inspect candidate timelines and stage history.',
      'Update a candidate\'s stage and save **Recruiter Notes** (requires `manageApplications`, available to all 5 employer roles).',
      'To mark outreach as `Interview Scheduled`, update the candidate\'s **Follow-up Status** on **Contact Activity** (`/contacts`).',
      'For **Interview Preparation**: Open any candidate profile (`/candidates/:id`) and ask LWD TalentMate to *"Analyze this candidate fit and suggest interview questions"* for tailored screening questions based on their skills and notice period.',
    ],
    notes: [
      '**Important Availability Note:** LWD tracks interview stages (`Technical Interview`, `HR Round`), outreach status (`Interview Scheduled`), recruiter notes, and timeline dates. Automated calendar booking and **interview video/audio recordings** are **not available** in the current LWD platform.',
    ],
  },
  {
    id: 'shortlists-folders',
    title: 'Candidate Shortlisting & Talent Folders',
    audience: 'employer',
    route: '/shortlists',
    routeLabel: 'Open Shortlists',
    requiredPermission: 'manageShortlists',
    keywords: [
      'shortlist', 'shortlists', 'shortlisted', 'folder', 'folders', 'save candidate',
      'bookmark', 'talent folder', 'finalist', 'on hold', 'notes',
    ],
    summary:
      'Organize saved candidates into custom hiring folders with status labels (`Saved`, `Contacted`, `Interviewing`, `Finalist`, `On Hold`) and team notes in **Shortlists** (`/shortlists`).',
    steps: [
      'Click **Shortlist** on any candidate card in **Candidate Database** (`/candidates`) or on `/candidates/:id` to add them to a folder.',
      'Open **Shortlists** (`/shortlists`) to create new folders via the **Create Folder** form.',
      'Filter by folder on the left rail, update shortlist status, or edit team notes.',
    ],
    notes: [
      'All 5 employer roles (`Super Admin`, `Company Admin`, `HR Manager`, `Recruiter`, `Hiring Manager`) have `manageShortlists` permission.',
    ],
  },
  {
    id: 'company-profile',
    title: 'Company Profile Management & Logo Upload',
    audience: 'employer',
    route: '/company',
    routeLabel: 'Open Company Profile',
    requiredPermission: 'manageCompany',
    keywords: [
      'company', 'company profile', 'branding', 'logo', 'cloudinary', 'verification',
      'website', 'industry', 'company size', 'description',
    ],
    summary:
      'Manage your organization\'s public Job360 employer profile, verification badge, and Cloudinary-hosted company logo in **Company Profile** (`/company`).',
    steps: [
      'Open **Company Profile** (`/company`) from the sidebar.',
      'Edit Company Name, Industry, Size, Website, Location, and Description, then click **Save Changes**.',
      'Click **Upload Logo (Cloudinary)** to upload a logo image (requires `CLOUDINARY_*` credentials configured in backend `.env`).',
    ],
    notes: [
      'Requires `manageCompany` permission (`Super Admin`, `Company Admin`, or `HR Manager`). `Recruiter` and `Hiring Manager` have read-only access.',
    ],
  },
  {
    id: 'contacts-and-billing',
    title: 'Contact Activity, Credits, Plans & Billing',
    audience: 'employer',
    route: '/plans',
    routeLabel: 'Open Plans & Credits',
    requiredPermission: 'manageBilling',
    keywords: [
      'credit', 'credits', 'plan', 'plans', 'billing', 'subscription', 'upgrade',
      'top up', 'topup', 'unlock', 'contact activity', 'ledger', 'transaction', 'price',
    ],
    summary:
      'Manage subscription tiers, instant credit top-ups, and duplicate-safe contact unlock history across **Plans & Credits** (`/plans`) and **Contact Activity** (`/contacts`).',
    steps: [
      '**Unlocking Contacts:** Each unique candidate contact unlock deducts **1 credit** atomically (`unlockContacts` permission). Re-viewing an already unlocked candidate in **Contact Activity** (`/contacts`) is free.',
      '**Tracking Outreach (`/contacts`):** Copy unlocked email/phone, update follow-up status (`Unlocked — Pending Outreach`, `Email Sent`, `Awaiting Reply`, `Interview Scheduled`, `Offer Discussion`, `Closed / Not Interested`), and save outreach notes.',
      '**Upgrading Plans & Top-Ups (`/plans`):** `Super Admin` and `Company Admin` (`manageBilling`) can upgrade plans or add credit packs (`+50 Credits` / `+150 Credits`) and inspect the transaction ledger.',
    ],
    notes: [
      '`Hiring Manager` cannot unlock contacts (`unlockContacts: false`). Only `Super Admin` and `Company Admin` can manage plans and billing.',
    ],
  },
  {
    id: 'dashboard-analytics',
    title: 'Dashboard & Hiring Analytics',
    audience: 'employer',
    route: '/dashboard',
    routeLabel: 'Open Dashboard',
    requiredPermission: 'viewCandidates',
    keywords: [
      'dashboard', 'analytics', 'metrics', 'kpi', 'chart', 'charts', 'report',
      'reports', 'stats', 'command center', 'top matches', 'funnel',
    ],
    summary:
      'The **Dashboard** (`/dashboard`) provides an executive overview of available Job360 candidates, shortlisted counts, active jobs, unlocked contacts, pipeline charts, top candidate matches, and recent Job360 sync status.',
    steps: [
      'Click **Dashboard** in the left sidebar.',
      'Review the 4 KPI sparkline cards (click any card to jump directly to `/candidates`, `/shortlists`, `/jobs`, or `/contacts`).',
      'Inspect the pipeline & notice-period charts, Top Candidate Matches, and latest Job360 sync log.',
    ],
    notes: [],
  },
  {
    id: 'notifications-settings-team-job360',
    title: 'Notifications, Team/RBAC Management & Job360 Sync Settings',
    audience: 'both',
    route: '/settings',
    routeLabel: 'Open Settings',
    requiredPermission: null,
    keywords: [
      'notification', 'notifications', 'alerts', 'unread', 'settings', 'account settings',
      'team', 'invite', 'member', 'user', 'users', 'rbac', 'role', 'roles', 'permission',
      'permissions', 'job360 api', 'sync', 'webhook', 'sandbox', 'security', 'change password',
    ],
    summary:
      'Manage alerts in **Notifications** (`/notifications`) and configure Account & Security, Users & RBAC Roles, Notification Preferences, and Job360 API Integration in **Settings** (`/settings`).',
    steps: [
      '**Notifications (`/notifications`):** View all or unread alerts (Job360 syncs, LWD matches, application updates, credit notices) and click **Mark All Read**.',
      '**Account & Security (`/settings` -> Account tab):** View your signed-in profile, role, OTP status, and password settings.',
      '**Team & RBAC (`/settings` -> Users & RBAC Roles tab):** View team members and the 5-role permission matrix. `Super Admin` and `Company Admin` (`manageUsers`) can invite new team members (`Name`, `Email`, `Role`, `Department`).',
      '**Job360 API Integration (`/settings` -> Job360 API Integration tab):** `Super Admin` and `Company Admin` (`manageJob360Api`) can configure API Base URL, Webhook URL, Sync Frequency, Enforce Consent, trigger a **Manual Sync**, and inspect Sync Logs.',
    ],
    notes: [
      'In development/non-production environments, you can also preview the 5 RBAC roles using the **Preview RBAC Role Switcher** in the top-right profile menu.',
    ],
  },
];

export function getPermissionsForRole(role) {
  return ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.Recruiter;
}

export function getKnowledgeItemForRoute(route = '') {
  const clean = String(route || '').split('?')[0];
  if (clean.startsWith('/candidates/')) {
    return PLATFORM_KNOWLEDGE_ITEMS.find((i) => i.id === 'candidate-profile-resume-consent');
  }
  return PLATFORM_KNOWLEDGE_ITEMS.find((i) => i.route === clean) || null;
}

export function searchPlatformKnowledge(query = '', userRole = 'Recruiter', pageContext = {}, history = []) {
  const raw = String(query || '').toLowerCase();
  const recentUserText = (history || [])
    .filter((m) => m.role === 'user')
    .slice(-2)
    .map((m) => String(m.content || '').toLowerCase())
    .join(' ');

  const isFollowUp =
    /\b(this|that|it|there|same|more|step|how|who|can i|what about|permission|take me)\b/i.test(raw) &&
    raw.split(/\s+/).length <= 10;

  const searchSpace = isFollowUp && recentUserText ? `${raw} ${recentUserText}` : raw;
  const currentRouteItem = getKnowledgeItemForRoute(pageContext?.route);

  const scored = PLATFORM_KNOWLEDGE_ITEMS.map((item) => {
    let score = 0;
    for (const kw of item.keywords) {
      if (raw.includes(kw)) score += kw.includes(' ') ? 5 : 3;
      else if (searchSpace.includes(kw)) score += 1.5;
    }
    if (item.title.toLowerCase().split(/\W+/).some((w) => w.length > 3 && raw.includes(w))) {
      score += 2;
    }
    if (currentRouteItem && currentRouteItem.id === item.id) {
      if (/\b(this page|here|current page|what can i do|how do i use this)\b/i.test(raw)) {
        score += 8;
      } else if (isFollowUp) {
        score += 2;
      }
    }
    const allowed = item.requiredPermission ? hasPermission(userRole, item.requiredPermission) : true;
    return { item, score, allowed };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0 && currentRouteItem) {
    const allowed = currentRouteItem.requiredPermission
      ? hasPermission(userRole, currentRouteItem.requiredPermission)
      : true;
    return [{ item: currentRouteItem, score: 1, allowed }];
  }

  return scored.slice(0, 3);
}

export function getRolePermissionMatrixSummary() {
  return Object.entries(ROLE_PERMISSIONS).map(([role, perms]) => ({
    role,
    allowedPermissions: Object.entries(perms)
      .filter(([, allowed]) => Boolean(allowed))
      .map(([key]) => key),
  }));
}
