import { useState } from 'react';
import { Unlock, Phone, Mail, ShieldCheck, AlertTriangle, Gem } from 'lucide-react';
import Modal from '../common/Modal';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useAuth } from '../../context/AuthContext';

export default function UnlockContactModal({ open, onClose, candidate }) {
  const { candidates, credits, isContactUnlocked, unlockCandidateContact } = useWorkspace();
  const { permissions } = useAuth();
  const [unlocking, setUnlocking] = useState(false);

  if (!candidate) return null;

  const liveCandidate = candidates.find((c) => String(c.id) === String(candidate.id)) || candidate;
  const unlocked = isContactUnlocked(liveCandidate.id);
  const consentAllowed = liveCandidate.consent?.allowContactUnlock;

  const handleUnlock = async () => {
    if (unlocking || unlocked) return;
    setUnlocking(true);
    try {
      await unlockCandidateContact(liveCandidate.id);
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={unlocked ? `Contact Details — ${liveCandidate.name}` : `Unlock Contact — ${liveCandidate.name}`}
      subtitle={`Job360 ID: ${liveCandidate.job360CandidateId} • Duplicate-Safe Credit Policy`}
      maxWidth="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text)' }}
          >
            Close
          </button>
          {!unlocked && permissions.unlockContacts && consentAllowed && (
            <button
              type="button"
              disabled={unlocking}
              onClick={handleUnlock}
              className="px-4 py-2 text-xs font-bold lwd-btn-primary flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Unlock className="w-3.5 h-3.5" />
              {unlocking ? 'Unlocking...' : 'Confirm Unlock (1 Credit)'}
            </button>
          )}
        </>
      }
    >
      {unlocked ? (
        <div className="space-y-3">
          <div
            className="p-3 rounded-xl text-xs font-semibold flex items-center gap-2"
            style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
          >
            <ShieldCheck className="w-4 h-4" /> Contact already unlocked — future views cost 0 credits.
          </div>
          <div
            className="p-4 rounded-xl border space-y-2.5 text-sm"
            style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
          >
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4" style={{ color: 'var(--lwd-primary)' }} />
              <span className="font-mono-code text-xs font-bold" style={{ color: 'var(--lwd-text)' }}>
                {liveCandidate.unlockedEmail || 'Available in Contact Activity'}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4" style={{ color: 'var(--lwd-primary)' }} />
              <span className="font-mono-code text-xs font-bold" style={{ color: 'var(--lwd-text)' }}>
                {liveCandidate.unlockedPhone || 'Available in Contact Activity'}
              </span>
            </div>
          </div>
        </div>
      ) : !permissions.unlockContacts ? (
        <div
          className="p-4 rounded-xl text-xs flex items-start gap-2.5"
          style={{ backgroundColor: 'var(--lwd-danger-soft)', color: 'var(--lwd-danger)' }}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Your role does not have permission to unlock candidate contacts. Ask a Recruiter or Admin.</span>
        </div>
      ) : !consentAllowed ? (
        <div
          className="p-4 rounded-xl text-xs flex items-start gap-2.5"
          style={{ backgroundColor: 'var(--lwd-warning-soft)', color: 'var(--lwd-warning)' }}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Candidate consent on Job360 currently restricts direct contact unlocking.</span>
        </div>
      ) : (
        <div className="space-y-3 text-xs" style={{ color: 'var(--lwd-text-secondary)' }}>
          <div
            className="p-3.5 rounded-xl border space-y-1.5"
            style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
          >
            <p>
              <strong>Masked Email:</strong> <span className="font-mono-code">{liveCandidate.maskedEmail}</span>
            </p>
            <p>
              <strong>Masked Phone:</strong> <span className="font-mono-code">{liveCandidate.maskedPhone}</span>
            </p>
          </div>
          <div className="flex items-center justify-between p-3 rounded-xl border" style={{ borderColor: 'var(--lwd-border)' }}>
            <span className="flex items-center gap-1.5 font-semibold">
              <Gem className="w-4 h-4" style={{ color: 'var(--lwd-primary)' }} /> Available Credits
            </span>
            <span className="font-extrabold font-mono-code text-sm" style={{ color: 'var(--lwd-text)' }}>
              {credits} → {Math.max(0, credits - 1)}
            </span>
          </div>
          <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
            Credit deduction happens only once per candidate per company. Repeated views are free.
          </p>
        </div>
      )}
    </Modal>
  );
}
