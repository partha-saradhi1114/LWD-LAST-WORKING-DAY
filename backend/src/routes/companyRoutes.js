import express from 'express';
import crypto from 'crypto';
import multer from 'multer';
import { z } from 'zod';
import { v2 as cloudinary } from 'cloudinary';
import Company from '../models/Company.js';
import CompanyUser from '../models/CompanyUser.js';
import Notification from '../models/Notification.js';
import Job from '../models/Job.js';
import Shortlist from '../models/Shortlist.js';
import CandidateContact from '../models/CandidateContact.js';
import Subscription from '../models/Subscription.js';
import AuditLog from '../models/AuditLog.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { formatZodError, isValidObjectId } from '../utils/validation.js';

const router = express.Router();

const ALLOWED_LOGO_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_LOGO_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error('Only PNG, JPEG, or WebP logo images are allowed.'));
    }
    cb(null, true);
  },
});

const optionalHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => !val || /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(val),
    'Must be a valid http:// or https:// URL'
  );

const companyUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Company name must be at least 2 characters')
    .max(120)
    .refine((val) => !/^[a-z]/.test(val), 'Company name cannot start with a lowercase letter')
    .optional(),
  industry: z.string().trim().max(100).optional(),
  size: z
    .enum([
      '1 - 50 Employees',
      '50 - 250 Employees',
      '250 - 500 Employees',
      '500 - 2000 Employees',
      '2000+ Employees',
    ])
    .optional(),
  website: optionalHttpUrl.optional(),
  location: z.string().trim().max(120).optional(),
  description: z
    .string()
    .trim()
    .max(2000)
    .refine((val) => !val || /^[A-Z]/.test(val), 'Company description must start with a capital letter')
    .optional(),
  logoUrl: optionalHttpUrl.optional(),
});

const inviteUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Member name must be at least 2 characters')
    .max(100)
    .refine((val) => !/\d/.test(val), 'Name cannot contain numbers')
    .refine((val) => /^[A-Z][A-Za-z ]*$/.test(val), 'Name must start with a capital letter and contain only letters'),
  email: z.string().trim().email('Valid work email is required').toLowerCase(),
  role: z.enum(['Company Admin', 'HR Manager', 'Recruiter', 'Hiring Manager']).default('Recruiter'),
  department: z.string().trim().max(100).default('Talent Acquisition'),
  allocatedCredits: z.coerce.number().int().min(0).optional().default(0),
  allocatedJobPostings: z.coerce.number().int().min(0).optional().default(0),
});

const roleUpdateSchema = z.object({
  role: z.enum(['Company Admin', 'HR Manager', 'Recruiter', 'Hiring Manager']),
});

const createRecruiterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Recruiter name must be at least 2 characters')
    .max(100)
    .refine((val) => !/\d/.test(val), 'Recruiter name cannot contain numbers')
    .refine((val) => /^[A-Z][A-Za-z ]*$/.test(val), 'Recruiter name must start with a capital letter and contain only letters'),
  email: z.string().trim().email('Valid work email is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  department: z.string().trim().min(2).max(100).default('Talent Acquisition'),
  allocatedCredits: z.coerce.number().int().min(0).optional().default(0),
  allocatedJobPostings: z.coerce.number().int().min(0).optional().default(0),
  mustChangePassword: z.boolean().optional().default(true),
});

const recruiterStatusSchema = z.object({
  status: z.enum(['Active', 'Disabled']),
});

const updateRecruiterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Recruiter name must be at least 2 characters')
    .max(100)
    .refine((val) => !/\d/.test(val), 'Recruiter name cannot contain numbers')
    .refine((val) => /^[A-Z][A-Za-z ]*$/.test(val), 'Recruiter name must start with a capital letter and contain only letters'),
  email: z.string().trim().email('Valid work email is required').toLowerCase(),
  department: z.string().trim().min(2, 'Department is required').max(100),
});

