import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  UserPlus,
  Users,
  UserCheck,
  UserX,
  Search,
  KeyRound,
  Copy,
  Check,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldAlert,
  Briefcase,
  BookmarkCheck,
  Unlock,
  Power,
  X,
  Sparkles,
  Clock,
  Pencil,
} from 'lucide-react';
import StatSparkCard from '../components/common/StatSparkCard';
import EmptyState from '../components/common/EmptyState';
import { MotionSection } from '../components/motion/MotionPrimitives';
import { LWD_SPRING_SNAPPY } from '../components/motion/motionTokens';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { companyApi } from '../services/api';

const DEPARTMENTS = [
  'Talent Acquisition',
  'Engineering Hiring',
  'Product & Design',
  'Sales & Growth',
  'Operations',
  'People & HR',
];

function generateStrongPassword() {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$!%*';
  const all = upper + lower + digits + symbols;
  const pick = (pool) => pool[Math.floor(Math.random() * pool.length)];
  const chars = [
    pick(upper),
    pick(upper),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(symbols),
    ...Array.from({ length: 5 }, () => pick(all)),
  ];
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function capitalizeFirst(val) {
  return String(val || '').replace(/^(\s*)([a-z])/, (_, ws, ch) => ws + ch.toUpperCase());
}

function validateRecruiterIdentity(rawName, rawEmail) {
  const name = capitalizeFirst(String(rawName || '').trim());
  const email = String(rawEmail || '').trim().toLowerCase();
  if (name.length < 2) {
    return { error: 'Recruiter name must be at least 2 characters.' };
  }
  if (/\d/.test(name)) {
    return { error: 'Recruiter name cannot contain numbers.' };
  }
  if (!/^[A-Z]/.test(name)) {
    return { error: 'Recruiter name must start with a capital letter.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please enter a valid work email address.' };
  }
  return { name, email };
}

export default function RecruitersPage() {
  const prefersReduced = useReducedMotion();
  const { user, permissions, authReady } = useAuth();
  const { notify } = useWorkspace();

  const [recruiters, setRecruiters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [showCreatePwd, setShowCreatePwd] = useState(false);
  const [submittingCreate, setSubmittingCreate] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [showResetPwd, setShowResetPwd] = useState(false);
  const [submittingReset, setSubmittingReset] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '' });
  const [submittingEdit, setSubmittingEdit] = useState(false);

  const [credentialsModal, setCredentialsModal] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');
  const [togglingId, setTogglingId] = useState('');
  const inFlightRef = useRef(false);

  const loadRecruiters = useCallback(async () => {
    if (!permissions?.manageUsers || inFlightRef.current) {
      setLoading(false);
      return;
    }
    const token = localStorage.getItem('lwd_token');
    if (!token) {
      setLoading(false);
      return;
    }
    inFlightRef.current = true;
    setLoading(true);
    setLoadError('');
    try {
      const res = await companyApi.recruiters();
      setRecruiters(res.data?.recruiters || []);
    } catch (err) {
      if (err.response?.status !== 403) {
        const msg =
          err.response?.status === 404
            ? 'Recruiters API route is not active yet. Please restart the backend server.'
            : err.response?.data?.message || 'Unable to load your recruiters list.';
        setLoadError(msg);
      }
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [permissions?.manageUsers]);

  useEffect(() => {
    if (authReady) {
      loadRecruiters();
    }
  }, [authReady, user?.id, loadRecruiters]);

  const filteredRecruiters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recruiters.filter((rec) => {
      const matchesStatus = statusFilter === 'All' || rec.status === statusFilter;
      const matchesQuery =
        !q ||
        String(rec.name || '').toLowerCase().includes(q) ||
        String(rec.email || '').toLowerCase().includes(q) ||
        String(rec.department || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [recruiters, searchQuery, statusFilter]);

  const activeCount = recruiters.filter((r) => r.status === 'Active').length;
  const disabledCount = recruiters.filter((r) => r.status === 'Disabled').length;
  const totalActions = recruiters.reduce(
    (sum, r) =>
      sum +
      Number(r.activity?.jobsCount || 0) +
      Number(r.activity?.shortlistsCount || 0) +
      Number(r.activity?.unlocksCount || 0),
    0
  );

  const handleCopy = (key, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    notify('Copied to clipboard.');
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? '' : prev));
    }, 1800);
  };

  const openCreateModal = () => {
    setCreateForm({
      name: '',
      email: '',
      password: '',
    });
    setShowCreatePwd(false);
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const validation = validateRecruiterIdentity(createForm.name, createForm.email);
    if (validation.error) {
      notify(validation.error, 'error');
      return;
    }
    const { name: trimmedName, email: trimmedEmail } = validation;
    const password = createForm.password;
    if (password.length < 8) {
      notify('Password must be at least 8 characters.', 'error');
      return;
    }

    setSubmittingCreate(true);
    try {
      if (!localStorage.getItem('lwd_token')) {
        notify('Live session required. Please sign in as Employer Admin to create recruiters in MongoDB.', 'error');
        return;
      }

      const res = await companyApi.createRecruiter({
        name: trimmedName,
        email: trimmedEmail,
        password,
        mustChangePassword: false,
      });

      const created = res.data?.recruiter;
      if (created) {
        setRecruiters((prev) => [created, ...prev]);
      }
      setCreateOpen(false);
      setCredentialsModal({
        title: 'Recruiter Credentials Ready',
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
      notify(`Recruiter ${trimmedName} created and ready to log in.`);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create recruiter.', 'error');
    } finally {
      setSubmittingCreate(false);
    }
  };

  const handleToggleStatus = async (rec) => {
    const id = rec._id || rec.id;
    const nextStatus = rec.status === 'Active' ? 'Disabled' : 'Active';
    setTogglingId(id);
    try {
      if (!localStorage.getItem('lwd_token')) {
        notify('Live session required. Please sign in again.', 'error');
        return;
      }
      const res = await companyApi.updateRecruiterStatus(id, nextStatus);
      const updated = res.data?.recruiter;
      setRecruiters((prev) =>
        prev.map((item) => ((item._id || item.id) === id ? updated || { ...item, status: nextStatus } : item))
      );
      notify(
        nextStatus === 'Disabled'
          ? `${rec.name} access suspended. Historical work is preserved.`
          : `${rec.name} access re-activated.`
      );
    } catch (err) {
      notify(err.response?.data?.message || 'Unable to update recruiter status.', 'error');
    } finally {
      setTogglingId('');
    }
  };

  const openEditModal = (rec) => {
    setEditTarget(rec);
    setEditForm({
      name: rec.name || '',
      email: rec.email || '',
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    const validation = validateRecruiterIdentity(editForm.name, editForm.email);
    if (validation.error) {
      notify(validation.error, 'error');
      return;
    }
    const id = editTarget._id || editTarget.id;
    setSubmittingEdit(true);
    try {
      if (!localStorage.getItem('lwd_token')) {
        notify('Live session required. Please sign in again.', 'error');
        return;
      }
      const res = await companyApi.updateRecruiter(id, {
        name: validation.name,
        email: validation.email,
        department: editTarget.department || 'Talent Acquisition',
      });
      const updated = res.data?.recruiter;
      if (updated) {
        setRecruiters((prev) =>
          prev.map((item) => ((item._id || item.id) === id ? updated : item))
        );
      }
      setEditTarget(null);
      notify(`Updated recruiter ${validation.name}.`);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update recruiter details.', 'error');
    } finally {
      setSubmittingEdit(false);
    }
  };

  const openResetModal = (rec) => {
    setResetTarget(rec);
    setResetPasswordVal('');
    setShowResetPwd(false);
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPasswordVal.length < 8) {
      notify('Temporary password must be at least 8 characters.', 'error');
      return;
    }

    const id = resetTarget._id || resetTarget.id;
    setSubmittingReset(true);
    try {
      if (!localStorage.getItem('lwd_token')) {
        notify('Live session required. Please sign in again.', 'error');
        return;
      }

      const res = await companyApi.resetRecruiterPassword(id, {
        password: resetPasswordVal,
        mustChangePassword: false,
      });
      const updated = res.data?.recruiter;
      if (updated) {
        setRecruiters((prev) =>
          prev.map((item) => ((item._id || item.id) === id ? updated : item))
        );
      }
      setCredentialsModal({
        title: 'New Password Issued',
        name: resetTarget.name,
        email: resetTarget.email,
        password: resetPasswordVal,
      });
      setResetTarget(null);
      notify(`Updated login password for ${resetTarget.name}.`);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to reset recruiter password.', 'error');
    } finally {
      setSubmittingReset(false);
    }
  };

  if (!permissions?.manageUsers) {
    return (
      <div className="max-w-3xl space-y-5">
        <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
          Recruiters
        </h1>
        <EmptyState
          icon={ShieldAlert}
          title="Administrator Access Required"
          description={`Your current role (${user?.role || 'Member'}) cannot create or manage recruiter credentials. Contact your Company Admin to manage recruiters.`}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
            Recruiters
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--lwd-text-muted)' }}>
            Create recruiter logins, share credentials, and track only the recruiters created by you ({user?.name}).
          </p>
        </div>

        <motion.button
          type="button"
          whileHover={prefersReduced ? undefined : { y: -1 }}
          whileTap={prefersReduced ? undefined : { scale: 0.98 }}
          onClick={openCreateModal}
          className="px-4 py-2.5 text-xs font-bold lwd-btn-primary inline-flex items-center gap-2 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Create Recruiter
        </motion.button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatSparkCard
          index={0}
          icon={Users}
          label="Created by You"
          value={recruiters.length}
          trend="Scoped"
          accentColor="var(--lwd-primary)"
          sparkData={[1, 1, 2, 2, Math.max(1, recruiters.length)]}
        />
        <StatSparkCard
          index={1}
          icon={UserCheck}
          label="Active Recruiters"
          value={activeCount}
          trend="Can Sign In"
          accentColor="#10b981"
          sparkData={[0, 1, 1, Math.max(1, activeCount), Math.max(1, activeCount)]}
        />
        <StatSparkCard
          index={2}
          icon={UserX}
          label="Disabled Access"
          value={disabledCount}
          trend="Suspended"
          accentColor="#f59e0b"
          sparkData={[0, 0, 1, disabledCount, disabledCount]}
        />
        <StatSparkCard
          index={3}
          icon={Sparkles}
          label="Total Actions"
          value={totalActions}
          trend="Tracked"
          accentColor="#8b5cf6"
          sparkData={[2, 4, 5, Math.max(2, totalActions), Math.max(2, totalActions)]}
        />
      </div>

      {loadError && (
        <div
          className="lwd-card p-4 border flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--lwd-danger) 8%, var(--lwd-surface))',
            borderColor: 'var(--lwd-danger)',
            color: 'var(--lwd-danger)',
          }}
        >
          <span className="font-semibold">{loadError}</span>
          <button
            type="button"
            onClick={loadRecruiters}
            className="px-3 py-1.5 rounded-lg font-bold lwd-btn-secondary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <MotionSection className="lwd-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--lwd-text-muted)' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your recruiters by name or email..."
            className="w-full pl-9 pr-3 py-2 text-xs lwd-input"
          />
        </div>

        <div className="flex items-center gap-2">
          {['All', 'Active', 'Disabled'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className="px-3.5 py-1.5 text-xs font-bold rounded-full border cursor-pointer"
              style={{
                backgroundColor: statusFilter === tab ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
                borderColor: statusFilter === tab ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                color: statusFilter === tab ? '#fff' : 'var(--lwd-text-secondary)',
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </MotionSection>

      {/* Created Recruiters List */}
      {loading ? (
        <div className="lwd-card p-8 text-center text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
          Loading recruiters created by you...
        </div>
      ) : filteredRecruiters.length === 0 ? (
        <EmptyState
          icon={UserPlus}
          title={recruiters.length === 0 ? 'No recruiters created by you yet' : 'No matching recruiters found'}
          description={
            recruiters.length === 0
              ? 'Create your first Recruiter account with login credentials. Only recruiters created by you will appear in this list.'
              : 'Try adjusting your search query or status filter.'
          }
          action={
            recruiters.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="px-4 py-2 text-xs font-bold lwd-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Create First Recruiter
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredRecruiters.map((rec) => {
            const id = rec._id || rec.id;
            const isActive = rec.status === 'Active';
            const initials = String(rec.name || 'RC')
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <MotionSection
                key={id}
                className="lwd-card lwd-card-hover p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-sm font-extrabold text-white shrink-0 shadow-sm"
                    style={{
                      background: isActive ? 'var(--lwd-sidebar-active-bg)' : 'var(--lwd-text-muted)',
                    }}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold font-display truncate" style={{ color: 'var(--lwd-text)' }}>
                        {rec.name}
                      </h3>
                      <span
                        className="text-[10px] font-bold px-2.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: isActive
                            ? 'var(--lwd-success-soft)'
                            : 'color-mix(in srgb, var(--lwd-warning) 16%, var(--lwd-surface))',
                          color: isActive ? 'var(--lwd-success)' : 'var(--lwd-warning)',
                        }}
                      >
                        {rec.status}
                      </span>
                    </div>

                    <p className="text-xs truncate" style={{ color: 'var(--lwd-text-secondary)' }}>
                      {rec.email}
                    </p>
                    <p
                      className="text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1"
                      style={{ color: 'var(--lwd-text-muted)' }}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Last Login: {rec.lastLoginAt ? new Date(rec.lastLoginAt).toLocaleString() : 'Never logged in yet'}
                      </span>
                      <span>
                        Created: {rec.createdAt ? new Date(rec.createdAt).toLocaleDateString() : 'Today'}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Activity Metrics + Creator Actions */}
                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span
                      className="px-2.5 py-1.5 rounded-xl border inline-flex items-center gap-1.5 font-semibold"
                      style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)', color: 'var(--lwd-text)' }}
                      title="Jobs posted by this recruiter"
                    >
                      <Briefcase className="w-3.5 h-3.5" style={{ color: 'var(--lwd-primary)' }} />
                      {rec.activity?.jobsCount || 0} Jobs
                    </span>
                    <span
                      className="px-2.5 py-1.5 rounded-xl border inline-flex items-center gap-1.5 font-semibold"
                      style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)', color: 'var(--lwd-text)' }}
                      title="Candidates shortlisted by this recruiter"
                    >
                      <BookmarkCheck className="w-3.5 h-3.5" style={{ color: '#10b981' }} />
                      {rec.activity?.shortlistsCount || 0} Shortlists
                    </span>
                    <span
                      className="px-2.5 py-1.5 rounded-xl border inline-flex items-center gap-1.5 font-semibold"
                      style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)', color: 'var(--lwd-text)' }}
                      title="Candidate contacts unlocked by this recruiter"
                    >
                      <Unlock className="w-3.5 h-3.5" style={{ color: '#8b5cf6' }} />
                      {rec.activity?.unlocksCount || 0} Unlocks
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(rec)}
                      className="px-3 py-1.5 text-xs font-bold lwd-btn-secondary inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => openResetModal(rec)}
                      className="px-3 py-1.5 text-xs font-bold lwd-btn-secondary inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Reset Password
                    </button>
                    <button
                      type="button"
                      disabled={togglingId === id}
                      onClick={() => handleToggleStatus(rec)}
                      className="px-3 py-1.5 text-xs font-bold rounded-xl border inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      style={{
                        backgroundColor: isActive
                          ? 'color-mix(in srgb, var(--lwd-danger) 10%, var(--lwd-surface))'
                          : 'var(--lwd-success-soft)',
                        borderColor: isActive ? 'var(--lwd-danger)' : 'var(--lwd-success)',
                        color: isActive ? 'var(--lwd-danger)' : 'var(--lwd-success)',
                      }}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {isActive ? 'Disable' : 'Activate'}
                    </button>
                  </div>
                </div>
              </MotionSection>
            );
          })}
        </div>
      )}

      {/* Create Recruiter Modal */}
      <AnimatePresence>
        {createOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={LWD_SPRING_SNAPPY}
              className="w-full max-w-md lwd-card p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    Create Recruiter Account
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                    Set credentials so this recruiter can sign in to the Recruiter Portal immediately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                  style={{ color: 'var(--lwd-text-muted)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="font-bold mb-1 block" style={{ color: 'var(--lwd-text-secondary)' }}>
                    Recruiter Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={createForm.name}
                    onChange={(e) => {
                      const cleaned = capitalizeFirst(e.target.value.replace(/\d+/g, ''));
                      setCreateForm((prev) => ({ ...prev, name: cleaned }));
                    }}
                    placeholder="e.g. Kavya Deshmukh"
                    className="w-full px-3 py-2 lwd-input"
                  />
                </div>

                <div>
                  <label className="font-bold mb-1 block" style={{ color: 'var(--lwd-text-secondary)' }}>
                    Work Email (Login Username)
                  </label>
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="e.g. kavya.recruiter@company.com"
                    className="w-full px-3 py-2 lwd-input"
                  />
                </div>

                <div>
                  <label className="font-bold mb-1 block" style={{ color: 'var(--lwd-text-secondary)' }}>
                    Password (min 8 chars)
                  </label>
                  <div className="relative">
                    <input
                      type={showCreatePwd ? 'text' : 'password'}
                      required
                      value={createForm.password}
                      onChange={(e) => setCreateForm((prev) => ({ ...prev, password: e.target.value }))}
                      placeholder="Enter password (min 8 characters)"
                      className="w-full px-3 pr-10 py-2 lwd-input font-mono-code"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCreatePwd((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                      style={{ color: 'var(--lwd-text-muted)' }}
                    >
                      {showCreatePwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="px-3.5 py-2 text-xs font-semibold lwd-btn-secondary cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingCreate}
                    className="px-4 py-2 text-xs font-bold lwd-btn-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {submittingCreate ? 'Creating...' : 'Create & Show Credentials'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Recruiter Details Modal */}
      <AnimatePresence>
        {editTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={LWD_SPRING_SNAPPY}
              className="w-full max-w-md lwd-card p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    Edit Recruiter Details
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                    Update name or work email for <strong>{editTarget.name}</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                  style={{ color: 'var(--lwd-text-muted)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="font-bold mb-1 block" style={{ color: 'var(--lwd-text-secondary)' }}>
                    Recruiter Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => {
                      const cleaned = capitalizeFirst(e.target.value.replace(/\d+/g, ''));
                      setEditForm((prev) => ({ ...prev, name: cleaned }));
                    }}
                    placeholder="e.g. Kavya Deshmukh"
                    className="w-full px-3 py-2 lwd-input"
                  />
                </div>

                <div>
                  <label className="font-bold mb-1 block" style={{ color: 'var(--lwd-text-secondary)' }}>
                    Work Email (Login Username)
                  </label>
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="e.g. kavya.recruiter@company.com"
                    className="w-full px-3 py-2 lwd-input"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditTarget(null)}
                    className="px-3.5 py-2 text-xs font-semibold lwd-btn-secondary cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingEdit}
                    className="px-4 py-2 text-xs font-bold lwd-btn-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {submittingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Creator Reset Password Modal */}
      <AnimatePresence>
        {resetTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={LWD_SPRING_SNAPPY}
              className="w-full max-w-md lwd-card p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    Reset Recruiter Password
                  </h2>
                  <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                    Set a new login password for <strong>{resetTarget.name}</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                  style={{ color: 'var(--lwd-text-muted)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleResetPasswordSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="font-bold mb-1 block" style={{ color: 'var(--lwd-text-secondary)' }}>
                    New Password (min 8 chars)
                  </label>
                  <div className="relative">
                    <input
                      type={showResetPwd ? 'text' : 'password'}
                      required
                      value={resetPasswordVal}
                      onChange={(e) => setResetPasswordVal(e.target.value)}
                      placeholder="Enter new password"
                      className="w-full px-3 pr-10 py-2 lwd-input font-mono-code"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPwd((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                      style={{ color: 'var(--lwd-text-muted)' }}
                    >
                      {showResetPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setResetTarget(null)}
                    className="px-3.5 py-2 text-xs font-semibold lwd-btn-secondary cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReset}
                    className="px-4 py-2 text-xs font-bold lwd-btn-primary inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    {submittingReset ? 'Saving...' : 'Save Password'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* One-Time Share Credentials Modal */}
      <AnimatePresence>
        {credentialsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={LWD_SPRING_SNAPPY}
              className="w-full max-w-md lwd-card p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    {credentialsModal.title}
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                    Share these credentials with <strong>{credentialsModal.name}</strong>. For security, this password will not be shown again once closed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCredentialsModal(null)}
                  className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                  style={{ color: 'var(--lwd-text-muted)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                className="p-4 rounded-xl border space-y-2.5 text-xs"
                style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span style={{ color: 'var(--lwd-text-muted)' }}>Login URL</span>
                  <span className="font-mono-code font-semibold truncate" style={{ color: 'var(--lwd-text)' }}>
                    {window.location.origin}/login
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span style={{ color: 'var(--lwd-text-muted)' }}>Work Email</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('email', credentialsModal.email)}
                    className="font-mono-code font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    style={{ color: 'var(--lwd-text)' }}
                  >
                    {credentialsModal.email}
                    {copiedKey === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 opacity-60" />}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span style={{ color: 'var(--lwd-text-muted)' }}>Password</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('pwd', credentialsModal.password)}
                    className="font-mono-code font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    style={{ color: 'var(--lwd-primary)' }}
                  >
                    {credentialsModal.password}
                    {copiedKey === 'pwd' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 opacity-60" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'bundle',
                      `LWD Recruiter Portal Login\nURL: ${window.location.origin}/login\nEmail: ${credentialsModal.email}\nPassword: ${credentialsModal.password}`
                    )
                  }
                  className="px-4 py-2 text-xs font-bold lwd-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'bundle' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedKey === 'bundle' ? 'Copied Credentials' : 'Copy Credentials'}
                </button>
                <button
                  type="button"
                  onClick={() => setCredentialsModal(null)}
                  className="px-3.5 py-2 text-xs font-semibold lwd-btn-secondary cursor-pointer"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
