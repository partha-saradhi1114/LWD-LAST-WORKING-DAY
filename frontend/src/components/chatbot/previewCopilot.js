import {
  extractFiltersLocal,
  filterCandidatesList,
  hasExtractedSearchFilters,
  rankCandidatesByRelevance,
} from '../../utils/candidateSearch.js';
import {
  getFrontendKnowledgeForRoute,
  searchFrontendKnowledge,
} from './platformKnowledge.js';
import {
  isGibberishToken,
  isGreetingOnly,
  isIrrelevantMessage,
  isKnownRoleOrSkillToken,
  validateCustomLocationInput,
  validateCustomRoleInput,
} from './inputGuard.js';

export { extractFiltersLocal };

export const ROLE_QUICK_REPLIES = [
  { label: 'Java Developer', value: 'Java Developer', kind: 'role' },
  { label: 'Python Developer', value: 'Python Developer', kind: 'role' },
  { label: 'React Developer', value: 'React Developer', kind: 'role' },
  { label: 'Node.js Developer', value: 'Node.js Developer', kind: 'role' },
  { label: 'UI/UX Designer', value: 'UI/UX Designer', kind: 'role' },
  { label: 'Other', value: '__OTHER_ROLE__', kind: 'other_role' },
];

export const LOCATION_QUICK_REPLIES = [
  { label: 'Hyderabad', value: 'Hyderabad', kind: 'location' },
  { label: 'Bengaluru', value: 'Bengaluru', kind: 'location' },
  { label: 'Chennai', value: 'Chennai', kind: 'location' },
  { label: 'Pune', value: 'Pune', kind: 'location' },
  { label: 'Mumbai', value: 'Mumbai', kind: 'location' },
  { label: 'Remote', value: 'Remote', kind: 'location' },
  { label: 'All Locations', value: '__ANY_LOCATION__', kind: 'any_location' },
  { label: 'Other', value: '__OTHER_LOCATION__', kind: 'other_location' },
];

const EMPTY_FILTERS = {
  query: '',
  jobRole: '',
  location: '',
  skills: [],
  workMode: '',
  noticeMaxDays: '',
  noticeMinDays: '',
  minExp: '',
  maxExp: '',
  minSalary: '',
  maxSalary: '',
  salaryRange: '',
  resumeOnly: false,
  verifiedOnly: false,
  shortlistedOnly: false,
};

function hasAnyFilter(f = {}) {
  return hasExtractedSearchFilters(f) || Boolean(String(f.query || '').trim());
}

function normalizeUiFiltersToSearchFilters(ui = {}) {
  return {
    ...EMPTY_FILTERS,
    query: ui.query || '',
    jobRole: ui.jobRole || '',
    location: ui.location || '',
    skills: Array.isArray(ui.skills) ? ui.skills : [],
    workMode: ui.workMode || '',
    noticeMaxDays:
      ui.noticePeriod !== undefined && ui.noticePeriod !== '' && ui.noticePeriod !== '60+'
        ? String(ui.noticePeriod)
        : ui.noticeMaxDays !== undefined
          ? String(ui.noticeMaxDays)
          : '',
    noticeMinDays: ui.noticePeriod === '60+' ? '60' : ui.noticeMinDays !== undefined ? String(ui.noticeMinDays) : '',
    minExp: ui.minExp !== undefined ? String(ui.minExp) : '',
    maxExp: ui.maxExp !== undefined ? String(ui.maxExp) : '',
    minSalary: ui.minSalary !== undefined ? String(ui.minSalary) : '',
    maxSalary: ui.maxSalary !== undefined ? String(ui.maxSalary) : '',
    salaryRange: ui.salaryRange || '',
    resumeOnly: Boolean(ui.resumeOnly),
    verifiedOnly: Boolean(ui.verifiedOnly),
    shortlistedOnly: Boolean(ui.shortlistedOnly),
  };
}