const recruiterPasswordResetSchema = z.object({
  password: z.string().min(8, 'Temporary password must be at least 8 characters').max(128),
  mustChangePassword: z.boolean().optional().default(true),
});

async function getCompanyCreditsSummary(companyId) {
  const [sub, usedAgg] = await Promise.all([
    Subscription.findOne({ companyId }),
    CandidateContact.aggregate([
      { $match: { companyId } },
      { $group: { _id: null, totalUsed: { $sum: { $ifNull: ['$creditsCharged', 1] } } } },
    ]),
  ]);
  const creditsRemaining = Number(sub?.creditsBalance ?? 0);
  const companyCreditsUsed = Number(usedAgg[0]?.totalUsed ?? 0);
  const totalCredits = creditsRemaining + companyCreditsUsed;
  return {
    totalCredits,
    creditsRemaining,
    companyCreditsUsed,
    planName: sub?.planName || 'Growth Pro',
  };
}

async function attachRecruiterActivity(companyId, recruiters) {
  if (!recruiters.length) return [];
  await CompanyUser.populate(recruiters, { path: 'createdBy', select: 'name email' });
  const ids = recruiters.map((r) => r._id);

  const [jobStats, shortlistStats, unlockStats] = await Promise.all([
    Job.aggregate([
      { $match: { companyId, createdBy: { $in: ids } } },
      { $group: { _id: '$createdBy', count: { $sum: 1 } } },
    ]),
    Shortlist.aggregate([
      { $match: { companyId, addedBy: { $in: ids } } },
      { $group: { _id: '$addedBy', count: { $sum: 1 } } },
    ]),
    CandidateContact.aggregate([
      { $match: { companyId, unlockedBy: { $in: ids } } },
      {
        $group: {
          _id: '$unlockedBy',
          count: { $sum: 1 },
          creditsUsed: { $sum: { $ifNull: ['$creditsCharged', 1] } },
        },
      },
    ]),
  ]);

  const toMap = (rows, field = 'count') => new Map(rows.map((row) => [String(row._id), row[field] || 0]));
  const jobMap = toMap(jobStats);
  const shortlistMap = toMap(shortlistStats);
  const unlockMap = toMap(unlockStats);
  const creditsUsedMap = toMap(unlockStats, 'creditsUsed');

  return recruiters.map((rec) => {
    const plain = typeof rec.toObject === 'function' ? rec.toObject() : { ...rec };
    delete plain.passwordHash;
    delete plain.otpCode;
    delete plain.resetToken;
    const key = String(plain._id);
    return {
      ...plain,
      activity: {
        jobsCount: jobMap.get(key) || 0,
        shortlistsCount: shortlistMap.get(key) || 0,
        unlocksCount: unlockMap.get(key) || 0,
        creditsUsed: creditsUsedMap.get(key) || 0,
      },
    };
  });
}

