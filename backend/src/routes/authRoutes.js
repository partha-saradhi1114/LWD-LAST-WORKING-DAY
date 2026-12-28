import express from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import multer from 'multer';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import Company from '../models/Company.js';
import CompanyUser from '../models/CompanyUser.js';
import Subscription from '../models/Subscription.js';
import Transaction from '../models/Transaction.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { formatZodError } from '../utils/validation.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

async function sendEmail({ to, subject, text, html }) {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return false;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user, pass },
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"LWD Portal" <${user}>`,
    to,
    subject,
    text,
    html,
  });
  return true;
}

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100)
    .refine((val) => !/\d/.test(val), 'Name cannot contain numbers')
    .refine(
      (val) => /^[A-Z][A-Za-z ]*$/.test(val),
      'Name must start with a capital letter and contain only letters'
    ),
  companyName: z
    .string()
    .trim()
    .min(2, 'Company name must be at least 2 characters')
    .max(120)
    .refine((val) => !/^[a-z]/.test(val), 'Company name cannot start with a lowercase letter'),
  email: z.string().trim().email('Valid work email is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  role: z.enum(['Company Admin', 'HR Manager', 'Recruiter', 'Hiring Manager']).optional(),
  panNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(PAN_REGEX, 'Valid 10-character PAN is required (e.g. ABCDE1234F)'),
  gstNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GST_REGEX, 'Valid 15-character GSTIN is required (e.g. 22ABCDE1234F1Z5)'),
});

const verifyOtpSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid work email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required').max(128),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid work email is required').toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Valid reset token is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

function signJwt(user) {
  return jwt.sign(
    { userId: user._id.toString(), companyId: user.companyId.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

router.post(
  '/register',
  authLimiter,
  upload.fields([
    { name: 'panDocument', maxCount: 1 },
    { name: 'gstDocument', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
      }
      const panFile = req.files?.panDocument?.[0];
      const gstFile = req.files?.gstDocument?.[0];
      if (!panFile || !gstFile) {
        return res.status(400).json({ message: 'Both PAN document and GST certificate (PDF, JPG, or PNG) are required.' });
      }
      const { name, companyName, email, password, role, panNumber, gstNumber } = parsed.data;

    const existing = await CompanyUser.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An employer account with this email already exists.' });
    }

    const panDocumentUrl = `data:${panFile.mimetype};base64,${panFile.buffer.toString('base64')}`;
    const gstDocumentUrl = `data:${gstFile.mimetype};base64,${gstFile.buffer.toString('base64')}`;
    const company = await Company.create({
      name: companyName,
      shortCode: companyName.slice(0, 2).toUpperCase(),
      panNumber,
      gstNumber,
      panDocumentUrl,
      gstDocumentUrl,
      verificationDocumentUrl: panDocumentUrl,
      verificationStatus: 'Pending',
    });

    const sub = await Subscription.create({
      companyId: company._id,
      planId: 'growth',
      planName: 'Growth Pro',
      creditsBalance: 250,
    });

    await Transaction.create({
      companyId: company._id,
      type: 'Credit',
      credits: 250,
      description: 'Growth Pro — Initial Plan Allocation (+250 Credits)',
      amountDisplay: '₹14,999',
      idempotencyKey: `opening-sub-${sub._id}`,
      status: 'Completed',
    });

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const passwordHash = await CompanyUser.hashPassword(password);

    const resolvedRole = role === 'Recruiter' ? 'Recruiter' : role === 'HR Manager' ? 'HR Manager' : role === 'Hiring Manager' ? 'Hiring Manager' : 'Company Admin';

    await CompanyUser.create({
      companyId: company._id,
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: resolvedRole,
      otpVerified: false,
      otpCode,
      otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    await sendEmail({
      to: email,
      subject: 'Verify Your LWD Employer Account – OTP Inside',
      text: `Hi ${name},\n\nWelcome to LWD (Last Working Day)!\n\nYour 6-digit verification OTP for ${companyName} is: ${otpCode}\nThis code expires in 15 minutes.\n\nIf you did not request this, please ignore this email.\n\nBest regards,\nLWD Employer Portal Team`,
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #f8fafc; padding: 24px; border-radius: 12px;">
          <div style="background: #0a1e4a; color: #ffffff; padding: 20px 24px; border-radius: 10px 10px 0 0;">
            <h2 style="margin: 0; font-size: 18px; letter-spacing: 0.4px;">LWD — Last Working Day</h2>
            <p style="margin: 4px 0 0; font-size: 12px; color: #cbd5e1;">Employer Onboarding &amp; Verification</p>
          </div>
          <div style="background: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 10px 10px; color: #1e293b;">
            <p style="margin: 0 0 12px; font-size: 14px;">Hi <strong>${name}</strong>,</p>
            <p style="margin: 0 0 16px; font-size: 13px; line-height: 1.6; color: #475569;">
              Thank you for registering <strong>${companyName}</strong> on the LWD Employer Portal. Use the verification code below to confirm your work email address:
            </p>
            <div style="background: #eef2ff; border: 1px dashed #6366f1; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
              <span style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #312e81;">${otpCode}</span>
            </div>
            <p style="margin: 0 0 16px; font-size: 12px; color: #64748b;">
              This code is valid for <strong>15 minutes</strong>. For your security, never share this OTP with anyone.
            </p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
            <p style="margin: 0; font-size: 11px; color: #94a3b8;">
              If you did not initiate this registration, you can safely ignore this email.<br/>
              &copy; ${new Date().getFullYear()} LWD Employer Portal
            </p>
          </div>
        </div>
      `,
    }).catch((err) => console.error('[LWD Email Error]', err.message));
    await Notification.create({
      companyId: company._id,
      title: `Welcome to ${companyName}`,
      detail: 'Growth Pro workspace (250 credits) and Job360 Sandbox talent sync are ready.',
      unread: true,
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
    const parsed = verifyOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { email, otp } = parsed.data;
    const user = await CompanyUser.findOne({ email });
    if (!user || !user.otpCode || user.otpCode !== otp || user.otpExpiresAt < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired OTP code.' });
    }

    user.otpVerified = true;
    user.otpCode = null;
    user.otpExpiresAt = null;
    user.lastLoginAt = new Date();
    user.loginCount = (user.loginCount || 0) + 1;
    await user.save();

    await AuditLog.create({
      companyId: user.companyId,
      actorUserId: user._id,
      action: 'USER_LOGIN',
      targetType: 'CompanyUser',
      targetId: user._id.toString(),
      metadata: {
        role: user.role,
        name: user.name,
        email: user.email,
        method: 'otp-verify',
      },
    });

    const token = signJwt(user);
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
        allocatedCredits: user.allocatedCredits ?? 0,
        allocatedJobPostings: user.allocatedJobPostings ?? 0,
        mustChangePassword: Boolean(user.mustChangePassword),
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', authLimiter, async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { email, password } = parsed.data;
    const user = await CompanyUser.findOne({ email });
    if (!user || !(await user.verifyPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (!user.otpVerified) {
      return res.status(403).json({ message: 'Account email OTP verification is pending.' });
    }
    if (user.status !== 'Active') {
      return res.status(403).json({ message: 'Account is disabled.' });
    }
    user.lastLoginAt = new Date();
    user.loginCount = (user.loginCount || 0) + 1;
    await user.save();

    await AuditLog.create({
      companyId: user.companyId,
      actorUserId: user._id,
      action: 'USER_LOGIN',
      targetType: 'CompanyUser',
      targetId: user._id.toString(),
      metadata: {
        role: user.role,
        name: user.name,
        email: user.email,
        method: 'password',
      },
    });

    const token = signJwt(user);
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
        allocatedCredits: user.allocatedCredits ?? 0,
        allocatedJobPostings: user.allocatedJobPostings ?? 0,
        mustChangePassword: Boolean(user.mustChangePassword),
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/forgot-password', authLimiter, async (req, res) => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { email } = parsed.data;
    const user = await CompanyUser.findOne({ email });
    let devResetToken;
    if (user) {
      user.resetToken = crypto.randomBytes(16).toString('hex');
      user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();
      if (process.env.NODE_ENV !== 'production') {
        devResetToken = user.resetToken;
      }
      await sendEmail({
        to: email,
        subject: 'LWD Password Reset Token',
        text: `Your LWD password reset token is: ${user.resetToken} (valid for 30 minutes).`,
        html: `<p>Your LWD password reset token is: <strong>${user.resetToken}</strong> (valid for 30 minutes).</p>`,
      }).catch((err) => console.error('[LWD Email Error]', err.message));
    }
    res.json({
      message: 'If that account exists, a password reset token has been generated.',
      ...(devResetToken ? { devResetToken } : {}),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/reset-password', authLimiter, async (req, res) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { token, newPassword } = parsed.data;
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

router.post('/change-password', requireAuth, async (req, res) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { currentPassword, newPassword } = parsed.data;
    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must be different from current password.' });
    }
    const fullUser = await CompanyUser.findById(req.user._id);
    if (!fullUser || !(await fullUser.verifyPassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    fullUser.passwordHash = await CompanyUser.hashPassword(newPassword);
    fullUser.mustChangePassword = false;
    await fullUser.save();
    res.json({
      message: 'Password updated successfully.',
      user: {
        id: fullUser._id,
        name: fullUser.name,
        email: fullUser.email,
        role: fullUser.role,
        companyId: fullUser.companyId,
        mustChangePassword: false,
      },
    });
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
