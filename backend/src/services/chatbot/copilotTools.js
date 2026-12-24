import CandidateProfile from '../../models/CandidateProfile.js';
import CandidateContact from '../../models/CandidateContact.js';
import Shortlist from '../../models/Shortlist.js';
import ShortlistFolder from '../../models/ShortlistFolder.js';
import Job from '../../models/Job.js';
import Application from '../../models/Application.js';
import Company from '../../models/Company.js';
import CompanyUser from '../../models/CompanyUser.js';
import Notification from '../../models/Notification.js';
import Subscription from '../../models/Subscription.js';
import SyncLog from '../../models/SyncLog.js';
import AuditLog from '../../models/AuditLog.js';
import IntegrationConfig from '../../models/IntegrationConfig.js';
import { hasPermission, ROLE_PERMISSIONS } from '../../config/permissions.js';
import { sanitizeCandidateForCopilot, sanitizeJobForCopilot } from './sanitizers.js';
import {
  buildCandidateMongoFilter,
  buildCandidateSort,
  rankCandidatesByRelevance,
} from '../candidateQueryBuilder.js';
import { getJob360Status } from '../../integrations/job360/job360Client.js';

const SKILL_ALIASES = [
  { canonical: 'React.js', pattern: /(?:^|[\s,/|(+])(react\.?js|reactjs|react)(?=$|[\s,/|)+.])/gi },
  { canonical: 'Node.js', pattern: /(?:^|[\s,/|(+])(node\.?js|nodejs|node)(?=$|[\s,/|)+.])/gi },
  { canonical: 'Express.js', pattern: /(?:^|[\s,/|(+])(express\.?js|expressjs|express)(?=$|[\s,/|)+.])/gi },
  { canonical: 'Next.js', pattern: /(?:^|[\s,/|(+])(next\.?js|nextjs)(?=$|[\s,/|)+.])/gi },
  { canonical: 'Tailwind CSS', pattern: /(?:^|[\s,/|(+])(tailwind(?:\s*css)?)(?=$|[\s,/|)+.])/gi },
  { canonical: 'TypeScript', pattern: /(?:^|[\s,/|(+])(typescript|\bts\b)(?=$|[\s,/|)+.])/gi },
  { canonical: 'JavaScript', pattern: /(?:^|[\s,/|(+])(javascript|\bjs\b)(?=$|[\s,/|)+.])/gi },
  { canonical: 'Angular', pattern: /\bangular\b/gi },
  { canonical: 'Vue.js', pattern: /(?:^|[\s,/|(+])(vue\.?js|vuejs|vue)(?=$|[\s,/|)+.])/gi },
  { canonical: 'Spring Boot', pattern: /\bspring\s*boot\b/gi },
  { canonical: 'Hibernate', pattern: /\bhibernate\b/gi },
  { canonical: 'Django', pattern: /\bdjango\b/gi },
  { canonical: 'Flask', pattern: /\bflask\b/gi },
  { canonical: 'FastAPI', pattern: /\bfastapi\b/gi },
  { canonical: 'MongoDB', pattern: /\bmongodb\b|\bmongo\b/gi },
  { canonical: 'PostgreSQL', pattern: /\bpostgresql\b|\bpostgres\b/gi },
  { canonical: 'Python', pattern: /\bpython\b/gi },
  { canonical: 'Java', pattern: /\bjava\b/gi },
  { canonical: 'C#', pattern: /(?:^|[\s,/|(+])c#(?=$|[\s,/|)+.])/gi },
  { canonical: '.NET', pattern: /(?:^|[\s,/|(+])(?:\.net|dotnet)(?=$|[\s,/|)+.])/gi },
  { canonical: 'C++', pattern: /(?:^|[\s,/|(+])c\+\+(?=$|[\s,/|)+.])/gi },
  { canonical: 'PHP', pattern: /\bphp\b/gi },
  { canonical: 'Ruby', pattern: /\bruby(?:\s+on\s+rails)?\b/gi },
  { canonical: 'Flutter', pattern: /\bflutter\b/gi },
  { canonical: 'React Native', pattern: /\breact\s*native\b/gi },
  { canonical: 'Kotlin', pattern: /\bkotlin\b/gi },
  { canonical: 'Swift', pattern: /\bswift\b/gi },
  { canonical: 'AWS', pattern: /\baws\b/gi },
  { canonical: 'Azure', pattern: /\bazure\b/gi },
  { canonical: 'GCP', pattern: /\bgcp\b|\bgoogle\s*cloud\b/gi },
  { canonical: 'Kubernetes', pattern: /\bkubernetes\b|\bk8s\b/gi },
  { canonical: 'Docker', pattern: /\bdocker\b/gi },
  { canonical: 'Terraform', pattern: /\bterraform\b/gi },
  { canonical: 'Prometheus', pattern: /\bprometheus\b/gi },
  { canonical: 'CI/CD', pattern: /(?:^|[\s,/|(+])(ci\s*\/\s*cd|cicd)(?=$|[\s,/|)+.])/gi },
  { canonical: 'Microservices', pattern: /\bmicroservices?\b/gi },
  { canonical: 'Figma', pattern: /\bfigma\b/gi },
  { canonical: 'Design Systems', pattern: /\bdesign\s*systems?\b/gi },
  { canonical: 'User Research', pattern: /\buser\s*research\b/gi },
  { canonical: 'Prototyping', pattern: /\bprototyping\b/gi },
  { canonical: 'Accessibility', pattern: /\baccessibility\b|\ba11y\b/gi },
  { canonical: 'SQL', pattern: /\bsql\b/gi },
  { canonical: 'Power BI', pattern: /\bpower\s*bi\b/gi },
  { canonical: 'Tableau', pattern: /\btableau\b/gi },
  { canonical: 'Excel', pattern: /\bexcel\b/gi },
  { canonical: 'HR Management', pattern: /\bhr\s*management\b/gi },
  { canonical: 'HRIS', pattern: /\bhris\b/gi },
  { canonical: 'Talent Acquisition', pattern: /\btalent\s*acquisition\b/gi },
  { canonical: 'People Management', pattern: /\bpeople\s*management\b/gi },
  { canonical: 'Enterprise Sales', pattern: /\benterprise\s*sales\b/gi },
  { canonical: 'Account Management', pattern: /\baccount\s*management\b/gi },
  { canonical: 'Lead Generation', pattern: /\blead\s*generation\b/gi },
  { canonical: 'CRM', pattern: /\bcrm\b/gi },
  { canonical: 'Negotiation', pattern: /\bnegotiation\b/gi },
  { canonical: 'Go', pattern: /\bgolang\b|\bgo(?=\s+(?:dev|developer|engineer|backend|lang))/gi },
];

const LOCATION_ALIASES = [
  { canonical: 'Bengaluru', pattern: /\b(bengaluru|bangalore|blr)\b/gi },
  { canonical: 'Hyderabad', pattern: /\b(hyderabad|hyd)\b/gi },
  { canonical: 'Pune', pattern: /\bpune\b/gi },
  { canonical: 'Mumbai', pattern: /\bmumbai\b/gi },
  { canonical: 'Chennai', pattern: /\bchennai\b/gi },
  { canonical: 'Delhi NCR', pattern: /\b(delhi\s*ncr|new\s*delhi|delhi|ncr|gurugram|gurgaon|noida)\b/gi },
  { canonical: 'Kolkata', pattern: /\bkolkata\b/gi },
  { canonical: 'Ahmedabad', pattern: /\bahmedabad\b/gi },
  { canonical: 'Kochi', pattern: /\b(kochi|cochin)\b/gi },
  { canonical: 'Jaipur', pattern: /\bjaipur\b/gi },
  { canonical: 'Indore', pattern: /\bindore\b/gi },
  { canonical: 'Chandigarh', pattern: /\bchandigarh\b/gi },
];

const ROLE_ALIASES = [
  { role: 'Full-Stack', pattern: /\b(full[\s-]?stack(?:\s*(?:dev(?:eloper)?|devloper|engineer))?|mern|mean)\b/gi },
  { role: 'Frontend', pattern: /\b(front[\s-]?end(?:\s*(?:dev(?:eloper)?|devloper|engineer|architect))?|ui\s*(?:engineer|developer|devloper))\b/gi },
  { role: 'Backend', pattern: /\b(back[\s-]?end(?:\s*(?:dev(?:eloper)?|devloper|engineer))?|server[\s-]?side)\b/gi },
  { role: 'DevOps', pattern: /\b(devops(?:\s*(?:engineer|lead))?|sre|platform\s*(?:engineer|lead)|cloud\s*engineer)\b/gi },
  { role: 'Designer', pattern: /\b(product\s*designer|ui\s*\/?\s*ux(?:\s*designer)?|ux\s*designer|ui\s*designer|designer)\b/gi },
  { role: 'Data', pattern: /\b(data\s*(?:analyst|analysts|scientist|scientists|engineer|engineers)|bi\s*specialist|business\s*intelligence)\b/gi },
  { role: 'HR', pattern: /\b(hr\s*(?:business\s*partner|executive|manager)|talent\s*partner|human\s*resources|hrbp|\bhr\b|recruiter)\b/gi },
  { role: 'Sales', pattern: /\b(account\s*executive|sales\s*manager|b2b\s*sales|growth\s*manager|business\s*development|\bsales\b)\b/gi },
  { role: 'QA', pattern: /\b(qa\s*(?:engineer|automation|tester)|quality\s*assurance|test\s*engineer|sdet)\b/gi },
  { role: 'Manager', pattern: /\b(product\s*manager|project\s*manager|engineering\s*manager)\b/gi },
];

const FILLER_WORDS = new Set([
  'find', 'search', 'show', 'filter', 'list', 'get', 'give', 'fetch', 'pull', 'display',
  'me', 'us', 'my', 'our', 'please', 'pls', 'can', 'could', 'would', 'you', 'i', 'we', 'do',
  'does', 'are', 'is', 'there', 'need', 'want', 'looking', 'for', 'with', 'who', 'have', 'has',
  'having', 'know', 'knows', 'knowing', 'skilled', 'some', 'few', 'good', 'best', 'top',
  'in', 'at', 'from', 'on', 'of', 'to', 'by', 'as', 'and', 'or', 'the', 'a', 'an', 'all',
  'any', 'only', 'just', 'strictly', 'also', 'add', 'plus', 'keep', 'retain', 'retaining',
  'matching', 'match', 'matches', 'candidates', 'candidate', 'profiles', 'profile', 'people',
  'talent', 'devs', 'dev', 'developers', 'developer', 'devlopers', 'devloper', 'develpers',
  'develper', 'devolopers', 'devoloper', 'developrs', 'developr', 'engineers', 'engineer',
  'enginers', 'enginer', 'specialists', 'specialist', 'leads', 'lead', 'professionals',
  'professional', 'programmers', 'programmer', 'coders', 'coder', 'architects', 'architect',
  'role', 'roles', 'job', 'position', 'skills', 'skill', 'location', 'locations', 'city',
  'prefer', 'preferred', 'preference', 'experience', 'experienced', 'exp', 'years', 'year',
  'yrs', 'yr', 'salary', 'ctc', 'package', 'pay', 'budget', 'lpa', 'lakhs', 'lakh',
  'notice', 'period', 'lwd', 'days', 'day', 'under', 'within', 'below', 'above', 'over',
  'less', 'more', 'than', 'up', 'upto', 'between', 'min', 'minimum', 'max', 'maximum',
  'least', 'most', 'join', 'joining', 'joiner', 'joiners', 'immediately', 'immediate',
  'available', 'availability', 'serving', 'ready', 'currently', 'named', 'called', 'reset',
  'clear', 'shortlisted', 'active', 'recent', 'recently', 'updated', 'mode', 'work', 'based',
  'located', 'near', 'around', 'senior', 'sr', 'junior', 'jr', 'associate', 'mid', 'level',
  'change', 'switch', 'instead', 'refine', 'narrow', 'make', 'it', 'them', 'those', 'that',
]);

function deriveSalaryRangePreset(minSalary, maxSalary) {
  const min = minSalary !== '' ? Number(minSalary) : null;
  const max = maxSalary !== '' ? Number(maxSalary) : null;
  if (min === null && max === 6) return '0-6';
  if (min === 6 && max === 12) return '6-12';
  if (min === 12 && max === 20) return '12-20';
  if (min === 20 && max === null) return '20+';
  return '';
}

/**
 * Extracts structured candidate search filters from natural-language recruiter queries.
 */
export function parseNaturalSearchFilters(text = '') {
  const input = String(text);
  let residual = input;

  const filters = {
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

  const stripMatch = (regex) => {
    residual = residual.replace(regex, ' ');
  };

  for (const { canonical, pattern } of SKILL_ALIASES) {
    pattern.lastIndex = 0;
    if (pattern.test(input)) {
      if (!filters.skills.includes(canonical)) filters.skills.push(canonical);
      pattern.lastIndex = 0;
      stripMatch(pattern);
    }
  }

  for (const { canonical, pattern } of LOCATION_ALIASES) {
    pattern.lastIndex = 0;
    if (pattern.test(input)) {
      filters.location = canonical;
      pattern.lastIndex = 0;
      stripMatch(pattern);
      break;
    }
  }

  if (/\bremote\b/i.test(input)) {
    filters.workMode = 'Remote';
    stripMatch(/\bremote\b/gi);
  } else if (/\bhybrid\b/i.test(input)) {
    filters.workMode = 'Hybrid';
    stripMatch(/\bhybrid\b/gi);
  } else if (/\bonsite\b|\bon-site\b|\bon\s+site\b/i.test(input)) {
    filters.workMode = 'Onsite';
    stripMatch(/\bonsite\b|\bon-site\b|\bon\s+site\b/gi);
  }

  for (const { role, pattern } of ROLE_ALIASES) {
    pattern.lastIndex = 0;
    if (pattern.test(input)) {
      filters.jobRole = role;
      pattern.lastIndex = 0;
      stripMatch(pattern);
      break;
    }
  }

  // Notice period extraction
  if (/\bimmediate(?:ly)?(?:\s+joiners?)?\b|\bjoin\s+immediately\b/i.test(input)) {
    filters.noticeMaxDays = '0';
    stripMatch(/\bimmediate(?:ly)?(?:\s+joiners?)?\b|\bjoin\s+immediately\b/gi);
  } else {
    const noticeMinMatch = input.match(/(\d{1,3})\+\s*days?(?:\s*(?:notice|lwd))?/i);
    const noticeMaxMatch =
      input.match(/(?:within|under|below|<=?|max(?:imum)?|less\s*than|up\s*to|upto)\s*(\d{1,3})\s*days?(?:\s*(?:notice|lwd))?/i) ||
      input.match(/(\d{1,3})\s*days?\s*(?:notice|lwd)/i) ||
      input.match(/(?:notice|lwd)\s*(?:of|<=?|:)?\s*(\d{1,3})\s*days?/i);

    if (noticeMinMatch) {
      filters.noticeMinDays = String(Math.min(180, Number(noticeMinMatch[1])));
      stripMatch(/(\d{1,3})\+\s*days?(?:\s*(?:notice|lwd))?/gi);
    } else if (noticeMaxMatch) {
      filters.noticeMaxDays = String(Math.min(180, Number(noticeMaxMatch[1])));
      stripMatch(/(?:within|under|below|<=?|max(?:imum)?|less\s*than|up\s*to|upto)\s*\d{1,3}\s*days?(?:\s*(?:notice|lwd))?/gi);
      stripMatch(/\d{1,3}\s*days?\s*(?:notice|lwd)/gi);
      stripMatch(/(?:notice|lwd)\s*(?:of|<=?|:)?\s*\d{1,3}\s*days?/gi);
    }
  }

  // Experience extraction
  const expRange = input.match(/(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*(?:\+?\s*)?(?:yrs?|years?)(?:\s*(?:of)?\s*(?:exp(?:erience)?))?/i);
  if (expRange) {
    filters.minExp = expRange[1];
    filters.maxExp = expRange[2];
    stripMatch(/(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*(?:\+?\s*)?(?:yrs?|years?)(?:\s*(?:of)?\s*(?:exp(?:erience)?))?/gi);
  } else {
    const expMax = input.match(/(?:under|below|less\s*than|up\s*to|upto|max(?:imum)?|<=?)\s*(\d+(?:\.\d+)?)\s*(?:yrs?|years?)(?:\s*(?:of)?\s*(?:exp(?:erience)?))?/i);
    const expMin =
      input.match(/(?:above|over|more\s*than|at\s*least|min(?:imum)?|>=?)\s*(\d+(?:\.\d+)?)\s*(?:yrs?|years?)(?:\s*(?:of)?\s*(?:exp(?:erience)?))?/i) ||
      input.match(/(\d+(?:\.\d+)?)\+\s*(?:yrs?|years?)(?:\s*(?:of)?\s*(?:exp(?:erience)?))?/i) ||
      input.match(/(\d+(?:\.\d+)?)\s*(?:yrs?|years?)(?:\s*(?:of)?\s*(?:exp(?:erience)?))?/i);

    if (expMax) {
      filters.maxExp = expMax[1];
      stripMatch(/(?:under|below|less\s*than|up\s*to|upto|max(?:imum)?|<=?)\s*\d+(?:\.\d+)?\s*(?:yrs?|years?)(?:\s*(?:of)?\s*(?:exp(?:erience)?))?/gi);
    } else if (expMin) {
      filters.minExp = expMin[1];
      stripMatch(/(?:above|over|more\s*than|at\s*least|min(?:imum)?|>=?)?\s*\d+(?:\.\d+)?\+?\s*(?:yrs?|years?)(?:\s*(?:of)?\s*(?:exp(?:erience)?))?/gi);
    } else if (/\bfresher\b|\bentry[\s-]?level\b/i.test(input)) {
      filters.minExp = '0';
      filters.maxExp = '1';
      stripMatch(/\bfresher\b|\bentry[\s-]?level\b/gi);
    } else if (/\b(?:senior|sr\.?|lead|principal|staff)\b/i.test(input)) {
      filters.minExp = '3';
      stripMatch(/\b(?:senior|sr\.?|lead|principal|staff)\b/gi);
    } else if (/\b(?:junior|jr\.?|associate)\b/i.test(input)) {
      filters.maxExp = '2';
      stripMatch(/\b(?:junior|jr\.?|associate)\b/gi);
    }
  }

  // Salary extraction (LPA / Lakhs)
  const salaryRangeMatch = input.match(
    /(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:-|to)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?|l\b)/i
  );
  if (salaryRangeMatch) {
    filters.minSalary = salaryRangeMatch[1];
    filters.maxSalary = salaryRangeMatch[2];
    stripMatch(/(?:₹|rs\.?|inr)?\s*\d+(?:\.\d+)?\s*(?:-|to)\s*(?:₹|rs\.?|inr)?\s*\d+(?:\.\d+)?\s*(?:lpa|lakhs?|l\b)/gi);
  } else {
    const salMaxMatch = input.match(
      /(?:under|below|within|up\s*to|upto|less\s*than|max(?:imum)?|budget(?:\s*of)?|<=?)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?)/i
    );
    const salMinMatch =
      input.match(/(?:above|over|more\s*than|at\s*least|min(?:imum)?|>=?)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?)/i) ||
      input.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\+\s*(?:lpa|lakhs?)/i);
    const salBareMatch = input.match(/(?:salary|ctc|package)?\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?)/i);

    if (salMaxMatch) {
      filters.maxSalary = salMaxMatch[1];
      stripMatch(/(?:under|below|within|up\s*to|upto|less\s*than|max(?:imum)?|budget(?:\s*of)?|<=?)\s*(?:₹|rs\.?|inr)?\s*\d+(?:\.\d+)?\s*(?:lpa|lakhs?)/gi);
    } else if (salMinMatch) {
      filters.minSalary = salMinMatch[1];
      stripMatch(/(?:above|over|more\s*than|at\s*least|min(?:imum)?|>=?)?\s*(?:₹|rs\.?|inr)?\s*\d+(?:\.\d+)?\+?\s*(?:lpa|lakhs?)/gi);
    } else if (salBareMatch) {
      filters.maxSalary = salBareMatch[1];
      stripMatch(/(?:salary|ctc|package)?\s*(?:₹|rs\.?|inr)?\s*\d+(?:\.\d+)?\s*(?:lpa|lakhs?)/gi);
    }
  }
  filters.salaryRange = deriveSalaryRangePreset(filters.minSalary, filters.maxSalary);

  if (/\bresume\b|\bcv\b/i.test(input)) {
    filters.resumeOnly = true;
    stripMatch(/\bresume\b|\bcv\b/gi);
  }
  if (/\bverified\b/i.test(input)) {
    filters.verifiedOnly = true;
    stripMatch(/\bverified\b/gi);
  }
  if (/\bshortlisted\b/i.test(input)) {
    filters.shortlistedOnly = true;
    stripMatch(/\bshortlisted\b/gi);
  }

  // Keep any meaningful leftover keywords (candidate name, company, unlisted skill, Job360 ID, etc.)
  const cleanedTokens = residual
    .replace(/[?,!;:"'()]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.,]+|[.,]+$/g, '').trim())
    .filter((t) => t.length > 0 && !FILLER_WORDS.has(t.toLowerCase()));

  if (cleanedTokens.length > 0) {
    filters.query = cleanedTokens.join(' ');
  }

  return filters;
}

export async function toolSearchCandidates(user, rawFilters = {}) {
  if (!hasPermission(user.role, 'viewCandidates')) {
    return { allowed: false, message: `Role "${user.role}" does not have permission to view candidates.` };
  }

  const baseFilter = buildCandidateMongoFilter(rawFilters);
  const sortSpec = buildCandidateSort('relevant');

  const [shortlistDocs, unlockedDocs] = await Promise.all([
    Shortlist.find({ companyId: user.companyId }).select('candidateId').lean(),
    CandidateContact.find({ companyId: user.companyId }).select('candidateId').lean(),
  ]);

  const shortlistedIds = shortlistDocs.map((s) => s.candidateId);
  const effectiveClauses = baseFilter.$and ? [...baseFilter.$and] : [baseFilter];
  if (rawFilters.shortlistedOnly) {
    effectiveClauses.push({ _id: { $in: shortlistedIds } });
  }
  const finalFilter = effectiveClauses.length === 1 ? effectiveClauses[0] : { $and: effectiveClauses };

  const [items, matchingMeta] = await Promise.all([
    CandidateProfile.find(finalFilter).sort(sortSpec).limit(500),
    CandidateProfile.find(finalFilter).select('_id lastActiveMinutes lastUpdatedDays noticePeriodDays').lean(),
  ]);

  const rankedTop5 = rankCandidatesByRelevance(items, rawFilters).slice(0, 5);
  const shortlistedSet = new Set(shortlistedIds.map((id) => id.toString()));
  const unlockedSet = new Set(unlockedDocs.map((d) => d.candidateId.toString()));
  const candidates = rankedTop5
    .map((c) => sanitizeCandidateForCopilot(c, unlockedSet.has(c._id.toString())))
    .filter(Boolean);

  const counts = {
    all: matchingMeta.length,
    active: matchingMeta.filter((c) => c.lastActiveMinutes <= 360).length,
    shortlisted: matchingMeta.filter((c) => shortlistedSet.has(c._id.toString())).length,
    updated: matchingMeta.filter((c) => c.lastUpdatedDays <= 2).length,
    available: matchingMeta.filter((c) => c.noticePeriodDays <= 15).length,
  };

  return {
    allowed: true,
    total: matchingMeta.length,
    remainingCount: Math.max(0, matchingMeta.length - candidates.length),
    counts,
    filters: rawFilters,
    candidates,
  };
}

export async function toolAnalyzeCandidateFit(user, { candidateId, jobId } = {}) {
  if (!hasPermission(user.role, 'viewCandidates')) {
    return { allowed: false, message: `Role "${user.role}" cannot view candidates.` };
  }

  const candidate = candidateId ? await CandidateProfile.findById(candidateId) : null;
  if (!candidate || !candidate.consent?.discoverableInLwd) {
    return { allowed: false, message: 'Candidate not found or not discoverable under consent settings.' };
  }

  const unlocked = await CandidateContact.exists({
    companyId: user.companyId,
    candidateId: candidate._id,
  });

  await AuditLog.create({
    companyId: user.companyId,
    actorUserId: user._id,
    action: 'COPILOT_ANALYZE_CANDIDATE',
    targetType: 'CandidateProfile',
    targetId: candidate._id.toString(),
  });

  const safeCandidate = sanitizeCandidateForCopilot(candidate, Boolean(unlocked));
  const jobs = jobId
    ? await Job.find({ _id: jobId, companyId: user.companyId })
    : await Job.find({ companyId: user.companyId, status: 'Active' }).sort({ createdAt: -1 }).limit(3);

  const safeJobs = jobs.map(sanitizeJobForCopilot).filter(Boolean);
  const comparisons = safeJobs.map((job) => {
    const jobSkills = (job.skills || []).map((s) => s.toLowerCase());
    const candSkills = (safeCandidate.skills || []).map((s) => s.toLowerCase());
    const matchedSkills = job.skills.filter((s) => candSkills.some((cs) => cs.includes(s.toLowerCase())));
    const missingSkills = job.skills.filter((s) => !candSkills.some((cs) => cs.includes(s.toLowerCase())));
    const skillRatio = jobSkills.length > 0 ? Math.round((matchedSkills.length / jobSkills.length) * 100) : 75;
    const expFit =
      safeCandidate.experienceYears >= (job.experienceMin ?? 0) &&
      safeCandidate.experienceYears <= (job.experienceMax ?? 20);

    return {
      jobId: job.id,
      jobTitle: job.title,
      skillMatchPercent: skillRatio,
      matchedSkills,
      missingSkills,
      experienceFit: expFit,
      noticePeriodDays: safeCandidate.noticePeriodDays,
    };
  });

  return {
    allowed: true,
    candidate: safeCandidate,
    comparisons,
  };
}

export async function toolGetPipelineSummary(user) {
  const [jobs, applications, shortlists, contacts, sub] = await Promise.all([
    Job.find({ companyId: user.companyId }).select('title status department location'),
    Application.find({ companyId: user.companyId })
      .populate('candidateId', 'name designation')
      .populate('jobId', 'title')
      .sort({ createdAt: -1 })
      .select('stage jobId candidateId updatedAt'),
    Shortlist.find({ companyId: user.companyId }).select('status folderName'),
    CandidateContact.find({ companyId: user.companyId }).select('followUpStatus'),
    Subscription.findOne({ companyId: user.companyId }).select('planName creditsBalance'),
  ]);

  const stageCounts = {};
  for (const app of applications) {
    stageCounts[app.stage] = (stageCounts[app.stage] || 0) + 1;
  }

  const interviewStageCount = applications.filter((a) =>
    ['Technical Interview', 'HR Round'].includes(a.stage)
  ).length;
  const interviewContactCount = contacts.filter((c) => c.followUpStatus === 'Interview Scheduled').length;

  return {
    allowed: true,
    activeJobs: jobs.filter((j) => j.status === 'Active').length,
    totalJobs: jobs.length,
    activeJobTitles: jobs.filter((j) => j.status === 'Active').slice(0, 5).map((j) => j.title),
    totalApplications: applications.length,
    shortlistsCount: shortlists.length,
    unlockedContactsCount: contacts.length,
    interviewsCount: interviewStageCount + interviewContactCount,
    stageCounts,
    recentApplications: applications.slice(0, 4).map((a) => ({
      candidateName: a.candidateId?.name || 'Candidate',
      jobTitle: a.jobId?.title || 'Job Opening',
      stage: a.stage,
    })),
    creditsBalance: sub?.creditsBalance ?? null,
    planName: sub?.planName || 'Active Plan',
  };
}

export async function toolGetAccountOverview(user) {
  const rolePerms = ROLE_PERMISSIONS[user.role] || {};
  const [company, teamUsers, unreadNotifications, sub, j360Config, latestLog] = await Promise.all([
    Company.findById(user.companyId).select('name industry size location verificationStatus website').lean(),
    CompanyUser.find({ companyId: user.companyId }).select('name role department status').lean(),
    Notification.countDocuments({ companyId: user.companyId, unread: true }),
    Subscription.findOne({ companyId: user.companyId }).select('planName planId creditsBalance').lean(),
    IntegrationConfig.findOne({ provider: 'job360' }).select('syncFrequency enforceConsent').lean(),
    hasPermission(user.role, 'manageJob360Api')
      ? SyncLog.findOne().sort({ createdAt: -1 }).select('mode status upserted skippedConsent errorCount createdAt').lean()
      : Promise.resolve(null),
  ]);

  const roleBreakdown = {};
  for (const u of teamUsers) {
    roleBreakdown[u.role] = (roleBreakdown[u.role] || 0) + 1;
  }

  return {
    allowed: true,
    currentUser: {
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
    },
    permissions: rolePerms,
    company: company
      ? {
          name: company.name,
          industry: company.industry,
          size: company.size,
          location: company.location,
          verificationStatus: company.verificationStatus,
        }
      : null,
    teamCount: teamUsers.length,
    roleBreakdown,
    // Only list member names/roles when authorized to manageUsers
    teamMembers: hasPermission(user.role, 'manageUsers')
      ? teamUsers.slice(0, 8).map((u) => ({ name: u.name, role: u.role, department: u.department, status: u.status }))
      : null,
    unreadNotifications,
    billing: hasPermission(user.role, 'manageBilling')
      ? { planName: sub?.planName || 'Growth Pro', creditsBalance: sub?.creditsBalance ?? 0 }
      : { restricted: true, creditsBalance: sub?.creditsBalance ?? null },
    job360: {
      connected: getJob360Status().connected,
      syncFrequency: j360Config?.syncFrequency || 'Every 15 Minutes',
      enforceConsent: j360Config ? j360Config.enforceConsent : true,
      latestSync: latestLog
        ? {
            mode: latestLog.mode,
            status: latestLog.status,
            upserted: latestLog.upserted,
            skippedConsent: latestLog.skippedConsent,
          }
        : null,
    },
  };
}

export async function toolGetShortlistsSummary(user) {
  const [folders, shortlists] = await Promise.all([
    ShortlistFolder.find({ companyId: user.companyId }).select('name description').lean(),
    Shortlist.find({ companyId: user.companyId }).select('folderId folderName status').lean(),
  ]);

  const folderStats = folders.map((f) => ({
    name: f.name,
    count: shortlists.filter((s) => String(s.folderId) === String(f._id) || s.folderName === f.name).length,
  }));

  const statusCounts = {};
  for (const s of shortlists) {
    statusCounts[s.status] = (statusCounts[s.status] || 0) + 1;
  }

  return {
    allowed: true,
    totalShortlisted: shortlists.length,
    folderCount: folders.length,
    folderStats,
    statusCounts,
  };
}

export async function toolGetJobsSummary(user) {
  const jobs = await Job.find({ companyId: user.companyId }).sort({ createdAt: -1 }).limit(15);
  const safeJobs = jobs.map(sanitizeJobForCopilot).filter(Boolean);
  return {
    allowed: true,
    canManageJobs: hasPermission(user.role, 'manageJobs'),
    totalJobs: safeJobs.length,
    activeCount: safeJobs.filter((j) => j.status === 'Active').length,
    pausedCount: safeJobs.filter((j) => j.status === 'Paused').length,
    archivedCount: safeJobs.filter((j) => j.status === 'Archived').length,
    jobs: safeJobs.slice(0, 6),
  };
}

export function toolDraftJobPost(user, promptText = '') {
  if (!hasPermission(user.role, 'manageJobs')) {
    return {
      allowed: false,
      message: `Role "${user.role}" does not have permission to create or manage job postings.`,
    };
  }

  const parsed = parseNaturalSearchFilters(promptText);
  const titleMatch = promptText.match(/(?:for|as|jd for|job for)\s+([a-z0-9\s/+-]{3,45}?)(?:\s+with|\s+in|\s+\d|$)/i);
  const title = titleMatch ? titleMatch[1].trim().replace(/\b\w/g, (c) => c.toUpperCase()) : 'Full-Stack Software Engineer';
  const skills = parsed.skills.length > 0 ? parsed.skills : ['React.js', 'Node.js', 'MongoDB'];

  return {
    allowed: true,
    draft: {
      title,
      department: /hr/i.test(promptText) ? 'Human Resources' : /figma|design/i.test(promptText) ? 'Design' : 'Engineering',
      location: parsed.location || 'Bengaluru',
      workMode: parsed.workMode || 'Hybrid',
      employmentType: 'Full-time',
      experience: parsed.minExp || '3',
      noticePeriod: parsed.noticeMaxDays ? `Up to ${parsed.noticeMaxDays} Days` : 'Up to 30 Days (LWD)',
      negotiation: 'Negotiable',
      salaryRange: '₹12 - 20 LPA',
      skills: skills.join(', '),
      status: 'Active',
      description: `We are hiring a ${title} to join our team (${parsed.workMode || 'Hybrid'} - ${parsed.location || 'Bengaluru'}).\n\nKey Responsibilities:\n• Design, build, and maintain scalable production features.\n• Collaborate across engineering, product, and QA teams.\n\nRequired Skills:\n• Strong hands-on experience with ${skills.join(', ')}.\n• Immediate joiners or candidates serving notice (LWD) preferred.`,
    },
  };
}

export async function toolGetWorkspaceHelp(user, promptText = '') {
  const rolePerms = ROLE_PERMISSIONS[user.role] || {};
  let syncSummary = null;

  if (hasPermission(user.role, 'manageJob360Api') && /job360|sync|webhook/i.test(promptText)) {
    const logs = await SyncLog.find({}).sort({ createdAt: -1 }).limit(3).lean();
    syncSummary = logs.map((l) => ({
      mode: l.mode,
      status: l.status,
      processed: l.processed,
      upserted: l.upserted,
      skippedConsent: l.skippedConsent,
      errorCount: l.errorCount,
      message: l.message,
    }));
  }

  return {
    allowed: true,
    role: user.role,
    permissions: rolePerms,
    canViewSyncLogs: hasPermission(user.role, 'manageJob360Api'),
    syncSummary,
  };
}
