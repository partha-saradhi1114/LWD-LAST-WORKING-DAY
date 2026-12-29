import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  PREVIEW_APPLICATIONS,
  PREVIEW_CANDIDATES,
  PREVIEW_COMPANY,
  PREVIEW_CONTACTS,
  PREVIEW_JOBS,
  PREVIEW_SHORTLIST_FOLDERS,
  PREVIEW_SHORTLISTS,
  PREVIEW_SYNC_LOGS,
  PREVIEW_TRANSACTIONS,
  PREVIEW_USERS,
  SUBSCRIPTION_PLANS,
} from '../data/previewData';
import {
  applicationApi,
  candidateApi,
  companyApi,
  contactApi,
  job360Api,
  jobApi,
  notificationApi,
  plansApi,
  shortlistApi,
} from '../services/api';
import { computeCandidateMatch } from '../utils/candidateMatchScore';
import { useAuth } from './AuthContext';

const WorkspaceContext = createContext(null);

function normalizeCandidate(c) {
  return {
    ...c,
    id: c._id || c.id,
    lastSyncedAt: c.lastSyncedAt || c.updatedAt || new Date().toISOString(),
  };
}

function normalizeJob(j, applicationsList = []) {
  const id = j._id || j.id;
  const appCount = applicationsList.filter((a) => (a.jobId?._id || a.jobId) === id).length;
  return {
    ...j,
    id,
    applicantsCount: j.applicantsCount ?? appCount,
    shortlistedCount: j.shortlistedCount ?? 0,
    postedAt: j.postedAt || (j.createdAt ? String(j.createdAt).slice(0, 10) : ''),
  };
}

function normalizeFolder(f) {
  return { ...f, id: f._id || f.id };
}

function normalizeShortlist(s, folders = []) {
  const candidateId = typeof s.candidateId === 'object' ? s.candidateId?._id || s.candidateId?.id : s.candidateId;
  let folderId = s.folderId;
  if (!folderId && s.folderName && folders.length > 0) {
    const matched = folders.find((f) => f.name === s.folderName);
    folderId = matched?.id;
  }
  return {
    ...s,
    id: s._id || s.id,
    candidateId,
    folderId: folderId || folders[0]?.id || '',
    addedBy: typeof s.addedBy === 'object' ? s.addedBy?.name || 'Recruiter' : s.addedBy || 'Recruiter',
    addedAt: s.addedAt || (s.createdAt ? String(s.createdAt).slice(0, 10) : ''),
  };
}

function normalizeApplication(a) {
  return {
    ...a,
    id: a._id || a.id,
    candidateId: typeof a.candidateId === 'object' ? a.candidateId?._id || a.candidateId?.id : a.candidateId,
    jobId: typeof a.jobId === 'object' ? a.jobId?._id || a.jobId?.id : a.jobId,
    appliedAt: a.appliedAt || (a.createdAt ? String(a.createdAt).slice(0, 10) : ''),
  };
}

function normalizeContact(c) {
  const populatedCand = typeof c.candidateId === 'object' && c.candidateId !== null ? c.candidateId : null;
  const candidateId = populatedCand ? populatedCand._id || populatedCand.id : c.candidateId;
  const populatedActor = typeof c.unlockedBy === 'object' && c.unlockedBy !== null ? c.unlockedBy : null;
  const actorName = populatedActor?.name
    || (typeof c.unlockedBy === 'string' && !/^[a-f0-9]{24}$/i.test(c.unlockedBy) ? c.unlockedBy : '');

  return {
    ...c,
    id: c._id || c.id,
    candidateId,
    lastNote: c.lastNote || '',
    unlockedBy: actorName || 'Team Member',
    unlockedAt:
      c.unlockedAt || (c.createdAt ? String(c.createdAt).replace('T', ' ').slice(0, 16) : ''),
    candidateSnapshot: populatedCand
      ? {
          id: candidateId,
          name: populatedCand.name || 'Candidate',
          initials:
            populatedCand.initials ||
            String(populatedCand.name || 'CN')
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0])
              .join('')
              .toUpperCase(),
          avatarColor: populatedCand.avatarColor || '#7c3aed',
          designation: populatedCand.designation || 'Candidate',
          job360CandidateId: populatedCand.job360CandidateId || c.job360CandidateId || '',
          unlockedEmail: populatedCand.contactEmail || '',
          unlockedPhone: populatedCand.contactPhone || '',
        }
      : c.candidateSnapshot || null,
  };
}

function normalizeTransaction(t) {
  return {
    ...t,
    id: t._id ? `TXN-${String(t._id).slice(-4).toUpperCase()}` : t.id,
    date: t.date || (t.createdAt ? String(t.createdAt).slice(0, 10) : ''),
    amount: t.amount || t.amountDisplay || 'Included in Plan',
  };
}

