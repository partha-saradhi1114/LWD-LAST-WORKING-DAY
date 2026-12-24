import express from 'express';
import { z } from 'zod';
import Application from '../models/Application.js';
import Job from '../models/Job.js';
import CandidateProfile from '../models/CandidateProfile.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { formatZodError, isValidObjectId } from '../utils/validation.js';
import { backfillMissingCodes } from '../utils/idGenerator.js';

const router = express.Router();

const APPLICATION_STAGES = [
  'Applied',
  'Screening',
  'Technical Interview',
  'HR Round',
  'Offer',
  'Hired',
  'Rejected',
];

const createApplicationSchema = z.object({
  jobId: z.string().refine(isValidObjectId, 'Valid jobId is required'),
  candidateId: z.string().refine(isValidObjectId, 'Valid candidateId is required'),
  stage: z.enum(APPLICATION_STAGES).optional().default('Applied'),
  source: z.string().trim().min(2).max(80).optional().default('Recruiter Sourced'),
  recruiterNote: z.string().trim().max(2000, 'Recruiter note cannot exceed 2000 characters').optional().default(''),
});

const updateStageSchema = z
  .object({
    stage: z.enum(APPLICATION_STAGES).optional(),
    recruiterNote: z.string().trim().max(2000, 'Recruiter note cannot exceed 2000 characters').optional(),
  })
  .refine((data) => data.stage !== undefined || data.recruiterNote !== undefined, {
    message: 'Either stage or recruiterNote is required.',
  });

router.get('/', requireAuth, async (req, res) => {
  try {
    const filter = { companyId: req.user.companyId };
    if (req.query.jobId) {
      if (!isValidObjectId(req.query.jobId)) {
        return res.status(400).json({ message: 'Invalid jobId query parameter.' });
      }
      filter.jobId = req.query.jobId;
    }
    if (req.query.stage) {
      if (!APPLICATION_STAGES.includes(req.query.stage)) {
        return res.status(400).json({ message: 'Invalid application stage filter.' });
      }
      filter.stage = req.query.stage;
    }
    const applications = await Application.find(filter)
      .populate('candidateId', '-contactEmail -contactPhone')
      .populate('jobId', 'title department location jobCode')
      .sort({ createdAt: -1 });
    if (applications.some((a) => !a.applicationCode)) {
      await backfillMissingCodes(applications, Application, 'applicationCode', 'application_code', 'LWD-APP', 1000);
    }
    res.json({ applications });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', requireAuth, requirePermission('manageApplications'), async (req, res) => {
  try {
    const parsed = createApplicationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { jobId, candidateId, stage, source, recruiterNote } = parsed.data;

    const [job, candidate, existing] = await Promise.all([
      Job.findOne({ _id: jobId, companyId: req.user.companyId }),
      CandidateProfile.findById(candidateId),
      Application.findOne({ companyId: req.user.companyId, jobId, candidateId }),
    ]);

    if (!job) {
      return res.status(404).json({ message: 'Job posting not found.' });
    }
    if (!candidate || !candidate.consent?.discoverableInLwd) {
      return res.status(404).json({ message: 'Candidate not found or not discoverable.' });
    }
    if (existing) {
      return res.status(409).json({ message: `${candidate.name} is already in the pipeline for "${job.title}".` });
    }

    const today = new Date().toISOString().slice(0, 10);
    const created = await Application.create({
      companyId: req.user.companyId,
      jobId: job._id,
      candidateId: candidate._id,
      stage,
      source,
      recruiterNote,
      timeline: [{ label: `Added to ${stage} (${source})`, date: today }],
    });

    const populated = await Application.findById(created._id)
      .populate('candidateId', '-contactEmail -contactPhone')
      .populate('jobId', 'title department location jobCode');

    res.status(201).json({ application: populated });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'This candidate is already in the pipeline for this job.' });
    }
    res.status(400).json({ message: err.message });
  }
});

router.patch('/:id/stage', requireAuth, requirePermission('manageApplications'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID.' });
    }
    const parsed = updateStageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }

    const { stage, recruiterNote } = parsed.data;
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
