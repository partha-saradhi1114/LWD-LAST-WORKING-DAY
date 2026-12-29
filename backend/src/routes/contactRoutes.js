import express from 'express';
import { z } from 'zod';
import CandidateContact from '../models/CandidateContact.js';
import { requireAuth } from '../middleware/auth.js';
import { formatZodError, isValidObjectId } from '../utils/validation.js';

const router = express.Router();

const contactUpdateSchema = z
  .object({
    followUpStatus: z.string().trim().min(2, 'Follow-up status is required').max(100).optional(),
    lastNote: z.string().trim().max(2000, 'Note cannot exceed 2000 characters').optional(),
  })
  .refine((data) => data.followUpStatus !== undefined || data.lastNote !== undefined, {
    message: 'At least one field (followUpStatus or lastNote) must be provided.',
  });

router.get('/', requireAuth, async (req, res) => {
  try {
    const contacts = await CandidateContact.find({ companyId: req.user.companyId })
      .populate('candidateId', 'name initials avatarColor designation job360CandidateId contactEmail contactPhone')
      .populate('unlockedBy', 'name role')
      .sort({ createdAt: -1 });
    res.json({ contacts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id', requireAuth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid contact record ID.' });
    }
    const parsed = contactUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { followUpStatus, lastNote } = parsed.data;
    const updated = await CandidateContact.findOneAndUpdate(
      { _id: req.params.id, companyId: req.user.companyId },
      {
        $set: {
          ...(followUpStatus && { followUpStatus }),
          ...(lastNote !== undefined && { lastNote }),
        },
      },
      { new: true, runValidators: true }
    )
      .populate('candidateId', 'name initials avatarColor designation job360CandidateId contactEmail contactPhone')
      .populate('unlockedBy', 'name role');
    if (!updated) return res.status(404).json({ message: 'Contact record not found.' });
    res.json({ contact: updated });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
