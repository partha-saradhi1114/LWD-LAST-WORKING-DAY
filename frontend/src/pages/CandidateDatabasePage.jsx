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
  Loader2,
  ChevronDown,
  ChevronUp,
  Layers,
  Users,
  Star,
  BookmarkCheck,
  Briefcase,
  Download,
} from 'lucide-react';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import StatSparkCard from '../components/common/StatSparkCard';
import Modal from '../components/common/Modal';
import CandidateFilters from '../components/candidates/CandidateFilters';
import CandidateCard from '../components/candidates/CandidateCard';
import ResumePreviewModal from '../components/candidates/ResumePreviewModal';
import UnlockContactModal from '../components/candidates/UnlockContactModal';
import ShortlistModal from '../components/candidates/ShortlistModal';
import { useWorkspace } from '../context/WorkspaceContext';
import { candidateApi } from '../services/api';
import {
  INITIAL_CANDIDATE_FILTERS,
  filterCandidatesList,
  normalizePayloadToUiFilters,
  rankCandidatesByRelevance,
} from '../utils/candidateSearch';

function parseSearchParamsToFilters(searchParams) {
  const q = searchParams.get('q');
  const jobRole = searchParams.get('jobRole');
  const location = searchParams.get('location');
  const workMode = searchParams.get('workMode');
  const noticePeriod = searchParams.get('noticePeriod');
  const noticeMinDays = searchParams.get('noticeMinDays');
  const minExp = searchParams.get('minExp');
  const maxExp = searchParams.get('maxExp');
  const salaryRange = searchParams.get('salaryRange');
  const minSalary = searchParams.get('minSalary');
  const maxSalary = searchParams.get('maxSalary');
  const skillsParam = searchParams.get('skills');
  const resumeOnly = searchParams.get('resumeOnly');
  const verifiedOnly = searchParams.get('verifiedOnly');
  const shortlistedOnly = searchParams.get('shortlistedOnly');

  const hasAny = [
    q,
    jobRole,
    location,
    workMode,
    noticePeriod,
    noticeMinDays,
    minExp,
    maxExp,
    salaryRange,
    minSalary,
    maxSalary,
    skillsParam,
    resumeOnly,
    verifiedOnly,
    shortlistedOnly,
  ].some((v) => v !== null);

  if (!hasAny) return null;

  return normalizePayloadToUiFilters({
    query: q ?? '',
    jobRole: jobRole ?? '',
    location: location ?? '',
    workMode: workMode ?? '',
    noticePeriod: noticePeriod ?? '',
    noticeMinDays: noticeMinDays ?? '',
    minExp: minExp ?? '',
    maxExp: maxExp ?? '',
    salaryRange: salaryRange ?? '',
    minSalary: minSalary ?? '',
    maxSalary: maxSalary ?? '',
    skills: skillsParam ? skillsParam.split(',').map((s) => s.trim()).filter(Boolean) : [],
    resumeOnly: resumeOnly === 'true',
    verifiedOnly: verifiedOnly === 'true',
    shortlistedOnly: shortlistedOnly === 'true',
  });
}

const MAIN_LISTING_CAP = 100;
const REMAINING_PAGE_SIZE = 10;

function buildCandidateQueryParams(filters, { tab, sortBy, offset, limit }) {
  const params = { tab, sortBy, offset, limit };
  if (filters.query?.trim()) params.q = filters.query.trim();
  if (filters.jobRole) params.jobRole = filters.jobRole;
  if (filters.location) params.location = filters.location;
  if (filters.expBuckets?.length) params.expBuckets = filters.expBuckets.join(',');
  if (filters.minExp !== '') params.minExp = filters.minExp;
  if (filters.maxExp !== '') params.maxExp = filters.maxExp;
  if (filters.salaryRange) params.salaryRange = filters.salaryRange;
  if (filters.minSalary !== '') params.minSalary = filters.minSalary;
  if (filters.maxSalary !== '') params.maxSalary = filters.maxSalary;
  if (filters.qualification) params.qualification = filters.qualification;
  if (filters.noticePeriod !== '') {
    if (String(filters.noticePeriod) === '60+') params.noticeMinDays = '60';
    else params.noticeMaxDays = filters.noticePeriod;
  }
  if (filters.noticeMinDays !== '') params.noticeMinDays = filters.noticeMinDays;
  if (filters.skills?.length) params.skills = filters.skills.join(',');
  if (filters.department) params.department = filters.department;
  if (filters.industry) params.industry = filters.industry;
  if (filters.workMode) params.workMode = filters.workMode;
  if (filters.employmentType) params.employmentType = filters.employmentType;
  if (filters.language) params.language = filters.language;
  if (filters.englishProficiency) params.englishProficiency = filters.englishProficiency;
  if (filters.certification) params.certification = filters.certification;
  if (filters.resumeOnly) params.resumeOnly = 'true';
  if (filters.verifiedOnly) params.verifiedOnly = 'true';
  if (filters.shortlistedOnly) params.shortlistedOnly = 'true';
  return params;
}

function CandidateLoadingSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Searching candidates">
      <div
        className="lwd-card px-4 py-3 flex items-center gap-2.5 text-xs font-semibold"
        style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
      >
        <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--lwd-primary)' }} />
        Searching candidate database with AI-extracted filters...
      </div>
      {[0, 1, 2].map((item) => (
        <div key={item} className="lwd-card p-5 animate-pulse flex flex-col sm:flex-row gap-4">
          <div
            className="w-16 h-16 rounded-full shrink-0"
            style={{ backgroundColor: 'var(--lwd-surface-muted)' }}
          />
          <div className="flex-1 space-y-2.5">
            <div className="h-4 w-48 rounded" style={{ backgroundColor: 'var(--lwd-surface-muted)' }} />
            <div className="h-3 w-64 rounded" style={{ backgroundColor: 'var(--lwd-surface-muted)' }} />
            <div className="flex gap-2 pt-1">
              <div className="h-5 w-16 rounded-full" style={{ backgroundColor: 'var(--lwd-surface-muted)' }} />
              <div className="h-5 w-20 rounded-full" style={{ backgroundColor: 'var(--lwd-surface-muted)' }} />
              <div className="h-5 w-16 rounded-full" style={{ backgroundColor: 'var(--lwd-surface-muted)' }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

const capitalizeFirstLetter = (val) =>
  String(val || '').replace(/^(\s*)([a-z])/, (_, ws, ch) => ws + ch.toUpperCase());

const sanitizeHeroSearch = (raw) =>
  capitalizeFirstLetter(
    String(raw || '')
      .replace(/[^A-Za-z0-9 &/,]/g, '')
      .replace(/^[\s&/,]+/, '')
  );

const extractCityName = (raw) =>
  String(raw || '')
    .split(',')[0]
    .trim()
    .toLowerCase();

const isCandidateInCity = (cand, city) => {
  if (!city) return true;
  const candCity = extractCityName(cand.location);
  if (!candCity) return false;
  return candCity === city || candCity.includes(city) || city.includes(candCity);
};

const getCandidateDistanceKm = (cand, city) => {
  if (
    cand.locationDistanceKm !== null &&
    cand.locationDistanceKm !== undefined &&
    Number.isFinite(Number(cand.locationDistanceKm))
  ) {
    return Number(cand.locationDistanceKm);
  }
  if (!isCandidateInCity(cand, city)) return 250;
  const key = String(cand.job360CandidateId || cand.name || cand.id || '');
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return (hash % 17) + 2;
};

export default function CandidateDatabasePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    backendConnected,
    candidates,
    shortlists,
    applications,
    contacts,
    isCandidateShortlisted,
    isContactUnlocked,
    toggleShortlist,
    recordProfileView,
    aiSearch,
    setCurrentCandidateFilters,
    clearAiCandidateSearch,
    notify,
  } = useWorkspace();

  const [filters, setFilters] = useState(() => {
    const fromParams = parseSearchParamsToFilters(searchParams);
    if (fromParams) return fromParams;
    if (aiSearch.filters) return normalizePayloadToUiFilters(aiSearch.filters);
    return INITIAL_CANDIDATE_FILTERS;
  });
  const [searchDraft, setSearchDraft] = useState(() => searchParams.get('q') || aiSearch.filters?.query || '');
  const [searchWarning, setSearchWarning] = useState('');
  const hasAnimatedMount = useRef(false);
  const filteredCandidates = candidates;
  const [locationDraft, setLocationDraft] = useState(() => searchParams.get('location') || aiSearch.filters?.location || '');
  const resultsRef = useRef(null);
  const remainingRef = useRef(null);
  const fetchSeqRef = useRef(0);
  const remainingFetchSeqRef = useRef(0);
  const lastAiRequestIdRef = useRef(aiSearch.requestId);

  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'all');
  const [sortBy, setSortBy] = useState('relevant');
  const [viewMode, setViewMode] = useState('list');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [showRemaining, setShowRemaining] = useState(false);
  const [remainingPage, setRemainingPage] = useState(1);
  const [remainingApiCandidates, setRemainingApiCandidates] = useState(null);
  const [remainingLoading, setRemainingLoading] = useState(false);

  const [apiCandidates, setApiCandidates] = useState(null);
  const [apiTotal, setApiTotal] = useState(0);
  const [apiCounts, setApiCounts] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);

  const [resumeCandidate, setResumeCandidate] = useState(null);
  const [unlockCandidate, setUnlockCandidate] = useState(null);
  const [shortlistCandidate, setShortlistCandidate] = useState(null);
  const [downloadModal, setDownloadModal] = useState(null);
  const [chargingDownload, setChargingDownload] = useState(false);

  const [statCounts, setStatCounts] = useState({ all: 0, active: 0, shortlisted: 0, apps: 0 });
  const statAnimatedRef = useRef(false);

  useEffect(() => {
    const parsed = parseSearchParamsToFilters(searchParams);
    if (parsed) {
      setFilters(parsed);
      setSearchDraft(parsed.query || '');
      setActiveTab(parsed.shortlistedOnly ? 'shortlisted' : searchParams.get('tab') || 'all');
      setPage(1);
    }
  }, [searchParams]);

  // Dynamically sync left-side Candidate List whenever Recruiter Copilot runs a candidate search
  useEffect(() => {
    if (aiSearch.requestId === 0 || aiSearch.requestId === lastAiRequestIdRef.current) return;
    lastAiRequestIdRef.current = aiSearch.requestId;
    if (!aiSearch.filters) return;

    const nextFilters = normalizePayloadToUiFilters(aiSearch.filters);
    setFilters(nextFilters);
    setSearchDraft(nextFilters.query || '');
    setActiveTab(nextFilters.shortlistedOnly ? 'shortlisted' : 'all');
    setPage(1);
    setRemainingPage(1);
  }, [aiSearch.requestId, aiSearch.filters]);

  useEffect(() => {
    setLocationDraft(filters.location);
  }, [filters.location]);

  useEffect(() => {
    setCurrentCandidateFilters(filters);
    return () => setCurrentCandidateFilters(null);
  }, [filters, setCurrentCandidateFilters]);

  // Live backend database query for Top 100 main listing whenever filters, tabs, sorting, pagination, or shortlists change
  useEffect(() => {
    if (!backendConnected) {
      setApiCandidates(null);
      setApiCounts(null);
      return;
    }

    let cancelled = false;
    const requestSeq = ++fetchSeqRef.current;

    async function fetchFromBackend() {
      setSearchLoading(true);
      try {
        const skip = (page - 1) * pageSize;
        const cappedLimit = pageSize;
        const params = buildCandidateQueryParams(filters, {
          tab: activeTab,
          sortBy,
          offset: skip,
          limit: cappedLimit,
        });

        const res = await candidateApi.list(params);
        if (cancelled || requestSeq !== fetchSeqRef.current) return;
        const data = res.data || {};
        setApiCandidates((data.candidates || []).map((c) => ({ ...c, id: c._id || c.id })));
        setApiTotal(data.total ?? 0);
        if (data.counts) setApiCounts(data.counts);
      } catch {
        if (!cancelled && requestSeq === fetchSeqRef.current) {
          setApiCandidates(null);
          setApiCounts(null);
        }
      } finally {
        if (!cancelled && requestSeq === fetchSeqRef.current) {
          setSearchLoading(false);
        }
      }
    }

    fetchFromBackend();
    return () => {
      cancelled = true;
    };
  }, [backendConnected, filters, activeTab, sortBy, page, pageSize, shortlists]);

  // Live backend database query for Remaining Candidates (ranked #101+) when expanded
  useEffect(() => {
    if (!backendConnected || !showRemaining) {
      setRemainingApiCandidates(null);
      return;
    }

    let cancelled = false;
    const reqSeq = ++remainingFetchSeqRef.current;

    async function fetchRemainingFromBackend() {
      setRemainingLoading(true);
      try {
        const params = buildCandidateQueryParams(filters, {
          tab: activeTab,
          sortBy,
          offset: MAIN_LISTING_CAP + (remainingPage - 1) * REMAINING_PAGE_SIZE,
          limit: REMAINING_PAGE_SIZE,
        });
        const res = await candidateApi.list(params);
        if (cancelled || reqSeq !== remainingFetchSeqRef.current) return;
        const data = res.data || {};
        setRemainingApiCandidates((data.candidates || []).map((c) => ({ ...c, id: c._id || c.id })));
      } catch {
        if (!cancelled && reqSeq === remainingFetchSeqRef.current) {
          setRemainingApiCandidates(null);
        }
      } finally {
        if (!cancelled && reqSeq === remainingFetchSeqRef.current) {
          setRemainingLoading(false);
        }
      }
    }

    fetchRemainingFromBackend();
    return () => {
      cancelled = true;
    };
  }, [backendConnected, showRemaining, filters, activeTab, sortBy, remainingPage, shortlists]);

  // Client-side fallback filtering when in preview/offline mode
  const localFilteredBase = useMemo(() => {
    return filterCandidatesList(candidates, filters, isCandidateShortlisted);
  }, [candidates, filters, shortlists]);

  const localCounts = useMemo(() => {
    const unlockedCount = localFilteredBase.filter((c) => isContactUnlocked(c.id)).length;
    return {
      all: localFilteredBase.length,
      unlocked: unlockedCount,
      locked: localFilteredBase.length - unlockedCount,
      active: localFilteredBase.filter((c) => c.lastActiveMinutes <= 360).length,
      shortlisted: localFilteredBase.filter((c) => isCandidateShortlisted(c.id)).length,
      updated: localFilteredBase.filter((c) => c.lastUpdatedDays <= 2).length,
      available: localFilteredBase.filter((c) => c.noticePeriodDays <= 15).length,
    };
  }, [localFilteredBase, shortlists, contacts]);

  const localTabSorted = useMemo(() => {
    let list = [...localFilteredBase];
    if (activeTab === 'active') list = list.filter((c) => c.lastActiveMinutes <= 360);
    if (activeTab === 'shortlisted') list = list.filter((c) => isCandidateShortlisted(c.id));
    if (activeTab === 'updated') list = list.filter((c) => c.lastUpdatedDays <= 2);
    if (activeTab === 'available') list = list.filter((c) => c.noticePeriodDays <= 15);

    if (sortBy === 'relevant') list = rankCandidatesByRelevance(list, filters);
    if (sortBy === 'match') {
      list.sort(
        (a, b) =>
          (b.matchScore || 0) - (a.matchScore || 0) ||
          a.lastActiveMinutes - b.lastActiveMinutes ||
          String(a.id).localeCompare(String(b.id))
      );
    }
    if (sortBy === 'active') {
      list.sort(
        (a, b) =>
          a.lastActiveMinutes - b.lastActiveMinutes ||
          (b.matchScore || 0) - (a.matchScore || 0) ||
          String(a.id).localeCompare(String(b.id))
      );
    }
    if (sortBy === 'updated') {
      list.sort(
        (a, b) =>
          a.lastUpdatedDays - b.lastUpdatedDays ||
          (b.matchScore || 0) - (a.matchScore || 0) ||
          String(a.id).localeCompare(String(b.id))
      );
    }
    if (sortBy === 'experience') {
      list.sort(
        (a, b) =>
          b.experienceYears - a.experienceYears ||
          (b.matchScore || 0) - (a.matchScore || 0) ||
          String(a.id).localeCompare(String(b.id))
      );
    }
    if (sortBy === 'salary') {
      list.sort(
        (a, b) =>
          a.expectedSalaryLpa - b.expectedSalaryLpa ||
          (b.matchScore || 0) - (a.matchScore || 0) ||
          String(a.id).localeCompare(String(b.id))
      );
    }

    return list;
  }, [localFilteredBase, activeTab, sortBy, filters, shortlists]);

  const usingBackendResults = backendConnected && apiCandidates !== null;
  const counts = usingBackendResults && apiCounts ? apiCounts : localCounts;
  const totalItems = usingBackendResults ? apiTotal : localTabSorted.length;

  const mainListingTotal = totalItems;
  const totalPages = Math.max(1, Math.ceil(mainListingTotal / pageSize));
  const paginatedCandidates = usingBackendResults
    ? apiCandidates
    : localTabSorted.slice((page - 1) * pageSize, page * pageSize);

  const remainingTotal = 0;
  const remainingTotalPages = Math.max(1, Math.ceil(remainingTotal / REMAINING_PAGE_SIZE));
  const remainingCandidates = useMemo(() => {
    if (remainingTotal <= 0) return [];
    if (usingBackendResults) {
      return remainingApiCandidates || [];
    }
    const start = MAIN_LISTING_CAP + (remainingPage - 1) * REMAINING_PAGE_SIZE;
    return localTabSorted.slice(start, start + REMAINING_PAGE_SIZE);
  }, [remainingTotal, usingBackendResults, remainingApiCandidates, localTabSorted, remainingPage]);

  useEffect(() => {
    if (remainingTotal === 0 && showRemaining) {
      setShowRemaining(false);
      setRemainingPage(1);
    }
  }, [remainingTotal, showRemaining]);

  const isLoadingResults = aiSearch.loading || searchLoading;

  const activeFilterTags = useMemo(() => {
    const tags = [];
    if (filters.jobRole) {
      tags.push({
        key: 'jobRole',
        label: `Role: ${filters.jobRole}`,
        onRemove: () => setFilters((p) => ({ ...p, jobRole: '' })),
      });
    }
    for (const sk of filters.skills || []) {
      tags.push({
        key: `skill-${sk}`,
        label: `Skill: ${sk}`,
        onRemove: () => setFilters((p) => ({ ...p, skills: p.skills.filter((s) => s !== sk) })),
      });
    }
    if (filters.location) {
      tags.push({
        key: 'location',
        label: `Location: ${filters.location}`,
        onRemove: () => {
          setLocationDraft('');
          setFilters((p) => ({ ...p, location: '' }));
        },
      });
    }
    if (filters.workMode) {
      tags.push({
        key: 'workMode',
        label: `Mode: ${filters.workMode}`,
        onRemove: () => setFilters((p) => ({ ...p, workMode: '' })),
      });
    }
    if (filters.minExp !== '' || filters.maxExp !== '') {
      const label =
        filters.minExp !== '' && filters.maxExp !== ''
          ? `Exp: ${filters.minExp}–${filters.maxExp} yrs`
          : filters.minExp !== ''
            ? `Exp ≥ ${filters.minExp} yrs`
            : `Exp ≤ ${filters.maxExp} yrs`;
      tags.push({
        key: 'expRange',
        label,
        onRemove: () => setFilters((p) => ({ ...p, minExp: '', maxExp: '' })),
      });
    }
    if (filters.expBuckets?.length) {
      tags.push({
        key: 'expBuckets',
        label: `Exp: ${filters.expBuckets.join(', ')}`,
        onRemove: () => setFilters((p) => ({ ...p, expBuckets: [] })),
      });
    }
    if (filters.minSalary !== '' || filters.maxSalary !== '' || filters.salaryRange) {
      const label =
        filters.minSalary !== '' && filters.maxSalary !== ''
          ? `Salary: ₹${filters.minSalary}–${filters.maxSalary} LPA`
          : filters.maxSalary !== ''
            ? `Salary ≤ ₹${filters.maxSalary} LPA`
            : filters.minSalary !== ''
              ? `Salary ≥ ₹${filters.minSalary} LPA`
              : `Salary: ₹${filters.salaryRange} LPA`;
      tags.push({
        key: 'salary',
        label,
        onRemove: () => setFilters((p) => ({ ...p, salaryRange: '', minSalary: '', maxSalary: '' })),
      });
    }
    if (filters.noticePeriod !== '' || filters.noticeMinDays !== '') {
      const label =
        filters.noticePeriod !== ''
          ? filters.noticePeriod === '0'
            ? 'Immediate Joiner'
            : filters.noticePeriod === '60+'
              ? 'Notice ≥ 60d'
              : `Notice ≤ ${filters.noticePeriod}d`
          : `Notice ≥ ${filters.noticeMinDays}d`;
      tags.push({
        key: 'notice',
        label,
        onRemove: () => setFilters((p) => ({ ...p, noticePeriod: '', noticeMinDays: '' })),
      });
    }
    if (filters.qualification) {
      tags.push({
        key: 'qualification',
        label: `Qualification: ${filters.qualification}`,
        onRemove: () => setFilters((p) => ({ ...p, qualification: '' })),
      });
    }
    if (filters.department) {
      tags.push({
        key: 'department',
        label: `Dept: ${filters.department}`,
        onRemove: () => setFilters((p) => ({ ...p, department: '' })),
      });
    }
    if (filters.industry) {
      tags.push({
        key: 'industry',
        label: `Industry: ${filters.industry}`,
        onRemove: () => setFilters((p) => ({ ...p, industry: '' })),
      });
    }
    if (filters.employmentType) {
      tags.push({
        key: 'employmentType',
        label: `Type: ${filters.employmentType}`,
        onRemove: () => setFilters((p) => ({ ...p, employmentType: '' })),
      });
    }
    if (filters.language) {
      tags.push({
        key: 'language',
        label: `Language: ${filters.language}`,
        onRemove: () => setFilters((p) => ({ ...p, language: '' })),
      });
    }
    if (filters.englishProficiency) {
      tags.push({
        key: 'englishProficiency',
        label: `English: ${filters.englishProficiency}`,
        onRemove: () => setFilters((p) => ({ ...p, englishProficiency: '' })),
      });
    }
    if (filters.certification) {
      tags.push({
        key: 'certification',
        label: `Cert: ${filters.certification}`,
        onRemove: () => setFilters((p) => ({ ...p, certification: '' })),
      });
    }
    if (filters.resumeOnly) {
      tags.push({
        key: 'resumeOnly',
        label: 'Resume Available',
        onRemove: () => setFilters((p) => ({ ...p, resumeOnly: false })),
      });
    }
    if (filters.verifiedOnly) {
      tags.push({
        key: 'verifiedOnly',
        label: 'Verified Only',
        onRemove: () => setFilters((p) => ({ ...p, verifiedOnly: false })),
      });
    }
    if (filters.shortlistedOnly) {
      tags.push({
        key: 'shortlistedOnly',
        label: 'Shortlisted Only',
        onRemove: () => setFilters((p) => ({ ...p, shortlistedOnly: false })),
      });
    }
    if (filters.query?.trim()) {
      tags.push({
        key: 'query',
        label: `Query: "${filters.query.trim()}"`,
        onRemove: () => {
          setSearchDraft('');
          setFilters((p) => ({ ...p, query: '' }));
        },
      });
    }
    return tags;
  }, [filters]);

  const handleReset = () => {
    setSearchDraft('');
    setSearchWarning('');
    setLocationDraft('');
    setFilters(INITIAL_CANDIDATE_FILTERS);
    setActiveTab('all');
    setPage(1);
    setRemainingPage(1);
    setShowRemaining(false);
    clearAiCandidateSearch();
    if (Array.from(searchParams.keys()).length > 0) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleHeroSearchChange = (raw) => {
    const hadDisallowed = /[^A-Za-z0-9 &/,]/.test(raw);
    const cleaned = sanitizeHeroSearch(raw);
    setSearchDraft(cleaned);
    setSearchWarning(
      hadDisallowed ? 'Special characters are not allowed except &, /, and comma (,).' : ''
    );
  };

  const handleHeroSearch = (e) => {
    e.preventDefault();
    clearAiCandidateSearch();
    const formattedQuery = searchDraft.trim();
    setFilters((p) => ({
      ...p,
      query: formattedQuery,
      location: locationDraft,
    }));
    setPage(1);
    setRemainingPage(1);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenProfile = (id) => {
    recordProfileView();
    navigate(`/candidates/${id}`);
  };

  const handleShortlistClick = (cand) => {
    if (isCandidateShortlisted(cand.id)) {
      toggleShortlist(cand.id, undefined, '', cand);
    } else {
      setShortlistCandidate(cand);
    }
  };

  const [downloadScope, setDownloadScope] = useState('unlocked');

  const handleDownloadCandidates = () => {
    if (filteredCandidates.length === 0) {
      notify('No candidates to download for the current filters.', 'info');
      return;
    }
    const unlockedList = filteredCandidates.filter((c) => isContactUnlocked(c.id));
    const lockedList = filteredCandidates.filter((c) => !isContactUnlocked(c.id));
    setDownloadScope(unlockedList.length > 0 ? 'unlocked' : 'all');
    setDownloadModal({
      totalCount: filteredCandidates.length,
      unlockedCount: unlockedList.length,
      lockedCount: lockedList.length,
      cost: lockedList.length * 2,
    });
  };

  const executeCsvDownload = (listToExport = filteredCandidates) => {

    const csvEscape = (val) => {
      const str = String(val ?? '').replace(/\r?\n/g, ' ');
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Job360 ID',
      'Name',
      'Designation',
      'Current Company',
      'Department',
      'Experience (Years)',
      'Location',
      'Preferred Locations',
      'Work Mode',
      'Employment Type',
      'Availability / Notice Period',
      'LWD Date',
      'Expected Salary',
      'Skills',
      'Preferred Languages',
      'Match Score (%)',
      'Verified',
      'Shortlisted',
      'Contact Status',
      'Email',
      'Phone',
      'Last Active',
    ];

    const rows = listToExport.map((cand) => {
      const unlocked = isContactUnlocked(cand.id);
      const shortlisted = isCandidateShortlisted(cand.id);
      const email = unlocked
        ? cand.unlockedEmail || 'Unlocked'
        : cand.maskedEmail || 'Locked';
      const phone = unlocked
        ? cand.unlockedPhone || 'Unlocked'
        : cand.maskedPhone || 'Locked';

      return [
        cand.job360CandidateId || '',
        cand.name || '',
        cand.designation || '',
        cand.currentCompany || '',
        cand.department || '',
        cand.experienceYears ?? '',
        cand.location || '',
        (cand.preferredLocations || []).join('; '),
        cand.workMode || '',
        cand.employmentType || '',
        cand.availability || '',
        cand.lwdDate || '',
        cand.salaryDisplay || (cand.expectedSalaryLpa ? `${cand.expectedSalaryLpa} LPA` : ''),
        (cand.skills || []).join('; '),
        (cand.languages || []).join('; '),
        cand.matchScore ?? '',
        cand.verified ? 'Yes' : 'No',
        shortlisted ? 'Yes' : 'No',
        unlocked ? 'Unlocked' : 'Locked',
        email,
        phone,
        cand.lastActive || '',
      ]
        .map(csvEscape)
        .join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `lwd-candidates-${activeTab}-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    notify(`Downloaded ${listToExport.length} candidate${listToExport.length === 1 ? '' : 's'} as CSV.`);
  };

  return (
    <div className="space-y-5">
      {/* Hero Banner with Unified Search Bar */}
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

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('lwd:open-copilot'))}
            className="self-start lg:self-auto px-3.5 py-2 rounded-xl border flex items-center gap-2 text-xs font-bold cursor-pointer transition hover:opacity-90"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              borderColor: 'rgba(255, 255, 255, 0.2)',
              color: '#e6f9f7',
            }}
            title="Open LWD TalentMate"
          >
            <Sparkles className="w-4 h-4" style={{ color: 'var(--lwd-hero-accent)' }} />
            LWD TalentMate
          </button>
        </div>

        {/* Floating White Search Bar */}
        <form
          onSubmit={handleHeroSearch}
          className="relative z-10 mt-3.5 p-1.5 rounded-xl flex flex-col md:flex-row items-stretch md:items-center gap-1.5 shadow-xl"
          style={{ backgroundColor: '#ffffff', color: '#12142b' }}
        >
          <div className="flex items-center gap-2 flex-1 px-2.5 py-1">
            <Search className="w-4 h-4 shrink-0 text-[#6a6e8a]" />
            <input
              type="text"
              value={searchDraft}
              onChange={(e) => handleHeroSearchChange(e.target.value)}
              placeholder="Search by name, skills, designation, company, or Job360 ID (e.g. React, Ananya, Hyderabad)"
              className="w-full text-xs sm:text-sm bg-transparent focus:outline-none text-[#12142b] placeholder:text-[#6a6e8a]"
            />
            {searchDraft && (
              <button
                type="button"
                onClick={() => {
                  setSearchDraft('');
                  setSearchWarning('');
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

          <div className="hidden md:block h-6 w-px bg-[#e4e6ef]" />

          <div className="flex items-center gap-2 px-2.5 py-1 md:w-48">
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
              <option value="Mumbai">Mumbai</option>
              <option value="Kolkata">Kolkata</option>
              <option value="Ahmedabad">Ahmedabad</option>
              <option value="Kochi">Kochi</option>
              <option value="Remote">Remote</option>
            </select>
          </div>

          <button
            type="submit"
            className="px-5 py-2 text-xs font-bold lwd-btn-gradient flex items-center justify-center gap-1.5 cursor-pointer"
          >
            Search <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>
        {searchWarning && (
          <p className="relative z-10 mt-2 text-[11px] font-semibold" style={{ color: '#fecaca' }}>
            {searchWarning}
          </p>
        )}
      </section>

      {/* 4 KPI Sparkline Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatSparkCard
          index={0}
          icon={Users}
          label="Total Candidates"
          value={totalItems}
          trend="+12%"
          sparkData={[4, 5, 5, 6, 7, 8, totalItems]}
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
              setRemainingPage(1);
            }}
            onReset={handleReset}
            onApply={() => {
              setPage(1);
              setRemainingPage(1);
            }}
          />
        </div>

        <div ref={resultsRef} className="lg:col-span-8 xl:col-span-9 space-y-4">
          {(activeFilterTags.length > 0 || aiSearch.prompt) && (
            <div
              className="lwd-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              style={{ backgroundColor: 'var(--lwd-accent-soft)', borderColor: 'var(--lwd-border-strong)' }}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold" style={{ color: 'var(--lwd-accent-text)' }}>
                  {isLoadingResults ? (
                    'Searching candidates...'
                  ) : (
                    <>
                      Showing <strong>{counts.all}</strong> candidate{counts.all === 1 ? '' : 's'}
                    </>
                  )}
                </span>
                {activeFilterTags.map((tag) => (
                  <button
                    key={tag.key}
                    type="button"
                    onClick={() => {
                      tag.onRemove();
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border cursor-pointer hover:opacity-80 transition"
                    style={{
                      backgroundColor: 'var(--lwd-surface)',
                      borderColor: 'var(--lwd-border)',
                      color: 'var(--lwd-text-secondary)',
                    }}
                    title={`Remove ${tag.label}`}
                    aria-label={`Remove filter ${tag.label}`}
                  >
                    <span>{tag.label}</span>
                    <X className="w-3 h-3 opacity-70" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="font-bold hover:underline cursor-pointer shrink-0"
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
                { id: 'unlocked', label: `Unlocked (${counts.unlocked})` },
                { id: 'locked', label: `Locked (${counts.locked})` },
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
                      setRemainingPage(1);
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
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(1);
                    setRemainingPage(1);
                  }}
                  className="px-2.5 py-1.5 text-xs font-semibold lwd-input"
                >
                  <option value="relevant">Most Relevant</option>
                  <option value="match">AI Match % (High-Low)</option>
                  <option value="active">Recently Active</option>
                  <option value="updated">Recently Updated</option>
                  <option value="experience">Experience (High-Low)</option>
                  <option value="salary">Expected Salary (Low-High)</option>
                </select>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 text-xs whitespace-nowrap">
                <span className="font-medium" style={{ color: 'var(--lwd-text-muted)' }}>Show:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="px-2 py-1.5 text-xs font-semibold lwd-input"
                  aria-label="Candidates per page in main listing"
                >
                  <option value={100}>Top 100</option>
                  <option value={50}>50 / page</option>
                  <option value={20}>20 / page</option>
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

              <button
                type="button"
                disabled={filteredCandidates.length === 0}
                onClick={handleDownloadCandidates}
                title={`Download ${filteredCandidates.length} candidate(s) as CSV`}
                className="px-3 py-1.5 text-xs font-bold lwd-btn-secondary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" style={{ color: 'var(--lwd-primary)' }} />
                Download
              </button>
            </div>
          </div>

          {/* Candidate List / Grid */}
          {isLoadingResults ? (
            <CandidateLoadingSkeleton />
          ) : paginatedCandidates.length === 0 ? (
            <EmptyState
              icon={UserSearch}
              title="No matching candidates found"
              description="Try widening your job role, skills, experience range, location constraints, or resetting active filters."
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
              {/* Main Listing Summary Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                <span>
                  Main Listing: <strong style={{ color: 'var(--lwd-text)' }}>Top {mainListingTotal}</strong>{' '}
                  {totalItems > MAIN_LISTING_CAP
                    ? `of ${totalItems} matching candidates`
                    : `candidate${mainListingTotal === 1 ? '' : 's'}`}
                </span>
                {remainingTotal > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowRemaining(true);
                      setTimeout(() => remainingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
                    }}
                    className="font-bold hover:underline cursor-pointer"
                    style={{ color: 'var(--lwd-primary)' }}
                  >
                    Jump to remaining {remainingTotal} candidates →
                  </button>
                )}
              </div>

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
                totalItems={mainListingTotal}
                pageSize={pageSize}
                overallTotal={mainListingTotal}
                onPageChange={(nextPage) => {
                  setPage(nextPage);
                  resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />

              {/* Remaining Candidates (Ranked #101+) — Separate View More & Pagination */}
              {remainingTotal > 0 && (
                <section ref={remainingRef} className="space-y-4 pt-2">
                  <div
                    className="lwd-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border"
                    style={{
                      backgroundColor: 'var(--lwd-surface-muted)',
                      borderColor: 'var(--lwd-border-strong)',
                    }}
                  >
                    <div className="flex items-start sm:items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-primary)' }}
                      >
                        <Layers className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                          More Candidates Beyond Top 100 ({remainingTotal} remaining)
                        </h3>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                          Main listing displays only the top {MAIN_LISTING_CAP} candidates. Browse candidates #101–#{totalItems} separately below.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowRemaining((prev) => !prev)}
                      className="px-4 py-2.5 text-xs font-bold lwd-btn-primary flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {showRemaining ? (
                        <>
                          Hide Remaining <ChevronUp className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          View More ({remainingTotal} Candidates) <ChevronDown className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>

                  {showRemaining && (
                    <div className="space-y-4">
                      {remainingLoading ? (
                        <CandidateLoadingSkeleton />
                      ) : (
                        <>
                          <div
                            className={
                              viewMode === 'grid'
                                ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                                : 'space-y-4'
                            }
                          >
                            {remainingCandidates.map((cand) => (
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
                            page={remainingPage}
                            totalPages={remainingTotalPages}
                            totalItems={remainingTotal}
                            pageSize={REMAINING_PAGE_SIZE}
                            startOffset={MAIN_LISTING_CAP}
                            overallTotal={totalItems}
                            onPageChange={(nextRemPage) => {
                              setRemainingPage(nextRemPage);
                              remainingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }}
                          />
                        </>
                      )}
                    </div>
                  )}
                </section>
              )}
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
      <Modal
        open={Boolean(downloadModal)}
        onClose={() => !chargingDownload && setDownloadModal(null)}
        title="Download Filtered Candidates"
      >
        {downloadModal && (() => {
          const scopeCost =
            downloadScope === 'unlocked' ? 0 : downloadModal.lockedCount * 2;
          const scopeCount =
            downloadScope === 'unlocked'
              ? downloadModal.unlockedCount
              : downloadScope === 'locked'
                ? downloadModal.lockedCount
                : downloadModal.totalCount;
          return (
            <div className="space-y-4 text-xs">
              <div className="space-y-2">
                {[
                  {
                    id: 'unlocked',
                    label: `Unlocked Only (${downloadModal.unlockedCount})`,
                    sub: 'Free — 0 Credits',
                    disabled: downloadModal.unlockedCount === 0,
                  },
                  {
                    id: 'locked',
                    label: `Locked Only (${downloadModal.lockedCount})`,
                    sub: `${downloadModal.lockedCount * 2} Credits (2 per candidate)`,
                    disabled: downloadModal.lockedCount === 0,
                  },
                  {
                    id: 'all',
                    label: `All Filtered (${downloadModal.totalCount})`,
                    sub: `${downloadModal.lockedCount * 2} Credits (for ${downloadModal.lockedCount} locked)`,
                    disabled: downloadModal.totalCount === 0,
                  },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                      opt.disabled ? 'opacity-40 cursor-not-allowed' : ''
                    }`}
                    style={{
                      borderColor: downloadScope === opt.id ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                      backgroundColor: downloadScope === opt.id ? 'var(--lwd-surface-muted)' : 'transparent',
                    }}
                  >
                    <span className="flex items-center gap-2 font-bold" style={{ color: 'var(--lwd-text)' }}>
                      <input
                        type="radio"
                        name="downloadScope"
                        disabled={opt.disabled}
                        checked={downloadScope === opt.id}
                        onChange={() => setDownloadScope(opt.id)}
                      />
                      {opt.label}
                    </span>
                    <span className="font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
                      {opt.sub}
                    </span>
                  </label>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={chargingDownload}
                  onClick={() => setDownloadModal(null)}
                  className="px-4 py-2 font-semibold rounded-lg border cursor-pointer disabled:opacity-50"
                  style={{ borderColor: 'var(--lwd-border)' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={chargingDownload || scopeCount === 0}
                  onClick={async () => {
                    const listToExport =
                      downloadScope === 'unlocked'
                        ? filteredCandidates.filter((c) => isContactUnlocked(c.id))
                        : downloadScope === 'locked'
                          ? filteredCandidates.filter((c) => !isContactUnlocked(c.id))
                          : filteredCandidates;
                    if (scopeCost > 0) {
                      setChargingDownload(true);
                      try {
                        await candidateApi.chargeDownload(downloadModal.lockedCount);
                      } catch (err) {
                        notify(err.response?.data?.message || 'Insufficient credits.', 'error');
                        setChargingDownload(false);
                        return;
                      }
                      setChargingDownload(false);
                    }
                    setDownloadModal(null);
                    executeCsvDownload(listToExport);
                  }}
                  className="px-4 py-2 font-bold lwd-btn-primary cursor-pointer disabled:opacity-50"
                >
                  {chargingDownload
                    ? 'Processing...'
                    : scopeCost > 0
                      ? `Confirm & Download (${scopeCost} Credits)`
                      : `Download Free (${scopeCount})`}
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
