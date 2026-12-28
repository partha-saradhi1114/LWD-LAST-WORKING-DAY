import { useEffect, useState } from 'react';
import { FileText, ShieldAlert, CheckCircle2, Download, Loader2 } from 'lucide-react';
import Modal from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { candidateApi } from '../../services/api';

export default function ResumePreviewModal({ open, onClose, candidate }) {
  const { permissions } = useAuth();
  const { backendConnected, candidates, isContactUnlocked } = useWorkspace();
  const [resumePayload, setResumePayload] = useState(null);
  const [loading, setLoading] = useState(false);
  const [blobUrl, setBlobUrl] = useState(null);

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

  const rawResumeUrl = resumePayload?.resumeUrl ?? candidate?.resumeUrl;
  const validatedResumeUrl =
    typeof rawResumeUrl === 'string' && /^(https?:\/\/|\/|blob:|data:)/i.test(rawResumeUrl.trim())
      ? rawResumeUrl.trim()
      : null;

  useEffect(() => {
    if (!open || !validatedResumeUrl || !validatedResumeUrl.startsWith('/api/')) {
      setBlobUrl(null);
      return;
    }
    let cancelled = false;
    let objectUrl = null;
    const token = localStorage.getItem('lwd_token') || localStorage.getItem('token') || '';
    fetch(validatedResumeUrl, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load resume file');
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setBlobUrl(null);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, validatedResumeUrl]);

  const resumeUrl = validatedResumeUrl?.startsWith('/api/') ? blobUrl : validatedResumeUrl;

  if (!candidate) return null;

  const liveCandidate = candidates?.find((c) => String(c.id) === String(candidate.id)) || candidate;
  const allowedByRole = permissions.viewResumes;
  const allowedByConsent = liveCandidate.consent?.allowResumeView;
  const hasResume = liveCandidate.resumeAvailable;
  const contactUnlocked = isContactUnlocked?.(liveCandidate.id);

  const displayEmail = contactUnlocked
    ? liveCandidate.unlockedEmail || liveCandidate.contactEmail || liveCandidate.maskedEmail
    : liveCandidate.maskedEmail || 'Locked (Unlock Contact to View)';
  const displayPhone = contactUnlocked
    ? liveCandidate.unlockedPhone || liveCandidate.contactPhone || liveCandidate.maskedPhone
    : liveCandidate.maskedPhone || 'Locked (Unlock Contact to View)';
  const resumeFileName =
    resumePayload?.resumeFileName ??
    candidate.resumeFileName ??
    `${String(candidate.name || 'Candidate').replace(/\s+/g, '_')}_Resume.pdf`;

  const handleDownloadResume = () => {
    if (resumeUrl) {
      const a = document.createElement('a');
      a.href = resumeUrl;
      a.download = resumeFileName;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    const lines = [
      `${candidate.name}`,
      `${candidate.designation}${candidate.currentCompany ? ` | ${candidate.currentCompany}` : ''}`,
      `Location: ${candidate.location} | Experience: ${candidate.experienceYears} Years | Availability: ${candidate.availability}`,
      candidate.lwdDate ? `Verified LWD: ${candidate.lwdDate}` : '',
      `Email: ${displayEmail} | Phone: ${displayPhone}`,
      '',
      'PROFESSIONAL SUMMARY',
      candidate.summary || '-',
      '',
      'CORE SKILLS',
      (candidate.skills || []).join(', ') || '-',
      '',
      'WORK EXPERIENCE',
      ...(candidate.employmentHistory || []).flatMap((job) => [
        `${job.title} — ${job.company} (${job.period})`,
        `  • ${job.highlights}`,
      ]),
      '',
      'EDUCATION',
      ...(candidate.educationList || []).map(
        (ed) => `• ${ed.degree}, ${ed.institution} (${ed.year})`
      ),
      '',
      candidate.certifications?.length
        ? `CERTIFICATIONS\n• ${candidate.certifications.join('\n• ')}`
        : '',
      candidate.languages?.length ? `\nLANGUAGES: ${candidate.languages.join(', ')}` : '',
    ].filter((line) => line !== '');

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${String(candidate.name || 'Candidate').replace(/\s+/g, '_')}_Resume.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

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
        <>
          {allowedByRole && allowedByConsent && hasResume && (
            <button
              type="button"
              onClick={handleDownloadResume}
              className="px-4 py-2 text-xs font-bold lwd-btn-secondary inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Resume
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold lwd-btn-primary cursor-pointer"
          >
            Close Preview
          </button>
        </>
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
            <p className="text-xs mt-1">
              Your current RBAC role does not permit viewing candidate resumes.
            </p>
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
              {candidate.name} has restricted automated resume preview on Job360 or has not uploaded
              a public file. You may request direct sharing after unlocking contact details (if
              permitted).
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
          {/* Consent Verification Strip */}
          <div
            className="px-3.5 py-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
          >
            <span className="flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Candidate consent verified for LWD employer preview
            </span>
            <span className="inline-flex items-center gap-1 font-semibold">
              <FileText className="w-3.5 h-3.5" />
              Verified Job360 Resume
            </span>
          </div>

          {/* Uploaded Resume File or Formal A4-Style Resume Sheet */}
          {resumeUrl ? (
            <iframe
              src={resumeUrl}
              title={`Resume Preview — ${candidate.name}`}
              className="w-full h-[65vh] rounded-2xl border shadow-sm"
              style={{ backgroundColor: 'var(--lwd-surface)', borderColor: 'var(--lwd-border)' }}
            />
          ) : (
            <article
              className="rounded-2xl border shadow-sm overflow-hidden"
              style={{ backgroundColor: 'var(--lwd-surface)', borderColor: 'var(--lwd-border)' }}
            >
              {/* Top Accent Stripe */}
              <div
                className="h-2 w-full"
                style={{ background: 'var(--lwd-sidebar-active-bg)' }}
              />

              <div className="p-6 space-y-4">
                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--lwd-text-muted)' }}>
                    Professional Summary
                  </h5>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--lwd-text-secondary)' }}>
                    {summary || 'No summary provided.'}
                  </p>
                </div>

                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--lwd-text-muted)' }}>
                    Experience
                  </h5>
                  <div className="space-y-2.5">
                    {employmentHistory.length > 0 ? (
                      employmentHistory.map((job, idx) => (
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
                      ))
                    ) : (
                      <p className="text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                        No experience listed.
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--lwd-text-muted)' }}>
                    Education & Certifications
                  </h5>
                  {educationList.length > 0 ? (
                    educationList.map((ed, idx) => (
                      <p key={idx} className="text-xs" style={{ color: 'var(--lwd-text-secondary)' }}>
                        • <strong>{ed.degree}</strong>, {ed.institution} ({ed.year})
                      </p>
                    ))
                  ) : (
                    <p className="text-xs" style={{ color: 'var(--lwd-text-muted)' }}>
                      No education listed.
                    </p>
                  )}
                  {certifications.length > 0 && (
                    <p className="text-xs mt-1.5" style={{ color: 'var(--lwd-accent-text)' }}>
                      Certifications: {certifications.join(' • ')}
                    </p>
                  )}
                </div>
              </div>
            </article>
          )}
        </div>
      )}
    </Modal>
  );
}
