import express from 'express';
import Application from '../models/Application.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const filter = { companyId: req.user.companyId };
    if (req.query.jobId) filter.jobId = req.query.jobId;
    if (req.query.stage) filter.stage = req.query.stage;
    const applications = await Application.find(filter)
      .populate('candidateId', '-contactEmail -contactPhone')
      .populate('jobId', 'title department location')
      .sort({ createdAt: -1 });
    res.json({ applications });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id/stage', requireAuth, requirePermission('manageApplications'), async (req, res) => {
  try {
    const { stage, recruiterNote } = req.body;
    const app = await Application.findOne({ _id: req.params.id, companyId: req.user.companyId });
    if (!app) return res.status(404).json({ message: 'Application not found.' });

    if (stage) {
      app.stage = stage;
      app.timeline.push({ label: `Moved to ${stage}`, date: new Date().toISOString().slice(0, 10) });
    }
    if (recruiterNote !== undefined) app.recruiterNote = recruiterNote;
    await app.save();

    res.json({ application: app });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
