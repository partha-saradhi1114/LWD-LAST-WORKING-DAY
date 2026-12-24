export function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ROLE_REGEX_MAP = {
  'full-stack': /full[\s-]?stack|mern|mean/i,
  frontend: /front[\s-]?end|ui\s*(?:engineer|developer|architect)|react.*architect/i,
  backend: /back[\s-]?end|server[\s-]?side/i,
  devops: /devops|sre|platform\s*(?:engineer|lead)|infrastructure|kubernetes/i,
  designer: /designer|design\s*systems|ui\s*\/?\s*ux|\bux\b/i,
  'ui/ux designer': /designer|design\s*systems|ui\s*\/?\s*ux|\bux\b/i,
  data: /data\s*(?:analyst|scientist|engineer)|bi\s*specialist|analytics/i,
  hr: /\bhr\b|hrbp|human\s*resources|talent\s*(?:partner|acquisition)|recruiter/i,
  sales: /\bsales\b|account\s*executive|growth\s*manager|business\s*development/i,
  qa: /\bqa\b|quality\s*assurance|test\s*engineer|sdet/i,
  manager: /\bmanager\b/i,
};

export function buildSkillRegex(skill) {
  const raw = String(skill || '').trim();
  const s = raw.toLowerCase();
  if (s === 'react.js' || s === 'react' || s === 'reactjs') {
    return /(?:^|[\s/+,.-])react(?:\.?js)?(?=$|[\s/+,.-])/i;
  }
  if (s === 'node.js' || s === 'node' || s === 'nodejs') {
    return /(?:^|[\s/+,.-])node(?:\.?js)?(?=$|[\s/+,.-])/i;
  }
  if (s === 'express.js' || s === 'express' || s === 'expressjs') {
    return /(?:^|[\s/+,.-])express(?:\.?js)?(?=$|[\s/+,.-])/i;
  }
  if (s === 'next.js' || s === 'next' || s === 'nextjs') {
    return /(?:^|[\s/+,.-])next(?:\.?js)?(?=$|[\s/+,.-])/i;
  }
  if (s === 'tailwind' || s === 'tailwind css') {
    return /(?:^|[\s/+,.-])tailwind(?:\s*css)?(?=$|[\s/+,.-])/i;
  }
  // Never let "Java" match "JavaScript"
  if (s === 'java') {
    return /(?:^|[\s/+,-])(?:core\s+)?java(?:\s*(?:\d+|ee|se))?(?=$|[\s/+,-])/i;
  }
  if (s === 'javascript' || s === 'js') {
    return /(?:^|[\s/+,-])(?:javascript|js)(?=$|[\s/+,-])/i;
  }
  if (s === 'typescript' || s === 'ts') {
    return /(?:^|[\s/+,-])(?:typescript|ts)(?=$|[\s/+,-])/i;
  }
  // Never let "Go" match "MongoDB" or "Django"
  if (s === 'go' || s === 'golang') {
    return /(?:^|[\s/+,-])(?:go|golang)(?=$|[\s/+,-])/i;
  }
  if (s === 'c' || s === 'c++' || s === 'c#') {
    return new RegExp(`(?:^|[\\s/+,-])${escapeRegex(raw)}(?=$|[\\s/+,-])`, 'i');
  }
  return new RegExp(`(?:^|[\\s/+,.-])${escapeRegex(raw)}(?=$|[\\s/+,.-])`, 'i');
}

function buildLocationRegex(location) {
  const loc = String(location || '').trim();
  if (/^delhi(\s*ncr)?$/i.test(loc) || /^ncr$/i.test(loc)) {
    return /delhi|ncr|gurugram|gurgaon|noida/i;
  }
  if (/^bengaluru$|^bangalore$/i.test(loc)) {
    return /bengaluru|bangalore/i;
  }
  if (/^gurugram$|^gurgaon$/i.test(loc)) {
    return /gurugram|gurgaon|delhi\s*ncr/i;
  }
  return new RegExp(escapeRegex(loc), 'i');
}

