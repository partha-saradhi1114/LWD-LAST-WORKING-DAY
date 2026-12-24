import { useState } from 'react';
import Modal from '../common/Modal';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function ShortlistModal({ open, onClose, candidate }) {
  const { shortlistFolders, toggleShortlist, createShortlistFolder } = useWorkspace();
  const [folderId, setFolderId] = useState(shortlistFolders[0]?.id || 'fld-1');
  const [note, setNote] = useState('');
  const [newFolderName, setNewFolderName] = useState('');

  if (!candidate) return null;

  const handleSave = async () => {
    let targetFolder = folderId;
    if (newFolderName.trim()) {
      const created = await createShortlistFolder(newFolderName.trim());
      if (created) targetFolder = created.id;
    }
    await toggleShortlist(candidate.id, targetFolder, note, candidate);
    setNote('');
    setNewFolderName('');
    onClose();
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
            onClick={handleSave}
            className="px-4 py-2 text-xs font-bold lwd-btn-primary cursor-pointer"
          >
            Save to Shortlist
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
          >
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