function normalizeSyncLog(l) {
  return {
    ...l,
    id: l._id || l.id,
    timestamp: l.timestamp || (l.createdAt ? String(l.createdAt).replace('T', ' ').slice(0, 19) : ''),
    errors: l.errors ?? l.errorCount ?? 0,
  };
}

export function WorkspaceProvider({ children }) {
  const { user, permissions, isAuthenticated } = useAuth();

  const [backendConnected, setBackendConnected] = useState(false);
  const [candidates, setCandidates] = useState(PREVIEW_CANDIDATES);
  const [company, setCompany] = useState(PREVIEW_COMPANY);
  const [jobs, setJobs] = useState(PREVIEW_JOBS);
  const [shortlistFolders, setShortlistFolders] = useState(PREVIEW_SHORTLIST_FOLDERS);
  const [shortlists, setShortlists] = useState(PREVIEW_SHORTLISTS);
  const [applications, setApplications] = useState(PREVIEW_APPLICATIONS);
  const [contacts, setContacts] = useState(PREVIEW_CONTACTS);
  const [teamUsers, setTeamUsers] = useState(PREVIEW_USERS);
  const [loginActivity, setLoginActivity] = useState(null);

  const [currentPlanId, setCurrentPlanId] = useState('growth');
  const [credits, setCredits] = useState(248);
  const [transactions, setTransactions] = useState(PREVIEW_TRANSACTIONS);
  const [profileViewsCount, setProfileViewsCount] = useState(312);

  const [job360Config, setJob360Config] = useState({
    connected: false,
    mode: 'Sandbox Adapter (Preview)',
    apiBaseUrl: 'https://api.job360.example/v1',
    webhookUrl: 'http://localhost:5000/api/integrations/job360/webhook',
    syncFrequency: 'Every 15 Minutes',
    enforceConsent: true,
    lastSyncAt: '2026-12-12 08:25:00',
  });
  const [syncLogs, setSyncLogs] = useState(PREVIEW_SYNC_LOGS);

  const [notifications, setNotifications] = useState([
    {
      id: 'ntf-1',
      title: 'Job360 Sandbox Sync Completed',
      detail: '8 consented candidate profiles verified (1 skipped per consent settings).',
      time: '12m ago',
      unread: true,
    },
  ]);

  const [toast, setToast] = useState(null);
  const unlockingIdsRef = useRef(new Set());

  const notify = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3400 ? null : prev));
    }, 3500);
  }, []);

  const hydrateWorkspace = useCallback(async () => {
    const token = localStorage.getItem('lwd_token');
    if (!token || !isAuthenticated) {
      setBackendConnected(false);
      return;
    }

    try {
      const [
        candRes,
        compRes,
        usersRes,
        jobsRes,
        foldersRes,
        shortlistsRes,
        appsRes,
        contactsRes,
        plansRes,
        notifRes,
        j360StatusRes,
        j360LogsRes,
      ] = await Promise.allSettled([
        candidateApi.list({ limit: 100 }),
        companyApi.get(),
        companyApi.users(),
        jobApi.list(),
        shortlistApi.folders(),
        shortlistApi.list(),
        applicationApi.list(),
        contactApi.list(),
        plansApi.overview(),
        notificationApi.list(),
        job360Api.status(),
        job360Api.syncLogs(),
      ]);

      if (candRes.status === 'fulfilled') {
        setBackendConnected(true);
        setCandidates((candRes.value.data?.candidates || []).map(normalizeCandidate));
      } else {
        setBackendConnected(false);
        return;
      }

      if (compRes.status === 'fulfilled' && compRes.value.data?.company) {
        const comp = compRes.value.data.company;
        setCompany({ ...comp, id: comp._id || comp.id });
      }
      if (usersRes.status === 'fulfilled') {
        setTeamUsers(
          (usersRes.value.data?.users || []).map((u) => ({
            ...u,
            id: u._id || u.id,
            lastLogin: u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never',
            loginCount: Number(u.loginCount || (u.lastLoginAt ? 1 : 0)),
          }))
        );
        if (usersRes.value.data?.loginActivity) {
          setLoginActivity(usersRes.value.data.loginActivity);
        }
      }

      const rawApps = appsRes.status === 'fulfilled' ? appsRes.value.data?.applications || [] : [];
      if (appsRes.status === 'fulfilled') {
        setApplications(rawApps.map(normalizeApplication));
      }
      if (jobsRes.status === 'fulfilled') {
        setJobs((jobsRes.value.data?.jobs || []).map((j) => normalizeJob(j, rawApps)));
      }

      const normFolders =
        foldersRes.status === 'fulfilled'
          ? (foldersRes.value.data?.folders || []).map(normalizeFolder)
          : [];
      if (foldersRes.status === 'fulfilled') {
        setShortlistFolders(normFolders);
      }
      if (shortlistsRes.status === 'fulfilled') {
        setShortlists((shortlistsRes.value.data?.shortlists || []).map((s) => normalizeShortlist(s, normFolders)));
      }

      if (contactsRes.status === 'fulfilled') {
        setContacts((contactsRes.value.data?.contacts || []).map(normalizeContact));
      }
      if (plansRes.status === 'fulfilled') {
        const { subscription, transactions: txns } = plansRes.value.data || {};
        if (subscription) {
          setCurrentPlanId(subscription.planId || 'growth');
          setCredits(subscription.creditsBalance ?? 0);
        }
        if (txns) setTransactions(txns.map(normalizeTransaction));
      }
      if (notifRes.status === 'fulfilled') {
        setNotifications(
          (notifRes.value.data?.notifications || []).map((n) => ({
            ...n,
            id: n._id || n.id,
            time: n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent',
          }))
        );
      }
      if (j360StatusRes.status === 'fulfilled') {
        const st = j360StatusRes.value.data;
        setJob360Config((prev) => ({
          ...prev,
          connected: Boolean(st.connected),
          mode: st.connected ? 'Live REST API' : 'Sandbox Adapter (MongoDB)',
          apiBaseUrl: st.apiBaseUrl || prev.apiBaseUrl,
          webhookUrl: st.webhookUrl || prev.webhookUrl,
          syncFrequency: st.syncFrequency || prev.syncFrequency,
          enforceConsent: st.enforceConsent ?? prev.enforceConsent,
          lastSyncAt: st.lastSyncAt ? String(st.lastSyncAt).replace('T', ' ').slice(0, 19) : prev.lastSyncAt,
        }));
      }
      if (j360LogsRes.status === 'fulfilled') {
        setSyncLogs((j360LogsRes.value.data?.logs || []).map(normalizeSyncLog));
      }
    } catch {
      setBackendConnected(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    hydrateWorkspace();
  }, [hydrateWorkspace, user?.id, user?.mode]);

  const isCandidateShortlisted = (candidateId) =>
    shortlists.some((s) => s.candidateId === candidateId);

  const isContactUnlocked = (candidateId) =>
    contacts.some((c) => String(c.candidateId) === String(candidateId)) ||
    (backendConnected &&
      candidates.some(
        (c) =>
          String(c.id) === String(candidateId) &&
          (Boolean(c.unlockedEmail) || Boolean(c.unlockedPhone))
      ));

  const toggleShortlist = async (candidateId, folderId = shortlistFolders[0]?.id || '', note = '') => {
    if (!permissions.manageShortlists) {
      notify('Your current role does not have permission to modify shortlists.', 'error');
      return false;
    }
    const candidate = candidates.find((c) => c.id === candidateId);
    const defaultNote =
      note || `Shortlisted from LWD Candidate Database — ${candidate?.availability || 'Job360'}.`;

    if (backendConnected) {
      try {
        const res = await shortlistApi.toggle({ candidateId, folderId, note: defaultNote });
        if (res.data?.shortlisted) {
          const normalized = normalizeShortlist(res.data.shortlist, shortlistFolders);
          setShortlists((prev) => [normalized, ...prev]);
          notify(`Shortlisted ${candidate?.name || 'candidate'} in MongoDB.`);
          return true;
        }
        setShortlists((prev) => prev.filter((s) => s.candidateId !== candidateId));
        notify('Removed candidate from shortlist.', 'info');
        return false;
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to update shortlist.', 'error');
        return false;
      }
    }

    const existing = shortlists.find((s) => s.candidateId === candidateId);
    if (existing) {
      setShortlists((prev) => prev.filter((s) => s.candidateId !== candidateId));
      notify('Removed candidate from shortlist.', 'info');
      return false;
    }
    const entry = {
      id: `sl-${Date.now()}`,
      candidateId,
      folderId: folderId || shortlistFolders[0]?.id || 'fld-1',
      status: 'Saved',
      note: defaultNote,
      addedBy: user?.name || 'Recruiter',
      addedAt: new Date().toISOString().slice(0, 10),
    };
    setShortlists((prev) => [entry, ...prev]);
    notify(`Shortlisted ${candidate?.name || 'candidate'} successfully.`);
    return true;
  };

  const updateShortlistEntry = async (shortlistId, updates) => {
    if (backendConnected) {
      try {
        const res = await shortlistApi.updateNote(shortlistId, updates);
        const normalized = normalizeShortlist(res.data.shortlist, shortlistFolders);
        setShortlists((prev) => prev.map((s) => (s.id === shortlistId ? { ...s, ...normalized } : s)));
        notify('Shortlist details saved to MongoDB.');
        return;
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to update shortlist.', 'error');
        return;
      }
    }
    setShortlists((prev) => prev.map((s) => (s.id === shortlistId ? { ...s, ...updates } : s)));
    notify('Shortlist details updated.');
  };

  const createShortlistFolder = async (name, description = '') => {
    if (!name.trim()) return null;
    if (backendConnected) {
      try {
        const res = await shortlistApi.createFolder({ name: name.trim(), description });
        const folder = normalizeFolder(res.data.folder);
        setShortlistFolders((prev) => (prev.some((f) => f.id === folder.id) ? prev : [...prev, folder]));
        notify(`Created shortlist folder "${folder.name}".`);
        return folder;
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to create folder.', 'error');
        return null;
      }
    }
    const newFolder = { id: `fld-${Date.now()}`, name: name.trim(), description };
    setShortlistFolders((prev) => [...prev, newFolder]);
    notify(`Created shortlist folder "${newFolder.name}".`);
    return newFolder;
  };

  const renameShortlistFolder = async (folderId, name) => {
    const trimmed = String(name || '').trim();
    if (trimmed.length < 2) {
      notify('Folder name must be at least 2 characters.', 'error');
      return null;
    }
    if (backendConnected) {
      try {
        const res = await shortlistApi.renameFolder(folderId, { name: trimmed });
        const folder = normalizeFolder(res.data.folder);
        setShortlistFolders((prev) => prev.map((f) => (f.id === folderId ? { ...f, ...folder } : f)));
        setShortlists((prev) =>
          prev.map((s) => (s.folderId === folderId ? { ...s, folderName: folder.name } : s))
        );
        notify(`Renamed folder to "${folder.name}".`);
        return folder;
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to rename folder.', 'error');
        return null;
      }
    }
    setShortlistFolders((prev) => prev.map((f) => (f.id === folderId ? { ...f, name: trimmed } : f)));
    setShortlists((prev) =>
      prev.map((s) => (s.folderId === folderId ? { ...s, folderName: trimmed } : s))
    );
    notify(`Renamed folder to "${trimmed}".`);
    return { id: folderId, name: trimmed };
  };

  const deleteShortlistFolder = async (folderId) => {
    if (shortlistFolders.length <= 1) {
      notify('At least one shortlist folder must remain.', 'error');
      return null;
    }
    if (backendConnected) {
      try {
        const res = await shortlistApi.deleteFolder(folderId);
        const { fallbackFolderId, fallbackFolderName } = res.data || {};
        setShortlistFolders((prev) => prev.filter((f) => f.id !== folderId));
        setShortlists((prev) =>
          prev.map((s) =>
            s.folderId === folderId
              ? { ...s, folderId: fallbackFolderId, folderName: fallbackFolderName }
              : s
          )
        );
        notify('Folder deleted; saved candidates moved to another folder.', 'info');
        return fallbackFolderId || null;
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to delete folder.', 'error');
        return null;
      }
    }
    const fallback = shortlistFolders.find((f) => f.id !== folderId);
    setShortlistFolders((prev) => prev.filter((f) => f.id !== folderId));
    if (fallback) {
      setShortlists((prev) =>
        prev.map((s) =>
          s.folderId === folderId ? { ...s, folderId: fallback.id, folderName: fallback.name } : s
        )
      );
    }
    notify('Folder deleted.', 'info');
    return fallback?.id || null;
  };

  const bulkUpdateShortlists = async (ids, action, payload = {}) => {
    if (!Array.isArray(ids) || ids.length === 0) return false;
    if (!permissions.manageShortlists) {
      notify('Your current role does not have permission to modify shortlists.', 'error');
      return false;
    }
    const idSet = new Set(ids);

    if (backendConnected) {
      try {
        const res = await shortlistApi.bulkAction({ ids, action, ...payload });
        if (action === 'remove') {
          setShortlists((prev) => prev.filter((s) => !idSet.has(s.id)));
          notify(`Removed ${ids.length} candidate(s) from shortlists.`, 'info');
        } else if (action === 'status') {
          setShortlists((prev) =>
            prev.map((s) => (idSet.has(s.id) ? { ...s, status: payload.status } : s))
          );
          notify(`Updated status to "${payload.status}" for ${ids.length} candidate(s).`);
        } else if (action === 'move') {
          const targetName = res.data?.folderName || payload.folderName || '';
          setShortlists((prev) =>
            prev.map((s) =>
              idSet.has(s.id) ? { ...s, folderId: payload.folderId, folderName: targetName } : s
            )
          );
          notify(`Moved ${ids.length} candidate(s) to "${targetName || 'selected folder'}".`);
        }
        return true;
      } catch (err) {
        notify(err.response?.data?.message || 'Bulk shortlist update failed.', 'error');
        return false;
      }
    }

    if (action === 'remove') {
      setShortlists((prev) => prev.filter((s) => !idSet.has(s.id)));
      notify(`Removed ${ids.length} candidate(s) from shortlists.`, 'info');
    } else if (action === 'status') {
      setShortlists((prev) =>
        prev.map((s) => (idSet.has(s.id) ? { ...s, status: payload.status } : s))
      );
      notify(`Updated status to "${payload.status}" for ${ids.length} candidate(s).`);
    } else if (action === 'move') {
      const targetFolder = shortlistFolders.find((f) => f.id === payload.folderId);
      setShortlists((prev) =>
        prev.map((s) =>
          idSet.has(s.id)
            ? { ...s, folderId: payload.folderId, folderName: targetFolder?.name || s.folderName }
            : s
        )
      );
      notify(`Moved ${ids.length} candidate(s) to "${targetFolder?.name || 'folder'}".`);
    }
    return true;
  };

  const unlockCandidateContact = async (candidateId) => {
    if (!permissions.unlockContacts) {
      notify('Permission denied: Your role cannot unlock candidate contact details.', 'error');
      return { ok: false, reason: 'forbidden' };
    }
    const candidate = candidates.find((c) => String(c.id) === String(candidateId));
    if (!candidate) return { ok: false, reason: 'not_found' };
    if (!candidate.consent?.allowContactUnlock) {
      notify('Candidate consent settings restrict direct contact unlocking.', 'error');
      return { ok: false, reason: 'consent_denied' };
    }

    const lockKey = String(candidateId);
    if (unlockingIdsRef.current.has(lockKey)) {
      return { ok: false, reason: 'in_progress' };
    }

    if (isContactUnlocked(candidateId)) {
      const existingContact = contacts.find((c) => String(c.candidateId) === lockKey);
      notify(`${candidate.name}'s contact is already unlocked. No extra credit charged.`, 'info');
      return { ok: true, alreadyUnlocked: true, contact: existingContact };
    }

    if (backendConnected) {
      unlockingIdsRef.current.add(lockKey);
      try {
        const res = await candidateApi.unlockContact(candidateId);
        const { alreadyUnlocked, creditsRemaining, contact, unlockedEmail, unlockedPhone } = res.data;
        setCandidates((prev) =>
          prev.map((c) =>
            String(c.id) === lockKey ? { ...c, unlockedEmail, unlockedPhone } : c
          )
        );
        if (creditsRemaining !== undefined) setCredits(creditsRemaining);

        const normContact = normalizeContact(contact);
        setContacts((prev) =>
          prev.some((c) => String(c.candidateId) === lockKey) ? prev : [normContact, ...prev]
        );

        // Refresh transaction ledger & exact balance
        plansApi.overview().then((p) => {
          if (p.data?.subscription?.creditsBalance !== undefined) {
            setCredits(p.data.subscription.creditsBalance);
          }
          if (p.data?.transactions) setTransactions(p.data.transactions.map(normalizeTransaction));
        }).catch(() => {});

        if (alreadyUnlocked) {
          notify(`${candidate.name}'s contact is already unlocked. No extra credit charged.`, 'info');
        } else {
          notify(`Contact unlocked for ${candidate.name}. 1 credit deducted.`);
        }
        return { ok: true, alreadyUnlocked, contact: normContact };
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to unlock contact.', 'error');
        return { ok: false, reason: 'api_error' };
      } finally {
        unlockingIdsRef.current.delete(lockKey);
      }
    }

    const existing = contacts.find((c) => String(c.candidateId) === lockKey);
    if (existing) {
      notify(`${candidate.name}'s contact is already unlocked. No extra credit charged.`, 'info');
      return { ok: true, alreadyUnlocked: true, contact: existing };
    }
    if (credits < 1) {
      notify('Insufficient credits. Please upgrade your plan or top up credits.', 'error');
      return { ok: false, reason: 'insufficient_credits' };
    }

    const newRecord = {
      id: `cnt-${Date.now()}`,
      candidateId,
      unlockedBy: user?.name || 'Recruiter',
      unlockedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      creditsCharged: 1,
      channel: 'Phone & Email',
      followUpStatus: 'Unlocked — Pending Outreach',
      lastNote: `Contact unlocked via Job360 reference ${candidate.job360CandidateId}.`,
    };
    setCredits((c) => Math.max(0, c - 1));
    setContacts((prev) => [newRecord, ...prev]);
    notify(`Contact unlocked for ${candidate.name}. 1 credit deducted.`);
    return { ok: true, alreadyUnlocked: false, contact: newRecord };
  };

  const updateContactFollowUp = async (contactId, updates) => {
    if (backendConnected) {
      try {
        const res = await contactApi.update(contactId, updates);
        const norm = normalizeContact(res.data.contact);
        setContacts((prev) =>
          prev.map((c) => {
            if (c.id !== contactId) return c;
            return {
              ...c,
              ...norm,
              unlockedBy:
                norm.unlockedBy && norm.unlockedBy !== 'Team Member'
                  ? norm.unlockedBy
                  : c.unlockedBy,
              candidateSnapshot: norm.candidateSnapshot || c.candidateSnapshot,
            };
          })
        );
        notify('Contact follow-up saved to MongoDB.');
        return { ok: true };
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to update contact record.', 'error');
        return { ok: false };
      }
    }
    setContacts((prev) => prev.map((c) => (c.id === contactId ? { ...c, ...updates } : c)));
    notify('Contact follow-up record updated.');
    return { ok: true };
  };

  const recordProfileView = () => {
    setProfileViewsCount((v) => v + 1);
  };

  const saveJob = async (jobPayload) => {
    if (!permissions.manageJobs) {
      const message = 'Your role cannot create or edit job postings.';
      notify(message, 'error');
      return { ok: false, message };
    }
    if (backendConnected) {
      try {
        if (jobPayload.id) {
          const res = await jobApi.update(jobPayload.id, jobPayload);
          const norm = normalizeJob(res.data.job, applications);
          setJobs((prev) => prev.map((j) => (j.id === jobPayload.id ? norm : j)));
          notify(`Updated job "${norm.title}" in MongoDB.`);
        } else {
          const res = await jobApi.create(jobPayload);
          const norm = normalizeJob(res.data.job, applications);
          setJobs((prev) => [norm, ...prev]);
          notify(`Published new job "${norm.title}" to MongoDB.`);
        }
        return { ok: true };
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to save job.';
        notify(message, 'error');
        return { ok: false, message };
      }
    }

    const normStr = (v) => String(v || '').trim().toLowerCase();
    if ((jobPayload.status || 'Active') !== 'Archived') {
      const duplicate = jobs.find(
        (j) =>
          j.id !== jobPayload.id &&
          j.status !== 'Archived' &&
          normStr(j.title) === normStr(jobPayload.title) &&
          normStr(j.department) === normStr(jobPayload.department) &&
          normStr(j.location) === normStr(jobPayload.location) &&
          j.workMode === jobPayload.workMode &&
          j.employmentType === jobPayload.employmentType
      );
      if (duplicate) {
        const message = `Duplicate job prevented: "${duplicate.title}" in ${duplicate.location} already exists (${duplicate.jobCode || duplicate.id}).`;
        notify(message, 'error');
        return { ok: false, message };
      }
    }

    if (jobPayload.id) {
      const updated = normalizeJob({ ...jobPayload }, applications);
      setJobs((prev) => prev.map((j) => (j.id === jobPayload.id ? { ...j, ...updated } : j)));
      notify(`Updated job "${updated.title}" in preview mode.`);
    } else {
      const maxSeq = jobs.reduce((max, j) => {
        const match = String(j.jobCode || '').match(/(\d+)$/);
        return match ? Math.max(max, Number(match[1])) : max;
      }, 1000);
      const nextCode = `LWD-JOB-${maxSeq + 1}`;
      const created = normalizeJob(
        {
          ...jobPayload,
          id: `job-${Date.now()}`,
          jobCode: nextCode,
          applicantsCount: 0,
          shortlistedCount: 0,
          viewsCount: 0,
          postedAt: new Date().toISOString().slice(0, 10),
        },
        applications
      );
      setJobs((prev) => [created, ...prev]);
      notify(`Published new job "${created.title}" (${nextCode}) in preview mode.`);
    }
    return { ok: true };
  };

  const deleteOrArchiveJob = async (jobId, archiveOnly = true) => {
    if (!permissions.manageJobs) {
      notify('Your role cannot archive or delete jobs.', 'error');
      return;
    }
    if (backendConnected) {
      try {
        if (archiveOnly) {
          const res = await jobApi.update(jobId, { status: 'Archived' });
          const norm = normalizeJob(res.data.job, applications);
          setJobs((prev) => prev.map((j) => (j.id === jobId ? norm : j)));
          notify('Job posting archived in MongoDB.');
        } else {
          await jobApi.remove(jobId);
          setJobs((prev) => prev.filter((j) => j.id !== jobId));
          notify('Job posting deleted from MongoDB.', 'info');
        }
        return;
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to update job.', 'error');
        return;
      }
    }
    if (archiveOnly) {
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: 'Archived' } : j)));
      notify('Job posting archived.');
    } else {
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      notify('Job posting removed.', 'info');
    }
  };

  const createApplication = async ({
    jobId,
    candidateId,
    stage = 'Applied',
    source = 'Recruiter Sourced',
    recruiterNote = '',
  }) => {
    if (!permissions.manageApplications) {
      const message = 'Your role cannot add candidates to job applications.';
      notify(message, 'error');
      return { ok: false, message };
    }
    if (!jobId || !candidateId) {
      const message = 'Please select both a job posting and a candidate.';
      notify(message, 'error');
      return { ok: false, message };
    }

    const duplicate = applications.find(
      (a) => String(a.jobId) === String(jobId) && String(a.candidateId) === String(candidateId)
    );
    if (duplicate) {
      const cand = candidates.find((c) => String(c.id) === String(candidateId));
      const job = jobs.find((j) => String(j.id) === String(jobId));
      const message = `${cand?.name || 'Candidate'} is already in the pipeline for "${job?.title || 'this job'}".`;
      notify(message, 'info');
      return { ok: false, message };
    }

    if (backendConnected) {
      try {
        const res = await applicationApi.create({ jobId, candidateId, stage, source, recruiterNote });
        const norm = normalizeApplication(res.data.application);
        setApplications((prev) => [norm, ...prev]);
        notify('Candidate added to job pipeline in MongoDB.');
        return { ok: true, application: norm };
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to add candidate to pipeline.';
        notify(message, 'error');
        return { ok: false, message };
      }
    }

    const today = new Date().toISOString().slice(0, 10);
    const created = {
      id: `app-${Date.now()}`,
      jobId,
      candidateId,
      stage,
      source,
      recruiterNote,
      appliedAt: today,
      timeline: [{ label: `Added to ${stage} (${source})`, date: today }],
    };
    setApplications((prev) => [created, ...prev]);
    setJobs((prev) =>
      prev.map((j) =>
        String(j.id) === String(jobId)
          ? { ...j, applicantsCount: (j.applicantsCount || 0) + 1 }
          : j
      )
    );
    notify('Candidate added to job pipeline.');
    return { ok: true, application: created };
  };

  const updateApplicationStage = async (applicationId, stage, recruiterNote) => {
    if (!permissions.manageApplications) {
      notify('Your role cannot update application stages.', 'error');
      return;
    }
    const payload = {
      ...(stage ? { stage } : {}),
      ...(recruiterNote !== undefined ? { recruiterNote } : {}),
    };
    if (backendConnected) {
      try {
        const res = await applicationApi.updateStage(applicationId, payload);
        const norm = normalizeApplication(res.data.application);
        setApplications((prev) => prev.map((a) => (a.id === applicationId ? norm : a)));
        notify(stage ? `Application moved to "${stage}" in MongoDB.` : 'Recruiter note saved to MongoDB.');
        return;
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to update application.', 'error');
        return;
      }
    }
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id !== applicationId) return app;
        const nextTimeline = stage
          ? [...app.timeline, { label: `Moved to ${stage}`, date: new Date().toISOString().slice(0, 10) }]
          : app.timeline;
        return {
          ...app,
          stage: stage || app.stage,
          recruiterNote: recruiterNote !== undefined ? recruiterNote : app.recruiterNote,
          timeline: nextTimeline,
        };
      })
    );
    notify(stage ? `Application moved to "${stage}".` : 'Recruiter note updated.');
  };

  const syncCompany = (nextCompany) => {
    if (!nextCompany) return;
    setCompany((prev) => ({ ...prev, ...nextCompany, id: nextCompany._id || nextCompany.id || prev?.id }));
  };

  const updateCompany = async (updates) => {
    if (!permissions.manageCompany) {
      notify('Only Admins or HR Managers can update company profile.', 'error');
      return;
    }
    if (backendConnected) {
      try {
        const res = await companyApi.update(updates);
        const comp = res.data.company;
        setCompany({ ...comp, id: comp._id || comp.id });
        notify('Company profile saved to MongoDB.');
        return;
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to save company.', 'error');
        return;
      }
    }
    setCompany((prev) => ({ ...prev, ...updates }));
    notify('Company profile updated successfully.');
  };

  const upgradePlan = async (planId) => {
    if (!permissions.manageBilling) {
      notify('Only Company Admin or Super Admin can change subscription plans.', 'error');
      return;
    }
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId);
    if (!plan) return;
    if (backendConnected) {
      try {
        const res = await plansApi.upgrade({ planId });
        const sub = res.data.subscription;
        setCurrentPlanId(sub.planId);
        setCredits(sub.creditsBalance);
        const overview = await plansApi.overview();
        if (overview.data?.transactions) setTransactions(overview.data.transactions.map(normalizeTransaction));
        notify(`Upgraded to ${plan.name} and persisted credits in MongoDB.`);
        return;
      } catch (err) {
        notify(err.response?.data?.message || 'Upgrade failed.', 'error');
        return;
      }
    }
    setCurrentPlanId(planId);
    setCredits((c) => c + plan.creditsIncluded);
    notify(`Upgraded to ${plan.name} and added ${plan.creditsIncluded} credits.`);
  };

  const topUpCredits = async (packCredits, priceLabel) => {
    if (!permissions.manageBilling) {
      notify('Only Company Admin or Super Admin can purchase credit packs.', 'error');
      return;
    }
    if (backendConnected) {
      try {
        const res = await plansApi.topup({ credits: packCredits, amountDisplay: priceLabel });
        setCredits(res.data.subscription.creditsBalance);
        const overview = await plansApi.overview();
        if (overview.data?.transactions) setTransactions(overview.data.transactions.map(normalizeTransaction));
        notify(`Added ${packCredits} credits to MongoDB.`);
        return;
      } catch (err) {
        notify(err.response?.data?.message || 'Top-up failed.', 'error');
        return;
      }
    }
    setCredits((c) => c + packCredits);
    notify(`Added ${packCredits} contact unlock credits.`);
  };

  const triggerJob360SandboxSync = async () => {
    if (!permissions.manageJob360Api) {
      notify('Restricted: Only Administrators can trigger Job360 synchronization.', 'error');
      return;
    }
    if (backendConnected) {
      try {
        const res = await job360Api.triggerSync();
        const log = normalizeSyncLog(res.data.log);
        setSyncLogs((prev) => [log, ...prev]);
        setJob360Config((prev) => ({ ...prev, lastSyncAt: log.timestamp }));
        const candRes = await candidateApi.list({ limit: 100 });
        setCandidates((candRes.data?.candidates || []).map(normalizeCandidate));
        notify('Job360 sync completed & persisted to MongoDB.');
        return;
      } catch (err) {
        notify(err.response?.data?.message || 'Job360 sync failed.', 'error');
        return;
      }
    }
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    setJob360Config((prev) => ({ ...prev, lastSyncAt: now }));
    notify('Job360 synchronization completed (preview).');
  };

  const saveJob360Config = async (configUpdates) => {
    if (!permissions.manageJob360Api) {
      notify('Only Administrators can update Job360 settings.', 'error');
      return;
    }
    if (backendConnected) {
      try {
        await job360Api.updateConfig(configUpdates);
        notify('Job360 integration configuration saved to MongoDB.');
        return;
      } catch (err) {
        notify(err.response?.data?.message || 'Failed to save Job360 config.', 'error');
        return;
      }
    }
    notify('Job360 integration settings saved.');
  };

  const markAllNotificationsRead = async () => {
    if (backendConnected) {
      try {
        await notificationApi.readAll();
      } catch {
        // Ignore network blip
      }
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const addTeamMember = async (member) => {
    if (!permissions.manageUsers) {
      notify('Only Administrators can invite or manage team members.', 'error');
      return false;
    }
    try {
      const res = await companyApi.inviteUser(member);
      const u = res.data.user;
      setTeamUsers((prev) => [{ ...u, id: u._id || u.id, lastLogin: 'Never' }, ...prev]);
      notify(`Invited ${u.name} (${u.role}).`);
      return true;
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to invite team member.', 'error');
      return false;
    }
    setTeamUsers((prev) => [
      { ...member, id: `usr-${Date.now()}`, status: 'Invited', lastLogin: 'Never' },
      ...prev,
    ]);
    notify(`Invited ${member.name} as ${member.role}.`);
  };

  const jobsWithLiveCounts = useMemo(() => {
    if (!backendConnected) return jobs;
    const countByJob = new Map();
    for (const app of applications) {
      const key = String(app.jobId || '');
      countByJob.set(key, (countByJob.get(key) || 0) + 1);
    }
    return jobs.map((j) => ({
      ...j,
      applicantsCount: countByJob.get(String(j.id)) || 0,
    }));
  }, [jobs, applications, backendConnected]);

  const candidatesWithMatchScore = useMemo(() => {
    const activeJobs = jobs.filter((j) => j.status === 'Active');
    return candidates.map((cand) => {
      const { matchScore, matchSummary } = computeCandidateMatch(cand, activeJobs);
      return {
        ...cand,
        matchScore,
        matchSummary,
      };
    });
  }, [candidates, jobs]);

  return (
    <WorkspaceContext.Provider
      value={{
        backendConnected,
        candidates: candidatesWithMatchScore,
        company,
        jobs: jobsWithLiveCounts,
        shortlistFolders,
        shortlists,
        applications,
        contacts,
        teamUsers,
        loginActivity,
        currentPlanId,
        credits,
        transactions,
        profileViewsCount,
        job360Config,
        syncLogs,
        notifications,
        toast,
        setJob360Config,
        saveJob360Config,
        isCandidateShortlisted,
        isContactUnlocked,
        toggleShortlist,
        updateShortlistEntry,
        createShortlistFolder,
        renameShortlistFolder,
        deleteShortlistFolder,
        bulkUpdateShortlists,
        unlockCandidateContact,
        updateContactFollowUp,
        recordProfileView,
        saveJob,
        deleteOrArchiveJob,
        createApplication,
        updateApplicationStage,
        syncCompany,
        updateCompany,
        upgradePlan,
        topUpCredits,
        triggerJob360SandboxSync,
        markAllNotificationsRead,
        addTeamMember,
        notify,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
