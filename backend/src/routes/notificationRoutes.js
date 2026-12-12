import express from 'express';
import Notification from '../models/Notification.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const notifications = await Notification.find({ companyId: req.user.companyId })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({ notifications });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/read-all', requireAuth, async (req, res) => {
  try {
    await Notification.updateMany({ companyId: req.user.companyId, unread: true }, { $set: { unread: false } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
