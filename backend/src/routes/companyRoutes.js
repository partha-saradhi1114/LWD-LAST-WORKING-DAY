import express from 'express';
import crypto from 'crypto';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import Company from '../models/Company.js';
import CompanyUser from '../models/CompanyUser.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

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
    const allowed = ['name', 'industry', 'size', 'website', 'location', 'description', 'logoUrl'];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }
    const company = await Company.findByIdAndUpdate(
      req.user.companyId,
      { $set: updates },
      { new: true }
    );
    res.json({ company });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.post('/logo', requireAuth, requirePermission('manageCompany'), upload.single('logo'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Logo image file is required.' });
    const hasCloudinary =
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET;

    if (!hasCloudinary) {
      return res.json({
        uploaded: false,
        mode: 'local-preview',
        message: 'Cloudinary keys not set in .env; configure CLOUDINARY_* for cloud storage.',
      });
    }

    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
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

router.get('/users', requireAuth, async (req, res) => {
  try {
    const users = await CompanyUser.find({ companyId: req.user.companyId })
      .select('-passwordHash -otpCode -resetToken')
      .sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/users', requireAuth, requirePermission('manageUsers'), async (req, res) => {
  try {
    const { name, email, role, department } = req.body;
    if (!name || !email) return res.status(400).json({ message: 'Name and email are required.' });

    const existing = await CompanyUser.findOne({ email: String(email).toLowerCase() });
    if (existing) return res.status(409).json({ message: 'User with this email already exists.' });

    const tempPassword = crypto.randomBytes(12).toString('hex');
    const passwordHash = await CompanyUser.hashPassword(tempPassword);

    const created = await CompanyUser.create({
      companyId: req.user.companyId,
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      passwordHash,
      role: role || 'Recruiter',
      department: department || 'Talent Acquisition',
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
    const { role } = req.body;
    const updated = await CompanyUser.findOneAndUpdate(
      { _id: req.params.id, companyId: req.user.companyId },
      { $set: { role } },
      { new: true }
    ).select('-passwordHash -otpCode -resetToken');
    if (!updated) return res.status(404).json({ message: 'Team member not found.' });
    res.json({ user: updated });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