router.get('/', requireAuth, async (req, res) => {
  try {
    const company = await Company.findById(req.user.companyId);
    res.json({ company });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/', requireAuth, requirePermission('manageCompany'), async (req, res) => {
  try {
    const parsed = companyUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const updates = parsed.data;
    if (updates.name) {
      updates.shortCode = updates.name.slice(0, 2).toUpperCase();
    }
    const company = await Company.findByIdAndUpdate(
      req.user.companyId,
      { $set: updates },
      { new: true, runValidators: true }
    );
    res.json({ company });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.post('/logo', requireAuth, requirePermission('manageCompany'), (req, res) => {
  upload.single('logo')(req, res, async (uploadErr) => {
    if (uploadErr) {
      return res.status(400).json({ message: uploadErr.message || 'Invalid logo file upload.' });
    }
    try {
      if (!req.file) return res.status(400).json({ message: 'Logo image file is required.' });
      const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
      const apiKey = String(process.env.CLOUDINARY_API_KEY || '').trim();
      const apiSecret = String(process.env.CLOUDINARY_API_SECRET || '').trim();
      const hasCloudinary = Boolean(cloudName && apiKey && apiSecret);

      if (!hasCloudinary) {
        return res.json({
          uploaded: false,
          mode: 'local-preview',
          message: 'Cloudinary keys not set in .env; configure CLOUDINARY_* for cloud storage.',
        });
      }

      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      });

      const dataUri = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
      const result = await cloudinary.uploader.upload(dataUri, { folder: 'lwd/company-logos' });
      const company = await Company.findByIdAndUpdate(
        req.user.companyId,
        { $set: { logoUrl: result.secure_url, logoPublicId: result.public_id } },
        { new: true }
      );
      res.json({ uploaded: true, logoUrl: result.secure_url, company });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });
});

router.get('/users', requireAuth, async (req, res) => {
  try {
    const [users, loginLogs] = await Promise.all([
      CompanyUser.find({ companyId: req.user.companyId })
        .select('-passwordHash -otpCode -resetToken')
        .sort({ createdAt: -1 }),
      AuditLog.find({ companyId: req.user.companyId, action: 'USER_LOGIN' })
        .sort({ createdAt: -1 })
        .limit(30),
    ]);

    const employerUsers = users.filter((u) => u.role !== 'Recruiter');
    const recruiterUsers = users.filter((u) => u.role === 'Recruiter');

    const countLogins = (list) =>
      list.reduce((sum, u) => sum + Number(u.loginCount || (u.lastLoginAt ? 1 : 0)), 0);

    const recentFromLogs = loginLogs.map((log) => ({
      id: log._id,
      userId: log.actorUserId,
      name: log.metadata?.name || 'Workspace User',
      email: log.metadata?.email || '',
      role: log.metadata?.role || 'Recruiter',
      timestamp: log.createdAt,
    }));

    const fallbackRecent = users
      .filter((u) => u.lastLoginAt)
      .sort((a, b) => new Date(b.lastLoginAt) - new Date(a.lastLoginAt))
      .slice(0, 15)
      .map((u) => ({
        id: `last-${u._id}`,
        userId: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        timestamp: u.lastLoginAt,
      }));

    res.json({
      users,
      loginActivity: {
        employerAccounts: employerUsers.length,
        employerSignedIn: employerUsers.filter((u) => Boolean(u.lastLoginAt)).length,
        employerTotalLogins: countLogins(employerUsers),
        recruiterAccounts: recruiterUsers.length,
        recruiterSignedIn: recruiterUsers.filter((u) => Boolean(u.lastLoginAt)).length,
        recruiterTotalLogins: countLogins(recruiterUsers),
        recentLogins: recentFromLogs.length > 0 ? recentFromLogs : fallbackRecent,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/users', requireAuth, requirePermission('manageUsers'), async (req, res) => {
  try {
    const parsed = inviteUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { name, email, role, department } = parsed.data;

    const existing = await CompanyUser.findOne({ email });
    if (existing) return res.status(409).json({ message: 'User with this email already exists.' });

    const tempPassword = crypto.randomBytes(12).toString('hex');
    const passwordHash = await CompanyUser.hashPassword(tempPassword);

    const created = await CompanyUser.create({
      companyId: req.user.companyId,
      name,
      email,
      passwordHash,
      role,
      department,
      allocatedCredits: parsed.data.allocatedCredits,
      allocatedJobPostings: parsed.data.allocatedJobPostings,
      status: 'Invited',
      otpVerified: false,
    });

    const safeUser = created.toObject();
    delete safeUser.passwordHash;
    res.status(201).json({ user: safeUser });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.patch('/users/:id/role', requireAuth, requirePermission('manageUsers'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid team member ID.' });
    }
    const parsed = roleUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const updated = await CompanyUser.findOneAndUpdate(
      { _id: req.params.id, companyId: req.user.companyId },
      { $set: { role: parsed.data.role } },
      { new: true, runValidators: true }
    ).select('-passwordHash -otpCode -resetToken');
    if (!updated) return res.status(404).json({ message: 'Team member not found.' });
    res.json({ user: updated });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// List only Recruiters created by the currently signed-in admin/creator
router.get('/recruiters', requireAuth, requirePermission('manageUsers'), async (req, res) => {
  try {
    const list = await CompanyUser.find({
      companyId: req.user.companyId,
      role: 'Recruiter',
      createdBy: req.user._id,
    })
      .select('-passwordHash -otpCode -resetToken')
      .sort({ createdAt: -1 });

    const [recruiters, creditsSummary] = await Promise.all([
      attachRecruiterActivity(req.user.companyId, list),
      getCompanyCreditsSummary(req.user.companyId),
    ]);
    res.json({ recruiters, creditsSummary });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create a Recruiter with immediate login credentials (otpVerified: true, status: Active)
router.post('/recruiters', requireAuth, requirePermission('manageUsers'), async (req, res) => {
  try {
    const parsed = createRecruiterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { name, email, password, department, mustChangePassword } = parsed.data;

    const existing = await CompanyUser.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this work email already exists.' });
    }

    const passwordHash = await CompanyUser.hashPassword(password);
    const created = await CompanyUser.create({
      companyId: req.user.companyId,
      name,
      email,
      passwordHash,
      role: 'Recruiter',
      department,
      allocatedCredits: parsed.data.allocatedCredits,
      allocatedJobPostings: parsed.data.allocatedJobPostings,
      status: 'Active',
      otpVerified: true,
      mustChangePassword,
      createdBy: req.user._id,
    });

    const [recruiter] = await attachRecruiterActivity(req.user.companyId, [created]);
    res.status(201).json({ recruiter });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update name, work email, or department for a Recruiter created by the signed-in user
router.patch('/recruiters/:id', requireAuth, requirePermission('manageUsers'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid recruiter ID.' });
    }
    const parsed = updateRecruiterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }

    const { name, email, department } = parsed.data;

    const target = await CompanyUser.findOne({
      _id: req.params.id,
      companyId: req.user.companyId,
      role: 'Recruiter',
      createdBy: req.user._id,
    });
    if (!target) {
      return res.status(404).json({ message: 'Recruiter not found in your created recruiters list.' });
    }

    const emailConflict = await CompanyUser.findOne({ email, _id: { $ne: req.params.id } });
    if (emailConflict) {
      return res.status(409).json({ message: 'Another account with this work email already exists.' });
    }

    target.name = name;
    target.email = email;
    target.department = department;
    await target.save();

    const [recruiter] = await attachRecruiterActivity(req.user.companyId, [target]);
    res.json({ recruiter });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Activate or disable a Recruiter created by the signed-in user without deleting history
router.patch('/recruiters/:id/status', requireAuth, requirePermission('manageUsers'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid recruiter ID.' });
    }
    const parsed = recruiterStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }

    const updated = await CompanyUser.findOneAndUpdate(
      {
        _id: req.params.id,
        companyId: req.user.companyId,
        role: 'Recruiter',
        createdBy: req.user._id,
      },
      { $set: { status: parsed.data.status } },
      { new: true, runValidators: true }
    ).select('-passwordHash -otpCode -resetToken');

    if (!updated) {
      return res.status(404).json({ message: 'Recruiter not found in your created recruiters list.' });
    }

    const [recruiter] = await attachRecruiterActivity(req.user.companyId, [updated]);
    res.json({ recruiter });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Creator-initiated temporary password reset for a created Recruiter
router.post('/recruiters/:id/reset-password', requireAuth, requirePermission('manageUsers'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid recruiter ID.' });
    }
    const parsed = recruiterPasswordResetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }

    const target = await CompanyUser.findOne({
      _id: req.params.id,
      companyId: req.user.companyId,
      role: 'Recruiter',
      createdBy: req.user._id,
    });

    if (!target) {
      return res.status(404).json({ message: 'Recruiter not found in your created recruiters list.' });
    }

    target.passwordHash = await CompanyUser.hashPassword(parsed.data.password);
    target.mustChangePassword = parsed.data.mustChangePassword;
    await target.save();

    const [recruiter] = await attachRecruiterActivity(req.user.companyId, [target]);
    res.json({ message: 'Recruiter password updated.', recruiter });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Detailed Jobs, Shortlists, and Unlocks activity for a specific created Recruiter
router.get('/recruiters/:id/activity', requireAuth, requirePermission('manageUsers'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid recruiter ID.' });
    }

    const target = await CompanyUser.findOne({
      _id: req.params.id,
      companyId: req.user.companyId,
      role: 'Recruiter',
      createdBy: req.user._id,
    }).select('-passwordHash -otpCode -resetToken');

    if (!target) {
      return res.status(404).json({ message: 'Recruiter not found in your created recruiters list.' });
    }

    const filterJobs = { companyId: req.user.companyId, createdBy: target._id };
    const filterShortlists = { companyId: req.user.companyId, addedBy: target._id };
    const filterUnlocks = { companyId: req.user.companyId, unlockedBy: target._id };

    const [jobsCount, shortlistsCount, unlockAgg, jobs, shortlists, unlocks, creditsSummary] = await Promise.all([
      Job.countDocuments(filterJobs),
      Shortlist.countDocuments(filterShortlists),
      CandidateContact.aggregate([
        { $match: filterUnlocks },
        { $group: { _id: null, count: { $sum: 1 }, creditsUsed: { $sum: { $ifNull: ['$creditsCharged', 1] } } } },
      ]),
      Job.find(filterJobs)
        .select('title department location workMode employmentType status openingsCount applicantsCount createdAt')
        .sort({ createdAt: -1 })
        .limit(50),
      Shortlist.find(filterShortlists)
        .populate('candidateId', 'name designation currentCompany location lwdDate availability')
        .select('candidateId folderName status note createdAt')
        .sort({ createdAt: -1 })
        .limit(50),
      CandidateContact.find(filterUnlocks)
        .populate('candidateId', 'name designation currentCompany location contactEmail contactPhone')
        .select('candidateId channel followUpStatus creditsCharged createdAt')
        .sort({ createdAt: -1 })
        .limit(50),
      getCompanyCreditsSummary(req.user.companyId),
    ]);

    const unlocksCount = Number(unlockAgg[0]?.count ?? 0);
    const creditsUsed = Number(unlockAgg[0]?.creditsUsed ?? 0);

    res.json({
      counts: { jobsCount, shortlistsCount, unlocksCount, creditsUsed },
      creditsSummary,
      jobs,
      shortlists,
      unlocks,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/request-quota', requireAuth, async (req, res) => {
  try {
    const requestedCredits = Math.max(0, Number(req.body?.credits) || 0);
    const requestedJobs = Math.max(0, Number(req.body?.jobPostings) || 0);
    const note = String(req.body?.note || '').trim();
    const notif = await Notification.create({
      companyId: req.user.companyId,
      title: 'Recruiter Quota Request',
      detail: `${req.user.name} (${req.user.email}) requested +${requestedCredits} credits and +${requestedJobs} job postings.${note ? ` Note: ${note}` : ''}`,
      type: 'info',
    });
    res.status(201).json({ notification: notif, message: 'Quota request sent to your Company Admin.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/recruiters/:id/quotas', requireAuth, requirePermission('manageUsers'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid recruiter ID.' });
    }
    const allocatedCredits = Math.max(0, Number(req.body?.allocatedCredits) || 0);
    const allocatedJobPostings = Math.max(0, Number(req.body?.allocatedJobPostings) || 0);
    const recruiter = await CompanyUser.findOneAndUpdate(
      { _id: req.params.id, companyId: req.user.companyId, role: 'Recruiter' },
      { $set: { allocatedCredits, allocatedJobPostings } },
      { new: true }
    ).select('-passwordHash -otpCode -resetToken');
    if (!recruiter) {
      return res.status(404).json({ message: 'Recruiter not found.' });
    }
    res.json({ recruiter });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
