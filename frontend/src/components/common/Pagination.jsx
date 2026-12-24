import { ChevronLeft, ChevronRight } from 'lucide-react';

function buildPageWindow(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push('ellipsis-left');
  for (let p = left; p <= right; p += 1) pages.push(p);
  if (right < total - 1) pages.push('ellipsis-right');
  pages.push(total);
  return pages;
}

export default function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  startOffset = 0,
  overallTotal,
}) {
  if (totalPages <= 1 && startOffset === 0) return null;
  if (totalItems <= 0) return null;

  const start = startOffset + (page - 1) * pageSize + 1;
  const end = startOffset + Math.min(page * pageSize, totalItems);
  const displayTotal = overallTotal ?? startOffset + totalItems;
  const pageTokens = buildPageWindow(page, Math.max(1, totalPages));

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t"
      style={{ borderColor: 'var(--lwd-border)' }}
    >
      <p className="text-xs font-medium" style={{ color: 'var(--lwd-text-muted)' }}>
        Showing <span style={{ color: 'var(--lwd-text)' }}>{start}–{end}</span> of{' '}
        <span style={{ color: 'var(--lwd-text)' }}>{displayTotal}</span> results
      </p>

      {totalPages > 1 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="px-2.5 py-1.5 text-xs font-semibold border rounded-lg disabled:opacity-40 cursor-pointer flex items-center gap-1"
            style={{
              backgroundColor: 'var(--lwd-surface)',
              borderColor: 'var(--lwd-border)',
              color: 'var(--lwd-text)',
            }}
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </button>

          {pageTokens.map((token) =>
            typeof token === 'string' ? (
              <span
                key={token}
                className="px-1.5 text-xs font-semibold select-none"
                style={{ color: 'var(--lwd-text-muted)' }}
              >
                …
              </span>
            ) : (
              <button
                key={token}
                type="button"
                onClick={() => onPageChange(token)}
                className="w-8 h-8 text-xs font-bold rounded-lg border cursor-pointer"
                style={{
                  backgroundColor: token === page ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
                  borderColor: token === page ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                  color: token === page ? '#fff' : 'var(--lwd-text)',
                }}
              >
                {token}
              </button>
            )
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="px-2.5 py-1.5 text-xs font-semibold border rounded-lg disabled:opacity-40 cursor-pointer flex items-center gap-1"
            style={{
              backgroundColor: 'var(--lwd-surface)',
              borderColor: 'var(--lwd-border)',
              color: 'var(--lwd-text)',
            }}
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
