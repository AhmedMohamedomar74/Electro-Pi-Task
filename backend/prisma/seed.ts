import { env } from '../src/config/env.js';
import { hashPassword } from '../src/utils/password.js';
import { prisma } from '../src/lib/prisma.js';

async function main() {
  const hashedPassword = await hashPassword(env.ADMIN_PASSWORD);
  const demoPassword = await hashPassword('demo1234');

  const admin = await prisma.user.upsert({
    where: { email: env.ADMIN_EMAIL },
    update: { name: 'Admin', hashedPassword, role: 'ADMIN', isVerified: true },
    create: {
      name: 'Admin',
      email: env.ADMIN_EMAIL,
      hashedPassword,
      role: 'ADMIN',
      isVerified: true,
    },
  });
  console.log('Admin user:', admin.email);

  const member = await prisma.user.upsert({
    where: { email: 'member@example.com' },
    update: { name: 'Demo Member', hashedPassword: demoPassword, role: 'MEMBER', isVerified: true },
    create: {
      name: 'Demo Member',
      email: 'member@example.com',
      hashedPassword: demoPassword,
      role: 'MEMBER',
      isVerified: true,
    },
  });
  console.log('Demo member:', member.email);

  const project = await prisma.project.upsert({
    where: { id: 'a1000000-0000-4000-8000-000000000001' },
    update: { name: 'Demo Project', description: 'A demo project for testing' },
    create: {
      id: 'a1000000-0000-4000-8000-000000000001',
      name: 'Demo Project',
      description: 'A demo project for testing',
    },
  });
  console.log('Project:', project.name);

  await prisma.projectMember.upsert({
    where: { userId_projectId: { userId: admin.id, projectId: project.id } },
    update: {},
    create: { userId: admin.id, projectId: project.id },
  });
  await prisma.projectMember.upsert({
    where: { userId_projectId: { userId: member.id, projectId: project.id } },
    update: {},
    create: { userId: member.id, projectId: project.id },
  });
  console.log('Project members added');

  await prisma.task.upsert({
    where: { id: 'a1000000-0000-4000-8000-000000000002' },
    update: { title: 'Set up CI pipeline' },
    create: {
      id: 'a1000000-0000-4000-8000-000000000002',
      title: 'Set up CI pipeline',
      description: 'Configure GitHub Actions for automated testing',
      status: 'TODO',
      priority: 'HIGH',
      projectId: project.id,
      creatorId: admin.id,
      assigneeId: member.id,
    },
  });
  console.log('Demo task created');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
