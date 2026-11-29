import { Router, Response } from 'express';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import * as communityService from '../services/communityService';

const router = Router();

function getParam(param: string | string[]): string {
  return Array.isArray(param) ? param[0] : param;
}

// All message routes require authentication
router.use(requireAuth);

// GET /api/messages/conversations - List conversations
router.get('/conversations', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const list = await communityService.getConversations(req.user!.id, req.user!.accessToken);
    return res.json({ success: true, data: list });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to list conversations.' });
  }
});

// POST /api/messages/conversations - Start a new conversation
router.post('/conversations', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { participantId, subject } = req.body || {};

    if (!participantId || typeof participantId !== 'string') {
      return res.status(400).json({ success: false, error: 'participantId is required.' });
    }

    if (participantId === req.user!.id) {
      return res.status(400).json({ success: false, error: 'Cannot start a conversation with yourself.' });
    }

    const conv = await communityService.createConversation(
      req.user!.id,
      participantId.trim(),
      subject,
      req.user!.accessToken
    );

    return res.status(201).json({ success: true, data: conv });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to create conversation.' });
  }
});

// GET /api/messages/conversations/:id - Get conversation messages
router.get('/conversations/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = getParam(req.params.id);
    const limit = parseInt(String(req.query.limit || '50'), 10);
    const offset = parseInt(String(req.query.offset || '0'), 10);

    const messages = await communityService.getConversationMessages(
      convId,
      req.user!.id,
      { limit, offset },
      req.user!.accessToken
    );

    return res.json({ success: true, data: messages });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to get messages.' });
  }
});

// POST /api/messages/conversations/:id - Send message in conversation
router.post('/conversations/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const convId = getParam(req.params.id);
    const { body } = req.body || {};

    if (!body || typeof body !== 'string' || !body.trim()) {
      return res.status(400).json({ success: false, error: 'Message body cannot be empty.' });
    }

    const message = await communityService.sendMessage(
      convId,
      req.user!.id,
      body,
      req.user!.accessToken
    );

    return res.status(201).json({ success: true, data: message });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to send message.' });
  }
});

// DELETE /api/messages/conversations/:id/messages/:msgId - Soft delete own message
router.delete('/conversations/:id/messages/:msgId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const msgId = getParam(req.params.msgId);
    await communityService.softDeleteMessage(msgId, req.user!.id, req.user!.accessToken);
    return res.json({ success: true, data: { msgId, deleted: true } });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to delete message.' });
  }
});

export default router;
