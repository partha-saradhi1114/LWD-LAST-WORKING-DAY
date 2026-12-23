import {
  FileText,
  ShieldAlert,
  CheckCircle2,
  Download,
  MapPin,
  Briefcase,
  Clock,
  GraduationCap,
  Award,
  Languages,
  Mail,
  Phone,
  Calendar,
} from 'lucide-react';
import Modal from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function ResumePreviewModal({ open, onClose, candidate }) {
  const { permissions } = useAuth();
  const { candidates, isContactUnlocked } = useWorkspace();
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

  const handleDownloadResume = () => {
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

          {/* Formal A4-Style Resume Sheet */}
          <article
            className="rounded-2xl border shadow-sm overflow-hidden"
            style={{ backgroundColor: 'var(--lwd-surface)', borderColor: 'var(--lwd-border)' }}
          >
            {/* Top Accent Stripe */}
            <div
              className="h-2 w-full"
              style={{ background: 'var(--lwd-sidebar-active-bg)' }}
            />

            <div className="p-6 sm:p-8 space-y-6">
              {/* Resume Header */}
              <header
                className="pb-5 border-b space-y-3"
                style={{ borderColor: 'var(--lwd-border)' }}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2
                      className="text-2xl font-extrabold font-display tracking-tight"
                      style={{ color: 'var(--lwd-text)' }}
                    >
                      {candidate.name}
                    </h2>
                    <p className="text-sm font-bold mt-0.5" style={{ color: 'var(--lwd-primary)' }}>
                      {candidate.designation}
                      {candidate.currentCompany ? ` • ${candidate.currentCompany}` : ''}
                    </p>
                  </div>

                  <span
                    className="text-[11px] font-mono-code font-bold px-3 py-1 rounded-full border"
                    style={{
                      backgroundColor: 'var(--lwd-surface-muted)',
                      borderColor: 'var(--lwd-border)',
                      color: 'var(--lwd-text-secondary)',
                    }}
                  >
                    ID: {candidate.job360CandidateId}
                  </span>
                </div>

                {/* Contact & LWD Key Metadata */}
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs"
                  style={{ color: 'var(--lwd-text-secondary)' }}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-primary)' }} />
                    <span>
                      {candidate.location}
                      {candidate.preferredLocations?.length > 1
                        ? ` (Preferred: ${candidate.preferredLocations.join(', ')})`
                        : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-primary)' }} />
                    <span>
                      {candidate.experienceYears} Years Total Experience •{' '}
                      {candidate.workMode || 'Hybrid'} ({candidate.employmentType || 'Full-time'})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-success)' }} />
                    <span className="font-semibold">{candidate.availability}</span>
                  </div>
                  {candidate.lwdDate && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-primary)' }} />
                      <span>Verified LWD: {candidate.lwdDate}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-text-muted)' }} />
                    <span className="font-mono-code truncate">{displayEmail}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-text-muted)' }} />
                    <span className="font-mono-code">{displayPhone}</span>
                  </div>
                </div>
              </header>

              {/* Professional Summary */}
              {candidate.summary && (
                <section className="space-y-2">
                  <h3
                    className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b"
                    style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                  >
                    Professional Summary
                  </h3>
                  <p className="text-xs sm:text-[13px] leading-relaxed" style={{ color: 'var(--lwd-text-secondary)' }}>
                    {candidate.summary}
                  </p>
                </section>
              )}

              {/* Core Skills */}
              {candidate.skills?.length > 0 && (
                <section className="space-y-2.5">
                  <h3
                    className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b"
                    style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                  >
                    Core Skills & Expertise
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border"
                        style={{
                          backgroundColor: 'var(--lwd-surface-muted)',
                          borderColor: 'var(--lwd-border)',
                          color: 'var(--lwd-text)',
                        }}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Work Experience */}
              {candidate.employmentHistory?.length > 0 && (
                <section className="space-y-3">
                  <h3
                    className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b"
                    style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                  >
                    Work Experience
                  </h3>
                  <div className="space-y-4">
                    {candidate.employmentHistory.map((job, idx) => (
                      <div
                        key={idx}
                        className="relative pl-4 border-l-2 space-y-1"
                        style={{ borderColor: 'var(--lwd-primary)' }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="text-xs sm:text-[13px] font-extrabold" style={{ color: 'var(--lwd-text)' }}>
                              {job.title}
                            </h4>
                            <p className="text-xs font-semibold" style={{ color: 'var(--lwd-text-secondary)' }}>
                              {job.company}
                            </p>
                          </div>
                          <span
                            className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border"
                            style={{
                              backgroundColor: 'var(--lwd-surface-muted)',
                              borderColor: 'var(--lwd-border)',
                              color: 'var(--lwd-text-muted)',
                            }}
                          >
                            {job.period}
                          </span>
                        </div>
                        {job.highlights && (
                          <p className="text-xs leading-relaxed pt-0.5" style={{ color: 'var(--lwd-text-secondary)' }}>
                            • {job.highlights}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Education */}
              {candidate.educationList?.length > 0 && (
                <section className="space-y-2.5">
                  <h3
                    className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b flex items-center gap-1.5"
                    style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    Education
                  </h3>
                  <div className="space-y-2">
                    {candidate.educationList.map((ed, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-bold" style={{ color: 'var(--lwd-text)' }}>
                            {ed.degree}
                          </span>
                          <span style={{ color: 'var(--lwd-text-secondary)' }}>
                            {' '}— {ed.institution}
                          </span>
                        </div>
                        <span className="font-mono-code text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                          {ed.year}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Certifications & Languages */}
              {(candidate.certifications?.length > 0 || candidate.languages?.length > 0) && (
                <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {candidate.certifications?.length > 0 && (
                    <div className="space-y-2">
                      <h3
                        className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b flex items-center gap-1.5"
                        style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                      >
                        <Award className="w-3.5 h-3.5" />
                        Certifications
                      </h3>
                      <ul className="space-y-1 text-xs" style={{ color: 'var(--lwd-text-secondary)' }}>
                        {candidate.certifications.map((cert) => (
                          <li key={cert}>• {cert}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {candidate.languages?.length > 0 && (
                    <div className="space-y-2">
                      <h3
                        className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b flex items-center gap-1.5"
                        style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                      >
                        <Languages className="w-3.5 h-3.5" />
                        Languages
                      </h3>
                      <p className="text-xs" style={{ color: 'var(--lwd-text-secondary)' }}>
                        {candidate.languages.join(' • ')}
                        {candidate.englishProficiency ? ` (English: ${candidate.englishProficiency})` : ''}
                      </p>
                    </div>
                  )}
                </section>
              )}
            </div>
          </article>
        </div>
      )}
    </Modal>
  );
}
