import { useEffect, useRef, useState } from 'react';
import {
  RotateCcw,
  ChevronDown,
  ChevronUp,
  ArrowDown,
  MapPin,
  Briefcase,
  IndianRupee,
  GraduationCap,
  Code2,
  ShieldAlert,
  Clock,
  SlidersHorizontal,
  Languages,
  Building2,
  Award,
  Users,
  Search,
} from 'lucide-react';

const EXP_BUCKETS = [
  { id: 'fresher', label: 'Fresher (0 – 1 year)' },
  { id: '1-3', label: '1 – 3 years' },
  { id: '3-5', label: '3 – 5 years' },
  { id: '5+', label: '5+ years' },
];

const LOCATION_DISTANCES = [
  '5 KM',
  '10 KM',
  '15 KM',
  '20 KM',
  'Anywhere in the city',
  'Outside city',
];

const ACTIVE_IN_OPTIONS = [
  { value: '1', label: '1 Day' },
  { value: '3', label: '3 Days' },
  { value: '7', label: '7 Days' },
  { value: '15', label: '15 Days' },
  { value: '30', label: '1 Month' },
  { value: '60', label: '2 Months' },
  { value: '', label: 'Show All' },
];

const DEPARTMENT_LIST = [
  'Engineering',
  'Product Management',
  'Data Science & Analytics',
  'Marketing',
  'Sales',
  'Customer Success',
  'Human Resources',
  'Finance & Accounts',
  'IT & Operations',
  'Facility / Property Management',
  'Inside Sales',
  'Insurance',
  'Telecom / ISP',
  'Credit Card',
  'Design',
];

const LANGUAGE_LIST = [
  'English',
  'Hindi',
  'Telugu',
  'Marathi',
  'Punjabi',
  'Kannada',
  'Tamil',
  'Malayalam',
  'Bengali',
  'Gujarati',
];

const INDUSTRY_LIST = [
  'Education',
  'Retail',
  'Finance',
  'Health Care',
  'Real Estate',
  'IT & Software',
  'Design',
  'E-Commerce',
  'Insurance',
  'Telecom / ISP',
  'Banking / Credit Card',
  'Manufacturing',
  'Logistics',
];

const QUALIFICATION_LIST = [
  '< 10th Pass',
  '10th Pass',
  '12th Pass',
  'Graduate',
  'Post Graduate',
  'Diploma',
];

const DEGREE_LIST = [
  'B.Tech / B.E.',
  'BCA',
  'B.Com',
  'B.Sc',
  'B.A.',
  'BBA',
  'M.Tech',
  'MBA',
  'MCA',
  'M.Sc',
  'M.Arch.',
  'MBBS',
  'M.Ch.',
  'MCM',
  'Ph.D.',
];

const GENDER_LIST = ['Male', 'Female', 'Other'];

const QUICK_SKILLS = [
  'React.js',
  'JavaScript',
  'Node.js',
  'TypeScript',
  'MongoDB',
  'Python',
  'Figma',
  'HR Management',
  'AWS',
  'Kubernetes',
];

function FilterSection({ icon: Icon, title, defaultOpen = false, badge = 0, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="pb-3 border-b last:border-b-0 last:pb-0" style={{ borderColor: 'var(--lwd-border)' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between py-1 text-left cursor-pointer group"
      >
        <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
          <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-primary)' }} />
          <span>{title}</span>
          {badge > 0 && (
            <span
              className="text-[10px] px-1.5 py-0.2 rounded-full font-bold"
              style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
            >
              {badge}
            </span>
          )}
        </span>
        {open ? (
          <ChevronUp className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-text-muted)' }} />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-text-muted)' }} />
        )}
      </button>
      {open && <div className="mt-2.5">{children}</div>}
    </div>
  );
}

function ToggleSwitch({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between gap-2 py-1 text-xs cursor-pointer select-none">
      <span className="font-semibold leading-snug" style={{ color: 'var(--lwd-text)' }}>
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="w-9 h-5 rounded-full relative transition-colors shrink-0 cursor-pointer"
        style={{
          backgroundColor: checked ? 'var(--lwd-primary)' : 'var(--lwd-border-strong)',
        }}
      >
        <span
          className="block w-3.5 h-3.5 rounded-full bg-white shadow transition-transform absolute top-[3px]"
          style={{
            transform: checked ? 'translateX(19px)' : 'translateX(3px)',
          }}
        />
      </button>
    </label>
  );
}

