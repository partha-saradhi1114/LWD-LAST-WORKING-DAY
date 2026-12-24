import { useEffect, useState } from 'react';
import { FileText, ShieldAlert, CheckCircle2, Download, Loader2 } from 'lucide-react';
import Modal from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { candidateApi } from '../../services/api';

export default function ResumePreviewModal({ open, onClose, candidate }) {
  const { permissions } = useAuth();
  const { backendConnected } = useWorkspace();
  const [resumePayload, setResumePayload] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !candidate || !backendConnected || !permissions.viewResumes) {
      setResumePayload(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    candidateApi
      .viewResume(candidate.id)
      .then((res) => {
        if (!cancelled) setResumePayload(res.data || null);
      })
      .catch(() => {
        if (!cancelled) setResumePayload(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, candidate?.id, backendConnected, permissions.viewResumes]);

  if (!candidate) return null;

  const allowedByRole = permissions.viewResumes;
  const allowedByConsent = candidate.consent?.allowResumeView;
  const hasResume = candidate.resumeAvailable;

  const summary = resumePayload?.summary ?? candidate.summary;
  const employmentHistory = resumePayload?.employmentHistory ?? candidate.employmentHistory ?? [];
  const educationList = resumePayload?.educationList ?? candidate.educationList ?? [];
  const certifications = resumePayload?.certifications ?? candidate.certifications ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Resume Preview — ${candidate.name}`}
      subtitle={`Job360 Reference: ${candidate.job360CandidateId} • Consent-Gated Access`}
      maxWidth="max-w-3xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-bold lwd-btn-primary cursor-pointer"
        >
          Close Preview
        </button>
      }
    >
      {!allowedByRole ? (
        <div
          className="p-5 rounded-xl flex items-start gap-3 text-sm"
          style={{ backgroundColor: 'var(--lwd-danger-soft)', color: 'var(--lwd-danger)' }}
        >
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Role Authorization Required</p>
            <p className="text-xs mt-1">Your current RBAC role does not permit viewing candidate resumes.</p>
          </div>
        </div>
      ) : !allowedByConsent || !hasResume ? (
        <div
          className="p-5 rounded-xl flex items-start gap-3 text-sm"
          style={{ backgroundColor: 'var(--lwd-warning-soft)', color: 'var(--lwd-warning)' }}
        >
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Resume Restricted by Candidate Consent Preferences</p>
            <p className="text-xs mt-1">
              {candidate.name} has restricted automated resume preview on Job360 or has not uploaded a public file.
              You may request direct sharing after unlocking contact details (if permitted).
            </p>
          </div>
        </div>
      ) : loading ? (
        <div className="p-8 flex items-center justify-center gap-2 text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
          <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--lwd-primary)' }} />
          Verifying candidate resume consent...
        </div>
      ) : (
        <div className="space-y-4">
          <div
            className="p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
          >
            <span className="flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="w-4 h-4" /> Candidate consent verified for LWD employer preview
            </span>
            <span className="inline-flex items-center gap-1 font-semibold">
              <Download className="w-3.5 h-3.5" /> Cloudinary Protected Document Reference
            </span>
          </div>

          <div
            className="p-6 rounded-xl border space-y-4"
            style={{ backgroundColor: 'var(--lwd-surface)', borderColor: 'var(--lwd-border)' }}
          >
            <div className="border-b pb-3" style={{ borderColor: 'var(--lwd-border)' }}>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                    {candidate.name}
                  </h4>
                  <p className="text-sm font-semibold" style={{ color: 'var(--lwd-primary)' }}>
                    {candidate.designation}
                  </p>
                </div>
                <FileText className="w-8 h-8 opacity-40" style={{ color: 'var(--lwd-text)' }} />
              </div>
              <p className="text-xs mt-2" style={{ color: 'var(--lwd-text-muted)' }}>
                {candidate.location} • {candidate.experienceYears} Years Experience • {candidate.availability}
              </p>
            </div>

            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--lwd-text-muted)' }}>
                Professional Summary
              </h5>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--lwd-text-secondary)' }}>
                {summary}
              </p>
            </div>

            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--lwd-text-muted)' }}>
                Experience
              </h5>
              <div className="space-y-2.5">
                {employmentHistory.map((job, idx) => (
                  <div key={idx} className="text-xs">
                    <div className="flex justify-between font-bold" style={{ color: 'var(--lwd-text)' }}>
                      <span>
                        {job.title} — {job.company}
                      </span>
                      <span style={{ color: 'var(--lwd-text-muted)' }}>{job.period}</span>
                    </div>
                    <p className="mt-0.5" style={{ color: 'var(--lwd-text-secondary)' }}>
                      {job.highlights}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--lwd-text-muted)' }}>
                Education & Certifications
              </h5>
              {educationList.map((ed, idx) => (
                <p key={idx} className="text-xs" style={{ color: 'var(--lwd-text-secondary)' }}>
                  • <strong>{ed.degree}</strong>, {ed.institution} ({ed.year})
                </p>
              ))}
              {certifications.length > 0 && (
                <p className="text-xs mt-1.5" style={{ color: 'var(--lwd-accent-text)' }}>
                  Certifications: {certifications.join(' • ')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
