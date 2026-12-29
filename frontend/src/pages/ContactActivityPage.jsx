import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, Mail, Unlock, Eye, MessageSquare, Copy } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import EmptyState from '../components/common/EmptyState';

const FOLLOW_UP_STATUSES = [
  'Unlocked — Pending Outreach',
  'Email Sent',
  'Awaiting Reply',
  'Interview Scheduled',
  'Offer Discussion',
  'Closed / Not Interested',
];

export default function ContactActivityPage() {
  const navigate = useNavigate();
  const { contacts, candidates, updateContactFollowUp, notify } = useWorkspace();
  const [editingId, setEditingId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingId, setSavingId] = useState(null);

  const copyValue = (label, value) => {
    if (!value) {
      notify(`No ${label.toLowerCase()} available to copy.`, 'error');
      return;
    }
    navigator.clipboard?.writeText(value);
    notify(`${label} copied to clipboard.`);
  };

  const handleSaveNote = async (recId) => {
    setSavingId(recId);
    const result = await updateContactFollowUp(recId, { lastNote: noteDraft.trim() });
    setSavingId(null);
    if (result?.ok !== false) {
      setEditingId(null);
    }
  };

  const interviewsCount = contacts.filter((c) => c.followUpStatus === 'Interview Scheduled').length;
  const pendingCount = contacts.filter((c) => c.followUpStatus.includes('Awaiting') || c.followUpStatus.includes('Pending')).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
            Contact Activity & Unlock Ledger
          </h1>
        </div>

        <div
          className="px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-2"
          style={{ backgroundColor: 'var(--lwd-surface)', borderColor: 'var(--lwd-border)' }}
        >
          <Unlock className="w-4 h-4" style={{ color: 'var(--lwd-primary)' }} />
          <span>{contacts.length} Unique Contacts Unlocked</span>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {[
          { label: 'Total Unlocked Contacts', val: contacts.length },
          { label: 'Interviews Scheduled', val: interviewsCount },
          { label: 'Pending / Awaiting Reply', val: pendingCount },
        ].map((s) => (
          <div key={s.label} className="lwd-card p-4 flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
              {s.label}
            </span>
            <span className="text-xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
              {s.val}
            </span>
          </div>
        ))}
      </div>

      {contacts.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No candidate contacts unlocked yet"
          description="Unlock a candidate's verified phone & email from the Candidate Database to start outreach."
          action={
            <button
              type="button"
              onClick={() => navigate('/candidates')}
              className="px-4 py-2 text-xs font-bold lwd-btn-primary cursor-pointer"
            >
              Discover Candidates
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {contacts.map((rec) => {
            const cand = candidates.find((c) => c.id === rec.candidateId) || rec.candidateSnapshot;
            if (!cand) return null;
            const unlockedEmail =
              cand.unlockedEmail || cand.contactEmail || rec.candidateSnapshot?.unlockedEmail || 'Not Shared';
            const unlockedPhone =
              cand.unlockedPhone || cand.contactPhone || rec.candidateSnapshot?.unlockedPhone || 'Not Shared';

            return (
              <div key={rec.id} className="lwd-card lwd-card-hover p-5 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-white shrink-0"
                      style={{ backgroundColor: cand.avatarColor }}
                    >
                      {cand.initials}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/candidates/${cand.id}`)}
                          className="text-base font-extrabold font-display hover:underline cursor-pointer"
                          style={{ color: 'var(--lwd-text)' }}
                        >
                          {cand.name}
                        </button>
                        <span
                          className="text-[10px] font-mono-code font-bold px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                        >
                          {cand.job360CandidateId}
                        </span>
                      </div>
                      <p className="text-xs" style={{ color: 'var(--lwd-text-secondary)' }}>
                        {cand.designation} • Unlocked by {rec.unlockedBy} on {rec.unlockedAt}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 mt-1.5 text-xs font-mono-code">
                        <button
                          type="button"
                          onClick={() => copyValue('Email', unlockedEmail)}
                          className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
                          style={{ color: 'var(--lwd-text)' }}
                          title="Copy Email"
                        >
                          <Mail className="w-3.5 h-3.5" style={{ color: 'var(--lwd-primary)' }} />
                          {unlockedEmail}
                          <Copy className="w-3 h-3 opacity-50" />
                        </button>
                        <button
                          type="button"
                          onClick={() => copyValue('Phone', unlockedPhone)}
                          className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
                          style={{ color: 'var(--lwd-text)' }}
                          title="Copy Phone"
                        >
                          <Phone className="w-3.5 h-3.5" style={{ color: 'var(--lwd-primary)' }} />
                          {unlockedPhone}
                          <Copy className="w-3 h-3 opacity-50" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={rec.followUpStatus}
                      onChange={(e) =>
                        updateContactFollowUp(rec.id, { followUpStatus: e.target.value })
                      }
                      className="px-3 py-1.5 text-xs font-bold lwd-input"
                    >
                      {FOLLOW_UP_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => navigate(`/candidates/${cand.id}`)}
                      className="p-2 rounded-lg border cursor-pointer"
                      style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-primary)' }}
                      title="Open Profile"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div
                  className="p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2"
                  style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
                >
                  {editingId === rec.id ? (
                    <div className="w-full flex flex-wrap items-center gap-2">
                      <input
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && savingId !== rec.id) handleSaveNote(rec.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        placeholder="Add outreach/follow-up note (e.g., Called candidate, scheduled interview)..."
                        maxLength={2000}
                        className="flex-1 min-w-[200px] px-3 py-1.5 text-xs lwd-input"
                        autoFocus
                      />
                      <button
                        type="button"
                        disabled={savingId === rec.id}
                        onClick={() => handleSaveNote(rec.id)}
                        className="px-3 py-1.5 font-bold lwd-btn-primary cursor-pointer disabled:opacity-60"
                      >
                        {savingId === rec.id ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        disabled={savingId === rec.id}
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 font-semibold rounded-lg border cursor-pointer disabled:opacity-60"
                        style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <span style={{ color: 'var(--lwd-text-secondary)' }}>
                        <strong>Follow-up Note:</strong>{' '}
                        {rec.lastNote ? (
                          rec.lastNote
                        ) : (
                          <span className="italic" style={{ color: 'var(--lwd-text-muted)' }}>
                            No note added yet.
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(rec.id);
                          setNoteDraft(rec.lastNote || '');
                        }}
                        className="font-bold hover:underline cursor-pointer"
                        style={{ color: 'var(--lwd-primary)' }}
                      >
                        {rec.lastNote ? 'Update Note' : 'Add Note'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
