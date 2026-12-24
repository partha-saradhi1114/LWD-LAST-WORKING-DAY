import express from 'express';
import CandidateContact from '../models/CandidateContact.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const contacts = await CandidateContact.find({ companyId: req.user.companyId })
      .populate('candidateId', 'name initials avatarColor profileImage designation job360CandidateId contactEmail contactPhone')
      .populate('unlockedBy', 'name role')
      .sort({ createdAt: -1 });
    res.json({ contacts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const { followUpStatus, lastNote } = req.body;
    const updated = await CandidateContact.findOneAndUpdate(
      { _id: req.params.id, companyId: req.user.companyId },
      {
        $set: {
          ...(followUpStatus && { followUpStatus }),
          ...(lastNote !== undefined && { lastNote }),
        },
      },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: 'Contact record not found.' });
    res.json({ contact: updated });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
