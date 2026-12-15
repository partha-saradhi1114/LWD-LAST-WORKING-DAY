import express from 'express';
import Job from '../models/Job.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { syncJobToJob360 } from '../integrations/job360/job360Client.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const filter = { companyId: req.user.companyId };
    if (req.query.status) filter.status = req.query.status;
    const jobs = await Job.find(filter).sort({ createdAt: -1 });
    res.json({ jobs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', requireAuth, requirePermission('manageJobs'), async (req, res) => {
  try {
    const job = await Job.create({
      ...req.body,
      companyId: req.user.companyId,
      createdBy: req.user._id,
    });
    syncJobToJob360(job, 'upsert').catch((err) => console.error('[Job360 Job Sync]', err.message));
    res.status(201).json({ job });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', requireAuth, requirePermission('manageJobs'), async (req, res) => {
  try {
    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, companyId: req.user.companyId },
      { $set: req.body },
      { new: true }
    );
    if (!job) return res.status(404).json({ message: 'Job not found.' });
    syncJobToJob360(job, 'upsert').catch((err) => console.error('[Job360 Job Sync]', err.message));
    res.json({ job });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', requireAuth, requirePermission('manageJobs'), async (req, res) => {
  try {
    const deleted = await Job.findOneAndDelete({ _id: req.params.id, companyId: req.user.companyId });
    if (!deleted) return res.status(404).json({ message: 'Job not found.' });
    syncJobToJob360(deleted, 'delete').catch((err) => console.error('[Job360 Job Sync]', err.message));
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
