const OFF_TOPIC_PATTERNS = [
  /\b(weather|forecast|temperature|rain(?:ing)?|sunny|humidity|climate)\b/i,
  /\b(joke|jokes|funny|laugh|riddle|meme|poem|poetry|story|shayari)\b/i,
  /\b(cricket|football|soccer|ipl|match\s+score|movie|movies|netflix|song|songs|music|recipe|cook|biryani|pizza|burger)\b/i,
  /\b(bitcoin|crypto|stock\s+market|sensex|nifty|horoscope|astrology|zodiac)\b/i,
  /\b(prime\s+minister|president|capital\s+of|who\s+won|world\s+cup)\b/i,
  /\b(how\s+old\s+are\s+you|are\s+you\s+(?:single|married|human|real|alive)|do\s+you\s+(?:love|eat|sleep)|tell\s+me\s+about\s+yourself|your\s+(?:age|birthday|girlfriend|boyfriend))\b/i,
  /\b(calculate|what\s+is\s+\d+\s*[+\-*/]\s*\d+)\b/i,
];

const INVALID_ROLE_WORDS = new Set([
  'unicorn', 'wizard', 'witch', 'superhero', 'batman', 'superman', 'spiderman', 'avengers',
  'dragon', 'ninja', 'pirate', 'astronaut', 'alien', 'ghost', 'zombie', 'vampire', 'jedi',
  'magic', 'magician', 'sorcerer', 'king', 'queen', 'prince', 'princess', 'god', 'angel',
  'pizza', 'burger', 'chef', 'cook', 'baker', 'plumber', 'electrician', 'carpenter',
  'driver', 'pilot', 'actor', 'singer', 'dancer', 'comedian', 'politician',
  'asdf', 'asdfgh', 'qwerty', 'zxcv', 'zxcvb', 'foobar', 'test123', 'invalid', 'invalidrole',
  'nothing', 'none', 'random', 'abc', 'xyz', 'aaa', 'bbb', 'ccc', 'blah', 'foo', 'bar',
]);

const INVALID_LOCATION_WORDS = new Set([
  'mars', 'moon', 'jupiter', 'venus', 'saturn', 'pluto', 'space', 'galaxy',
  'hogwarts', 'narnia', 'atlantis', 'wakanda', 'gotham', 'asgard', 'mordor',
  'heaven', 'hell', 'nowhere', 'anywhere', 'everywhere', 'somewhere', 'home',
  'asdf', 'asdfgh', 'qwerty', 'zxcv', 'test', 'abc', 'xyz', 'none', 'null', 'na', 'n/a',
  'weather', 'joke', 'pizza', 'invalid',
]);

const KNOWN_VALID_CUSTOM_LOCATIONS = new Set([
  'hyderabad', 'hyd', 'bengaluru', 'bangalore', 'blr', 'chennai', 'pune', 'mumbai', 'remote',
  'delhi', 'new delhi', 'delhi ncr', 'ncr', 'gurugram', 'gurgaon', 'noida', 'kolkata',
  'ahmedabad', 'kochi', 'cochin', 'trivandrum', 'thiruvananthapuram', 'jaipur', 'indore',
  'chandigarh', 'mohali', 'nagpur', 'coimbatore', 'madurai', 'visakhapatnam', 'vizag',
  'vijayawada', 'bhubaneswar', 'lucknow', 'surat', 'vadodara', 'mysuru', 'mysore',
  'mangalore', 'mangaluru', 'nashik', 'guwahati', 'patna', 'bhopal', 'ranchi', 'dehradun',
  'india', 'usa', 'uk', 'singapore', 'dubai', 'uae', 'london', 'new york', 'san francisco',
  'toronto', 'berlin', 'sydney', 'hybrid', 'onsite', 'pan india',
]);

