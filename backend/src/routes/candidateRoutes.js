import express from 'express';
import mongoose from 'mongoose';
import CandidateProfile from '../models/CandidateProfile.js';
import CandidateContact from '../models/CandidateContact.js';
import Shortlist from '../models/Shortlist.js';
import Subscription from '../models/Subscription.js';
import CompanyUser from '../models/CompanyUser.js';
import Transaction from '../models/Transaction.js';
import AuditLog from '../models/AuditLog.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { escapeRegex, isValidObjectId } from '../utils/validation.js';
import {
  fetchCandidateResumeFileFromJob360,
  getJob360Status,
} from '../integrations/job360/job360Client.js';
import {
  buildCandidateMongoFilter,
  buildCandidateSort,
  rankCandidatesByRelevance,
} from '../services/candidateQueryBuilder.js';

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
      tab = 'all',
      sortBy = 'relevant',
      shortlistedOnly,
      page = 1,
      limit = 20,
    } = req.query;

    const baseFilter = buildCandidateMongoFilter(req.query);
    const sortSpec = buildCandidateSort(sortBy);

    const [shortlistDocs, unlockedDocs] = await Promise.all([
      Shortlist.find({ companyId: req.user.companyId }).select('candidateId').lean(),
      CandidateContact.find({
        companyId: req.user.companyId,
        ...(req.user.role === 'Recruiter' ? { unlockedBy: req.user._id } : {}),
      }).select('candidateId').lean(),
    ]);

    const shortlistedIds = shortlistDocs.map((s) => s.candidateId);
    const effectiveBaseClauses = baseFilter.$and ? [...baseFilter.$and] : [baseFilter];
    if (process.env.JOB360_MODE === 'live') {
      effectiveBaseClauses.push({ isPreviewData: { $ne: true }, job360CandidateId: { $not: /^J360-IND-/ } });
    }
    if (shortlistedOnly === 'true') {
      effectiveBaseClauses.push({ _id: { $in: shortlistedIds } });
    }
    const effectiveBaseFilter =
      effectiveBaseClauses.length === 1 ? effectiveBaseClauses[0] : { $and: effectiveBaseClauses };

    const matchingMeta = await CandidateProfile.find(effectiveBaseFilter)
      .select('_id lastActiveMinutes lastUpdatedDays noticePeriodDays')
      .lean();

    const shortlistedSet = new Set(shortlistedIds.map((id) => id.toString()));
    const unlockedSet = new Set(unlockedDocs.map((d) => d.candidateId.toString()));

    const counts = {
      all: matchingMeta.length,
      active: matchingMeta.filter((c) => c.lastActiveMinutes <= 360).length,
      shortlisted: matchingMeta.filter((c) => shortlistedSet.has(c._id.toString())).length,
      updated: matchingMeta.filter((c) => c.lastUpdatedDays <= 2).length,
      available: matchingMeta.filter((c) => c.noticePeriodDays <= 15).length,
    };

    const unlockedIds = unlockedDocs.map((d) => d.candidateId);
    const tabClauses = [...effectiveBaseClauses];
    if (tab === 'unlocked') tabClauses.push({ _id: { $in: unlockedIds } });
    else if (tab === 'locked') tabClauses.push({ _id: { $nin: unlockedIds } });
    else if (tab === 'active') tabClauses.push({ lastActiveMinutes: { $lte: 360 } });
    else if (tab === 'shortlisted') tabClauses.push({ _id: { $in: shortlistedIds } });
    else if (tab === 'updated') tabClauses.push({ lastUpdatedDays: { $lte: 2 } });
    else if (tab === 'available') tabClauses.push({ noticePeriodDays: { $lte: 15 } });

    const finalFilter = tabClauses.length === 1 ? tabClauses[0] : { $and: tabClauses };
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Math.min(100, Number(limit) || 20));
    const hasExplicitOffset = req.query.offset !== undefined && req.query.offset !== '';
    const skip = hasExplicitOffset
      ? Math.max(0, Number(req.query.offset) || 0)
      : (pageNum - 1) * limitNum;

    let items;
    let total;
    if (sortBy === 'relevant') {
      const allMatching = await CandidateProfile.find(finalFilter).sort(sortSpec).lean();
      const ranked = rankCandidatesByRelevance(allMatching, req.query);
      items = ranked.slice(skip, skip + limitNum);
      total = allMatching.length;
    } else {
      [items, total] = await Promise.all([
        CandidateProfile.find(finalFilter).sort(sortSpec).skip(skip).limit(limitNum).lean(),
        CandidateProfile.countDocuments(finalFilter),
      ]);
    }

    const candidates = items.map((c) => sanitizeCandidateForEmployer(c, unlockedSet.has(c._id.toString())));

    res.json({ candidates, total, page: pageNum, limit: limitNum });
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
    const job360Status = getJob360Status();
    const proxyResumeUrl =
      !candidate.resumeUrl && !candidate.resumeRef?.secureUrl && candidate.resumeRef?.publicId && job360Status.connected
        ? `/api/candidates/${candidate._id}/resume/file`
        : null;

    res.json({
      job360CandidateId: candidate.job360CandidateId,
      resumeRef: candidate.resumeRef,
      resumeUrl: candidate.resumeUrl || candidate.resumeRef?.secureUrl || proxyResumeUrl || null,
      resumeFileName: candidate.resumeFileName || null,
      summary: candidate.summary,
      employmentHistory: candidate.employmentHistory,
      educationList: candidate.educationList,
      certifications: candidate.certifications,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id/resume/file', requireAuth, requirePermission('viewResumes'), async (req, res) => {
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

    const publicId = candidate.resumeRef?.publicId;
    if (!publicId) {
      return res.status(404).json({ message: 'No Job360 resume file ID found for this candidate.' });
    }

    const upstream = await fetchCandidateResumeFileFromJob360(publicId);
    const contentType = upstream.headers.get('content-type') || 'application/pdf';
    const contentDisposition =
      upstream.headers.get('content-disposition') ||
      `inline; filename="${candidate.resumeFileName || `${candidate.name || 'Resume'}.pdf`}"`;

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', contentDisposition);

    const arrayBuffer = await upstream.arrayBuffer();
    res.send(Buffer.from(arrayBuffer));
  } catch (err) {
    res.status(502).json({ message: err.message || 'Failed to fetch resume from Job360.' });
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