function formatFilterSummary(filters = {}) {
  return [
    filters.jobRole ? `Role: ${filters.jobRole}` : '',
    filters.skills?.length ? `Skills: ${filters.skills.join(', ')}` : '',
    filters.location ? `Location: ${filters.location}` : '',
    filters.workMode ? `Mode: ${filters.workMode}` : '',
    filters.minExp && filters.maxExp
      ? `Exp: ${filters.minExp}–${filters.maxExp} yrs`
      : filters.minExp
        ? `Exp ≥ ${filters.minExp} yrs`
        : filters.maxExp
          ? `Exp ≤ ${filters.maxExp} yrs`
          : '',
    filters.minSalary && filters.maxSalary
      ? `Salary: ₹${filters.minSalary}–${filters.maxSalary} LPA`
      : filters.maxSalary
        ? `Salary ≤ ₹${filters.maxSalary} LPA`
        : filters.minSalary
          ? `Salary ≥ ₹${filters.minSalary} LPA`
          : '',
    filters.noticeMaxDays !== '' && filters.noticeMaxDays !== undefined
      ? Number(filters.noticeMaxDays) === 0
        ? 'Immediate Joiner'
        : `Notice ≤ ${filters.noticeMaxDays}d`
      : filters.noticeMinDays
        ? `Notice ≥ ${filters.noticeMinDays}d`
        : '',
    filters.query ? `Keywords: "${filters.query}"` : '',
  ].filter(Boolean);
}

function isPlatformGuideQuery(text = '', history = []) {
  const lower = String(text || '').toLowerCase().trim();
  if (
    /\b(how do|how does|how can|how to|where do|where does|where can|where is|where are|what is|what are|what can|which page|who can|explain|guide|walk me through|steps to|can i|can a|can candidates|am i allowed|does lwd|does job360|is there|are there|available on|this page|current page|take me to|navigate to|go to|open the)\b/i.test(
      lower
    )
  ) {
    return true;
  }
  if (
    /\b(register|registration|sign up|signup|login|sign in|otp|forgot password|reset password|upload(?:ing)?(?:\s+\w+){0,2}\s+(?:resume|cv)|resume\s+upload|create(?:\s+\w+){0,2}\s+profile|edit(?:\s+\w+){0,2}\s+profile|interview recording|recordings?|schedule interview|interview scheduling|interview prep|preparation|company profile|upload logo|cloudinary|invite|team member|rbac|permission|billing|upgrade plan|top ?up|notifications?|settings?|webhook|job360 sync|dashboard|analytics|charts?|reports?)\b/i.test(
      lower
    )
  ) {
    return true;
  }
  const lastAssistant = [...(history || [])].reverse().find((m) => m.role === 'assistant');
  if (
    lastAssistant &&
    ['platform_guide', 'account_overview', 'workspace_help', 'pipeline_summary'].includes(lastAssistant.intent) &&
    /\b(it|that|this|there|more|next|who|which role|details|how|why)\b/i.test(lower) &&
    !hasExtractedSearchFilters(extractFiltersLocal(text))
  ) {
    return true;
  }
  return false;
}

function isRefinementMessage(text = '', parsed = {}, baseFilters = {}) {
  if (!hasAnyFilter(baseFilters)) return false;
  const lower = String(text || '').toLowerCase().trim();
  const hasNewRoleOrSkill = Boolean(parsed.jobRole || parsed.skills?.length || parsed.query);
  const hasModifierCue =
    /\b(only|just|also|add|plus|retain|retaining|keep|instead|change|switch|narrow|refine|filter by|with at least|above|under|within|below|max|min)\b/i.test(
      lower
    );

  if (!hasNewRoleOrSkill && hasExtractedSearchFilters(parsed)) return true;
  if (hasModifierCue) return true;
  return false;
}

function mergeFilters(base = {}, incoming = {}, { appendSkills = false, clearLocOnRemote = false } = {}) {
  const merged = { ...EMPTY_FILTERS, ...base };
  if (incoming.jobRole) merged.jobRole = incoming.jobRole;
  if (Array.isArray(incoming.skills) && incoming.skills.length > 0) {
    merged.skills = appendSkills
      ? Array.from(new Set([...(merged.skills || []), ...incoming.skills]))
      : incoming.skills;
  }
  if (incoming.location) {
    merged.location = incoming.location;
    if (merged.workMode === 'Remote' && incoming.workMode !== 'Remote') {
      merged.workMode = '';
    }
  }
  if (incoming.workMode) {
    merged.workMode = incoming.workMode;
    if (clearLocOnRemote && incoming.workMode === 'Remote') merged.location = '';
  }
  if (incoming.noticeMaxDays !== '' && incoming.noticeMaxDays !== undefined) {
    merged.noticeMaxDays = String(incoming.noticeMaxDays);
    merged.noticeMinDays = '';
  }
  if (incoming.noticeMinDays !== '' && incoming.noticeMinDays !== undefined) {
    merged.noticeMinDays = String(incoming.noticeMinDays);
    merged.noticeMaxDays = '';
  }
  if (incoming.minExp !== '' && incoming.minExp !== undefined) merged.minExp = String(incoming.minExp);
  if (incoming.maxExp !== '' && incoming.maxExp !== undefined) merged.maxExp = String(incoming.maxExp);
  if (incoming.minSalary !== '' && incoming.minSalary !== undefined) merged.minSalary = String(incoming.minSalary);
  if (incoming.maxSalary !== '' && incoming.maxSalary !== undefined) merged.maxSalary = String(incoming.maxSalary);
  if (incoming.salaryRange) merged.salaryRange = incoming.salaryRange;
  if (incoming.resumeOnly) merged.resumeOnly = true;
  if (incoming.verifiedOnly) merged.verifiedOnly = true;
  if (incoming.shortlistedOnly) merged.shortlistedOnly = true;
  if (incoming.query) merged.query = incoming.query;
  return merged;
}

