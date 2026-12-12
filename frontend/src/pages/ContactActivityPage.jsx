import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, Mail, Unlock, Eye, MessageSquare } from 'lucide-react';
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
  const { contacts, candidates, updateContactFollowUp } = useWorkspace();
  const [editingId, setEditingId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
            Contact Activity & Unlock Ledger
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
            Audit trail of unlocked Job360 contacts, credit deductions, and recruiter follow-up status
          </p>
        </div>

        <div
          className="px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-2"
          style={{ backgroundColor: 'var(--lwd-surface)', borderColor: 'var(--lwd-border)' }}
        >
          <Unlock className="w-4 h-4" style={{ color: 'var(--lwd-primary)' }} />
          <span>{contacts.length} Unique Contacts Unlocked</span>
        </div>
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
            const cand = candidates.find((c) => c.id === rec.candidateId);
            if (!cand) return null;

            return (
              <div key={rec.id} className="lwd-card p-5 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-white"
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
                        <span className="inline-flex items-center gap-1" style={{ color: 'var(--lwd-text)' }}>
                          <Mail className="w-3.5 h-3.5" style={{ color: 'var(--lwd-primary)' }} />
                          {cand.unlockedEmail}
                        </span>
                        <span className="inline-flex items-center gap-1" style={{ color: 'var(--lwd-text)' }}>
                          <Phone className="w-3.5 h-3.5" style={{ color: 'var(--lwd-primary)' }} />
                          {cand.unlockedPhone}
                        </span>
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
                    <div className="w-full flex items-center gap-2">
                      <input
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        className="flex-1 px-3 py-1.5 text-xs lwd-input"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateContactFollowUp(rec.id, { lastNote: noteDraft });
                          setEditingId(null);
                        }}
                        className="px-3 py-1.5 font-bold lwd-btn-primary cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <>
                      <span style={{ color: 'var(--lwd-text-secondary)' }}>
                        <strong>Follow-up Note:</strong> {rec.lastNote}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(rec.id);
                          setNoteDraft(rec.lastNote);
                        }}
                        className="font-bold hover:underline cursor-pointer"
                        style={{ color: 'var(--lwd-primary)' }}
                      >
                        Update Note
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