export function buildCandidateMongoFilter(params = {}) {
  const andClauses = [{ 'consent.discoverableInLwd': true }];

  const rawQuery = params.q ?? params.query ?? '';
  if (String(rawQuery).trim()) {
    const trimmed = String(rawQuery).trim();
    const tokens = /^J360-/i.test(trimmed) ? [trimmed] : trimmed.split(/\s+/).filter(Boolean).slice(0, 5);
    for (const token of tokens) {
      const regex =
        token.length <= 4
          ? new RegExp(`(?:^|[\\s/+,.-])${escapeRegex(token)}(?=$|[\\s/+,.-])`, 'i')
          : new RegExp(escapeRegex(token), 'i');
      andClauses.push({
        $or: [
          { name: regex },
          { designation: regex },
          { jobRole: regex },
          { currentCompany: regex },
          { location: regex },
          { preferredLocations: regex },
          { skills: regex },
          { languages: regex },
          { department: regex },
          { degree: regex },
          { industry: regex },
          { job360CandidateId: regex },
        ],
      });
    }
  }

  if (params.jobRole && String(params.jobRole).trim()) {
    const roleKey = String(params.jobRole).trim().toLowerCase();
    const roleRegex = ROLE_REGEX_MAP[roleKey] || new RegExp(escapeRegex(String(params.jobRole).trim()), 'i');
    andClauses.push({
      $or: [{ jobRole: roleRegex }, { designation: roleRegex }, { department: roleRegex }, { skills: roleRegex }],
    });
  }

  if (params.location && String(params.location).trim()) {
    const locRegex = buildLocationRegex(params.location);
    andClauses.push({
      $or: [{ location: locRegex }, { preferredLocations: locRegex }],
    });
  }

  // Skills: supports `skills` (comma-separated string or array) and singular `skill`.
  // Each requested skill must match the candidate's skills OR job title/role (AND logic across all requested skills).
  const skillList = [];
  if (Array.isArray(params.skills)) {
    skillList.push(...params.skills.map((s) => String(s).trim()).filter(Boolean));
  } else if (typeof params.skills === 'string' && params.skills.trim()) {
    skillList.push(...params.skills.split(',').map((s) => s.trim()).filter(Boolean));
  }
  if (params.skill && String(params.skill).trim()) {
    skillList.push(String(params.skill).trim());
  }
  for (const sk of skillList) {
    const skRegex = buildSkillRegex(sk);
    andClauses.push({
      $or: [{ skills: skRegex }, { designation: skRegex }, { jobRole: skRegex }],
    });
  }

  // Experience buckets
  const buckets = Array.isArray(params.expBuckets)
    ? params.expBuckets
    : typeof params.expBuckets === 'string' && params.expBuckets.trim()
      ? params.expBuckets.split(',').map((b) => b.trim()).filter(Boolean)
      : [];
  if (buckets.length > 0) {
    const bucketOr = [];
    for (const b of buckets) {
      if (b === 'fresher') bucketOr.push({ experienceYears: { $lte: 1 } });
      else if (b === '1-3') bucketOr.push({ experienceYears: { $gte: 1, $lte: 3 } });
      else if (b === '3-5') bucketOr.push({ experienceYears: { $gte: 3, $lte: 5 } });
      else if (b === '5+') bucketOr.push({ experienceYears: { $gte: 5 } });
    }
    if (bucketOr.length > 0) andClauses.push({ $or: bucketOr });
  }

  // Numeric experience bounds
  if (
    (params.minExp !== undefined && params.minExp !== '') ||
    (params.maxExp !== undefined && params.maxExp !== '')
  ) {
    const expFilter = {};
    if (params.minExp !== undefined && params.minExp !== '' && !Number.isNaN(Number(params.minExp))) {
      expFilter.$gte = Number(params.minExp);
    }
    if (params.maxExp !== undefined && params.maxExp !== '' && !Number.isNaN(Number(params.maxExp))) {
      expFilter.$lte = Number(params.maxExp);
    }
    if (Object.keys(expFilter).length > 0) {
      andClauses.push({ experienceYears: expFilter });
    }
  }

  // Salary bounds (expectedSalaryLpa)
  const salaryFilter = {};
  if (params.salaryRange && String(params.salaryRange).trim()) {
    const sr = String(params.salaryRange).trim();
    if (sr === '0-6') salaryFilter.$lte = 6;
    else if (sr === '6-12') {
      salaryFilter.$gte = 6;
      salaryFilter.$lte = 12;
    } else if (sr === '12-20') {
      salaryFilter.$gte = 12;
      salaryFilter.$lte = 20;
    } else if (sr === '20+') {
      salaryFilter.$gte = 20;
    }
  }
  if (params.minSalary !== undefined && params.minSalary !== '' && !Number.isNaN(Number(params.minSalary))) {
    salaryFilter.$gte = Number(params.minSalary);
  }
  if (params.maxSalary !== undefined && params.maxSalary !== '' && !Number.isNaN(Number(params.maxSalary))) {
    salaryFilter.$lte = Number(params.maxSalary);
  }
  if (Object.keys(salaryFilter).length > 0) {
    andClauses.push({ expectedSalaryLpa: salaryFilter });
  }

  // Notice period
  const noticeFilter = {};
  if (params.noticeMaxDays !== undefined && params.noticeMaxDays !== '' && !Number.isNaN(Number(params.noticeMaxDays))) {
    noticeFilter.$lte = Number(params.noticeMaxDays);
  }
  if (params.noticeMinDays !== undefined && params.noticeMinDays !== '' && !Number.isNaN(Number(params.noticeMinDays))) {
    noticeFilter.$gte = Number(params.noticeMinDays);
  }
  if (Object.keys(noticeFilter).length > 0) {
    andClauses.push({ noticePeriodDays: noticeFilter });
  }

  if (params.department && String(params.department).trim()) {
    andClauses.push({ department: new RegExp(`^${escapeRegex(String(params.department).trim())}$`, 'i') });
  }
  if (params.industry && String(params.industry).trim()) {
    andClauses.push({ industry: new RegExp(escapeRegex(String(params.industry).trim()), 'i') });
  }
  if (params.qualification && String(params.qualification).trim()) {
    const qRegex = new RegExp(escapeRegex(String(params.qualification).trim()), 'i');
    andClauses.push({ $or: [{ qualification: qRegex }, { degree: qRegex }] });
  }
  if (params.workMode && String(params.workMode).trim()) {
    andClauses.push({ workMode: new RegExp(`^${escapeRegex(String(params.workMode).trim())}$`, 'i') });
  }
  if (params.employmentType && String(params.employmentType).trim()) {
    andClauses.push({ employmentType: String(params.employmentType).trim() });
  }
  if (params.language && String(params.language).trim()) {
    andClauses.push({ languages: new RegExp(escapeRegex(String(params.language).trim()), 'i') });
  }
  if (params.englishProficiency && String(params.englishProficiency).trim()) {
    andClauses.push({ englishProficiency: new RegExp(escapeRegex(String(params.englishProficiency).trim()), 'i') });
  }
  if (params.certification && String(params.certification).trim()) {
    andClauses.push({ certifications: new RegExp(escapeRegex(String(params.certification).trim()), 'i') });
  }
  if (params.verifiedOnly === true || params.verifiedOnly === 'true') {
    andClauses.push({ verified: true });
  }
  if (params.resumeOnly === true || params.resumeOnly === 'true') {
    andClauses.push({ resumeAvailable: true, 'consent.allowResumeView': true });
  }

  return andClauses.length === 1 ? andClauses[0] : { $and: andClauses };
}