function validateParsedSearchQuery(message = '', parsed = {}) {
  const q = String(parsed.query || '').trim();
  if (!q) return { valid: true };
  if (/^J360-/i.test(q)) return { valid: true };

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.some((t) => isGibberishToken(t))) {
    return { valid: false, badQuery: q };
  }

  const mentionsRoleNoun = /\b(devs?|developers?|devlopers?|engineers?|designers?|analysts?|managers?|architects?|specialists?|leads?|role)\b/i.test(
    message
  );
  if (mentionsRoleNoun && parsed.skills.length === 0 && !parsed.jobRole) {
    const hasValidTerm = tokens.some((t) => isKnownRoleOrSkillToken(t));
    if (!hasValidTerm) {
      return { valid: false, badQuery: q };
    }
  }
  return { valid: true };
}

function buildSearchPayload(candidates, nextFilters, isCandidateShortlisted, askLocation = false) {
  const filtered = filterCandidatesList(candidates, nextFilters, isCandidateShortlisted);
  const matches = rankCandidatesByRelevance(filtered, nextFilters);
  const filterTags = formatFilterSummary(nextFilters);
  const filterLine = filterTags.length ? ` (${filterTags.join(' • ')})` : '';
  const top5 = matches.slice(0, 5);
  const lines = top5.map(
    (c, i) =>
      `${i + 1}. **${c.name}** — ${c.designation} (${c.matchScore ? `${c.matchScore}% match, ` : ''}${c.experienceYears} yrs, ${c.location}, ${c.noticePeriodDays}d)`
  );

  const counts = {
    all: matches.length,
    active: matches.filter((c) => c.lastActiveMinutes <= 360).length,
    shortlisted: matches.filter((c) => isCandidateShortlisted(c.id)).length,
    updated: matches.filter((c) => c.lastUpdatedDays <= 2).length,
    available: matches.filter((c) => c.noticePeriodDays <= 15).length,
  };

  const remaining = Math.max(0, matches.length - top5.length);
  let reply;
  if (askLocation) {
    const prefix = matches.length === 0
      ? `Applied filter${filterLine} — currently **0** matching candidates.`
      : `Found **${matches.length}** candidate${matches.length === 1 ? '' : 's'}${filterLine} and updated the Candidate List.`;
    reply = `${prefix}\n\n**Which location do you prefer?** Choose a city below or type a custom location.`;
  } else if (matches.length === 0) {
    reply = `**No matching candidates found**${filterLine}. Try broadening your job role, skills, location, or notice period.`;
  } else {
    const footerLine =
      remaining > 0
        ? `Showing top **5** of **${matches.length}** matching candidates. Click **View More** below to see the remaining **${remaining}**, or refine further.`
        : `The Candidate List has been updated automatically. You can refine further (e.g., *"only 3+ years experience"* or *"under 15 days notice"*).`;
    reply = [
      `Found **${matches.length}** matching candidate${matches.length === 1 ? '' : 's'}${filterLine}:`,
      '',
      ...lines,
      '',
      footerLine,
    ].join('\n');
  }

  return {
    intent: 'search_candidates',
    reply,
    mode: 'preview',
    actions: [
      {
        type: 'APPLY_CANDIDATE_FILTERS',
        label: `Apply Filters (${matches.length} match${matches.length === 1 ? '' : 'es'})`,
        payload: nextFilters,
      },
    ],
    citations: top5.map((c) => ({ type: 'candidate', id: c.id, label: `${c.name} • ${c.designation}` })),
    quickReplies: askLocation ? LOCATION_QUICK_REPLIES : [],
    searchData: {
      filters: nextFilters,
      total: matches.length,
      counts,
      candidates: matches,
    },
    nextSessionState: {
      activeFilters: nextFilters,
      pendingQuestion: askLocation ? 'location' : null,
    },
  };
}

