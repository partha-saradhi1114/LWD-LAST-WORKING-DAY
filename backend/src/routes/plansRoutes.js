import express from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import Company from '../models/Company.js';
import Subscription from '../models/Subscription.js';
import Transaction from '../models/Transaction.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { formatZodError } from '../utils/validation.js';

const router = express.Router();

const PLAN_MAP = {
  starter: { planName: 'Starter', credits: 50, price: '₹4,999', amountInr: 4999 },
  growth: { planName: 'Growth Pro', credits: 250, price: '₹14,999', amountInr: 14999 },
  enterprise: { planName: 'Enterprise Suite', credits: 1000, price: '₹39,999', amountInr: 39999 },
};

const upgradeSchema = z.object({
  planId: z.enum(['starter', 'growth', 'enterprise']),
});

const topupSchema = z.object({
  credits: z.coerce.number().int('Credits must be a whole number').min(1, 'Minimum top-up is 1 credit').max(100000),
  amountDisplay: z.string().trim().max(50).optional(),
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const [subscription, existingTransactions] = await Promise.all([
      Subscription.findOne({ companyId: req.user.companyId }),
      Transaction.find({ companyId: req.user.companyId }).sort({ createdAt: -1 }).limit(50),
    ]);

    let transactions = existingTransactions;
    if (subscription && transactions.length === 0) {
      const openingCredits = subscription.creditsBalance || PLAN_MAP[subscription.planId]?.credits || 250;
      const meta = PLAN_MAP[subscription.planId] || PLAN_MAP.growth;
      try {
        await Transaction.create({
          companyId: req.user.companyId,
          userId: req.user._id,
          type: 'Credit',
          credits: openingCredits,
          description: `${subscription.planName || meta.planName} — Initial Plan Allocation (+${openingCredits} Credits)`,
          amountDisplay: meta.price || 'Included in Plan',
          idempotencyKey: `opening-sub-${subscription._id}`,
          status: 'Completed',
        });
      } catch (dupErr) {
        if (dupErr?.code !== 11000) throw dupErr;
      }
      transactions = await Transaction.find({ companyId: req.user.companyId }).sort({ createdAt: -1 }).limit(50);
    }

    res.json({ subscription, transactions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/upgrade', requireAuth, requirePermission('manageBilling'), async (req, res) => {
  try {
    const parsed = upgradeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const { planId } = parsed.data;
    const meta = PLAN_MAP[planId];

    const sub = await Subscription.findOneAndUpdate(
      { companyId: req.user.companyId },
      { $set: { planId, planName: meta.planName }, $inc: { creditsBalance: meta.credits } },
      { upsert: true, new: true }
    );

    await Transaction.create({
      companyId: req.user.companyId,
      userId: req.user._id,
      type: 'Credit',
      credits: meta.credits,
      description: `Plan Upgrade: ${meta.planName} (+${meta.credits} Credits)`,
      amountDisplay: meta.price,
      status: 'Completed',
    });

    res.json({ subscription: sub });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/topup', requireAuth, requirePermission('manageBilling'), async (req, res) => {
  try {
    const parsed = topupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: formatZodError(parsed.error), issues: parsed.error.issues });
    }
    const creditsToAdd = parsed.data.credits;

    const sub = await Subscription.findOneAndUpdate(
      { companyId: req.user.companyId },
      { $inc: { creditsBalance: creditsToAdd } },
      { upsert: true, new: true }
    );

    await Transaction.create({
      companyId: req.user.companyId,
      userId: req.user._id,
      type: 'Credit',
      credits: creditsToAdd,
      description: `Credit Top-Up (+${creditsToAdd} Credits)`,
      amountDisplay: parsed.data.amountDisplay || 'Top-Up',
      status: 'Completed',
    });

    res.json({ subscription: sub });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/job360', requireAuth, async (_req, res) => {
  try {
    const base = (process.env.JOB360_API_BASE_URL || '').replace(/\/$/, '');
    const apiKey = process.env.JOB360_API_KEY || '';
    if (!base) {
      return res.json({ plans: Object.entries(PLAN_MAP).map(([slug, p]) => ({ slug, ...p })) });
    }
    const resp = await fetch(`${base}/plans`, {
      headers: { 'X-LWD-API-Key': apiKey, Accept: 'application/json' },
    });
    if (!resp.ok) {
      return res.json({ plans: Object.entries(PLAN_MAP).map(([slug, p]) => ({ slug, ...p })) });
    }
    const data = await resp.json();
    res.json({ plans: data?.data?.plans || data?.plans || [] });
  } catch {
    res.json({ plans: Object.entries(PLAN_MAP).map(([slug, p]) => ({ slug, ...p })) });
  }
});

const TOPUP_MAP = {
  50: { credits: 50, amountInr: 2499, label: '₹2,499' },
  150: { credits: 150, amountInr: 6499, label: '₹6,499' },
};

router.post('/checkout', requireAuth, requirePermission('manageBilling'), async (req, res) => {
  try {
    const topupCredits = Number(req.body?.topup_credits || 0);
    const topupMeta = topupCredits ? TOPUP_MAP[topupCredits] : null;
    const planSlug = String(req.body?.plan_slug || req.body?.planId || '').toLowerCase();
    const meta = topupMeta ? null : PLAN_MAP[planSlug];
    if (!topupMeta && !meta) {
      return res.status(400).json({ message: 'Invalid plan_slug or topup_credits.' });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(500).json({ message: 'Razorpay credentials are not configured on the server.' });
    }

    const amountPaise = (topupMeta ? topupMeta.amountInr : meta.amountInr) * 100;
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: `lwd_${req.user.companyId}_${Date.now()}`.slice(0, 40),
        notes: {
          app: 'lwd',
          role: 'EMPLOYER',
          company_id: req.user.companyId.toString(),
          plan_slug: planSlug,
        },
      }),
    });

    if (!rzpResp.ok) {
      const errBody = await rzpResp.text();
      return res.status(502).json({ message: `Razorpay order creation failed: ${errBody}` });
    }

    const order = await rzpResp.json();
    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      planSlug,
      planName: topupMeta ? `+${topupMeta.credits} Credits` : meta.planName,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/verify', requireAuth, requirePermission('manageBilling'), async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan_slug, topup_credits } = req.body || {};
    const topupMeta = topup_credits ? TOPUP_MAP[Number(topup_credits)] : null;
    const planSlug = String(plan_slug || '').toLowerCase();
    const meta = topupMeta ? null : PLAN_MAP[planSlug];
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || (!topupMeta && !meta)) {
      return res.status(400).json({ message: 'Missing payment verification fields or invalid plan_slug/topup_credits.' });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return res.status(500).json({ message: 'Razorpay secret is not configured.' });
    }

    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigValid =
      expected.length === String(razorpay_signature).length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(razorpay_signature)));

    if (!sigValid) {
      return res.status(400).json({ message: 'Invalid Razorpay payment signature.' });
    }

    const existingTx = await Transaction.findOne({
      companyId: req.user.companyId,
      description: { $regex: razorpay_payment_id },
    });
    if (existingTx) {
      const sub = await Subscription.findOne({ companyId: req.user.companyId });
      return res.json({ verified: true, idempotent: true, subscription: sub });
    }

    const sub = await Subscription.findOneAndUpdate(
      { companyId: req.user.companyId },
      topupMeta
        ? { $inc: { creditsBalance: topupMeta.credits } }
        : { $set: { planId: planSlug, planName: meta.planName, status: 'Active' }, $inc: { creditsBalance: meta.credits } },
      { upsert: true, new: true }
    );

    await Transaction.create({
      companyId: req.user.companyId,
      userId: req.user._id,
      type: 'Credit',
      credits: topupMeta ? topupMeta.credits : meta.credits,
      description: topupMeta
        ? `Razorpay Top-up: +${topupMeta.credits} Credits (${razorpay_payment_id})`
        : `Razorpay Upgrade: ${meta.planName} (${razorpay_payment_id})`,
      amountDisplay: topupMeta ? topupMeta.label : meta.price,
      status: 'Completed',
    });

    const base = (process.env.JOB360_API_BASE_URL || '').replace(/\/$/, '');
    if (base && process.env.JOB360_MODE === 'live') {
      const company = await Company.findById(req.user.companyId).select('name');
      fetch(`${base}/payments/record`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-LWD-API-Key': process.env.JOB360_API_KEY || '',
        },
        body: JSON.stringify({
          razorpay_payment_id,
          amount_inr: meta.amountInr,
          company_name: company?.name || 'LWD Employer',
          plan_slug: planSlug,
        }),
      }).catch((err) => console.error('[Job360 Payment Record]', err.message));
    }

    res.json({ verified: true, subscription: sub });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
