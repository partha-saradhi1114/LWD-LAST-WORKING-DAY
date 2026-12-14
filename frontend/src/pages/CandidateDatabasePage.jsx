import { useMemo, useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Users,
  Star,
  BookmarkCheck,
  Briefcase,
  LayoutList,
  LayoutGrid,
  Sparkles,
  ArrowRight,
  UserSearch,
  X,
} from 'lucide-react';
import StatSparkCard from '../components/common/StatSparkCard';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import CandidateFilters from '../components/candidates/CandidateFilters';
import CandidateCard from '../components/candidates/CandidateCard';
import ResumePreviewModal from '../components/candidates/ResumePreviewModal';
import UnlockContactModal from '../components/candidates/UnlockContactModal';
import ShortlistModal from '../components/candidates/ShortlistModal';
import { useWorkspace } from '../context/WorkspaceContext';

const INITIAL_FILTERS = {
  query: '',
  location: '',
  expBuckets: [],
  minExp: '',
  maxExp: '',
  salaryRange: '',
  qualification: '',
  noticePeriod: '',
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
};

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
    query: searchParams.get('q') || '',
  }));
  const [searchDraft, setSearchDraft] = useState(() => searchParams.get('q') || '');
  const [locationDraft, setLocationDraft] = useState('');
  const resultsRef = useRef(null);
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'all');
  const [sortBy, setSortBy] = useState('relevant');
  const [viewMode, setViewMode] = useState('list');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const [resumeCandidate, setResumeCandidate] = useState(null);
  const [unlockCandidate, setUnlockCandidate] = useState(null);
  const [shortlistCandidate, setShortlistCandidate] = useState(null);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) {
      setSearchDraft(q);
      setFilters((p) => ({ ...p, query: q }));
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

    // Salary range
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

    if (filters.qualification) {
      list = list.filter((c) => c.qualification.toLowerCase().includes(filters.qualification.toLowerCase()));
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
          c.skills.some((cs) => cs.toLowerCase().includes(sk.toLowerCase()))
        )
      );
    }

    if (filters.department) list = list.filter((c) => c.department === filters.department);
    if (filters.industry)
      list = list.filter((c) => c.industry.toLowerCase().includes(filters.industry.toLowerCase()));
    if (filters.workMode) list = list.filter((c) => c.workMode === filters.workMode);
    if (filters.employmentType) list = list.filter((c) => c.employmentType === filters.employmentType);
    if (filters.language) {
      list = list.filter((c) =>
        c.languages.some((l) => l.toLowerCase().includes(filters.language.toLowerCase()))
      );
    }
    if (filters.englishProficiency) {
      list = list.filter((c) =>
        c.englishProficiency.toLowerCase().includes(filters.englishProficiency.toLowerCase())
      );
    }
    if (filters.certification) {
      list = list.filter((c) =>
        c.certifications.some((cert) =>
          cert.toLowerCase().includes(filters.certification.toLowerCase())
        )
      );
    }
    if (filters.resumeOnly) list = list.filter((c) => c.resumeAvailable && c.consent?.allowResumeView);
    if (filters.verifiedOnly) list = list.filter((c) => c.verified);

    // Sorting
    const sorted = [...list];
    if (sortBy === 'relevant') sorted.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    if (sortBy === 'active') sorted.sort((a, b) => a.lastActiveMinutes - b.lastActiveMinutes);
    if (sortBy === 'updated') sorted.sort((a, b) => a.lastUpdatedDays - b.lastUpdatedDays);
    if (sortBy === 'experience') sorted.sort((a, b) => b.experienceYears - a.experienceYears);
    if (sortBy === 'salary') sorted.sort((a, b) => a.expectedSalaryLpa - b.expectedSalaryLpa);

    return sorted;
  }, [candidates, activeTab, filters, sortBy, shortlists]);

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
    setFilters((p) => ({
      ...p,
      query: searchDraft.trim(),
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
      {/* Hero Banner with Unified Search Bar (matching reference image architecture) */}
      <section
        className="p-6 lg:p-7 rounded-2xl lwd-hero-orb border"
        style={{
          background: 'var(--lwd-hero-bg)',
          color: 'var(--lwd-hero-text)',
          borderColor: 'var(--lwd-border)',
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight">
              Find the{' '}
              <span style={{ color: 'var(--lwd-hero-accent)' }}>Right Talent</span>
            </h1>
            <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--lwd-hero-subtext)' }}>
              Explore qualified, consented candidates synchronized from the Job360 network
            </p>
          </div>

          <div
            className="self-start lg:self-auto px-3.5 py-2 rounded-xl border flex items-center gap-2 text-xs font-bold"
            style={{
              backgroundColor: 'var(--lwd-hero-badge-bg)',
              borderColor: 'var(--lwd-hero-badge-border)',
              color: 'var(--lwd-hero-text)',
            }}
          >
            <Sparkles className="w-4 h-4" style={{ color: 'var(--lwd-hero-accent)' }} />
            Smart LWD Hiring Made Easy
          </div>
        </div>

        {/* Unified Search Input Bar */}
        <form
          onSubmit={handleHeroSearch}
          className="p-2 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center gap-2 shadow-xl"
          style={{ backgroundColor: 'var(--lwd-surface)' }}
        >
          <div className="flex items-center gap-2.5 flex-1 px-3 py-1.5">
            <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--lwd-text-muted)' }} />
            <input
              type="text"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search by name, skills, designation, company, or Job360 ID (e.g. React, Ananya, Hyderabad)"
              className="w-full text-xs sm:text-sm bg-transparent focus:outline-none"
              style={{ color: 'var(--lwd-text)' }}
            />
            {searchDraft && (
              <button
                type="button"
                onClick={() => {
                  setSearchDraft('');
                  setFilters((p) => ({ ...p, query: '' }));
                  setPage(1);
                }}
                className="p-1 rounded-full hover:opacity-75 cursor-pointer"
                style={{ color: 'var(--lwd-text-muted)' }}
                aria-label="Clear search query"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            className="hidden md:block h-7 w-px"
            style={{ backgroundColor: 'var(--lwd-border)' }}
          />

          <div className="flex items-center gap-2 px-3 py-1.5 md:w-52">
            <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--lwd-primary)' }} />
            <select
              value={locationDraft}
              onChange={(e) => setLocationDraft(e.target.value)}
              className="w-full text-xs sm:text-sm bg-transparent focus:outline-none font-semibold"
              style={{ color: 'var(--lwd-text)' }}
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
          icon={Users}
          label="Total Candidates"
          value={counts.all}
          trend="+12%"
          sparkData={[4, 5, 5, 6, 7, 8, counts.all]}
          onClick={() => setActiveTab('all')}
        />
        <StatSparkCard
          icon={Star}
          label="Recently Active"
          value={counts.active}
          trend="+8%"
          accentColor="var(--lwd-secondary)"
          sparkData={[2, 3, 4, 3, 4, 5, counts.active]}
          onClick={() => setActiveTab('active')}
        />
        <StatSparkCard
          icon={BookmarkCheck}
          label="Shortlisted"
          value={counts.shortlisted}
          trend="+15%"
          accentColor="var(--lwd-success)"
          sparkData={[1, 2, 2, 2, 3, 3, counts.shortlisted]}
          onClick={() => setActiveTab('shortlisted')}
        />
        <StatSparkCard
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
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(t.id);
                      setPage(1);
                    }}
                    className="px-3 py-1.5 text-xs font-bold rounded-full border transition cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: active ? 'var(--lwd-primary)' : 'var(--lwd-surface-muted)',
                      borderColor: active ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                      color: active ? '#fff' : 'var(--lwd-text-secondary)',
                    }}
                  >
                    {t.label}
                  </button>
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
                {paginatedCandidates.map((cand) => (
                  <CandidateCard
                    key={cand.id}
                    candidate={cand}
                    viewMode={viewMode}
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
