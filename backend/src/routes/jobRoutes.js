import express from 'express';
import { z } from 'zod';
import Job from '../models/Job.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { escapeRegex, formatZodError, isValidObjectId } from '../utils/validation.js';
import { backfillMissingCodes } from '../utils/idGenerator.js';
import { syncJobToJob360 } from '../integrations/job360/job360Client.js';

const router = express.Router();

const jobFieldsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Job title must be at least 2 characters')
    .max(150)
    .refine((val) => !/\d/.test(val), 'Job title cannot contain numbers')
    .refine((val) => /^[A-Z]/.test(val), 'Job title must start with a capital letter')
    .refine(
      (val) => /^[A-Z][A-Za-z &/|]*$/.test(val),
      'Job title only allows letters, spaces, & and / (or |); other special characters are not allowed'
    ),
  department: z
    .string()
    .trim()
    .min(2, 'Department is required')
    .max(100)
    .refine((val) => !/\d/.test(val), 'Department cannot contain numbers')
    .refine((val) => /^[A-Z]/.test(val), 'Department must start with a capital letter')
    .default('Engineering'),
  roleCategory: z.string().trim().max(120).optional().default(''),
  industry: z.string().trim().max(120).optional().default(''),
  location: z
    .string()
    .trim()
    .min(2, 'Location is required')
    .max(250)
    .refine(
      (val) => {
        const parts = val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        return parts.length > 0 && parts.every((p) => p.length >= 2);
      },
      'Provide valid comma-separated locations (at least 2 characters each)'
    ),
  workMode: z.enum(['Onsite', 'Hybrid', 'Remote', 'Fulltime']).default('Hybrid'),
  employmentType: z.enum(['Full-time', 'Part-time', 'Contract', 'Internship']).default('Full-time'),
  experience: z.union([z.string().trim().max(50), z.number().min(0).max(50)]).optional(),
  experienceMin: z.coerce.number().min(0).max(50).optional(),
  experienceMax: z.coerce.number().min(0).max(50).optional(),
  gender: z.enum(['Any', 'Male', 'Female', 'Other']).default('Any'),
  openingsCount: z.coerce.number().int().min(1, 'Number of openings must be at least 1').max(999).default(1),
  noticePeriod: z
    .string()
    .trim()
    .min(2, 'Notice period is required')
    .max(80)
    .refine((val) => /^[A-Z]/.test(val), 'Notice period must start with a capital letter')
    .default('Up to 30 Days'),
  negotiation: z.string().trim().max(80).default('Negotiable'),
  salaryRange: z.string().trim().max(80).default('Competitive'),
  hideSalary: z.boolean().optional().default(false),
  candidateRequirement: z
    .object({
      experienceType: z.enum(['Any', 'Fresher Only', 'Experienced Only']).default('Any'),
      minExperience: z.string().trim().max(40).optional().default('Fresher'),
      maxExperience: z.string().trim().max(40).optional().default(''),
      minMonthlySalary: z.union([z.string(), z.number()]).transform((v) => String(v ?? '').trim()).optional().default(''),
      maxMonthlySalary: z.union([z.string(), z.number()]).transform((v) => String(v ?? '').trim()).optional().default(''),
      offerBonus: z.enum(['Yes', 'No', '']).optional().default(''),
    })
    .optional(),
  skills: z
    .union([
      z.array(z.string().trim().min(1)).max(30),
      z.string().transform((s) =>
        s
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      ),
    ])
    .refine((arr) => arr.length > 0, 'At least one required skill must be provided')
    .refine(
      (arr) => arr.every((s) => /^[A-Z][A-Za-z ]*$/.test(s)),
      'Required skills must start with a capital letter and cannot contain numbers or special characters'
    ),
  mustHaveSkills: z
    .array(z.string().trim().min(1))
    .max(10)
    .refine(
      (arr) => arr.every((s) => /^[A-Z][A-Za-z ]*$/.test(s)),
      'Must-have skills must start with a capital letter and cannot contain numbers or special characters'
    )
    .optional()
    .default([]),
  preferredLanguages: z
    .union([
      z.array(z.string().trim().min(1)).max(20),
      z.string().transform((s) =>
        s
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      ),
    ])
    .optional()
    .default([]),
  education: z
    .object({
      ug: z.string().trim().max(120).optional().default(''),
      pg: z.string().trim().max(120).optional().default(''),
      specialization: z
        .string()
        .trim()
        .max(120)
        .refine((val) => !val || !/\d/.test(val), 'Specialization cannot contain numbers')
        .optional()
        .default(''),
    })
    .optional()
    .default({ ug: '', pg: '', specialization: '' }),
  perks: z.array(z.string().trim().min(1).max(80)).max(15).optional().default([]),
  screeningQuestions: z
    .array(
      z.object({
        question: z.string().trim().min(5, 'Screening question must be at least 5 characters').max(250),
        required: z.boolean().optional().default(true),
      })
    )
    .max(5, 'Maximum 5 screening questions allowed')
    .optional()
    .default([]),
  description: z
    .string()
    .trim()
    .min(10, 'Job description must be at least 10 characters')
    .max(5000)
    .refine((val) => /^[A-Z]/.test(val), 'Job description must start with a capital letter'),
  jobTimings: z.string().trim().max(250).optional().default(''),
  interviewMode: z.enum(['Scheduled / Online', 'Walk-in Interview', '']).optional().default(''),
  interviewDetails: z.string().trim().max(250).optional().default(''),
  applicationDeadline: z.string().trim().max(40).optional().default(''),
  aboutCompany: z
    .object({
      companyName: z
        .string()
        .trim()
        .max(160)
        .refine((val) => !val || /^[A-Z]/.test(val), 'Company name must start with a capital letter')
        .optional()
        .default(''),
      contactFirstName: z.string().trim().max(80).optional().default(''),
      contactLastName: z.string().trim().max(80).optional().default(''),
      contactPersonName: z.string().trim().max(120).optional().default(''),
      phoneNumber: z
        .string()
        .trim()
        .max(10, 'Phone number must be exactly 10 digits')
        .refine((val) => !val || /^\d{10}$/.test(val), 'Phone number must be exactly 10 digits')
        .optional()
        .default(''),
      emailId: z
        .string()
        .trim()
        .max(140)
        .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), 'Enter a valid contact email address')
        .optional()
        .default(''),
      contactPersonProfile: z.string().trim().max(80).optional().default('HR/Recruiter'),
      organizationSize: z.string().trim().max(40).optional().default('11 - 50'),
      hiringUrgency: z.string().trim().max(60).optional().default('Immediately (1-2 weeks)'),
      hiringFrequency: z.string().trim().max(60).optional().default('Not sure'),
      jobAddress: z
        .string()
        .trim()
        .max(400)
        .refine((val) => !val || /^[A-Z]/.test(val), 'Job address must start with a capital letter')
        .optional()
        .default(''),
    })
    .optional(),
  status: z.enum(['Active', 'Paused', 'Archived']).default('Active'),
});

