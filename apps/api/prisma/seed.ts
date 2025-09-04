import { PrismaClient, UserRole, EmploymentType, JobStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = 'admin@uhireme.local';
  const employerEmail = 'employer@uhireme.local';
  const seekerEmail = 'seeker@uhireme.local';
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { email: adminEmail, passwordHash, role: UserRole.ADMIN },
  });

  const employerUser = await prisma.user.upsert({
    where: { email: employerEmail },
    update: {},
    create: { email: employerEmail, passwordHash, role: UserRole.EMPLOYER },
  });
  const employer = await prisma.employer.upsert({
    where: { userId: employerUser.id },
    update: { companyName: 'TechCorp' },
    create: { userId: employerUser.id, companyName: 'TechCorp' },
  });

  const seekerUser = await prisma.user.upsert({
    where: { email: seekerEmail },
    update: {},
    create: { email: seekerEmail, passwordHash, role: UserRole.JOB_SEEKER },
  });
  await prisma.jobSeeker.upsert({
    where: { userId: seekerUser.id },
    update: { firstName: 'Ahmed', lastName: 'Ali' },
    create: { userId: seekerUser.id, firstName: 'Ahmed', lastName: 'Ali' },
  });

  await prisma.job.create({
    data: {
      employerId: employer.id,
      title: 'Software Developer',
      description: 'Build and maintain web applications using React and Node.js',
      location: 'Khartoum, Sudan',
      employmentType: EmploymentType.FULL_TIME,
      minSalary: 2000 as any,
      maxSalary: 3000 as any,
      currency: 'USD',
      requiredSkills: ['JavaScript', 'React', 'Node.js'] as any,
      status: JobStatus.PUBLISHED,
      approvedById: admin.id,
      approvedAt: new Date(),
    },
  });
}

main().finally(async () => {
  await prisma.$disconnect();
});

