import { useState } from 'react';
import {
  RotateCcw,
  ChevronDown,
  ChevronUp,
  MapPin,
  Briefcase,
  IndianRupee,
  GraduationCap,
  Code2,
  ShieldAlert,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';

const EXP_BUCKETS = [
  { id: 'fresher', label: 'Fresher (0 – 1 year)' },
  { id: '1-3', label: '1 – 3 years' },
  { id: '3-5', label: '3 – 5 years' },
  { id: '5+', label: '5+ years' },
];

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

function FilterSection({ icon: Icon, title, defaultOpen = true, badge, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="pb-3 border-b last:border-b-0 last:pb-0" style={{ borderColor: 'var(--lwd-border)' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between py-1 text-left cursor-pointer group"
      >
        <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
          <Icon className="w-3.5 h-3.5" style={{ color: 'var(--lwd-primary)' }} />
          {title}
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
          <ChevronUp className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-muted)' }} />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-muted)' }} />
        )}
      </button>
      {open && <div className="mt-2.5">{children}</div>}
    </div>
  );
}

export default function CandidateFilters({ filters, setFilters, onReset, onApply }) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const activeFilterCount =
    filters.expBuckets.length +
    (filters.jobRole ? 1 : 0) +
    (filters.location ? 1 : 0) +
    (filters.salaryRange || filters.minSalary || filters.maxSalary ? 1 : 0) +
    (filters.qualification ? 1 : 0) +
    (filters.noticePeriod !== '' || filters.noticeMinDays !== '' ? 1 : 0) +
    filters.skills.length +
    (filters.department ? 1 : 0) +
    (filters.industry ? 1 : 0) +
    (filters.workMode ? 1 : 0) +
    (filters.employmentType ? 1 : 0) +
    (filters.language ? 1 : 0) +
    (filters.englishProficiency ? 1 : 0) +
    (filters.certification ? 1 : 0) +
    (filters.minExp !== '' || filters.maxExp !== '' ? 1 : 0) +
    (filters.resumeOnly ? 1 : 0) +
    (filters.verifiedOnly ? 1 : 0) +
    (filters.shortlistedOnly ? 1 : 0);

  const displayedSkills = Array.from(new Set([...QUICK_SKILLS, ...(filters.skills || [])]));
  const hasCustomNotice =
    filters.noticePeriod !== '' && !['0', '15', '30', '60', '60+'].includes(String(filters.noticePeriod));

  const toggleBucket = (id) => {
    setFilters((prev) => {
      const exists = prev.expBuckets.includes(id);
      return {
        ...prev,
        expBuckets: exists ? prev.expBuckets.filter((b) => b !== id) : [...prev.expBuckets, id],
      };
    });
  };

  const toggleSkill = (skill) => {
    setFilters((prev) => {
      const exists = prev.skills.includes(skill);
      return {
        ...prev,
        skills: exists ? prev.skills.filter((s) => s !== skill) : [...prev.skills, skill],
      };
    });
  };

  return (
    <aside className="lwd-card p-4 space-y-3.5 sticky top-20">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b" style={{ borderColor: 'var(--lwd-border)' }}>
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-extrabold font-display flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
            <SlidersHorizontal className="w-4 h-4" style={{ color: 'var(--lwd-primary)' }} />
            Filter Candidates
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
          Reset All <RotateCcw className="w-3 h-3" />
        </button>
      </div>

      {/* Experience */}
      <FilterSection icon={Briefcase} title="Experience" defaultOpen badge={filters.expBuckets.length}>
        <div className="space-y-2">
          {EXP_BUCKETS.map((b) => (
            <label key={b.id} className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--lwd-text-secondary)' }}>
              <input
                type="checkbox"
                checked={filters.expBuckets.includes(b.id)}
                onChange={() => toggleBucket(b.id)}
                className="rounded accent-[var(--lwd-primary)]"
              />
              {b.label}
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Location */}
      <FilterSection icon={MapPin} title="Preferred Location" defaultOpen badge={filters.location ? 1 : 0}>
        <select
          value={filters.location}
          onChange={(e) => setFilters((p) => ({ ...p, location: e.target.value }))}
          className="w-full px-2.5 py-2 text-xs lwd-input"
        >
          <option value="">All Locations</option>
          <option value="Hyderabad">Hyderabad</option>
          <option value="Bengaluru">Bengaluru</option>
          <option value="Pune">Pune</option>
          <option value="Chennai">Chennai</option>
          <option value="Delhi NCR">Delhi NCR</option>
          <option value="Mumbai">Mumbai</option>
          <option value="Kolkata">Kolkata</option>
          <option value="Ahmedabad">Ahmedabad</option>
          <option value="Kochi">Kochi</option>
          <option value="Remote">Remote</option>
        </select>
      </FilterSection>

      {/* Expected Salary */}
      <FilterSection icon={IndianRupee} title="Expected Salary (LPA)" defaultOpen={false} badge={filters.salaryRange ? 1 : 0}>
        <select
          value={filters.salaryRange}
          onChange={(e) => setFilters((p) => ({ ...p, salaryRange: e.target.value }))}
          className="w-full px-2.5 py-2 text-xs lwd-input"
        >
          <option value="">Any Salary Range</option>
          <option value="0-6">Up to ₹6 LPA</option>
          <option value="6-12">₹6 – 12 LPA</option>
          <option value="12-20">₹12 – 20 LPA</option>
          <option value="20+">₹20+ LPA</option>
        </select>
      </FilterSection>

      {/* Education */}
      <FilterSection icon={GraduationCap} title="Education & Qualification" defaultOpen={false} badge={filters.qualification ? 1 : 0}>
        <select
          value={filters.qualification}
          onChange={(e) => setFilters((p) => ({ ...p, qualification: e.target.value }))}
          className="w-full px-2.5 py-2 text-xs lwd-input"
        >
          <option value="">All Qualifications</option>
          <option value="Bachelor's">Bachelor&apos;s (B.Tech / B.E.)</option>
          <option value="Master's">Master&apos;s (MBA / M.Des / M.Tech)</option>
        </select>
      </FilterSection>

      {/* Notice Period / LWD */}
      <FilterSection icon={Clock} title="Notice Period / LWD" defaultOpen badge={filters.noticePeriod !== '' ? 1 : 0}>
        <select
          value={filters.noticePeriod}
          onChange={(e) => setFilters((p) => ({ ...p, noticePeriod: e.target.value, noticeMinDays: '' }))}
          className="w-full px-2.5 py-2 text-xs lwd-input"
        >
          <option value="">Any Notice Period</option>
          <option value="0">Immediate Joiner (0 Days)</option>
          <option value="15">LWD within 15 Days</option>
          <option value="30">Up to 30 Days</option>
          <option value="60">Up to 60 Days</option>
          <option value="60+">60+ Days</option>
          {hasCustomNotice && (
            <option value={filters.noticePeriod}>Up to {filters.noticePeriod} Days</option>
          )}
        </select>
      </FilterSection>

      {/* Skills Chips */}
      <FilterSection icon={Code2} title="Skills" defaultOpen badge={filters.skills.length}>
        <div className="flex flex-wrap gap-1.5">
          {displayedSkills.map((skill) => {
            const active = filters.skills.includes(skill);
            return (
              <button
                key={skill}
                type="button"
                onClick={() => toggleSkill(skill)}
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
      </FilterSection>

      {/* Advanced Filters Toggle */}
      <div>
        <button
          type="button"
          onClick={() => setShowAdvanced((s) => !s)}
          className="w-full flex items-center justify-between text-xs font-bold cursor-pointer py-1"
          style={{ color: 'var(--lwd-accent-text)' }}
        >
          <span>More Filters (Department, Mode, Verified)</span>
          {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showAdvanced && (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  Min Years
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={filters.minExp}
                  onChange={(e) => setFilters((p) => ({ ...p, minExp: e.target.value }))}
                  className="w-full px-2.5 py-1.5 text-xs lwd-input"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                  Max Years
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="15"
                  value={filters.maxExp}
                  onChange={(e) => setFilters((p) => ({ ...p, maxExp: e.target.value }))}
                  className="w-full px-2.5 py-1.5 text-xs lwd-input"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                Department
              </label>
              <select
                value={filters.department}
                onChange={(e) => setFilters((p) => ({ ...p, department: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs lwd-input"
              >
                <option value="">All Departments</option>
                <option value="Engineering">Engineering</option>
                <option value="Human Resources">Human Resources</option>
                <option value="Design">Design</option>
                <option value="Data & Analytics">Data & Analytics</option>
                <option value="Infrastructure">Infrastructure</option>
                <option value="Sales & Growth">Sales & Growth</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
                Industry
              </label>
              <input
                type="text"
                placeholder="e.g. FinTech, SaaS, IT"
                value={filters.industry}
                onChange={(e) => setFilters((p) => ({ ...p, industry: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs lwd-input"
              />
            </div>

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
                <option value="Contract">Contract</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Language"
                value={filters.language}
                onChange={(e) => setFilters((p) => ({ ...p, language: e.target.value }))}
                className="px-2.5 py-1.5 text-xs lwd-input"
              />
              <select
                value={filters.englishProficiency}
                onChange={(e) => setFilters((p) => ({ ...p, englishProficiency: e.target.value }))}
                className="px-2 py-1.5 text-xs lwd-input"
              >
                <option value="">English Level</option>
                <option value="Native">Native / Bilingual</option>
                <option value="Fluent">Fluent / C1</option>
                <option value="Professional">Professional / B2</option>
              </select>
            </div>

            <input
              type="text"
              placeholder="Certification (e.g. AWS, SHRM)"
              value={filters.certification}
              onChange={(e) => setFilters((p) => ({ ...p, certification: e.target.value }))}
              className="w-full px-2.5 py-1.5 text-xs lwd-input"
            />

            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--lwd-text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={filters.resumeOnly}
                  onChange={(e) => setFilters((p) => ({ ...p, resumeOnly: e.target.checked }))}
                />
                Resume Available Only
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--lwd-text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={filters.verifiedOnly}
                  onChange={(e) => setFilters((p) => ({ ...p, verifiedOnly: e.target.checked }))}
                />
                Verified Profiles Only
              </label>
            </div>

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
                Fair-Hiring Guardrails Active
              </p>
              <p className="mt-0.5 leading-snug">
                Demographic filters are restricted; current salary appears only with candidate consent.
              </p>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onApply}
        className="w-full py-2.5 px-4 text-xs font-bold lwd-btn-gradient cursor-pointer"
      >
        Apply Filters
      </button>
    </aside>
  );
}