const jobUpdateSchema = jobFieldsSchema.partial();

async function findDuplicateOpenJob({ companyId, title, department, location, workMode, employmentType, excludeId }) {
  const query = {
    companyId,
    status: { $in: ['Active', 'Paused'] },
    title: { $regex: new RegExp(`^${escapeRegex(title)}$`, 'i') },
    department: { $regex: new RegExp(`^${escapeRegex(department)}$`, 'i') },
    location: { $regex: new RegExp(`^${escapeRegex(location)}$`, 'i') },
    workMode,
    employmentType,
  };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }
  return Job.findOne(query).select('jobCode title location status').lean();
}

router.get('/', requireAuth, async (req, res) => {
  try {
    const filter = { companyId: req.user.companyId };
    if (req.query.status) {
      if (!['Active', 'Paused', 'Archived'].includes(req.query.status)) {
        return res.status(400).json({ message: 'Invalid job status filter.' });
      }
      filter.status = req.query.status;
    }
    const jobs = await Job.find(filter).sort({ createdAt: -1 });
    if (jobs.some((j) => !j.jobCode)) {
      await backfillMissingCodes(jobs, Job, 'jobCode', 'job_code', 'LWD-JOB', 1000);
    }
    res.json({ jobs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', requireAuth, requirePermission('manageJobs'), async (req, res) => {
  try {
    const parsed = jobFieldsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }

    if (req.user.role === 'Recruiter') {
      const activeCount = await Job.countDocuments({
        createdBy: req.user._id,
        status: { $ne: 'Archived' },
      });
      if (activeCount >= (req.user.allocatedJobPostings || 0)) {
        return res.status(403).json({
          message: `Job posting limit reached (${req.user.allocatedJobPostings || 0} allocated). Ask your Company Admin to increase your quota.`,
        });
      }
    }
    const data = parsed.data;
    if (data.status !== 'Archived') {
      const duplicate = await findDuplicateOpenJob({
        companyId: req.user.companyId,
        title: data.title,
        department: data.department,
        location: data.location,
        workMode: data.workMode,
        employmentType: data.employmentType,
      });
      if (duplicate) {
        return res.status(409).json({
          message: `Duplicate job prevented: "${duplicate.title}" in ${duplicate.location} already exists (${duplicate.jobCode || duplicate._id}).`,
        });
      }
    }
    const expStr = data.experience !== undefined ? String(data.experience) : undefined;
    const job = await Job.create({
      title: data.title,
      department: data.department,
      roleCategory: data.roleCategory,
      industry: data.industry,
      location: data.location,
      workMode: data.workMode,
      employmentType: data.employmentType,
      experience: expStr ?? 'Any (Fresher & Experienced)',
      experienceMin: data.experienceMin ?? 0,
      experienceMax: data.experienceMax ?? 10,
      candidateRequirement: data.candidateRequirement,
      gender: data.gender,
      openingsCount: data.openingsCount,
      noticePeriod: data.noticePeriod,
      negotiation: data.negotiation,
      salaryRange: data.salaryRange,
      hideSalary: data.hideSalary,
      skills: data.skills,
      mustHaveSkills: data.mustHaveSkills,
      preferredLanguages: data.preferredLanguages,
      education: data.education,
      perks: data.perks,
      screeningQuestions: data.screeningQuestions,
      description: data.description,
      jobTimings: data.jobTimings,
      interviewMode: data.interviewMode,
      interviewDetails: data.interviewDetails,
      applicationDeadline: data.applicationDeadline,
      aboutCompany: data.aboutCompany,
      status: data.status,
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
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job ID.' });
    }
    const parsed = jobUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const updates = { ...parsed.data };
    if (updates.experience !== undefined) {
      updates.experience = String(updates.experience);
    }

    const existingJob = await Job.findOne({ _id: req.params.id, companyId: req.user.companyId });
    if (!existingJob) return res.status(404).json({ message: 'Job not found.' });

    const targetStatus = updates.status ?? existingJob.status;
    if (targetStatus !== 'Archived') {
      const duplicate = await findDuplicateOpenJob({
        companyId: req.user.companyId,
        title: updates.title ?? existingJob.title,
        department: updates.department ?? existingJob.department,
        location: updates.location ?? existingJob.location,
        workMode: updates.workMode ?? existingJob.workMode,
        employmentType: updates.employmentType ?? existingJob.employmentType,
        excludeId: req.params.id,
      });
      if (duplicate) {
        return res.status(409).json({
          message: `Duplicate job prevented: "${duplicate.title}" in ${duplicate.location} already exists (${duplicate.jobCode || duplicate._id}).`,
        });
      }
    }

    const job = await Job.findOneAndUpdate(
      { _id: req.params.id, companyId: req.user.companyId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    syncJobToJob360(job, 'upsert').catch((err) => console.error('[Job360 Job Sync]', err.message));
    res.json({ job });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', requireAuth, requirePermission('manageJobs'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job ID.' });
    }
    const deleted = await Job.findOneAndDelete({ _id: req.params.id, companyId: req.user.companyId });
    if (!deleted) return res.status(404).json({ message: 'Job not found.' });
    syncJobToJob360(deleted, 'delete').catch((err) => console.error('[Job360 Job Sync]', err.message));
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
