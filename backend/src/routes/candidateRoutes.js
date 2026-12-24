import express from 'express';
import mongoose from 'mongoose';
import CandidateProfile from '../models/CandidateProfile.js';
import CandidateContact from '../models/CandidateContact.js';
import Subscription from '../models/Subscription.js';
import CompanyUser from '../models/CompanyUser.js';
import Transaction from '../models/Transaction.js';
import AuditLog from '../models/AuditLog.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { escapeRegex, isValidObjectId } from '../utils/validation.js';

const router = express.Router();

function sanitizeCandidateForEmployer(cand, unlocked) {
  const obj = cand.toObject ? cand.toObject() : { ...cand };
  const safe = { ...obj };
  delete safe.contactEmail;
  delete safe.contactPhone;
  if (unlocked) {
    safe.unlockedEmail = obj.contactEmail;
    safe.unlockedPhone = obj.contactPhone;
  }
  if (!obj.consent?.shareCurrentSalary) {
    delete safe.currentSalaryLpa;
  }
  return safe;
}

router.get('/', requireAuth, requirePermission('viewCandidates'), async (req, res) => {
  try {
    const {
      q,
      location,
      minExp,
      maxExp,
      department,
      workMode,
      noticeMaxDays,
      skill,
      verifiedOnly,
      resumeOnly,
      page = 1,
      limit = 20,
    } = req.query;

    const filter = { 'consent.discoverableInLwd': true };
    if (process.env.JOB360_MODE === 'live') {
      filter.isPreviewData = { $ne: true };
      filter.job360CandidateId = { $not: /^J360-IND-/ };
    }

    if (q) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [
        { name: regex },
        { designation: regex },
        { currentCompany: regex },
        { location: regex },
        { skills: regex },
        { job360CandidateId: regex },
      ];
    }
    if (location) {
      const locRegex = new RegExp(escapeRegex(String(location).trim()), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [{ location: locRegex }, { preferredLocations: locRegex }],
      });
    }
    if (minExp !== undefined || maxExp !== undefined) {
      const expFilter = {};
      if (minExp !== undefined && minExp !== '') {
        const parsedMin = Number(minExp);
        if (!Number.isFinite(parsedMin) || parsedMin < 0) {
          return res.status(400).json({ message: 'minExp must be a non-negative number.' });
        }
        expFilter.$gte = parsedMin;
      }
      if (maxExp !== undefined && maxExp !== '') {
        const parsedMax = Number(maxExp);
        if (!Number.isFinite(parsedMax) || parsedMax < 0) {
          return res.status(400).json({ message: 'maxExp must be a non-negative number.' });
        }
        expFilter.$lte = parsedMax;
      }
      if (expFilter.$gte !== undefined && expFilter.$lte !== undefined && expFilter.$gte > expFilter.$lte) {
        return res.status(400).json({ message: 'minExp cannot exceed maxExp.' });
      }
      if (Object.keys(expFilter).length > 0) filter.experienceYears = expFilter;
    }
    if (department) filter.department = String(department).trim();
    if (workMode) filter.workMode = String(workMode).trim();
    if (noticeMaxDays !== undefined && noticeMaxDays !== '') {
      const parsedNotice = Number(noticeMaxDays);
      if (!Number.isFinite(parsedNotice) || parsedNotice < 0) {
        return res.status(400).json({ message: 'noticeMaxDays must be a non-negative number.' });
      }
      filter.noticePeriodDays = { $lte: parsedNotice };
    }
    if (skill) filter.skills = { $in: [new RegExp(escapeRegex(String(skill).trim()), 'i')] };
    if (verifiedOnly === 'true') filter.verified = true;
    if (resumeOnly === 'true') {
      filter.resumeAvailable = true;
      filter['consent.allowResumeView'] = true;
    }

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (safePage - 1) * safeLimit;
    const [items, total, unlockedDocs] = await Promise.all([
      CandidateProfile.find(filter).sort({ matchScore: -1, lastActiveMinutes: 1 }).skip(skip).limit(safeLimit),
      CandidateProfile.countDocuments(filter),
      CandidateContact.find({
        companyId: req.user.companyId,
        ...(req.user.role === 'Recruiter' ? { unlockedBy: req.user._id } : {}),
      }).select('candidateId'),
    ]);

    const unlockedSet = new Set(unlockedDocs.map((d) => d.candidateId.toString()));
    const candidates = items.map((c) => sanitizeCandidateForEmployer(c, unlockedSet.has(c._id.toString())));

    res.json({ candidates, total, page: safePage, limit: safeLimit });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', requireAuth, requirePermission('viewCandidates'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid candidate ID.' });
    }
    const candidate = await CandidateProfile.findById(req.params.id);
    if (!candidate || !candidate.consent?.discoverableInLwd) {
      return res.status(404).json({ message: 'Candidate not found or not discoverable.' });
    }
    const unlocked = await CandidateContact.exists({
      companyId: req.user.companyId,
      candidateId: candidate._id,
    });
    await AuditLog.create({
      companyId: req.user.companyId,
      actorUserId: req.user._id,
      action: 'VIEW_CANDIDATE_PROFILE',
      targetType: 'CandidateProfile',
      targetId: candidate._id.toString(),
    });
    res.json({ candidate: sanitizeCandidateForEmployer(candidate, Boolean(unlocked)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id/resume', requireAuth, requirePermission('viewResumes'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid candidate ID.' });
    }
    const candidate = await CandidateProfile.findById(req.params.id);
    if (!candidate || !candidate.consent?.discoverableInLwd) {
      return res.status(404).json({ message: 'Candidate not found.' });
    }
    if (!candidate.consent?.allowResumeView || !candidate.resumeAvailable) {
      return res.status(403).json({ message: 'Candidate consent settings restrict resume viewing.' });
    }
    await AuditLog.create({
      companyId: req.user.companyId,
      actorUserId: req.user._id,
      action: 'VIEW_CANDIDATE_RESUME',
      targetType: 'CandidateProfile',
      targetId: candidate._id.toString(),
    });
    res.json({
      job360CandidateId: candidate.job360CandidateId,
      resumeRef: candidate.resumeRef,
      summary: candidate.summary,
      employmentHistory: candidate.employmentHistory,
      educationList: candidate.educationList,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Duplicate-safe contact unlock with atomic credit deduction
router.post('/:id/unlock-contact', requireAuth, requirePermission('unlockContacts'), async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid candidate ID.' });
    }
    const candidate = await CandidateProfile.findById(req.params.id);
    if (!candidate || !candidate.consent?.discoverableInLwd) {
      return res.status(404).json({ message: 'Candidate not found.' });
    }
    if (!candidate.consent?.allowContactUnlock) {
      return res.status(403).json({ message: 'Candidate consent restricts contact unlocking.' });
    }

    const existing = await CandidateContact.findOne({
      companyId: req.user.companyId,
      candidateId: candidate._id,
    });
    if (existing) {
      return res.json({
        alreadyUnlocked: true,
        contact: existing,
        unlockedEmail: candidate.contactEmail,
        unlockedPhone: candidate.contactPhone,
      });
    }

    if (req.user.role === 'Recruiter') {
      const updatedRecruiter = await CompanyUser.findOneAndUpdate(
        { _id: req.user._id, allocatedCredits: { $gte: 1 } },
        { $inc: { allocatedCredits: -1 } },
        { new: true }
      );
      if (!updatedRecruiter) {
        return res.status(402).json({ message: 'Your allocated recruiter credits are exhausted. Ask your Company Admin to allocate more.' });
      }
    }

    // Atomic credit decrement only if creditsBalance >= 1
    const sub = await Subscription.findOneAndUpdate(
      { companyId: req.user.companyId, creditsBalance: { $gte: 1 } },
      { $inc: { creditsBalance: -1 } },
      { new: true }
    );
    if (!sub) {
      return res.status(402).json({ message: 'Insufficient credits. Please upgrade plan or top up.' });
    }

    try {
      const contact = await CandidateContact.create({
        companyId: req.user.companyId,
        candidateId: candidate._id,
        job360CandidateId: candidate.job360CandidateId,
        unlockedBy: req.user._id,
        creditsCharged: 1,
      });

      await Transaction.create({
        companyId: req.user.companyId,
        userId: req.user._id,
        type: 'Debit',
        credits: -1,
        description: `Contact Unlock — ${candidate.name} (${candidate.job360CandidateId})`,
        idempotencyKey: `unlock:${req.user.companyId}:${candidate._id}`,
      });

      await AuditLog.create({
        companyId: req.user.companyId,
        actorUserId: req.user._id,
        action: 'UNLOCK_CONTACT',
        targetType: 'CandidateProfile',
        targetId: candidate._id.toString(),
      });

      res.status(201).json({
        alreadyUnlocked: false,
        creditsRemaining: sub.creditsBalance,
        contact,
        unlockedEmail: candidate.contactEmail,
        unlockedPhone: candidate.contactPhone,
      });
    } catch (dupErr) {
      // Concurrent request race guard: refund credit if unique index triggered
      await Subscription.updateOne({ companyId: req.user.companyId }, { $inc: { creditsBalance: 1 } });
      const contact = await CandidateContact.findOne({
        companyId: req.user.companyId,
        candidateId: candidate._id,
      });
      return res.json({
        alreadyUnlocked: true,
        contact,
        unlockedEmail: candidate.contactEmail,
        unlockedPhone: candidate.contactPhone,
      });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/charge-download', requireAuth, requirePermission('viewCandidates'), async (req, res) => {
  try {
    const count = Math.max(0, Math.floor(Number(req.body?.count) || 0));
    if (count === 0) return res.json({ charged: 0 });
    const cost = count * 2;

    if (req.user.role === 'Recruiter') {
      const updatedRecruiter = await CompanyUser.findOneAndUpdate(
        { _id: req.user._id, allocatedCredits: { $gte: cost } },
        { $inc: { allocatedCredits: -cost } },
        { new: true }
      );
      if (!updatedRecruiter) {
        return res.status(402).json({
          message: `Insufficient recruiter credits. Need ${cost} credits to download ${count} locked candidate(s).`,
        });
      }
    }

    const updatedSub = await Subscription.findOneAndUpdate(
      { companyId: req.user.companyId, creditsBalance: { $gte: cost } },
      { $inc: { creditsBalance: -cost } },
      { new: true }
    );
    if (!updatedSub) {
      return res.status(402).json({
        message: `Insufficient company credits. Need ${cost} credits to download ${count} locked candidate(s).`,
      });
    }

    await Transaction.create({
      companyId: req.user.companyId,
      userId: req.user._id,
      type: 'Debit',
      credits: -cost,
      description: `Candidate Export: ${count} locked candidate(s) (2 credits each)`,
      amountDisplay: `-${cost} Credits`,
      status: 'Completed',
    });

    res.json({ charged: cost, creditsBalance: updatedSub.creditsBalance });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
