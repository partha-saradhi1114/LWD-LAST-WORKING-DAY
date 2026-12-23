import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderPlus,
  BookmarkCheck,
  Eye,
  MessageSquarePlus,
  Search,
  Download,
  Unlock,
  CheckCircle2,
  Trash2,
  Pencil,
  Check,
  X,
  FolderInput,
  Briefcase,
  IndianRupee,
  Clock,
  MapPin,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import UnlockContactModal from '../components/candidates/UnlockContactModal';

const SHORTLIST_STATUSES = ['Saved', 'Contacted', 'Interviewing', 'Finalist', 'On Hold'];

export default function ShortlistsPage() {
  const navigate = useNavigate();
  const {
    candidates,
    shortlists,
    shortlistFolders,
    createShortlistFolder,
    renameShortlistFolder,
    deleteShortlistFolder,
    updateShortlistEntry,
    toggleShortlist,
    bulkUpdateShortlists,
    isContactUnlocked,
    notify,
  } = useWorkspace();

  const [selectedFolder, setSelectedFolder] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  const [newFolder, setNewFolder] = useState('');
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [modalFolderName, setModalFolderName] = useState('');
  const [modalFolderDesc, setModalFolderDesc] = useState('');

  const [renamingFolderId, setRenamingFolderId] = useState(null);
  const [renameFolderDraft, setRenameFolderDraft] = useState('');
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState(null);

  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [unlockCandidate, setUnlockCandidate] = useState(null);

  const folderEntries = useMemo(() => {
    return shortlists.filter((s) =>
      selectedFolder === 'ALL' ? true : s.folderId === selectedFolder
    );
  }, [shortlists, selectedFolder]);

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return folderEntries.filter((entry) => {
      const cand = candidates.find((c) => c.id === entry.candidateId);
      if (!cand) return false;
      if (statusFilter !== 'ALL' && entry.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        cand.name,
        cand.designation,
        cand.currentCompany,
        cand.location,
        cand.job360CandidateId,
        cand.availability,
        entry.note,
        ...(Array.isArray(cand.skills) ? cand.skills : []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [folderEntries, candidates, statusFilter, searchQuery]);

  // Keep selectedIds synced with currently visible items
  useEffect(() => {
    const visibleSet = new Set(visibleEntries.map((e) => e.id));
    setSelectedIds((prev) => prev.filter((id) => visibleSet.has(id)));
  }, [visibleEntries]);

  const allVisibleSelected =
    visibleEntries.length > 0 && visibleEntries.every((e) => selectedIds.includes(e.id));

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleEntries.map((e) => e.id));
    }
  };

  const handleAddFolder = async (e) => {
    e.preventDefault();
    if (!newFolder.trim()) {
      setModalFolderName('');
      setModalFolderDesc('');
      setFolderModalOpen(true);
      return;
    }
    const created = await createShortlistFolder(newFolder.trim(), 'Custom shortlist folder');
    if (created?.id) {
      setSelectedFolder(created.id);
    }
    setNewFolder('');
  };

  const handleModalCreateFolder = async (e) => {
    e.preventDefault();
    if (!modalFolderName.trim()) return;
    const created = await createShortlistFolder(
      modalFolderName.trim(),
      modalFolderDesc.trim() || 'Custom shortlist folder'
    );
    if (created?.id) {
      setSelectedFolder(created.id);
    }
    setFolderModalOpen(false);
    setModalFolderName('');
    setModalFolderDesc('');
  };

  const handleSaveRenameFolder = async (folderId) => {
    const updated = await renameShortlistFolder(folderId, renameFolderDraft);
    if (updated) {
      setRenamingFolderId(null);
      setRenameFolderDraft('');
    }
  };

  const handleConfirmDeleteFolder = async (folderId) => {
    const fallbackId = await deleteShortlistFolder(folderId);
    setConfirmDeleteFolderId(null);
    if (selectedFolder === folderId) {
      setSelectedFolder(fallbackId || 'ALL');
    }
  };

  const handleExportCsv = (onlySelected = false) => {
    const targetEntries =
      onlySelected && selectedIds.length > 0
        ? visibleEntries.filter((e) => selectedIds.includes(e.id))
        : visibleEntries;

    if (targetEntries.length === 0) {
      notify('No shortlisted candidates to export for the current view.', 'info');
      return;
    }

    const csvEscape = (val) => {
      const str = String(val ?? '').replace(/\r?\n/g, ' ');
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Job360 ID',
      'Name',
      'Designation',
      'Current Company',
      'Experience (Years)',
      'Location',
      'Availability / Notice',
      'LWD Date',
      'Expected Salary',
      'Skills',
      'Folder',
      'Shortlist Status',
      'Contact Status',
      'Email',
      'Phone',
      'Recruiter Note',
      'Added By',
      'Added At',
    ];

    const rows = targetEntries.map((entry) => {
      const cand = candidates.find((c) => c.id === entry.candidateId);
      if (!cand) return null;
      const folder = shortlistFolders.find((f) => f.id === entry.folderId);
      const unlocked = isContactUnlocked(cand.id);
      return [
        cand.job360CandidateId || '',
        cand.name || '',
        cand.designation || '',
        cand.currentCompany || '',
        cand.experienceYears ?? '',
        cand.location || '',
        cand.availability || '',
        cand.lwdDate || '',
        cand.salaryDisplay || (cand.expectedSalaryLpa ? `₹${cand.expectedSalaryLpa} LPA` : ''),
        (cand.skills || []).join('; '),
        folder?.name || entry.folderName || 'General Shortlist',
        entry.status || 'Saved',
        unlocked ? 'Unlocked' : 'Locked',
        unlocked ? cand.unlockedEmail || 'Unlocked' : cand.maskedEmail || 'Locked',
        unlocked ? cand.unlockedPhone || 'Unlocked' : cand.maskedPhone || 'Locked',
        entry.note || '',
        entry.addedBy || '',
        entry.addedAt || '',
      ]
        .map(csvEscape)
        .join(',');
    }).filter(Boolean);

    const csvContent = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const activeFolderName =
      selectedFolder === 'ALL'
        ? 'all'
        : (shortlistFolders.find((f) => f.id === selectedFolder)?.name || 'folder')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');
    link.download = `lwd-shortlist-${activeFolderName}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify(`Exported ${rows.length} shortlisted candidate(s) to CSV.`);
  };

  const handleBulkMove = async (targetFolderId) => {
    if (!targetFolderId || selectedIds.length === 0) return;
    const folder = shortlistFolders.find((f) => f.id === targetFolderId);
    const ok = await bulkUpdateShortlists(selectedIds, 'move', {
      folderId: targetFolderId,
      folderName: folder?.name || '',
    });
    if (ok) setSelectedIds([]);
  };

  const handleBulkStatus = async (nextStatus) => {
    if (!nextStatus || selectedIds.length === 0) return;
    const ok = await bulkUpdateShortlists(selectedIds, 'status', { status: nextStatus });
    if (ok) setSelectedIds([]);
  };

  const handleBulkRemove = async () => {
    if (selectedIds.length === 0) return;
    const ok = await bulkUpdateShortlists(selectedIds, 'remove');
    if (ok) setSelectedIds([]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
            Shortlists & Talent Folders
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExportCsv(false)}
            className="px-3.5 py-2 text-xs font-bold rounded-xl border inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--lwd-surface)',
              borderColor: 'var(--lwd-border-strong)',
              color: 'var(--lwd-primary)',
            }}
            title="Export visible shortlisted candidates to CSV"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV ({visibleEntries.length})
          </button>

          <form onSubmit={handleAddFolder} className="flex items-center gap-2">
            <input
              type="text"
              value={newFolder}
              onChange={(e) => setNewFolder(e.target.value)}
              placeholder="New shortlist folder name..."
              className="px-3 py-2 text-xs lwd-input"
            />
            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-bold lwd-btn-primary flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FolderPlus className="w-4 h-4" /> Create Folder
            </button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Folders Rail */}
        <div className="lg:col-span-3 lwd-card p-3 space-y-1.5">
          <button
            type="button"
            onClick={() => setSelectedFolder('ALL')}
            className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer"
            style={{
              backgroundColor: selectedFolder === 'ALL' ? 'var(--lwd-primary)' : 'transparent',
              color: selectedFolder === 'ALL' ? '#fff' : 'var(--lwd-text)',
            }}
          >
            <span>All Shortlisted</span>
            <span>{shortlists.length}</span>
          </button>

          {shortlistFolders.map((f) => {
            const count = shortlists.filter((s) => s.folderId === f.id).length;
            const active = selectedFolder === f.id;
            const isRenaming = renamingFolderId === f.id;
            const isConfirmingDelete = confirmDeleteFolderId === f.id;

            if (isRenaming) {
              return (
                <div
                  key={f.id}
                  className="p-2 rounded-xl border space-y-1.5"
                  style={{ borderColor: 'var(--lwd-primary)', backgroundColor: 'var(--lwd-surface-muted)' }}
                >
                  <input
                    autoFocus
                    value={renameFolderDraft}
                    onChange={(e) => setRenameFolderDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveRenameFolder(f.id);
                      } else if (e.key === 'Escape') {
                        setRenamingFolderId(null);
                      }
                    }}
                    className="w-full px-2.5 py-1.5 text-xs lwd-input"
                  />
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setRenamingFolderId(null)}
                      className="p-1 rounded border cursor-pointer"
                      style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-muted)' }}
                      title="Cancel"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveRenameFolder(f.id)}
                      className="p-1 rounded text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--lwd-primary)' }}
                      title="Save folder name"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={f.id}
                className="group rounded-xl flex items-center justify-between gap-1 pr-1.5 transition-colors"
                style={{
                  backgroundColor: active ? 'var(--lwd-accent-soft)' : 'transparent',
                }}
              >
                <button
                  type="button"
                  onClick={() => setSelectedFolder(f.id)}
                  className="flex-1 min-w-0 text-left px-3 py-2.5 text-xs flex items-center justify-between gap-2 cursor-pointer"
                  style={{
                    color: active ? 'var(--lwd-accent-text)' : 'var(--lwd-text-secondary)',
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  <span className="truncate">{f.name}</span>
                  <span className="font-mono-code shrink-0">{count}</span>
                </button>

                {isConfirmingDelete ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleConfirmDeleteFolder(f.id)}
                      className="px-1.5 py-0.5 text-[10px] font-bold rounded text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--lwd-danger)' }}
                    >
                      Del
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteFolderId(null)}
                      className="px-1 py-0.5 text-[10px] rounded border cursor-pointer"
                      style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-muted)' }}
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingFolderId(f.id);
                        setRenameFolderDraft(f.name);
                        setConfirmDeleteFolderId(null);
                      }}
                      className="p-1 rounded hover:bg-black/5 cursor-pointer"
                      style={{ color: 'var(--lwd-text-muted)' }}
                      title="Rename Folder"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    {shortlistFolders.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteFolderId(f.id)}
                        className="p-1 rounded hover:bg-black/5 cursor-pointer"
                        style={{ color: 'var(--lwd-danger)' }}
                        title="Delete Folder"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Saved Candidates & Filters */}
        <div className="lg:col-span-9 space-y-3.5">
          {/* Search + Status Filter Toolbar */}
          <div className="lwd-card p-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--lwd-text-muted)' }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search shortlisted candidates by name, skills, location, or note..."
                  className="w-full pl-9 pr-8 py-2 text-xs lwd-input"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    style={{ color: 'var(--lwd-text-muted)' }}
                    aria-label="Clear shortlist search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {visibleEntries.length > 0 && (
                <label
                  className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-xl border cursor-pointer select-none shrink-0"
                  style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text-secondary)' }}
                >
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    className="rounded cursor-pointer"
                  />
                  <span>Select All ({visibleEntries.length})</span>
                </label>
              )}
            </div>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {['ALL', ...SHORTLIST_STATUSES].map((st) => {
                const count =
                  st === 'ALL'
                    ? folderEntries.length
                    : folderEntries.filter((e) => e.status === st).length;
                const active = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className="px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--lwd-primary)' : 'var(--lwd-surface)',
                      borderColor: active ? 'var(--lwd-primary)' : 'var(--lwd-border)',
                      color: active ? '#ffffff' : 'var(--lwd-text-secondary)',
                    }}
                  >
                    {st === 'ALL' ? 'All' : st} ({count})
                  </button>
                );
              })}
            </div>

            {/* Bulk Action Bar */}
            {selectedIds.length > 0 && (
              <div
                className="p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs"
                style={{
                  backgroundColor: 'var(--lwd-accent-soft)',
                  borderColor: 'var(--lwd-primary)',
                }}
              >
                <div className="flex items-center gap-2 font-bold" style={{ color: 'var(--lwd-accent-text)' }}>
                  <span>{selectedIds.length} selected</span>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-[11px] underline cursor-pointer font-semibold"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        handleBulkMove(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="px-2.5 py-1.5 text-[11px] font-bold lwd-input"
                  >
                    <option value="">Move to Folder...</option>
                    {shortlistFolders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>

                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        handleBulkStatus(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="px-2.5 py-1.5 text-[11px] font-bold lwd-input"
                  >
                    <option value="">Change Status...</option>
                    {SHORTLIST_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleExportCsv(true)}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--lwd-surface)',
                      borderColor: 'var(--lwd-border-strong)',
                      color: 'var(--lwd-primary)',
                    }}
                  >
                    <Download className="w-3.5 h-3.5" /> Export Selected
                  </button>

                  <button
                    type="button"
                    onClick={handleBulkRemove}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                    style={{ backgroundColor: 'var(--lwd-danger)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            )}
          </div>

          {visibleEntries.length === 0 ? (
            <EmptyState
              icon={BookmarkCheck}
              title={
                folderEntries.length === 0
                  ? 'No candidates in this folder'
                  : 'No shortlisted candidates match your filters'
              }
              description={
                folderEntries.length === 0
                  ? 'Shortlist candidates from the Candidate Database to organize them here.'
                  : 'Try clearing your search query or switching the status filter.'
              }
              action={
                folderEntries.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => navigate('/candidates')}
                    className="px-4 py-2 text-xs font-bold lwd-btn-primary cursor-pointer"
                  >
                    Browse Candidate Database
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('ALL');
                    }}
                    className="px-4 py-2 text-xs font-bold lwd-btn-secondary cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )
              }
            />
          ) : (
            visibleEntries.map((entry) => {
              const cand = candidates.find((c) => c.id === entry.candidateId);
              if (!cand) return null;
              const folder = shortlistFolders.find((f) => f.id === entry.folderId);
              const unlocked = isContactUnlocked(cand.id);
              const isSelected = selectedIds.includes(entry.id);
              const skills = Array.isArray(cand.skills) ? cand.skills : [];

              return (
                <div
                  key={entry.id}
                  className="lwd-card lwd-card-hover p-5 space-y-3"
                  style={{
                    borderColor: isSelected ? 'var(--lwd-primary)' : undefined,
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(entry.id)}
                        className="mt-1.5 rounded cursor-pointer shrink-0"
                        aria-label={`Select ${cand.name}`}
                      />
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-white shrink-0"
                        style={{ backgroundColor: cand.avatarColor }}
                      >
                        {cand.initials}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/candidates/${cand.id}`)}
                            className="text-base font-extrabold font-display hover:underline cursor-pointer"
                            style={{ color: 'var(--lwd-text)' }}
                          >
                            {cand.name}
                          </button>
                          {cand.job360CandidateId && (
                            <span
                              className="text-[10px] font-mono-code font-bold px-2 py-0.5 rounded-full"
                              style={{ backgroundColor: 'var(--lwd-accent-soft)', color: 'var(--lwd-accent-text)' }}
                            >
                              {cand.job360CandidateId}
                            </span>
                          )}
                          {unlocked && (
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1"
                              style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
                            >
                              <CheckCircle2 className="w-3 h-3" /> Contact Unlocked
                            </span>
                          )}
                        </div>

                        <p className="text-xs font-medium" style={{ color: 'var(--lwd-text-secondary)' }}>
                          {cand.designation}
                          {cand.currentCompany ? ` • ${cand.currentCompany}` : ''}
                        </p>

                        <div
                          className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px]"
                          style={{ color: 'var(--lwd-text-muted)' }}
                        >
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="w-3 h-3" /> {cand.experienceYears ?? 0} yrs
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {cand.location}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--lwd-text)' }}>
                            <IndianRupee className="w-3 h-3" /> {cand.salaryDisplay || `${cand.expectedSalaryLpa || 0} LPA`}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--lwd-success)' }}>
                            <Clock className="w-3 h-3" /> {cand.availability}
                          </span>
                        </div>

                        {/* Candidate Skills Chips */}
                        {skills.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {skills.slice(0, 6).map((skill) => (
                              <span
                                key={skill}
                                className="px-2 py-0.5 text-[10px] font-semibold rounded-md border"
                                style={{
                                  backgroundColor: 'var(--lwd-surface-muted)',
                                  borderColor: 'var(--lwd-border)',
                                  color: 'var(--lwd-text-secondary)',
                                }}
                              >
                                {skill}
                              </span>
                            ))}
                            {skills.length > 6 && (
                              <span className="text-[10px] font-bold" style={{ color: 'var(--lwd-text-muted)' }}>
                                +{skills.length - 6} more
                              </span>
                            )}
                          </div>
                        )}

                        <p className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
                          Folder: <strong>{folder?.name || entry.folderName || 'General Shortlist'}</strong> • Added by {entry.addedBy} on {entry.addedAt}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {/* Unlock Contact / View Contact Button */}
                      <button
                        type="button"
                        onClick={() => setUnlockCandidate(cand)}
                        className={`px-3 py-1.5 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                          unlocked ? 'rounded-xl border' : 'lwd-btn-primary'
                        }`}
                        style={
                          unlocked
                            ? {
                                backgroundColor: 'var(--lwd-success-soft)',
                                borderColor: 'var(--lwd-success)',
                                color: 'var(--lwd-success)',
                              }
                            : undefined
                        }
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        {unlocked ? 'View Contact' : 'Unlock (1 Credit)'}
                      </button>

                      {/* Move Folder Dropdown */}
                      <div className="inline-flex items-center gap-1">
                        <FolderInput className="w-3.5 h-3.5 hidden sm:inline" style={{ color: 'var(--lwd-text-muted)' }} />
                        <select
                          value={entry.folderId}
                          onChange={(e) => {
                            const target = shortlistFolders.find((f) => f.id === e.target.value);
                            if (target) {
                              updateShortlistEntry(entry.id, {
                                folderId: target.id,
                                folderName: target.name,
                              });
                            }
                          }}
                          className="px-2 py-1.5 text-xs font-semibold lwd-input max-w-[140px]"
                          title="Move to Folder"
                        >
                          {shortlistFolders.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Status Dropdown */}
                      <select
                        value={entry.status}
                        onChange={(e) => updateShortlistEntry(entry.id, { status: e.target.value })}
                        className="px-2.5 py-1.5 text-xs font-bold lwd-input"
                        title="Shortlist Status"
                      >
                        {SHORTLIST_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => navigate(`/candidates/${cand.id}`)}
                        className="p-2 rounded-lg border cursor-pointer"
                        style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-primary)' }}
                        title="View Full Profile"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleShortlist(cand.id)}
                        className="p-2 rounded-lg border cursor-pointer"
                        style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-danger)' }}
                        title="Remove from Shortlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Note Box */}
                  <div
                    className="p-3 rounded-xl border text-xs"
                    style={{ backgroundColor: 'var(--lwd-surface-muted)', borderColor: 'var(--lwd-border)' }}
                  >
                    {editingNoteId === entry.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          className="w-full p-2 text-xs lwd-input"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="px-3 py-1 rounded-lg border cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateShortlistEntry(entry.id, { note: noteDraft });
                              setEditingNoteId(null);
                            }}
                            className="px-3 py-1 font-bold lwd-btn-primary cursor-pointer"
                          >
                            Save Note
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <p style={{ color: 'var(--lwd-text-secondary)' }}>
                          <strong>Recruiter Note:</strong> {entry.note}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(entry.id);
                            setNoteDraft(entry.note);
                          }}
                          className="inline-flex items-center gap-1 font-semibold shrink-0 cursor-pointer"
                          style={{ color: 'var(--lwd-primary)' }}
                        >
                          <MessageSquarePlus className="w-3.5 h-3.5" /> Edit
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Create Folder Modal (when clicking Create Folder without inline text) */}
      <Modal
        open={folderModalOpen}
        onClose={() => setFolderModalOpen(false)}
        title="Create Shortlist Folder"
        subtitle="Group shortlisted Job360 candidates by role, department, or notice window"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleModalCreateFolder} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              Folder Name
            </label>
            <input
              autoFocus
              required
              value={modalFolderName}
              onChange={(e) => setModalFolderName(e.target.value)}
              placeholder="e.g. Q1 React Immediate Joiners"
              className="w-full px-3 py-2 lwd-input"
            />
          </div>
          <div>
            <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              Description (Optional)
            </label>
            <input
              value={modalFolderDesc}
              onChange={(e) => setModalFolderDesc(e.target.value)}
              placeholder="e.g. Candidates with LWD within 15 days"
              className="w-full px-3 py-2 lwd-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFolderModalOpen(false)}
              className="px-4 py-2 font-semibold rounded-lg border cursor-pointer"
              style={{ borderColor: 'var(--lwd-border)' }}
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 font-bold lwd-btn-primary cursor-pointer">
              Create Folder
            </button>
          </div>
        </form>
      </Modal>

      {/* Unlock / View Contact Modal directly from Shortlists */}
      <UnlockContactModal
        open={Boolean(unlockCandidate)}
        onClose={() => setUnlockCandidate(null)}
        candidate={unlockCandidate}
      />
    </div>
  );
}
