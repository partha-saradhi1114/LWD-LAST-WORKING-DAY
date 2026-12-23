import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  Users,
  Bell,
  Lock,
  RefreshCw,
  PlugZap,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { ROLE_PERMISSIONS } from '../data/previewData';
import { LWD_SPRING_SNAPPY } from '../components/motion/motionTokens';
import { authApi } from '../services/api';

export default function SettingsPage() {
  const { user, permissions } = useAuth();
  const {
    teamUsers,
    loginActivity,
    job360Config,
    setJob360Config,
    saveJob360Config,
    syncLogs,
    triggerJob360SandboxSync,
    notify,
  } = useWorkspace();

  const [searchParams, setSearchParams] = useSearchParams();
  const validTabs = ['account', 'team', 'notifications', 'job360'];
  const requestedTab = searchParams.get('tab');
  const [tab, setTab] = useState(() => (validTabs.includes(requestedTab) ? requestedTab : 'account'));
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [showPwd, setShowPwd] = useState({ current: false, next: false });
  const [savingPassword, setSavingPassword] = useState(false);

  const notifStorageKey = `lwd_notif_prefs_${user?.id || 'default'}`;
  const [notifPrefs, setNotifPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem(notifStorageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore invalid localStorage value
    }
    return {
      newApplications: true,
      immediateLwdAlerts: true,
      syncFailureAlerts: true,
      creditLowWarning: true,
    };
  });

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t && validTabs.includes(t) && t !== tab) {
      setTab(t);
    }
  }, [searchParams]);

  const handleSelectTab = (nextTab) => {
    setTab(nextTab);
    setSearchParams(nextTab === 'account' ? {} : { tab: nextTab }, { replace: true });
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
      notify('Current password is required.', 'error');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      notify('New password must be at least 8 characters.', 'error');
      return;
    }
    if (passwordForm.currentPassword === passwordForm.newPassword) {
      notify('New password must be different from your current password.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await authApi.changePassword(passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '' });
      notify('Password updated successfully.');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveJob360 = () => {
    const urlPattern = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
    if (!urlPattern.test(String(job360Config.apiBaseUrl || '').trim())) {
      notify('Job360 API Base URL must start with http:// or https://', 'error');
      return;
    }
    if (!urlPattern.test(String(job360Config.webhookUrl || '').trim())) {
      notify('Webhook Receiver URL must start with http:// or https://', 'error');
      return;
    }
    saveJob360Config(job360Config);
  };

  const employerMembers = teamUsers.filter((m) => m.role !== 'Recruiter');
  const recruiterMembers = teamUsers.filter((m) => m.role === 'Recruiter');
  const signInSummary = loginActivity || {
    employerAccounts: employerMembers.length,
    employerSignedIn: employerMembers.filter((m) => m.lastLogin && m.lastLogin !== 'Never').length,
    employerTotalLogins: employerMembers.reduce((s, m) => s + Number(m.loginCount || 0), 0),
    recruiterAccounts: recruiterMembers.length,
    recruiterSignedIn: recruiterMembers.filter((m) => m.lastLogin && m.lastLogin !== 'Never').length,
    recruiterTotalLogins: recruiterMembers.reduce((s, m) => s + Number(m.loginCount || 0), 0),
    recentLogins: teamUsers
      .filter((m) => m.lastLoginAt || (m.lastLogin && m.lastLogin !== 'Never'))
      .sort((a, b) => new Date(b.lastLoginAt || 0) - new Date(a.lastLoginAt || 0))
      .map((m) => ({
        id: `last-${m.id}`,
        name: m.name,
        email: m.email,
        role: m.role,
        timestamp: m.lastLoginAt || null,
        displayTime: m.lastLogin,
      })),
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
          Workspace Settings & Job360 Integration
        </h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
          Manage your employer account, team roles, notification preferences, and integrations
        </p>
      </div>

      {/* Settings Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'account', label: 'Account & Security', icon: Lock },
          { id: 'team', label: 'Users & RBAC Roles', icon: Users },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'job360', label: 'Job360 Integration', icon: PlugZap },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;

          return (
            <motion.button
              key={t.id}
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => handleSelectTab(t.id)}
              className="relative px-4 py-2 text-xs font-bold rounded-xl border flex items-center gap-2 cursor-pointer overflow-hidden"
              style={{
                backgroundColor: active ? 'transparent' : 'var(--lwd-surface)',
                borderColor: active ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                color: active ? '#fff' : 'var(--lwd-text-secondary)',
              }}
            >
              {active && (
                <motion.span
                  layoutId="lwd-settings-tab-pill"
                  transition={LWD_SPRING_SNAPPY}
                  className="absolute inset-0 rounded-xl pointer-events-none"
                  style={{ backgroundColor: 'var(--lwd-primary)' }}
                />
              )}
              <Icon className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">{t.label}</span>
            </motion.button>
          );
        })}
      </div>

      {tab === 'account' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="lwd-card p-5 space-y-3 text-xs">
            <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
              Signed-In Profile
            </h2>
            <p><strong>Name:</strong> {user?.name}</p>
            <p><strong>Email:</strong> {user?.email}</p>
            <p><strong>Role:</strong> {user?.role}</p>
            <p><strong>OTP Status:</strong> Verified</p>
          </div>

          <form
            onSubmit={handleChangePassword}
            className="lwd-card p-5 space-y-3 text-xs"
          >
            <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
              Password & Session Security
            </h2>
            <div className="relative">
              <input
                type={showPwd.current ? 'text' : 'password'}
                required
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))}
                placeholder="Current Password"
                className="w-full px-3 pr-10 py-2 lwd-input"
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => ({ ...s, current: !s.current }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--lwd-text-muted)' }}
                aria-label="Toggle current password visibility"
              >
                {showPwd.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="relative">
              <input
                type={showPwd.next ? 'text' : 'password'}
                required
                minLength={8}
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                placeholder="New Password (min 8 chars)"
                className="w-full px-3 pr-10 py-2 lwd-input"
              />
              <button
                type="button"
                onClick={() => setShowPwd((s) => ({ ...s, next: !s.next }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                style={{ color: 'var(--lwd-text-muted)' }}
                aria-label="Toggle new password visibility"
              >
                {showPwd.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="submit"
              disabled={savingPassword}
              className="px-4 py-2 font-bold lwd-btn-primary cursor-pointer disabled:opacity-60"
            >
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      )}

      {tab === 'team' && (
        <div className="space-y-5">
          {/* Employer vs Recruiter Sign-In Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="lwd-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-text-muted)' }}>
                Employer Sign-Ins
              </p>
              <p className="text-xl font-extrabold font-display mt-1" style={{ color: 'var(--lwd-text)' }}>
                {signInSummary.employerSignedIn} / {signInSummary.employerAccounts}
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--lwd-primary)' }}>
                {signInSummary.employerTotalLogins} total Employer logins
              </p>
            </div>
            <div className="lwd-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-text-muted)' }}>
                Recruiter Sign-Ins
              </p>
              <p className="text-xl font-extrabold font-display mt-1" style={{ color: 'var(--lwd-text)' }}>
                {signInSummary.recruiterSignedIn} / {signInSummary.recruiterAccounts}
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--lwd-secondary)' }}>
                {signInSummary.recruiterTotalLogins} total Recruiter logins
              </p>
            </div>
            <div className="lwd-card p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--lwd-text-muted)' }}>
                Total Workspace Sign-Ins
              </p>
              <p className="text-xl font-extrabold font-display mt-1" style={{ color: 'var(--lwd-text)' }}>
                {signInSummary.employerSignedIn + signInSummary.recruiterSignedIn} / {teamUsers.length}
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                Users who have signed in at least once
              </p>
            </div>
          </div>

          <div className="lwd-card p-5 overflow-x-auto">
            <h2 className="text-base font-bold font-display mb-3" style={{ color: 'var(--lwd-text)' }}>
              Team Members & RBAC Access Matrix
            </h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-muted)' }}>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Sign-Ins</th>
                  <th className="py-2">Last Login</th>
                </tr>
              </thead>
              <tbody>
                {teamUsers.map((u) => (
                  <tr key={u.id} className="lwd-table-row border-b last:border-b-0" style={{ borderColor: 'var(--lwd-border)' }}>
                    <td className="py-2.5 pr-4 font-bold">{u.name}</td>
                    <td className="py-2.5 pr-4 font-mono-code">{u.email}</td>
                    <td className="py-2.5 pr-4">
                      <span className="px-2 py-0.5 rounded-full font-bold" style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">{u.status}</td>
                    <td className="py-2.5 pr-4 font-mono-code font-semibold">{u.loginCount ?? 0}</td>
                    <td className="py-2.5 text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                      {u.lastLogin || 'Never'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Recent Sign-In Activity */}
          <div className="lwd-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
                Recent Sign-In Activity
              </h3>
              <span className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                Employer & Recruiter portal logins
              </span>
            </div>
            {(signInSummary.recentLogins || []).length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                No sign-ins recorded yet.
              </p>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--lwd-border)' }}>
                {signInSummary.recentLogins.slice(0, 10).map((entry) => {
                  const isRec = entry.role === 'Recruiter';
                  return (
                    <div key={entry.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold truncate" style={{ color: 'var(--lwd-text)' }}>
                          {entry.name}
                        </span>
                        <span className="text-[11px] font-mono-code truncate" style={{ color: 'var(--lwd-text-muted)' }}>
                          {entry.email}
                        </span>
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: isRec ? 'var(--lwd-accent-soft)' : 'var(--lwd-success-soft)',
                            color: isRec ? 'var(--lwd-accent-text)' : 'var(--lwd-success)',
                          }}
                        >
                          {isRec ? 'Recruiter' : `Employer (${entry.role})`}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono-code" style={{ color: 'var(--lwd-text-muted)' }}>
                        {entry.timestamp ? new Date(entry.timestamp).toLocaleString() : entry.displayTime || '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Role Permission Matrix */}
          <div className="lwd-card p-5 overflow-x-auto">
            <h3 className="text-sm font-bold font-display mb-3" style={{ color: 'var(--lwd-text)' }}>
              RBAC Role Permission Matrix
            </h3>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-muted)' }}>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-3">Candidates</th>
                  <th className="py-2 pr-3">Resumes</th>
                  <th className="py-2 pr-3">Unlock Contacts</th>
                  <th className="py-2 pr-3">Jobs</th>
                  <th className="py-2 pr-3">Billing</th>
                  <th className="py-2">Job360 API</th>
                </tr>
              </thead>
              <tbody>
                {Object.values(ROLE_PERMISSIONS)
                  .filter((rp) => rp.label === 'Company Admin' || rp.label === 'Recruiter')
                  .map((rp) => (
                  <tr key={rp.label} className="lwd-table-row border-b last:border-b-0" style={{ borderColor: 'var(--lwd-border)' }}>
                    <td className="py-2.5 pr-4 font-bold">{rp.label}</td>
                    {[
                      rp.viewCandidates,
                      rp.viewResumes,
                      rp.unlockContacts,
                      rp.manageJobs,
                      rp.manageBilling,
                      rp.manageJob360Api,
                    ].map((allowed, idx) => (
                      <td key={idx} className="py-2.5 pr-3 font-bold" style={{ color: allowed ? 'var(--lwd-success)' : 'var(--lwd-text-muted)' }}>
                        {allowed ? 'Allowed' : '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="lwd-card p-5 max-w-xl space-y-3 text-xs">
          <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
            Employer Notification Preferences
          </h2>
          {Object.entries({
            newApplications: 'New Job360 candidate applications',
            immediateLwdAlerts: 'Immediate joiner / <=15d LWD candidate alerts',
            syncFailureAlerts: 'Job360 API synchronization errors',
            creditLowWarning: 'Low contact-unlock credit threshold warnings',
          }).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between p-3 rounded-xl border cursor-pointer" style={{ borderColor: 'var(--lwd-border)' }}>
              <span className="font-semibold">{label}</span>
              <input
                type="checkbox"
                checked={notifPrefs[key]}
                onChange={() => {
                  setNotifPrefs((prev) => {
                    const next = { ...prev, [key]: !prev[key] };
                    try {
                      localStorage.setItem(notifStorageKey, JSON.stringify(next));
                    } catch {
                      // Ignore storage quota errors
                    }
                    return next;
                  });
                  notify('Notification preference saved.');
                }}
              />
            </label>
          ))}
        </div>
      )}

      {tab === 'job360' && (
        <div className="space-y-5">
          {!permissions.manageJob360Api ? (
            <div className="lwd-card p-6 flex items-start gap-3 text-xs" style={{ color: 'var(--lwd-danger)' }}>
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-bold text-sm">Administrator Access Required</p>
                <p className="mt-1">
                  Job360 API credentials, webhook endpoints, and synchronization triggers are restricted to
                  Super Admin and Company Admin roles.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="lwd-card p-5 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
                        Job360 → LWD Integration Service
                      </h2>
                      <span
                        className="px-2.5 py-0.5 rounded-full font-bold text-[10px]"
                        style={{
                          backgroundColor: job360Config.connected ? 'var(--lwd-success-soft)' : 'var(--lwd-warning-soft)',
                          color: job360Config.connected ? 'var(--lwd-success)' : 'var(--lwd-warning)',
                        }}
                      >
                        {job360Config.mode}
                      </span>
                    </div>
                    <p className="mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                      Separated integration layer ready for live Job360 REST credentials and signed webhooks.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={triggerJob360SandboxSync}
                    className="px-4 py-2 font-bold lwd-btn-primary flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Run Duplicate-Safe Sync
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold mb-1">Job360 REST API Base URL</label>
                    <input
                      value={job360Config.apiBaseUrl}
                      onChange={(e) => setJob360Config((p) => ({ ...p, apiBaseUrl: e.target.value }))}
                      className="w-full px-3 py-2 font-mono-code lwd-input"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">LWD Webhook Receiver URL</label>
                    <input
                      value={job360Config.webhookUrl}
                      onChange={(e) => setJob360Config((p) => ({ ...p, webhookUrl: e.target.value }))}
                      className="w-full px-3 py-2 font-mono-code lwd-input"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--lwd-border)' }}>
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={job360Config.enforceConsent}
                      onChange={(e) =>
                        setJob360Config((p) => ({ ...p, enforceConsent: e.target.checked }))
                      }
                    />
                    <ShieldCheck className="w-4 h-4" style={{ color: 'var(--lwd-success)' }} />
                    Enforce Candidate Consent & Visibility Filter Before Upsert
                  </label>

                  <button
                    type="button"
                    onClick={handleSaveJob360}
                    className="px-4 py-2 font-bold rounded-xl border cursor-pointer"
                    style={{ borderColor: 'var(--lwd-border-strong)', color: 'var(--lwd-primary)' }}
                  >
                    Save Endpoint Config
                  </button>
                </div>
              </div>

              {/* Sync Logs Table */}
              <div className="lwd-card p-5 overflow-x-auto">
                <h3 className="text-sm font-bold font-display mb-3" style={{ color: 'var(--lwd-text)' }}>
                  Synchronization & Error Logs
                </h3>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b" style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-muted)' }}>
                      <th className="py-2 pr-4">Timestamp</th>
                      <th className="py-2 pr-4">Mode</th>
                      <th className="py-2 pr-4">Upserted</th>
                      <th className="py-2 pr-4">Consent Skipped</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {syncLogs.map((log) => (
                      <tr key={log.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--lwd-border)' }}>
                        <td className="py-2.5 pr-4 font-mono-code">{log.timestamp}</td>
                        <td className="py-2.5 pr-4 font-semibold">{log.mode}</td>
                        <td className="py-2.5 pr-4 font-bold">{log.upserted}</td>
                        <td className="py-2.5 pr-4">{log.skippedConsent}</td>
                        <td className="py-2.5 pr-4">
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
                            style={{
                              backgroundColor: log.errors > 0 ? 'var(--lwd-warning-soft)' : 'var(--lwd-success-soft)',
                              color: log.errors > 0 ? 'var(--lwd-warning)' : 'var(--lwd-success)',
                            }}
                          >
                            <CheckCircle2 className="w-3 h-3" /> {log.status}
                          </span>
                        </td>
                        <td className="py-2.5" style={{ color: 'var(--lwd-text-secondary)' }}>
                          {log.message}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