function SearchableCheckboxGroup({ options, selected = [], onToggle, placeholder = 'Search here...' }) {
  const [search, setSearch] = useState('');
  const filtered = options.filter((opt) => opt.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search
          className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2"
          style={{ color: 'var(--lwd-text-muted)' }}
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-8 pr-2.5 py-1.5 text-xs lwd-input"
        />
      </div>
      <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
        {filtered.length === 0 ? (
          <p className="text-[11px] py-1" style={{ color: 'var(--lwd-text-muted)' }}>
            No matching options
          </p>
        ) : (
          filtered.map((opt) => (
            <label
              key={opt}
              className="flex items-center gap-2 text-xs cursor-pointer"
              style={{ color: 'var(--lwd-text-secondary)' }}
            >
              <input
                type="checkbox"
                checked={selected.includes(opt)}
                onChange={() => onToggle(opt)}
                className="rounded accent-[var(--lwd-primary)]"
              />
              <span className="truncate">{opt}</span>
            </label>
          ))
        )}
      </div>
    </div>
  );
}

export default function CandidateFilters({ filters, setFilters, onReset, onApply }) {
  const [customSkill, setCustomSkill] = useState('');
  const [skillWarning, setSkillWarning] = useState('');
  const [hasMoreBelow, setHasMoreBelow] = useState(false);
  const scrollContainerRef = useRef(null);

  const checkScrollBelow = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setHasMoreBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 12);
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    checkScrollBelow();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(checkScrollBelow);
    ro.observe(el);
    for (const child of el.children) ro.observe(child);
    return () => ro.disconnect();
  }, [filters]);

  const toggleArrayValue = (key, value) => {
    setFilters((prev) => {
      const list = prev[key] || [];
      const exists = list.some((item) => item.toLowerCase() === String(value).toLowerCase());
      return {
        ...prev,
        [key]: exists
          ? list.filter((item) => item.toLowerCase() !== String(value).toLowerCase())
          : [...list, value],
      };
    });
  };

  const handleCustomSkillChange = (raw) => {
    const hadDisallowed = /[^A-Za-z ]/.test(raw);
    const cleaned = raw
      .replace(/[^A-Za-z ]/g, '')
      .replace(/^\s+/, '')
      .replace(/^([a-z])/, (_, ch) => ch.toUpperCase());
    setCustomSkill(cleaned);
    setSkillWarning(
      hadDisallowed ? 'Numbers and special characters are not allowed in skills search.' : ''
    );
  };

  const addCustomSkills = () => {
    const trimmed = customSkill.replace(/[^A-Za-z ]/g, '').replace(/\s+/g, ' ').trim();
    if (!trimmed) return;
    if (!/^[A-Za-z ]+$/.test(trimmed)) {
      setSkillWarning('Numbers and special characters are not allowed in skills search.');
      return;
    }
    const matchedQuick = QUICK_SKILLS.find((q) => q.toLowerCase() === trimmed.toLowerCase());
    const formatted = matchedQuick || trimmed.replace(/^([a-z])/, (_, ch) => ch.toUpperCase());

    setFilters((prev) => {
      const existing = prev.skills || [];
      if (existing.some((item) => item.toLowerCase() === formatted.toLowerCase())) {
        return prev;
      }
      return { ...prev, skills: [...existing, formatted] };
    });
    setCustomSkill('');
    setSkillWarning('');
  };

  const customSelectedSkills = (filters.skills || []).filter(
    (s) => !QUICK_SKILLS.some((q) => q.toLowerCase() === s.toLowerCase())
  );

  const salaryActiveCount =
    (filters.minSalary !== '' ? 1 : 0) +
    (filters.maxSalary !== '' ? 1 : 0) +
    (filters.includeWithoutSalary === false ? 1 : 0);

  const ageActiveCount = (filters.minAge !== '' ? 1 : 0) + (filters.maxAge !== '' ? 1 : 0);
  const expActiveCount =
    filters.expBuckets.length + (filters.minExp !== '' ? 1 : 0) + (filters.maxExp !== '' ? 1 : 0);

  const activeFilterCount =
    expActiveCount +
    (filters.includeApplied ? 1 : 0) +
    (filters.locationDistance ? 1 : 0) +
    (filters.activeInDays !== '' ? 1 : 0) +
    filters.departments.length +
    filters.languages.length +
    filters.industries.length +
    filters.qualifications.length +
    filters.degrees.length +
    filters.genders.length +
    ageActiveCount +
    salaryActiveCount +
    (filters.location ? 1 : 0) +
    (filters.noticePeriod !== '' ? 1 : 0) +
    filters.skills.length +
    (filters.workMode ? 1 : 0) +
    (filters.employmentType ? 1 : 0) +
    (filters.certification ? 1 : 0) +
    (filters.verifiedOnly ? 1 : 0);

  return (
    <aside className="lwd-card sticky top-20 max-h-[calc(100vh-6rem)] flex flex-col overflow-hidden">
      {/* Pinned Header */}
      <div className="p-4 pb-3 border-b space-y-2.5 shrink-0" style={{ borderColor: 'var(--lwd-border)' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-extrabold font-display flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
              <SlidersHorizontal className="w-4 h-4" style={{ color: 'var(--lwd-primary)' }} />
              All Filters
            </h2>
            {activeFilterCount > 0 && (
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{ backgroundColor: 'var(--lwd-primary)', color: '#fff' }}
              >
                {activeFilterCount}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-semibold flex items-center gap-1 hover:underline cursor-pointer"
            style={{ color: 'var(--lwd-primary)' }}
          >
            Reset all <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        <ToggleSwitch
          label="Include Applied Candidates"
          checked={Boolean(filters.includeApplied)}
          onChange={(val) => setFilters((p) => ({ ...p, includeApplied: val }))}
        />
      </div>

      {/* Scrollable Filter Sections */}
      <div
        ref={scrollContainerRef}
        onScroll={checkScrollBelow}
        className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3"
      >
        {/* Location Distance */}
        <FilterSection
          icon={MapPin}
          title="Location Distance"
          defaultOpen={Boolean(filters.locationDistance)}
          badge={filters.locationDistance ? 1 : 0}
        >
        <div className="space-y-1.5">
          {LOCATION_DISTANCES.map((dist) => (
            <label
              key={dist}
              className="flex items-center gap-2 text-xs cursor-pointer"
              style={{ color: 'var(--lwd-text-secondary)' }}
            >
              <input
                type="checkbox"
                checked={filters.locationDistance === dist}
                onChange={() =>
                  setFilters((p) => ({
                    ...p,
                    locationDistance: p.locationDistance === dist ? '' : dist,
                  }))
                }
                className="rounded accent-[var(--lwd-primary)]"
              />
              {dist}
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Candidate Active In */}
      <FilterSection
        icon={Clock}
        title="Candidate Active In"
        defaultOpen={filters.activeInDays !== ''}
        badge={filters.activeInDays !== '' ? 1 : 0}
      >
        <div className="space-y-1.5">
          {ACTIVE_IN_OPTIONS.map((opt) => (
            <label
              key={opt.label}
              className="flex items-center gap-2 text-xs cursor-pointer"
              style={{ color: 'var(--lwd-text-secondary)' }}
            >
              <input
                type="radio"
                name="activeInDays"
                checked={filters.activeInDays === opt.value}
                onChange={() => setFilters((p) => ({ ...p, activeInDays: opt.value }))}
                className="accent-[var(--lwd-primary)]"
              />
              {opt.label}
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Department */}
      <FilterSection
        icon={Briefcase}
        title="Department"
        defaultOpen={false}
        badge={filters.departments.length}
      >
        <SearchableCheckboxGroup
          options={DEPARTMENT_LIST}
          selected={filters.departments}
          onToggle={(val) => toggleArrayValue('departments', val)}
        />
      </FilterSection>

      {/* Preferred Languages */}
      <FilterSection
        icon={Languages}
        title="Preferred Languages"
        defaultOpen={false}
        badge={filters.languages.length}
      >
        <SearchableCheckboxGroup
          options={LANGUAGE_LIST}
          selected={filters.languages}
          onToggle={(val) => toggleArrayValue('languages', val)}
        />
      </FilterSection>

      {/* Experience */}
      <FilterSection icon={Briefcase} title="Experience" defaultOpen={expActiveCount > 0} badge={expActiveCount}>
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={filters.minExp}
              onChange={(e) => setFilters((p) => ({ ...p, minExp: e.target.value }))}
              className="px-2 py-1.5 text-xs lwd-input"
              aria-label="Minimum Experience"
            >
              <option value="">Min Exp</option>
              <option value="0">0 Years</option>
              <option value="1">1 Year</option>
              <option value="2">2 Years</option>
              <option value="3">3 Years</option>
              <option value="5">5 Years</option>
              <option value="7">7 Years</option>
              <option value="10">10 Years</option>
            </select>
            <select
              value={filters.maxExp}
              onChange={(e) => setFilters((p) => ({ ...p, maxExp: e.target.value }))}
              className="px-2 py-1.5 text-xs lwd-input"
              aria-label="Maximum Experience"
            >
              <option value="">Max Exp</option>
              <option value="1">1 Year</option>
              <option value="3">3 Years</option>
              <option value="5">5 Years</option>
              <option value="7">7 Years</option>
              <option value="10">10 Years</option>
              <option value="15">15+ Years</option>
            </select>
          </div>
          <div className="space-y-1.5">
            {EXP_BUCKETS.map((b) => (
              <label
                key={b.id}
                className="flex items-center gap-2 text-xs cursor-pointer"
                style={{ color: 'var(--lwd-text-secondary)' }}
              >
                <input
                  type="checkbox"
                  checked={filters.expBuckets.includes(b.id)}
                  onChange={() => toggleArrayValue('expBuckets', b.id)}
                  className="rounded accent-[var(--lwd-primary)]"
                />
                {b.label}
              </label>
            ))}
          </div>
        </div>
      </FilterSection>

      {/* Preferred Industry */}
      <FilterSection
        icon={Building2}
        title="Preferred Industry"
        defaultOpen={false}
        badge={filters.industries.length}
      >
        <SearchableCheckboxGroup
          options={INDUSTRY_LIST}
          selected={filters.industries}
          onToggle={(val) => toggleArrayValue('industries', val)}
        />
      </FilterSection>

      {/* Qualification */}
      <FilterSection
        icon={GraduationCap}
        title="Qualification"
        defaultOpen={false}
        badge={filters.qualifications.length}
      >
        <div className="space-y-1.5">
          {QUALIFICATION_LIST.map((q) => (
            <label
              key={q}
              className="flex items-center gap-2 text-xs cursor-pointer"
              style={{ color: 'var(--lwd-text-secondary)' }}
            >
              <input
                type="checkbox"
                checked={filters.qualifications.includes(q)}
                onChange={() => toggleArrayValue('qualifications', q)}
                className="rounded accent-[var(--lwd-primary)]"
              />
              {q}
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Degree And Specialization */}
      <FilterSection
        icon={GraduationCap}
        title="Degree And Specialization"
        defaultOpen={false}
        badge={filters.degrees.length}
      >
        <SearchableCheckboxGroup
          options={DEGREE_LIST}
          selected={filters.degrees}
          onToggle={(val) => toggleArrayValue('degrees', val)}
        />
      </FilterSection>

      {/* Gender */}
      <FilterSection icon={Users} title="Gender" defaultOpen={false} badge={filters.genders.length}>
        <div className="space-y-1.5">
          {GENDER_LIST.map((g) => (
            <label
              key={g}
              className="flex items-center gap-2 text-xs cursor-pointer"
              style={{ color: 'var(--lwd-text-secondary)' }}
            >
              <input
                type="checkbox"
                checked={filters.genders.includes(g)}
                onChange={() => toggleArrayValue('genders', g)}
                className="rounded accent-[var(--lwd-primary)]"
              />
              {g}
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Age */}
      <FilterSection icon={Users} title="Age" defaultOpen={false} badge={ageActiveCount}>
        <div className="grid grid-cols-2 gap-2 items-center">
          <input
            type="number"
            min={18}
            max={65}
            placeholder="Minimum"
            value={filters.minAge}
            onChange={(e) => setFilters((p) => ({ ...p, minAge: e.target.value }))}
            className="w-full px-2.5 py-1.5 text-xs lwd-input"
          />
          <input
            type="number"
            min={18}
            max={65}
            placeholder="Maximum"
            value={filters.maxAge}
            onChange={(e) => setFilters((p) => ({ ...p, maxAge: e.target.value }))}
            className="w-full px-2.5 py-1.5 text-xs lwd-input"
          />
        </div>
      </FilterSection>

      {/* Salary */}
      <FilterSection icon={IndianRupee} title="Salary (LPA)" defaultOpen={false} badge={salaryActiveCount}>
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              placeholder="Min LPA"
              value={filters.minSalary}
              onChange={(e) => setFilters((p) => ({ ...p, minSalary: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs lwd-input"
            />
            <input
              type="number"
              min={0}
              placeholder="Max LPA"
              value={filters.maxSalary}
              onChange={(e) => setFilters((p) => ({ ...p, maxSalary: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs lwd-input"
            />
          </div>
          <label
            className="flex items-center gap-2 text-xs cursor-pointer"
            style={{ color: 'var(--lwd-text-secondary)' }}
          >
            <input
              type="checkbox"
              checked={filters.includeWithoutSalary !== false}
              onChange={(e) => setFilters((p) => ({ ...p, includeWithoutSalary: e.target.checked }))}
              className="rounded accent-[var(--lwd-primary)]"
            />
            Include Candidates Without Salary
          </label>
        </div>
      </FilterSection>

      {/* Certification */}
      <FilterSection
        icon={Award}
        title="Certification"
        defaultOpen={false}
        badge={filters.certification ? 1 : 0}
      >
        <input
          type="text"
          placeholder="e.g. AWS, AutoCAD, SHRM"
          value={filters.certification}
          onChange={(e) => setFilters((p) => ({ ...p, certification: e.target.value }))}
          className="w-full px-2.5 py-1.5 text-xs lwd-input"
        />
      </FilterSection>

      {/* Preferred Location */}
      <FilterSection icon={MapPin} title="Preferred Location" defaultOpen={false} badge={filters.location ? 1 : 0}>
        <select
          value={filters.location}
          onChange={(e) => setFilters((p) => ({ ...p, location: e.target.value }))}
          className="w-full px-2.5 py-2 text-xs lwd-input"
        >
          <option value="">All Locations</option>
          <option value="Hyderabad">Hyderabad</option>
          <option value="Bengaluru">Bengaluru</option>
          <option value="Mumbai">Mumbai</option>
          <option value="Pune">Pune</option>
          <option value="Chennai">Chennai</option>
          <option value="Delhi NCR">Delhi NCR</option>
          <option value="Remote">Remote</option>
        </select>
      </FilterSection>

      {/* Notice Period / LWD */}
      <FilterSection icon={Clock} title="Notice Period / LWD" defaultOpen={false} badge={filters.noticePeriod !== '' ? 1 : 0}>
        <select
          value={filters.noticePeriod}
          onChange={(e) => setFilters((p) => ({ ...p, noticePeriod: e.target.value }))}
          className="w-full px-2.5 py-2 text-xs lwd-input"
        >
          <option value="">Any Notice Period</option>
          <option value="0">Immediate Joiner (0 Days)</option>
          <option value="7">Up to 7 Days</option>
          <option value="15">Up to 15 Days</option>
          <option value="30">Up to 30 Days</option>
          <option value="60">60+ Days</option>
        </select>
      </FilterSection>

      {/* Skills Chips + Custom Skill Input */}
      <FilterSection icon={Code2} title="Skills" defaultOpen={false} badge={filters.skills.length}>
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={customSkill}
              onChange={(e) => handleCustomSkillChange(e.target.value)}
              onBlur={() => setSkillWarning('')}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomSkills();
                }
              }}
              placeholder="Type skill & press Enter..."
              aria-invalid={Boolean(skillWarning)}
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs lwd-input"
            />
            <button
              type="button"
              onClick={addCustomSkills}
              disabled={!customSkill.trim()}
              className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg lwd-btn-primary shrink-0 cursor-pointer disabled:opacity-40"
            >
              + Add
            </button>
          </div>
          {skillWarning && (
            <p className="text-[11px] font-semibold" style={{ color: 'var(--lwd-danger)' }}>
              {skillWarning}
            </p>
          )}

          {customSelectedSkills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {customSelectedSkills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleArrayValue('skills', skill)}
                  className="px-2.5 py-1 text-[11px] font-semibold rounded-full border transition cursor-pointer"
                  style={{
                    backgroundColor: 'var(--lwd-primary)',
                    borderColor: 'var(--lwd-primary)',
                    color: '#fff',
                  }}
                >
                  {skill} ×
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {QUICK_SKILLS.map((skill) => {
              const active = filters.skills.some((s) => s.toLowerCase() === skill.toLowerCase());
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleArrayValue('skills', skill)}
                  className="px-2.5 py-1 text-[11px] font-semibold rounded-full border transition cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--lwd-primary)' : 'var(--lwd-surface-muted)',
                    borderColor: active ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                    color: active ? '#fff' : 'var(--lwd-text-secondary)',
                  }}
                >
                  {skill} {active ? '×' : '+'}
                </button>
              );
            })}
          </div>
        </div>
      </FilterSection>

      {/* Work Mode, Employment Type & Verification */}
      <FilterSection
        icon={ShieldAlert}
        title="Work Mode & Verification"
        defaultOpen={false}
        badge={(filters.workMode ? 1 : 0) + (filters.employmentType ? 1 : 0) + (filters.verifiedOnly ? 1 : 0)}
      >
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={filters.workMode}
              onChange={(e) => setFilters((p) => ({ ...p, workMode: e.target.value }))}
              className="px-2 py-1.5 text-xs lwd-input"
            >
              <option value="">Any Mode</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Onsite">Onsite</option>
            </select>
            <select
              value={filters.employmentType}
              onChange={(e) => setFilters((p) => ({ ...p, employmentType: e.target.value }))}
              className="px-2 py-1.5 text-xs lwd-input"
            >
              <option value="">Any Type</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
              <option value="Internship">Internship</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--lwd-text-secondary)' }}>
            <input
              type="checkbox"
              checked={filters.verifiedOnly}
              onChange={(e) => setFilters((p) => ({ ...p, verifiedOnly: e.target.checked }))}
              className="rounded accent-[var(--lwd-primary)]"
            />
            Verified Profiles Only
          </label>

          <div
            className="p-2.5 rounded-xl border text-[11px]"
            style={{
              backgroundColor: 'var(--lwd-surface-muted)',
              borderColor: 'var(--lwd-border)',
              color: 'var(--lwd-text-muted)',
            }}
          >
            <p className="font-bold flex items-center gap-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              <ShieldAlert className="w-3.5 h-3.5" style={{ color: 'var(--lwd-primary)' }} />
              Consent & Privacy Controls
            </p>
            <p className="mt-0.5 leading-snug">
              Optional demographic filters apply only where lawful and consented; salary respects candidate visibility.
            </p>
          </div>
        </div>
      </FilterSection>
      </div>

      {/* Pinned Footer with More-Filters Cue & Apply Button */}
      <div className="p-4 pt-3 border-t space-y-2 shrink-0" style={{ borderColor: 'var(--lwd-border)' }}>
        {hasMoreBelow && (
          <button
            type="button"
            onClick={() =>
              scrollContainerRef.current?.scrollBy({ top: 220, behavior: 'smooth' })
            }
            className="w-full py-1 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 border cursor-pointer transition-opacity hover:opacity-85"
            style={{
              backgroundColor: 'var(--lwd-surface-muted)',
              borderColor: 'var(--lwd-border)',
              color: 'var(--lwd-primary)',
            }}
          >
            <ArrowDown className="w-3 h-3" />
            More filters below
          </button>
        )}
        <button
          type="button"
          onClick={onApply}
          className="w-full py-2.5 px-4 text-xs font-bold lwd-btn-gradient cursor-pointer"
        >
          Apply Filters
        </button>
      </div>
    </aside>
  );
}
