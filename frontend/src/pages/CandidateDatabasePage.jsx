import { useMemo, useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { LWD_SPRING_SNAPPY } from '../components/motion/motionTokens';
import {
  Search,
  MapPin,
  LayoutList,
  LayoutGrid,
  Sparkles,
  ArrowRight,
  UserSearch,
  X,
  CheckCircle2,
  Users,
  Star,
  BookmarkCheck,
  Briefcase,
} from 'lucide-react';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import StatSparkCard from '../components/common/StatSparkCard';
import CandidateFilters from '../components/candidates/CandidateFilters';
import CandidateCard from '../components/candidates/CandidateCard';
import ResumePreviewModal from '../components/candidates/ResumePreviewModal';
import UnlockContactModal from '../components/candidates/UnlockContactModal';
import ShortlistModal from '../components/candidates/ShortlistModal';
import { useWorkspace } from '../context/WorkspaceContext';

const INITIAL_FILTERS = {
  query: '',
  location: '',
  includeApplied: true,
  locationDistance: '',
  activeInDays: '',
  departments: [],
  languages: [],
  expBuckets: [],
  minExp: '',
  maxExp: '',
  industries: [],
  qualifications: [],
  degrees: [],
  genders: [],
  minAge: '',
  maxAge: '',
  minSalary: '',
  maxSalary: '',
  includeWithoutSalary: true,
  noticePeriod: '',
  skills: [],
  workMode: '',
  employmentType: '',
  certification: '',
  verifiedOnly: false,
};

const capitalizeFirstLetter = (val) =>
  String(val || '').replace(/^(\s*)([a-z])/, (_, ws, ch) => ws + ch.toUpperCase());

export default function CandidateDatabasePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    candidates,
    shortlists,
    applications,
    isCandidateShortlisted,
    isContactUnlocked,
    toggleShortlist,
    recordProfileView,
  } = useWorkspace();

  const [filters, setFilters] = useState(() => ({
    ...INITIAL_FILTERS,
    query: capitalizeFirstLetter(searchParams.get('q') || ''),
  }));
  const [searchDraft, setSearchDraft] = useState(() => capitalizeFirstLetter(searchParams.get('q') || ''));
  const [locationDraft, setLocationDraft] = useState('');
  const resultsRef = useRef(null);
  const heroSceneRef = useRef(null);
  const hasAnimatedMount = useRef(false);
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'all');
  const [sortBy, setSortBy] = useState('relevant');
  const [viewMode, setViewMode] = useState('list');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const [resumeCandidate, setResumeCandidate] = useState(null);
  const [unlockCandidate, setUnlockCandidate] = useState(null);
  const [shortlistCandidate, setShortlistCandidate] = useState(null);

  const [statCounts, setStatCounts] = useState({ all: 0, active: 0, shortlisted: 0, apps: 0 });
  const statAnimatedRef = useRef(false);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) {
      const formatted = capitalizeFirstLetter(q);
      setSearchDraft(formatted);
      setFilters((p) => ({ ...p, query: formatted }));
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    setLocationDraft(filters.location);
  }, [filters.location]);

  const counts = useMemo(() => {
    return {
      all: candidates.length,
      active: candidates.filter((c) => c.lastActiveMinutes <= 360).length,
      shortlisted: candidates.filter((c) => isCandidateShortlisted(c.id)).length,
      updated: candidates.filter((c) => c.lastUpdatedDays <= 2).length,
      available: candidates.filter((c) => c.noticePeriodDays <= 15).length,
    };
  }, [candidates, shortlists]);

  // Count up stat numbers once on page load
  useEffect(() => {
    if (statAnimatedRef.current) {
      setStatCounts({
        all: counts.all,
        active: counts.active,
        shortlisted: counts.shortlisted,
        apps: applications.length,
      });
      return;
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduced) {
      statAnimatedRef.current = true;
      setStatCounts({
        all: counts.all,
        active: counts.active,
        shortlisted: counts.shortlisted,
        apps: applications.length,
      });
      return;
    }
    statAnimatedRef.current = true;
    const duration = 650;
    const start = performance.now();
    let rafId;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      setStatCounts({
        all: Math.round(counts.all * ease),
        active: Math.round(counts.active * ease),
        shortlisted: Math.round(counts.shortlisted * ease),
        apps: Math.round(applications.length * ease),
      });
      if (t < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [counts.all, counts.active, counts.shortlisted, applications.length]);

  useEffect(() => {
    const id = setTimeout(() => {
      hasAnimatedMount.current = true;
    }, 600);
    return () => clearTimeout(id);
  }, []);

  const handleHeroPointerMove = (e) => {
    if (!heroSceneRef.current) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    heroSceneRef.current.style.transform = `rotateX(${(-ny * 8).toFixed(2)}deg) rotateY(${(nx * 10).toFixed(2)}deg)`;
  };

  const handleHeroPointerLeave = () => {
    if (heroSceneRef.current) {
      heroSceneRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)';
    }
  };

  const filteredCandidates = useMemo(() => {
    let list = candidates.filter((c) => c.consent?.discoverableInLwd !== false);

    // Tab filtering
    if (activeTab === 'active') list = list.filter((c) => c.lastActiveMinutes <= 360);
    if (activeTab === 'shortlisted') list = list.filter((c) => isCandidateShortlisted(c.id));
    if (activeTab === 'updated') list = list.filter((c) => c.lastUpdatedDays <= 2);
    if (activeTab === 'available') list = list.filter((c) => c.noticePeriodDays <= 15);

    // Query search (name, skills, designation, company, location, education, job360 ID)
    if (filters.query.trim()) {
      const q = filters.query.trim().toLowerCase();
      list = list.filter((c) => {
        const haystack = [
          c.name,
          c.designation,
          c.currentCompany,
          c.location,
          c.degree,
          c.job360CandidateId,
          ...c.skills,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });
    }

    // Location
    if (filters.location) {
      list = list.filter(
        (c) =>
          c.location.toLowerCase() === filters.location.toLowerCase() ||
          c.preferredLocations.some((l) => l.toLowerCase() === filters.location.toLowerCase())
      );
    }

    // Experience buckets
    if (filters.expBuckets.length > 0) {
      list = list.filter((c) => {
        return filters.expBuckets.some((b) => {
          if (b === 'fresher') return c.experienceYears <= 1;
          if (b === '1-3') return c.experienceYears >= 1 && c.experienceYears <= 3;
          if (b === '3-5') return c.experienceYears >= 3 && c.experienceYears <= 5;
          if (b === '5+') return c.experienceYears >= 5;
          return true;
        });
      });
    }

    if (filters.minExp !== '') list = list.filter((c) => c.experienceYears >= Number(filters.minExp));
    if (filters.maxExp !== '') list = list.filter((c) => c.experienceYears <= Number(filters.maxExp));

    if (filters.includeApplied === false) {
      const appliedIds = new Set(applications.map((a) => a.candidateId));
      list = list.filter((c) => !appliedIds.has(c.id));
    }

    if (filters.locationDistance) {
      const kmMatch = filters.locationDistance.match(/^(\d+)\s*KM/i);
      if (kmMatch) {
        const maxKm = Number(kmMatch[1]);
        list = list.filter(
          (c) => c.locationDistanceKm === null || c.locationDistanceKm === undefined || c.locationDistanceKm <= maxKm
        );
      }
    }

    if (filters.activeInDays !== '') {
      const maxMinutes = Number(filters.activeInDays) * 1440;
      list = list.filter((c) => (c.lastActiveMinutes ?? 0) <= maxMinutes);
    }

    if (filters.departments.length > 0) {
      list = list.filter((c) =>
        filters.departments.some((d) => String(c.department || '').toLowerCase() === d.toLowerCase())
      );
    }

    if (filters.languages.length > 0) {
      list = list.filter((c) =>
        filters.languages.some((lang) =>
          (c.languages || []).some((cl) => cl.toLowerCase().includes(lang.toLowerCase()))
        )
      );
    }

    if (filters.industries.length > 0) {
      list = list.filter((c) =>
        filters.industries.some((ind) =>
          String(c.industry || '').toLowerCase().includes(ind.toLowerCase())
        )
      );
    }

    if (filters.qualifications.length > 0) {
      list = list.filter((c) =>
        filters.qualifications.some((q) =>
          String(c.qualification || '').toLowerCase().includes(q.toLowerCase())
        )
      );
    }

    if (filters.degrees.length > 0) {
      list = list.filter((c) =>
        filters.degrees.some((deg) =>
          String(c.degree || '').toLowerCase().includes(deg.toLowerCase())
        )
      );
    }

    if (filters.genders.length > 0) {
      list = list.filter((c) =>
        filters.genders.some((g) => String(c.gender || '').toLowerCase() === g.toLowerCase())
      );
    }

    if (filters.minAge !== '') {
      const minA = Number(filters.minAge);
      list = list.filter((c) => c.age !== null && c.age !== undefined && Number(c.age) >= minA);
    }
    if (filters.maxAge !== '') {
      const maxA = Number(filters.maxAge);
      list = list.filter((c) => c.age !== null && c.age !== undefined && Number(c.age) <= maxA);
    }

    if (filters.minSalary !== '' || filters.maxSalary !== '' || filters.includeWithoutSalary === false) {
      list = list.filter((c) => {
        const sal = Number(c.expectedSalaryLpa || 0);
        if (!sal) return filters.includeWithoutSalary !== false;
        if (filters.minSalary !== '' && sal < Number(filters.minSalary)) return false;
        if (filters.maxSalary !== '' && sal > Number(filters.maxSalary)) return false;
        return true;
      });
    }

    if (filters.noticePeriod !== '') {
      const maxNotice = Number(filters.noticePeriod);
      if (maxNotice === 60) {
        list = list.filter((c) => c.noticePeriodDays >= 30);
      } else {
        list = list.filter((c) => c.noticePeriodDays <= maxNotice);
      }
    }

    if (filters.skills.length > 0) {
      list = list.filter((c) =>
        filters.skills.every((sk) =>
          (c.skills || []).some((cs) => cs.toLowerCase().includes(sk.toLowerCase()))
        )
      );
    }

    if (filters.workMode) list = list.filter((c) => c.workMode === filters.workMode);
    if (filters.employmentType) list = list.filter((c) => c.employmentType === filters.employmentType);
    if (filters.certification) {
      list = list.filter((c) =>
        (c.certifications || []).some((cert) =>
          cert.toLowerCase().includes(filters.certification.toLowerCase())
        )
      );
    }
    if (filters.verifiedOnly) list = list.filter((c) => c.verified);

    // Sorting
    const sorted = [...list];
    if (sortBy === 'relevant') sorted.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    if (sortBy === 'active') sorted.sort((a, b) => a.lastActiveMinutes - b.lastActiveMinutes);
    if (sortBy === 'updated') sorted.sort((a, b) => a.lastUpdatedDays - b.lastUpdatedDays);
    if (sortBy === 'experience') sorted.sort((a, b) => b.experienceYears - a.experienceYears);
    if (sortBy === 'salary') sorted.sort((a, b) => a.expectedSalaryLpa - b.expectedSalaryLpa);

    return sorted;
  }, [candidates, activeTab, filters, sortBy, shortlists, applications]);

  const totalPages = Math.max(1, Math.ceil(filteredCandidates.length / pageSize));
  const paginatedCandidates = filteredCandidates.slice((page - 1) * pageSize, page * pageSize);

  const handleReset = () => {
    setSearchDraft('');
    setLocationDraft('');
    setFilters(INITIAL_FILTERS);
    setActiveTab('all');
    setPage(1);
  };

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const formattedQuery = capitalizeFirstLetter(searchDraft.trim());
    setSearchDraft(formattedQuery);
    setFilters((p) => ({
      ...p,
      query: formattedQuery,
      location: locationDraft,
    }));
    setPage(1);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenProfile = (id) => {
    recordProfileView();
    navigate(`/candidates/${id}`);
  };

  const handleShortlistClick = (cand) => {
    if (isCandidateShortlisted(cand.id)) {
      toggleShortlist(cand.id);
    } else {
      setShortlistCandidate(cand);
    }
  };

  return (
    <div className="space-y-5">
      {/* Hero Banner with Unified Floating Search Bar & Pure CSS 3D Scene */}
      <section
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
        className="lwd-hero-banner p-6 lg:p-8"
      >
        {/* Pure CSS 3D Orbital Scene (hidden below 1100px) */}
        <div className="lwd-hero-3d" aria-hidden="true">
          <div ref={heroSceneRef} className="lwd-hero-3d-stage">
            <div className="lwd-hero-ring lwd-hero-ring-1" />
            <div className="lwd-hero-ring lwd-hero-ring-2" />
            <div className="lwd-hero-sphere" />
            <div className="lwd-hero-chip lwd-hero-chip-1">97% match</div>
            <div className="lwd-hero-chip lwd-hero-chip-2">Ready to join</div>
            <div className="lwd-hero-chip lwd-hero-chip-3 inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-[#22d3c5]" /> Verified by Job360
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-3xl">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-bold mb-3"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              borderColor: 'rgba(255, 255, 255, 0.2)',
              color: '#e6f9f7',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--aqua)' }} />
            Smart LWD Hiring Made Easy
          </div>

          <h1 className="text-2xl sm:text-4xl font-semibold font-display tracking-tight leading-tight text-white">
            Hire people who can{' '}
            <span style={{ color: 'var(--aqua)' }}>start now</span>
          </h1>
          <p className="text-xs sm:text-sm mt-2 max-w-xl" style={{ color: 'rgba(230, 234, 252, 0.84)' }}>
            Explore qualified, consented candidates with verified Last Working Day dates synchronized from Job360
          </p>
        </div>

        {/* Floating White Search Bar */}
        <form
          onSubmit={handleHeroSearch}
          className="relative z-10 mt-6 p-2 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center gap-2 shadow-2xl"
          style={{ backgroundColor: '#ffffff', color: '#12142b' }}
        >
          <div className="flex items-center gap-2.5 flex-1 px-3 py-1.5">
            <Search className="w-4 h-4 shrink-0 text-[#6a6e8a]" />
            <input
              type="text"
              value={searchDraft}
              onChange={(e) => setSearchDraft(capitalizeFirstLetter(e.target.value))}
              placeholder="Search by name, skills, designation, company, or Job360 ID (e.g. React, Ananya, Hyderabad)"
              className="w-full text-xs sm:text-sm bg-transparent focus:outline-none text-[#12142b] placeholder:text-[#6a6e8a]"
            />
            {searchDraft && (
              <button
                type="button"
                onClick={() => {
                  setSearchDraft('');
                  setFilters((p) => ({ ...p, query: '' }));
                  setPage(1);
                }}
                className="p-1 rounded-full hover:opacity-75 cursor-pointer text-[#6a6e8a]"
                aria-label="Clear search query"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="hidden md:block h-7 w-px bg-[#e4e6ef]" />

          <div className="flex items-center gap-2 px-3 py-1.5 md:w-52">
            <MapPin className="w-4 h-4 shrink-0 text-[#4b4ff0]" />
            <select
              value={locationDraft}
              onChange={(e) => setLocationDraft(e.target.value)}
              className="w-full text-xs sm:text-sm bg-transparent focus:outline-none font-semibold text-[#12142b]"
            >
              <option value="">All Locations</option>
              <option value="Hyderabad">Hyderabad</option>
              <option value="Bengaluru">Bengaluru</option>
              <option value="Pune">Pune</option>
              <option value="Chennai">Chennai</option>
              <option value="Delhi NCR">Delhi NCR</option>
              <option value="Remote">Remote</option>
            </select>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 text-xs sm:text-sm font-bold lwd-btn-gradient flex items-center justify-center gap-2 cursor-pointer"
          >
            Search <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* 4 KPI Sparkline Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatSparkCard
          index={0}
          icon={Users}
          label="Total Candidates"
          value={counts.all}
          trend="+12%"
          sparkData={[4, 5, 5, 6, 7, 8, counts.all]}
          onClick={() => setActiveTab('all')}
        />
        <StatSparkCard
          index={1}
          icon={Star}
          label="Recently Active"
          value={counts.active}
          trend="+8%"
          accentColor="var(--lwd-secondary)"
          sparkData={[2, 3, 4, 3, 4, 5, counts.active]}
          onClick={() => setActiveTab('active')}
        />
        <StatSparkCard
          index={2}
          icon={BookmarkCheck}
          label="Shortlisted"
          value={counts.shortlisted}
          trend="+15%"
          accentColor="var(--lwd-success)"
          sparkData={[1, 2, 2, 2, 3, 3, counts.shortlisted]}
          onClick={() => setActiveTab('shortlisted')}
        />
        <StatSparkCard
          index={3}
          icon={Briefcase}
          label="Applied for Jobs"
          value={applications.length}
          trend="+10%"
          accentColor="var(--lwd-warning)"
          sparkData={[1, 2, 2, 3, 3, 4, applications.length]}
          onClick={() => navigate('/applications')}
        />
      </section>

      {/* Split Workspace: Left Filters + Right Tabbed Candidate List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 xl:col-span-3">
          <CandidateFilters
            filters={filters}
            setFilters={(updater) => {
              setFilters(updater);
              setPage(1);
            }}
            onReset={handleReset}
            onApply={() => setPage(1)}
          />
        </div>

        <div ref={resultsRef} className="lg:col-span-8 xl:col-span-9 space-y-4">
          {(filters.query || filters.location) && (
            <div
              className="lwd-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              style={{ backgroundColor: 'var(--lwd-accent-soft)', borderColor: 'var(--lwd-border-strong)' }}
            >
              <span className="font-semibold" style={{ color: 'var(--lwd-accent-text)' }}>
                Showing <strong>{filteredCandidates.length}</strong> candidate
                {filteredCandidates.length === 1 ? '' : 's'}
                {filters.query ? ` matching "${filters.query}"` : ''}
                {filters.location ? ` in ${filters.location} (current or preferred)` : ''}
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="font-bold hover:underline cursor-pointer"
                style={{ color: 'var(--lwd-primary)' }}
              >
                Clear Search
              </button>
            </div>
          )}

          {/* Tabs + Sort + View Mode Bar */}
          <div className="lwd-card px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: `All (${counts.all})` },
                { id: 'active', label: `Recently Active (${counts.active})` },
                { id: 'shortlisted', label: `Shortlisted (${counts.shortlisted})` },
                { id: 'updated', label: `Updated (${counts.updated})` },
                { id: 'available', label: `LWD ≤15d (${counts.available})` },
              ].map((t) => {
                const active = activeTab === t.id;
                return (
                  <motion.button
                    key={t.id}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setActiveTab(t.id);
                      setPage(1);
                    }}
                    className="relative px-3 py-1.5 text-xs font-bold rounded-full border transition cursor-pointer whitespace-nowrap overflow-hidden"
                    style={{
                      backgroundColor: active ? 'transparent' : 'var(--lwd-surface-muted)',
                      borderColor: active ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                      color: active ? '#fff' : 'var(--lwd-text-secondary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="lwd-candidates-tab-pill"
                        transition={LWD_SPRING_SNAPPY}
                        className="absolute inset-0 rounded-full pointer-events-none"
                        style={{ backgroundColor: 'var(--lwd-primary)' }}
                      />
                    )}
                    <span className="relative z-10">{t.label}</span>
                  </motion.button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 ml-auto shrink-0">
              <div className="flex items-center gap-1.5 text-xs whitespace-nowrap">
                <span className="font-medium" style={{ color: 'var(--lwd-text-muted)' }}>Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-semibold lwd-input"
                >
                  <option value="relevant">Most Relevant</option>
                  <option value="active">Recently Active</option>
                  <option value="updated">Recently Updated</option>
                  <option value="experience">Experience (High-Low)</option>
                  <option value="salary">Expected Salary (Low-High)</option>
                </select>
              </div>

              <div
                className="flex items-center rounded-xl border p-0.5"
                style={{ borderColor: 'var(--lwd-border)', backgroundColor: 'var(--lwd-surface-muted)' }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className="p-1.5 rounded-lg cursor-pointer"
                  style={{
                    backgroundColor: viewMode === 'list' ? 'var(--lwd-primary)' : 'transparent',
                    color: viewMode === 'list' ? '#fff' : 'var(--lwd-text-muted)',
                  }}
                  aria-label="List view"
                >
                  <LayoutList className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className="p-1.5 rounded-lg cursor-pointer"
                  style={{
                    backgroundColor: viewMode === 'grid' ? 'var(--lwd-primary)' : 'transparent',
                    color: viewMode === 'grid' ? '#fff' : 'var(--lwd-text-muted)',
                  }}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Candidate List / Grid */}
          {paginatedCandidates.length === 0 ? (
            <EmptyState
              icon={UserSearch}
              title="No matching Job360 candidates found"
              description="Try widening your experience range, clearing location constraints, or resetting active skill filters."
              action={
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 text-xs font-bold lwd-btn-primary cursor-pointer"
                >
                  Reset All Filters
                </button>
              }
            />
          ) : (
            <>
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                    : 'space-y-4'
                }
              >
                {paginatedCandidates.map((cand, idx) => (
                  <CandidateCard
                    key={cand.id}
                    candidate={cand}
                    viewMode={viewMode}
                    staggerIndex={hasAnimatedMount.current ? -1 : idx}
                    isShortlisted={isCandidateShortlisted(cand.id)}
                    isUnlocked={isContactUnlocked(cand.id)}
                    onViewProfile={() => handleOpenProfile(cand.id)}
                    onViewResume={() => setResumeCandidate(cand)}
                    onToggleShortlist={() => handleShortlistClick(cand)}
                    onUnlockContact={() => setUnlockCandidate(cand)}
                  />
                ))}
              </div>

              <Pagination
                page={page}
                totalPages={totalPages}
                totalItems={filteredCandidates.length}
                pageSize={pageSize}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      <ResumePreviewModal
        open={Boolean(resumeCandidate)}
        onClose={() => setResumeCandidate(null)}
        candidate={resumeCandidate}
      />
      <UnlockContactModal
        open={Boolean(unlockCandidate)}
        onClose={() => setUnlockCandidate(null)}
        candidate={unlockCandidate}
      />
      <ShortlistModal
        open={Boolean(shortlistCandidate)}
        onClose={() => setShortlistCandidate(null)}
        candidate={shortlistCandidate}
      />
    </div>
  );
}
