import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderPlus, BookmarkCheck, Eye, MessageSquarePlus } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';

const SHORTLIST_STATUSES = ['Saved', 'Contacted', 'Interviewing', 'Finalist', 'On Hold'];

export default function ShortlistsPage() {
  const navigate = useNavigate();
  const {
    candidates,
    shortlists,
    shortlistFolders,
    createShortlistFolder,
    updateShortlistEntry,
  } = useWorkspace();

  const [selectedFolder, setSelectedFolder] = useState('ALL');
  const [newFolder, setNewFolder] = useState('');
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [modalFolderName, setModalFolderName] = useState('');
  const [modalFolderDesc, setModalFolderDesc] = useState('');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');

  const visibleEntries = shortlists.filter((s) =>
    selectedFolder === 'ALL' ? true : s.folderId === selectedFolder
  );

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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
            Shortlists & Talent Folders
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
            Organize saved Job360 candidates into hiring folders with team notes and pipeline status
          </p>
        </div>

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
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedFolder(f.id)}
                className="w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--lwd-accent-soft)' : 'transparent',
                  color: active ? 'var(--lwd-accent-text)' : 'var(--lwd-text-secondary)',
                  fontWeight: active ? 700 : 500,
                }}
              >
                <span className="truncate">{f.name}</span>
                <span className="font-mono-code">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Saved Candidates */}
        <div className="lg:col-span-9 space-y-3">
          {visibleEntries.length === 0 ? (
            <EmptyState
              icon={BookmarkCheck}
              title="No candidates in this folder"
              description="Shortlist candidates from the Candidate Database to organize them here."
              action={
                <button
                  type="button"
                  onClick={() => navigate('/candidates')}
                  className="px-4 py-2 text-xs font-bold lwd-btn-primary cursor-pointer"
                >
                  Browse Candidate Database
                </button>
              }
            />
          ) : (
            visibleEntries.map((entry) => {
              const cand = candidates.find((c) => c.id === entry.candidateId);
              if (!cand) return null;
              const folder = shortlistFolders.find((f) => f.id === entry.folderId);

              return (
                <div key={entry.id} className="lwd-card p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-white"
                        style={{ backgroundColor: cand.avatarColor }}
                      >
                        {cand.initials}
                      </div>
                      <div>
                        <button
                          type="button"
                          onClick={() => navigate(`/candidates/${cand.id}`)}
                          className="text-base font-extrabold font-display hover:underline cursor-pointer"
                          style={{ color: 'var(--lwd-text)' }}
                        >
                          {cand.name}
                        </button>
                        <p className="text-xs" style={{ color: 'var(--lwd-text-secondary)' }}>
                          {cand.designation} • {cand.location} • {cand.availability}
                        </p>
                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
                          Folder: <strong>{folder?.name}</strong> • Added by {entry.addedBy} on {entry.addedAt}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={entry.status}
                        onChange={(e) => updateShortlistEntry(entry.id, { status: e.target.value })}
                        className="px-2.5 py-1.5 text-xs font-bold lwd-input"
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
                        title="View Profile"
                      >
                        <Eye className="w-4 h-4" />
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
    </div>
  );
}
