/**
 * Privacy & consent sanitizers for the Recruiter Copilot.
 * Mirrors candidateRoutes.js rules so no locked contact info or
 * restricted candidate data is ever exposed to the LLM or chat response.
 */

export function sanitizeCandidateForCopilot(cand, isUnlocked = false) {
  const obj = cand?.toObject ? cand.toObject() : { ...cand };
  if (!obj || obj.consent?.discoverableInLwd === false) {
    return null;
  }

  const allowResume = obj.consent?.allowResumeView !== false && obj.resumeAvailable !== false;
  const allowSalary = Boolean(obj.consent?.shareCurrentSalary);

  return {
    id: String(obj._id || obj.id || ''),
    job360CandidateId: obj.job360CandidateId || '',
    name: obj.name || 'Candidate',
    designation: obj.designation || '',
    experienceYears: obj.experienceYears ?? 0,
    currentCompany: obj.currentCompany || '',
    location: obj.location || '',
    preferredLocations: Array.isArray(obj.preferredLocations) ? obj.preferredLocations : [],
    department: obj.department || '',
    workMode: obj.workMode || '',
    employmentType: obj.employmentType || '',
    expectedSalaryLpa: obj.expectedSalaryLpa ?? null,
    currentSalaryLpa: allowSalary ? obj.currentSalaryLpa ?? null : null,
    salaryDisplay: obj.salaryDisplay || '',
    skills: Array.isArray(obj.skills) ? obj.skills : [],
    noticePeriodDays: obj.noticePeriodDays ?? null,
    availability: obj.availability || '',
    lwdDate: obj.lwdDate || '',
    verified: Boolean(obj.verified),
    resumeAvailable: allowResume,
    matchScore: obj.matchScore ?? null,
    contactUnlocked: Boolean(isUnlocked),
    // Never pass raw contactEmail/contactPhone to LLM context; only unlock status
    summary: allowResume ? String(obj.summary || '').slice(0, 600) : '[Resume restricted by candidate consent]',
    employmentHistory: allowResume && Array.isArray(obj.employmentHistory)
      ? obj.employmentHistory.slice(0, 4).map((h) => ({
          title: h.title,
          company: h.company,
          period: h.period,
        }))
      : [],
  };
}

export function sanitizeJobForCopilot(job) {
  const obj = job?.toObject ? job.toObject() : { ...job };
  if (!obj) return null;
  return {
    id: String(obj._id || obj.id || ''),
    title: obj.title || '',
    department: obj.department || '',
    location: obj.location || '',
    workMode: obj.workMode || '',
    employmentType: obj.employmentType || '',
    experience: obj.experience || '',
    experienceMin: obj.experienceMin ?? 0,
    experienceMax: obj.experienceMax ?? 10,
    noticePeriod: obj.noticePeriod || '',
    salaryRange: obj.salaryRange || '',
    skills: Array.isArray(obj.skills) ? obj.skills : [],
    status: obj.status || 'Active',
    description: String(obj.description || '').slice(0, 800),
  };
}
