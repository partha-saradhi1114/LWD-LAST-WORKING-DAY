import { useEffect, useState } from 'react';
import {
  FileText,
  ShieldAlert,
  CheckCircle2,
  Download,
  ExternalLink,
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
import { candidateApi } from '../../services/api';
import { buildResumePdfBlob } from '../../utils/resumePdf';

export default function ResumePreviewModal({ open, onClose, candidate }) {
  const { permissions } = useAuth();
  const { candidates, isContactUnlocked } = useWorkspace();
  const [resumePayload, setResumePayload] = useState(null);
  const [loadingResume, setLoadingResume] = useState(false);

  const liveCandidate = candidate
    ? candidates?.find((c) => String(c.id) === String(candidate.id)) || candidate
    : null;

  const allowedByRole = Boolean(permissions?.viewResumes);
  const allowedByConsent = Boolean(liveCandidate?.consent?.allowResumeView);
  const hasResume = Boolean(liveCandidate?.resumeAvailable);

  useEffect(() => {
    let active = true;

    if (!open || !liveCandidate?.id || !allowedByRole || !allowedByConsent) {
      setResumePayload(null);
      setLoadingResume(false);
      return () => {
        active = false;
      };
    }

    setLoadingResume(true);
    candidateApi
      .viewResume(liveCandidate.id)
      .then((res) => {
        if (!active) return;
        setResumePayload(res || null);
      })
      .catch(() => {
        if (!active) return;
        setResumePayload(null);
      })
      .finally(() => {
        if (!active) return;
        setLoadingResume(false);
      });

    return () => {
      active = false;
    };
  }, [open, liveCandidate?.id, allowedByRole, allowedByConsent]);

  if (!liveCandidate) return null;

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

  const resumeUrl = resumePayload?.resumeRef?.secureUrl || liveCandidate.resumeRef?.secureUrl || '';
  const summary = resumePayload?.summary ?? liveCandidate.summary ?? '';
  const skills = resumePayload?.skills?.length ? resumePayload.skills : liveCandidate.skills || [];
  const employmentHistory = resumePayload?.employmentHistory?.length
    ? resumePayload.employmentHistory
    : liveCandidate.employmentHistory || [];
  const educationList = resumePayload?.educationList?.length
    ? resumePayload.educationList
    : liveCandidate.educationList || [];
  const certifications = resumePayload?.certifications?.length
    ? resumePayload.certifications
    : liveCandidate.certifications || [];
  const languages = resumePayload?.languages?.length
    ? resumePayload.languages
    : liveCandidate.languages || [];
  const englishProficiency =
    resumePayload?.englishProficiency ?? liveCandidate.englishProficiency ?? '';
  const hasDetailedResumeContent = Boolean(
    resumeUrl || summary || employmentHistory.length > 0 || educationList.length > 0
  );

  const handleDownloadResume = async () => {
    const safeName =
      String(liveCandidate.name || 'Candidate')
        .trim()
        .replace(/[^A-Za-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'Candidate';

    const triggerBlobDownload = (blob, fileName) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    if (resumeUrl) {
      try {
        const res = await fetch(resumeUrl);
        if (res.ok) {
          const blob = await res.blob();
          const contentType = (blob.type || res.headers.get('content-type') || '').toLowerCase();
          const headerText = await blob.slice(0, 5).text();
          const isValidPdf = headerText === '%PDF-';
          const isHtmlError = contentType.includes('text/html');

          if (isValidPdf) {
            triggerBlobDownload(new Blob([blob], { type: 'application/pdf' }), `${safeName}_Resume.pdf`);
            return;
          }
          if (!isHtmlError && !contentType.includes('pdf') && blob.size > 0) {
            const urlExtMatch = resumeUrl.split('?')[0].match(/\.([a-z0-9]+)$/i);
            const ext = urlExtMatch ? urlExtMatch[1].toLowerCase() : 'pdf';
            if (ext !== 'pdf') {
              triggerBlobDownload(blob, `${safeName}_Resume.${ext}`);
              return;
            }
          }
        }
      } catch {
        // CORS or upstream fetch failure: fall back to generating a valid structured PDF below
      }
    }

    const pdfEntries = [
      { text: liveCandidate.name || 'Candidate Resume', bold: true, size: 16, gapAfter: 4 },
      {
        text: `${liveCandidate.designation || ''}${liveCandidate.currentCompany ? ` | ${liveCandidate.currentCompany}` : ''}`,
        bold: true,
        size: 11,
        gapAfter: 6,
      },
      {
        text: `Job360 ID: ${liveCandidate.job360CandidateId || '-'} | Location: ${liveCandidate.location || '-'} | Experience: ${liveCandidate.experienceYears ?? 0} Years | Availability: ${liveCandidate.availability || '-'}`,
        size: 9.5,
        gapAfter: 4,
      },
      ...(liveCandidate.lwdDate
        ? [{ text: `Verified LWD: ${liveCandidate.lwdDate}`, size: 9.5, gapAfter: 4 }]
        : []),
      { text: `Email: ${displayEmail} | Phone: ${displayPhone}`, size: 9.5, gapAfter: 12 },

      ...(summary
        ? [
            { text: 'PROFESSIONAL SUMMARY', bold: true, size: 11, gapAfter: 4 },
            { text: summary, size: 10, gapAfter: 10 },
          ]
        : []),

      ...(skills.length > 0
        ? [
            { text: 'CORE SKILLS', bold: true, size: 11, gapAfter: 4 },
            { text: skills.join(', '), size: 10, gapAfter: 10 },
          ]
        : []),

      ...(employmentHistory.length > 0
        ? [
            { text: 'WORK EXPERIENCE', bold: true, size: 11, gapAfter: 4 },
            ...employmentHistory.flatMap((job) => [
              { text: `${job.title} - ${job.company} (${job.period})`, bold: true, size: 10, gapAfter: 2 },
              ...(job.highlights ? [{ text: `* ${job.highlights}`, size: 9.5, gapAfter: 6 }] : []),
            ]),
            { text: '', gapAfter: 6 },
          ]
        : []),

      ...(educationList.length > 0
        ? [
            { text: 'EDUCATION', bold: true, size: 11, gapAfter: 4 },
            ...educationList.map((ed) => ({
              text: `* ${ed.degree}, ${ed.institution} (${ed.year})`,
              size: 10,
              gapAfter: 4,
            })),
            { text: '', gapAfter: 6 },
          ]
        : []),

      ...(certifications.length > 0
        ? [
            { text: 'CERTIFICATIONS', bold: true, size: 11, gapAfter: 4 },
            ...certifications.map((cert) => ({ text: `* ${cert}`, size: 10, gapAfter: 4 })),
            { text: '', gapAfter: 6 },
          ]
        : []),

      ...(languages.length > 0
        ? [
            { text: 'LANGUAGES', bold: true, size: 11, gapAfter: 4 },
            {
              text: `${languages.join(', ')}${englishProficiency ? ` (English: ${englishProficiency})` : ''}`,
              size: 10,
              gapAfter: 6,
            },
          ]
        : []),
    ];

    const pdfBlob = buildResumePdfBlob(pdfEntries);
    triggerBlobDownload(pdfBlob, `${safeName}_Resume.pdf`);
  };

  const summary = resumePayload?.summary ?? candidate.summary;
  const employmentHistory = resumePayload?.employmentHistory ?? candidate.employmentHistory ?? [];
  const educationList = resumePayload?.educationList ?? candidate.educationList ?? [];
  const certifications = resumePayload?.certifications ?? candidate.certifications ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Resume Preview — ${liveCandidate.name}`}
      subtitle={`Job360 Reference: ${liveCandidate.job360CandidateId} • Consent-Gated Access`}
      maxWidth="max-w-3xl"
      footer={
        <>
          {allowedByRole && allowedByConsent && resumeUrl && (
            <a
              href={resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 text-xs font-bold lwd-btn-secondary inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Original File
            </a>
          )}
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
              {liveCandidate.name} has restricted automated resume preview on Job360 or has not uploaded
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

          {loadingResume && (
            <div
              className="px-4 py-3 rounded-xl border text-xs"
              style={{
                backgroundColor: 'var(--lwd-surface-muted)',
                borderColor: 'var(--lwd-border)',
                color: 'var(--lwd-text-secondary)',
              }}
            >
              Loading latest resume details from Job360...
            </div>
          )}

          {resumeUrl && (
            <div
              className="rounded-2xl border overflow-hidden"
              style={{ backgroundColor: 'var(--lwd-surface)', borderColor: 'var(--lwd-border)' }}
            >
              <div
                className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs"
                style={{
                  backgroundColor: 'var(--lwd-surface-muted)',
                  borderColor: 'var(--lwd-border)',
                  color: 'var(--lwd-text)',
                }}
              >
                <span className="font-bold">Uploaded Resume Document</span>
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold hover:underline"
                  style={{ color: 'var(--lwd-primary)' }}
                >
                  Open in New Tab
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <iframe
                src={resumeUrl}
                title={`Resume Document — ${liveCandidate.name}`}
                className="w-full h-[460px] border-0 bg-white"
              />
            </div>
          )}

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
                      {liveCandidate.name}
                    </h2>
                    <p className="text-sm font-bold mt-0.5" style={{ color: 'var(--lwd-primary)' }}>
                      {liveCandidate.designation}
                      {liveCandidate.currentCompany ? ` • ${liveCandidate.currentCompany}` : ''}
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
                    ID: {liveCandidate.job360CandidateId}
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
                      {liveCandidate.location || 'Location not specified'}
                      {liveCandidate.preferredLocations?.length > 1
                        ? ` (Preferred: ${liveCandidate.preferredLocations.join(', ')})`
                        : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-primary)' }} />
                    <span>
                      {liveCandidate.experienceYears ?? 0} Years Total Experience •{' '}
                      {liveCandidate.workMode || 'Hybrid'} ({liveCandidate.employmentType || 'Full-time'})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-success)' }} />
                    <span className="font-semibold">{liveCandidate.availability}</span>
                  </div>
                  {liveCandidate.lwdDate && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--lwd-primary)' }} />
                      <span>Verified LWD: {liveCandidate.lwdDate}</span>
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
              {summary && (
                <section className="space-y-2">
                  <h3
                    className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b"
                    style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                  >
                    Professional Summary
                  </h3>
                  <p className="text-xs sm:text-[13px] leading-relaxed" style={{ color: 'var(--lwd-text-secondary)' }}>
                    {summary}
                  </p>
                </div>

              {/* Core Skills */}
              {skills.length > 0 && (
                <section className="space-y-2.5">
                  <h3
                    className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b"
                    style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                  >
                    Core Skills & Expertise
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((skill) => (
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
              {employmentHistory.length > 0 && (
                <section className="space-y-3">
                  <h3
                    className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b"
                    style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                  >
                    Work Experience
                  </h3>
                  <div className="space-y-4">
                    {employmentHistory.map((job, idx) => (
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
                          <p className="mt-0.5" style={{ color: 'var(--lwd-text-secondary)' }}>
                            {job.highlights}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Education */}
              {educationList.length > 0 && (
                <section className="space-y-2.5">
                  <h3
                    className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b flex items-center gap-1.5"
                    style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    Education
                  </h3>
                  <div className="space-y-2">
                    {educationList.map((ed, idx) => (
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
              {(certifications.length > 0 || languages.length > 0) && (
                <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {certifications.length > 0 && (
                    <div className="space-y-2">
                      <h3
                        className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b flex items-center gap-1.5"
                        style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                      >
                        <Award className="w-3.5 h-3.5" />
                        Certifications
                      </h3>
                      <ul className="space-y-1 text-xs" style={{ color: 'var(--lwd-text-secondary)' }}>
                        {certifications.map((cert) => (
                          <li key={cert}>• {cert}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {languages.length > 0 && (
                    <div className="space-y-2">
                      <h3
                        className="text-[11px] font-extrabold uppercase tracking-widest pb-1 border-b flex items-center gap-1.5"
                        style={{ color: 'var(--lwd-primary)', borderColor: 'var(--lwd-border)' }}
                      >
                        <Languages className="w-3.5 h-3.5" />
                        Languages
                      </h3>
                      <p className="text-xs" style={{ color: 'var(--lwd-text-secondary)' }}>
                        {languages.join(' • ')}
                        {englishProficiency ? ` (English: ${englishProficiency})` : ''}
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
                </section>
              )}

              {!loadingResume && !hasDetailedResumeContent && (
                <div
                  className="p-4 rounded-xl border text-xs"
                  style={{
                    backgroundColor: 'var(--lwd-surface-muted)',
                    borderColor: 'var(--lwd-border)',
                    color: 'var(--lwd-text-secondary)',
                  }}
                >
                  Detailed resume file or work history has not been uploaded on Job360 for this
                  candidate yet. Profile details synced from Job360 are shown above.
                </div>
              )}
            </div>
          </article>
        </div>
      )}
    </Modal>
  );
}