/**
 * Preview/offline fallback copilot using WorkspaceContext data while honoring
 * consent, RBAC rules, conversation memory, input validation, and website-wide platform knowledge.
 */
export function runPreviewCopilot({
  message,
  meta = {},
  history = [],
  sessionState = {},
  pageContext,
  workspace,
  user,
  permissions,
}) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();
  const candidates = (workspace?.candidates || []).filter((c) => c.consent?.discoverableInLwd !== false);
  const jobs = workspace?.jobs || [];
  const applications = workspace?.applications || [];
  const shortlists = workspace?.shortlists || [];
  const contacts = workspace?.contacts || [];
  const isCandidateShortlisted = workspace?.isCandidateShortlisted || (() => false);

  const baseFilters = pageContext?.currentFilters
    ? normalizeUiFiltersToSearchFilters(pageContext.currentFilters)
    : { ...EMPTY_FILTERS, ...(sessionState.activeFilters || {}) };
  const pendingQuestion = sessionState.pendingQuestion || null;

  // 1. Custom "Other" role/location submissions
  if (meta?.otherType === 'role') {
    const check = validateCustomRoleInput(text);
    if (!check.valid) {
      return {
        intent: 'clarification',
        reply: check.message,
        mode: 'preview',
        actions: [],
        citations: [],
        quickReplies: ROLE_QUICK_REPLIES,
        nextSessionState: { activeFilters: baseFilters, pendingQuestion: 'role' },
      };
    }
    const parsed = extractFiltersLocal(check.value);
    const nextFilters = {
      ...EMPTY_FILTERS,
      ...parsed,
      query: !parsed.skills?.length && !parsed.jobRole ? parsed.query || check.value : parsed.query,
    };
    const askLocation = !nextFilters.location && nextFilters.workMode !== 'Remote';
    return buildSearchPayload(candidates, nextFilters, isCandidateShortlisted, askLocation);
  }

  if (meta?.otherType === 'location') {
    const check = validateCustomLocationInput(text);
    if (!check.valid) {
      return {
        intent: 'clarification',
        reply: check.message,
        mode: 'preview',
        actions: [],
        citations: [],
        quickReplies: LOCATION_QUICK_REPLIES,
        nextSessionState: { activeFilters: baseFilters, pendingQuestion: 'location' },
      };
    }
    const parsedLoc = extractFiltersLocal(check.value);
    const resolvedLocation = parsedLoc.location || check.value;
    const nextFilters = mergeFilters(baseFilters, {
      location: parsedLoc.workMode === 'Remote' ? '' : resolvedLocation,
      workMode: parsedLoc.workMode || baseFilters.workMode,
    });
    return buildSearchPayload(candidates, nextFilters, isCandidateShortlisted, false);
  }

  // 2. "All Locations" or explicit filter reset
  if (text === '__ANY_LOCATION__' || /\b(any|all)\s+locations?\b/i.test(lower)) {
    const nextFilters = { ...baseFilters, location: '' };
    if (nextFilters.workMode === 'Remote') nextFilters.workMode = '';
    return buildSearchPayload(candidates, nextFilters, isCandidateShortlisted, false);
  }

  if (/^(?:clear|reset|remove)\s+(?:all\s+)?(?:filters?|search)$/i.test(lower)) {
    const nextFilters = { ...EMPTY_FILTERS };
    const payload = buildSearchPayload(candidates, nextFilters, isCandidateShortlisted, false);
    return {
      ...payload,
      reply: 'Cleared all active candidate filters. **What kind of candidates are you looking for?**',
      quickReplies: ROLE_QUICK_REPLIES,
      nextSessionState: { activeFilters: nextFilters, pendingQuestion: 'role' },
    };
  }

  // 3. Irrelevant / invalid input protection
  const irrelevantCheck = isIrrelevantMessage(text);
  if (irrelevantCheck.irrelevant) {
    return {
      intent: 'irrelevant',
      reply:
        irrelevantCheck.reason === 'invalid_role'
          ? `That doesn't appear to be a valid job role or skill on Job360. Please choose a valid role below or ask about candidates, jobs, applications, or settings (your existing filters remain unchanged).`
          : `I'm your **LWD & Job360 Recruitment Assistant**, so I can only help with hiring, candidate search, jobs, applications, and platform questions.\n\n**What kind of candidates are you looking for?** (Existing filters were not changed.)`,
      mode: 'preview',
      actions: [],
      citations: [],
      quickReplies: pendingQuestion === 'location' ? LOCATION_QUICK_REPLIES : ROLE_QUICK_REPLIES,
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  if (isGreetingOnly(text)) {
    return {
      intent: 'clarification',
      reply: `Hi **${user?.name || 'there'}**! I'm ready to help with recruitment on LWD & Job360.\n\n**What kind of candidates are you looking for?**`,
      mode: 'preview',
      actions: [],
      citations: [],
      quickReplies: pendingQuestion === 'location' ? LOCATION_QUICK_REPLIES : ROLE_QUICK_REPLIES,
      nextSessionState: { activeFilters: baseFilters, pendingQuestion: pendingQuestion || 'role' },
    };
  }

  // 4. Draft JD & Candidate Fit
  if (/\b(draft|create|write|generate)\b.*\b(jd|job|role|posting|description)\b/i.test(text)) {
    if (!permissions?.manageJobs) {
      return {
        intent: 'draft_job',
        reply: `Your role (**${user?.role || 'Recruiter'}**) does not have permission to create or manage job postings.`,
        mode: 'preview',
        actions: [],
        citations: [],
        nextSessionState: { activeFilters: baseFilters, pendingQuestion },
      };
    }
    const f = extractFiltersLocal(text);
    const skills = f.skills.length ? f.skills : ['React.js', 'Node.js', 'MongoDB'];
    const draft = {
      title: 'Full-Stack Software Engineer',
      department: 'Engineering',
      location: f.location || 'Bengaluru',
      workMode: f.workMode || 'Hybrid',
      employmentType: 'Full-time',
      experience: f.minExp || '3',
      noticePeriod: f.noticeMaxDays ? `Up to ${f.noticeMaxDays} Days` : 'Up to 30 Days (LWD)',
      negotiation: 'Negotiable',
      salaryRange: '₹12 - 20 LPA',
      skills: skills.join(', '),
      status: 'Active',
      description: `Hiring a skilled engineer (${f.workMode || 'Hybrid'} - ${f.location || 'Bengaluru'}) with hands-on expertise in ${skills.join(', ')}. Candidates serving notice (LWD) preferred.`,
    };
    return {
      intent: 'draft_job',
      reply: `Drafted a **${draft.title}** job posting (${draft.location}, ${draft.workMode}, Skills: ${draft.skills}). Click below to open it in the Job form.`,
      mode: 'preview',
      actions: [{ type: 'DRAFT_JOB', label: 'Open in New Job Form', payload: draft }],
      citations: [],
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  if (pageContext?.candidateId && /\b(fit|match|analy[sz]e|summar|compare|interview|question)\b/i.test(text)) {
    const cand = candidates.find((c) => c.id === pageContext.candidateId || c._id === pageContext.candidateId);
    if (!cand) {
      return {
        intent: 'analyze_candidate',
        reply: 'This candidate is not available or restricted by consent settings.',
        mode: 'preview',
        actions: [],
        citations: [],
        nextSessionState: { activeFilters: baseFilters, pendingQuestion },
      };
    }
    const activeJob = jobs.find((j) => j.status === 'Active');
    const candSkills = (cand.skills || []).map((s) => s.toLowerCase());
    const matched = activeJob
      ? (activeJob.skills || []).filter((s) => candSkills.some((cs) => cs.includes(s.toLowerCase())))
      : [];
    return {
      intent: 'analyze_candidate',
      reply: [
        `**${cand.name}** — ${cand.designation} (${cand.experienceYears} yrs, Notice: ${cand.noticePeriodDays} days)`,
        cand.consent?.allowResumeView === false
          ? '• Resume summary is restricted by candidate consent.'
          : `• **Skills:** ${(cand.skills || []).join(', ')}`,
        activeJob
          ? `• **Fit vs "${activeJob.title}":** Matched ${matched.length}/${activeJob.skills?.length || 0} required skills (${matched.join(', ') || 'None'}).`
          : null,
        `• **Screening Question:** Confirm exact Last Working Day (${cand.lwdDate || `${cand.noticePeriodDays} days`}) and experience with ${(cand.skills || []).slice(0, 2).join(' & ')}.`,
      ]
        .filter(Boolean)
        .join('\n'),
      mode: 'preview',
      actions: [],
      citations: [{ type: 'candidate', id: cand.id, label: cand.name }],
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  // 5. Platform Knowledge & Pipeline Summary
  const parsedFilters = extractFiltersLocal(text);
  const explicitCandidateSearchVerb =
    /\b(find|search|show|filter|list|get|fetch|pull|need|want|looking\s+for)\b.*\b(candidates?|devs?|developers?|devlopers?|engineers?|designers?|analysts?|joiners?|profiles?)\b/i.test(
      lower
    );

  if (isPlatformGuideQuery(text, history) && !explicitCandidateSearchVerb) {
    const hits = searchFrontendKnowledge(text, user?.role || 'Recruiter', pageContext, history);
    const actions = [];
    const lines = [];

    if (/\b(recording|recordings|video interview|audio interview)\b/i.test(lower)) {
      lines.push(
        '**Interview Recordings:** Interview video/audio recordings are **not available** in the current LWD / Job360 platform.',
        '• You can manage interview stages (`Technical Interview`, `HR Round`) and notes in **Applications** (`/applications`), and mark `Interview Scheduled` in **Contact Activity** (`/contacts`).'
      );
    } else if (/\b(upload(?:ing)?(?:\s+\w+){0,2}\s+(?:resume|cv)|resume\s+upload|create(?:\s+\w+){0,2}\s+profile|edit(?:\s+\w+){0,2}\s+profile)\b/i.test(lower)) {
      lines.push(
        '**Candidate Profile & Resume Uploads:** LWD is the **Employer Hiring Workspace**. Candidate profiles, resume uploads, and consent toggles are managed by candidates on the **Job360** network and synced into LWD.',
        '• Authorized employers can click **View Profile** or **View Resume** in `/candidates` when candidate consent allows it.'
      );
    } else if (hits.length > 0) {
      const primary = hits[0];
      const item = primary.item;
      lines.push(`**${item.title}**`, item.summary);
      if (!primary.allowed && item.requiredPermission) {
        lines.push(`• **Your Role (${user?.role}):** Modifying this area requires \`${item.requiredPermission}\`, which is restricted for your role.`);
      }
      if (item.steps?.length) {
        lines.push('', '**How it works:**', ...item.steps.map((s) => `• ${s}`));
      }
      if (item.notes?.length) {
        lines.push('', ...item.notes.map((n) => `• ${n}`));
      }
    }

    if (workspace && /\b(credit|plan|billing|team|notification|shortlist|application|job|role|permission|dashboard|analytics|report)\b/i.test(lower)) {
      const unread = (workspace.notifications || []).filter((n) => n.unread).length;
      lines.push(
        '',
        `**Live Workspace Context:** Role: **${user?.role || 'Guest'}** • Active Jobs: ${
          jobs.filter((j) => j.status === 'Active').length
        } • Applications: ${applications.length} • Shortlisted: ${shortlists.length} • Unlocked Contacts: ${
          contacts.length
        } • Credits: ${workspace.credits ?? 0} • Unread Alerts: ${unread}`
      );
    }

    const currentRoute = String(pageContext?.route || '').split('?')[0];
    const isAuthRoute = ['/login', '/register', '/forgot-password', '/reset-password'].includes(currentRoute);
    for (const h of hits.slice(0, 2)) {
      const target = h.item.route;
      if (target && target !== currentRoute && (!isAuthRoute || ['/login', '/register', '/forgot-password'].includes(target))) {
        actions.push({
          type: 'NAVIGATE',
          label: h.item.routeLabel || `Go to ${target}`,
          payload: { route: target },
        });
      }
    }

    return {
      intent: 'platform_guide',
      reply: lines.join('\n') || 'Ask me about any Job360 / LWD page, role permission, or workflow.',
      mode: 'preview',
      actions,
      citations: [],
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  if (
    /\b(pipeline|funnel|applications?|stage|credits?|balance)\b/i.test(text) &&
    !hasExtractedSearchFilters(parsedFilters)
  ) {
    const counts = {};
    applications.forEach((a) => {
      counts[a.stage] = (counts[a.stage] || 0) + 1;
    });
    const stageText = Object.entries(counts)
      .map(([k, v]) => `• **${k}:** ${v}`)
      .join('\n');
    return {
      intent: 'pipeline_summary',
      reply: [
        `**Workspace Summary (Preview):**`,
        `• **Active Jobs:** ${jobs.filter((j) => j.status === 'Active').length} of ${jobs.length}`,
        `• **Applications:** ${applications.length}`,
        `• **Shortlisted:** ${shortlists.length}`,
        `• **Credits Remaining:** ${workspace?.credits ?? 0}`,
        stageText ? `\n**Stages:**\n${stageText}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
      mode: 'preview',
      actions: [{ type: 'NAVIGATE', label: 'Open Applications', payload: { route: '/applications' } }],
      citations: [],
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  // 6. Location follow-up when pendingQuestion === 'location'
  if (
    pendingQuestion === 'location' &&
    !parsedFilters.skills.length &&
    !parsedFilters.jobRole &&
    parsedFilters.minExp === '' &&
    parsedFilters.maxExp === '' &&
    parsedFilters.noticeMaxDays === '' &&
    parsedFilters.minSalary === '' &&
    parsedFilters.maxSalary === ''
  ) {
    if (parsedFilters.location || parsedFilters.workMode === 'Remote') {
      const nextFilters = mergeFilters(baseFilters, {
        location: parsedFilters.location,
        workMode: parsedFilters.workMode,
      });
      return buildSearchPayload(candidates, nextFilters, isCandidateShortlisted, false);
    }
    const customLoc = validateCustomLocationInput(text.replace(/^(?:in|at|near|around)\s+/i, ''));
    if (customLoc.valid) {
      const nextFilters = mergeFilters(baseFilters, { location: customLoc.value });
      return buildSearchPayload(candidates, nextFilters, isCandidateShortlisted, false);
    }
  }

  // 7. Natural-language Candidate Search & Conversational Refinement
  const hasSearchVerb = /\b(find|search|show|filter|list|get|fetch|pull|need|want|looking|candidates?|devs?|developers?|devlopers?|engineers?|designers?|analysts?|joiners?)\b/i.test(
    lower
  );
  const queryCheck = validateParsedSearchQuery(text, parsedFilters);
  if (!queryCheck.valid) {
    return {
      intent: 'clarification',
      reply: `I couldn't recognize **"${queryCheck.badQuery}"** as a valid job role or skill. Please select one of the suggested roles below or enter a valid role/skill (e.g. *Java Developer*, *Python*, *React*, *Data Analyst*). Your current filters were kept unchanged.`,
      mode: 'preview',
      actions: [],
      citations: [],
      quickReplies: ROLE_QUICK_REPLIES,
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  if (hasSearchVerb || hasExtractedSearchFilters(parsedFilters)) {
    const refining = isRefinementMessage(text, parsedFilters, baseFilters);
    const appendSkills = refining && /\b(also|add|plus|and)\b/i.test(lower);
    const clearLocOnRemote = /\b(change\s+location|switch\s+location|instead)\b/i.test(lower);
    const nextFilters = refining
      ? mergeFilters(baseFilters, parsedFilters, { appendSkills, clearLocOnRemote })
      : { ...EMPTY_FILTERS, ...parsedFilters };

    const onlyRoleSpecified =
      (nextFilters.skills.length > 0 || Boolean(nextFilters.jobRole) || Boolean(nextFilters.query)) &&
      !nextFilters.location &&
      nextFilters.workMode !== 'Remote' &&
      !refining &&
      nextFilters.minExp === '' &&
      nextFilters.maxExp === '' &&
      nextFilters.noticeMaxDays === '' &&
      nextFilters.noticeMinDays === '' &&
      nextFilters.minSalary === '' &&
      nextFilters.maxSalary === '';

    return buildSearchPayload(candidates, nextFilters, isCandidateShortlisted, onlyRoleSpecified);
  }

  // 8. Unclear input -> polite clarification without touching filters
  return {
    intent: 'clarification',
    reply: `I'm not sure what you'd like to filter or check. **What kind of candidates are you looking for?** You can also ask about jobs, applications, permissions, or website features.`,
    mode: 'preview',
    actions: [],
    citations: [],
    quickReplies: ROLE_QUICK_REPLIES,
    nextSessionState: { activeFilters: baseFilters, pendingQuestion: 'role' },
  };
}
