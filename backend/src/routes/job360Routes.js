import express from 'express';
import { z } from 'zod';
import SyncLog from '../models/SyncLog.js';
import IntegrationConfig from '../models/IntegrationConfig.js';
import { getJob360Status } from '../integrations/job360/job360Client.js';
import {
  syncJob360Candidates,
  verifyJob360WebhookSignature,
} from '../integrations/job360/job360SyncService.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { formatZodError } from '../utils/validation.js';

const router = express.Router();

const httpUrlSchema = z
  .string()
  .trim()
  .refine((val) => /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(val), 'Must be a valid http:// or https:// URL');

const configUpdateSchema = z.object({
  apiBaseUrl: httpUrlSchema.optional(),
  webhookUrl: httpUrlSchema.optional(),
  syncFrequency: z
    .enum(['Every 5 Minutes', 'Every 15 Minutes', 'Hourly', 'Daily', 'Manual Only'])
    .optional(),
  enforceConsent: z.boolean().optional(),
});

router.get('/status', requireAuth, async (req, res) => {
  try {
    const baseStatus = getJob360Status();
    const savedConfig = await IntegrationConfig.findOne({ provider: 'job360' });
    const lastLog = await SyncLog.findOne().sort({ createdAt: -1 });
    res.json({
      ...baseStatus,
      apiBaseUrl: savedConfig?.apiBaseUrl || baseStatus.apiBaseUrl,
      webhookUrl:
        savedConfig?.webhookUrl ||
        `${process.env.BACKEND_PUBLIC_URL || `${req.protocol}://${req.get('host')}`}/api/integrations/job360/webhook`,
      syncFrequency: savedConfig?.syncFrequency || 'Every 15 Minutes',
      enforceConsent: savedConfig ? savedConfig.enforceConsent : true,
      lastSyncAt: lastLog?.createdAt || null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/config', requireAuth, requirePermission('manageJob360Api'), async (req, res) => {
  try {
    const parsed = configUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { apiBaseUrl, webhookUrl, syncFrequency, enforceConsent } = parsed.data;
    const config = await IntegrationConfig.findOneAndUpdate(
      { provider: 'job360' },
      {
        $set: {
          ...(apiBaseUrl && { apiBaseUrl }),
          ...(webhookUrl && { webhookUrl }),
          ...(syncFrequency && { syncFrequency }),
          ...(enforceConsent !== undefined && { enforceConsent }),
        },
      },
      { upsert: true, new: true, runValidators: true }
    );
    res.json({ config });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get('/logs', requireAuth, requirePermission('manageJob360Api'), async (req, res) => {
  try {
    const logs = await SyncLog.find().sort({ createdAt: -1 }).limit(30);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/sync', requireAuth, requirePermission('manageJob360Api'), async (req, res) => {
  try {
    const result = await syncJob360Candidates(null, 'Manual Admin Sync');
    const io = req.app.get('io');
    if (io) io.emit('job360:sync_completed', result.log);
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Signed Webhook Receiver for Job360 -> LWD real-time updates
router.post('/webhook', async (req, res) => {
  try {
    const signature = req.headers['x-job360-signature'];
    const rawBody = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body);
    if (process.env.JOB360_MODE === 'live' && !verifyJob360WebhookSignature(rawBody, signature)) {
      return res.status(401).json({ message: 'Invalid Job360 webhook HMAC signature.' });
    }
    const candidates = Array.isArray(req.body?.candidates)
      ? req.body.candidates
      : req.body?.candidate
        ? [req.body.candidate]
        : null;
    if (!candidates || candidates.length === 0) {
      return res.status(400).json({ message: 'Webhook payload must include a candidate or non-empty candidates array.' });
    }
    if (candidates.length > 500) {
      return res.status(400).json({ message: 'Webhook batch size cannot exceed 500 candidates.' });
    }
    const result = await syncJob360Candidates(candidates, 'Webhook Profile Update');
    res.json({ received: true, log: result.log });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