const KNOWN_VALID_ROLE_AND_SKILL_TERMS = new Set([
  'java', 'python', 'react', 'reactjs', 'react.js', 'node', 'nodejs', 'node.js',
  'javascript', 'js', 'typescript', 'ts', 'angular', 'vue', 'vuejs', 'next', 'nextjs', 'next.js',
  'express', 'express.js', 'spring', 'spring boot', 'hibernate', 'django', 'flask', 'fastapi',
  'dotnet', '.net', 'c#', 'c++', 'golang', 'go', 'rust', 'ruby', 'rails', 'php', 'laravel',
  'swift', 'kotlin', 'flutter', 'react native', 'android', 'ios', 'mobile',
  'aws', 'azure', 'gcp', 'cloud', 'devops', 'sre', 'kubernetes', 'k8s', 'docker',
  'terraform', 'ansible', 'jenkins', 'ci/cd', 'linux', 'prometheus', 'grafana',
  'sql', 'mysql', 'postgresql', 'postgres', 'mongodb', 'mongo', 'redis', 'oracle', 'nosql',
  'graphql', 'rest', 'microservices', 'kafka', 'spark', 'hadoop', 'snowflake', 'databricks',
  'power bi', 'tableau', 'excel', 'etl', 'bi', 'analytics', 'data', 'ml', 'ai',
  'machine learning', 'deep learning', 'nlp', 'llm', 'genai', 'data science', 'data scientist',
  'data analyst', 'data engineer', 'business analyst', 'product manager', 'project manager',
  'program manager', 'scrum master', 'agile', 'pmo',
  'frontend', 'front-end', 'backend', 'back-end', 'fullstack', 'full-stack', 'full stack',
  'mern', 'mean', 'mean stack', 'mern stack', 'web', 'software', 'sde',
  'ui', 'ux', 'ui/ux', 'figma', 'sketch', 'adobe xd', 'design', 'designer', 'product designer',
  'design systems', 'prototyping', 'accessibility', 'user research', 'graphic designer',
  'qa', 'sdet', 'testing', 'automation', 'selenium', 'cypress', 'playwright', 'manual testing',
  'security', 'cybersecurity', 'soc', 'infosec', 'penetration', 'iam',
  'hr', 'hrbp', 'hris', 'talent acquisition', 'recruiter', 'talent partner', 'human resources',
  'people operations', 'hr management', 'payroll',
  'sales', 'b2b', 'account executive', 'business development', 'bde', 'bda', 'crm',
  'salesforce', 'sap', 'erp', 'marketing', 'digital marketing', 'seo', 'sem', 'growth',
  'finance', 'accountant', 'chartered accountant', 'ca', 'operations', 'support', 'customer success',
  'developer', 'engineer', 'architect', 'lead', 'manager', 'analyst', 'consultant', 'specialist',
  'executive', 'associate', 'intern', 'fresher', 'administrator', 'coordinator',
]);

const GREETING_ONLY_REGEX = /^(hi|hello|hey|good\s*(?:morning|afternoon|evening)|namaste|yo|sup|thanks|thank\s*you|ok|okay|cool|great|nice)[!.,\s]*$/i;

export function isGibberishToken(str = '') {
  const clean = String(str).trim().toLowerCase();
  if (!clean) return true;
  if (/^\d+$/.test(clean)) return true; // pure numbers
  if (/^[^a-z0-9]+$/i.test(clean)) return true; // symbols only
  if (/(.)\1{3,}/i.test(clean)) return true; // repeated char like aaaaa
  if (/^(asdf|qwer|zxcv|hjkl|uiop){1,}/i.test(clean) && clean.length >= 4) return true;
  // Long consonant-only gibberish (excluding acronyms <= 5 chars like sql, crm, sdet, aws)
  if (/^[bcdfghjklmnpqrstvwxyz]{6,}$/i.test(clean)) return true;
  return false;
}

