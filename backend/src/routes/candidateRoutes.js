import express from 'express';
import mongoose from 'mongoose';
import CandidateProfile from '../models/CandidateProfile.js';
import CandidateContact from '../models/CandidateContact.js';
import Job from '../models/Job.js';
import Subscription from '../models/Subscription.js';
import Transaction from '../models/Transaction.js';
import AuditLog from '../models/AuditLog.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { computeCandidateMatch } from '../utils/candidateMatchScore.js';
import { escapeRegex, isValidObjectId } from '../utils/validation.js';

const router = express.Router();

const ACTIVE_JOB_MATCH_SELECT =
  'title department roleCategory location workMode experience experienceMin experienceMax candidateRequirement skills mustHaveSkills status';

function sanitizeCandidateForEmployer(cand, unlocked, activeJobs = []) {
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
  const { matchScore, matchSummary } = computeCandidateMatch(safe, activeJobs);
  safe.matchScore = matchScore;
  safe.matchSummary = matchSummary;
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
    const [items, total, unlockedDocs, activeJobs] = await Promise.all([
      CandidateProfile.find(filter).sort({ lastActiveMinutes: 1 }).limit(500),
      CandidateProfile.countDocuments(filter),
      CandidateContact.find({ companyId: req.user.companyId }).select('candidateId'),
      Job.find({ companyId: req.user.companyId, status: 'Active' }).select(ACTIVE_JOB_MATCH_SELECT).lean(),
    ]);

    const unlockedSet = new Set(unlockedDocs.map((d) => d.candidateId.toString()));
    const scoredCandidates = items
      .map((c) => sanitizeCandidateForEmployer(c, unlockedSet.has(c._id.toString()), activeJobs))
      .sort((a, b) => (b.matchScore - a.matchScore) || ((a.lastActiveMinutes ?? 0) - (b.lastActiveMinutes ?? 0)));

    const candidates = scoredCandidates.slice(skip, skip + safeLimit);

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
    const [unlocked, activeJobs] = await Promise.all([
      CandidateContact.exists({
        companyId: req.user.companyId,
        candidateId: candidate._id,
      }),
      Job.find({ companyId: req.user.companyId, status: 'Active' }).select(ACTIVE_JOB_MATCH_SELECT).lean(),
    ]);
    await AuditLog.create({
      companyId: req.user.companyId,
      actorUserId: req.user._id,
      action: 'VIEW_CANDIDATE_PROFILE',
      targetType: 'CandidateProfile',
      targetId: candidate._id.toString(),
    });
    res.json({ candidate: sanitizeCandidateForEmployer(candidate, Boolean(unlocked), activeJobs) });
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
      skills: candidate.skills,
      employmentHistory: candidate.employmentHistory,
      educationList: candidate.educationList,
      certifications: candidate.certifications,
      languages: candidate.languages,
      englishProficiency: candidate.englishProficiency,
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

      const populatedContact = await CandidateContact.findById(contact._id)
        .populate('candidateId', 'name initials avatarColor designation job360CandidateId contactEmail contactPhone')
        .populate('unlockedBy', 'name role');

      res.status(201).json({
        alreadyUnlocked: false,
        creditsRemaining: sub.creditsBalance,
        contact: populatedContact || contact,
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
