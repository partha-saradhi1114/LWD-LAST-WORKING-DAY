import express from 'express';
import Shortlist from '../models/Shortlist.js';
import ShortlistFolder from '../models/ShortlistFolder.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';

const router = express.Router();

router.get('/folders', requireAuth, async (req, res) => {
  try {
    const folders = await ShortlistFolder.find({ companyId: req.user.companyId }).sort({ createdAt: 1 });
    res.json({ folders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/folders', requireAuth, requirePermission('manageShortlists'), async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    if (!name) return res.status(400).json({ message: 'Folder name is required.' });

    const existing = await ShortlistFolder.findOne({ companyId: req.user.companyId, name });
    if (existing) return res.status(200).json({ folder: existing });

    const folder = await ShortlistFolder.create({
      companyId: req.user.companyId,
      name,
      description,
    });
    res.status(201).json({ folder });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const items = await Shortlist.find({ companyId: req.user.companyId })
      .populate('candidateId', '-contactEmail -contactPhone')
      .populate('addedBy', 'name role')
      .sort({ createdAt: -1 });
    res.json({ shortlists: items });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/toggle', requireAuth, requirePermission('manageShortlists'), async (req, res) => {
  try {
    const { candidateId, folderId, folderName, note } = req.body;
    const existing = await Shortlist.findOne({ companyId: req.user.companyId, candidateId });
    if (existing) {
      await existing.deleteOne();
      return res.json({ shortlisted: false, candidateId });
    }

    let resolvedFolder = null;
    if (folderId) {
      resolvedFolder = await ShortlistFolder.findOne({ _id: folderId, companyId: req.user.companyId });
    }
    if (!resolvedFolder) {
      resolvedFolder = await ShortlistFolder.findOne({ companyId: req.user.companyId }).sort({ createdAt: 1 });
    }

    const created = await Shortlist.create({
      companyId: req.user.companyId,
      candidateId,
      addedBy: req.user._id,
      folderId: resolvedFolder?._id,
      folderName: resolvedFolder?.name || folderName || 'General Shortlist',
      note: note || '',
    });
    const populated = await Shortlist.findById(created._id)
      .populate('candidateId', '-contactEmail -contactPhone')
      .populate('addedBy', 'name role');
    res.status(201).json({ shortlisted: true, shortlist: populated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id', requireAuth, requirePermission('manageShortlists'), async (req, res) => {
  try {
    const { status, note, folderName, folderId } = req.body;
    const updated = await Shortlist.findOneAndUpdate(
      { _id: req.params.id, companyId: req.user.companyId },
      {
        $set: {
          ...(status && { status }),
          ...(note !== undefined && { note }),
          ...(folderName && { folderName }),
          ...(folderId && { folderId }),
        },
      },
      { new: true }
    ).populate('addedBy', 'name role');
    if (!updated) return res.status(404).json({ message: 'Shortlist record not found.' });
    res.json({ shortlist: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
