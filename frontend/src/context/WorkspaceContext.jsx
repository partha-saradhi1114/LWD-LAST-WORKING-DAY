import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { SUBSCRIPTION_PLANS } from '../config/constants';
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
  const candidateId =
    typeof s.candidateId === 'object' ? s.candidateId?._id || s.candidateId?.id : s.candidateId;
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
    candidateId:
      typeof a.candidateId === 'object' ? a.candidateId?._id || a.candidateId?.id : a.candidateId,
    jobId: typeof a.jobId === 'object' ? a.jobId?._id || a.jobId?.id : a.jobId,
    appliedAt: a.appliedAt || (a.createdAt ? String(a.createdAt).slice(0, 10) : ''),
  };
}

function normalizeContact(c) {
  return {
    ...c,
    id: c._id || c.id,
    candidateId:
      typeof c.candidateId === 'object' ? c.candidateId?._id || c.candidateId?.id : c.candidateId,
    unlockedBy:
      typeof c.unlockedBy === 'object' ? c.unlockedBy?.name || 'Recruiter' : c.unlockedBy || 'Recruiter',
    unlockedAt:
      c.unlockedAt || (c.createdAt ? String(c.createdAt).replace('T', ' ').slice(0, 16) : ''),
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
  const [candidates, setCandidates] = useState([]);
  const [company, setCompany] = useState({
    id: '',
    name: user?.companyName || 'Company Workspace',
    shortCode: 'LW',
    industry: '',
    size: '50 - 250 Employees',
    website: '',
    location: '',
    verificationStatus: 'Pending',
    description: '',
  });
  const [jobs, setJobs] = useState([]);
  const [shortlistFolders, setShortlistFolders] = useState([]);
  const [shortlists, setShortlists] = useState([]);
  const [applications, setApplications] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [teamUsers, setTeamUsers] = useState([]);

  const [currentPlanId, setCurrentPlanId] = useState('growth');
  const [credits, setCredits] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [profileViewsCount, setProfileViewsCount] = useState(0);

  const [job360Config, setJob360Config] = useState({
    connected: false,
    mode: 'Sandbox / Awaiting Credentials',
    apiBaseUrl: 'https://api.job360.example/v1',
    webhookUrl: 'http://localhost:5000/api/integrations/job360/webhook',
    syncFrequency: 'Every 15 Minutes',
    enforceConsent: true,
    lastSyncAt: 'Never',
  });
  const [syncLogs, setSyncLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3400 ? null : prev));
    }, 3500);
  };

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
          }))
        );
      }

      const rawApps = appsRes.status === 'fulfilled' ? appsRes.value.data?.applications || [] : [];
      if (appsRes.status === 'fulfilled') {
        setApplications(rawApps.map(normalizeApplication));
      }
      if (jobsRes.status === 'fulfilled') {
        const loadedJobs = (jobsRes.value.data?.jobs || []).map((j) => normalizeJob(j, rawApps));
        setJobs(loadedJobs);
        setProfileViewsCount(loadedJobs.reduce((acc, j) => acc + (j.viewsCount || 0), 0));
      }

      const normFolders =
        foldersRes.status === 'fulfilled'
          ? (foldersRes.value.data?.folders || []).map(normalizeFolder)
          : [];
      if (foldersRes.status === 'fulfilled') {
        setShortlistFolders(normFolders);
      }
      if (shortlistsRes.status === 'fulfilled') {
        setShortlists(
          (shortlistsRes.value.data?.shortlists || []).map((s) => normalizeShortlist(s, normFolders))
        );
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
            time: n.createdAt
              ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : 'Recent',
          }))
        );
      }
      if (j360StatusRes.status === 'fulfilled') {
        const st = j360StatusRes.value.data;
        setJob360Config((prev) => ({
          ...prev,
          connected: Boolean(st.connected),
          mode: st.connected ? 'Live REST API' : 'Sandbox / Awaiting Credentials',
          apiBaseUrl: st.apiBaseUrl || prev.apiBaseUrl,
          webhookUrl: st.webhookUrl || prev.webhookUrl,
          syncFrequency: st.syncFrequency || prev.syncFrequency,
          enforceConsent: st.enforceConsent ?? prev.enforceConsent,
          lastSyncAt: st.lastSyncAt
            ? String(st.lastSyncAt).replace('T', ' ').slice(0, 19)
            : prev.lastSyncAt,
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
  }, [hydrateWorkspace, user?.id]);

  const isCandidateShortlisted = (candidateId) =>
    shortlists.some((s) => s.candidateId === candidateId);

  const isContactUnlocked = (candidateId) =>
    contacts.some((c) => c.candidateId === candidateId);

  const toggleShortlist = async (candidateId, folderId = shortlistFolders[0]?.id || '', note = '') => {
    if (!permissions.manageShortlists) {
      notify('Your current role does not have permission to modify shortlists.', 'error');
      return false;
    }
    const candidate = candidates.find((c) => c.id === candidateId);
    const defaultNote =
      note || `Shortlisted from LWD Candidate Database (${candidate?.availability || 'Job360'}).`;

    try {
      const res = await shortlistApi.toggle({ candidateId, folderId, note: defaultNote });
      if (res.data?.shortlisted) {
        const normalized = normalizeShortlist(res.data.shortlist, shortlistFolders);
        setShortlists((prev) => [normalized, ...prev]);
        notify(`Shortlisted ${candidate?.name || 'candidate'}.`);
        return true;
      }
      setShortlists((prev) => prev.filter((s) => s.candidateId !== candidateId));
      notify('Removed candidate from shortlist.', 'info');
      return false;
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update shortlist.', 'error');
      return false;
    }
  };

  const updateShortlistEntry = async (shortlistId, updates) => {
    try {
      const res = await shortlistApi.updateNote(shortlistId, updates);
      const normalized = normalizeShortlist(res.data.shortlist, shortlistFolders);
      setShortlists((prev) => prev.map((s) => (s.id === shortlistId ? { ...s, ...normalized } : s)));
      notify('Shortlist details updated.');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update shortlist.', 'error');
    }
  };

  const createShortlistFolder = async (name, description = '') => {
    if (!name.trim()) return null;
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
  };

  const unlockCandidateContact = async (candidateId) => {
    if (!permissions.unlockContacts) {
      notify('Permission denied: Your role cannot unlock candidate contact details.', 'error');
      return { ok: false, reason: 'forbidden' };
    }
    const candidate = candidates.find((c) => c.id === candidateId);
    if (!candidate) return { ok: false, reason: 'not_found' };
    if (!candidate.consent?.allowContactUnlock) {
      notify('Candidate consent settings restrict direct contact unlocking.', 'error');
      return { ok: false, reason: 'consent_denied' };
    }

    try {
      const res = await candidateApi.unlockContact(candidateId);
      const { alreadyUnlocked, creditsRemaining, contact, unlockedEmail, unlockedPhone } = res.data;
      setCandidates((prev) =>
        prev.map((c) => (c.id === candidateId ? { ...c, unlockedEmail, unlockedPhone } : c))
      );
      if (creditsRemaining !== undefined) setCredits(creditsRemaining);

      const normContact = normalizeContact(contact);
      setContacts((prev) =>
        prev.some((c) => c.candidateId === candidateId) ? prev : [normContact, ...prev]
      );

      plansApi
        .overview()
        .then((p) => {
          if (p.data?.transactions) setTransactions(p.data.transactions.map(normalizeTransaction));
        })
        .catch(() => {});

      if (alreadyUnlocked) {
        notify(`${candidate.name}'s contact is already unlocked. No extra credit charged.`, 'info');
      } else {
        notify(`Contact unlocked for ${candidate.name}. 1 credit deducted.`);
      }
      return { ok: true, alreadyUnlocked, contact: normContact };
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to unlock contact.', 'error');
      return { ok: false, reason: 'api_error' };
    }
  };

  const updateContactFollowUp = async (contactId, updates) => {
    try {
      const res = await contactApi.update(contactId, updates);
      const norm = normalizeContact(res.data.contact);
      setContacts((prev) => prev.map((c) => (c.id === contactId ? { ...c, ...norm } : c)));
      notify('Contact follow-up updated.');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update contact record.', 'error');
    }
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
    try {
      if (jobPayload.id) {
        const res = await jobApi.update(jobPayload.id, jobPayload);
        const norm = normalizeJob(res.data.job, applications);
        setJobs((prev) => prev.map((j) => (j.id === jobPayload.id ? norm : j)));
        notify(`Updated job "${norm.title}".`);
      } else {
        const res = await jobApi.create(jobPayload);
        const norm = normalizeJob(res.data.job, applications);
        setJobs((prev) => [norm, ...prev]);
        notify(`Published new job "${norm.title}".`);
      }
      return { ok: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to save job.';
      notify(message, 'error');
      return { ok: false, message };
    }
  };

  const deleteOrArchiveJob = async (jobId, archiveOnly = true) => {
    if (!permissions.manageJobs) {
      notify('Your role cannot archive or delete jobs.', 'error');
      return;
    }
    try {
      if (archiveOnly) {
        const res = await jobApi.update(jobId, { status: 'Archived' });
        const norm = normalizeJob(res.data.job, applications);
        setJobs((prev) => prev.map((j) => (j.id === jobId ? norm : j)));
        notify('Job posting archived.');
      } else {
        await jobApi.remove(jobId);
        setJobs((prev) => prev.filter((j) => j.id !== jobId));
        notify('Job posting deleted.', 'info');
      }
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update job.', 'error');
    }
  };

  const updateApplicationStage = async (applicationId, stage, recruiterNote) => {
    if (!permissions.manageApplications) {
      notify('Your role cannot update application stages.', 'error');
      return;
    }
    try {
      const res = await applicationApi.updateStage(applicationId, { stage, recruiterNote });
      const norm = normalizeApplication(res.data.application);
      setApplications((prev) => prev.map((a) => (a.id === applicationId ? norm : a)));
      notify(`Application moved to "${stage}".`);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update stage.', 'error');
    }
  };

  const updateCompany = async (updates) => {
    if (!permissions.manageCompany) {
      notify('Only Admins or HR Managers can update company profile.', 'error');
      return;
    }
    try {
      const res = await companyApi.update(updates);
      const comp = res.data.company;
      setCompany({ ...comp, id: comp._id || comp.id });
      notify('Company profile updated.');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save company.', 'error');
    }
  };

  const upgradePlan = async (planId) => {
    if (!permissions.manageBilling) {
      notify('Only Company Admin or Super Admin can change subscription plans.', 'error');
      return;
    }
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId);
    if (!plan) return;
    try {
      const res = await plansApi.upgrade({ planId });
      const sub = res.data.subscription;
      setCurrentPlanId(sub.planId);
      setCredits(sub.creditsBalance);
      const overview = await plansApi.overview();
      if (overview.data?.transactions) setTransactions(overview.data.transactions.map(normalizeTransaction));
      notify(`Upgraded to ${plan.name}.`);
    } catch (err) {
      notify(err.response?.data?.message || 'Upgrade failed.', 'error');
    }
  };

  const topUpCredits = async (packCredits, priceLabel) => {
    if (!permissions.manageBilling) {
      notify('Only Company Admin or Super Admin can purchase credit packs.', 'error');
      return;
    }
    try {
      const res = await plansApi.topup({ credits: packCredits, amountDisplay: priceLabel });
      setCredits(res.data.subscription.creditsBalance);
      const overview = await plansApi.overview();
      if (overview.data?.transactions) setTransactions(overview.data.transactions.map(normalizeTransaction));
      notify(`Added ${packCredits} credits.`);
    } catch (err) {
      notify(err.response?.data?.message || 'Top-up failed.', 'error');
    }
  };

  const triggerJob360SandboxSync = async () => {
    if (!permissions.manageJob360Api) {
      notify('Restricted: Only Administrators can trigger Job360 synchronization.', 'error');
      return;
    }
    try {
      const res = await job360Api.triggerSync();
      const log = normalizeSyncLog(res.data.log);
      setSyncLogs((prev) => [log, ...prev]);
      setJob360Config((prev) => ({ ...prev, lastSyncAt: log.timestamp }));
      const candRes = await candidateApi.list({ limit: 100 });
      setCandidates((candRes.data?.candidates || []).map(normalizeCandidate));
      notify(log.message || 'Job360 synchronization completed.');
    } catch (err) {
      notify(err.response?.data?.message || 'Job360 sync failed.', 'error');
    }
  };

  const saveJob360Config = async (configUpdates) => {
    if (!permissions.manageJob360Api) {
      notify('Only Administrators can update Job360 settings.', 'error');
      return;
    }
    try {
      await job360Api.updateConfig(configUpdates);
      notify('Job360 integration configuration saved.');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save Job360 config.', 'error');
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await notificationApi.readAll();
    } catch {
      // Ignore network blip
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
  };

  return (
    <WorkspaceContext.Provider
      value={{
        backendConnected,
        candidates,
        company,
        jobs,
        shortlistFolders,
        shortlists,
        applications,
        contacts,
        teamUsers,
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
        unlockCandidateContact,
        updateContactFollowUp,
        recordProfileView,
        saveJob,
        deleteOrArchiveJob,
        updateApplicationStage,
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
