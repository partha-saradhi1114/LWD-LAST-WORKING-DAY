import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bot,
  Send,
  X,
  Sparkles,
  Trash2,
  ArrowUpRight,
  SlidersHorizontal,
  Briefcase,
  ShieldCheck,
  Compass,
  MapPin,
  PanelLeft,
  Plus,
  MessageSquare,
  Minus,
  Maximize2,
  Users,
  ArrowLeft,
  Search,
} from 'lucide-react';
import { candidateApi, chatApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  LOCATION_QUICK_REPLIES,
  ROLE_QUICK_REPLIES,
  runPreviewCopilot,
} from './previewCopilot';
import {
  validateCustomLocationInput,
  validateCustomRoleInput,
} from './inputGuard';
import {
  buildSearchParamsFromFilters,
  filterCandidatesList,
  normalizePayloadToUiFilters,
  rankCandidatesByRelevance,
} from '../../utils/candidateSearch';

const MAX_LOCAL_SESSIONS = 15;
const MAX_LOCAL_MESSAGES = 40;

function getPreviewStorageKey(isAuthenticated, user) {
  const identity = isAuthenticated ? user?._id || user?.id || user?.email || 'auth' : 'guest';
  return `lwd_talentmate_sessions:${identity}`;
}

function readLocalSessions(storageKey) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalSessions(storageKey, sessions) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const compactSessions = sessions.slice(0, MAX_LOCAL_SESSIONS).map((sess) => ({
      ...sess,
      messages: Array.isArray(sess.messages)
        ? sess.messages.slice(-MAX_LOCAL_MESSAGES).map(({ allCandidates, ...rest }) => rest)
        : [],
    }));
    window.localStorage.setItem(storageKey, JSON.stringify(compactSessions));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function buildCandidateApiParamsFromPayload(payload = {}, page = 1, limit = 20, offset = undefined) {
  const params = { sortBy: 'relevant', page, limit };
  if (offset !== undefined) params.offset = offset;
  const hasStructuredSkillsOrRole =
    (Array.isArray(payload.skills) && payload.skills.length > 0) ||
    (typeof payload.skills === 'string' && payload.skills.trim().length > 0) ||
    Boolean(payload.jobRole);
  if (payload.query?.trim() && !hasStructuredSkillsOrRole) {
    params.q = payload.query.trim();
  }
  if (payload.jobRole) params.jobRole = payload.jobRole;
  if (payload.location) params.location = payload.location;
  if (Array.isArray(payload.expBuckets) && payload.expBuckets.length) {
    params.expBuckets = payload.expBuckets.join(',');
  }
  if (payload.minExp !== undefined && payload.minExp !== '') params.minExp = payload.minExp;
  if (payload.maxExp !== undefined && payload.maxExp !== '') params.maxExp = payload.maxExp;
  if (payload.salaryRange) params.salaryRange = payload.salaryRange;
  if (payload.minSalary !== undefined && payload.minSalary !== '') params.minSalary = payload.minSalary;
  if (payload.maxSalary !== undefined && payload.maxSalary !== '') params.maxSalary = payload.maxSalary;
  if (payload.qualification) params.qualification = payload.qualification;
  if (payload.noticeMaxDays !== undefined && payload.noticeMaxDays !== '') {
    params.noticeMaxDays = payload.noticeMaxDays;
  } else if (payload.noticePeriod !== undefined && payload.noticePeriod !== '') {
    if (String(payload.noticePeriod) === '60+') params.noticeMinDays = '60';
    else params.noticeMaxDays = payload.noticePeriod;
  }
  if (payload.noticeMinDays !== undefined && payload.noticeMinDays !== '') {
    params.noticeMinDays = payload.noticeMinDays;
  }
  if (Array.isArray(payload.skills) && payload.skills.length) {
    params.skills = payload.skills.join(',');
  } else if (typeof payload.skills === 'string' && payload.skills.trim()) {
    params.skills = payload.skills.trim();
  }
  if (payload.department) params.department = payload.department;
  if (payload.industry) params.industry = payload.industry;
  if (payload.workMode) params.workMode = payload.workMode;
  if (payload.employmentType) params.employmentType = payload.employmentType;
  if (payload.language) params.language = payload.language;
  if (payload.englishProficiency) params.englishProficiency = payload.englishProficiency;
  if (payload.certification) params.certification = payload.certification;
  if (payload.resumeOnly) params.resumeOnly = 'true';
  if (payload.verifiedOnly) params.verifiedOnly = 'true';
  if (payload.shortlistedOnly) params.shortlistedOnly = 'true';
  return params;
}

function getMessageSearchMeta(msg) {
  const searchAction = msg?.actions?.find((a) => a.type === 'APPLY_CANDIDATE_FILTERS') || null;
  let totalMatches = typeof msg?.totalMatches === 'number' ? msg.totalMatches : null;
  if (totalMatches === null && searchAction?.label) {
    const match = String(searchAction.label).match(/\((\d+)\s+match/i);
    if (match) totalMatches = Number(match[1]);
  }
  if (totalMatches === null && Array.isArray(msg?.allCandidates)) {
    totalMatches = msg.allCandidates.length;
  }
  if (totalMatches === null) {
    totalMatches = Array.isArray(msg?.citations) ? msg.citations.length : 0;
  }
  const citationsCount = Array.isArray(msg?.citations) ? msg.citations.length : 0;
  const remainingCount = Math.max(0, totalMatches - citationsCount);
  return { searchAction, totalMatches, remainingCount };
}

function formatSessionTimestamp(value) {
  if (!value) return 'Recent';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recent';
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday - startOfTarget) / 86400000);
  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function buildOpeningMessage(isAuthenticated, user) {
  if (!isAuthenticated) {
    return {
      role: 'assistant',
      content:
        'Hi! I am **LWD TalentMate**. Ask me about employer registration, OTP verification, password reset, or how the Job360 platform works.',
      actions: [],
      citations: [],
      quickReplies: [],
    };
  }
  return {
    role: 'assistant',
    content: `Hi${user?.name ? ` **${user.name}**` : ''}! I am your **LWD TalentMate**. 👋\n\n**What kind of candidates are you looking for?**`,
    actions: [],
    citations: [],
    quickReplies: ROLE_QUICK_REPLIES,
  };
}

