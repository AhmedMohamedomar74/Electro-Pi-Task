import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../utils/ApiError.js';
import { safeUserSelect } from '../users/users.service.js';
import type { Role } from '../../generated/prisma-client/client.js';
import type { PaginationQuery } from '../../utils/pagination.js';
import { toSkipTake } from '../../utils/pagination.js';

export const listProjects = async (currentUser: { id: string; role: Role }, pagination: PaginationQuery) => {
  const { skip, take } = toSkipTake(pagination);
  const where = currentUser.role === 'ADMIN'
    ? {}
    : { members: { some: { userId: currentUser.id } } };

  const [projects, total] = await Promise.all([
    prisma.project.findMany({
      where,
      include: { members: { include: { user: { select: safeUserSelect } } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    prisma.project.count({ where }),
  ]);

  return { projects, total };
};

export const getProjectById = async (id: string, currentUser: { id: string; role: Role }) => {
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      members: {
        include: { user: { select: safeUserSelect } },
      },
    },
  });

  if (!project) throw ApiError.notFound('Project not found');

  if (currentUser.role !== 'ADMIN') {
    const isMember = project.members.some((m) => m.userId === currentUser.id);
    if (!isMember) throw ApiError.notFound('Project not found');
  }

  return project;
};

const projectInclude = {
  members: { include: { user: { select: safeUserSelect } } },
} as const;

export const createProject = async (body: { name: string; description?: string }) => {
  return prisma.project.create({ data: body, include: projectInclude });
};

export const updateProject = async (id: string, body: { name?: string; description?: string }) => {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) throw ApiError.notFound('Project not found');

  return prisma.project.update({ where: { id }, data: body, include: projectInclude });
};

export const deleteProject = async (id: string) => {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) throw ApiError.notFound('Project not found');

  await prisma.project.delete({ where: { id } });
};

export const addMember = async (projectId: string, userId: string) => {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) throw ApiError.notFound('Project not found');

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('User not found');

  const existing = await prisma.projectMember.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });
  if (existing) throw ApiError.conflict('User is already a project member');

  return prisma.projectMember.create({
    data: { userId, projectId },
    include: { user: { select: safeUserSelect } },
  });
};

export const removeMember = async (projectId: string, userId: string) => {
  const membership = await prisma.projectMember.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });
  if (!membership) throw ApiError.notFound('Membership not found');

  await prisma.projectMember.delete({
    where: { userId_projectId: { userId, projectId } },
  });
};
