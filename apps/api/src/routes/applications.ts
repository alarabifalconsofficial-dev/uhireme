import { Router } from 'express';
import { ApplicationStatus } from '@prisma/client';
import { z } from 'zod';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth';
import { prisma } from '../lib/prisma';
export const applicationsRouter = Router();

const submitSchema = z.object({
  jobId: z.string().uuid(),
  coverLetter: z.string().optional(),
  resumeUrl: z.string().url().optional(),
});

applicationsRouter.post('/', requireAuth, requireRole(['JOB_SEEKER']), async (req: AuthRequest, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { jobId, coverLetter, resumeUrl } = parsed.data;

  const js = await prisma.jobSeeker.findFirst({ where: { userId: req.user!.id } });
  if (!js) return res.status(400).json({ error: 'Profile not found' });

  const already = await prisma.application.findFirst({ where: { jobId, jobSeekerId: js.id } });
  if (already) return res.status(409).json({ error: 'Already applied' });

  const app = await prisma.application.create({
    data: {
      jobId,
      jobSeekerId: js.id,
      coverLetter,
      resumeUrl,
      status: ApplicationStatus.SUBMITTED,
    },
  });
  res.status(201).json(app);
});

applicationsRouter.get('/me', requireAuth, requireRole(['JOB_SEEKER']), async (req: AuthRequest, res) => {
  const js = await prisma.jobSeeker.findFirst({ where: { userId: req.user!.id } });
  if (!js) return res.status(400).json({ error: 'Profile not found' });
  const list = await prisma.application.findMany({ where: { jobSeekerId: js.id }, orderBy: { createdAt: 'desc' } });
  res.json(list);
});

applicationsRouter.get('/job/:jobId', requireAuth, requireRole(['EMPLOYER', 'ADMIN']), async (req: AuthRequest, res) => {
  const job = await prisma.job.findUnique({ where: { id: req.params.jobId }, include: { employer: true } });
  if (!job) return res.status(404).json({ error: 'Job not found' });
  if (req.user!.role !== 'ADMIN') {
    const employer = await prisma.employer.findFirst({ where: { userId: req.user!.id } });
    if (!employer || employer.id !== job.employerId) return res.status(403).json({ error: 'Forbidden' });
  }
  const apps = await prisma.application.findMany({ where: { jobId: job.id }, orderBy: { createdAt: 'desc' } });
  res.json(apps);
});

applicationsRouter.patch('/:id/status', requireAuth, requireRole(['EMPLOYER', 'ADMIN']), async (req: AuthRequest, res) => {
  const schema = z.object({ status: z.nativeEnum(ApplicationStatus) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const application = await prisma.application.update({ where: { id: req.params.id }, data: { status: parsed.data.status } });
  res.json(application);
});