function FormattedText({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="space-y-1 text-xs leading-relaxed">
      {lines.map((line, idx) => {
        if (!line.trim()) return <div key={idx} className="h-1" />;
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={idx}>
            {parts.map((part, pIdx) =>
              part.startsWith('**') && part.endsWith('**') ? (
                <strong key={pIdx} className="font-semibold">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <span key={pIdx}>{part}</span>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}

export default function ChatbotWidget() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, permissions, isAuthenticated } = useAuth();
  const workspace = useWorkspace();

  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [showHistory, setShowHistory] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingSession, setLoadingSession] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [backendSessions, setBackendSessions] = useState([]);
  const [copilotMode, setCopilotMode] = useState(
    isAuthenticated && workspace.backendConnected ? 'local' : 'preview'
  );
  const [previewSessionState, setPreviewSessionState] = useState({
    activeFilters: {},
    pendingQuestion: isAuthenticated ? 'role' : null,
  });
  const [customOtherMode, setCustomOtherMode] = useState(null); // null | 'role' | 'location'
  const [customOtherValue, setCustomOtherValue] = useState('');
  const [customOtherError, setCustomOtherError] = useState('');
  const [otherCandidatesView, setOtherCandidatesView] = useState(null);

  const previewStorageKey = useMemo(
    () => getPreviewStorageKey(isAuthenticated, user),
    [isAuthenticated, user?._id, user?.id, user?.email]
  );
  const [previewSessions, setPreviewSessions] = useState(() => readLocalSessions(previewStorageKey));

  const [messages, setMessages] = useState(() => [buildOpeningMessage(isAuthenticated, user)]);
  const scrollRef = useRef(null);

  useEffect(() => {
    setCopilotMode(isAuthenticated && workspace.backendConnected ? 'local' : 'preview');
  }, [isAuthenticated, workspace.backendConnected]);

  useEffect(() => {
    setPreviewSessions(readLocalSessions(previewStorageKey));
  }, [previewStorageKey]);

  const fetchBackendSessions = async () => {
    if (!isAuthenticated || !workspace.backendConnected) {
      setBackendSessions([]);
      return;
    }
    try {
      const res = await chatApi.sessions();
      setBackendSessions(Array.isArray(res.data?.sessions) ? res.data.sessions : []);
    } catch {
      // Keep existing list silently if session fetch is temporarily unavailable
    }
  };

  useEffect(() => {
    if (open && isAuthenticated && workspace.backendConnected) {
      fetchBackendSessions();
    } else if (!isAuthenticated) {
      setBackendSessions([]);
    }
  }, [open, isAuthenticated, workspace.backendConnected, user?._id]);

  // Reset active thread cleanly when user identity changes
  useEffect(() => {
    setSessionId(null);
    setMinimized(false);
    setOtherCandidatesView(null);
    setCustomOtherMode(null);
    setCustomOtherValue('');
    setCustomOtherError('');
    setPreviewSessionState({
      activeFilters: {},
      pendingQuestion: isAuthenticated ? 'role' : null,
    });
    setMessages([buildOpeningMessage(isAuthenticated, user)]);
  }, [isAuthenticated, user?._id, user?.id]);

  // Keep opening greeting aligned if user's display name updates before conversation starts
  useEffect(() => {
    if (messages.length === 1 && messages[0].role === 'assistant' && !sessionId) {
      setMessages([buildOpeningMessage(isAuthenticated, user)]);
    }
  }, [user?.name]);

  const displayedSessions = useMemo(() => {
    const merged = isAuthenticated && workspace.backendConnected
      ? [...backendSessions, ...previewSessions]
      : [...previewSessions];
    const seen = new Set();
    return merged
      .filter((item) => {
        if (!item?._id || seen.has(item._id)) return false;
        seen.add(item._id);
        return true;
      })
      .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
  }, [isAuthenticated, workspace.backendConnected, backendSessions, previewSessions]);

  const pageContext = useMemo(() => {
    const candMatch = location.pathname.match(/^\/candidates\/([^/]+)$/);
    const isCandList = location.pathname.startsWith('/candidates') && !candMatch;
    return {
      route: location.pathname,
      candidateId: candMatch ? candMatch[1] : undefined,
      ...(isCandList && workspace.currentCandidateFilters
        ? { currentFilters: workspace.currentCandidateFilters }
        : {}),
    };
  }, [location.pathname, workspace.currentCandidateFilters]);

  const suggestedPrompts = useMemo(() => {
    if (!isAuthenticated) {
      return [
        'How do I register and verify OTP?',
        'How do candidates register or upload resumes?',
        'How do I reset my password?',
      ];
    }
    if (pageContext.candidateId) {
      return [
        'Analyze this candidate fit and suggest interview questions',
        'How do contact unlock credits and consent work?',
        'Show our hiring pipeline & credits',
      ];
    }
    if (location.pathname.startsWith('/jobs')) {
      return [
        'Draft a JD for Full-Stack Engineer in Bengaluru',
        'How do job postings and applications work?',
        'Show our hiring pipeline & credits',
      ];
    }
    if (location.pathname.startsWith('/applications')) {
      return [
        'How do I move candidates across interview stages?',
        'Are interview recordings available on this platform?',
        'Show our hiring pipeline & credits',
      ];
    }
    if (location.pathname.startsWith('/shortlists')) {
      return [
        'How do shortlist folders and notes work?',
        'Show immediate joiners with resume available',
        'What can my role access?',
      ];
    }
    if (location.pathname.startsWith('/plans') || location.pathname.startsWith('/contacts')) {
      return [
        'How many credits do we have and how do unlocks work?',
        'Who can upgrade plans or top up credits?',
        'Show our hiring pipeline & credits',
      ];
    }
    if (location.pathname.startsWith('/company')) {
      return [
        'How do I update company profile and upload logo?',
        'What can my role access?',
        'Open Settings & RBAC',
      ];
    }
    if (location.pathname.startsWith('/settings') || location.pathname.startsWith('/notifications')) {
      return [
        'Check Job360 sync status & role permissions',
        'How do I invite team members and assign RBAC roles?',
        'Show our hiring pipeline & credits',
      ];
    }
    if (location.pathname.startsWith('/dashboard')) {
      return [
        'What metrics are shown on the Dashboard?',
        'Show our hiring pipeline & credits',
        'Find senior React developers near Hyderabad',
      ];
    }
    return [
      'I need Java developers in Hyderabad',
      'I need candidates who can join immediately',  
      'How do I track interviews and applications?',
    ];
  }, [isAuthenticated, location.pathname, pageContext.candidateId]);

  useEffect(() => {
    const handleOpenEvent = () => {
      setOpen(true);
      setMinimized(false);
    };
    window.addEventListener('lwd:open-copilot', handleOpenEvent);
    return () => window.removeEventListener('lwd:open-copilot', handleOpenEvent);
  }, []);

  useEffect(() => {
    if (open && !minimized && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, minimized, loading, customOtherMode]);

  const handleAction = (action) => {
    if (action.type === 'APPLY_CANDIDATE_FILTERS') {
      const p = action.payload || {};
      const params = buildSearchParamsFromFilters(p);
      workspace.applyAiCandidateSearch(p);
      if (!location.pathname.startsWith('/candidates') || pageContext.candidateId) {
        navigate(`/candidates?${params.toString()}`);
        setOpen(false);
      } else {
        navigate(`/candidates?${params.toString()}`, { replace: true });
      }
    } else if (action.type === 'DRAFT_JOB') {
      navigate('/jobs', { state: { draftJob: action.payload } });
      setOpen(false);
    } else if (action.type === 'NAVIGATE' && action.payload?.route) {
      navigate(action.payload.route, action.payload.state ? { state: action.payload.state } : undefined);
    }
  };

  const startNewChat = () => {
    setSessionId(null);
    setOtherCandidatesView(null);
    setCustomOtherMode(null);
    setCustomOtherValue('');
    setCustomOtherError('');
    setPreviewSessionState({
      activeFilters: {},
      pendingQuestion: isAuthenticated ? 'role' : null,
    });
    setMessages([buildOpeningMessage(isAuthenticated, user)]);
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      setShowHistory(false);
    }
  };

  const savePreviewSession = (fullMessages, nextState, fallbackTitle) => {
    const existingPreviewId =
      sessionId && String(sessionId).startsWith('preview-') ? sessionId : null;
    if (sessionId && !existingPreviewId) {
      // Active MongoDB session experienced a transient fallback; do not overwrite its ID
      return;
    }
    const targetId =
      existingPreviewId || `preview-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    if (!existingPreviewId) {
      setSessionId(targetId);
    }
    const nowIso = new Date().toISOString();
    const firstUserMsg = fullMessages.find((m) => m.role === 'user')?.content || fallbackTitle || 'New Chat';

    setPreviewSessions((prev) => {
      const existing = prev.find((s) => s._id === targetId);
      const updatedEntry = {
        _id: targetId,
        title: existing?.title || String(firstUserMsg).slice(0, 52),
        updatedAt: nowIso,
        createdAt: existing?.createdAt || nowIso,
        isPreview: true,
        sessionState: nextState || { activeFilters: {}, pendingQuestion: null },
        messages: fullMessages.slice(-MAX_LOCAL_MESSAGES),
      };
      const nextList = [updatedEntry, ...prev.filter((s) => s._id !== targetId)].slice(
        0,
        MAX_LOCAL_SESSIONS
      );
      writeLocalSessions(previewStorageKey, nextList);
      return nextList;
    });
  };

  const handleSelectSession = async (sess) => {
    if (!sess?._id || loading || loadingSession) return;
    if (sess._id === sessionId) {
      if (typeof window !== 'undefined' && window.innerWidth < 640) {
        setShowHistory(false);
      }
      return;
    }

    setOtherCandidatesView(null);
    setCustomOtherMode(null);
    setCustomOtherValue('');
    setCustomOtherError('');

    if (sess.isPreview) {
      const restored = Array.isArray(sess.messages) && sess.messages.length > 0
        ? sess.messages
        : [buildOpeningMessage(isAuthenticated, user)];
      setSessionId(sess._id);
      setPreviewSessionState(
        sess.sessionState || { activeFilters: {}, pendingQuestion: isAuthenticated ? 'role' : null }
      );
      setMessages(restored);
      if (typeof window !== 'undefined' && window.innerWidth < 640) {
        setShowHistory(false);
      }
      return;
    }

    setLoadingSession(true);
    try {
      const res = await chatApi.getSession(sess._id);
      const doc = res.data?.session;
      if (!doc) return;
      const storedMessages = Array.isArray(doc.messages)
        ? doc.messages.map((m) => ({
            role: m.role,
            content: m.content,
            intent: m.intent,
            actions: m.actions || [],
            citations: m.citations || [],
            quickReplies: m.quickReplies || [],
            totalMatches: m.totalMatches ?? null,
          }))
        : [];
      const opening = buildOpeningMessage(isAuthenticated, user);
      const nextMessages =
        storedMessages.length === 0
          ? [opening]
          : storedMessages[0].role === 'user'
          ? [{ ...opening, quickReplies: [] }, ...storedMessages]
          : storedMessages;

      setSessionId(doc._id);
      setPreviewSessionState({
        activeFilters: doc.activeFilters || {},
        pendingQuestion: doc.pendingQuestion ?? null,
      });
      setMessages(nextMessages);
      if (typeof window !== 'undefined' && window.innerWidth < 640) {
        setShowHistory(false);
      }
    } catch {
      fetchBackendSessions();
    } finally {
      setLoadingSession(false);
    }
  };

  const handleDeleteSession = async (e, sess) => {
    e.stopPropagation();
    if (!sess?._id || loading || loadingSession) return;

    if (sess.isPreview) {
      setPreviewSessions((prev) => {
        const nextList = prev.filter((item) => item._id !== sess._id);
        writeLocalSessions(previewStorageKey, nextList);
        return nextList;
      });
    } else {
      setBackendSessions((prev) => prev.filter((item) => item._id !== sess._id));
      chatApi.deleteSession(sess._id).catch(() => {});
    }

    if (sess._id === sessionId) {
      startNewChat();
    }
  };

  const sendMessage = async (textOverride, meta = {}) => {
    const trimmed = String(textOverride ?? input).trim();
    if (!trimmed || loading || loadingSession) return;

    const historySnapshot = messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
      intent: m.intent,
    }));

    if (!textOverride) setInput('');
    setCustomOtherMode(null);
    setCustomOtherValue('');
    setCustomOtherError('');

    const displayUserText = trimmed === '__ANY_LOCATION__' ? 'All Locations' : trimmed;
    const userMessage = { role: 'user', content: displayUserText };
    const baseConversation = [...messages, userMessage];
    setMessages(baseConversation);
    setLoading(true);

    const isCandidateListPage = location.pathname.startsWith('/candidates') && !pageContext.candidateId;
    if (isCandidateListPage && meta?.source !== 'non_search') {
      workspace.startAiCandidateSearch(displayUserText);
    }

    const syncCandidateResults = (resData) => {
      if (resData?.intent === 'search_candidates') {
        const extractedFilters =
          resData.searchData?.filters ||
          resData.actions?.find((a) => a.type === 'APPLY_CANDIDATE_FILTERS')?.payload;
        if (extractedFilters) {
          workspace.applyAiCandidateSearch(extractedFilters, displayUserText);
          // If user triggered candidate search from another page, keep them informed via Apply Filters or stay responsive
          return;
        }
      }
      // Irrelevant, clarification, or non-search responses MUST NOT clear or modify existing filters!
      workspace.finishAiCandidateSearch();
    };

    try {
      if (isAuthenticated && workspace.backendConnected) {
        const activeBackendSessionId =
          sessionId && !String(sessionId).startsWith('preview-') ? sessionId : undefined;
        const res = await chatApi.sendMessage({
          sessionId: activeBackendSessionId,
          message: trimmed,
          meta,
          pageContext,
        });
        const data = res.data;
        if (data.sessionId) setSessionId(data.sessionId);
        if (data.mode) setCopilotMode(data.mode);
        if (data.activeFilters || data.pendingQuestion !== undefined) {
          setPreviewSessionState({
            activeFilters: data.activeFilters || {},
            pendingQuestion: data.pendingQuestion ?? null,
          });
        }
        const assistantMessage = {
          role: 'assistant',
          content: data.reply,
          intent: data.intent,
          actions: data.actions || [],
          citations: data.citations || [],
          quickReplies: data.quickReplies || [],
          totalMatches: data.searchData?.total,
        };
        setMessages([...baseConversation, assistantMessage]);
        syncCandidateResults(data);
        fetchBackendSessions();
      } else {
        const localRes = runPreviewCopilot({
          message: trimmed,
          meta,
          history: historySnapshot,
          sessionState: previewSessionState,
          pageContext,
          workspace: isAuthenticated ? workspace : null,
          user: isAuthenticated ? user : { name: 'Visitor', role: 'Guest' },
          permissions: isAuthenticated ? permissions : {},
        });
        setCopilotMode('preview');
        const nextState = localRes.nextSessionState || previewSessionState;
        if (localRes.nextSessionState) {
          setPreviewSessionState(localRes.nextSessionState);
        }
        const assistantMessage = {
          role: 'assistant',
          content: localRes.reply,
          intent: localRes.intent,
          actions: localRes.actions || [],
          citations: localRes.citations || [],
          quickReplies: localRes.quickReplies || [],
          totalMatches: localRes.searchData?.total,
          allCandidates: localRes.searchData?.candidates,
        };
        const fullConversation = [...baseConversation, assistantMessage];
        setMessages(fullConversation);
        savePreviewSession(fullConversation, nextState, displayUserText);
        syncCandidateResults(localRes);
      }
    } catch {
      const fallback = runPreviewCopilot({
        message: trimmed,
        meta,
        history: historySnapshot,
        sessionState: previewSessionState,
        pageContext,
        workspace: isAuthenticated ? workspace : null,
        user: isAuthenticated ? user : { name: 'Visitor', role: 'Guest' },
        permissions: isAuthenticated ? permissions : {},
      });
      const nextState = fallback.nextSessionState || previewSessionState;
      if (fallback.nextSessionState) {
        setPreviewSessionState(fallback.nextSessionState);
      }
      const assistantMessage = {
        role: 'assistant',
        content: fallback.reply,
        intent: fallback.intent,
        actions: fallback.actions || [],
        citations: fallback.citations || [],
        quickReplies: fallback.quickReplies || [],
        totalMatches: fallback.searchData?.total,
        allCandidates: fallback.searchData?.candidates,
      };
      const fullConversation = [...baseConversation, assistantMessage];
      setMessages(fullConversation);
      savePreviewSession(fullConversation, nextState, displayUserText);
      syncCandidateResults(fallback);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickReplyClick = (chip) => {
    if (loading) return;
    if (chip.kind === 'other_role') {
      setCustomOtherMode('role');
      setCustomOtherValue('');
      setCustomOtherError('');
      return;
    }
    if (chip.kind === 'other_location') {
      setCustomOtherMode('location');
      setCustomOtherValue('');
      setCustomOtherError('');
      return;
    }
    if (chip.kind === 'any_location') {
      sendMessage('__ANY_LOCATION__', { source: 'chip' });
      return;
    }
    sendMessage(chip.value, { source: 'chip' });
  };

  const handleCustomOtherSubmit = (e) => {
    e.preventDefault();
    if (!customOtherMode || loading) return;
    const validation =
      customOtherMode === 'role'
        ? validateCustomRoleInput(customOtherValue)
        : validateCustomLocationInput(customOtherValue);

    if (!validation.valid) {
      setCustomOtherError(validation.message.replace(/\*\*/g, ''));
      return;
    }

    const mode = customOtherMode;
    const val = validation.value;
    setCustomOtherError('');
    sendMessage(val, { otherType: mode, source: 'custom_other' });
  };

  const getLocalRemainingCandidates = (filters, topIds) => {
    const discoverable = (workspace?.candidates || []).filter(
      (c) => c.consent?.discoverableInLwd !== false
    );
    const uiFilters = normalizePayloadToUiFilters(filters || {});
    const matched = filterCandidatesList(
      discoverable,
      uiFilters,
      workspace?.isCandidateShortlisted || (() => false)
    );
    const ranked = rankCandidatesByRelevance(matched, filters || {});
    return ranked.filter((c) => !topIds.has(String(c._id || c.id)));
  };

  const openOtherCandidates = async (msg, meta) => {
    const topIds = new Set((msg.citations || []).map((c) => String(c.id)));
    const filters = meta.searchAction?.payload || {};
    const topCount = topIds.size;

    if (isAuthenticated && workspace.backendConnected) {
      const pageLimit = 20;
      const startOffset = topCount;
      setOtherCandidatesView({
        filters,
        searchAction: meta.searchAction,
        topIds: Array.from(topIds),
        topCount,
        totalMatches: meta.totalMatches,
        candidates: [],
        offset: startOffset,
        hasMore: false,
        loading: true,
        loadingMore: false,
        query: '',
      });
      try {
        const res = await candidateApi.list(
          buildCandidateApiParamsFromPayload(filters, 1, pageLimit, startOffset)
        );
        const data = res.data || {};
        const fetched = (data.candidates || []).map((c) => ({ ...c, id: c._id || c.id }));
        const remaining = fetched.filter((c) => !topIds.has(String(c.id)));
        const apiTotal = typeof data.total === 'number' ? data.total : meta.totalMatches;
        const nextOffset = startOffset + fetched.length;
        setOtherCandidatesView((prev) =>
          prev
            ? {
                ...prev,
                totalMatches: apiTotal,
                candidates: remaining,
                offset: nextOffset,
                hasMore: fetched.length > 0 && nextOffset < apiTotal,
                loading: false,
              }
            : null
        );
        return;
      } catch {
        const fallbackList = getLocalRemainingCandidates(filters, topIds);
        setOtherCandidatesView((prev) =>
          prev
            ? {
                ...prev,
                candidates: fallbackList,
                hasMore: false,
                loading: false,
              }
            : null
        );
        return;
      }
    }

    if (Array.isArray(msg.allCandidates) && msg.allCandidates.length > 0) {
      const remaining = msg.allCandidates.filter((c) => !topIds.has(String(c._id || c.id)));
      setOtherCandidatesView({
        filters,
        searchAction: meta.searchAction,
        topIds: Array.from(topIds),
        topCount,
        totalMatches: Math.max(Number(meta.totalMatches) || 0, remaining.length + topCount),
        candidates: remaining,
        offset: remaining.length + topCount,
        hasMore: false,
        loading: false,
        loadingMore: false,
        query: '',
      });
      return;
    }

    const localRemaining = getLocalRemainingCandidates(filters, topIds);
    setOtherCandidatesView({
      filters,
      searchAction: meta.searchAction,
      topIds: Array.from(topIds),
      topCount,
      totalMatches: Math.max(Number(meta.totalMatches) || 0, localRemaining.length + topCount),
      candidates: localRemaining,
      offset: localRemaining.length + topCount,
      hasMore: false,
      loading: false,
      loadingMore: false,
      query: '',
    });
  };

  const loadMoreOtherCandidates = async () => {
    if (!otherCandidatesView || otherCandidatesView.loadingMore || !otherCandidatesView.hasMore) return;
    const pageLimit = 20;
    const currentOffset = otherCandidatesView.offset ?? otherCandidatesView.topCount + otherCandidatesView.candidates.length;
    const topIdSet = new Set(otherCandidatesView.topIds || []);
    setOtherCandidatesView((prev) => (prev ? { ...prev, loadingMore: true } : null));
    try {
      const res = await candidateApi.list(
        buildCandidateApiParamsFromPayload(otherCandidatesView.filters, 1, pageLimit, currentOffset)
      );
      const data = res.data || {};
      const fetched = (data.candidates || []).map((c) => ({ ...c, id: c._id || c.id }));
      const apiTotal = typeof data.total === 'number' ? data.total : otherCandidatesView.totalMatches;
      const nextOffset = currentOffset + fetched.length;
      setOtherCandidatesView((prev) => {
        if (!prev) return null;
        const existingIds = new Set(prev.candidates.map((c) => String(c.id)));
        const additions = fetched.filter(
          (c) => !topIdSet.has(String(c.id)) && !existingIds.has(String(c.id))
        );
        return {
          ...prev,
          totalMatches: apiTotal,
          candidates: [...prev.candidates, ...additions],
          offset: nextOffset,
          hasMore: fetched.length > 0 && nextOffset < apiTotal,
          loadingMore: false,
        };
      });
    } catch {
      setOtherCandidatesView((prev) => (prev ? { ...prev, loadingMore: false } : null));
    }
  };

  if (!open) {
    if (!isAuthenticated) {
      return (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMinimized(false);
          }}
          className="fixed bottom-4 right-4 z-50 px-3.5 py-2.5 rounded-full border shadow-lg flex items-center gap-2 text-xs font-bold cursor-pointer transition hover:opacity-95"
          style={{
            backgroundColor: 'var(--lwd-primary)',
            color: '#ffffff',
            borderColor: 'transparent',
          }}
        >
          <Sparkles className="w-4 h-4" />
          Job360 AI Help
        </button>
      );
    }
    return null;
  }

  if (minimized) {
    return (
      <div
        role="region"
        aria-label="LWD TalentMate minimized"
        className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-50 rounded-2xl border px-3 py-2 flex items-center gap-2.5 shadow-lg"
        style={{
          backgroundColor: 'var(--lwd-surface)',
          borderColor: 'var(--lwd-border-strong)',
          boxShadow: 'var(--lwd-shadow-hover)',
        }}
      >
        <button
          type="button"
          onClick={() => setMinimized(false)}
          title="Restore LWD TalentMate"
          className="flex items-center gap-2 text-left cursor-pointer hover:opacity-90"
        >
          <span
            className="w-7 h-7 rounded-xl flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: 'var(--lwd-primary)' }}
          >
            <Bot className="w-4 h-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-xs font-bold leading-tight" style={{ color: 'var(--lwd-text)' }}>
              LWD TalentMate
            </span>
            <span className="block text-[10px] leading-tight" style={{ color: 'var(--lwd-text-muted)' }}>
              {loading ? 'Responding...' : 'Click to expand'}
            </span>
          </span>
        </button>

        <div className="flex items-center gap-0.5 pl-1 border-l" style={{ borderColor: 'var(--lwd-border)' }}>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            title="Restore LWD TalentMate"
            aria-label="Restore LWD TalentMate"
            className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--lwd-text-muted)' }}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setMinimized(false);
              setOpen(false);
            }}
            title="Close LWD TalentMate"
            aria-label="Close LWD TalentMate"
            className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--lwd-text-muted)' }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <aside
      aria-label="LWD TalentMate"
      className={`fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-50 ${
        showHistory
          ? 'w-[min(680px,calc(100vw-1.5rem))]'
          : 'w-[min(430px,calc(100vw-1.5rem))]'
      } h-[min(600px,calc(100vh-2rem))] rounded-2xl border flex flex-col overflow-hidden transition-[width] duration-200`}
      style={{
        backgroundColor: 'var(--lwd-surface)',
        borderColor: 'var(--lwd-border-strong)',
        boxShadow: 'var(--lwd-shadow-hover)',
      }}
    >
      {/* Header */}
      <div
        className="px-3.5 py-3 border-b flex items-center justify-between gap-2 shrink-0"
        style={{
          backgroundColor: 'var(--lwd-surface-muted)',
          borderColor: 'var(--lwd-border)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            title={showHistory ? 'Hide previous chats' : 'Show previous chats'}
            aria-label={showHistory ? 'Hide previous chats' : 'Show previous chats'}
            className="p-1.5 rounded-lg border hover:opacity-85 cursor-pointer shrink-0"
            style={{
              borderColor: 'var(--lwd-border)',
              backgroundColor: showHistory ? 'var(--lwd-accent-soft)' : 'var(--lwd-surface)',
              color: showHistory ? 'var(--lwd-accent-text)' : 'var(--lwd-text-muted)',
            }}
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: 'var(--lwd-primary)' }}
          >
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-bold truncate" style={{ color: 'var(--lwd-text)' }}>
                LWD TalentMate
              </h2>
              <span
                className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold uppercase"
                style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
              >
                {copilotMode}
              </span>
            </div>
            <p className="text-[11px] flex items-center gap-1 truncate" style={{ color: 'var(--lwd-text-muted)' }}>
              <ShieldCheck className="w-3 h-3 shrink-0" style={{ color: 'var(--lwd-success)' }} />
              {isAuthenticated
                ? `Consent & RBAC protected (${user?.role || 'Recruiter'})`
                : 'Job360 & LWD Platform Assistant'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={startNewChat}
            title="New conversation"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold hover:opacity-85 cursor-pointer"
            style={{
              borderColor: 'var(--lwd-border)',
              backgroundColor: 'var(--lwd-surface)',
              color: 'var(--lwd-text)',
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New</span>
          </button>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            title="Minimize LWD TalentMate"
            aria-label="Minimize LWD TalentMate"
            className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--lwd-text-muted)' }}
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setMinimized(false);
              setOpen(false);
            }}
            title="Close LWD TalentMate"
            aria-label="Close LWD TalentMate"
            className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--lwd-text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body: Left Previous Chats Sidebar + Right Active Conversation */}
      <div className="flex flex-1 min-h-0 relative">
        {showHistory && (
          <>
            <div
              className="sm:hidden absolute inset-0 z-10 bg-black/30"
              onClick={() => setShowHistory(false)}
              aria-hidden="true"
            />
            <div
              aria-label="Previous chats"
              className="absolute inset-y-0 left-0 z-20 sm:static sm:z-auto w-56 shrink-0 border-r flex flex-col min-h-0 shadow-xl sm:shadow-none"
              style={{
                backgroundColor: 'var(--lwd-surface-muted)',
                borderColor: 'var(--lwd-border)',
              }}
            >
              <div
                className="p-2.5 border-b space-y-2 shrink-0"
                style={{ borderColor: 'var(--lwd-border)' }}
              >
                <button
                  type="button"
                  onClick={startNewChat}
                  className="w-full py-1.5 px-2.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: 'var(--lwd-primary)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Chat</span>
                </button>
                <p
                  className="text-[10px] font-bold uppercase tracking-wider px-1"
                  style={{ color: 'var(--lwd-text-muted)' }}
                >
                  Previous Chats
                </p>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {displayedSessions.length === 0 ? (
                  <div
                    className="px-2 py-4 text-center text-[11px] leading-relaxed"
                    style={{ color: 'var(--lwd-text-muted)' }}
                  >
                    No previous chats yet. Start a conversation to save it here.
                  </div>
                ) : (
                  displayedSessions.map((sess) => {
                    const isActive = sess._id === sessionId;
                    return (
                      <div
                        key={sess._id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSelectSession(sess)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectSession(sess);
                          }
                        }}
                        className="group w-full text-left px-2.5 py-2 rounded-xl border cursor-pointer transition flex items-start justify-between gap-1.5"
                        style={{
                          backgroundColor: isActive ? 'var(--lwd-accent-soft)' : 'transparent',
                          borderColor: isActive ? 'var(--lwd-border-strong)' : 'transparent',
                          color: isActive ? 'var(--lwd-accent-text)' : 'var(--lwd-text)',
                        }}
                      >
                        <div className="flex items-start gap-2 min-w-0 flex-1">
                          <MessageSquare
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            style={{
                              color: isActive ? 'var(--lwd-accent-text)' : 'var(--lwd-text-muted)',
                            }}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold truncate">
                              {sess.title || 'LWD TalentMate'}
                            </p>
                            <p
                              className="text-[10px] truncate"
                              style={{ color: 'var(--lwd-text-muted)' }}
                            >
                              {formatSessionTimestamp(sess.updatedAt || sess.createdAt)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteSession(e, sess)}
                          title="Delete chat"
                          aria-label={`Delete chat ${sess.title || 'session'}`}
                          className="p-1 rounded-md opacity-70 sm:opacity-0 sm:group-hover:opacity-100 hover:opacity-100 cursor-pointer shrink-0"
                          style={{ color: 'var(--lwd-text-muted)' }}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </>
        )}

        {/* Right Pane: Active Conversation or Other Remaining Candidates */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {otherCandidatesView ? (
            <div className="flex-1 flex flex-col min-h-0">
              <div
                className="px-3.5 py-2.5 border-b flex items-center justify-between gap-2 shrink-0"
                style={{
                  backgroundColor: 'var(--lwd-surface-muted)',
                  borderColor: 'var(--lwd-border)',
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setOtherCandidatesView(null)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold hover:opacity-85 cursor-pointer shrink-0"
                    style={{
                      borderColor: 'var(--lwd-border)',
                      backgroundColor: 'var(--lwd-surface)',
                      color: 'var(--lwd-text)',
                    }}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate" style={{ color: 'var(--lwd-text)' }}>
                      More Matching Candidates
                    </p>
                    <p className="text-[10px] truncate" style={{ color: 'var(--lwd-text-muted)' }}>
                      Remaining {Math.max(0, otherCandidatesView.totalMatches - otherCandidatesView.topCount)} of{' '}
                      {otherCandidatesView.totalMatches} matches (after top {otherCandidatesView.topCount})
                    </p>
                  </div>
                </div>
                {otherCandidatesView.searchAction && (
                  <button
                    type="button"
                    onClick={() => {
                      handleAction(otherCandidatesView.searchAction);
                      setOtherCandidatesView(null);
                    }}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-full cursor-pointer hover:opacity-90 shrink-0"
                    style={{ backgroundColor: 'var(--lwd-primary)', color: '#ffffff' }}
                  >
                    Open in List
                  </button>
                )}
              </div>

              <div className="px-3.5 py-2 border-b shrink-0" style={{ borderColor: 'var(--lwd-border)' }}>
                <div
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border"
                  style={{ backgroundColor: 'var(--lwd-bg)', borderColor: 'var(--lwd-border)' }}
                >
                  <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-text-muted)' }} />
                  <input
                    type="text"
                    value={otherCandidatesView.query}
                    onChange={(e) =>
                      setOtherCandidatesView((prev) =>
                        prev ? { ...prev, query: e.target.value } : null
                      )
                    }
                    placeholder="Filter remaining candidates by name, role, skill, location..."
                    className="w-full text-xs bg-transparent outline-none"
                    style={{ color: 'var(--lwd-text)' }}
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {otherCandidatesView.loading ? (
                  <div className="text-xs py-8 text-center" style={{ color: 'var(--lwd-text-muted)' }}>
                    Loading remaining candidates...
                  </div>
                ) : (
                  (() => {
                    const q = otherCandidatesView.query.trim().toLowerCase();
                    const visible = q
                      ? otherCandidatesView.candidates.filter((c) => {
                          const hay = [
                            c.name,
                            c.designation,
                            c.location,
                            ...(Array.isArray(c.skills) ? c.skills : []),
                          ]
                            .filter(Boolean)
                            .join(' ')
                            .toLowerCase();
                          return hay.includes(q);
                        })
                      : otherCandidatesView.candidates;

                    if (visible.length === 0) {
                      return (
                        <div className="text-xs py-8 text-center" style={{ color: 'var(--lwd-text-muted)' }}>
                          No remaining candidates match your filter.
                        </div>
                      );
                    }

                    return (
                      <>
                        {visible.map((cand) => {
                          const cid = cand.id || cand._id;
                          return (
                            <button
                              key={cid}
                              type="button"
                              onClick={() => {
                                navigate(`/candidates/${cid}`);
                                setMinimized(false);
                                setOpen(false);
                              }}
                              className="w-full text-left p-2.5 rounded-xl border hover:opacity-90 cursor-pointer transition flex items-start justify-between gap-2"
                              style={{
                                backgroundColor: 'var(--lwd-surface-muted)',
                                borderColor: 'var(--lwd-border)',
                              }}
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-bold truncate" style={{ color: 'var(--lwd-text)' }}>
                                    {cand.name}
                                  </span>
                                  {cand.matchScore ? (
                                    <span
                                      className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                                      style={{
                                        backgroundColor: 'var(--lwd-accent-soft)',
                                        color: 'var(--lwd-accent-text)',
                                      }}
                                    >
                                      {cand.matchScore}% Match
                                    </span>
                                  ) : null}
                                </div>
                                <p className="text-[11px] truncate" style={{ color: 'var(--lwd-text-secondary)' }}>
                                  {cand.designation}
                                </p>
                                <p className="text-[10px] truncate" style={{ color: 'var(--lwd-text-muted)' }}>
                                  {cand.experienceYears ?? 0} yrs • {cand.location || 'Location N/A'} •{' '}
                                  {cand.noticePeriodDays === 0
                                    ? 'Immediate'
                                    : `${cand.noticePeriodDays}d notice`}
                                </p>
                                {Array.isArray(cand.skills) && cand.skills.length > 0 && (
                                  <div className="flex flex-wrap gap-1 pt-0.5">
                                    {cand.skills.slice(0, 4).map((sk, sIdx) => (
                                      <span
                                        key={sIdx}
                                        className="text-[10px] px-1.5 py-0.5 rounded-md border"
                                        style={{
                                          backgroundColor: 'var(--lwd-surface)',
                                          borderColor: 'var(--lwd-border)',
                                          color: 'var(--lwd-text-muted)',
                                        }}
                                      >
                                        {sk}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <ArrowUpRight
                                className="w-3.5 h-3.5 shrink-0 mt-0.5"
                                style={{ color: 'var(--lwd-accent-text)' }}
                              />
                            </button>
                          );
                        })}

                        {otherCandidatesView.hasMore && (
                          <button
                            type="button"
                            onClick={loadMoreOtherCandidates}
                            disabled={otherCandidatesView.loadingMore}
                            className="w-full py-2 rounded-xl border text-xs font-semibold cursor-pointer hover:opacity-85 disabled:opacity-50"
                            style={{
                              backgroundColor: 'var(--lwd-surface)',
                              borderColor: 'var(--lwd-border-strong)',
                              color: 'var(--lwd-accent-text)',
                            }}
                          >
                            {otherCandidatesView.loadingMore
                              ? 'Loading more candidates...'
                              : 'Load more remaining candidates'}
                          </button>
                        )}
                      </>
                    );
                  })()
                )}
              </div>
            </div>
          ) : (
            <>
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {loadingSession ? (
              <div
                className="text-xs py-6 text-center"
                style={{ color: 'var(--lwd-text-muted)' }}
              >
                Loading conversation...
              </div>
            ) : (
              messages.map((msg, idx) => {
          const isLatestAssistant = idx === messages.length - 1 && msg.role === 'assistant';
          return (
            <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className="max-w-[88%] rounded-2xl px-3.5 py-2.5 border"
                style={
                  msg.role === 'user'
                    ? {
                        backgroundColor: 'var(--lwd-primary)',
                        color: '#ffffff',
                        borderColor: 'transparent',
                      }
                    : {
                        backgroundColor: 'var(--lwd-surface-muted)',
                        color: 'var(--lwd-text)',
                        borderColor: 'var(--lwd-border)',
                      }
                }
              >
                <FormattedText text={msg.content} />
              </div>

              {/* Quick-reply suggestion chips (Q1 Role / Q2 Location / Other) */}
              {isLatestAssistant && msg.quickReplies?.length > 0 && !loading && (
                <div className="mt-2 flex flex-wrap gap-1.5 max-w-[95%]">
                  {msg.quickReplies.map((chip, qIdx) => (
                    <button
                      key={`qr-${qIdx}`}
                      type="button"
                      onClick={() => handleQuickReplyClick(chip)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border cursor-pointer transition hover:opacity-90"
                      style={{
                        backgroundColor:
                          chip.kind === 'other_role' || chip.kind === 'other_location'
                            ? 'var(--lwd-surface)'
                            : 'var(--lwd-accent-soft)',
                        color: 'var(--lwd-accent-text)',
                        borderColor: 'var(--lwd-border-strong)',
                      }}
                    >
                      {chip.kind === 'location' && <MapPin className="w-3 h-3" />}
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Action buttons & candidate citations */}
              {(() => {
                const searchMeta = getMessageSearchMeta(msg);
                const hasActionsOrCitations =
                  msg.actions?.length > 0 || msg.citations?.length > 0 || searchMeta.remainingCount > 0;
                if (!hasActionsOrCitations) return null;
                return (
                <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[92%]">
                  {msg.actions?.map((act, aIdx) => (
                    <button
                      key={`act-${aIdx}`}
                      type="button"
                      onClick={() => handleAction(act)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full cursor-pointer transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--lwd-primary)',
                        color: '#ffffff',
                      }}
                    >
                      {act.type === 'DRAFT_JOB' ? (
                        <Briefcase className="w-3 h-3" />
                      ) : act.type === 'NAVIGATE' ? (
                        <Compass className="w-3 h-3" />
                      ) : (
                        <SlidersHorizontal className="w-3 h-3" />
                      )}
                      {act.label}
                    </button>
                  ))}
                  {msg.citations?.map((cit, cIdx) => (
                    <button
                      key={`cit-${cIdx}`}
                      type="button"
                      onClick={() => {
                        navigate(`/candidates/${cit.id}`);
                        setMinimized(false);
                        setOpen(false);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full border cursor-pointer hover:opacity-85"
                      style={{
                        backgroundColor: 'var(--lwd-surface)',
                        color: 'var(--lwd-accent-text)',
                        borderColor: 'var(--lwd-border-strong)',
                      }}
                    >
                      <span>{cit.label}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  ))}
                  {searchMeta.remainingCount > 0 && (
                    <button
                      key="view-more-candidates"
                      type="button"
                      onClick={() => openOtherCandidates(msg, searchMeta)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border cursor-pointer hover:opacity-85"
                      style={{
                        backgroundColor: 'var(--lwd-accent-soft)',
                        color: 'var(--lwd-accent-text)',
                        borderColor: 'var(--lwd-border-strong)',
                      }}
                    >
                      <Users className="w-3 h-3" />
                      <span>View More ({searchMeta.remainingCount} more)</span>
                    </button>
                  )}
                </div>
                );
              })()}
            </div>
              );
            })
            )}

        {/* Inline Custom "Other" Input Card */}
        {customOtherMode && !loading && (
          <form
            onSubmit={handleCustomOtherSubmit}
            className="rounded-2xl p-3 border space-y-2"
            style={{
              backgroundColor: 'var(--lwd-surface-muted)',
              borderColor: 'var(--lwd-primary)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-bold" style={{ color: 'var(--lwd-text)' }}>
                {customOtherMode === 'role'
                  ? 'Enter custom job role or skill:'
                  : 'Enter preferred custom location:'}
              </label>
              <button
                type="button"
                onClick={() => {
                  setCustomOtherMode(null);
                  setCustomOtherError('');
                }}
                className="text-[11px] font-semibold hover:underline cursor-pointer"
                style={{ color: 'var(--lwd-text-muted)' }}
              >
                Cancel
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                value={customOtherValue}
                onChange={(e) => {
                  setCustomOtherValue(e.target.value);
                  if (customOtherError) setCustomOtherError('');
                }}
                placeholder={
                  customOtherMode === 'role'
                    ? 'e.g. DevOps Engineer, Data Analyst, Golang'
                    : 'e.g. Noida, Kolkata, Kochi, Gurugram'
                }
                maxLength={60}
                className="flex-1 text-xs px-2.5 py-1.5 rounded-xl border outline-none"
                style={{
                  backgroundColor: 'var(--lwd-bg)',
                  color: 'var(--lwd-text)',
                  borderColor: customOtherError ? 'var(--lwd-danger)' : 'var(--lwd-border)',
                }}
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--lwd-primary)' }}
              >
                Apply
              </button>
            </div>
            {customOtherError && (
              <p className="text-[11px] font-medium" style={{ color: 'var(--lwd-danger)' }}>
                {customOtherError}
              </p>
            )}
          </form>
        )}

        {loading && (
          <div className="flex items-start">
            <div
              className="rounded-2xl px-3.5 py-2.5 text-xs border flex items-center gap-2"
              style={{
                backgroundColor: 'var(--lwd-surface-muted)',
                color: 'var(--lwd-text-muted)',
                borderColor: 'var(--lwd-border)',
              }}
            >
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" style={{ animationDelay: '300ms' }} />
              </span>
              <span>Thinking...</span>
            </div>
          </div>
        )}
      </div>

      {/* Suggested Prompts */}
      <div
        className="px-3 py-2 border-t flex gap-1.5 overflow-x-auto"
        style={{ borderColor: 'var(--lwd-border)', backgroundColor: 'var(--lwd-surface)' }}
      >
        {suggestedPrompts.map((prompt, i) => (
          <button
            key={i}
            type="button"
            onClick={() => sendMessage(prompt)}
            className="shrink-0 text-[11px] px-2.5 py-1 rounded-full border cursor-pointer hover:opacity-85"
            style={{
              backgroundColor: 'var(--lwd-accent-soft)',
              color: 'var(--lwd-accent-text)',
              borderColor: 'var(--lwd-border)',
            }}
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-3 border-t flex items-center gap-2"
        style={{ borderColor: 'var(--lwd-border)', backgroundColor: 'var(--lwd-surface)' }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask LWD TalentMate (skills, notice period, pipeline, JD)..."
          maxLength={1500}
          className="flex-1 text-xs px-3 py-2 rounded-xl border outline-none"
          style={{
            backgroundColor: 'var(--lwd-bg)',
            color: 'var(--lwd-text)',
            borderColor: 'var(--lwd-border)',
          }}
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="p-2 rounded-xl text-white disabled:opacity-40 cursor-pointer"
          style={{ backgroundColor: 'var(--lwd-primary)' }}
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
