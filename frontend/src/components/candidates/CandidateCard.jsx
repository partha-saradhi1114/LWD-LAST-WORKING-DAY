import { useRef } from 'react';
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
  Mail,
  Phone,
} from 'lucide-react';

export default function CandidateCard({
  candidate,
  viewMode = 'list',
  staggerIndex = -1,
  isShortlisted,
  isUnlocked,
  onViewProfile,
  onViewResume,
  onToggleShortlist,
  onUnlockContact,
}) {
  const isGrid = viewMode === 'grid';
  const cardRef = useRef(null);

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch' || !cardRef.current) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const nx = x / rect.width - 0.5;
    const ny = y / rect.height - 0.5;
    const rx = Math.max(-5, Math.min(5, -ny * 8));
    const ry = Math.max(-5, Math.min(5, nx * 8));
    cardRef.current.style.setProperty('--mx', `${x}px`);
    cardRef.current.style.setProperty('--my', `${y}px`);
    cardRef.current.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  };

  const handlePointerLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
  };

  const isImmediate = candidate.noticePeriodDays <= 15;
  const parsedMatch = Number(candidate.matchScore);
  const matchValue = Number.isFinite(parsedMatch) && parsedMatch > 0 ? parsedMatch : 0;

  return (
    <article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        staggerIndex >= 0
          ? { animationDelay: `${staggerIndex * 70}ms` }
          : undefined
      }
      className={`lwd-card lwd-cand-card p-4 sm:p-5 ${
        staggerIndex >= 0 ? 'lwd-cand-enter' : ''
      } grid ${
        isGrid
          ? 'grid-cols-1 gap-4'
          : 'grid-cols-1 md:grid-cols-[76px_minmax(0,1fr)_184px] md:items-center gap-4 md:gap-5'
      }`}
    >
      {/* Column 1: Match Ring */}
      <div className={`flex ${isGrid ? 'items-center justify-between' : 'items-center md:justify-center'}`}>
        <div
          className="lwd-match-ring shrink-0"
          style={{ '--target-p': matchValue }}
          title={candidate.matchSummary ? `${matchValue}% Match — ${candidate.matchSummary}` : `${matchValue}% Job360 Match`}
        >
          <div className="lwd-match-ring-inner">
            <span className="text-sm font-semibold stat-num leading-none" style={{ color: 'var(--ink)' }}>
              {matchValue}%
            </span>
            <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5" style={{ color: 'var(--mute)' }}>
              Match
            </span>
          </div>
        </div>
      </div>

      {/* Column 2: Candidate Details */}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onViewProfile}
            className="text-base sm:text-lg font-semibold font-display hover:underline text-left cursor-pointer"
            style={{ color: 'var(--ink)' }}
          >
            {candidate.name}
          </button>
          {candidate.verified && (
            <BadgeCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--brand)' }} title="Verified Profile" />
          )}
          <span
            className="text-[10px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 font-mono-code"
            style={{
              backgroundColor: 'var(--chip)',
              color: 'var(--lwd-accent-text)',
            }}
          >
            <RefreshCw className="w-2.5 h-2.5" /> {candidate.job360CandidateId}
          </span>
          {candidate.premium && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
              style={{
                backgroundColor: 'var(--lwd-warning-soft)',
                color: 'var(--gold)',
              }}
            >
              <Crown className="w-3 h-3" /> Priority LWD
            </span>
          )}
        </div>

        <p className="text-xs sm:text-sm font-semibold mt-0.5" style={{ color: 'var(--lwd-text-secondary)' }}>
          {candidate.designation}
        </p>

        {/* Meta Row */}
        <div
          className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5 text-xs"
          style={{ color: 'var(--lwd-text-secondary)' }}
        >
          <span className="inline-flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5" style={{ color: 'var(--mute)' }} />
            {candidate.experienceYears} Years Exp
          </span>
          <span className="inline-flex items-center gap-1">
            <Building className="w-3.5 h-3.5" style={{ color: 'var(--mute)' }} />
            {candidate.currentCompany}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--mute)' }} />
            {candidate.location} ({candidate.workMode})
          </span>
          <span className="inline-flex items-center gap-1 font-semibold">
            <IndianRupee className="w-3.5 h-3.5" style={{ color: 'var(--mute)' }} />
            {candidate.salaryDisplay}
          </span>
        </div>

        {/* Skills Chips */}
        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
          {candidate.skills.slice(0, 3).map((sk) => (
            <span
              key={sk}
              className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full border"
              style={{
                backgroundColor: 'var(--chip)',
                borderColor: 'var(--line)',
                color: 'var(--lwd-accent-text)',
              }}
            >
              {sk}
            </span>
          ))}
          {candidate.skills.length > 3 && (
            <span
              className="px-2 py-0.5 text-[11px] font-bold rounded-full"
              style={{ backgroundColor: 'var(--chip)', color: 'var(--lwd-accent-text)' }}
            >
              +{candidate.skills.length - 3}
            </span>
          )}
        </div>

        {/* Footer: Pulsing-dot Immediate Joiner + Languages + Last Active */}
        <div className="flex flex-wrap items-center gap-3 mt-3 text-[11px]">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold"
            style={{
              backgroundColor: isImmediate ? 'var(--lwd-success-soft)' : 'var(--lwd-surface-muted)',
              color: isImmediate ? 'var(--ok)' : 'var(--lwd-text-secondary)',
            }}
          >
            {isImmediate && <span className="lwd-pulse-dot" aria-hidden="true" />}
            {isImmediate ? 'Immediate joiner' : candidate.availability}
          </span>
          <span style={{ color: 'var(--mute)' }}>
            Languages: {candidate.languages.join(', ')}
          </span>
          <span className="inline-flex items-center gap-1" style={{ color: 'var(--mute)' }}>
            <Clock className="w-3 h-3" /> Last active:{' '}
            <strong style={{ color: 'var(--ok)' }}>{candidate.lastActive}</strong>
          </span>
        </div>

        {/* Unlocked Direct Contact Strip */}
        {isUnlocked && (candidate.unlockedEmail || candidate.unlockedPhone) && (
          <div
            className="mt-2.5 px-3 py-1.5 rounded-xl border flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]"
            style={{
              backgroundColor: 'var(--lwd-success-soft)',
              borderColor: 'color-mix(in srgb, var(--ok) 35%, transparent)',
              color: 'var(--ok)',
            }}
          >
            <span className="font-bold">Unlocked Contact:</span>
            {candidate.unlockedEmail && (
              <span className="inline-flex items-center gap-1 font-mono-code font-semibold" style={{ color: 'var(--lwd-text)' }}>
                <Mail className="w-3 h-3" style={{ color: 'var(--ok)' }} />
                {candidate.unlockedEmail}
              </span>
            )}
            {candidate.unlockedPhone && (
              <span className="inline-flex items-center gap-1 font-mono-code font-semibold" style={{ color: 'var(--lwd-text)' }}>
                <Phone className="w-3 h-3" style={{ color: 'var(--ok)' }} />
                {candidate.unlockedPhone}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Column 3: Actions */}
      <div
        className={`flex ${
          isGrid ? 'flex-col pt-3 border-t' : 'flex-row flex-wrap md:flex-col md:items-stretch'
        } gap-2`}
        style={{ borderColor: 'var(--line)' }}
      >
        <button
          type="button"
          onClick={onViewProfile}
          className="px-3 py-2 text-xs font-bold lwd-btn-gradient flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" /> View profile
        </button>

        <button
          type="button"
          onClick={onViewResume}
          className="px-3 py-2 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer lwd-btn-secondary"
        >
          <FileText className="w-3.5 h-3.5" /> View resume
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onToggleShortlist}
            className="px-2.5 py-2 text-[11px] font-semibold rounded-xl border flex items-center justify-center gap-1 cursor-pointer transition"
            style={{
              backgroundColor: isShortlisted ? 'var(--chip)' : 'var(--surface)',
              borderColor: isShortlisted ? 'var(--brand)' : 'var(--line)',
              color: isShortlisted ? 'var(--lwd-accent-text)' : 'var(--lwd-text-secondary)',
            }}
          >
            {isShortlisted ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            {isShortlisted ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            onClick={onUnlockContact}
            className="px-2.5 py-2 text-[11px] font-semibold rounded-xl border flex items-center justify-center gap-1 cursor-pointer transition"
            style={{
              backgroundColor: isUnlocked ? 'var(--lwd-success-soft)' : 'var(--surface)',
              borderColor: isUnlocked ? 'var(--ok)' : 'var(--line)',
              color: isUnlocked ? 'var(--ok)' : 'var(--lwd-text-secondary)',
            }}
          >
            {isUnlocked ? <PhoneCall className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            Contact
          </button>
        </div>
      </div>
    </article>
  );
}
