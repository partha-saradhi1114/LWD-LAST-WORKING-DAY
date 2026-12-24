import express from 'express';
import { z } from 'zod';
import Shortlist from '../models/Shortlist.js';
import ShortlistFolder from '../models/ShortlistFolder.js';
import CandidateProfile from '../models/CandidateProfile.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { formatZodError, isValidObjectId } from '../utils/validation.js';

const router = express.Router();

const SHORTLIST_STATUSES = ['Saved', 'Contacted', 'Interviewing', 'Finalist', 'On Hold'];

const folderSchema = z.object({
  name: z.string().trim().min(2, 'Folder name must be at least 2 characters').max(80),
  description: z.string().trim().max(300).optional().default(''),
});

const bulkShortlistSchema = z.object({
  ids: z.array(z.string().refine(isValidObjectId, 'Invalid shortlist ID')).min(1).max(200),
  action: z.enum(['status', 'move', 'remove']),
  status: z.enum(SHORTLIST_STATUSES).optional(),
  folderId: z
    .string()
    .optional()
    .refine((v) => !v || isValidObjectId(v), 'Invalid folderId'),
});

const toggleSchema = z.object({
  candidateId: z.string().refine(isValidObjectId, 'Valid candidateId is required'),
  folderId: z
    .string()
    .optional()
    .refine((v) => !v || isValidObjectId(v), 'Invalid folderId'),
  folderName: z.string().trim().max(80).optional(),
  note: z.string().trim().max(2000).optional().default(''),
});

const patchShortlistSchema = z.object({
  status: z.enum(SHORTLIST_STATUSES).optional(),
  note: z.string().trim().max(2000).optional(),
  folderName: z.string().trim().min(1).max(80).optional(),
  folderId: z
    .string()
    .optional()
    .refine((v) => !v || isValidObjectId(v), 'Invalid folderId'),
});

const DEFAULT_STARTER_FOLDERS = [
  { name: 'General Shortlist', description: 'Default folder for shortlisted candidates' },
  { name: 'Immediate Joiners', description: 'Candidates available within 0–15 days LWD' },
  { name: 'Finalist Pipeline', description: 'Top candidates in final interview stages' },
];

router.get('/folders', requireAuth, async (req, res) => {
  try {
    let folders = await ShortlistFolder.find({ companyId: req.user.companyId }).sort({ createdAt: 1 });
    if (folders.length === 0) {
      await Promise.all(
        DEFAULT_STARTER_FOLDERS.map((item) =>
          ShortlistFolder.updateOne(
            { companyId: req.user.companyId, name: item.name },
            {
              $setOnInsert: {
                companyId: req.user.companyId,
                name: item.name,
                description: item.description,
              },
            },
            { upsert: true }
          )
        )
      );
      folders = await ShortlistFolder.find({ companyId: req.user.companyId }).sort({ createdAt: 1 });
    }
    res.json({ folders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/folders', requireAuth, requirePermission('manageShortlists'), async (req, res) => {
  try {
    const parsed = folderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { name, description } = parsed.data;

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

router.patch('/folders/:id', requireAuth, requirePermission('manageShortlists'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid folder ID.' });
    }
    const parsed = folderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { name, description } = parsed.data;

    const conflict = await ShortlistFolder.findOne({
      companyId: req.user.companyId,
      name,
      _id: { $ne: req.params.id },
    });
    if (conflict) {
      return res.status(409).json({ message: 'A shortlist folder with this name already exists.' });
    }

    const folder = await ShortlistFolder.findOneAndUpdate(
      { _id: req.params.id, companyId: req.user.companyId },
      { $set: { name, ...(description !== undefined ? { description } : {}) } },
      { new: true, runValidators: true }
    );
    if (!folder) return res.status(404).json({ message: 'Folder not found.' });

    await Shortlist.updateMany(
      { companyId: req.user.companyId, folderId: folder._id },
      { $set: { folderName: folder.name } }
    );

    res.json({ folder });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/folders/:id', requireAuth, requirePermission('manageShortlists'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid folder ID.' });
    }
    const allFolders = await ShortlistFolder.find({ companyId: req.user.companyId }).sort({ createdAt: 1 });
    const target = allFolders.find((f) => String(f._id) === String(req.params.id));
    if (!target) return res.status(404).json({ message: 'Folder not found.' });
    if (allFolders.length <= 1) {
      return res.status(400).json({ message: 'At least one shortlist folder must remain.' });
    }

    const fallbackFolder = allFolders.find((f) => String(f._id) !== String(req.params.id));
    await Shortlist.updateMany(
      { companyId: req.user.companyId, folderId: target._id },
      { $set: { folderId: fallbackFolder._id, folderName: fallbackFolder.name } }
    );
    await target.deleteOne();

    res.json({ deleted: true, fallbackFolderId: fallbackFolder._id, fallbackFolderName: fallbackFolder.name });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/bulk', requireAuth, requirePermission('manageShortlists'), async (req, res) => {
  try {
    const parsed = bulkShortlistSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { ids, action, status, folderId } = parsed.data;

    if (action === 'remove') {
      const result = await Shortlist.deleteMany({
        _id: { $in: ids },
        companyId: req.user.companyId,
      });
      return res.json({ deletedCount: result.deletedCount });
    }

    if (action === 'status') {
      if (!status) return res.status(400).json({ message: 'Status is required for bulk status update.' });
      await Shortlist.updateMany(
        { _id: { $in: ids }, companyId: req.user.companyId },
        { $set: { status } }
      );
      return res.json({ updated: true, status });
    }

    if (action === 'move') {
      if (!folderId) return res.status(400).json({ message: 'Target folderId is required.' });
      const folder = await ShortlistFolder.findOne({ _id: folderId, companyId: req.user.companyId });
      if (!folder) return res.status(404).json({ message: 'Target folder not found.' });
      await Shortlist.updateMany(
        { _id: { $in: ids }, companyId: req.user.companyId },
        { $set: { folderId: folder._id, folderName: folder.name } }
      );
      return res.json({ updated: true, folderId: folder._id, folderName: folder.name });
    }

    res.status(400).json({ message: 'Unsupported bulk action.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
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
    const parsed = toggleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { candidateId, folderId, folderName, note } = parsed.data;

    const existing = await Shortlist.findOne({ companyId: req.user.companyId, candidateId });
    if (existing) {
      await existing.deleteOne();
      return res.json({ shortlisted: false, candidateId });
    }

    const candidate = await CandidateProfile.findById(candidateId);
    if (!candidate || !candidate.consent?.discoverableInLwd) {
      return res.status(404).json({ message: 'Candidate not found or not discoverable.' });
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
      note,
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
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid shortlist ID.' });
    }
    const parsed = patchShortlistSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { status, note, folderName, folderId } = parsed.data;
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
      { new: true, runValidators: true }
    ).populate('addedBy', 'name role');
    if (!updated) return res.status(404).json({ message: 'Shortlist record not found.' });
    res.json({ shortlist: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
