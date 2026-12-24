import {
  parseNaturalSearchFilters,
  toolAnalyzeCandidateFit,
  toolDraftJobPost,
  toolGetAccountOverview,
  toolGetJobsSummary,
  toolGetPipelineSummary,
  toolGetShortlistsSummary,
  toolGetWorkspaceHelp,
  toolSearchCandidates,
} from './copilotTools.js';
import {
  getKnowledgeItemForRoute,
  getPermissionsForRole,
  searchPlatformKnowledge,
} from './platformKnowledge.js';
import {
  isGibberishToken,
  isGreetingOnly,
  isIrrelevantMessage,
  isKnownRoleOrSkillToken,
  validateCustomLocationInput,
  validateCustomRoleInput,
} from './inputGuard.js';
import { generateGroundedReply } from './llmClient.js';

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

function hasExtractedSearchFilters(f = {}) {
  return Boolean(
    f.skills?.length ||
      f.jobRole ||
      f.location ||
      f.workMode ||
      (f.noticeMaxDays !== '' && f.noticeMaxDays !== undefined) ||
      (f.noticeMinDays !== '' && f.noticeMinDays !== undefined) ||
      (f.minExp !== '' && f.minExp !== undefined) ||
      (f.maxExp !== '' && f.maxExp !== undefined) ||
      (f.minSalary !== '' && f.minSalary !== undefined) ||
      (f.maxSalary !== '' && f.maxSalary !== undefined) ||
      f.resumeOnly ||
      f.verifiedOnly ||
      f.shortlistedOnly
  );
}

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
    noticeMaxDays: ui.noticePeriod !== undefined && ui.noticePeriod !== '' && ui.noticePeriod !== '60+'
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

function isPlatformGuideQuestion(text = '', history = []) {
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
    ['platform_guide', 'account_overview', 'workspace_help', 'pipeline_summary'].includes(
      lastAssistant.intent
    ) &&
    /\b(it|that|this|there|more|next|who|which role|details|how|why)\b/i.test(lower) &&
    !hasExtractedSearchFilters(parseNaturalSearchFilters(text))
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

  // Modifier-only message (e.g. "Hyderabad", "3 years experience", "under 15 days notice", "remote only")
  if (!hasNewRoleOrSkill && hasExtractedSearchFilters(parsed)) {
    return true;
  }

  // Explicitly additive/refinement phrasing
  if (hasModifierCue) {
    return true;
  }

  return false;
}

