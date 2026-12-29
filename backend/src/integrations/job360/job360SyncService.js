import crypto from 'crypto';
import { z } from 'zod';
import CandidateProfile from '../../models/CandidateProfile.js';
import IntegrationConfig from '../../models/IntegrationConfig.js';
import SyncLog from '../../models/SyncLog.js';
import { computeCandidateMatch } from '../../utils/candidateMatchScore.js';
import { fetchEligibleCandidatesFromJob360, getJob360Status } from './job360Client.js';

const job360CandidateSchema = z
  .object({
    job360CandidateId: z.string().min(3),
    name: z.string().min(1),
    designation: z.string().min(1),
    contactEmail: z.string().email(),
    contactPhone: z.string().min(6),
    consent: z.object({
      discoverableInLwd: z.boolean(),
      allowResumeView: z.boolean().optional().default(true),
      allowContactUnlock: z.boolean().optional().default(true),
      shareCurrentSalary: z.boolean().optional().default(false),
      visibilityScope: z.string().optional().default('Verified Employers Only'),
    }),
  })
  .passthrough();

export function verifyJob360WebhookSignature(rawBody, signatureHeader) {
  const secret = process.env.JOB360_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
  } catch {
    return false;
  }
}

function normalizeJob360Candidate(raw) {
  if (!raw || typeof raw !== 'object') return raw;
  const name = raw.name || raw.fullName || '';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  const initials = parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : (parts[0]?.slice(0, 2) || 'CN').toUpperCase();

  const remoteMap = { REMOTE: 'Remote', HYBRID: 'Hybrid', ONSITE: 'Onsite' };
  const workMode = raw.workMode || remoteMap[String(raw.remotePref || '').toUpperCase()] || 'Hybrid';

  const normalized = {
    ...raw,
    name,
    initials: raw.initials || initials,
    designation: raw.designation || raw.targetRole || raw.headline || 'Candidate',
    experienceYears: raw.experienceYears ?? raw.yoe ?? 0,
    workMode,
    contactEmail: raw.contactEmail || `${raw.job360CandidateId || 'candidate'}@masked.job360.local`,
    contactPhone: raw.contactPhone || 'Not Shared',
    resumeAvailable: raw.resumeAvailable ?? Boolean(raw.primaryResumeId || raw.resumeRef?.secureUrl),
    ...(raw.primaryResumeId && !raw.resumeRef
      ? { resumeRef: { provider: 'job360', publicId: raw.primaryResumeId, secureUrl: '' } }
      : {}),
  };

  if (normalized.matchScore == null || Number(normalized.matchScore) === 0) {
    normalized.matchScore = computeCandidateMatch(normalized).matchScore;
  }

  return normalized;
}

export async function syncJob360Candidates(incomingList = null, modeOverride = null) {
  const status = getJob360Status();
  const config = await IntegrationConfig.findOne({ provider: 'job360' });
  const enforceConsent = config ? config.enforceConsent : true;
  let sourceMode = modeOverride || (status.connected ? 'Live REST Pull' : 'Sandbox Pull');
  let rawCandidates = incomingList;

  if (!rawCandidates) {
    const lastLog = await SyncLog.findOne({ errorCount: 0 }).sort({ createdAt: -1 }).select('createdAt');
    const pulled = await fetchEligibleCandidatesFromJob360({
      updatedSince: lastLog?.createdAt ? lastLog.createdAt.toISOString() : undefined,
    });
    rawCandidates = pulled.candidates;
    sourceMode = modeOverride || pulled.sourceMode;
  }

  let processed = 0;
  let upserted = 0;
  let skippedConsent = 0;
  let errors = 0;
  const errorDetails = [];

  for (const rawItem of rawCandidates) {
    processed += 1;
    const item = normalizeJob360Candidate(rawItem);
    const parsed = job360CandidateSchema.safeParse(item);
    if (!parsed.success) {
      errors += 1;
      errorDetails.push({
        job360CandidateId: item?.job360CandidateId || 'UNKNOWN',
        reason: parsed.error.issues.map((i) => i.message).join('; '),
      });
      continue;
    }

    const validItem = parsed.data;
    if (enforceConsent && !validItem.consent?.discoverableInLwd) {
      // Respect opt-out consent: remove or hide if previously synced
      await CandidateProfile.updateOne(
        { job360CandidateId: validItem.job360CandidateId },
        { $set: { 'consent.discoverableInLwd': false, lastSyncedAt: new Date() } }
      );
      skippedConsent += 1;
      continue;
    }

    const { consent, ...profileFields } = validItem;
    await CandidateProfile.findOneAndUpdate(
      { job360CandidateId: validItem.job360CandidateId },
      {
        $set: {
          ...profileFields,
          'consent.discoverableInLwd': Boolean(consent?.discoverableInLwd),
          'consent.allowResumeView': consent?.allowResumeView ?? true,
          'consent.allowContactUnlock': consent?.allowContactUnlock ?? true,
          'consent.shareCurrentSalary': consent?.shareCurrentSalary ?? false,
          'consent.visibilityScope': consent?.visibilityScope || 'Verified Employers Only',
          'consent.consentUpdatedAt': new Date(),
          syncStatus: 'Synced',
          lastSyncedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );
    upserted += 1;
  }

  const log = await SyncLog.create({
    mode: sourceMode,
    processed,
    upserted,
    skippedConsent,
    errorCount: errors,
    status: errors > 0 ? 'Partial Warning' : status.connected ? 'Success' : 'Success (Sandbox)',
    message: `Processed ${processed}: upserted ${upserted}, skipped ${skippedConsent} by consent, ${errors} errors.`,
    errorDetails,
  });

  return { log, status };
}
