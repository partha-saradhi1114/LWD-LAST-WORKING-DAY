const STOP_WORDS = new Set([
  'and',
  'or',
  'the',
  'for',
  'of',
  'with',
  'in',
  'to',
  'a',
  'an',
  'role',
  'job',
  'developer',
  'engineer',
  'specialist',
  'senior',
  'junior',
]);

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s/,-]/g, ' ')
    .trim();
}

function tokenize(value, dropStopWords = true) {
  return normalizeText(value)
    .split(/[\s,/|&()-]+/)
    .map((token) => token.replace(/^\.+|\.+$/g, ''))
    .filter((token) => token.length >= 2 && (!dropStopWords || !STOP_WORDS.has(token)));
}

function parseJobExperienceRange(job) {
  const minRaw = Number(job?.experienceMin);
  const maxRaw = Number(job?.experienceMax);
  const expText = String(job?.experience || '');
  const rangeMatch = expText.match(/(\d+(?:\.\d+)?)\s*[-–to]+\s*(\d+(?:\.\d+)?)/i);

  if (rangeMatch) {
    return { minExp: Number(rangeMatch[1]), maxExp: Number(rangeMatch[2]) };
  }
  if (/fresher/i.test(expText) || job?.candidateRequirement?.experienceType === 'Fresher Only') {
    return { minExp: 0, maxExp: 1 };
  }
  if (Number.isFinite(minRaw) && Number.isFinite(maxRaw) && maxRaw >= minRaw) {
    return { minExp: minRaw, maxExp: maxRaw };
  }
  return { minExp: 0, maxExp: 10 };
}

function scoreSkillMatches(job, candidate) {
  const jobSkills = [
    ...(Array.isArray(job?.mustHaveSkills) ? job.mustHaveSkills : []),
    ...(Array.isArray(job?.skills) ? job.skills : []),
  ]
    .map((s) => normalizeText(s))
    .filter(Boolean);

  const uniqueJobSkills = [...new Set(jobSkills)];
  const candSkills = (Array.isArray(candidate?.skills) ? candidate.skills : [])
    .map((s) => normalizeText(s))
    .filter(Boolean);
  const candText = [
    candidate?.designation,
    candidate?.department,
    candidate?.jobRole,
    candidate?.summary,
    ...candSkills,
  ]
    .map(normalizeText)
    .join(' ');

  if (uniqueJobSkills.length === 0) {
    return {
      points: Math.min(20, candSkills.length * 4),
      matchedSkills: [],
      totalJobSkills: 0,
    };
  }

  const matchedSkills = uniqueJobSkills.filter((skill) => {
    if (candText.includes(skill)) return true;
    const base = skill.replace(/\.js$/i, '');
    return base.length >= 2 && candText.includes(base);
  });

  const ratio = matchedSkills.length / uniqueJobSkills.length;
  return {
    points: Math.round(ratio * 34),
    matchedSkills,
    totalJobSkills: uniqueJobSkills.length,
  };
}

function scoreRoleTitle(job, candidate) {
  const jobTokens = new Set([
    ...tokenize(job?.title),
    ...tokenize(job?.department),
    ...tokenize(job?.roleCategory),
  ]);
  const candTokens = new Set([
    ...tokenize(candidate?.designation),
    ...tokenize(candidate?.department),
    ...tokenize(candidate?.jobRole),
    ...(Array.isArray(candidate?.skills) ? candidate.skills.flatMap((s) => tokenize(s)) : []),
  ]);

  if (jobTokens.size === 0 || candTokens.size === 0) return 4;

  let overlap = 0;
  for (const token of jobTokens) {
    if (candTokens.has(token)) overlap += 1;
  }

  return Math.round((overlap / jobTokens.size) * 16);
}

function scoreExperience(job, candidate) {
  const { minExp, maxExp } = parseJobExperienceRange(job);
  const exp = Number(candidate?.experienceYears ?? 0);

  if (exp >= minExp && exp <= maxExp) return 18;
  const distance = exp < minExp ? minExp - exp : exp - maxExp;
  if (distance <= 1) return 14;
  if (distance <= 2) return 10;
  if (distance <= 4) return 6;
  return 3;
}

function scoreLocationAndMode(job, candidate) {
  const jobLoc = normalizeText(job?.location);
  const jobMode = normalizeText(job?.workMode);
  const candMode = normalizeText(candidate?.workMode);
  const candLocs = [candidate?.location, ...(candidate?.preferredLocations || [])]
    .map(normalizeText)
    .filter(Boolean);

  let locPoints = 3;
  const jobIsRemote = jobMode === 'remote' || jobLoc.includes('remote');
  const candIsRemote = candMode === 'remote' || candLocs.some((loc) => loc.includes('remote'));

  if (jobLoc && candLocs.some((loc) => loc.includes(jobLoc) || jobLoc.includes(loc))) {
    locPoints = 8;
  } else if (jobIsRemote && candIsRemote) {
    locPoints = 8;
  } else if (jobIsRemote || candIsRemote) {
    locPoints = 5;
  }

  let modePoints = 1;
  if (jobMode && candMode && jobMode === candMode) {
    modePoints = 4;
  } else if (jobMode === 'hybrid' || candMode === 'hybrid' || jobMode === 'fulltime') {
    modePoints = 3;
  }

  return locPoints + modePoints;
}

