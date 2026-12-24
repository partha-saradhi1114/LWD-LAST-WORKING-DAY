import {
  BadgeCheck,
  Briefcase,
  MapPin,
  IndianRupee,
  Clock,
  Eye,
  FileText,
  Bookmark,
  BookmarkCheck,
  Unlock,
  PhoneCall,
  Crown,
  Building,
  RefreshCw,
} from 'lucide-react';
import CandidateAvatar from './CandidateAvatar';

export default function CandidateCard({
  candidate,
  viewMode = 'list',
  isShortlisted,
  isUnlocked,
  onViewProfile,
  onViewResume,
  onToggleShortlist,
  onUnlockContact,
}) {
  const isGrid = viewMode === 'grid';
  const skills = Array.isArray(candidate.skills) ? candidate.skills : [];
  const languages = Array.isArray(candidate.languages) ? candidate.languages : [];
  const hasResume = Boolean(candidate.resumeAvailable && candidate.consent?.allowResumeView !== false);
  const updatedLabel =
    candidate.lastUpdatedDays === 0
      ? 'Updated today'
      : candidate.lastUpdatedDays === 1
        ? 'Updated 1d ago'
        : candidate.lastUpdatedDays > 1
          ? `Updated ${candidate.lastUpdatedDays}d ago`
          : 'PDF Ready';

  return (
    <article
      className={`lwd-card lwd-card-hover p-4 sm:p-5 relative flex ${
        isGrid ? 'flex-col justify-between gap-4' : 'flex-col lg:flex-row lg:items-center justify-between gap-4'
      }`}
    >
      {/* Left: Avatar + Details */}
      <div className={`flex ${isGrid ? 'flex-col' : 'flex-col sm:flex-row sm:items-start'} gap-4 min-w-0 flex-1`}>
        {/* Avatar Column */}
        <div className="flex items-center justify-between sm:block shrink-0">
          <CandidateAvatar candidate={candidate} size="lg" showStatusDot />
          {/* Mobile / Grid Match Badge */}
          <span
            className="sm:hidden text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1"
            style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            {candidate.matchScore}% Match
          </span>
        </div>

        {/* Core Candidate Info */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onViewProfile}
              className="text-base sm:text-lg font-extrabold font-display hover:underline text-left cursor-pointer"
              style={{ color: 'var(--lwd-text)' }}
            >
              {candidate.name}
            </button>
            {candidate.verified && (
              <BadgeCheck
                className="w-4 h-4 shrink-0"
                style={{ color: 'var(--lwd-primary)' }}
                title="Verified Profile"
              />
            )}
            {candidate.premium && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
                style={{
                  backgroundColor: 'var(--lwd-warning-soft)',
                  color: 'var(--lwd-warning)',
                }}
              >
                <Crown className="w-3 h-3" /> Priority LWD
              </span>
            )}
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 font-mono-code"
              style={{
                backgroundColor: 'var(--lwd-accent-soft)',
                color: 'var(--lwd-accent-text)',
              }}
            >
              <RefreshCw className="w-2.5 h-2.5" /> {candidate.job360CandidateId}
            </span>

            {isGrid && (
              <span
                className="hidden sm:inline-flex items-center gap-1 ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                {candidate.matchScore}% Match
              </span>
            )}
          </div>

          <p className="text-xs sm:text-sm font-semibold mt-0.5" style={{ color: 'var(--lwd-text-secondary)' }}>
            {candidate.designation || candidate.jobRole}
            {candidate.jobRole &&
              candidate.designation &&
              !candidate.designation.toLowerCase().includes(candidate.jobRole.toLowerCase()) && (
                <span className="font-normal opacity-80"> • {candidate.jobRole}</span>
              )}
          </p>

          {/* Meta Row */}
          <div
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5 text-xs"
            style={{ color: 'var(--lwd-text-secondary)' }}
          >
            <span className="inline-flex items-center gap-1">
              <Briefcase className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-muted)' }} />
              {candidate.experienceYears} Years Exp
            </span>
            {candidate.currentCompany && (
              <span className="inline-flex items-center gap-1">
                <Building className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-muted)' }} />
                {candidate.currentCompany}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-muted)' }} />
              {candidate.location} ({candidate.workMode})
            </span>
            <span className="inline-flex items-center gap-1 font-semibold">
              <IndianRupee className="w-3.5 h-3.5" style={{ color: 'var(--lwd-text-muted)' }} />
              {candidate.salaryDisplay}
            </span>
          </div>

          {/* Skills Chips */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
            {skills.slice(0, 3).map((sk) => (
              <span
                key={sk}
                className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full border"
                style={{
                  backgroundColor: 'var(--lwd-surface-muted)',
                  borderColor: 'var(--lwd-border)',
                  color: 'var(--lwd-accent-text)',
                }}
              >
                {sk}
              </span>
            ))}
            {skills.length > 3 && (
              <span
                className="px-2 py-0.5 text-[11px] font-bold rounded-full"
                style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                title={skills.slice(3).join(', ')}
              >
                +{skills.length - 3}
              </span>
            )}
          </div>

          {/* Notice Period + Languages */}
          <div className="flex flex-wrap items-center gap-3 mt-3 text-[11px]">
            <span
              className="px-2.5 py-0.5 rounded-md font-semibold"
              style={{
                backgroundColor:
                  candidate.noticePeriodDays <= 15 ? 'var(--lwd-success-soft)' : 'var(--lwd-surface-muted)',
                color: candidate.noticePeriodDays <= 15 ? 'var(--lwd-success)' : 'var(--lwd-text-secondary)',
              }}
            >
              {candidate.availability}
            </span>
            {languages.length > 0 && (
              <span style={{ color: 'var(--lwd-text-muted)' }}>
                Languages: {languages.join(', ')}
              </span>
            )}
          </div>

          {/* Last Active + Resume Status */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px]">
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--lwd-text-muted)' }}>
              <Clock className="w-3 h-3" /> Last Active:{' '}
              <strong style={{ color: 'var(--lwd-success)' }}>{candidate.lastActive}</strong>
            </span>
            <span style={{ color: 'var(--lwd-border-strong)' }}>•</span>
            <span
              className="inline-flex items-center gap-1 font-medium"
              style={{ color: hasResume ? 'var(--lwd-text-secondary)' : 'var(--lwd-warning)' }}
            >
              <FileText className="w-3 h-3" style={{ color: hasResume ? 'var(--lwd-primary)' : 'var(--lwd-warning)' }} />
              {hasResume ? `Resume Ready (${updatedLabel})` : 'Resume Consent Restricted'}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Action Stack */}
      <div
        className={`flex ${
          isGrid ? 'flex-col pt-3 border-t' : 'flex-row flex-wrap lg:flex-col lg:w-44 lg:shrink-0 lg:items-stretch'
        } gap-2`}
        style={{ borderColor: 'var(--lwd-border)' }}
      >
        {!isGrid && (
          <div className="hidden sm:flex items-center justify-end mb-0.5 w-full lg:w-auto">
            <span
              className="text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1"
              style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {candidate.matchScore}% Match
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onViewProfile}
          className="px-3 py-2 text-xs font-bold lwd-btn-primary flex items-center justify-center gap-1.5 cursor-pointer flex-1 lg:flex-none"
        >
          <Eye className="w-3.5 h-3.5" /> View Profile
        </button>

        <button
          type="button"
          onClick={onViewResume}
          className="px-3 py-2 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-85 flex-1 lg:flex-none"
          style={{
            backgroundColor: 'var(--lwd-surface)',
            borderColor: 'var(--lwd-border-strong)',
            color: 'var(--lwd-text)',
          }}
        >
          <FileText className="w-3.5 h-3.5" /> View Resume
        </button>

        <div className="grid grid-cols-2 gap-1.5 w-full lg:w-auto">
          <button
            type="button"
            onClick={onToggleShortlist}
            className="px-2.5 py-2 text-[11px] font-semibold rounded-xl border flex items-center justify-center gap-1 cursor-pointer transition"
            style={{
              backgroundColor: isShortlisted ? 'var(--lwd-accent-soft)' : 'var(--lwd-surface)',
              borderColor: isShortlisted ? 'var(--lwd-primary)' : 'var(--lwd-border)',
              color: isShortlisted ? 'var(--lwd-accent-text)' : 'var(--lwd-text-secondary)',
            }}
          >
            {isShortlisted ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            {isShortlisted ? 'Saved' : 'Shortlist'}
          </button>

          <button
            type="button"
            onClick={onUnlockContact}
            className="px-2.5 py-2 text-[11px] font-semibold rounded-xl border flex items-center justify-center gap-1 cursor-pointer transition"
            style={{
              backgroundColor: isUnlocked ? 'var(--lwd-success-soft)' : 'var(--lwd-surface)',
              borderColor: isUnlocked ? 'var(--lwd-success)' : 'var(--lwd-border)',
              color: isUnlocked ? 'var(--lwd-success)' : 'var(--lwd-text-secondary)',
            }}
          >
            {isUnlocked ? <PhoneCall className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            {isUnlocked ? 'Contact' : 'Unlock'}
          </button>
        </div>
      </div>
    </article>
  );
}
