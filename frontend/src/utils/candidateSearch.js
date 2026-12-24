export const INITIAL_CANDIDATE_FILTERS = {
  query: '',
  jobRole: '',
  location: '',
  expBuckets: [],
  minExp: '',
  maxExp: '',
  salaryRange: '',
  minSalary: '',
  maxSalary: '',
  qualification: '',
  noticePeriod: '',
  noticeMinDays: '',
  skills: [],
  department: '',
  industry: '',
  workMode: '',
  employmentType: '',
  language: '',
  englishProficiency: '',
  certification: '',
  resumeOnly: false,
  verifiedOnly: false,
  shortlistedOnly: false,
};

function escapeReg(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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

export function extractFiltersLocal(text = '') {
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

export function hasExtractedSearchFilters(f = {}) {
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

export function buildSkillMatcher(skill) {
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
  if (s === 'java') {
    return /(?:^|[\s/+,-])(?:core\s+)?java(?:\s*(?:\d+|ee|se))?(?=$|[\s/+,-])/i;
  }
  if (s === 'javascript' || s === 'js') {
    return /(?:^|[\s/+,-])(?:javascript|js)(?=$|[\s/+,-])/i;
  }
  if (s === 'typescript' || s === 'ts') {
    return /(?:^|[\s/+,-])(?:typescript|ts)(?=$|[\s/+,-])/i;
  }
  if (s === 'go' || s === 'golang') {
    return /(?:^|[\s/+,-])(?:go|golang)(?=$|[\s/+,-])/i;
  }
  return new RegExp(`(?:^|[\\s/+,.-])${escapeReg(raw)}(?=$|[\\s/+,.-])`, 'i');
}

export function buildLocationMatcher(location) {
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
  return new RegExp(escapeReg(loc), 'i');
}

export function filterCandidatesList(candidates = [], filters = {}, isCandidateShortlisted = () => false) {
  let list = candidates.filter((c) => c.consent?.discoverableInLwd !== false);

  if (filters.shortlistedOnly) {
    list = list.filter((c) => isCandidateShortlisted(c.id));
  }

  if (filters.query && filters.query.trim()) {
    const trimmed = filters.query.trim();
    const tokens = /^J360-/i.test(trimmed) ? [trimmed] : trimmed.split(/\s+/).filter(Boolean).slice(0, 5);
    list = list.filter((c) => {
      const haystack = [
        c.name,
        c.designation,
        c.jobRole,
        c.currentCompany,
        c.location,
        ...(c.preferredLocations || []),
        c.department,
        c.industry,
        c.degree,
        c.job360CandidateId,
        ...(c.skills || []),
        ...(c.languages || []),
      ]
        .filter(Boolean)
        .join(' ');
      return tokens.every((tok) => {
        const regex =
          tok.length <= 4
            ? new RegExp(`(?:^|[\\s/+,.-])${escapeReg(tok)}(?=$|[\\s/+,.-])`, 'i')
            : new RegExp(escapeReg(tok), 'i');
        return regex.test(haystack);
      });
    });
  }

  if (filters.jobRole && filters.jobRole.trim()) {
    const roleKey = filters.jobRole.trim().toLowerCase();
    const roleRegex = ROLE_REGEX_MAP[roleKey] || new RegExp(escapeReg(filters.jobRole.trim()), 'i');
    list = list.filter((c) =>
      [c.jobRole, c.designation, c.department, ...(c.skills || [])]
        .filter(Boolean)
        .some((field) => roleRegex.test(field))
    );
  }

  if (filters.location && filters.location.trim()) {
    const locRegex = buildLocationMatcher(filters.location);
    list = list.filter(
      (c) => locRegex.test(c.location || '') || (c.preferredLocations || []).some((l) => locRegex.test(l))
    );
  }

  if (Array.isArray(filters.expBuckets) && filters.expBuckets.length > 0) {
    list = list.filter((c) =>
      filters.expBuckets.some((b) => {
        if (b === 'fresher') return c.experienceYears <= 1;
        if (b === '1-3') return c.experienceYears >= 1 && c.experienceYears <= 3;
        if (b === '3-5') return c.experienceYears >= 3 && c.experienceYears <= 5;
        if (b === '5+') return c.experienceYears >= 5;
        return true;
      })
    );
  }

  if (filters.minExp !== '' && filters.minExp !== undefined) {
    list = list.filter((c) => c.experienceYears >= Number(filters.minExp));
  }
  if (filters.maxExp !== '' && filters.maxExp !== undefined) {
    list = list.filter((c) => c.experienceYears <= Number(filters.maxExp));
  }

  if (filters.salaryRange) {
    list = list.filter((c) => {
      const s = c.expectedSalaryLpa;
      if (filters.salaryRange === '0-6') return s <= 6;
      if (filters.salaryRange === '6-12') return s >= 6 && s <= 12;
      if (filters.salaryRange === '12-20') return s >= 12 && s <= 20;
      if (filters.salaryRange === '20+') return s >= 20;
      return true;
    });
  }
  if (filters.minSalary !== '' && filters.minSalary !== undefined) {
    list = list.filter((c) => c.expectedSalaryLpa >= Number(filters.minSalary));
  }
  if (filters.maxSalary !== '' && filters.maxSalary !== undefined) {
    list = list.filter((c) => c.expectedSalaryLpa <= Number(filters.maxSalary));
  }

  if (filters.qualification) {
    list = list.filter((c) =>
      (c.qualification || '').toLowerCase().includes(filters.qualification.toLowerCase()) ||
      (c.degree || '').toLowerCase().includes(filters.qualification.toLowerCase())
    );
  }

  const noticeMax = filters.noticePeriod !== undefined && filters.noticePeriod !== ''
    ? filters.noticePeriod
    : filters.noticeMaxDays;
  if (noticeMax !== '' && noticeMax !== undefined) {
    if (String(noticeMax) === '60+') {
      list = list.filter((c) => c.noticePeriodDays >= 60);
    } else {
      list = list.filter((c) => c.noticePeriodDays <= Number(noticeMax));
    }
  }
  if (filters.noticeMinDays !== '' && filters.noticeMinDays !== undefined) {
    list = list.filter((c) => c.noticePeriodDays >= Number(filters.noticeMinDays));
  }

  if (Array.isArray(filters.skills) && filters.skills.length > 0) {
    list = list.filter((c) =>
      filters.skills.every((sk) => {
        const skRegex = buildSkillMatcher(sk);
        return (
          (c.skills || []).some((cs) => skRegex.test(cs)) ||
          skRegex.test(c.designation || '') ||
          skRegex.test(c.jobRole || '')
        );
      })
    );
  }

  if (filters.department) {
    list = list.filter((c) => (c.department || '').toLowerCase() === filters.department.toLowerCase());
  }
  if (filters.industry) {
    list = list.filter((c) => (c.industry || '').toLowerCase().includes(filters.industry.toLowerCase()));
  }
  if (filters.workMode) {
    list = list.filter((c) => (c.workMode || '').toLowerCase() === filters.workMode.toLowerCase());
  }
  if (filters.employmentType) list = list.filter((c) => c.employmentType === filters.employmentType);
  if (filters.language) {
    list = list.filter((c) =>
      (c.languages || []).some((l) => l.toLowerCase().includes(filters.language.toLowerCase()))
    );
  }
  if (filters.englishProficiency) {
    list = list.filter((c) =>
      (c.englishProficiency || '').toLowerCase().includes(filters.englishProficiency.toLowerCase())
    );
  }
  if (filters.certification) {
    list = list.filter((c) =>
      (c.certifications || []).some((cert) =>
        cert.toLowerCase().includes(filters.certification.toLowerCase())
      )
    );
  }
  if (filters.resumeOnly) list = list.filter((c) => c.resumeAvailable && c.consent?.allowResumeView);
  if (filters.verifiedOnly) list = list.filter((c) => c.verified);

  return list;
}

export function scoreCandidateRelevance(candidate, filters = {}) {
  const c = candidate || {};
  let score = 0;

  // 1. Resume matching score (up to 45 pts)
  const baseMatchScore = Math.max(0, Math.min(100, Number(c.matchScore) || 0));
  score += baseMatchScore * 0.4;
  const allowResume = c.resumeAvailable && c.consent?.allowResumeView !== false;
  if (allowResume) score += 5;

  // 2. Skills & role alignment (up to 35 pts)
  const requestedSkills = Array.isArray(filters.skills)
    ? filters.skills.map((s) => String(s).trim()).filter(Boolean)
    : typeof filters.skills === 'string' && filters.skills.trim()
      ? filters.skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
  const candSkills = Array.isArray(c.skills) ? c.skills : [];
  const titleText = `${c.designation || ''} ${c.jobRole || ''}`;
  const resumeSummary = allowResume ? String(c.summary || '') : '';

  if (requestedSkills.length > 0) {
    let matchedCount = 0;
    for (const sk of requestedSkills) {
      const skRegex = buildSkillMatcher(sk);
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

  if (filters.jobRole && String(filters.jobRole).trim()) {
    const roleKey = String(filters.jobRole).trim().toLowerCase();
    const roleRegex = ROLE_REGEX_MAP[roleKey] || new RegExp(escapeReg(String(filters.jobRole).trim()), 'i');
    if (roleRegex.test(c.designation || '') || roleRegex.test(c.jobRole || '')) {
      score += 5;
    } else if (roleRegex.test(c.department || '') || candSkills.some((s) => roleRegex.test(s))) {
      score += 2.5;
    }
  } else if (requestedSkills.length > 0) {
    score += 5;
  }

  const rawQuery = String(filters.query ?? filters.q ?? '').trim();
  if (rawQuery) {
    const tokens = rawQuery.split(/\s+/).filter(Boolean).slice(0, 5);
    const searchable = `${c.name || ''} ${titleText} ${candSkills.join(' ')} ${resumeSummary}`;
    let tokenHits = 0;
    for (const tok of tokens) {
      if (new RegExp(escapeReg(tok), 'i').test(searchable)) tokenHits += 1;
    }
    if (tokens.length > 0) {
      score += (tokenHits / tokens.length) * 6;
    }
  }

  // 3. Experience alignment (up to 15 pts)
  const exp = Math.max(0, Number(c.experienceYears) || 0);
  const hasMinExp = filters.minExp !== undefined && filters.minExp !== '' && !Number.isNaN(Number(filters.minExp));
  const hasMaxExp = filters.maxExp !== undefined && filters.maxExp !== '' && !Number.isNaN(Number(filters.maxExp));

  if (hasMinExp && hasMaxExp) {
    const mid = (Number(filters.minExp) + Number(filters.maxExp)) / 2;
    score += Math.max(5, 15 - Math.abs(exp - mid) * 3);
  } else if (hasMinExp) {
    score += 10 + Math.min(5, Math.max(0, exp - Number(filters.minExp)));
  } else if (hasMaxExp) {
    score += 10 + Math.min(5, Math.max(0, Number(filters.maxExp) - exp));
  } else {
    score += Math.min(15, exp * 2);
  }

  // 4. Location & work mode alignment (up to 15 pts)
  if (filters.location && String(filters.location).trim()) {
    const locRegex = buildLocationMatcher(filters.location);
    if (locRegex.test(c.location || '')) {
      score += 15;
    } else if (Array.isArray(c.preferredLocations) && c.preferredLocations.some((l) => locRegex.test(l))) {
      score += 7;
    }
  }
  if (filters.workMode && String(filters.workMode).trim()) {
    if (String(c.workMode || '').toLowerCase() === String(filters.workMode).trim().toLowerCase()) {
      score += 4;
    }
  }

  return Math.round(score * 100) / 100;
}

export function rankCandidatesByRelevance(candidates = [], filters = {}) {
  return [...candidates]
    .map((cand) => ({
      cand,
      score: scoreCandidateRelevance(cand, filters),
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

export function normalizePayloadToUiFilters(payload = {}) {
  const skills = Array.isArray(payload.skills)
    ? payload.skills
    : typeof payload.skills === 'string' && payload.skills.trim()
      ? payload.skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  return {
    ...INITIAL_CANDIDATE_FILTERS,
    query: payload.query ?? '',
    jobRole: payload.jobRole ?? '',
    location: payload.location ?? '',
    workMode: payload.workMode ?? '',
    noticePeriod:
      payload.noticeMaxDays !== undefined && payload.noticeMaxDays !== ''
        ? String(payload.noticeMaxDays)
        : payload.noticePeriod !== undefined && payload.noticePeriod !== ''
          ? String(payload.noticePeriod)
          : '',
    noticeMinDays: payload.noticeMinDays !== undefined ? String(payload.noticeMinDays) : '',
    minExp: payload.minExp !== undefined ? String(payload.minExp) : '',
    maxExp: payload.maxExp !== undefined ? String(payload.maxExp) : '',
    salaryRange: payload.salaryRange ?? '',
    minSalary: payload.minSalary !== undefined ? String(payload.minSalary) : '',
    maxSalary: payload.maxSalary !== undefined ? String(payload.maxSalary) : '',
    skills,
    resumeOnly: Boolean(payload.resumeOnly),
    verifiedOnly: Boolean(payload.verifiedOnly),
    shortlistedOnly: Boolean(payload.shortlistedOnly),
  };
}

export function buildSearchParamsFromFilters(filters = {}) {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.jobRole) params.set('jobRole', filters.jobRole);
  if (filters.location) params.set('location', filters.location);
  if (filters.workMode) params.set('workMode', filters.workMode);
  if (filters.noticeMaxDays !== undefined && filters.noticeMaxDays !== '') {
    params.set('noticePeriod', String(filters.noticeMaxDays));
  } else if (filters.noticePeriod !== undefined && filters.noticePeriod !== '') {
    params.set('noticePeriod', String(filters.noticePeriod));
  }
  if (filters.noticeMinDays !== undefined && filters.noticeMinDays !== '') {
    params.set('noticeMinDays', String(filters.noticeMinDays));
  }
  if (filters.minExp !== undefined && filters.minExp !== '') params.set('minExp', String(filters.minExp));
  if (filters.maxExp !== undefined && filters.maxExp !== '') params.set('maxExp', String(filters.maxExp));
  if (filters.salaryRange) params.set('salaryRange', filters.salaryRange);
  if (filters.minSalary !== undefined && filters.minSalary !== '') params.set('minSalary', String(filters.minSalary));
  if (filters.maxSalary !== undefined && filters.maxSalary !== '') params.set('maxSalary', String(filters.maxSalary));
  if (Array.isArray(filters.skills) && filters.skills.length) params.set('skills', filters.skills.join(','));
  if (filters.resumeOnly) params.set('resumeOnly', 'true');
  if (filters.verifiedOnly) params.set('verifiedOnly', 'true');
  if (filters.shortlistedOnly) params.set('shortlistedOnly', 'true');
  return params;
}