function mergeFilters(base = {}, incoming = {}, { appendSkills = false } = {}) {
  const merged = { ...EMPTY_FILTERS, ...base };

  if (incoming.jobRole) merged.jobRole = incoming.jobRole;
  if (Array.isArray(incoming.skills) && incoming.skills.length > 0) {
    merged.skills = appendSkills
      ? Array.from(new Set([...(merged.skills || []), ...incoming.skills]))
      : incoming.skills;
  }
  if (incoming.location) {
    merged.location = incoming.location;
    // Clear Remote workMode when user picks a specific city unless explicitly Remote
    if (merged.workMode === 'Remote' && incoming.workMode !== 'Remote') {
      merged.workMode = '';
    }
  }
  if (incoming.workMode) merged.workMode = incoming.workMode;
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

  // If user typed "<unknown> developer/engineer/role" without any recognized skill or role, reject as invalid role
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

function buildKnowledgeReply({ message, user, pageContext, toolContext }) {
  const hits = toolContext.knowledgeHits || [];
  const account = toolContext.accountOverview;
  const pipeline = toolContext.pipelineSummary;
  const lower = String(message || '').toLowerCase();

  const lines = [];

  if (/\b(recording|recordings|video interview|audio interview)\b/i.test(lower)) {
    lines.push(
      '**Interview Recordings:** Interview video/audio recordings are **not available** in the current LWD / Job360 platform.',
      '• You can track interview stages (`Technical Interview`, `HR Round`), timeline milestones, and recruiter notes in **Applications** (`/applications`), and track `Interview Scheduled` outreach status in **Contact Activity** (`/contacts`).'
    );
  } else if (/\b(upload(?:ing)?(?:\s+\w+){0,2}\s+(?:resume|cv)|resume\s+upload|create(?:\s+\w+){0,2}\s+profile|edit(?:\s+\w+){0,2}\s+profile)\b/i.test(lower)) {
    lines.push(
      '**Candidate Profile & Resume Uploads:** LWD is the **Employer Hiring Workspace**. Candidate profile creation, profile editing, resume uploads, and consent toggles (`discoverableInLwd`, `allowResumeView`, `allowContactUnlock`) are managed by candidates on the **Job360** network and synchronized into LWD.',
      '• Inside LWD (`/candidates/:id`), authorized employers can **View Profile** and **View Resume** whenever candidate consent allows it.'
    );
  } else if (hits.length > 0) {
    const primary = hits[0];
    const item = primary.item;
    lines.push(`**${item.title}**`);
    lines.push(item.summary);

    if (!primary.allowed && item.requiredPermission) {
      lines.push(
        `• **Your Role (${user.role}):** Note that modifying this area requires the \`${item.requiredPermission}\` permission, which is currently restricted for your role.`
      );
    }

    if (item.steps?.length) {
      lines.push('', '**How it works:**');
      for (const step of item.steps) {
        lines.push(`• ${step}`);
      }
    }
    if (item.notes?.length) {
      lines.push('', ...item.notes.map((n) => `• ${n}`));
    }
  }

  if (account) {
    const extras = [];
    if (/\b(credit|plan|billing|top ?up|upgrade)\b/i.test(lower) && account.billing?.creditsBalance !== null) {
      extras.push(
        `**Your Account Billing:** ${account.billing.planName || 'Active Plan'} • **${account.billing.creditsBalance}** unlock credits remaining${
          account.billing.restricted ? ' (plan upgrades require Company Admin / Super Admin)' : ''
        }.`
      );
    }
    if (/\b(team|member|user|rbac|role|permission|invite)\b/i.test(lower)) {
      const roleSummary = Object.entries(account.roleBreakdown || {})
        .map(([r, c]) => `${r}: ${c}`)
        .join(', ');
      extras.push(
        `**Your Role & Team:** Signed in as **${account.currentUser.role}** at **${account.company?.name || 'your company'}** (${account.teamCount} team members${
          roleSummary ? ` — ${roleSummary}` : ''
        }).`
      );
    }
    if (/\b(notification|alert|unread)\b/i.test(lower)) {
      extras.push(`**Unread Notifications:** ${account.unreadNotifications ?? 0}`);
    }
    if (/\b(job360|sync|webhook|integration)\b/i.test(lower) && account.job360) {
      extras.push(
        `**Job360 Integration:** ${account.job360.connected ? 'Live REST API' : 'Sandbox Mode'} • Sync: ${account.job360.syncFrequency} • Enforce Consent: ${
          account.job360.enforceConsent ? 'On' : 'Off'
        }.`
      );
    }
    if (extras.length > 0) {
      lines.push('', ...extras);
    }
  }

  if (pipeline && /\b(application|pipeline|interview|shortlist|job|dashboard|analytics|report)\b/i.test(lower)) {
    lines.push(
      '',
      `**Live Workspace Snapshot:** ${pipeline.activeJobs} active jobs • ${pipeline.totalApplications} applications • ${pipeline.shortlistsCount} shortlisted • ${pipeline.interviewsCount} in interview stage/scheduled • ${pipeline.unlockedContactsCount} unlocked contacts.`
    );
  }

  if (lines.length === 0) {
    const currentItem = getKnowledgeItemForRoute(pageContext?.route);
    lines.push(
      `You are signed in as **${user.name}** (**${user.role}**)${
        currentItem ? ` on **${currentItem.title}**` : ''
      }.`,
      'Ask me about any LWD / Job360 page or workflow—candidate search, shortlists, job postings, application stages, contact unlocks, credits, company profile, RBAC permissions, or Job360 sync.'
    );
  }

  return lines.join('\n');
}

function buildSearchReply({ toolContext, askLocation }) {
  if (!toolContext.allowed) return toolContext.message;
  const { total, candidates, filters } = toolContext;
  const filterTags = formatFilterSummary(filters);
  const filterLine = filterTags.length ? ` (${filterTags.join(' • ')})` : '';

  if (askLocation) {
    const prefix = total === 0
      ? `Applied filter${filterLine} — currently **0** matching candidates.`
      : `Found **${total}** candidate${total === 1 ? '' : 's'}${filterLine} and updated the Candidate List.`;
    return `${prefix}\n\n**Which location do you prefer?** Choose a city below or type a custom location.`;
  }

  if (total === 0) {
    return `**No matching candidates found**${filterLine}. Try broadening your job role, skills, location, or notice period.`;
  }

  const lines = candidates
    .slice(0, 5)
    .map(
      (c, idx) =>
        `${idx + 1}. **${c.name}** — ${c.designation} (${c.matchScore ? `${c.matchScore}% match, ` : ''}${c.experienceYears} yrs, ${c.location || 'N/A'}, Notice: ${c.noticePeriodDays}d${c.contactUnlocked ? ', Unlocked' : ''})`
    );

  const remaining = Math.max(0, total - Math.min(5, candidates.length));
  const footerLine =
    remaining > 0
      ? `Showing top **5** of **${total}** matching candidates. Click **View More** below to see the remaining **${remaining}**, or refine further.`
      : `The Candidate List has been updated automatically. You can refine further (e.g., *"only 3+ years experience"* or *"under 15 days notice"*).`;

  return [
    `Found **${total}** matching candidate${total === 1 ? '' : 's'}${filterLine}:`,
    '',
    ...lines,
    '',
    footerLine,
  ].join('\n');
}

function buildLocalFallbackReply({ intent, toolContext, user, pageContext, message, askLocation }) {
  if (intent === 'search_candidates') {
    return buildSearchReply({ toolContext, askLocation });
  }

  if (intent === 'analyze_candidate') {
    if (!toolContext.allowed) return toolContext.message;
    const { candidate, comparisons } = toolContext;
    const lines = [
      `**Candidate Snapshot:** ${candidate.name} (${candidate.designation}, ${candidate.experienceYears} yrs, Notice: ${candidate.noticePeriodDays} days${candidate.lwdDate ? `, LWD: ${candidate.lwdDate}` : ''})`,
      candidate.resumeAvailable
        ? `**Key Skills:** ${candidate.skills.join(', ') || 'Not listed'}`
        : `**Note:** Candidate consent restricts resume summary viewing.`,
    ];

    if (comparisons.length > 0) {
      lines.push('', '**Active Job Fit:**');
      for (const comp of comparisons) {
        lines.push(
          `• **${comp.jobTitle}**: ${comp.skillMatchPercent}% skill overlap` +
            (comp.matchedSkills.length ? ` (Matched: ${comp.matchedSkills.join(', ')})` : '') +
            (comp.missingSkills.length ? ` | Missing: ${comp.missingSkills.join(', ')}` : '')
        );
      }
    }

    lines.push(
      '',
      '**Suggested Screening Questions:**',
      `1. Walk me through a recent project using ${candidate.skills.slice(0, 2).join(' and ') || 'your core stack'}.`,
      `2. Your notice period is ${candidate.noticePeriodDays} days — is your LWD firm or negotiable for an early release?`,
      `3. What kind of team structure and ${candidate.workMode || 'work'} setup helps you perform best?`
    );
    return lines.join('\n');
  }

  if (intent === 'pipeline_summary') {
    const stages = Object.entries(toolContext.stageCounts || {})
      .map(([stage, count]) => `• **${stage}:** ${count}`)
      .join('\n');
    return [
      `**Workspace Hiring Summary:**`,
      `• **Active Jobs:** ${toolContext.activeJobs} of ${toolContext.totalJobs}`,
      `• **Applications:** ${toolContext.totalApplications} (${toolContext.interviewsCount ?? 0} in interview stage/scheduled)`,
      `• **Shortlisted Candidates:** ${toolContext.shortlistsCount ?? 0}`,
      `• **Unlocked Contacts:** ${toolContext.unlockedContactsCount ?? 0}`,
      toolContext.creditsBalance !== null ? `• **Unlock Credits Remaining:** ${toolContext.creditsBalance} (${toolContext.planName})` : '',
      stages ? `\n**Pipeline Breakdown:**\n${stages}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (intent === 'draft_job') {
    if (!toolContext.allowed) return toolContext.message;
    const d = toolContext.draft;
    return [
      `Here is a ready-to-use job draft:`,
      `• **Title:** ${d.title}`,
      `• **Department / Location:** ${d.department} • ${d.location} (${d.workMode})`,
      `• **Experience / Notice:** ${d.experience}+ yrs • ${d.noticePeriod}`,
      `• **Skills:** ${d.skills}`,
      '',
      `Click **Open in New Job Form** below to review and publish it.`,
    ].join('\n');
  }

  if (intent === 'workspace_help') {
    const perms = toolContext.permissions || {};
    const capabilities = [
      perms.viewCandidates ? 'View candidates' : null,
      perms.unlockContacts ? 'Unlock contacts (1 credit each, duplicate-safe)' : 'Cannot unlock contacts',
      perms.manageJobs ? 'Create/edit jobs' : 'Read-only on jobs',
      perms.manageCompany ? 'Edit company profile' : null,
      perms.manageBilling ? 'Manage plans & credits' : null,
      perms.manageUsers ? 'Manage team & RBAC' : null,
      perms.manageJob360Api ? 'Manage Job360 API & sync logs' : null,
    ].filter(Boolean);

    const lines = [
      `You are signed in as **${user.role}**. Your current role capabilities: ${capabilities.join(' • ')}.`,
      `• **Contact Unlocks:** Unlocking a candidate spends 1 credit once per company—repeat views of an already unlocked candidate are free.`,
      `• **Consent Rules:** Candidates who disable \`discoverableInLwd\` or \`allowResumeView\` are automatically protected across search and LWD TalentMate.`,
    ];

    if (toolContext.syncSummary?.length) {
      const latest = toolContext.syncSummary[0];
      lines.push(
        `• **Latest Job360 Sync:** ${latest.status} (${latest.mode}) — ${latest.upserted} upserted, ${latest.skippedConsent} skipped by consent.`
      );
    }
    return lines.join('\n');
  }

  if (intent === 'platform_guide' || intent === 'account_overview') {
    return buildKnowledgeReply({ message, user, pageContext, toolContext });
  }

  const currentItem = getKnowledgeItemForRoute(pageContext?.route);
  return [
    `Hi **${user.name}** (${user.role})! I'm your **LWD TalentMate**${
      currentItem ? ` — currently on **${currentItem.title}**` : ''
    }.`,
    `What kind of candidates are you looking for?`,
  ].join('\n');
}

export async function processCopilotMessage({
  user,
  message,
  meta = {},
  history = [],
  sessionState = {},
  pageContext = {},
}) {
  const trimmed = String(message || '').trim();
  const lower = trimmed.toLowerCase();

  // Base filters come from pageContext.currentFilters if provided (reflecting manual chip removals), else sessionState
  const baseFilters = pageContext?.currentFilters
    ? normalizeUiFiltersToSearchFilters(pageContext.currentFilters)
    : { ...EMPTY_FILTERS, ...(sessionState.activeFilters || {}) };
  const pendingQuestion = sessionState.pendingQuestion || null;

  // 1. Handle explicit custom "Other" form submissions with strict validation
  if (meta?.otherType === 'role') {
    const check = validateCustomRoleInput(trimmed);
    if (!check.valid) {
      return {
        reply: check.message,
        intent: 'clarification',
        mode: 'local',
        actions: [],
        citations: [],
        quickReplies: ROLE_QUICK_REPLIES,
        nextSessionState: { activeFilters: baseFilters, pendingQuestion: 'role' },
      };
    }

    const parsed = parseNaturalSearchFilters(check.value);
    const nextFilters = {
      ...EMPTY_FILTERS,
      ...parsed,
      query: !parsed.skills?.length && !parsed.jobRole ? parsed.query || check.value : parsed.query,
    };
    const toolContext = await toolSearchCandidates(user, nextFilters);
    const askLocation = !nextFilters.location && nextFilters.workMode !== 'Remote';
    const actions = [];
    const citations = [];
    if (toolContext.allowed) {
      actions.push({
        type: 'APPLY_CANDIDATE_FILTERS',
        label: `Apply Filters (${toolContext.total} match${toolContext.total === 1 ? '' : 'es'})`,
        payload: nextFilters,
      });
      for (const c of toolContext.candidates.slice(0, 5)) {
        citations.push({ type: 'candidate', id: c.id, label: `${c.name} • ${c.designation}` });
      }
    }

    return {
      reply: buildSearchReply({ toolContext, askLocation }),
      intent: 'search_candidates',
      mode: 'local',
      actions,
      citations,
      quickReplies: askLocation ? LOCATION_QUICK_REPLIES : [],
      searchData: toolContext.allowed
        ? { filters: nextFilters, total: toolContext.total, counts: toolContext.counts, candidates: toolContext.candidates }
        : undefined,
      nextSessionState: { activeFilters: nextFilters, pendingQuestion: askLocation ? 'location' : null },
    };
  }

  if (meta?.otherType === 'location') {
    const check = validateCustomLocationInput(trimmed);
    if (!check.valid) {
      return {
        reply: check.message,
        intent: 'clarification',
        mode: 'local',
        actions: [],
        citations: [],
        quickReplies: LOCATION_QUICK_REPLIES,
        nextSessionState: { activeFilters: baseFilters, pendingQuestion: 'location' },
      };
    }

    const parsedLoc = parseNaturalSearchFilters(check.value);
    const resolvedLocation = parsedLoc.location || check.value;
    const nextFilters = mergeFilters(baseFilters, {
      location: parsedLoc.workMode === 'Remote' ? '' : resolvedLocation,
      workMode: parsedLoc.workMode || baseFilters.workMode,
    });
    const toolContext = await toolSearchCandidates(user, nextFilters);
    const actions = [];
    const citations = [];
    if (toolContext.allowed) {
      actions.push({
        type: 'APPLY_CANDIDATE_FILTERS',
        label: `Apply Filters (${toolContext.total} match${toolContext.total === 1 ? '' : 'es'})`,
        payload: nextFilters,
      });
      for (const c of toolContext.candidates.slice(0, 5)) {
        citations.push({ type: 'candidate', id: c.id, label: `${c.name} • ${c.designation}` });
      }
    }

    return {
      reply: buildSearchReply({ toolContext, askLocation: false }),
      intent: 'search_candidates',
      mode: 'local',
      actions,
      citations,
      quickReplies: [],
      searchData: toolContext.allowed
        ? { filters: nextFilters, total: toolContext.total, counts: toolContext.counts, candidates: toolContext.candidates }
        : undefined,
      nextSessionState: { activeFilters: nextFilters, pendingQuestion: null },
    };
  }

  // 2. Handle "All Locations" / "Any Location" chip or filter reset
  if (trimmed === '__ANY_LOCATION__' || /\b(any|all)\s+locations?\b/i.test(lower)) {
    const nextFilters = { ...baseFilters, location: '' };
    if (nextFilters.workMode === 'Remote') nextFilters.workMode = '';
    const toolContext = await toolSearchCandidates(user, nextFilters);
    const actions = toolContext.allowed
      ? [
          {
            type: 'APPLY_CANDIDATE_FILTERS',
            label: `Apply Filters (${toolContext.total} match${toolContext.total === 1 ? '' : 'es'})`,
            payload: nextFilters,
          },
        ]
      : [];
    const citations = toolContext.allowed
      ? toolContext.candidates.slice(0, 5).map((c) => ({ type: 'candidate', id: c.id, label: `${c.name} • ${c.designation}` }))
      : [];
    return {
      reply: buildSearchReply({ toolContext, askLocation: false }),
      intent: 'search_candidates',
      mode: 'local',
      actions,
      citations,
      quickReplies: [],
      searchData: toolContext.allowed
        ? { filters: nextFilters, total: toolContext.total, counts: toolContext.counts, candidates: toolContext.candidates }
        : undefined,
      nextSessionState: { activeFilters: nextFilters, pendingQuestion: null },
    };
  }

  if (/^(?:clear|reset|remove)\s+(?:all\s+)?(?:filters?|search)$/i.test(lower)) {
    const nextFilters = { ...EMPTY_FILTERS };
    const toolContext = await toolSearchCandidates(user, nextFilters);
    return {
      reply: 'Cleared all active candidate filters. **What kind of candidates are you looking for?**',
      intent: 'search_candidates',
      mode: 'local',
      actions: [{ type: 'APPLY_CANDIDATE_FILTERS', label: 'Show All Candidates', payload: nextFilters }],
      citations: [],
      quickReplies: ROLE_QUICK_REPLIES,
      searchData: toolContext.allowed
        ? { filters: nextFilters, total: toolContext.total, counts: toolContext.counts, candidates: toolContext.candidates }
        : undefined,
      nextSessionState: { activeFilters: nextFilters, pendingQuestion: 'role' },
    };
  }

  // 3. Irrelevant / invalid input protection BEFORE touching filters or running candidate search
  const irrelevantCheck = isIrrelevantMessage(trimmed);
  if (irrelevantCheck.irrelevant) {
    const reply =
      irrelevantCheck.reason === 'invalid_role'
        ? `That doesn't appear to be a valid job role or skill on Job360. Please choose a valid role below or ask about candidates, jobs, applications, or settings (your existing filters remain unchanged).`
        : `I'm your **LWD & Job360 Recruitment Assistant**, so I can only help with hiring, candidate search, jobs, applications, and platform questions.\n\n**What kind of candidates are you looking for?** (Existing filters were not changed.)`;

    return {
      reply,
      intent: 'irrelevant',
      mode: 'local',
      actions: [],
      citations: [],
      quickReplies: pendingQuestion === 'location' ? LOCATION_QUICK_REPLIES : ROLE_QUICK_REPLIES,
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  if (isGreetingOnly(trimmed)) {
    return {
      reply: `Hi **${user.name}**! I'm ready to help with recruitment on LWD & Job360.\n\n**What kind of candidates are you looking for?**`,
      intent: 'clarification',
      mode: 'local',
      actions: [],
      citations: [],
      quickReplies: pendingQuestion === 'location' ? LOCATION_QUICK_REPLIES : ROLE_QUICK_REPLIES,
      nextSessionState: { activeFilters: baseFilters, pendingQuestion: pendingQuestion || 'role' },
    };
  }

  // 4. Draft JD, Candidate Profile Fit, Platform Guide, Pipeline Summary, Workspace Help
  if (/\b(draft|create|write|generate)\b.*\b(jd|job|role|posting|description)\b/i.test(lower)) {
    const toolContext = toolDraftJobPost(user, trimmed);
    const actions =
      toolContext.allowed && toolContext.draft
        ? [{ type: 'DRAFT_JOB', label: 'Open in New Job Form', payload: toolContext.draft }]
        : [];
    const llmResult = await generateGroundedReply({
      userMessage: trimmed,
      history,
      toolContext: { intent: 'draft_job', pageContext, userRole: user.role, ...toolContext },
    });
    return {
      reply: llmResult?.text || buildLocalFallbackReply({ intent: 'draft_job', toolContext, user, pageContext, message: trimmed }),
      intent: 'draft_job',
      mode: llmResult?.provider || 'local',
      actions,
      citations: [],
      quickReplies: [],
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  if (
    pageContext?.candidateId &&
    /\b(fit|match|analy[sz]e|summar[iy]ze|compare|interview|questions|strength|gap)\b/i.test(lower)
  ) {
    const toolContext = await toolAnalyzeCandidateFit(user, {
      candidateId: pageContext.candidateId,
      jobId: pageContext.jobId,
    });
    const citations =
      toolContext.allowed && toolContext.candidate
        ? [{ type: 'candidate', id: toolContext.candidate.id, label: toolContext.candidate.name }]
        : [];
    const llmResult = await generateGroundedReply({
      userMessage: trimmed,
      history,
      toolContext: { intent: 'analyze_candidate', pageContext, userRole: user.role, ...toolContext },
    });
    return {
      reply: llmResult?.text || buildLocalFallbackReply({ intent: 'analyze_candidate', toolContext, user, pageContext, message: trimmed }),
      intent: 'analyze_candidate',
      mode: llmResult?.provider || 'local',
      actions: [],
      citations,
      quickReplies: [],
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  const parsed = parseNaturalSearchFilters(trimmed);
  const explicitCandidateSearchVerb =
    /\b(find|search|show|filter|list|get|fetch|pull|need|want|looking\s+for)\b.*\b(candidates?|devs?|developers?|devlopers?|engineers?|designers?|analysts?|joiners?|profiles?)\b/i.test(
      lower
    );

  if (isPlatformGuideQuestion(trimmed, history) && !explicitCandidateSearchVerb) {
    const intent = /\b(my account|my role|my permissions?|my company|our company|our team|how many credits|my credits|unread notifications?|our plan|our jobs)\b/i.test(
      lower
    )
      ? 'account_overview'
      : 'platform_guide';

    const knowledgeHits = searchPlatformKnowledge(trimmed, user.role, pageContext, history);
    const [accountOverview, pipelineSummary, jobsSummary, shortlistsSummary] = await Promise.all([
      toolGetAccountOverview(user),
      toolGetPipelineSummary(user),
      /\bjob|opening|jd\b/i.test(lower) ? toolGetJobsSummary(user) : Promise.resolve(null),
      /\bshortlist|folder\b/i.test(lower) ? toolGetShortlistsSummary(user) : Promise.resolve(null),
    ]);

    const toolContext = {
      userRole: user.role,
      userPermissions: getPermissionsForRole(user.role),
      knowledgeHits: knowledgeHits.map((h) => ({
        id: h.item.id,
        title: h.item.title,
        route: h.item.route,
        summary: h.item.summary,
        steps: h.item.steps,
        notes: h.item.notes,
        allowed: h.allowed,
        requiredPermission: h.item.requiredPermission,
        item: h.item,
      })),
      accountOverview,
      pipelineSummary,
      ...(jobsSummary ? { jobsSummary } : {}),
      ...(shortlistsSummary ? { shortlistsSummary } : {}),
    };

    const actions = [];
    const currentCleanRoute = String(pageContext?.route || '').split('?')[0];
    for (const h of knowledgeHits.slice(0, 2)) {
      if (h.item.route && h.item.route !== currentCleanRoute && h.item.route !== '/login') {
        actions.push({
          type: 'NAVIGATE',
          label: h.item.routeLabel || `Go to ${h.item.route}`,
          payload: { route: h.item.route },
        });
      }
    }

    const llmResult = await generateGroundedReply({
      userMessage: trimmed,
      history,
      toolContext: { intent, pageContext, userRole: user.role, ...toolContext },
    });

    return {
      reply: llmResult?.text || buildKnowledgeReply({ message: trimmed, user, pageContext, toolContext }),
      intent,
      mode: llmResult?.provider || 'local',
      actions,
      citations: [],
      quickReplies: [],
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  if (
    /\b(pipeline|funnel|applications?|stage|credits?|balance)\b/i.test(lower) &&
    !hasExtractedSearchFilters(parsed)
  ) {
    const toolContext = await toolGetPipelineSummary(user);
    const llmResult = await generateGroundedReply({
      userMessage: trimmed,
      history,
      toolContext: { intent: 'pipeline_summary', pageContext, userRole: user.role, ...toolContext },
    });
    return {
      reply: llmResult?.text || buildLocalFallbackReply({ intent: 'pipeline_summary', toolContext, user, pageContext, message: trimmed }),
      intent: 'pipeline_summary',
      mode: llmResult?.provider || 'local',
      actions: [{ type: 'NAVIGATE', label: 'Open Applications', payload: { route: '/applications' } }],
      citations: [],
      quickReplies: [],
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  if (/\b(permission|role|unlock|consent|job360|sync|webhook|why can'?t)\b/i.test(lower) && !hasExtractedSearchFilters(parsed)) {
    const toolContext = await toolGetWorkspaceHelp(user, trimmed);
    const llmResult = await generateGroundedReply({
      userMessage: trimmed,
      history,
      toolContext: { intent: 'workspace_help', pageContext, userRole: user.role, ...toolContext },
    });
    return {
      reply: llmResult?.text || buildLocalFallbackReply({ intent: 'workspace_help', toolContext, user, pageContext, message: trimmed }),
      intent: 'workspace_help',
      mode: llmResult?.provider || 'local',
      actions: [{ type: 'NAVIGATE', label: 'Open Settings & RBAC', payload: { route: '/settings' } }],
      citations: [],
      quickReplies: [],
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  // 5. Handle location answer when awaiting location (including custom city names like "Noida", "Kochi")
  if (
    pendingQuestion === 'location' &&
    !parsed.skills.length &&
    !parsed.jobRole &&
    parsed.minExp === '' &&
    parsed.maxExp === '' &&
    parsed.noticeMaxDays === '' &&
    parsed.minSalary === '' &&
    parsed.maxSalary === ''
  ) {
    if (parsed.location || parsed.workMode === 'Remote') {
      const nextFilters = mergeFilters(baseFilters, {
        location: parsed.location,
        workMode: parsed.workMode,
      });
      const toolContext = await toolSearchCandidates(user, nextFilters);
      const actions = toolContext.allowed
        ? [{ type: 'APPLY_CANDIDATE_FILTERS', label: `Apply Filters (${toolContext.total} match${toolContext.total === 1 ? '' : 'es'})`, payload: nextFilters }]
        : [];
      const citations = toolContext.allowed
        ? toolContext.candidates.slice(0, 5).map((c) => ({ type: 'candidate', id: c.id, label: `${c.name} • ${c.designation}` }))
        : [];
      return {
        reply: buildSearchReply({ toolContext, askLocation: false }),
        intent: 'search_candidates',
        mode: 'local',
        actions,
        citations,
        quickReplies: [],
        searchData: toolContext.allowed
          ? { filters: nextFilters, total: toolContext.total, counts: toolContext.counts, candidates: toolContext.candidates }
          : undefined,
        nextSessionState: { activeFilters: nextFilters, pendingQuestion: null },
      };
    }

    const customLoc = validateCustomLocationInput(trimmed.replace(/^(?:in|at|near|around)\s+/i, ''));
    if (customLoc.valid) {
      const nextFilters = mergeFilters(baseFilters, { location: customLoc.value });
      const toolContext = await toolSearchCandidates(user, nextFilters);
      const actions = toolContext.allowed
        ? [{ type: 'APPLY_CANDIDATE_FILTERS', label: `Apply Filters (${toolContext.total} match${toolContext.total === 1 ? '' : 'es'})`, payload: nextFilters }]
        : [];
      const citations = toolContext.allowed
        ? toolContext.candidates.slice(0, 5).map((c) => ({ type: 'candidate', id: c.id, label: `${c.name} • ${c.designation}` }))
        : [];
      return {
        reply: buildSearchReply({ toolContext, askLocation: false }),
        intent: 'search_candidates',
        mode: 'local',
        actions,
        citations,
        quickReplies: [],
        searchData: toolContext.allowed
          ? { filters: nextFilters, total: toolContext.total, counts: toolContext.counts, candidates: toolContext.candidates }
          : undefined,
        nextSessionState: { activeFilters: nextFilters, pendingQuestion: null },
      };
    }
  }

  // 6. Candidate search / refinement
  const hasSearchVerb = /\b(find|search|show|filter|list|get|fetch|pull|need|want|looking|candidates?|devs?|developers?|devlopers?|engineers?|designers?|analysts?|joiners?)\b/i.test(
    lower
  );
  const queryCheck = validateParsedSearchQuery(trimmed, parsed);
  if (!queryCheck.valid) {
    return {
      reply: `I couldn't recognize **"${queryCheck.badQuery}"** as a valid job role or skill. Please select one of the suggested roles below or enter a valid role/skill (e.g. *Java Developer*, *Python*, *React*, *Data Analyst*). Your current filters were kept unchanged.`,
      intent: 'clarification',
      mode: 'local',
      actions: [],
      citations: [],
      quickReplies: ROLE_QUICK_REPLIES,
      nextSessionState: { activeFilters: baseFilters, pendingQuestion },
    };
  }

  if (hasSearchVerb || hasExtractedSearchFilters(parsed)) {
    const refining = isRefinementMessage(trimmed, parsed, baseFilters);
    const appendSkills = refining && /\b(also|add|plus|and)\b/i.test(lower);
    const nextFilters = refining
      ? mergeFilters(baseFilters, parsed, { appendSkills })
      : { ...EMPTY_FILTERS, ...parsed };

    // If user asked for a role/skill without specifying location or experience/notice/salary, ask Q2 location while updating the list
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

    const toolContext = await toolSearchCandidates(user, nextFilters);
    const actions = [];
    const citations = [];
    if (toolContext.allowed) {
      actions.push({
        type: 'APPLY_CANDIDATE_FILTERS',
        label: `Apply Filters (${toolContext.total} match${toolContext.total === 1 ? '' : 'es'})`,
        payload: nextFilters,
      });
      for (const c of toolContext.candidates.slice(0, 5)) {
        citations.push({ type: 'candidate', id: c.id, label: `${c.name} • ${c.designation}` });
      }
    }

    const reply = buildSearchReply({ toolContext, askLocation: onlyRoleSpecified });

    return {
      reply,
      intent: 'search_candidates',
      mode: 'local',
      actions,
      citations,
      quickReplies: onlyRoleSpecified ? LOCATION_QUICK_REPLIES : [],
      searchData: toolContext.allowed
        ? {
            filters: nextFilters,
            total: toolContext.total,
            counts: toolContext.counts,
            candidates: toolContext.candidates,
          }
        : undefined,
      nextSessionState: {
        activeFilters: nextFilters,
        pendingQuestion: onlyRoleSpecified ? 'location' : null,
      },
    };
  }

  // 7. Unclear / ambiguous general input -> polite clarification without touching filters
  return {
    reply: `I'm not sure what you'd like to filter or check. **What kind of candidates are you looking for?** You can also ask about jobs, applications, permissions, or website features.`,
    intent: 'clarification',
    mode: 'local',
    actions: [],
    citations: [],
    quickReplies: ROLE_QUICK_REPLIES,
    nextSessionState: { activeFilters: baseFilters, pendingQuestion: 'role' },
  };
}
