import express from 'express';
import { z } from 'zod';
import ChatSession from '../models/ChatSession.js';
import { requireAuth } from '../middleware/auth.js';
import { chatLimiter } from '../middleware/rateLimiter.js';
import { getLlmStatus } from '../services/chatbot/llmClient.js';
import { processCopilotMessage } from '../services/chatbot/copilotService.js';
import { PLATFORM_KNOWLEDGE_ITEMS, getPermissionsForRole } from '../services/chatbot/platformKnowledge.js';

const router = express.Router();

const messageSchema = z.object({
  sessionId: z.string().trim().optional(),
  message: z.string().trim().min(1, 'Message cannot be empty.').max(1500, 'Message is too long (max 1500 chars).'),
  meta: z
    .object({
      otherType: z.enum(['role', 'location']).optional(),
      source: z.enum(['chip', 'custom_other', 'text']).optional(),
    })
    .optional(),
  pageContext: z
    .object({
      route: z.string().max(200).optional(),
      candidateId: z.string().max(64).optional(),
      jobId: z.string().max(64).optional(),
      currentFilters: z.record(z.any()).optional(),
    })
    .optional(),
});

const MAX_STORED_MESSAGES = 40;

router.get('/status', requireAuth, (req, res) => {
  res.json(getLlmStatus());
});

router.get('/knowledge', requireAuth, (req, res) => {
  res.json({
    role: req.user.role,
    permissions: getPermissionsForRole(req.user.role),
    topics: PLATFORM_KNOWLEDGE_ITEMS.map(({ id, title, route, routeLabel, summary, steps, notes, requiredPermission }) => ({
      id,
      title,
      route,
      routeLabel,
      summary,
      steps,
      notes,
      requiredPermission: requiredPermission || null,
    })),
  });
});

router.get('/sessions', requireAuth, async (req, res) => {
  try {
    const sessions = await ChatSession.find({
      companyId: req.user.companyId,
      userId: req.user._id,
    })
      .select('title lastRoute updatedAt createdAt')
      .sort({ updatedAt: -1 })
      .limit(15);

    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id || ''));

router.get('/sessions/:id', requireAuth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Chat session not found.' });
    }
    const session = await ChatSession.findOne({
      _id: req.params.id,
      companyId: req.user.companyId,
      userId: req.user._id,
    });
    if (!session) {
      return res.status(404).json({ message: 'Chat session not found.' });
    }
    res.json({ session });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/sessions/:id', requireAuth, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.json({ deleted: true });
    }
    await ChatSession.deleteOne({
      _id: req.params.id,
      companyId: req.user.companyId,
      userId: req.user._id,
    });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/message', requireAuth, chatLimiter, async (req, res) => {
  try {
    const parsed = messageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid chat request.',
      });
    }

    const llmStatus = getLlmStatus();
    if (!llmStatus.enabled) {
      return res.status(503).json({ message: 'LWD TalentMate is currently disabled by configuration.' });
    }

    const { sessionId, message, meta = {}, pageContext = {} } = parsed.data;

    let session = null;
    if (sessionId) {
      session = await ChatSession.findOne({
        _id: sessionId,
        companyId: req.user.companyId,
        userId: req.user._id,
      });
    }

    if (!session) {
      session = new ChatSession({
        companyId: req.user.companyId,
        userId: req.user._id,
        title: message.slice(0, 52),
        lastRoute: pageContext.route || '/candidates',
        activeFilters: {},
        pendingQuestion: null,
        messages: [],
      });
    }

    const result = await processCopilotMessage({
      user: req.user,
      message,
      meta,
      history: session.messages,
      sessionState: {
        activeFilters: session.activeFilters || {},
        pendingQuestion: session.pendingQuestion || null,
      },
      pageContext,
    });

    session.lastRoute = pageContext.route || session.lastRoute;
    if (result.nextSessionState) {
      session.activeFilters = result.nextSessionState.activeFilters || {};
      session.pendingQuestion = result.nextSessionState.pendingQuestion ?? null;
      session.markModified('activeFilters');
    }
    session.messages.push(
      { role: 'user', content: message, intent: result.intent, mode: result.mode },
      {
        role: 'assistant',
        content: result.reply,
        intent: result.intent,
        mode: result.mode,
        actions: result.actions,
        citations: result.citations,
        quickReplies: result.quickReplies || [],
        totalMatches: typeof result.searchData?.total === 'number' ? result.searchData.total : null,
      }
    );

    if (session.messages.length > MAX_STORED_MESSAGES) {
      session.messages = session.messages.slice(-MAX_STORED_MESSAGES);
    }

    await session.save();

    res.json({
      sessionId: session._id,
      reply: result.reply,
      intent: result.intent,
      mode: result.mode,
      actions: result.actions,
      citations: result.citations,
      quickReplies: result.quickReplies || [],
      activeFilters: session.activeFilters || {},
      pendingQuestion: session.pendingQuestion ?? null,
      ...(result.searchData ? { searchData: result.searchData } : {}),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
