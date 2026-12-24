import { useEffect, useState } from 'react';

const SIZE_CLASSES = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-2xl',
};

const DOT_CLASSES = {
  sm: 'w-2.5 h-2.5 bottom-0 right-0',
  md: 'w-3 h-3 bottom-0 right-0',
  lg: 'w-3.5 h-3.5 bottom-0.5 right-0.5',
  xl: 'w-4 h-4 bottom-1 right-1',
};

export default function CandidateAvatar({
  candidate,
  size = 'lg',
  showStatusDot = false,
  className = '',
  ringClassName = 'ring-2 ring-white/80',
}) {
  const imageSrc = candidate?.profileImage || candidate?.avatarUrl || '';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageSrc]);

  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.lg;
  const dotCls = DOT_CLASSES[size] || DOT_CLASSES.lg;
  const showImg = Boolean(imageSrc) && !imgFailed;
  const isRecentlyActive = (candidate?.lastActiveMinutes ?? 999) <= 360;

  return (
    <div className={`relative inline-block shrink-0 ${className}`}>
      {showImg ? (
        <img
          src={imageSrc}
          alt={candidate?.name || 'Candidate avatar'}
          onError={() => setImgFailed(true)}
          loading="lazy"
          className={`${sizeCls} rounded-full object-cover shadow-sm ${ringClassName}`}
          style={{ backgroundColor: candidate?.avatarColor || '#7c3aed' }}
        />
      ) : (
        <div
          className={`${sizeCls} rounded-full flex items-center justify-center font-extrabold text-white shadow-sm ${ringClassName}`}
          style={{ backgroundColor: candidate?.avatarColor || '#7c3aed' }}
          aria-label={candidate?.name || 'Candidate initials'}
        >
          {candidate?.initials || 'CN'}
        </div>
      )}

      {showStatusDot && (
        <span
          className={`absolute ${dotCls} rounded-full border-2`}
          style={{
            backgroundColor: isRecentlyActive ? 'var(--lwd-success)' : 'var(--lwd-warning)',
            borderColor: 'var(--lwd-surface)',
          }}
          title={candidate?.lastActive ? `Last active: ${candidate.lastActive}` : 'Active status'}
        />
      )}
    </div>
  );
}
