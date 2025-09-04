import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth';
import { prisma } from '../lib/prisma';

export const messagesRouter = Router();

messagesRouter.get('/conversations/:userId', requireAuth, async (req: AuthRequest, res) => {
  const otherUserId = req.params.userId;
  const messages = await prisma.message.findMany({
    where: {
      OR: [
        { senderId: req.user!.id, recipientId: otherUserId },
        { senderId: otherUserId, recipientId: req.user!.id },
      ],
    },
    orderBy: { createdAt: 'asc' },
  });
  res.json(messages);
});

messagesRouter.post('/', requireAuth, requireRole(['JOB_SEEKER', 'EMPLOYER', 'ADMIN']), async (req: AuthRequest, res) => {
  const schema = z.object({ recipientId: z.string().uuid(), content: z.string().min(1), applicationId: z.string().uuid().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const msg = await prisma.message.create({ data: { senderId: req.user!.id, recipientId: parsed.data.recipientId, content: parsed.data.content, applicationId: parsed.data.applicationId } });
  res.status(201).json(msg);
});

messagesRouter.post('/:id/read', requireAuth, async (req: AuthRequest, res) => {
  const updated = await prisma.message.update({ where: { id: req.params.id }, data: { isRead: true } });
  res.json(updated);
});