export function isIrrelevantMessage(text = '') {
  const trimmed = String(text || '').trim();
  if (!trimmed) return { irrelevant: true, reason: 'empty' };

  if (OFF_TOPIC_PATTERNS.some((re) => re.test(trimmed))) {
    return { irrelevant: true, reason: 'off_topic' };
  }

  // Pure numbers or symbols (e.g. "12345", "999", "???")
  if (/^[\d\s.,+\-*/=?@#£$%^&()!]+$/.test(trimmed)) {
    return { irrelevant: true, reason: 'numbers_or_symbols' };
  }

  // Single gibberish word
  const words = trimmed.replace(/[?!.,'"]/g, '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 1 && isGibberishToken(words[0]) && !KNOWN_VALID_ROLE_AND_SKILL_TERMS.has(words[0].toLowerCase())) {
    return { irrelevant: true, reason: 'gibberish' };
  }

  // Explicitly invalid role tokens (e.g. "Find unicorn developers", "wizard engineer")
  if (words.some((w) => INVALID_ROLE_WORDS.has(w.toLowerCase()))) {
    return { irrelevant: true, reason: 'invalid_role' };
  }

  return { irrelevant: false };
}

export function isGreetingOnly(text = '') {
  return GREETING_ONLY_REGEX.test(String(text || '').trim());
}

/**
 * Validates a custom "Other" role/skill input.
 */
export function validateCustomRoleInput(raw = '') {
  const trimmed = String(raw || '').trim();
  if (trimmed.length < 2 || trimmed.length > 60) {
    return { valid: false, message: 'Please enter a valid job role or skill (2–60 characters), e.g., "DevOps Engineer" or "Golang".' };
  }

  const check = isIrrelevantMessage(trimmed);
  if (check.irrelevant) {
    return {
      valid: false,
      message: `"${trimmed}" does not look like a valid job role or skill. Please enter a real role or skill such as **DevOps Engineer**, **Data Analyst**, **Golang**, or **QA Engineer**.`,
    };
  }

  const normalized = trimmed.toLowerCase();
  const tokens = normalized.replace(/[^a-z0-9.#+\s/-]/g, ' ').split(/\s+/).filter(Boolean);
  if (tokens.length === 0 || tokens.every((t) => INVALID_ROLE_WORDS.has(t) || isGibberishToken(t))) {
    return {
      valid: false,
      message: `"${trimmed}" is not recognized as a valid recruitment role. Try roles like **Java Developer**, **Data Analyst**, **Product Manager**, or **AWS DevOps**.`,
    };
  }

  // Check if at least one token matches our known role/skill terms or standard multi-word job title suffix
  const hasKnownTerm =
    KNOWN_VALID_ROLE_AND_SKILL_TERMS.has(normalized) ||
    tokens.some((t) => KNOWN_VALID_ROLE_AND_SKILL_TERMS.has(t));

  if (!hasKnownTerm && tokens.length === 1) {
    return {
      valid: false,
      message: `I couldn't recognize "${trimmed}" as a job role or skill. Please enter a standard role or skill (e.g., **Java Developer**, **Python**, **Data Analyst**, **DevOps**, **HR Manager**).`,
    };
  }

  return { valid: true, value: trimmed };
}

/**
 * Validates a custom "Other" location input.
 */
export function validateCustomLocationInput(raw = '') {
  const trimmed = String(raw || '').trim();
  if (trimmed.length < 2 || trimmed.length > 50) {
    return { valid: false, message: 'Please enter a valid city or work location (e.g., **Noida**, **Kolkata**, **Kochi**, or **Remote**).' };
  }

  if (OFF_TOPIC_PATTERNS.some((re) => re.test(trimmed))) {
    return { valid: false, message: 'That looks off-topic. Please enter a preferred city or location such as **Noida**, **Gurugram**, **Kolkata**, or **Remote**.' };
  }

  if (!/^[a-zA-Z][a-zA-Z\s,.-]{1,48}$/.test(trimmed)) {
    return { valid: false, message: 'Locations should contain letters only (e.g., **Noida**, **Delhi NCR**, **Ahmedabad**).' };
  }

  const lower = trimmed.toLowerCase();
  const words = lower.split(/\s+/).filter(Boolean);
  if (words.length > 4 || words.some((w) => INVALID_LOCATION_WORDS.has(w) || isGibberishToken(w))) {
    return { valid: false, message: `"${trimmed}" does not look like a valid location. Try a city such as **Noida**, **Gurugram**, **Kolkata**, **Kochi**, or **Remote**.` };
  }

  if (KNOWN_VALID_CUSTOM_LOCATIONS.has(lower)) {
    return { valid: true, value: trimmed };
  }

  // Allow plausible city names (1-3 alphabetic words, each >= 3 chars, not gibberish)
  if (words.length <= 3 && words.every((w) => w.replace(/[^a-z]/g, '').length >= 3)) {
    return { valid: true, value: trimmed };
  }

  return { valid: false, message: `"${trimmed}" could not be validated as a location. Please enter a city name like **Noida**, **Kolkata**, **Jaipur**, or **Remote**.` };
}

export function isKnownRoleOrSkillToken(token = '') {
  return KNOWN_VALID_ROLE_AND_SKILL_TERMS.has(String(token).trim().toLowerCase());
}
