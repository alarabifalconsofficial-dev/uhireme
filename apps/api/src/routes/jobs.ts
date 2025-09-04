import { Router } from 'express';
import { JobStatus, EmploymentType } from '@prisma/client';
import { z } from 'zod';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth';
import { prisma } from '../lib/prisma';
export const jobsRouter = Router();

const jobCreateSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  location: z.string().min(2),
  employmentType: z.nativeEnum(EmploymentType),
  minSalary: z.number().optional(),
  maxSalary: z.number().optional(),
  currency: z.string().optional(),
  requiredSkills: z.array(z.string()).optional(),
  status: z.nativeEnum(JobStatus).optional(),
});

jobsRouter.get('/', async (req, res) => {
  const { q, location, type, min, max } = req.query as any;
  const jobs = await prisma.job.findMany({
    where: {
      status: JobStatus.PUBLISHED,
      title: q ? { contains: String(q), mode: 'insensitive' } : undefined,
      location: location ? { contains: String(location), mode: 'insensitive' } : undefined,
      employmentType: type ? (String(type).toUpperCase() as any) : undefined,
      minSalary: min ? { gte: Number(min) } : undefined,
      maxSalary: max ? { lte: Number(max) } : undefined,
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(jobs);
});

jobsRouter.get('/:id', async (req, res) => {
  const job = await prisma.job.findUnique({ where: { id: req.params.id } });
  if (!job || job.status !== JobStatus.PUBLISHED) return res.status(404).json({ error: 'Not found' });
  res.json(job);
});

jobsRouter.post('/', requireAuth, requireRole(['EMPLOYER', 'ADMIN']), async (req: AuthRequest, res) => {
  const parsed = jobCreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const data = parsed.data;

  // Find employer by current user
  const employer = await prisma.employer.findFirst({ where: { userId: req.user!.id } });
  if (!employer && req.user!.role !== 'ADMIN') return res.status(400).json({ error: 'Employer not found' });

  const job = await prisma.job.create({
    data: {
      employerId: employer ? employer.id : (await prisma.employer.findFirstOrThrow()).id,
      title: data.title,
      description: data.description,
      location: data.location,
      employmentType: data.employmentType,
      minSalary: data.minSalary as any,
      maxSalary: data.maxSalary as any,
      currency: data.currency,
      requiredSkills: data.requiredSkills as any,
      status: req.user!.role === 'ADMIN' ? JobStatus.PUBLISHED : JobStatus.PENDING_APPROVAL,
    },
  });
  res.status(201).json(job);
});

// Update job (employer owns or admin)
jobsRouter.patch('/:id', requireAuth, requireRole(['EMPLOYER', 'ADMIN']), async (req: AuthRequest, res) => {
  const parsed = jobCreateSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const job = await prisma.job.findUnique({ where: { id: req.params.id } });
  if (!job) return res.status(404).json({ error: 'Not found' });
  if (req.user!.role !== 'ADMIN') {
    const employer = await prisma.employer.findFirst({ where: { userId: req.user!.id } });
    if (!employer || employer.id !== job.employerId) return res.status(403).json({ error: 'Forbidden' });
  }
  const updated = await prisma.job.update({ where: { id: job.id }, data: parsed.data as any });
  res.json(updated);
});

// Delete job (employer owns or admin)
jobsRouter.delete('/:id', requireAuth, requireRole(['EMPLOYER', 'ADMIN']), async (req: AuthRequest, res) => {
  const job = await prisma.job.findUnique({ where: { id: req.params.id } });
  if (!job) return res.status(404).json({ error: 'Not found' });
  if (req.user!.role !== 'ADMIN') {
    const employer = await prisma.employer.findFirst({ where: { userId: req.user!.id } });
    if (!employer || employer.id !== job.employerId) return res.status(403).json({ error: 'Forbidden' });
  }
  await prisma.application.deleteMany({ where: { jobId: job.id } });
  await prisma.job.delete({ where: { id: job.id } });
  res.status(204).send();
});

jobsRouter.patch('/:id/approve', requireAuth, requireRole(['ADMIN']), async (req, res) => {
  const job = await prisma.job.update({
    where: { id: req.params.id },
    data: { status: JobStatus.PUBLISHED, approvedAt: new Date(), approvedById: (req as any).user.id },
  });
  res.json(job);
});

jobsRouter.patch('/:id/reject', requireAuth, requireRole(['ADMIN']), async (req, res) => {
  const job = await prisma.job.update({
    where: { id: req.params.id },
    data: { status: JobStatus.REJECTED },
  });
  res.json(job);
});