function scoreNoticeReadiness(candidate, maxPoints = 12) {
  const days = Number(candidate?.noticePeriodDays ?? 30);
  if (days <= 0) return maxPoints;
  if (days <= 15) return Math.round(maxPoints * 0.85);
  if (days <= 30) return Math.round(maxPoints * 0.65);
  if (days <= 45) return Math.round(maxPoints * 0.5);
  if (days <= 60) return Math.round(maxPoints * 0.35);
  return Math.round(maxPoints * 0.2);
}

function scoreProfileCompleteness(candidate) {
  let pts = 0;
  const skillsCount = Array.isArray(candidate?.skills) ? candidate.skills.length : 0;
  if (candidate?.verified) pts += 2;
  if (candidate?.resumeAvailable && candidate?.consent?.allowResumeView !== false) {
    pts += candidate?.resumeRef?.secureUrl || candidate?.employmentHistory?.length ? 3 : 2;
  }
  if (skillsCount >= 3) pts += 2;
  else if (skillsCount >= 1) pts += 1;
  if (candidate?.summary || candidate?.educationList?.length || candidate?.languages?.length) pts += 1;
  return pts; // max 8
}

function computeBaselineReadinessScore(candidate) {
  const noticePts = scoreNoticeReadiness(candidate, 28);
  const skillsCount = Array.isArray(candidate?.skills) ? candidate.skills.length : 0;

  let completenessPts = Math.min(12, skillsCount * 2);
  if (candidate?.summary) completenessPts += 5;
  if (candidate?.employmentHistory?.length) completenessPts += 4;
  if (candidate?.educationList?.length) completenessPts += 3;
  if (candidate?.languages?.length) completenessPts += 2;
  if (candidate?.resumeAvailable) {
    completenessPts += candidate?.resumeRef?.secureUrl ? 3 : 2;
  }

  let qualityPts = 0;
  if (candidate?.verified) qualityPts += 6;
  qualityPts += Math.min(6, Math.round(Number(candidate?.experienceYears ?? 0)));
  const activeMins = Number(candidate?.lastActiveMinutes ?? 999);
  if (activeMins <= 360) qualityPts += 4;
  else if (activeMins <= 1440) qualityPts += 2;
  if (Number(candidate?.expectedSalaryLpa ?? 0) > 0) qualityPts += 2;

  const score = Math.max(28, Math.min(96, Math.round(22 + noticePts + completenessPts + qualityPts)));
  return {
    matchScore: score,
    matchSummary: 'Readiness, experience & profile strength (no active job filter)',
  };
}

/**
 * Computes a deterministic 25-99% candidate match score from active job
 * requirements (skills, role, experience, location/work mode), notice period
 * readiness, and profile completeness.
 */
export function computeCandidateMatch(candidate, activeJobs = []) {
  const openJobs = (Array.isArray(activeJobs) ? activeJobs : []).filter(
    (j) => !j?.status || j.status === 'Active'
  );

  if (openJobs.length === 0) {
    return computeBaselineReadinessScore(candidate);
  }

  let bestScore = -1;
  let bestJobTitle = '';
  let bestSkillsDetail = '';

  const noticePts = scoreNoticeReadiness(candidate, 12);
  const profilePts = scoreProfileCompleteness(candidate);

  for (const job of openJobs) {
    const skillResult = scoreSkillMatches(job, candidate);
    const titlePts = scoreRoleTitle(job, candidate);
    const expPts = scoreExperience(job, candidate);
    const locModePts = scoreLocationAndMode(job, candidate);

    const raw = skillResult.points + titlePts + expPts + locModePts + noticePts + profilePts;
    const clamped = Math.max(25, Math.min(99, Math.round(raw)));

    if (clamped > bestScore) {
      bestScore = clamped;
      bestJobTitle = job?.title || 'Active Role';
      bestSkillsDetail =
        skillResult.totalJobSkills > 0
          ? `Skills ${skillResult.matchedSkills.length}/${skillResult.totalJobSkills}`
          : 'Role alignment';
    }
  }

  const noticeDays = Number(candidate?.noticePeriodDays ?? 30);
  const readinessLabel = noticeDays <= 0 ? 'Immediate LWD' : `${noticeDays}d notice`;

  return {
    matchScore: bestScore,
    matchSummary: `Best fit: ${bestJobTitle} • ${bestSkillsDetail} • ${readinessLabel}`,
  };
}
