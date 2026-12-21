import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function ShortlistModal({ open, onClose, candidate }) {
  const { shortlistFolders, toggleShortlist, createShortlistFolder } = useWorkspace();
  const [folderId, setFolderId] = useState('');
  const [note, setNote] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (shortlistFolders.length > 0) {
      setFolderId((prev) =>
        shortlistFolders.some((f) => f.id === prev) ? prev : shortlistFolders[0].id
      );
    } else {
      setFolderId('');
    }
  }, [open, shortlistFolders]);

  if (!candidate) return null;

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      let targetFolder = folderId;
      if (newFolderName.trim()) {
        const created = await createShortlistFolder(newFolderName.trim());
        if (created?.id) targetFolder = created.id;
      }
      await toggleShortlist(candidate.id, targetFolder, note);
      setNote('');
      setNewFolderName('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Shortlist ${candidate.name}`}
      subtitle="Save candidate to a hiring folder with recruiter notes"
      maxWidth="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--lwd-border)', color: 'var(--lwd-text)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-4 py-2 text-xs font-bold lwd-btn-primary cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save to Shortlist'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
            Choose Shortlist Folder
          </label>
          <select
            value={folderId}
            onChange={(e) => setFolderId(e.target.value)}
            className="w-full px-3 py-2 text-xs lwd-input"
            style={{ color: folderId ? 'var(--lwd-text)' : 'var(--lwd-text-muted)' }}
          >
            {shortlistFolders.length === 0 && (
              <option value="">Create a new folder below...</option>
            )}
            {shortlistFolders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
            Or Create New Folder (Optional)
          </label>
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="e.g. Q1 Frontend Finalists"
            className="w-full px-3 py-2 text-xs lwd-input"
          />
        </div>

        <div>
          <label className="block text-xs font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
            Recruiter Note
          </label>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add role fit, notice period, or salary alignment notes..."
            className="w-full px-3 py-2 text-xs lwd-input"
          />
        </div>
      </div>
    </Modal>
  );
}