export function buildCandidateSort(sortBy = 'relevant') {
  switch (sortBy) {
    case 'active':
      return { lastActiveMinutes: 1, matchScore: -1, _id: 1 };
    case 'updated':
      return { lastUpdatedDays: 1, matchScore: -1, _id: 1 };
    case 'experience':
      return { experienceYears: -1, matchScore: -1, _id: 1 };
    case 'salary':
      return { expectedSalaryLpa: 1, matchScore: -1, _id: 1 };
    case 'match':
      return { matchScore: -1, lastActiveMinutes: 1, _id: 1 };
    case 'relevant':
    default:
      return { matchScore: -1, lastActiveMinutes: 1, _id: 1 };
  }
}

function extractRequestedSkills(params = {}) {
  const skillList = [];
  if (Array.isArray(params.skills)) {
    skillList.push(...params.skills.map((s) => String(s).trim()).filter(Boolean));
  } else if (typeof params.skills === 'string' && params.skills.trim()) {
    skillList.push(...params.skills.split(',').map((s) => s.trim()).filter(Boolean));
  }
  if (params.skill && String(params.skill).trim()) {
    skillList.push(String(params.skill).trim());
  }
  return Array.from(new Set(skillList));
}

/**
 * Computes a deterministic composite relevance score based on:
 * 1. Resume matching score & resume availability
 * 2. Skills & job role alignment
 * 3. Experience alignment
 * 4. Location & work mode alignment
 */
