import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  MapPin,
  IndianRupee,
  Clock,
  FileText,
  Bookmark,
  BookmarkCheck,
  Unlock,
  Phone,
  Mail,
  ShieldCheck,
  Award,
  Languages,
  RefreshCw,
  Calendar,
  Crown,
  Loader2,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { candidateApi } from '../services/api';
import CandidateAvatar from '../components/candidates/CandidateAvatar';
import ResumePreviewModal from '../components/candidates/ResumePreviewModal';
import UnlockContactModal from '../components/candidates/UnlockContactModal';
import ShortlistModal from '../components/candidates/ShortlistModal';
import AssignToJobModal from '../components/candidates/AssignToJobModal';

export default function CandidateProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    backendConnected,
    candidates,
    isCandidateShortlisted,
    isContactUnlocked,
    toggleShortlist,
  } = useWorkspace();

  const [resumeOpen, setResumeOpen] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [fetchedCandidate, setFetchedCandidate] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const contextCandidate = candidates.find((c) => c.id === id);

  useEffect(() => {
    if (!backendConnected || !id) {
      setFetchedCandidate(null);
      return;
    }
    let cancelled = false;
    setLoadingProfile(true);
    candidateApi
      .getById(id)
      .then((res) => {
        if (cancelled) return;
        const raw = res.data?.candidate;
        if (raw) {
          setFetchedCandidate({
            ...raw,
            id: raw._id || raw.id,
            lastSyncedAt: raw.lastSyncedAt || raw.updatedAt || new Date().toISOString(),
          });
        }
      })
      .catch(() => {
        if (!cancelled) setFetchedCandidate(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingProfile(false);
      });
    return () => {
      cancelled = true;
    };
  }, [backendConnected, id]);

  const candidate = fetchedCandidate || contextCandidate;

  if (loadingProfile && !candidate) {
    return (
      <div className="lwd-card p-10 flex items-center justify-center gap-2 text-sm font-semibold" style={{ color: 'var(--lwd-text-secondary)' }}>
        <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--lwd-primary)' }} />
        Loading candidate profile...
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="lwd-card p-10 text-center">
        <p className="text-lg font-bold" style={{ color: 'var(--lwd-text)' }}>
          Candidate profile not found
        </p>
        <button
          type="button"
          onClick={() => navigate('/candidates')}
          className="mt-4 px-4 py-2 text-xs font-bold lwd-btn-primary cursor-pointer"
        >
          Back to Candidate Database
        </button>
      </div>
    );
  }

  const shortlisted = isCandidateShortlisted(candidate.id);
  const unlocked = isContactUnlocked(candidate.id);

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => navigate('/candidates')}
        className="inline-flex items-center gap-1.5 text-xs font-bold hover:underline cursor-pointer"
        style={{ color: 'var(--lwd-primary)' }}
      >
        <ArrowLeft className="w-4 h-4" /> Back to Candidate Database
      </button>

      {/* Top Profile Overview Card */}
      <div className="lwd-card p-6 lg:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 lwd-hero-orb" style={{ background: 'var(--lwd-hero-bg)', color: 'var(--lwd-hero-text)' }}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <CandidateAvatar candidate={candidate} size="xl" ringClassName="ring-4 ring-white/25" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold font-display">
                {candidate.name}
              </h1>
              {candidate.verified && (
                <BadgeCheck className="w-5 h-5" style={{ color: 'var(--lwd-hero-accent)' }} />
              )}
              {candidate.premium && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                  style={{ backgroundColor: 'var(--lwd-warning-soft)', color: 'var(--lwd-warning)' }}
                >
                  <Crown className="w-3 h-3" /> Priority LWD
                </span>
              )}
              <span
                className="text-xs font-mono-code font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 border"
                style={{
                  backgroundColor: 'var(--lwd-hero-badge-bg)',
                  borderColor: 'var(--lwd-hero-badge-border)',
                  color: 'var(--lwd-hero-accent)',
                }}
              >
                <RefreshCw className="w-3 h-3" /> {candidate.job360CandidateId}
              </span>
              <span
                className="text-xs font-bold px-2.5 py-0.5 rounded-full"
                style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
              >
                {candidate.matchScore}% Match
              </span>
            </div>
            <p className="text-sm font-semibold mt-1" style={{ color: 'var(--lwd-hero-subtext)' }}>
              {candidate.designation} • {candidate.currentCompany}
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-2 text-xs" style={{ color: 'var(--lwd-hero-subtext)' }}>
              <span className="inline-flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5" /> {candidate.experienceYears} Years
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {candidate.location}
              </span>
              <span className="inline-flex items-center gap-1 font-bold" style={{ color: 'var(--lwd-hero-text)' }}>
                <IndianRupee className="w-3.5 h-3.5" /> Expected: {candidate.salaryDisplay}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--lwd-success)' }}>
                <Clock className="w-3.5 h-3.5" /> {candidate.availability}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setResumeOpen(true)}
            className="px-4 py-2.5 text-xs font-semibold lwd-btn-secondary flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" /> Resume Preview
          </button>
          <button
            type="button"
            onClick={() => (shortlisted ? toggleShortlist(candidate.id) : setShortlistOpen(true))}
            className="px-4 py-2.5 text-xs font-bold rounded-xl border flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: shortlisted ? 'var(--lwd-accent-soft)' : 'var(--lwd-surface)',
              borderColor: shortlisted ? 'var(--lwd-primary)' : 'var(--lwd-border-strong)',
              color: shortlisted ? 'var(--lwd-accent-text)' : 'var(--lwd-text)',
            }}
          >
            {shortlisted ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            {shortlisted ? 'Shortlisted' : 'Shortlist'}
          </button>
          <button
            type="button"
            onClick={() => setAssignOpen(true)}
            className="px-4 py-2.5 text-xs font-bold rounded-xl border flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--lwd-surface)',
              borderColor: 'var(--lwd-border-strong)',
              color: 'var(--lwd-text)',
            }}
          >
            <Briefcase className="w-4 h-4" /> Assign to Job
          </button>
          <button
            type="button"
            onClick={() => setUnlockOpen(true)}
            className="px-4 py-2.5 text-xs font-bold lwd-btn-primary flex items-center gap-1.5 cursor-pointer"
          >
            <Unlock className="w-4 h-4" /> {unlocked ? 'View Unlocked Contact' : 'Unlock Contact (1 Credit)'}
          </button>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-5">
          <section className="lwd-card p-5">
            <h2 className="text-base font-bold font-display mb-2" style={{ color: 'var(--lwd-text)' }}>
              Professional Summary
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--lwd-text-secondary)' }}>
              {candidate.summary}
            </p>
          </section>

          <section className="lwd-card p-5">
            <h2 className="text-base font-bold font-display mb-4" style={{ color: 'var(--lwd-text)' }}>
              Employment History
            </h2>
            <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[var(--lwd-border-strong)]">
              {candidate.employmentHistory.map((item, idx) => (
                <div
                  key={idx}
                  className="relative p-4 rounded-xl border"
                  style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
                >
                  <span
                    className="absolute -left-[19px] top-5 w-3 h-3 rounded-full border-2"
                    style={{
                      backgroundColor: idx === 0 ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
                      borderColor: 'var(--lwd-primary)',
                    }}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold" style={{ color: 'var(--lwd-text)' }}>
                      {item.title}
                    </p>
                    <span
                      className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                    >
                      {item.period}
                    </span>
                  </div>
                  <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--lwd-text-secondary)' }}>
                    {item.company}
                  </p>
                  <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--lwd-text-muted)' }}>
                    {item.highlights}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="lwd-card p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <h2 className="text-base font-bold font-display mb-3" style={{ color: 'var(--lwd-text)' }}>
                Education
              </h2>
              <div className="space-y-2.5">
                {candidate.educationList.map((ed, idx) => (
                  <div key={idx} className="p-3 rounded-xl border" style={{ borderColor: 'var(--lwd-border)' }}>
                    <p className="text-xs font-bold" style={{ color: 'var(--lwd-text)' }}>
                      {ed.degree}
                    </p>
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                      {ed.institution} • {ed.year}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-base font-bold font-display mb-3" style={{ color: 'var(--lwd-text)' }}>
                Skills & Certifications
              </h2>
              <div className="flex flex-wrap gap-1.5 mb-4">
                {candidate.skills.map((sk) => (
                  <span
                    key={sk}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg"
                    style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                  >
                    {sk}
                  </span>
                ))}
              </div>
              <div className="space-y-1.5">
                {candidate.certifications.map((cert) => (
                  <p key={cert} className="text-xs flex items-center gap-1.5" style={{ color: 'var(--lwd-text-secondary)' }}>
                    <Award className="w-3.5 h-3.5" style={{ color: 'var(--lwd-warning)' }} /> {cert}
                  </p>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Right Sidebar Info */}
        <div className="space-y-5">
          {/* Contact Card */}
          <section className="lwd-card p-5">
            <h2 className="text-sm font-bold font-display mb-3" style={{ color: 'var(--lwd-text)' }}>
              Contact Information
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4" style={{ color: 'var(--lwd-primary)' }} />
                <span className="font-mono-code font-semibold" style={{ color: 'var(--lwd-text)' }}>
                  {unlocked ? candidate.unlockedEmail : candidate.maskedEmail}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4" style={{ color: 'var(--lwd-primary)' }} />
                <span className="font-mono-code font-semibold" style={{ color: 'var(--lwd-text)' }}>
                  {unlocked ? candidate.unlockedPhone : candidate.maskedPhone}
                </span>
              </div>
            </div>
            {!unlocked && (
              <button
                type="button"
                onClick={() => setUnlockOpen(true)}
                className="mt-4 w-full py-2 text-xs font-bold lwd-btn-gradient cursor-pointer"
              >
                Unlock Full Contact Details
              </button>
            )}
          </section>

          {/* Job Preferences & LWD */}
          <section className="lwd-card p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold font-display" style={{ color: 'var(--lwd-text)' }}>
              Job Preferences & LWD
            </h2>
            <div className="flex justify-between">
              <span style={{ color: 'var(--lwd-text-muted)' }}>Last Working Day</span>
              <span className="font-bold flex items-center gap-1" style={{ color: 'var(--lwd-text)' }}>
                <Calendar className="w-3.5 h-3.5" /> {candidate.lwdDate}
              </span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--lwd-text-muted)' }}>Work Mode</span>
              <span className="font-bold" style={{ color: 'var(--lwd-text)' }}>
                {candidate.workMode} • {candidate.employmentType}
              </span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--lwd-text-muted)' }}>Preferred Locations</span>
              <span className="font-bold text-right" style={{ color: 'var(--lwd-text)' }}>
                {candidate.preferredLocations.join(', ')}
              </span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--lwd-text-muted)' }}>Current Salary</span>
              <span className="font-bold" style={{ color: 'var(--lwd-text)' }}>
                {candidate.consent?.shareCurrentSalary
                  ? `₹${candidate.currentSalaryLpa} LPA`
                  : 'Hidden by Candidate Consent'}
              </span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--lwd-text-muted)' }}>Languages</span>
              <span className="font-bold inline-flex items-center gap-1" style={{ color: 'var(--lwd-text)' }}>
                <Languages className="w-3.5 h-3.5" /> {candidate.languages.join(', ')}
              </span>
            </div>
          </section>

          {/* Consent & Job360 Sync Metadata */}
          <section className="lwd-card p-5 space-y-2.5 text-xs">
            <h2 className="text-sm font-bold font-display flex items-center gap-1.5" style={{ color: 'var(--lwd-text)' }}>
              <ShieldCheck className="w-4 h-4" style={{ color: 'var(--lwd-success)' }} />
              Consent & Job360 Sync
            </h2>
            <p style={{ color: 'var(--lwd-text-secondary)' }}>
              Visibility: <strong>{candidate.consent?.visibilityScope}</strong>
            </p>
            <p style={{ color: 'var(--lwd-text-secondary)' }}>
              Resume View Permitted:{' '}
              <strong>{candidate.consent?.allowResumeView ? 'Yes' : 'Restricted'}</strong>
            </p>
            <p style={{ color: 'var(--lwd-text-secondary)' }}>
              Sync Status: <strong>{candidate.syncStatus}</strong>
            </p>
            <p className="font-mono-code text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
              Last Synced: {new Date(candidate.lastSyncedAt).toLocaleString()}
            </p>
          </section>
        </div>
      </div>

      <ResumePreviewModal open={resumeOpen} onClose={() => setResumeOpen(false)} candidate={candidate} />
      <UnlockContactModal open={unlockOpen} onClose={() => setUnlockOpen(false)} candidate={candidate} />
      <ShortlistModal open={shortlistOpen} onClose={() => setShortlistOpen(false)} candidate={candidate} />
      <AssignToJobModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        preselectedCandidate={candidate}
        source="Candidate Profile"
      />
    </div>
  );
}
