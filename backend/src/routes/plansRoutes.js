import express from 'express';
import { z } from 'zod';
import Subscription from '../models/Subscription.js';
import Transaction from '../models/Transaction.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { formatZodError } from '../utils/validation.js';

const router = express.Router();

const PLAN_MAP = {
  starter: { planName: 'Starter', credits: 50, price: '₹4,999' },
  growth: { planName: 'Growth Pro', credits: 250, price: '₹14,999' },
  enterprise: { planName: 'Enterprise Suite', credits: 1000, price: '₹39,999' },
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
    const [subscription, transactions] = await Promise.all([
      Subscription.findOne({ companyId: req.user.companyId }),
      Transaction.find({ companyId: req.user.companyId }).sort({ createdAt: -1 }).limit(50),
    ]);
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

export default router;
