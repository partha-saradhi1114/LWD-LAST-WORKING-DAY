import express from 'express';
import Subscription from '../models/Subscription.js';
import Transaction from '../models/Transaction.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';

const router = express.Router();

const PLAN_MAP = {
  starter: { planName: 'Starter', credits: 50, price: '₹4,999' },
  growth: { planName: 'Growth Pro', credits: 250, price: '₹14,999' },
  enterprise: { planName: 'Enterprise Suite', credits: 1000, price: '₹39,999' },
};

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
    const { planId } = req.body;
    const meta = PLAN_MAP[planId];
    if (!meta) return res.status(400).json({ message: 'Invalid planId.' });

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
    const creditsToAdd = Number(req.body.credits);
    if (!creditsToAdd || creditsToAdd <= 0) {
      return res.status(400).json({ message: 'Positive credit amount required.' });
    }

    const sub = await Subscription.findOneAndUpdate(
      { companyId: req.user.companyId },
      { $inc: { creditsBalance: creditsToAdd } },
      { new: true }
    );

    await Transaction.create({
      companyId: req.user.companyId,
      userId: req.user._id,
      type: 'Credit',
      credits: creditsToAdd,
      description: `Credit Top-Up (+${creditsToAdd} Credits)`,
      amountDisplay: req.body.amountDisplay || 'Top-Up',
      status: 'Completed',
    });

    res.json({ subscription: sub });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
