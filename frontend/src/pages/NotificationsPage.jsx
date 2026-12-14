import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Clock, Settings, Users } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import EmptyState from '../components/common/EmptyState';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { notifications, markAllNotificationsRead } = useWorkspace();
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'

  const unreadCount = notifications.filter((n) => n.unread).length;
  const visible =
    filter === 'unread' ? notifications.filter((n) => n.unread) : notifications;

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
            Notifications
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
            Job360 sync alerts, candidate LWD matches, application updates, and credit notices
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="px-3.5 py-2 text-xs font-bold lwd-btn-primary flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="px-3.5 py-2 text-xs font-semibold lwd-btn-secondary flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-4 h-4" /> Preferences
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {[
          { label: 'Total Notifications', val: notifications.length },
          { label: 'Unread Alerts', val: unreadCount },
          { label: 'Read', val: notifications.length - unreadCount },
        ].map((s) => (
          <div key={s.label} className="lwd-card p-4 flex items-center justify-between">
            <span className="text-xs font-semibold" style={{ color: 'var(--lwd-text-muted)' }}>
              {s.label}
            </span>
            <span className="text-xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
              {s.val}
            </span>
          </div>
        ))}
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2">
        {[
          { id: 'all', label: `All (${notifications.length})` },
          { id: 'unread', label: `Unread (${unreadCount})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className="px-3.5 py-1.5 text-xs font-bold rounded-full border cursor-pointer"
            style={{
              backgroundColor: filter === t.id ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
              borderColor: filter === t.id ? 'var(--lwd-primary)' : 'var(--lwd-border)',
              color: filter === t.id ? '#fff' : 'var(--lwd-text-secondary)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="No unread notifications right now. New Job360 sync events and candidate alerts will appear here."
          action={
            <button
              type="button"
              onClick={() => navigate('/candidates')}
              className="px-4 py-2 text-xs font-bold lwd-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Users className="w-4 h-4" /> Browse Candidate Database
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((n) => (
            <div
              key={n.id}
              className="lwd-card lwd-card-hover p-4 sm:p-5 flex items-start justify-between gap-4"
              style={{
                borderColor: n.unread ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                backgroundColor: n.unread ? 'var(--lwd-accent-soft)' : 'var(--lwd-surface)',
              }}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: n.unread ? 'var(--lwd-primary)' : 'var(--lwd-surface-muted)',
                    color: n.unread ? '#fff' : 'var(--lwd-text-muted)',
                  }}
                >
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold" style={{ color: 'var(--lwd-text)' }}>
                      {n.title}
                    </h2>
                    {n.unread && (
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: 'var(--lwd-primary)', color: '#fff' }}
                      >
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--lwd-text-secondary)' }}>
                    {n.detail}
                  </p>
                </div>
              </div>

              <span
                className="inline-flex items-center gap-1 text-[11px] font-medium shrink-0"
                style={{ color: 'var(--lwd-text-muted)' }}
              >
                <Clock className="w-3 h-3" /> {n.time}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
