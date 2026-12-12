import express from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { z } from 'zod';
import Company from '../models/Company.js';
import CompanyUser from '../models/CompanyUser.js';
import Subscription from '../models/Subscription.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

const registerSchema = z.object({
  name: z.string().min(2),
  companyName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['Super Admin', 'Company Admin', 'HR Manager', 'Recruiter', 'Hiring Manager']).optional(),
});

function signJwt(user) {
  return jwt.sign(
    { userId: user._id.toString(), companyId: user.companyId.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

router.post('/register', authLimiter, async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Validation failed', issues: parsed.error.issues });
    }
    const { name, companyName, email, password, role } = parsed.data;

    const existing = await CompanyUser.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An employer account with this email already exists.' });
    }

    const company = await Company.create({
      name: companyName,
      shortCode: companyName.slice(0, 2).toUpperCase(),
    });

    await Subscription.create({
      companyId: company._id,
      planId: 'growth',
      planName: 'Growth Pro',
      creditsBalance: 250,
    });

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const passwordHash = await CompanyUser.hashPassword(password);

    await CompanyUser.create({
      companyId: company._id,
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: role || 'Company Admin',
      otpVerified: false,
      otpCode,
      otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    res.status(201).json({
      message: 'Registration initiated. Please verify OTP.',
      devOtp: process.env.NODE_ENV !== 'production' ? otpCode : undefined,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/verify-otp', authLimiter, async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await CompanyUser.findOne({ email: String(email || '').toLowerCase() });
    if (!user || !user.otpCode || user.otpCode !== String(otp) || user.otpExpiresAt < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired OTP code.' });
    }

    user.otpVerified = true;
    user.otpCode = null;
    user.otpExpiresAt = null;
    user.lastLoginAt = new Date();
    await user.save();

    const token = signJwt(user);
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, companyId: user.companyId },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await CompanyUser.findOne({ email: String(email || '').toLowerCase() });
    if (!user || !(await user.verifyPassword(String(password || '')))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (user.status !== 'Active') {
      return res.status(403).json({ message: 'Account is disabled.' });
    }
    user.lastLoginAt = new Date();
    await user.save();

    const token = signJwt(user);
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, companyId: user.companyId },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/forgot-password', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    const user = await CompanyUser.findOne({ email: String(email || '').toLowerCase() });
    if (user) {
      user.resetToken = crypto.randomBytes(16).toString('hex');
      user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();
    }
    res.json({ message: 'If that account exists, a password reset token has been generated.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/reset-password', authLimiter, async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }
    const user = await CompanyUser.findOne({
      resetToken: token,
      resetTokenExpiresAt: { $gt: new Date() },
    });
    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token.' });
    }
    user.passwordHash = await CompanyUser.hashPassword(newPassword);
    user.resetToken = null;
    user.resetTokenExpiresAt = null;
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Development-only helper for testing RBAC role matrix with real persisted JWT sessions
router.post('/switch-role', requireAuth, async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ message: 'Role switching is disabled in production.' });
    }
    const allowedRoles = ['Super Admin', 'Company Admin', 'HR Manager', 'Recruiter', 'Hiring Manager'];
    const { role } = req.body;
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid RBAC role.' });
    }
    req.user.role = role;
    await req.user.save();
    const token = signJwt(req.user);
    res.json({
      token,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        companyId: req.user.companyId,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
