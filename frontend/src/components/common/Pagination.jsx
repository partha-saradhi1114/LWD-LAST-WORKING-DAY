import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, totalItems, pageSize, onPageChange }) {
  if (totalPages <= 1) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t"
      style={{ borderColor: 'var(--lwd-border)' }}
    >
      <p className="text-xs font-medium" style={{ color: 'var(--lwd-text-muted)' }}>
        Showing <span style={{ color: 'var(--lwd-text)' }}>{start}-{end}</span> of{' '}
        <span style={{ color: 'var(--lwd-text)' }}>{totalItems}</span> results
      </p>

      <div className="flex items-center gap-1.5">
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

        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className="w-8 h-8 text-xs font-bold rounded-lg border cursor-pointer"
            style={{
              backgroundColor: p === page ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
              borderColor: p === page ? 'var(--lwd-primary)' : 'var(--lwd-border)',
              color: p === page ? '#fff' : 'var(--lwd-text)',
            }}
          >
            {p}
          </button>
        ))}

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
    </div>
  );
}
