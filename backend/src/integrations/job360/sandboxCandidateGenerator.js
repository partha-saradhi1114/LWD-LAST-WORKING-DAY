// Deterministic realistic candidate generator for Job360 Sandbox / Seed mode ONLY.
// Never used when JOB360_MODE=live.

const SKIN_TONES = ['#f5cfa0', '#e5b887', '#d2996c', '#b97a4b', '#8d5524', '#f1c6a0'];
const HAIR_COLORS = ['#1e1b18', '#2c221e', '#3b2f2f', '#111827', '#4a3728'];
const SHIRT_COLORS = [
  '#1e3a8a',
  '#0f766e',
  '#4338ca',
  '#334155',
  '#7c2d12',
  '#1d4ed8',
  '#047857',
  '#6d28d9',
  '#be185d',
  '#0369a1',
];
const BG_PALETTES = [
  ['#dbeafe', '#bfdbfe'],
  ['#d1fae5', '#a7f3d0'],
  ['#ede9fe', '#ddd6fe'],
  ['#fce7f3', '#fbcfe8'],
  ['#fef3c7', '#fde68a'],
  ['#e0f2fe', '#bae6fd'],
  ['#f1f5f9', '#e2e8f0'],
  ['#ccfbf1', '#99f6e4'],
];

export function buildAvatarDataUri(seed, isFemale = false) {
  const skin = SKIN_TONES[seed % SKIN_TONES.length];
  const hair = HAIR_COLORS[(seed * 3) % HAIR_COLORS.length];
  const shirt = SHIRT_COLORS[(seed * 5) % SHIRT_COLORS.length];
  const [bg1, bg2] = BG_PALETTES[(seed * 7) % BG_PALETTES.length];
  const hasGlasses = seed % 4 === 0;
  const hasBeard = !isFemale && seed % 3 === 1;
  const hairStyle = seed % 3;

  const backHair = isFemale
    ? hairStyle === 0
      ? `<path d="M22 44 C20 20, 76 20, 74 44 L76 74 C76 74, 65 78, 48 78 C31 78, 20 74, 20 74 Z" fill="${hair}"/>`
      : hairStyle === 1
        ? `<circle cx="48" cy="20" r="11" fill="${hair}"/><path d="M24 44 C24 22, 72 22, 72 44 L72 64 L24 64 Z" fill="${hair}"/>`
        : `<path d="M23 46 C22 18, 74 18, 73 46 L70 68 L26 68 Z" fill="${hair}"/>`
    : '';

  const frontHair = isFemale
    ? `<path d="M27 42 C27 23, 69 23, 69 42 C64 32, 54 30, 48 31 C39 30, 31 35, 27 42 Z" fill="${hair}"/>`
    : hairStyle === 0
      ? `<path d="M27 42 C26 23, 70 22, 69 42 C65 31, 56 29, 46 30 C36 31, 30 35, 27 42 Z" fill="${hair}"/>`
      : hairStyle === 1
        ? `<path d="M27 40 C28 20, 68 20, 69 40 C62 33, 52 32, 48 33 C40 32, 32 34, 27 40 Z" fill="${hair}"/>`
        : `<path d="M26 43 C25 22, 71 21, 70 43 C64 30, 52 27, 41 29 C32 31, 29 37, 26 43 Z" fill="${hair}"/>`;

  const beardSvg = hasBeard
    ? `<path d="M31 53 C31 66, 65 66, 65 53 C63 60, 56 63, 48 63 C40 63, 33 60, 31 53 Z" fill="${hair}" opacity="0.82"/>`
    : '';

  const glassesSvg = hasGlasses
    ? `<g stroke="#1e293b" stroke-width="1.8" fill="none">
         <rect x="33" y="42" width="12" height="8" rx="3"/>
         <rect x="51" y="42" width="12" height="8" rx="3"/>
         <line x1="45" y1="45" x2="51" y2="45"/>
       </g>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
    <defs>
      <linearGradient id="g${seed}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="96" height="96" rx="48" fill="url(#g${seed})"/>
    ${backHair}
    <path d="M16 96 C18 74, 32 68, 48 68 C64 68, 78 74, 80 96 Z" fill="${shirt}"/>
    <path d="M40 68 L48 77 L56 68" fill="#ffffff" opacity="0.9"/>
    <rect x="41" y="58" width="14" height="14" rx="6" fill="${skin}"/>
    <circle cx="29" cy="48" r="4.2" fill="${skin}"/>
    <circle cx="67" cy="48" r="4.2" fill="${skin}"/>
    <ellipse cx="48" cy="46" rx="19" ry="21" fill="${skin}"/>
    ${beardSvg}
    <circle cx="40" cy="46" r="2.1" fill="#1e293b"/>
    <circle cx="56" cy="46" r="2.1" fill="#1e293b"/>
    <path d="M36 41 Q40 39 44 41" stroke="${hair}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M52 41 Q56 39 60 41" stroke="${hair}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M42 55 Q48 59.5 54 55" stroke="#9a3412" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    ${glassesSvg}
    ${frontHair}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const PERSON_PROFILES = [
  ['Aarav Mehta', false], ['Diya Nair', true], ['Rohan Kulkarni', false], ['Ishita Banerjee', true],
  ['Siddharth Iyer', false], ['Meenakshi Sundaram', true], ['Kabir Malhotra', false], ['Tanvi Deshmukh', true],
  ['Nikhil Choudhary', false], ['Shreya Chatterjee', true], ['Aditya Menon', false], ['Kavita Joshi', true],
  ['Pranav Saxena', false], ['Ritu Agarwal', true], ['Varun Nambiar', false], ['Pooja Hegde', true],
  ['Devansh Tiwari', false], ['Nandini Subramanian', true], ['Harshvardhan Rao', false], ['Swati Mishra', true],
  ['Kunal Bhatia', false], ['Aishwarya Pillai', true], ['Yashwant Patil', false], ['Radhika Krishnan', true],
  ['Saurabh Sinha', false], ['Anjali Verma', true], ['Manish Chauhan', false], ['Deepika Gowda', true],
  ['Tushar Khandelwal', false], ['Sonal Gupta', true], ['Rishabh Jain', false], ['Aparna Venkatesh', true],
  ['Gaurav Bansal', false], ['Nivedita Sengupta', true], ['Vivek Deshpande', false], ['Pallavi Bhardwaj', true],
  ['Akash Tripathi', false], ['Shruti Sen', true], ['Mayank Rastogi', false], ['Bhavna Solanki', true],
  ['Rajeshwar Naidu', false], ['Kritika Kapoor', true], ['Omkar Shinde', false], ['Vasudha Iyengar', true],
  ['Chirag Parekh', false], ['Madhuri Gokhale', true], ['Abhinav Dutta', false], ['Rekha Balasubramanian', true],
  ['Tarun Bedi', false], ['Snehalata Mohanty', true], ['Prashant Kamath', false], ['Divya Menon', true],
  ['Anirudh Narayanan', false], ['Niharika Shukla', true], ['Shashank Sawant', false], ['Kalyani Rao', true],
  ['Sandeep Biswas', false], ['Megha Chawla', true], ['Aryan Khanna', false], ['Lavanya Krishnan', true],
  ['Hemant Purohit', false], ['Smita Bhattacharya', true], ['Nitin Rawat', false], ['Preeti Kulkarni', true],
  ['Vishal Mahajan', false], ['Gayatri Ranganathan', true], ['Dhruv Sethi', false], ['Chaitra Shetty', true],
  ['Ashwin Prabhu', false], ['Amrita Mukherjee', true], ['Pankaj Sood', false], ['Komal Jindal', true],
  ['Sujay Deshmukh', false], ['Roshni Fernandes', true], ['Karan Oberoi', false], ['Vaishali Borkar', true],
  ['Siddhant Goswami', false], ['Jhanvi Shah', true], ['Parthasarathy Iyengar', false], ['Aditi Kulkarni', true],
  ['Raghavendra Rao', false], ['Tanya Mathur', true], ['Lakshay Tandon', false], ['Mansi Bhosale', true],
  ['Tejaswini Reddy', true], ['Uday Shankar', false], ['Suhani Arora', true], ['Naveen Kumar', false],
  ['Ira Chaturvedi', true], ['Dinesh Varma', false], ['Anushka Pathak', true], ['Harish Pai', false],
  ['Devika Menon', true], ['Ayushman Roy', false], ['Charu Bhargava', true], ['Prateek Goyal', false],
  ['Shilpa Deshpande', true], ['Sumit Ahluwalia', false], ['Namrata Nair', true], ['Rohan Basu', false],
  ['Trisha Ghosh', true], ['Kishore Babu', false], ['Monica Dsouza', true], ['Vikas Kashyap', false],
  ['Sanya Mirza', true], ['Arvind Swaminathan', false], ['Neha Bhatnagar', true], ['Kartik Awasthi', false],
  ['Vandana Tiwari', true], ['Shubham Agrawal', false], ['Prachi Joshi', true], ['Sameer Gokhale', false],
  ['Rhea Kapoor', true], ['Mohit Saini', false], ['Vidya Natarajan', true], ['Abhishek Dwivedi', false],
  ['Sonali Bose', true],
];

const ROLE_TRACKS = [
  {
    designation: 'Senior React & TypeScript Engineer',
    jobRole: 'Frontend Developer',
    department: 'Engineering',
    industry: 'FinTech',
    qualification: "Bachelor's / B.Tech",
    degree: 'B.Tech in Computer Science',
    skillsPool: ['React.js', 'TypeScript', 'Next.js', 'JavaScript', 'Tailwind CSS', 'Redux', 'GraphQL'],
    certs: ['Meta Frontend Professional', 'AWS Cloud Practitioner'],
  },
  {
    designation: 'Backend Node.js & Microservices Engineer',
    jobRole: 'Backend Developer',
    department: 'Engineering',
    industry: 'Enterprise SaaS',
    qualification: "Bachelor's / B.Tech",
    degree: 'B.E. in Information Technology',
    skillsPool: ['Node.js', 'Express.js', 'MongoDB', 'PostgreSQL', 'Docker', 'AWS', 'Redis'],
    certs: ['AWS Solutions Architect Associate', 'MongoDB Developer'],
  },
  {
    designation: 'Full-Stack MERN & Cloud Developer',
    jobRole: 'Full-Stack Developer',
    department: 'Engineering',
    industry: 'Information Technology',
    qualification: "Bachelor's / B.Tech",
    degree: 'B.Tech in Software Engineering',
    skillsPool: ['React.js', 'Node.js', 'MongoDB', 'Express.js', 'TypeScript', 'Docker', 'CI/CD'],
    certs: ['MongoDB Node.js Path', 'Docker Certified Associate'],
  },
  {
    designation: 'Java Spring Boot & Kafka Engineer',
    jobRole: 'Backend Developer',
    department: 'Engineering',
    industry: 'FinTech & Banking',
    qualification: "Master's / M.Tech",
    degree: 'M.Tech in Distributed Systems',
    skillsPool: ['Java', 'Spring Boot', 'Microservices', 'PostgreSQL', 'Kubernetes', 'Kafka', 'AWS'],
    certs: ['Oracle Certified Java Professional', 'CKAD'],
  },
  {
    designation: 'DevOps & Kubernetes SRE Lead',
    jobRole: 'DevOps Engineer',
    department: 'Infrastructure',
    industry: 'Cloud Infrastructure',
    qualification: "Bachelor's / B.Tech",
    degree: 'B.E. in Electronics & Communication',
    skillsPool: ['Kubernetes', 'Terraform', 'AWS', 'Docker', 'CI/CD', 'Prometheus', 'Azure'],
    certs: ['CKA', 'HashiCorp Terraform Associate'],
  },
  {
    designation: 'Senior Product Designer (UI/UX)',
    jobRole: 'Product Designer',
    department: 'Design',
    industry: 'E-Commerce & SaaS',
    qualification: "Master's / M.Des",
    degree: 'M.Des in Interaction Design',
    skillsPool: ['Figma', 'Design Systems', 'User Research', 'Prototyping', 'Accessibility'],
    certs: ['NN/g UX Master', 'IAAP CPACC'],
  },
  {
    designation: 'Data Analyst & BI Specialist',
    jobRole: 'Data Analyst',
    department: 'Data & Analytics',
    industry: 'Retail Analytics',
    qualification: "Bachelor's / B.Tech",
    degree: 'B.Tech in Data Science',
    skillsPool: ['SQL', 'Python', 'Power BI', 'Tableau', 'Excel', 'PostgreSQL'],
    certs: ['Microsoft Power BI Data Analyst'],
  },
  {
    designation: 'Python FastAPI & AI Systems Engineer',
    jobRole: 'Backend Developer',
    department: 'Engineering',
    industry: 'AI & Developer Tools',
    qualification: "Master's / M.Tech",
    degree: 'M.Tech in Artificial Intelligence',
    skillsPool: ['Python', 'FastAPI', 'PostgreSQL', 'Docker', 'AWS', 'Redis', 'GCP'],
    certs: ['GCP Professional Cloud Developer'],
  },
  {
    designation: 'Senior SDET & Test Automation Lead',
    jobRole: 'QA Engineer',
    department: 'Engineering',
    industry: 'Enterprise SaaS',
    qualification: "Bachelor's / B.Tech",
    degree: 'B.E. in Computer Science',
    skillsPool: ['Playwright', 'Cypress', 'JavaScript', 'TypeScript', 'CI/CD', 'Java'],
    certs: ['ISTQB Advanced Test Automation'],
  },
  {
    designation: 'HR Business Partner & Talent Lead',
    jobRole: 'HR Business Partner',
    department: 'Human Resources',
    industry: 'Information Technology',
    qualification: "Master's / MBA",
    degree: 'MBA in Human Resource Management',
    skillsPool: ['HR Management', 'Talent Acquisition', 'People Management', 'HRIS', 'Communication'],
    certs: ['SHRM-CP', 'LinkedIn Certified Recruiter'],
  },
  {
    designation: 'Enterprise B2B Sales & Growth Manager',
    jobRole: 'Account Executive',
    department: 'Sales & Growth',
    industry: 'B2B SaaS',
    qualification: "Master's / MBA",
    degree: 'MBA in Marketing & Strategy',
    skillsPool: ['Enterprise Sales', 'CRM', 'Lead Generation', 'Negotiation', 'Account Management'],
    certs: ['MEDDIC Certified', 'HubSpot Inbound Sales'],
  },
  {
    designation: 'React Native & Mobile Architect',
    jobRole: 'Frontend Developer',
    department: 'Engineering',
    industry: 'Consumer Tech',
    qualification: "Bachelor's / B.Tech",
    degree: 'B.Tech in Information Technology',
    skillsPool: ['React Native', 'TypeScript', 'React.js', 'JavaScript', 'Flutter', 'Kotlin'],
    certs: ['Meta React Native Specialist'],
  },
];

const COMPANIES = [
  'FinPulse Technologies', 'ScaleGrid Logistics', 'ZestCommerce', 'CloudBridge Systems',
  'RetailIQ Analytics', 'Stratos Cloud', 'SaasVelocity India', 'PayNest Digital',
  'KitePay Systems', 'NovaStack AI', 'HealthVault Labs', 'UrbanFleet Tech',
  'CredFlow FinTech', 'BharatCloud Infra', 'NexaOps Solutions', 'PixelCraft Studio',
  'Veloce Mobility', 'MetricFlow BI', 'CodeForge Enterprise', 'ShieldSec Cyber',
  'AgroPulse Tech', 'EduSpark Platforms', 'OmniCart Retail', 'QuantumLedger',
];

const LOCATIONS = [
  { city: 'Bengaluru', langs: ['English', 'Kannada', 'Hindi'] },
  { city: 'Hyderabad', langs: ['English', 'Telugu', 'Hindi'] },
  { city: 'Pune', langs: ['English', 'Hindi', 'Marathi'] },
  { city: 'Chennai', langs: ['English', 'Tamil', 'Hindi'] },
  { city: 'Delhi NCR', langs: ['English', 'Hindi', 'Punjabi'] },
  { city: 'Mumbai', langs: ['English', 'Hindi', 'Marathi'] },
  { city: 'Kolkata', langs: ['English', 'Bengali', 'Hindi'] },
  { city: 'Ahmedabad', langs: ['English', 'Gujarati', 'Hindi'] },
  { city: 'Kochi', langs: ['English', 'Malayalam', 'Hindi'] },
];

const WORK_MODES = ['Hybrid', 'Remote', 'Onsite'];
const AVATAR_COLORS = [
  '#2563eb', '#7c3aed', '#0f766e', '#e11d8d', '#a67c52',
  '#1f7a55', '#c026d3', '#0369a1', '#b45309', '#4338ca',
];
const UNIVERSITIES = [
  'IIT Madras', 'NIT Surathkal', 'IIIT Hyderabad', 'BITS Pilani', 'VIT Vellore',
  'RV College of Engineering', 'PICT Pune', 'COEP Technological University',
  'Anna University', 'JNTU Hyderabad', 'Delhi Technological University', 'PES University',
  'Manipal Institute of Technology', 'NMIMS Mumbai', 'Symbiosis Institute',
];
const NOTICE_PROFILES = [
  { days: 0, text: 'Immediate Joiner (LWD Completed)', lwd: '2026-12-04' },
  { days: 5, text: 'Serving Notice (LWD in 5 days)', lwd: '2026-12-28' },
  { days: 9, text: 'Serving Notice (LWD in 9 days)', lwd: '2027-01-01' },
  { days: 12, text: 'Serving Notice (LWD in 12 days)', lwd: '2027-01-04' },
  { days: 15, text: 'Serving Notice (LWD in 15 days)', lwd: '2027-01-07' },
  { days: 22, text: 'Serving Notice (LWD in 22 days)', lwd: '2027-01-14' },
  { days: 30, text: 'Notice Period: 30 Days', lwd: '2027-01-22' },
  { days: 45, text: 'Notice Period: 45 Days', lwd: '2027-02-06' },
  { days: 60, text: 'Notice Period: 60 Days', lwd: '2027-02-21' },
  { days: 90, text: 'Notice Period: 90 Days', lwd: '2027-03-23' },
];
const ACTIVE_TIMES = [
  { label: 'Today, 12:15 PM', mins: 30, updatedDays: 0 },
  { label: 'Today, 11:40 AM', mins: 65, updatedDays: 0 },
  { label: 'Today, 10:10 AM', mins: 140, updatedDays: 1 },
  { label: 'Today, 09:05 AM', mins: 215, updatedDays: 1 },
  { label: 'Today, 08:20 AM', mins: 280, updatedDays: 1 },
  { label: 'Yesterday, 08:15 PM', mins: 780, updatedDays: 2 },
  { label: 'Yesterday, 05:30 PM', mins: 1020, updatedDays: 2 },
  { label: '2 days ago', mins: 2400, updatedDays: 4 },
  { label: '4 days ago', mins: 5760, updatedDays: 6 },
];
const ENGLISH_LEVELS = ['Fluent / C1', 'Native / Bilingual', 'Professional / B2'];

export function generateAdditionalCandidates(startIndex = 9) {
  return PERSON_PROFILES.map(([name, isFemale], idx) => {
    const num = startIndex + idx;
    const parts = name.split(' ');
    const initials = `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    const track = ROLE_TRACKS[(idx * 5 + 3) % ROLE_TRACKS.length];
    const company = COMPANIES[(idx * 7 + 2) % COMPANIES.length];
    const prevCompany = COMPANIES[(idx * 11 + 5) % COMPANIES.length];
    const locObj = LOCATIONS[(idx * 3 + 1) % LOCATIONS.length];
    const altLocObj = LOCATIONS[(idx * 3 + 4) % LOCATIONS.length];
    const workMode = WORK_MODES[idx % WORK_MODES.length];
    const notice = NOTICE_PROFILES[(idx * 3) % NOTICE_PROFILES.length];
    const active = ACTIVE_TIMES[idx % ACTIVE_TIMES.length];

    const expYears = Number((0.8 + ((idx * 13) % 105) / 10).toFixed(1));
    const baseSal = Math.round(4 + expYears * 2.6 + (idx % 4));
    const minSal = Math.max(4, baseSal - 3);
    const maxSal = baseSal + 2;
    const currentSal = Number((minSal * 0.85).toFixed(1));

    const rotate = idx % track.skillsPool.length;
    const skills = [
      ...track.skillsPool.slice(rotate),
      ...track.skillsPool.slice(0, rotate),
    ].slice(0, 4 + (idx % 3));

    const matchScore = Math.max(66, Math.min(98, 97 - Math.floor((idx * 17) % 29)));
    const verified = idx % 7 !== 0;
    const premium = notice.days <= 15 && matchScore >= 84;
    const resumeAvailable = idx % 13 !== 0;
    const allowResumeView = resumeAvailable && idx % 19 !== 0;

    const slug = name.toLowerCase().replace(/[^a-z]+/g, '.');
    const phoneSuffix = String(10000 + ((idx * 7919) % 89999)).padStart(5, '0');
    const j360Id = `J360-IND-${String(10000 + num * 137).slice(0, 5)}`;
    const university = UNIVERSITIES[(idx * 5) % UNIVERSITIES.length];
    const gradYear = String(Math.max(2013, 2026 - Math.round(expYears) - 1));

    return {
      id: `cand-${String(num).padStart(3, '0')}`,
      job360CandidateId: j360Id,
      isPreviewData: true,
      name,
      initials,
      avatarColor: AVATAR_COLORS[idx % AVATAR_COLORS.length],
      profileImage: buildAvatarDataUri(num, isFemale),
      designation: track.designation,
      experienceYears: expYears,
      currentCompany: company,
      location: locObj.city,
      preferredLocations: Array.from(new Set([locObj.city, altLocObj.city, 'Remote'])),
      department: track.department,
      jobRole: track.jobRole,
      industry: track.industry,
      qualification: track.qualification,
      degree: track.degree,
      expectedSalaryLpa: maxSal,
      currentSalaryLpa: currentSal,
      salaryDisplay: `₹${minSal} - ${maxSal} LPA`,
      skills,
      languages: locObj.langs,
      englishProficiency: ENGLISH_LEVELS[idx % ENGLISH_LEVELS.length],
      certifications: track.certs,
      availability: notice.text,
      noticePeriodDays: notice.days,
      lwdDate: notice.lwd,
      employmentType: idx % 11 === 0 ? 'Contract' : 'Full-time',
      workMode,
      lastActive: active.label,
      lastActiveMinutes: active.mins,
      lastUpdatedDays: active.updatedDays,
      verified,
      premium,
      resumeAvailable,
      resumeRef: resumeAvailable
        ? {
            provider: 'cloudinary',
            publicId: `lwd/resumes/${j360Id.toLowerCase()}`,
            secureUrl: '',
          }
        : undefined,
      syncStatus: verified ? 'Synced' : 'Pending Verification',
      lastSyncedAt: '2026-12-22T09:15:00Z',
      contactEmail: `${slug}.demo@job360mail.example`,
      contactPhone: `+91 98${phoneSuffix.slice(0, 3)} ${phoneSuffix.slice(3)}12`,
      maskedEmail: `${slug[0]}***@job360mail.demo`,
      maskedPhone: `+91 98*** **${phoneSuffix.slice(3)}`,
      unlockedEmail: `${slug}.demo@job360mail.example`,
      unlockedPhone: `+91 98${phoneSuffix.slice(0, 3)} ${phoneSuffix.slice(3)}12`,
      summary: `${track.designation} with ${expYears} years of experience at ${company}, specializing in ${skills.slice(0, 3).join(', ')} and scalable ${track.industry.toLowerCase()} delivery.`,
      employmentHistory: [
        {
          title: track.designation,
          company,
          period: '2023 - Present',
          highlights: `Led key ${track.department.toLowerCase()} initiatives using ${skills.slice(0, 2).join(' and ')} with measurable performance improvements.`,
        },
        ...(expYears >= 2.5
          ? [
              {
                title: track.jobRole,
                company: prevCompany,
                period: '2020 - 2023',
                highlights: `Delivered production modules in ${skills.slice(1, 3).join(' & ')} across cross-functional agile squads.`,
              },
            ]
          : []),
      ],
      educationList: [
        {
          degree: track.degree,
          institution: university,
          year: gradYear,
        },
      ],
      consent: {
        discoverableInLwd: true,
        allowResumeView,
        allowContactUnlock: true,
        shareCurrentSalary: idx % 5 !== 0,
        visibilityScope: idx % 3 === 0 ? 'Verified Employers Only' : 'All Verified LWD Employers',
      },
      matchScore,
    };
  });
}