export function scoreCandidateRelevance(candidate, params = {}) {
  const c = candidate?.toObject ? candidate.toObject() : candidate || {};
  let score = 0;

  // 1. Resume matching score (up to 45 pts)
  const baseMatchScore = Math.max(0, Math.min(100, Number(c.matchScore) || 0));
  score += baseMatchScore * 0.4;
  const allowResume = c.resumeAvailable && c.consent?.allowResumeView !== false;
  if (allowResume) score += 5;

  // 2. Skills & role alignment (up to 35 pts)
  const requestedSkills = extractRequestedSkills(params);
  const candSkills = Array.isArray(c.skills) ? c.skills : [];
  const titleText = `${c.designation || ''} ${c.jobRole || ''}`;
  const resumeSummary = allowResume ? String(c.summary || '') : '';

  if (requestedSkills.length > 0) {
    let matchedCount = 0;
    for (const sk of requestedSkills) {
      const skRegex = buildSkillRegex(sk);
      if (candSkills.some((cs) => skRegex.test(cs))) {
        matchedCount += 1;
      } else if (skRegex.test(titleText) || (resumeSummary && skRegex.test(resumeSummary))) {
        matchedCount += 0.75;
      }
    }
    score += (matchedCount / requestedSkills.length) * 30;
  } else {
    score += Math.min(12, candSkills.length * 2);
  }

  if (params.jobRole && String(params.jobRole).trim()) {
    const roleKey = String(params.jobRole).trim().toLowerCase();
    const roleRegex = ROLE_REGEX_MAP[roleKey] || new RegExp(escapeRegex(String(params.jobRole).trim()), 'i');
    if (roleRegex.test(c.designation || '') || roleRegex.test(c.jobRole || '')) {
      score += 5;
    } else if (roleRegex.test(c.department || '') || candSkills.some((s) => roleRegex.test(s))) {
      score += 2.5;
    }
  } else if (requestedSkills.length > 0) {
    score += 5;
  }

  const rawQuery = String(params.q ?? params.query ?? '').trim();
  if (rawQuery) {
    const tokens = rawQuery.split(/\s+/).filter(Boolean).slice(0, 5);
    const searchable = `${c.name || ''} ${titleText} ${candSkills.join(' ')} ${resumeSummary}`;
    let tokenHits = 0;
    for (const tok of tokens) {
      if (new RegExp(escapeRegex(tok), 'i').test(searchable)) tokenHits += 1;
    }
    if (tokens.length > 0) {
      score += (tokenHits / tokens.length) * 6;
    }
  }

  // 3. Experience alignment (up to 15 pts)
  const exp = Math.max(0, Number(c.experienceYears) || 0);
  const hasMinExp = params.minExp !== undefined && params.minExp !== '' && !Number.isNaN(Number(params.minExp));
  const hasMaxExp = params.maxExp !== undefined && params.maxExp !== '' && !Number.isNaN(Number(params.maxExp));

  if (hasMinExp && hasMaxExp) {
    const mid = (Number(params.minExp) + Number(params.maxExp)) / 2;
    score += Math.max(5, 15 - Math.abs(exp - mid) * 3);
  } else if (hasMinExp) {
    score += 10 + Math.min(5, Math.max(0, exp - Number(params.minExp)));
  } else if (hasMaxExp) {
    score += 10 + Math.min(5, Math.max(0, Number(params.maxExp) - exp));
  } else {
    score += Math.min(15, exp * 2);
  }

  // 4. Location & work mode alignment (up to 15 pts)
  if (params.location && String(params.location).trim()) {
    const locRegex = buildLocationRegex(params.location);
    if (locRegex.test(c.location || '')) {
      score += 15;
    } else if (Array.isArray(c.preferredLocations) && c.preferredLocations.some((l) => locRegex.test(l))) {
      score += 7;
    }
  }
  if (params.workMode && String(params.workMode).trim()) {
    if (String(c.workMode || '').toLowerCase() === String(params.workMode).trim().toLowerCase()) {
      score += 4;
    }
  }

  return Math.round(score * 100) / 100;
}

export function rankCandidatesByRelevance(candidates = [], params = {}) {
  return [...candidates]
    .map((cand) => ({
      cand,
      score: scoreCandidateRelevance(cand, params),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const matchDiff = (Number(b.cand?.matchScore) || 0) - (Number(a.cand?.matchScore) || 0);
      if (matchDiff !== 0) return matchDiff;
      const expDiff = (Number(b.cand?.experienceYears) || 0) - (Number(a.cand?.experienceYears) || 0);
      if (expDiff !== 0) return expDiff;
      const activeDiff = (Number(a.cand?.lastActiveMinutes) || 0) - (Number(b.cand?.lastActiveMinutes) || 0);
      if (activeDiff !== 0) return activeDiff;
      return String(a.cand?._id || a.cand?.id || '').localeCompare(String(b.cand?._id || b.cand?.id || ''));
    })
    .map((entry) => entry.cand);
}
