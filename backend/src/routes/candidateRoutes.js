import express from 'express';
import mongoose from 'mongoose';
import CandidateProfile from '../models/CandidateProfile.js';
import CandidateContact from '../models/CandidateContact.js';
import Subscription from '../models/Subscription.js';
import Transaction from '../models/Transaction.js';
import AuditLog from '../models/AuditLog.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';

const router = express.Router();

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { location: new RegExp(escapeRegex(location), 'i') },
          { preferredLocations: new RegExp(escapeRegex(location), 'i') },
        ],
      });
    }
    if (minExp !== undefined || maxExp !== undefined) {
      filter.experienceYears = {};
      if (minExp !== undefined && minExp !== '') filter.experienceYears.$gte = Number(minExp);
      if (maxExp !== undefined && maxExp !== '') filter.experienceYears.$lte = Number(maxExp);
    }
    if (department) filter.department = department;
    if (workMode) filter.workMode = workMode;
    if (noticeMaxDays !== undefined && noticeMaxDays !== '') {
      filter.noticePeriodDays = { $lte: Number(noticeMaxDays) };
    }
    if (skill) filter.skills = { $in: [new RegExp(escapeRegex(skill), 'i')] };
    if (verifiedOnly === 'true') filter.verified = true;
    if (resumeOnly === 'true') {
      filter.resumeAvailable = true;
      filter['consent.allowResumeView'] = true;
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total, unlockedDocs] = await Promise.all([
      CandidateProfile.find(filter).sort({ matchScore: -1, lastActiveMinutes: 1 }).skip(skip).limit(Number(limit)),
      CandidateProfile.countDocuments(filter),
      CandidateContact.find({ companyId: req.user.companyId }).select('candidateId'),
    ]);

    const unlockedSet = new Set(unlockedDocs.map((d) => d.candidateId.toString()));
    const candidates = items.map((c) => sanitizeCandidateForEmployer(c, unlockedSet.has(c._id.toString())));

    res.json({ candidates, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', requireAuth, requirePermission('viewCandidates'), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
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
    if (!mongoose.isValidObjectId(req.params.id)) {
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

export default router;
